import re
from decimal import ROUND_HALF_UP, Decimal

from . import db
from .text import bm25_scores, tokenize


def retrieve(pool, query, allowed, course, limit, vector):
    tokens = tokenize(query)
    terms = [term for term in dict.fromkeys(tokens) if re.fullmatch("[a-z0-9]+", term)]
    chunks = db.candidates(pool, terms, vector, allowed, course)
    lexical = bm25_scores(tokens, [tokenize(chunk["searchText"]) for chunk in chunks])
    maximum = max(lexical, default=0) or 1
    hybrid = vector is not None
    ranked = []
    for chunk, raw in zip(chunks, lexical):
        lex = raw / maximum
        score = 0.7 * chunk["cos"] + 0.3 * lex if hybrid else lex
        if score > (0.25 if hybrid else 0.3):
            ranked.append((score, chunk))
    ranked.sort(key=lambda item: item[0], reverse=True)
    results = []
    for score, chunk in ranked[:limit]:
        result = {
            key: chunk[key]
            for key in ("id", "sourceType", "sourceId", "courseId", "title", "content")
        }
        # JS toFixed rounds ties up using the exact binary floating-point value.
        result["score"] = float(
            Decimal(score).quantize(Decimal("0.001"), rounding=ROUND_HALF_UP)
        )
        results.append(result)
    return {"results": results, "mode": "hybrid" if hybrid else "lexical"}
