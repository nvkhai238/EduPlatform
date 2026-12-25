import httpx
import pytest
from fastapi.testclient import TestClient

from app import db
from app.main import app


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("RAG_SERVICE_TOKEN", "test-token")
    monkeypatch.setenv("DATABASE_URL", "postgresql://localhost/unused")
    monkeypatch.setenv("LLM_API_KEY", "chat-key")
    monkeypatch.setenv("EMBEDDING_API_KEY", "test-key")
    monkeypatch.setenv("EMBEDDING_BASE_URL", "https://vectors.test/v1/")
    monkeypatch.setenv("EMBEDDING_MODEL", "test-model")
    with TestClient(app) as client:
        yield client


BODY = {"query": "sql", "allowed_course_ids": []}
AUTH = {"Authorization": "Bearer test-token"}


@pytest.mark.parametrize("headers", [{}, {"Authorization": "Bearer wrong"}])
def test_auth(client, headers):
    assert client.post("/search", json=BODY, headers=headers).status_code == 401


@pytest.mark.parametrize(
    "body",
    [
        {"query": "sql"},
        {**BODY, "query": ""},
        {**BODY, "query": "x" * 2001},
        {**BODY, "allowed_course_ids": "admin"},
        {**BODY, "limit": 0},
        {**BODY, "limit": 21},
    ],
)
def test_validation(client, body):
    assert client.post("/search", json=body, headers=AUTH).status_code == 422


@pytest.mark.parametrize(
    ("embedding", "mode", "expected"),
    [
        ([1] * 1536, "hybrid", [("semantic", 0.700), ("match", 0.386)]),
        ([0] * 1536, "lexical", [("match", 1.0)]),
        ([1], "lexical", [("match", 1.0)]),
        (None, "lexical", [("match", 1.0)]),
    ],
)
def test_ranking(client, monkeypatch, embedding, mode, expected):
    def post(url, *, headers, json):
        assert url == "https://vectors.test/v1/embeddings"
        assert headers["Authorization"] == "Bearer test-key"
        assert json == {
            "input": ["sql c++ sql"],
            "model": "test-model",
            "dimensions": 1536,
        }
        if embedding is None:
            raise httpx.ConnectError("offline")
        return httpx.Response(
            200,
            request=httpx.Request("POST", url),
            json={"data": [{"embedding": embedding}]},
        )

    def candidates(pool, terms, vector, allowed, course):
        assert terms == ["sql"]
        assert vector == (embedding if mode == "hybrid" else None)
        assert (allowed, course) == (["a"], "a")
        return [
            {
                "id": name,
                "title": name,
                "content": text,
                "searchText": text,
                "cos": cos,
                "sourceType": "LESSON",
                "sourceId": name,
                "courseId": "a",
            }
            for name, text, cos in [
                ("weak", "other", 0.25 / 0.7),
                ("match", "sql", 0.123),
                ("semantic", "other", 1),
                ("third", "other", 0.4),
            ]
        ]

    # The TestClient posts via httpx too, so patch only the lifespan client.
    monkeypatch.setattr(client.app_state["client"], "post", post)
    monkeypatch.setattr(db, "candidates", candidates)
    body = {
        "query": "sql c++ sql",
        "allowed_course_ids": ["a"],
        "course_id": "a",
        "limit": 2,
    }
    response = client.post("/search", headers=AUTH, json=body)
    assert response.status_code == 200
    data = response.json()
    assert data["mode"] == mode
    assert [(r["id"], r["score"]) for r in data["results"]] == expected
    assert set(data["results"][0]) == {
        "id",
        "title",
        "content",
        "score",
        "sourceId",
        "courseId",
        "sourceType",
    }
    body["limit"] = 20
    assert "weak" not in [
        r["id"]
        for r in client.post("/search", headers=AUTH, json=body).json()["results"]
    ]


def test_sources_validation(client):
    doc = {
        "sourceType": "ARTICLE",
        "sourceId": "a",
        "courseId": None,
        "title": "t",
        "text": "body",
        "isPublic": True,
        "chunk": True,
    }
    body = {"scope": {"sourceType": "ARTICLE", "sourceId": "a"}, "documents": []}
    assert client.put("/sources", json=body).status_code == 401
    for documents in [
        [doc] * 2001,
        [{**doc, "text": "x" * 200001}],
        [{**doc, "sourceId": "b"}],
    ]:
        response = client.put(
            "/sources", headers=AUTH, json={**body, "documents": documents}
        )
        assert response.status_code == 422

    for scope in [body["scope"], {"courseId": "c"}]:
        response = client.put(
            "/sources",
            headers=AUTH,
            json={"scope": scope, "documents": [{**doc, "courseId": "c"}]},
        )
        assert response.status_code == 422
