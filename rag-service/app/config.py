import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Config:
    database_url: str
    token: str
    embedding_model: str
    embedding_api_key: str
    embedding_base_url: str

    @classmethod
    def from_env(cls):
        token = os.environ.get("RAG_SERVICE_TOKEN", "")
        if not token.strip():
            raise ValueError("RAG_SERVICE_TOKEN is required")
        api_key = os.getenv("LLM_API_KEY") or os.getenv("OPENAI_API_KEY", "")
        base_url = os.getenv("LLM_BASE_URL") or "https://api.openai.com/v1"
        return cls(
            os.environ["DATABASE_URL"],
            token,
            os.getenv("EMBEDDING_MODEL") or "text-embedding-3-small",
            os.getenv("EMBEDDING_API_KEY") or api_key,
            (os.getenv("EMBEDDING_BASE_URL") or base_url).rstrip("/"),
        )
