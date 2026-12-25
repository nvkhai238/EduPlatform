# RAG service (Python)

FastAPI indexes and retrieves passages in the PostgreSQL database shared with Express. Apply the backend Prisma migrations before indexing or searching.

## Run

From this directory, with uv and Python 3.12:

```sh
export DATABASE_URL=postgresql://eduplatform:eduplatform123@localhost:5432/eduplatform
export RAG_SERVICE_TOKEN="$(openssl rand -hex 32)"
uv sync --frozen
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Give Express the same token and set its `RAG_SERVICE_URL` to `http://localhost:8000`. For hybrid search, configure the same `LLM_API_KEY`, `LLM_BASE_URL` (or `EMBEDDING_API_KEY`, `EMBEDDING_BASE_URL` when embeddings use another provider) and 1536-dimensional `EMBEDDING_MODEL` used to index chunks. The defaults are the OpenAI v1 endpoint and `text-embedding-3-small`. Set the model to `none` for lexical search.

## API

`GET /health` returns `{"status":"ok","db_reachable":true}` when PostgreSQL responds. An unavailable database returns HTTP 503 with `db_reachable` set to false.

```sh
curl http://localhost:8000/search \
  -H "Authorization: Bearer $RAG_SERVICE_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"query":"sql","allowed_course_ids":[],"course_id":null,"limit":5}'
```

Express must supply `allowed_course_ids` on every search. An empty list allows public chunks, a populated list additionally allows chunks from the listed courses, and explicit `null` allows all courses. The optional `course_id` narrows that scope. Queries accept 1–2000 characters. The limit defaults to 5 and accepts 1–20.

A search returns `results` in descending score order and `mode` (`hybrid` or `lexical`). Each result contains `id`, `sourceType`, `sourceId`, `courseId`, `title`, `content` and `score`. Invalid credentials return 401. Invalid request fields return 422.

`PUT /sources` uses the same bearer token. Express supplies the replacement scope and determines which documents are public. A course scope is `{"courseId":"c"}`. An article scope is `{"sourceType":"ARTICLE","sourceId":"a"}`.

```json
{
  "scope": {"courseId": "c"},
  "documents": [
    {"sourceType": "LESSON", "sourceId": "l", "courseId": "c", "title": "SQL / Joins", "text": "Lesson body", "isPublic": false, "chunk": true}
  ]
}
```

Use `chunk: true` for lessons and articles, and `false` to keep a course overview whole. Article documents have a null `courseId`. The service replaces the scope in one transaction, then requests embeddings in batches of 64 and updates the new chunk IDs. Chunks without a usable embedding remain searchable by full text. The response gives the counts, for example `{"chunks":1,"embedded":0}`. An empty document list deletes the scope. Requests exceeding 2,000 documents or 200,000 characters per document body return HTTP 422.

## Test

```sh
uv run ruff check .
uv run ruff format --check .
uv run pytest
```

Unit tests run offline. Set `RAG_TEST_DATABASE_URL` to a migrated pgvector test database and run `uv run pytest -m integration` to exercise the SQL against temporary fixture rows.

## Retrieval evaluation

From `rag-service/`, set `RAG_SERVICE_URL` and `RAG_SERVICE_TOKEN` for the running service, or pass `--url` and `--token`. Supply the indexed chunk count from the same database. For the seeded Docker Compose stack, run the following with the token already exported.

```sh
export RAG_SERVICE_URL=http://localhost:8000
chunks=$(docker compose exec -T postgres psql -U eduplatform -d eduplatform -Atc 'SELECT count(*) FROM knowledge_chunks')
uv run python -m eval.run_eval --chunk-count "$chunks"
```

The runner sends all 36 questions from [questions.jsonl](eval/questions.jsonl) sequentially to `POST /search` with unrestricted course access and a limit of ten chunks. Recall@k counts a question once if any accepted title appears among the first k chunks. MRR@10 averages the reciprocal rank of the first accepted title, scoring zero for a miss. Latency uses client-side elapsed time for each search and nearest-rank percentiles. The runner prints the report and writes [RESULTS.md](eval/RESULTS.md), including the first result for each top-five miss. Use `--min-recall5 0.85` to fail when overall recall falls below 85%. The default is zero.

### Lexical baseline

Measured on 2026-12-19 UTC against 65 indexed chunks.

| Language | Queries | Recall@1 | Recall@3 | Recall@5 | MRR@10 | p50 (ms) | p95 (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|
| All | 36 | 75.0% | 88.9% | 88.9% | 0.815 | 2.6 | 3.8 |
| en | 18 | 83.3% | 94.4% | 94.4% | 0.889 | 2.5 | 8.9 |
| vi | 18 | 66.7% | 83.3% | 83.3% | 0.741 | 2.6 | 3.4 |
