import logging
import math

import httpx

from .config import Config

logger = logging.getLogger(__name__)


def embed_batch(texts: list[str], config: Config, client: httpx.Client):
    if config.embedding_model == "none":
        return None
    if not config.embedding_api_key:
        logger.warning("Missing embeddings API key, using lexical retrieval")
        return None
    try:
        response = client.post(
            f"{config.embedding_base_url}/embeddings",
            headers={"Authorization": f"Bearer {config.embedding_api_key}"},
            json={
                "model": config.embedding_model,
                "input": texts,
                "dimensions": 1536,
            },
        )
        response.raise_for_status()
        items = response.json()["data"]
        vectors = [None] * len(texts)
        for position, item in enumerate(items):
            index = item.get("index", position)
            vector = item["embedding"]
            if (
                isinstance(vector, list)
                and len(vector) == 1536
                and all(
                    type(v) in (float, int)
                    and math.isfinite(v)
                    and abs(v) <= 3.4028235e38
                    for v in vector
                )
                and any(vector)
                and type(index) is int
                and 0 <= index < len(texts)
            ):
                vectors[index] = vector
            else:
                logger.warning("Invalid embedding, leaving chunk lexical-only")
        return vectors
    except (
        httpx.HTTPError,
        AttributeError,
        KeyError,
        IndexError,
        ValueError,
        TypeError,
        OverflowError,
    ) as error:
        logger.warning(
            "Embedding request failed (%s), using lexical retrieval",
            type(error).__name__,
        )
        return None


def embed(query: str, config: Config, client: httpx.Client) -> list[float] | None:
    vectors = embed_batch([query], config, client)
    return vectors[0] if vectors else None
