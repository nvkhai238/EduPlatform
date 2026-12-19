const test = require('node:test');
const assert = require('node:assert/strict');

// Prisma initializes on import. All database reads in these tests are stubbed.
process.env.DATABASE_URL ||= 'postgresql://localhost/test';
process.env.RAG_SERVICE_URL = 'http://rag.test/';
process.env.RAG_SERVICE_TOKEN = 'test-token';
process.env.EMBEDDING_MODEL = 'none';
const database = require('../lib/prisma');
const rows = [];
database.prisma = { $queryRaw: async () => rows.shift() };
const { knowledgeService } = require('./knowledge.service');

const chunk = {
  id: '1',
  sourceType: 'LESSON',
  sourceId: '2',
  courseId: '3',
  title: 'Title',
  content: 'Text',
};

test('remote search sends the Node access scope and token and returns the passages', async (t) => {
  const results = [{ ...chunk, score: 0.625 }];
  const fetch = t.mock.method(global, 'fetch', async () =>
    Response.json({ results, mode: 'hybrid' }),
  );
  for (const [user, allowed] of [
    [undefined, []],
    [{ role: 'ADMIN' }, null],
  ]) {
    assert.deepEqual(
      await knowledgeService.retrieve('sql', { user, courseId: '3', limit: 2 }),
      results,
    );
    const [url, options] = fetch.mock.calls.at(-1).arguments;
    assert.equal(url, 'http://rag.test/search');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.Authorization, 'Bearer test-token');
    assert.deepEqual(JSON.parse(options.body), {
      query: 'sql',
      allowed_course_ids: allowed,
      course_id: '3',
      limit: 2,
    });
  }
});

test('a failed service call still returns locally retrieved passages', async (t) => {
  t.mock.method(
    global,
    'fetch',
    async () => new Response(null, { status: 503 }),
  );
  rows.push([{ id: '1' }], [{ ...chunk, cos: 0, searchText: 'sql' }]);
  assert.deepEqual(await knowledgeService.retrieve('sql'), [
    { ...chunk, score: 1 },
  ]);
});

test('remote indexing sends whole documents with Node visibility and chunk flags', async (t) => {
  const db = database.prisma;
  db.course = {
    findUnique: async () => ({
      id: 'c',
      isPublished: true,
      title: 'Course',
      description: 'Overview',
      level: 'BASIC',
      teacher: { name: 'Ada' },
      sections: [
        {
          title: 'First',
          lessons: [
            {
              id: 'l',
              title: 'Intro',
              description: 'Intro',
              content: 'Intro'.repeat(500),
              isFree: false,
            },
          ],
        },
      ],
    }),
  };
  db.article = { findUnique: async () => null };
  const fetch = t.mock.method(global, 'fetch', async () =>
    Response.json({ chunks: 4, embedded: 0 }),
  );
  assert.equal(await knowledgeService.indexCourse('c'), 4);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, 'http://rag.test/sources');
  assert.equal(options.method, 'PUT');
  assert.equal(options.headers.Authorization, 'Bearer test-token');
  assert.deepEqual(JSON.parse(options.body), {
    scope: { courseId: 'c' },
    documents: [
      {
        sourceType: 'COURSE',
        sourceId: 'c',
        courseId: 'c',
        title: 'Course: Course',
        chunk: false,
        isPublic: true,
        text: 'Overview\nLevel: BASIC. Category: General. Instructor: Ada.\nCurriculum:\nFirst: Intro',
      },
      {
        sourceType: 'LESSON',
        sourceId: 'l',
        courseId: 'c',
        title: 'Course / Intro',
        chunk: true,
        isPublic: false,
        text: 'Intro'.repeat(500),
      },
    ],
  });
  await knowledgeService.indexArticle('a');
  assert.deepEqual(JSON.parse(fetch.mock.calls[1].arguments[1].body), {
    scope: { sourceType: 'ARTICLE', sourceId: 'a' },
    documents: [],
  });
});

test('failed remote indexing replaces the article locally with folded, split chunks', async (t) => {
  const db = database.prisma;
  db.article = {
    findUnique: async () => ({
      id: 'a',
      title: 'Đề',
      status: 'PUBLISHED',
      content: 'x'.repeat(901),
    }),
  };
  db.knowledgeChunk = {
    deleteMany: t.mock.fn(),
    createManyAndReturn: t.mock.fn(async () => [{ id: '1' }, { id: '2' }]),
  };
  db.$executeRaw = t.mock.fn();
  t.mock.method(
    global,
    'fetch',
    async () => new Response(null, { status: 503 }),
  );
  assert.equal(await knowledgeService.indexArticle('a'), 2);
  assert.deepEqual(
    db.knowledgeChunk.deleteMany.mock.calls[0].arguments[0].where,
    { sourceType: 'ARTICLE', sourceId: 'a' },
  );
  const { data } =
    db.knowledgeChunk.createManyAndReturn.mock.calls[0].arguments[0];
  assert.deepEqual(
    data.map((r) => r.content.length),
    [900, 1],
  );
  assert.equal(data[1].searchText, 'article: de x');
});
