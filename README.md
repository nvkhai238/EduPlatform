# EduPlatform

An online learning platform with a CMS for courses and articles, role-based access for instructors and students, and an AI tutor agent (LLM + RAG) that answers questions from the course material, builds personalized learning paths and supports instructors.

## Features

- **CMS**: instructors publish, edit and manage courses (sections, text and video lessons, free previews, draft/publish) and articles (draft/publish, slugs, categories).
- **Auth and roles**: JWT authentication, bcrypt passwords, optional Google sign-in and reCAPTCHA. Roles `STUDENT`, `TEACHER`, `ADMIN` are checked on every request against the database, so a demoted user loses access immediately. Teachers manage only their own content; admins manage everything and assign roles.
- **Learning**: enrollment, lesson player (text, YouTube or uploaded video), lesson completion, course progress, learning streak, dashboard.
- **Admin interface**: responsive Studio built with TailwindCSS (overview with class insights, course editor, article editor, users and roles, AI knowledge base).
- **AI tutor agent**:
  - RAG over published lessons, course outlines and articles; hybrid retrieval (BM25 + embeddings), answers cite their sources as `[n]` links.
  - Tool-calling agent: `search_knowledge`, `get_learning_status`, `recommend_courses`, `build_learning_path`, and for instructors `get_class_insights`.
  - Personalized learning paths: unfinished courses first, then goal-relevant courses ordered by level, scheduled into weeks from the learner's hours per week.
  - Teaching support: quiz drafts grounded in lesson content, lesson outlines, struggling-lesson insights.
  - Works with any OpenAI-compatible API (OpenAI, Groq, OpenRouter, Ollama, Gemini's OpenAI endpoint). Without a key it runs in offline mode: retrieval answers, learning paths, recommendations and fill-in-the-blank quizzes still work.
  - Vietnamese and English: diacritics are folded for search, replies follow the user's language.
- **Database tuning**: indexes on every foreign key and hot filter (`courses(isPublished, createdAt)`, `enrollments(studentId, status)`, `sections(courseId, order)`, `lessons(sectionId, position)`, ...), narrow `select`s for list endpoints, aggregate counts instead of N+1 queries.

## Architecture

```mermaid
flowchart LR
    U[Browser<br/>React + Vite + Tailwind] -->|REST + JWT| API[Express API]
    API --> DB[(PostgreSQL<br/>via Prisma)]
    API --> AG[AI agent]
    AG -->|retrieve| KB[(knowledge_chunks<br/>text + embedding)]
    AG -->|chat + tools| LLM[OpenAI-compatible LLM]
    CMS[CMS writes<br/>courses, lessons, articles] -->|re-index in background| KB
    API --- CMS

    classDef grey fill:#f1f5f9,stroke:#475569,color:#0f172a;
    class U,API,DB,AG,KB,LLM,CMS grey;
```

How a chat message is answered:

```mermaid
sequenceDiagram
    participant S as Student
    participant A as Agent
    participant L as LLM
    participant T as Tools
    S->>A: question (+ optional course focus)
    A->>L: system prompt, last 10 messages, tool list
    L-->>A: call search_knowledge("...")
    A->>T: hybrid BM25 + vector search
    T-->>A: top passages, numbered [1..n]
    A->>L: tool results
    L-->>A: grounded answer citing [n]
    A-->>S: answer, sources, tools used (saved to chat history)
```

## Project structure

```
backend/
  prisma/schema.prisma        data model and indexes
  prisma/seed.js              demo users, courses with real lesson text, articles, progress
  src/server.js               Express bootstrap, Swagger at /api/docs
  src/express/routes/         auth, users, courses (+ sections/lessons), articles, enrollments,
                              progress + dashboard, videos, ai
  src/express/services/       business logic; ai.service.js is the agent,
                              knowledge.service.js is indexing and retrieval
  src/express/lib/            llm.js (OpenAI-compatible client), text.js (tokenize, chunk, BM25),
                              planner.js (ranking and learning-path scheduling), lib.test.js
frontend/
  src/pages/                  catalog, course detail, lesson player, articles, dashboard,
                              ai/AIAssistantPage, studio/* (admin interface)
  src/lib/                    api client, auth state, shared types
```

## Getting started

Requirements: Node.js 20.19+ (22 recommended), Docker (for PostgreSQL).

```bash
npm install                       # installs frontend and backend workspaces
docker compose up -d postgres

cp backend/.env.example backend/.env    # set JWT_SECRET; LLM_API_KEY is optional
cd backend
npx prisma migrate deploy
npm run seed                      # demo data and knowledge index
npm run dev                       # API on http://localhost:3000, docs at /api/docs

cd ../frontend
npm run dev                       # http://localhost:5173
```

Demo accounts created by the seed:

| Role    | Email            | Password    |
| ------- | ---------------- | ----------- |
| Admin   | admin@edu.dev    | Admin@123   |
| Teacher | teacher@edu.dev  | Teacher@123 |
| Student | student@edu.dev  | Student@123 |

Full stack in Docker: `docker compose up --build`, then `docker compose exec backend npm run seed` once.

### Enabling the LLM

Set in `backend/.env` and restart the API:

```bash
LLM_API_KEY=sk-...
LLM_MODEL=gpt-4o-mini
EMBEDDING_MODEL=text-embedding-3-small
```

For another provider set `LLM_BASE_URL` too (for example `https://api.groq.com/openai/v1` with `EMBEDDING_MODEL=none`, or `http://localhost:11434/v1` for Ollama). After enabling embeddings, open Studio > AI knowledge > Rebuild index (or `POST /api/ai/knowledge/reindex`) so existing content gets vectors.

## Tests

```bash
cd backend && npm test            # retrieval, chunking, BM25, quiz generation, ranking, scheduling
cd frontend && npm run build      # type-check and production build
```

## API overview

Full interactive docs: `http://localhost:3000/api/docs`.

| Area        | Endpoints |
| ----------- | --------- |
| Auth        | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `GET /api/auth/me` |
| Courses     | `GET /api/courses?q=&level=&category=`, `GET /api/courses/:id`, `POST/PATCH/DELETE /api/courses/:id`, `GET /api/courses/teacher/me`, `GET /api/courses/categories` |
| Curriculum  | `POST /api/courses/:id/sections`, `PATCH/DELETE /api/sections/:id`, `POST /api/sections/:id/lessons`, `PATCH/DELETE /api/lessons/:id`, `POST /api/videos/upload` |
| Articles    | `GET /api/articles`, `GET /api/articles/mine`, `GET /api/articles/:idOrSlug`, `POST/PATCH/DELETE /api/articles/:id` |
| Learning    | `POST /api/enrollments`, `GET /api/enrollments/my`, `POST /api/progress/lessons/:id`, `GET /api/courses/:id/progress`, `GET /api/dashboard` |
| AI          | `POST /api/ai/chat`, `GET/DELETE /api/ai/history`, `POST /api/ai/learning-path`, `POST /api/ai/recommend`, `POST /api/ai/search`, `GET /api/ai/insights`, `GET /api/ai/knowledge`, `POST /api/ai/knowledge/reindex` |
| Admin       | `GET /api/users`, `PATCH /api/users/:id/role` |

## Known limits

- Retrieval scores all chunks in memory, fine up to roughly 10k chunks; beyond that move to pgvector and PostgreSQL full-text search.
- Background re-indexing is serialized per course inside one API process; with several instances use a job queue.
- Paid courses have a price but no payment flow; enrolling is free.
- Uploaded videos are stored on local disk and streamed without auth.

## License

MIT
