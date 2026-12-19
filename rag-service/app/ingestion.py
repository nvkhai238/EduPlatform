import json
from typing import Literal
from uuid import uuid4

from pydantic import BaseModel, Field, model_validator

from .embeddings import embed_batch
from .text import chunk_text, fold


class CourseScope(BaseModel, extra="forbid"):
    courseId: str


class ArticleScope(BaseModel, extra="forbid"):
    sourceType: Literal["ARTICLE"]
    sourceId: str


class Document(BaseModel):
    sourceType: Literal["COURSE", "LESSON", "ARTICLE"]
    sourceId: str
    courseId: str | None
    title: str
    text: str = Field(max_length=200_000)
    isPublic: bool
    chunk: bool


class Sources(BaseModel):
    scope: CourseScope | ArticleScope
    documents: list[Document] = Field(max_length=2000)

    @model_validator(mode="after")
    def check_scope(self):
        for doc in self.documents:
            if isinstance(self.scope, CourseScope):
                matches = (
                    doc.sourceType != "ARTICLE" and doc.courseId == self.scope.courseId
                )
            else:
                matches = (
                    doc.sourceType == "ARTICLE"
                    and doc.sourceId == self.scope.sourceId
                    and doc.courseId is None
                )
            if not matches:
                raise ValueError("Document falls outside replacement scope")
        return self


def replace_sources(body, pool, config, client):
    rows = []
    for doc in body.documents:
        for content in chunk_text(doc.text) if doc.chunk else [doc.text]:
            # PostgreSQL text uses Unicode scalars even if a JS hard split bisects a pair.
            content = content.encode("utf-16-le", "surrogatepass").decode(
                "utf-16-le", "replace"
            )
            rows.append(
                {
                    "id": str(uuid4()),
                    "sourceType": doc.sourceType,
                    "sourceId": doc.sourceId,
                    "courseId": doc.courseId,
                    "title": doc.title,
                    "content": content,
                    "isPublic": doc.isPublic,
                    "searchText": fold(f"{doc.title} {content}"),
                }
            )

    # Commit visibility before embedding so slow responses can update only their own chunk IDs.
    with pool.connection() as conn, conn.cursor() as cur:
        if isinstance(body.scope, CourseScope):
            cur.execute(
                'DELETE FROM knowledge_chunks WHERE "courseId" = %s',
                (body.scope.courseId,),
            )
        else:
            cur.execute(
                """DELETE FROM knowledge_chunks WHERE "sourceType" = 'ARTICLE' AND "sourceId" = %s""",
                (body.scope.sourceId,),
            )
        cur.executemany(
            """INSERT INTO knowledge_chunks
            (id, "sourceType", "sourceId", "courseId", title, content, "isPublic", "searchText", tsv, embedding)
            VALUES (%(id)s, %(sourceType)s, %(sourceId)s, %(courseId)s, %(title)s, %(content)s,
                    %(isPublic)s, %(searchText)s, to_tsvector('simple', %(searchText)s), NULL)""",
            rows,
        )

    embedded = 0
    for start in range(0, len(rows), 64):
        batch = rows[start : start + 64]
        vectors = embed_batch(
            [f"{r['title']}\n{r['content']}" for r in batch], config, client
        )
        if vectors is None:
            break
        ids = []
        embeddings = []
        for row, vector in zip(batch, vectors, strict=True):
            if vector is not None:
                ids.append(row["id"])
                embeddings.append(json.dumps(vector))
        if ids:
            with pool.connection() as conn:
                cursor = conn.execute(
                    """UPDATE knowledge_chunks k SET embedding = v.e::vector
                    FROM unnest(%s::text[], %s::text[]) AS v(id, e) WHERE k.id = v.id""",
                    (ids, embeddings),
                )
                embedded += cursor.rowcount
    return {"chunks": len(rows), "embedded": embedded}
