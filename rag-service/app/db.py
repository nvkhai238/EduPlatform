import json

# Both candidate searches use the same visibility predicate. Binding the tsquery and
# vector separately keeps query text and embedding values out of the SQL string.
_VISIBLE = """(%(allowed)s::text[] IS NULL OR "isPublic" OR "courseId" = ANY(%(allowed)s::text[]))
    AND (%(course)s::text IS NULL OR "courseId" = %(course)s)"""

_SEARCH = f"""
    WITH lexical AS (
        SELECT id FROM knowledge_chunks WHERE {_VISIBLE}
          AND coalesce("tsv", ''::tsvector) @@ to_tsquery('simple', %(terms)s)
        ORDER BY ts_rank("tsv", to_tsquery('simple', %(terms)s)) DESC LIMIT 30
    ), nearest AS (
        SELECT id FROM knowledge_chunks WHERE {_VISIBLE}
          AND %(vector)s::vector IS NOT NULL AND embedding IS NOT NULL
        ORDER BY embedding <=> %(vector)s::vector LIMIT 30
    )
    SELECT id, "sourceType", "sourceId", "courseId", title, content, "searchText",
           coalesce(1 - (embedding <=> %(vector)s::vector), 0)::float8 AS cos
    FROM knowledge_chunks WHERE id IN (SELECT id FROM lexical UNION SELECT id FROM nearest)
"""


def candidates(pool, terms, vector, allowed, course):
    if not terms and vector is None:
        return []
    with pool.connection() as conn:
        return conn.execute(
            _SEARCH,
            {
                "allowed": allowed,
                "course": course or None,
                "terms": " | ".join(terms) or None,
                "vector": json.dumps(vector) if vector is not None else None,
            },
        ).fetchall()
