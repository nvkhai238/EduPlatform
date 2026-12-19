import json
import os

import pytest
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from app.retrieval import retrieve

URL = os.getenv("RAG_TEST_DATABASE_URL")


@pytest.mark.integration
@pytest.mark.skipif(not URL, reason="RAG_TEST_DATABASE_URL is unset")
def test_pgvector_search():
    vector = [1] + [0] * 1535
    with ConnectionPool(
        URL, min_size=1, max_size=1, kwargs={"row_factory": dict_row}
    ) as pool:
        # Session-local fixtures use the migrated column types and leave existing data untouched.
        with pool.connection() as conn:
            conn.execute(
                "CREATE TEMP TABLE knowledge_chunks (LIKE public.knowledge_chunks INCLUDING ALL)"
            )
            for name, course, public, term, vec in [
                ("public", "a", True, "sql", None),
                ("paid", "b", False, "sql", None),
                ("vector", "b", False, "other", json.dumps(vector)),
            ]:
                conn.execute(
                    """INSERT INTO knowledge_chunks
                    (id, "sourceType", "sourceId", "courseId", title, content, "searchText", "isPublic", tsv, embedding)
                    VALUES (%s,'LESSON',%s,%s,%s,%s,%s,%s,to_tsvector('simple', %s),%s::vector)""",
                    (name, name, course, name, term, term, public, term, vec),
                )

        def ids(allowed, course=None, vec=None):
            return [
                row["id"]
                for row in retrieve(pool, "sql", allowed, course, 5, vec)["results"]
            ]

        assert ids([], vec=vector) == ["public"]
        assert sorted(ids(None)) == ["paid", "public"]
        assert ids(["b"], "b", vector) == ["vector", "paid"]
        assert ids(None, "a", vector) == ["public"]


@pytest.mark.integration
@pytest.mark.skipif(not URL, reason="RAG_TEST_DATABASE_URL is unset")
def test_replace_sources(monkeypatch):
    import httpx
    from fastapi.testclient import TestClient

    from app.main import app

    monkeypatch.setenv("DATABASE_URL", URL)
    monkeypatch.setenv("RAG_SERVICE_TOKEN", "test")
    monkeypatch.setenv("EMBEDDING_MODEL", "test-model")
    monkeypatch.setenv("LLM_API_KEY", "test-key")
    with (
        ConnectionPool(
            URL, min_size=1, max_size=1, kwargs={"row_factory": dict_row}
        ) as pool,
        TestClient(app, headers={"Authorization": "Bearer test"}) as client,
    ):
        client.app_state["pool"] = pool
        with pool.connection() as conn:
            conn.execute(
                "CREATE TEMP TABLE knowledge_chunks (LIKE public.knowledge_chunks INCLUDING ALL)"
            )
        batches = []

        def embeddings(url, *, headers, json):
            inputs = json["input"]
            batches.append(len(inputs))
            if inputs == ["Tiếng Việt\nĐường"]:
                with pool.connection() as conn:
                    assert conn.execute(
                        """SELECT "isPublic", embedding FROM knowledge_chunks WHERE "courseId" = 'c'"""
                    ).fetchall() == [{"isPublic": False, "embedding": None}]
            if inputs == ["Tiếng Việt\nsuperseded"]:
                with pool.connection() as conn:
                    assert (
                        conn.execute(
                            """DELETE FROM knowledge_chunks WHERE "courseId" = 'c' AND content = 'superseded'"""
                        ).rowcount
                        == 1
                    )
                return httpx.Response(
                    200,
                    request=httpx.Request("POST", url),
                    json={"data": [{"embedding": [1] * 1536}]},
                )
            if len(inputs) != 64:
                raise httpx.ConnectError("offline")
            return httpx.Response(
                200,
                request=httpx.Request("POST", url),
                json={
                    "data": [
                        {"embedding": [1] * 1536 if i else [0] * 1536}
                        for i in range(64)
                    ]
                },
            )

        monkeypatch.setattr(client.app_state["client"], "post", embeddings)
        course = {"courseId": "c"}
        article = {"sourceType": "ARTICLE", "sourceId": "a"}
        doc = {
            "sourceType": "LESSON",
            "sourceId": "l",
            "courseId": "c",
            "title": "Tiếng Việt",
            "text": "oldterm",
            "isPublic": False,
            "chunk": True,
        }

        def put(scope, documents):
            response = client.put(
                "/sources", json={"scope": scope, "documents": documents}
            )
            response.raise_for_status()
            return response.json()

        def search(query, allowed):
            return client.post(
                "/search", json={"query": query, "allowed_course_ids": allowed}
            ).json()["results"]

        assert put(course, [{**doc, "isPublic": True}] * 65) == {
            "chunks": 65,
            "embedded": 63,
        }
        assert batches == [64, 1]
        assert put(
            article,
            [
                {
                    **doc,
                    **article,
                    "courseId": None,
                    "text": "articleterm",
                    "isPublic": True,
                }
            ],
        ) == {"chunks": 1, "embedded": 0}
        assert put(course, [{**doc, "text": "Đường", "chunk": False}]) == {
            "chunks": 1,
            "embedded": 0,
        }
        assert search("oldterm", None) == []
        assert search("duong", []) == []
        (hit,) = search("duong", ["c"])
        assert (hit["content"], hit["courseId"], hit["sourceId"]) == ("Đường", "c", "l")
        assert put(course, []) == {"chunks": 0, "embedded": 0}
        assert search("duong", None) == []
        assert put(course, [{**doc, "text": "superseded"}]) == {
            "chunks": 1,
            "embedded": 0,
        }
        with pool.connection() as conn:
            assert (
                conn.execute(
                    """SELECT id FROM knowledge_chunks WHERE "courseId" = 'c'"""
                ).fetchall()
                == []
            )
        assert len(search("articleterm", [])) == 1
        assert put(article, []) == {"chunks": 0, "embedded": 0}
        assert search("articleterm", []) == []
