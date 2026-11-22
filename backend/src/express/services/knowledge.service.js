const { prisma } = require('../lib/prisma');
const { embed } = require('../lib/llm');
const { tokenize, chunkText, bm25Scores, cosine } = require('../lib/text');

const EMBED_BATCH = 64;
const chains = new Map();

async function saveChunks(rows) {
  if (!rows.length) return 0;

  const vectors = [];
  for (let i = 0; i < rows.length; i += EMBED_BATCH) {
    const batch = rows.slice(i, i + EMBED_BATCH);
    const result = await embed(batch.map((row) => `${row.title}\n${row.content}`));
    vectors.push(...(result || batch.map(() => [])));
  }

  await prisma.knowledgeChunk.createMany({
    data: rows.map((row, i) => ({ ...row, embedding: vectors[i] })),
  });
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

    await prisma.knowledgeChunk.deleteMany({ where: { courseId } });
    if (!course || !course.isPublished) return 0;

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
        content: [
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
          lesson.description && !lesson.content?.includes(lesson.description) ? lesson.description : null;
        const body = [description, lesson.content].filter(Boolean).join('\n\n');
        for (const piece of chunkText(body || lesson.title)) {
          rows.push({
            sourceType: 'LESSON',
            sourceId: lesson.id,
            courseId: course.id,
            title: `${course.title} / ${lesson.title}`,
            content: piece,
          });
        }
      }
    }

    return saveChunks(rows);
  },

  async indexArticle(articleId) {
    const article = await prisma.article.findUnique({ where: { id: articleId } });
    await prisma.knowledgeChunk.deleteMany({
      where: { sourceType: 'ARTICLE', sourceId: articleId },
    });
    if (!article || article.status !== 'PUBLISHED') return 0;

    const body = [article.excerpt, article.content].filter(Boolean).join('\n\n');
    return saveChunks(
      chunkText(body).map((piece) => ({
        sourceType: 'ARTICLE',
        sourceId: article.id,
        courseId: null,
        title: `Article: ${article.title}`,
        content: piece,
      })),
    );
  },

  async reindexAll() {
    await prisma.knowledgeChunk.deleteMany({});
    const [courses, articles] = await Promise.all([
      prisma.course.findMany({ where: { isPublished: true }, select: { id: true } }),
      prisma.article.findMany({ where: { status: 'PUBLISHED' }, select: { id: true } }),
    ]);

    let chunks = 0;
    for (const course of courses) chunks += await this.indexCourse(course.id);
    for (const article of articles) chunks += await this.indexArticle(article.id);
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
      .catch((error) => console.error(`Knowledge indexing failed (${key}):`, error));
    chains.set(key, job);
    job.then(() => chains.get(key) === job && chains.delete(key));
  },

  /**
   * Hybrid retrieval: BM25 always, blended with cosine similarity when embeddings exist.
   * shortcut: scores every chunk in memory, fine to ~10k chunks; move to pgvector + tsvector beyond that.
   */
  async retrieve(query, { courseId, limit = 5 } = {}) {
    const chunks = await prisma.knowledgeChunk.findMany({
      where: courseId ? { courseId } : undefined,
    });
    if (!chunks.length) return [];

    const lexical = bm25Scores(
      tokenize(query),
      chunks.map((chunk) => tokenize(`${chunk.title} ${chunk.content}`)),
    );
    const maxLexical = Math.max(...lexical) || 1;

    const hasVectors = chunks.some((chunk) => chunk.embedding.length);
    const [queryVector] = (hasVectors && (await embed([query]))) || [];

    return chunks
      .map((chunk, i) => {
        const lex = lexical[i] / maxLexical;
        const score = queryVector
          ? 0.7 * cosine(queryVector, chunk.embedding) + 0.3 * lex
          : lex;
        return { chunk, score };
      })
      // Lexical scores are normalized to the best hit; weak matches are mostly shared common words.
      .filter((item) => item.score > (queryVector ? 0.25 : 0.3))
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
      }));
  },

  async stats() {
    const [total, embedded, byType] = await Promise.all([
      prisma.knowledgeChunk.count(),
      prisma.knowledgeChunk.count({ where: { NOT: { embedding: { isEmpty: true } } } }),
      prisma.knowledgeChunk.groupBy({ by: ['sourceType'], _count: { _all: true } }),
    ]);
    return {
      total,
      embedded,
      byType: Object.fromEntries(byType.map((row) => [row.sourceType, row._count._all])),
    };
  },
};

module.exports = { knowledgeService };
