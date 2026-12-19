from contextlib import asynccontextmanager
from secrets import compare_digest

import httpx
import psycopg
from fastapi import Depends, FastAPI, Header, HTTPException, Request, Response
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool, PoolTimeout
from pydantic import BaseModel, Field

from .config import Config
from .embeddings import embed
from .ingestion import Sources, replace_sources
from .retrieval import retrieve


@asynccontextmanager
async def lifespan(app: FastAPI):
    config = Config.from_env()
    with (
        ConnectionPool(
            config.database_url,
            min_size=0,
            max_size=8,
            timeout=2,
            kwargs={"row_factory": dict_row},
        ) as pool,
        httpx.Client(timeout=3) as client,
    ):
        yield {"pool": pool, "config": config, "client": client}


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


class Search(BaseModel):
    query: str = Field(min_length=1, max_length=2000)
    allowed_course_ids: list[str] | None
    course_id: str | None = None
    limit: int = Field(default=5, ge=1, le=20, strict=True)


@app.get("/health")
def health(request: Request, response: Response):
    try:
        with request.state.pool.connection() as conn:
            conn.execute("SELECT 1")
        reachable = True
    except (psycopg.Error, PoolTimeout):
        reachable = False
        response.status_code = 503
    return {"status": "ok", "db_reachable": reachable}


def authenticate(request: Request, authorization: str = Header(default="")):
    config = request.state.config
    if not compare_digest(authorization.encode(), f"Bearer {config.token}".encode()):
        raise HTTPException(
            status_code=401,
            detail="Invalid bearer token",
            headers={"WWW-Authenticate": "Bearer"},
        )


@app.post("/search", dependencies=[Depends(authenticate)])
def search(body: Search, request: Request):
    vector = embed(body.query, request.state.config, request.state.client)
    return retrieve(
        request.state.pool,
        body.query,
        body.allowed_course_ids,
        body.course_id,
        body.limit,
        vector,
    )


@app.put("/sources", dependencies=[Depends(authenticate)])
def put_sources(body: Sources, request: Request):
    state = request.state
    return replace_sources(body, state.pool, state.config, state.client)
