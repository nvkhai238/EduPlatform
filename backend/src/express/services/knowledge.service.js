const { Prisma } = require('@prisma/client');
const { prisma } = require('../lib/prisma');
const { embed } = require('../lib/llm');
const { accessibleCourseIds } = require('../lib/access');
const { fold, tokenize, chunkText, bm25Scores } = require('../lib/text');

const EMBED_BATCH = 64;
const EMBEDDING_DIMENSIONS = 1536;
const CANDIDATES = 30;
const chains = new Map();

const toVector = (values) => `[${values.join(',')}]`;

async function ragRequest(path, method, body, timeout) {
  const response = await fetch(
    `${process.env.RAG_SERVICE_URL.replace(/\/$/, '')}${path}`,
    {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.RAG_SERVICE_TOKEN}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    },
  );
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function replaceSources(scope, documents) {
  if (process.env.RAG_SERVICE_URL) {
    try {
      const { chunks } = await ragRequest(
        '/sources',
        'PUT',
        { scope, documents },
        60000,
      );
      if (!Number.isSafeInteger(chunks) || chunks < 0)
        throw new Error('Invalid sources response');
      return chunks;
    } catch (error) {
      console.warn(
        'RAG service failed, using in-process indexing:',
        error.message,
      );
    }
  }
  await prisma.knowledgeChunk.deleteMany({ where: scope });
  return saveChunks(
    documents.flatMap(({ text, chunk, ...row }) =>
      (chunk ? chunkText(text) : [text]).map((content) => ({
        ...row,
        content,
      })),
    ),
  );
}

async function saveChunks(rows) {
  if (!rows.length) return 0;

  const created = await prisma.knowledgeChunk.createManyAndReturn({
    data: rows.map((row) => ({
      ...row,
      searchText: fold(`${row.title} ${row.content}`),
    })),
    select: { id: true },
  });
  await prisma.$executeRaw`
    UPDATE "knowledge_chunks" SET "tsv" = to_tsvector('simple', "searchText")
    WHERE "id" = ANY(${created.map((c) => c.id)}::text[])`;

  for (let i = 0; i < rows.length; i += EMBED_BATCH) {
    const batch = rows.slice(i, i + EMBED_BATCH);
    const vectors = await embed(
      batch.map((row) => `${row.title}\n${row.content}`),
    );
    if (!vectors) break;
    const usable = vectors
      .map((vector, j) => ({ id: created[i + j].id, vector }))
      .filter(({ vector }) => vector?.length === EMBEDDING_DIMENSIONS);
    if (usable.length !== vectors.length) {
      console.warn(
        `Embedding model must return ${EMBEDDING_DIMENSIONS} dimensions; some chunks stay lexical-only.`,
      );
    }
    if (!usable.length) continue;
    await prisma.$executeRaw`
      UPDATE "knowledge_chunks" k SET "embedding" = v.e::vector
      FROM unnest(${usable.map((u) => u.id)}::text[], ${usable.map((u) => toVector(u.vector))}::text[]) AS v(id, e)
      WHERE k."id" = v.id`;
  }
  return rows.length;
}

const knowledgeService = {
  /** Rebuilds all chunks of one course. Unpublished or deleted courses end up with no chunks. */
  async indexCourse(courseId) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        category: true,
        teacher: { select: { name: true } },
        sections: {
          orderBy: { order: 'asc' },
          include: { lessons: { orderBy: { position: 'asc' } } },
        },
      },
    });

    if (!course?.isPublished) return replaceSources({ courseId }, []);

    const outline = course.sections
      .map(
        (section) =>
          `${section.title}: ${section.lessons.map((lesson) => lesson.title).join(', ')}`,
      )
      .join('\n');

    const rows = [
      {
        sourceType: 'COURSE',
        sourceId: course.id,
        courseId: course.id,
        title: `Course: ${course.title}`,
        chunk: false,
        isPublic: true,
        text: [
          course.description,
          `Level: ${course.level}. Category: ${course.category?.name || 'General'}. Instructor: ${course.teacher.name}.`,
          `Curriculum:\n${outline}`,
        ].join('\n'),
      },
    ];

    for (const section of course.sections) {
      for (const lesson of section.lessons) {
        // Seeded/auto descriptions often repeat the first line of the content; skip the duplicate.
        const description =
          lesson.description && !lesson.content?.includes(lesson.description)
            ? lesson.description
            : null;
        const body = [description, lesson.content].filter(Boolean).join('\n\n');
        rows.push({
          sourceType: 'LESSON',
          sourceId: lesson.id,
          courseId: course.id,
          title: `${course.title} / ${lesson.title}`,
          text: body || lesson.title,
          chunk: true,
          isPublic: lesson.isFree,
        });
      }
    }

    return replaceSources({ courseId }, rows);
  },

  async indexArticle(articleId) {
    const article = await prisma.article.findUnique({
      where: { id: articleId },
    });
    const scope = { sourceType: 'ARTICLE', sourceId: articleId };
    if (article?.status !== 'PUBLISHED') return replaceSources(scope, []);

    return replaceSources(scope, [
      {
        ...scope,
        courseId: null,
        title: `Article: ${article.title}`,
        text: [article.excerpt, article.content].filter(Boolean).join('\n\n'),
        chunk: true,
        isPublic: true,
      },
    ]);
  },

  async reindexAll() {
    await prisma.knowledgeChunk.deleteMany({});
    const [courses, articles] = await Promise.all([
      prisma.course.findMany({
        where: { isPublished: true },
        select: { id: true },
      }),
      prisma.article.findMany({
        where: { status: 'PUBLISHED' },
        select: { id: true },
      }),
    ]);

    let chunks = 0;
    for (const course of courses) chunks += await this.indexCourse(course.id);
    for (const article of articles)
      chunks += await this.indexArticle(article.id);
    return { courses: courses.length, articles: articles.length, chunks };
  },

  /**
   * Runs indexing in the background so CMS writes stay fast. Jobs for the same key run one after
   * another, so concurrent edits cannot interleave a delete with another job's insert.
   * shortcut: the lock is per process; with several API instances move this to a job queue.
   */
  queue(key, fn) {
    const job = (chains.get(key) || Promise.resolve())
      .then(fn)
      .catch((error) =>
        console.error(`Knowledge indexing failed (${key}):`, error),
      );
    chains.set(key, job);
    job.then(() => chains.get(key) === job && chains.delete(key));
  },

  /**
   * Hybrid retrieval inside PostgreSQL: up to 30 full-text candidates and 30 nearest vectors, both
   * filtered by what the user may read, then re-scored as 0.7 * cosine + 0.3 * BM25 (BM25 only
   * without embeddings).
   */
  async retrieve(query, { user, courseId, limit = 5 } = {}) {
    const allowed = await accessibleCourseIds(user);
    if (process.env.RAG_SERVICE_URL) {
      try {
        const { results } = await ragRequest(
          '/search',
          'POST',
          {
            query,
            allowed_course_ids: allowed,
            course_id: courseId ?? null,
            limit,
          },
          5000,
        );
        if (!Array.isArray(results)) throw new Error('Invalid search response');
        return results;
      } catch (error) {
        console.warn(
          'RAG service failed, using in-process retrieval:',
          error.message,
        );
      }
    }
    const accessFilter =
      allowed === null
        ? Prisma.sql`TRUE`
        : Prisma.sql`("isPublic" OR "courseId" = ANY(${allowed}::text[]))`;
    const courseFilter = courseId
      ? Prisma.sql`AND "courseId" = ${courseId}`
      : Prisma.empty;

    const queryTokens = tokenize(query);
    // to_tsquery syntax is strict; keep plain alphanumeric terms only.
    const terms = [...new Set(queryTokens)].filter((t) =>
      /^[a-z0-9]+$/.test(t),
    );
    const [queryVector] = (await embed([query])) || [];
    const vector =
      queryVector?.length === EMBEDDING_DIMENSIONS
        ? toVector(queryVector)
        : null;

    const [lexicalIds, vectorIds] = await Promise.all([
      terms.length
        ? prisma.$queryRaw`
            SELECT "id" FROM "knowledge_chunks"
            WHERE ${accessFilter} ${courseFilter}
              -- Same expression as knowledge_chunks_tsv_idx, so the GIN index is used.
              AND coalesce("tsv", ''::tsvector) @@ to_tsquery('simple', ${terms.join(' | ')})
            ORDER BY ts_rank("tsv", to_tsquery('simple', ${terms.join(' | ')})) DESC
            LIMIT ${CANDIDATES}`
        : [],
      vector
        ? prisma.$queryRaw`
            SELECT "id" FROM "knowledge_chunks"
            WHERE ${accessFilter} ${courseFilter} AND "embedding" IS NOT NULL
            ORDER BY "embedding" <=> ${vector}::vector
            LIMIT ${CANDIDATES}`
        : [],
    ]);

    const ids = [
      ...new Set([...lexicalIds, ...vectorIds].map((row) => row.id)),
    ];
    if (!ids.length) return [];

    const chunks = await prisma.$queryRaw`
      SELECT "id", "sourceType", "sourceId", "courseId", "title", "content", "searchText",
        ${vector ? Prisma.sql`CASE WHEN "embedding" IS NULL THEN 0 ELSE 1 - ("embedding" <=> ${vector}::vector) END` : Prisma.sql`0`}::float8 AS "cos"
      FROM "knowledge_chunks" WHERE "id" = ANY(${ids}::text[])`;

    const lexical = bm25Scores(
      queryTokens,
      chunks.map((chunk) => tokenize(chunk.searchText)),
    );
    const maxLexical = Math.max(...lexical) || 1;

    return (
      chunks
        .map((chunk, i) => {
          const lex = lexical[i] / maxLexical;
          return { chunk, score: vector ? 0.7 * chunk.cos + 0.3 * lex : lex };
        })
        // Lexical scores are normalized to the best hit; weak matches are mostly shared common words.
        .filter((item) => item.score > (vector ? 0.25 : 0.3))
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(({ chunk, score }) => ({
          id: chunk.id,
          sourceType: chunk.sourceType,
          sourceId: chunk.sourceId,
          courseId: chunk.courseId,
          title: chunk.title,
          content: chunk.content,
          score: Number(score.toFixed(3)),
        }))
    );
  },

  async stats() {
    const [total, embedded, byType] = await Promise.all([
      prisma.knowledgeChunk.count(),
      prisma.$queryRaw`SELECT count(*)::int AS n FROM "knowledge_chunks" WHERE "embedding" IS NOT NULL`.then(
        ([row]) => row.n,
      ),
      prisma.knowledgeChunk.groupBy({
        by: ['sourceType'],
        _count: { _all: true },
      }),
    ]);
    return {
      total,
      embedded,
      byType: Object.fromEntries(
        byType.map((row) => [row.sourceType, row._count._all]),
      ),
    };
  },
};

module.exports = { knowledgeService };
