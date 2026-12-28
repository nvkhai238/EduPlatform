# EduPlatform

An online learning platform with a CMS for courses and articles, role-based access for instructors and students, and an AI tutor agent (LLM + RAG) that answers questions from the course material, builds personalized learning paths and supports instructors.

## Features

- **CMS**: instructors publish, edit and manage courses (sections, text and video lessons, free previews, draft/publish) and articles (draft/publish, slugs, categories).
- **Auth and roles**: JWT authentication, bcrypt passwords, optional Google sign-in and reCAPTCHA. Roles `STUDENT`, `TEACHER`, `ADMIN` are checked on every request against the database, so a demoted user loses access immediately. Teachers manage only their own content; admins manage everything and assign roles.
- **Learning**: enrollment, lesson player (text, YouTube or uploaded video), multiple-choice quizzes graded on the server (70% passes and completes the lesson), lesson completion, course progress, learning streak, dashboard.
- **Study tools**: under every lesson a private auto-saved note, a discussion (questions and replies, visible to whoever may view the lesson) and flashcards, written by hand or drafted by AI from the lesson text. Cards come back after 1, 3, 7, 16, 35 and 90 days (`backend/src/express/lib/srs.js`). Uploaded videos resume where the browser stopped.
- **AI practice**:
  - *Practice weak spots*: collects the quiz questions a learner got wrong and has the LLM write new ones on the same ideas from the lesson text. The answer key stays on the server until the set is graded; questions missed again come back in the next set.
  - *Mock interview*: five questions for a topic and level (optionally from a pasted job description), one at a time. Every answer is scored, weak answers get follow-ups, and the report links the lessons to review.
  - *Graded assignments*: essays and JavaScript exercises with a rubric. Learners run the tests in a Web Worker in their own browser (submitted code never runs on the server). The LLM marks each criterion, the API clamps and adds up the points, 70 passes and completes the lesson. Instructors see every submission and can override the score. If the LLM is down the work is saved and waits for the instructor.
  - *Document to course*: an instructor pastes up to 40,000 characters; the LLM maps numbered parts of it to sections and lessons, rewrites each lesson and adds a quiz per section. The result stays unpublished until the instructor publishes it.
- **Abuse protection**: AI tokens per account and day, a smaller quota until the email address is confirmed, one ceiling for the whole site, limits on sign-ups per IP and on password guesses. Learner text is passed to the LLM as data, and scores are checked against the rubric, so instructions hidden in a submission do not earn points.
- **Motivation**: study calendar, streak (days in GMT+7) and badges on the dashboard; a certificate when a course reaches 100%, with a public page at `/certificates/<code>` that anyone can check and print.
- **Community**: star ratings and reviews by enrolled learners, course announcements from the instructor, in-app notifications (polled every minute), saved courses.
- **Account**: learners edit their name and bio and change their password.
- **Payments**: paid courses (prices in VND) are bought through VNPay. The order becomes PAID only from VNPay's signed server-to-server IPN, which is idempotent; enrollment follows in the same transaction.
- **Content protection**: one access rule (`backend/src/express/lib/access.js`) decides who may read a lesson. It guards course detail, quizzes (the answer key never reaches learners), uploaded videos (signed 4-hour links, the stream refuses anything else) and AI retrieval.
- **Admin interface**: responsive Studio built with TailwindCSS (overview with class insights, course editor with quiz editor and AI quiz drafts, article editor, users and roles, orders, AI knowledge base).
- **AI tutor agent**:
  - Answers stream token by token (server-sent events) with a Stop button; partial answers are kept.
  - Several conversations per user (rename, delete), plus a chat widget inside every lesson that knows the open lesson.
  - RAG over published lessons, course outlines and articles; hybrid retrieval inside PostgreSQL (pgvector + full-text, re-scored with BM25), filtered so paid lesson text is only used for learners who bought the course. Answers cite their sources as `[n]` links.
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
    U -->|SSE chat stream| API
    API --> DB[(PostgreSQL + pgvector<br/>via Prisma)]
    API --> AP[access policy]
    API --> AG[AI agent]
    AG -->|POST /search with course access| RAG[Python RAG service]
    RAG -->|query and chunk embeddings| LLM
    AG -.->|local fallback| KB
    RAG -->|index and search| KB[(knowledge_chunks<br/>tsvector + vector)]
    AG -->|chat + tools, streamed| LLM[OpenAI-compatible LLM]
    CMS[CMS writes<br/>courses, lessons, articles] -->|PUT /sources in background| RAG
    CMS -.->|local fallback| KB
    API --- CMS
    U -->|redirect to pay| VN[VNPay]
    VN -->|signed IPN| API

    classDef grey fill:#f1f5f9,stroke:#475569,color:#0f172a;
    class U,API,DB,AP,AG,RAG,KB,LLM,CMS,VN grey;
```

How a chat message is answered:

```mermaid
sequenceDiagram
    participant S as Student
    participant A as Agent
    participant L as LLM
    participant T as Tools
    S->>A: POST /api/ai/chat/stream (question, conversation, optional course or lesson)
    A-->>S: event: conversation
    A->>L: system prompt (+ open lesson text), last 10 messages, tool list
    L-->>A: call search_knowledge("...")
    A-->>S: event: tool
    A->>T: full-text + vector search, only chunks the student may read
    T-->>A: top passages, numbered [1..n]
    A->>L: tool results
    L-->>A: grounded answer citing [n], token by token
    A-->>S: event: delta (many)
    A-->>S: event: done (sources, tools; saved to the conversation)
```

How a paid course is bought:

```mermaid
sequenceDiagram
    participant S as Student
    participant A as API
    participant V as VNPay
    S->>A: POST /api/payments/checkout
    A-->>S: signed payment URL (order PENDING)
    S->>V: pay
    V->>A: GET /api/payments/vnpay/ipn (signed)
    A->>A: verify signature and amount, order PAID + enrollment in one transaction
    V->>S: redirect to /payment/result
    S->>A: GET /api/payments/orders/:txnRef
```

## Project structure

```
backend/
  prisma/schema.prisma        data model and indexes
  prisma/seed.js              demo users, courses with real lesson text, articles, progress,
                              a quiz lesson, an uploaded video lesson, paid orders
  src/server.js               starts the app from src/express/app.js; Swagger at /api/docs
  src/express/routes/         auth, users, courses (+ sections/lessons), lessons (video links, quiz),
                              articles, enrollments, payments, progress + dashboard, videos, ai;
                              v2.api.test.js drives the app with supertest
  src/express/services/       business logic; ai.service.js is the agent and conversations,
                              knowledge.service.js is indexing and retrieval, quiz, payments
  src/express/lib/            access.js (who may read a lesson), llm.js (OpenAI-compatible client,
                              streaming), vnpay.js (signing), quiz.js (grading), text.js, planner.js;
                              *.test.js next to each
frontend/
  src/pages/                  catalog, course detail (buy), lesson player (video, quiz, AI widget),
                              payment result, articles, dashboard, ai/AIAssistantPage, studio/*
  src/components/ai/          TutorChat (streaming chat), TutorWidget (lesson panel)
  src/lib/                    api client, SSE stream client, auth state, shared types, formatting
e2e/
  playwright.config.ts        starts a fake LLM/VNPay, two APIs (LLM and offline) and Vite
  fixtures/fake-llm.js        deterministic OpenAI-compatible API and VNPay gateway
  tests/                      one file per user journey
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

For the full stack in Docker, export a random `RAG_SERVICE_TOKEN` in the shell (or set it in the root `.env`), run `docker compose up --build`, then `docker compose exec backend npm run seed` once.

### RAG service (Python)

Express computes the allowed course IDs and sends them to FastAPI for retrieval. Python ranks pgvector and full-text matches, using lexical search when embeddings are unavailable. Express selects the documents and their visibility, then sends whole course or article bodies to `PUT /sources` for chunking, embedding and atomic replacement. Express falls back to local indexing or retrieval when the service is disabled or the request fails. Indexing has a 60-second timeout and search has a five-second timeout.

Compose configures the service URL. To connect a locally running backend, set `RAG_SERVICE_URL=http://localhost:8000` and use the same `RAG_SERVICE_TOKEN` in both processes. [Service setup, API and tests](rag-service/README.md).

### Course library

`npm run seed` wipes the database and is for development only. To add the course library to a database that is in use, production included, run:

```bash
bash scripts/fetch-videos.sh                       # CC BY 3.0 videos into backend/uploads/videos (needs ffmpeg)
npm run content:publish --workspace backend        # creates missing courses and articles, then indexes them
```

It matches by title and never edits or deletes, so it can be run again. The text lives in `backend/prisma/content/`. New content belongs to `support@eduplatform.io.vn` (role `TEACHER`, random password; use "Forgot password" to sign in).

### Enabling the LLM

Set in `backend/.env` and restart the API:

```bash
LLM_API_KEY=sk-...
LLM_MODEL=gpt-4o-mini
EMBEDDING_MODEL=text-embedding-3-small
```

For another provider set `LLM_BASE_URL` too (for example `http://localhost:11434/v1` for Ollama). When the chat provider has no embeddings API (DeepSeek, Groq), set `EMBEDDING_API_KEY` and `EMBEDDING_BASE_URL` to one that does, for example `https://openrouter.ai/api/v1` with `EMBEDDING_MODEL=qwen/qwen3-embedding-8b`, or set `EMBEDDING_MODEL=none` for full-text search only. The model must accept `dimensions: 1536`. After enabling embeddings, open Studio > AI knowledge > Rebuild index (or `POST /api/ai/knowledge/reindex`) so existing content gets vectors. The vector column is `vector(1536)`; a model with another size needs a migration and a reindex.

### Chat fallback

Set `LLM_ORDER=kimi,primary,backup,groq` in `backend/.env` for local Node or in the Compose project environment for Docker. Remove a name to disable that destination. Restart the backend after changes. Requests can include chat history, course material and tool results, so only enable trusted destinations. Embeddings stay on their own provider.

| Slot | Key | Endpoint and model | Refill setting |
| --- | --- | --- | --- |
| primary | LLM_API_KEY | LLM_BASE_URL and LLM_MODEL | LLM_REFILL |
| backup | LLM_BACKUP_KEY | LLM_BACKUP_BASE_URL and LLM_BACKUP_MODEL | LLM_BACKUP_REFILL |
| kimi | LLM_BACKUP_KEY_KIMI | LLM_KIMI_BASE_URL and LLM_KIMI_MODEL (Responses API, one complete reply) | LLM_KIMI_REFILL |
| groq | GROQ_API_KEY | Groq OpenAI endpoint and LLM_GROQ_MODEL | LLM_GROQ_REFILL |

Missing keys and incomplete backup settings are skipped. Use the issuing provider's URL. Set refill to `manual` for prepaid credit, `monthly` for a reset on the first day of each month at 00:00 UTC, or `unknown` to retry after one hour. On a balance error, manual slots stay paused until a backend restart. After topping up or replacing a key, restart the backend. No credentials are deleted automatically.

Studio → AI knowledge shows priority and alerts for administrators, refreshed every minute. Status comes from request failures in each backend process and resets on restart. A rate limit pauses a slot for one minute and access errors or an unknown model (404) for five minutes. A request one slot rejects (400, 413, 422) goes to the next slot without a pause. The client never switches mid-answer after text has reached the user.


### Enabling VNPay

Register a sandbox merchant at https://sandbox.vnpayment.vn/devreg/ and set `VNPAY_TMN_CODE` and `VNPAY_HASH_SECRET` in `backend/.env` (see `.env.example`). Register `<public API URL>/api/payments/vnpay/ipn` as the IPN URL. VNPay must reach that URL, so on a laptop expose the API with a tunnel such as ngrok; without the IPN, orders stay PENDING. Prices are whole VND.

### Enabling mail

Set `SMTP_HOST`, `SMTP_PORT` (465 for TLS, 587 for STARTTLS), `SMTP_USER` and `SMTP_PASSWORD` in `backend/.env`. The API then sends a welcome mail with a verification link (accounts keep a small AI quota until it is opened), password reset links and purchase receipts from `SMTP_USER`, and forwards the contact form to that mailbox. Links in mails use `CORS_ORIGIN` as the site address. Without these values the site works, but password reset and the contact form return `503`.

On the Lightsail server only `SMTP_PASSWORD` is needed, in `~/eduplatform/.env`; `compose.lightsail.yaml` sets the rest. Keep the value in single quotes so Compose does not expand `$`.

### Upgrading an existing database

The V2 migrations keep existing data: chat history moves into one "Hội thoại trước đây" conversation per user and stored 1536-d vectors are kept. Run Studio > AI knowledge > Rebuild index once afterwards so search text gets diacritic folding. The Docker image for PostgreSQL is now `pgvector/pgvector:pg15` (same data directory format as `postgres:15`). Back up the database before migrating.

## Tests

```bash
npm test                          # backend unit + API tests (needs PostgreSQL; creates and removes its own data)
npm run lint --workspace backend
npm run lint --workspace frontend
npm run build --workspace frontend

# End to end, in Chromium. Needs PostgreSQL with an empty "eduplatform_test" database:
docker compose exec postgres createdb -U eduplatform eduplatform_test
npx --workspace e2e playwright install chromium   # once
npm run e2e                       # resets eduplatform_test, starts everything on ports 3100/3101/4010/5174
npm run e2e -- --ui               # debug mode
npx --workspace e2e playwright show-report report
```

E2E never calls the internet: the LLM and VNPay are replaced by `e2e/fixtures/fake-llm.js`, and its start script refuses to reset any database whose name does not end in `_test`. CI (`.github/workflows/ci.yml`) runs lint, unit and API tests, the frontend build and the E2E suite on every push and pull request.

## API overview

Full interactive docs: `http://localhost:3000/api/docs`.

| Area        | Endpoints |
| ----------- | --------- |
| Auth        | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `POST /api/auth/verify-email`, `POST /api/auth/verify-email/resend`, `GET /api/auth/me` |
| Contact     | `POST /api/contact` |
| Courses     | `GET /api/courses?q=&level=&category=`, `GET /api/courses/:id`, `POST/PATCH/DELETE /api/courses/:id`, `GET /api/courses/teacher/me`, `GET /api/courses/categories` |
| Curriculum  | `POST /api/courses/:id/sections`, `PATCH/DELETE /api/sections/:id`, `POST /api/sections/:id/lessons`, `PATCH/DELETE /api/lessons/:id`, `POST /api/videos/upload` |
| Articles    | `GET /api/articles`, `GET /api/articles/mine`, `GET /api/articles/:idOrSlug`, `POST/PATCH/DELETE /api/articles/:id` |
| Learning    | `POST /api/enrollments` (free courses; paid ones return 402), `GET /api/enrollments/my`, `POST /api/progress/lessons/:id`, `GET /api/courses/:id/progress`, `GET /api/dashboard`, `GET /api/lessons/:id/video-url` |
| Quiz        | `GET/PUT /api/lessons/:id/quiz`, `POST /api/lessons/:id/quiz/attempts`, `POST /api/lessons/:id/quiz/draft` |
| Practice    | `GET/POST /api/practice`, `POST /api/practice/:id/submit`, `GET/POST /api/interviews`, `GET/DELETE /api/interviews/:id`, `POST /api/interviews/:id/answers`, `POST /api/interviews/:id/finish` |
| Assignments | `GET/PUT /api/lessons/:id/assignment`, `POST /api/lessons/:id/submissions`, `GET /api/submissions`, `PATCH /api/submissions/:id` |
| Payments    | `GET /api/payments/config`, `POST /api/payments/checkout`, `GET /api/payments/vnpay/ipn`, `GET /api/payments/orders` (admin), `GET /api/payments/orders/:txnRef` |
| AI          | `POST /api/ai/chat`, `POST /api/ai/chat/stream` (SSE), `GET/POST /api/ai/conversations`, `PATCH/DELETE /api/ai/conversations/:id`, `GET /api/ai/conversations/:id/messages`, `POST /api/ai/learning-path`, `POST /api/ai/recommend`, `POST /api/ai/search`, `POST /api/ai/courses`, `POST /api/lessons/:id/rewrite`, `POST /api/sections/:id/quiz`, `GET /api/ai/insights`, `GET /api/ai/knowledge`, `POST /api/ai/knowledge/reindex` |
| Admin       | `GET /api/users`, `PATCH /api/users/:id/role` |

`GET/DELETE /api/ai/history` were removed in V2; conversations replace them.

## Known limits

- Vector search is an exact scan (no HNSW index on purpose, see SPEC.md 7.7): about 150 ms p95 at 20k chunks. Past roughly 100k chunks add an approximate index.
- Background re-indexing is serialized per course inside one API process; with several instances use a job queue.
- No refunds, coupons or invoices yet; one payment gateway (VNPay).
- Uploaded videos are stored on local disk; links are signed and expire after 4 hours, but a link can be shared during that time. YouTube lessons are public to anyone with the link.
- Each account may spend `AI_DAILY_TOKENS` LLM tokens per day (default 200000, reset at midnight GMT+7, stored in `ai_usage`; `AI_UNVERIFIED_DAILY_TOKENS` until the email is confirmed), all accounts together `AI_SITE_DAILY_TOKENS` (default 2000000), and AI requests are limited to 30 per user per 15 minutes, counted in one API process. Embedding tokens are not counted, so still set a spending limit at the provider.
- AI scores can differ between two submissions of the same work and can be wrong; instructors have the last word. Test results in the browser are shown to the learner only and are not trusted by the API.
- The nightly backup on the Lightsail server (`scripts/backup-db.sh`, 14 days in `~/backups`) stays on that server and does not include uploaded videos.
- Mails are sent once with no retry, and a password reset does not sign out sessions that are already open (they expire after `JWT_EXPIRES_IN`).

## License

MIT
