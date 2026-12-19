import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Config:
    database_url: str
    token: str
    api_key: str
    base_url: str
    embedding_model: str

    @classmethod
    def from_env(cls):
        token = os.environ.get("RAG_SERVICE_TOKEN", "")
        if not token.strip():
            raise ValueError("RAG_SERVICE_TOKEN is required")
        return cls(
            os.environ["DATABASE_URL"],
            token,
            os.getenv("LLM_API_KEY") or os.getenv("OPENAI_API_KEY", ""),
            (os.getenv("LLM_BASE_URL") or "https://api.openai.com/v1").rstrip("/"),
            os.getenv("EMBEDDING_MODEL") or "text-embedding-3-small",
        )
