process.env.LLM_ORDER = 'primary';
// Practice, interviews, assignments, course from a document, email verification and AI ceilings,
// against a real database with the LLM's HTTP call and the mailbox replaced.
process.env.LLM_API_KEY = 'test';
process.env.LLM_BASE_URL = 'https://llm.test';
process.env.EMBEDDING_MODEL = 'none';
process.env.RAG_SERVICE_URL = '';
process.env.SMTP_HOST = 'smtp.test';
process.env.SMTP_USER = 'support@test.dev';
process.env.SMTP_PASSWORD = 'x';
process.env.CORS_ORIGIN = 'https://app.test';
process.env.AI_UNVERIFIED_DAILY_TOKENS = '50';
process.env.AI_SITE_DAILY_TOKENS = '1000000000';
process.env.SIGNUP_LIMIT = '3';
process.env.RECAPTCHA_SECRET_KEY = '';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const { createApp } = require('../app');
const { prisma } = require('../lib/prisma');
const { mailService } = require('../services/mail.service');

const app = createApp();
const tag = crypto.randomBytes(4).toString('hex');
const u = {};
let course;
let lesson;
/** Answers of the fake LLM, taken in order; null means the provider is down. */
let replies = [];
let prompts = [];
let mails = [];

const call = (who, method, path, body) => {
  const req = request(app)[method](`/api${path}`);
  if (who) req.set('Authorization', `Bearer ${jwt.sign({ sub: u[who].id }, process.env.JWT_SECRET)}`);
  return body ? req.send(body) : req;
};
const progressOf = async (who) => (await call(who, 'get', `/courses/${course.id}/progress`).expect(200)).body.completedLessonIds;

test.before(async () => {
  for (const [key, role] of [['teacher', 'TEACHER'], ['rival', 'TEACHER'], ['student', 'STUDENT'], ['peer', 'STUDENT'], ['outsider', 'STUDENT']]) {
    u[key] = await prisma.user.create({ data: { name: key, email: `coach-${key}-${tag}@test.dev`, password: 'x', role, emailVerifiedAt: new Date() } });
  }
  const quiz = [
    { prompt: 'Which search needs a sorted array?', options: ['Binary search', 'Linear search'], correctIndex: 0, position: 0 },
    { prompt: 'What does a hash table use to find a value?', options: ['A key', 'An index'], correctIndex: 0, position: 1 },
  ];
  course = await prisma.course.create({
    data: {
      title: `Coach ${tag}`,
      description: 'd',
      isPublished: true,
      teacherId: u.teacher.id,
      sections: {
        create: {
          title: 'S',
          order: 0,
          lessons: {
            create: [
              { title: 'Searching', position: 0, type: 'TEXT', content: 'Binary search works only on a sorted array and halves the range at every step. A hash table finds a value by its key.' },
              { title: 'Quiz', position: 1, type: 'QUIZ', quizQuestions: { create: quiz } },
              { title: 'Sum', position: 2, type: 'ASSIGNMENT', content: 'Write sum(list).' },
            ],
          },
        },
      },
      enrollments: { create: [{ studentId: u.student.id }, { studentId: u.peer.id }] },
    },
    include: { sections: { include: { lessons: { orderBy: { position: 'asc' } } } } },
  });
  const [text, quizLesson, assignment] = course.sections[0].lessons;
  lesson = { text, quiz: quizLesson, assignment };
  await require('../services/knowledge.service').knowledgeService.indexCourse(course.id);
});

test.beforeEach((t) => {
  replies = [];
  prompts = [];
  mails = [];
  t.mock.method(console, 'warn', () => {});
  t.mock.method(mailService, 'send', async (message) => void mails.push(message));
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    prompts.push(JSON.parse(options.body).messages.map((m) => m.content).join('\n'));
    const reply = replies.shift();
    if (!reply) return new Response('down', { status: 500 });
    const content = typeof reply === 'string' ? reply : JSON.stringify(reply);
    return Response.json({ choices: [{ message: { content } }], usage: { total_tokens: 10 } });
  });
});

test.after(async () => {
  const mine = { email: { contains: tag } };
  await prisma.course.deleteMany({ where: { teacher: mine } });
  await prisma.progress.deleteMany({ where: { student: mine } });
  await prisma.user.deleteMany({ where: mine });
  await prisma.$disconnect();
});

test('practice: written from mistakes, key hidden until graded, graded once, private', async () => {
  await call('student', 'post', '/practice', {}).expect(422);
  await call('student', 'post', `/lessons/${lesson.quiz.id}/quiz/attempts`, { answers: [1, 0] }).expect(201);

  const question = (prompt) => ({ source: 1, prompt, options: ['right', 'w1', 'w2', 'w3'], correctIndex: 0, explanation: 'because' });
  // The first answer is broken JSON: it is asked once more.
  replies = ['not json', { questions: [question('P1'), question('P2'), { ...question('bad source'), source: 99 }] }];
  const { body: set } = await call('student', 'post', '/practice', {}).expect(201);
  assert.match(prompts[0], /Which search needs a sorted array/);
  assert.ok(!prompts[0].includes('What does a hash table use'), 'right answers are not practiced');
  assert.deepEqual(set.questions.map((q) => q.prompt), ['P1', 'P2']);
  assert.ok(!JSON.stringify(set).includes('correctIndex'));

  assert.equal((await call('student', 'get', '/practice').expect(200)).body.open.id, set.id);
  const right = set.questions[0].options.indexOf('right');
  const wrong = set.questions[1].options.indexOf('w1');
  await call('peer', 'post', `/practice/${set.id}/submit`, { answers: [right, wrong] }).expect(404);
  await call('student', 'post', `/practice/${set.id}/submit`, { answers: [right] }).expect(400);
  const { body: result } = await call('student', 'post', `/practice/${set.id}/submit`, { answers: [right, wrong] }).expect(200);
  assert.equal(result.score, 50);
  assert.deepEqual(result.results.map((r) => r.correct), [true, false]);
  assert.equal(result.results[0].lesson.id, lesson.text.id);
  await call('student', 'post', `/practice/${set.id}/submit`, { answers: [right, right] }).expect(409);

  const { body: overview } = await call('student', 'get', '/practice').expect(200);
  assert.equal(overview.open, null);
  assert.deepEqual(overview.topics.map((x) => [x.lesson.title, x.wrong, x.answered]).sort(), [['Quiz', 1, 2], ['Searching', 1, 2]]);
});

test('practice on a chosen course uses only lessons the learner may read', async () => {
  await call('outsider', 'post', '/practice', { courseId: course.id }).expect(422);
  assert.equal(prompts.length, 0);
});

test('interview: one question at a time, then a report; no double answers', async () => {
  const setup = { topic: 'algorithms', level: 'junior', language: 'en' };
  await call('student', 'post', '/interviews', { ...setup, topic: 'cooking' }).expect(400);
  await call('student', 'post', '/interviews', setup).expect(503);

  replies = [{ question: 'Q1?' }];
  let { body: interview } = await call('student', 'post', '/interviews', setup).expect(201);
  const path = `/interviews/${interview.id}`;
  await call('peer', 'get', path).expect(404);

  for (let turn = 0; turn < 5; turn += 1) {
    replies = [{ score: turn * 2, feedback: 'f', better: 'b', ...(turn < 4 ? { question: `Q${turn + 2}?` } : {}) }];
    const answer = call('student', 'post', `${path}/answers`, { turn, answer: `my answer ${turn}` });
    // The report call after the last answer fails here.
    if (turn < 4) ({ body: interview } = await answer.expect(200));
    else await answer.expect(503);
  }
  await call('student', 'post', `${path}/answers`, { turn: 4, answer: 'again' }).expect(409);

  replies = [{ summary: 's', strengths: ['a'], improvements: ['b'], study: ['binary search sorted array'] }];
  ({ body: interview } = await call('student', 'post', `${path}/finish`).expect(200));
  assert.equal(interview.score, 40);
  assert.deepEqual(interview.report.lessons.map((l) => l.id), [lesson.text.id]);
  assert.equal(interview.turns.length, 5);
  await call('peer', 'delete', path).expect(404);
  await call('student', 'delete', path).expect(204);
});

test('assignment: setup, AI grade, teacher override, lesson completion', async () => {
  const path = `/lessons/${lesson.assignment.id}`;
  const setup = {
    kind: 'CODE',
    starterCode: 'function sum(list) {}',
    tests: [{ call: 'sum([1, 2])', expected: 3 }],
    rubric: [{ name: 'Correct', points: 6 }, { name: 'Readable', points: 4 }],
  };
  await call('rival', 'put', `${path}/assignment`, setup).expect(404);
  await call('student', 'put', `${path}/assignment`, setup).expect(403);
  await call('teacher', 'put', `${path}/assignment`, { ...setup, tests: [{ call: 'sum()' }] }).expect(400);
  await call('teacher', 'put', `${path}/assignment`, setup).expect(200);
  await call('outsider', 'get', `${path}/assignment`).expect(403);
  await call('outsider', 'post', `${path}/submissions`, { content: 'x' }).expect(403);

  // Marks above the rubric are cut, so a tricked model cannot hand out more than 100.
  const grade = (a, b) => ({ criteria: [{ points: a, comment: 'c1' }, { points: b, comment: 'c2' }], summary: 's', suggestions: [] });
  replies = [grade(3, -5)];
  let { body } = await call('student', 'post', `${path}/submissions`, { content: 'function sum() {}' }).expect(201);
  assert.equal(body.submission.score, 30);
  assert.deepEqual(await progressOf('student'), []);
  replies = [grade(999, 4)];
  ({ body } = await call('student', 'post', `${path}/submissions`, { content: 'better' }).expect(201));
  assert.equal(body.submission.score, 100);
  assert.deepEqual(await progressOf('student'), [lesson.assignment.id]);

  // AI down: the work is kept and waits for the teacher, who is told about it.
  ({ body } = await call('peer', 'post', `${path}/submissions`, { content: 'mine' }).expect(201));
  assert.equal(body.submission.score, null);
  const inbox = (await call('teacher', 'get', '/notifications').expect(200)).body.items;
  assert.ok(inbox.some((n) => n.type === 'SUBMISSION'));

  const { body: list } = await call('teacher', 'get', '/submissions').expect(200);
  assert.deepEqual([list.length, list[0].student.name], [3, 'peer']);
  assert.ok(!JSON.stringify(list).includes('@test.dev'));
  assert.equal((await call('rival', 'get', '/submissions').expect(200)).body.length, 0);
  await call('student', 'get', '/submissions').expect(403);

  await call('rival', 'patch', `/submissions/${list[0].id}`, { score: 100 }).expect(404);
  await call('teacher', 'patch', `/submissions/${list[0].id}`, { score: 80, note: 'Good' }).expect(200);
  assert.deepEqual(await progressOf('peer'), [lesson.assignment.id]);
  assert.ok((await call('peer', 'get', '/notifications').expect(200)).body.items.some((n) => n.type === 'GRADED'));
  const mine = (await call('peer', 'get', `${path}/assignment`).expect(200)).body.submissions;
  assert.deepEqual([mine.length, mine[0].score, mine[0].teacherNote, mine[0].gradedBy], [1, 80, 'Good', 'TEACHER']);
});

test('course from a document: an unpublished draft that keeps the source text', async () => {
  const text = ['alpha', 'beta', 'gamma'].map((w) => `${w} `.repeat(200).trim()).join('\n\n');
  await call('student', 'post', '/ai/courses', { text }).expect(403);
  await call('teacher', 'post', '/ai/courses', { text: 'too short' }).expect(400);

  replies = [{ title: 'Doc', description: 'd', level: 'BEGINNER', sections: [{ title: 'One', lessons: [{ title: 'A', parts: [1] }, { title: 'Nothing', parts: [42] }] }] }];
  const { body: draft } = await call('teacher', 'post', '/ai/courses', { text }).expect(201);
  assert.deepEqual(draft.sections[0].lessons.map((l) => l.title), ['A']);
  assert.equal(draft.unusedParts, draft.parts - 1);
  await call('student', 'get', `/courses/${draft.id}`).expect(404);

  const [section] = draft.sections;
  const [first] = section.lessons;
  const content = async () => (await prisma.lesson.findUnique({ where: { id: first.id } })).content;
  await call('rival', 'post', `/lessons/${first.id}/rewrite`).expect(404);
  await call('teacher', 'post', `/lessons/${first.id}/rewrite`).expect(503);
  assert.match(await content(), /^alpha/, 'a failed rewrite keeps the source');
  replies = ['After this lesson you can explain alpha. '.repeat(5)];
  await call('teacher', 'post', `/lessons/${first.id}/rewrite`).expect(200);
  assert.match(await content(), /^After this lesson/);

  await call('rival', 'post', `/sections/${section.id}/quiz`).expect(404);
  replies = [{ questions: [{ prompt: 'Q', options: ['yes', 'no'], correctIndex: 0 }] }];
  const { body: quiz } = await call('teacher', 'post', `/sections/${section.id}/quiz`).expect(201);
  const [saved] = await prisma.quizQuestion.findMany({ where: { lessonId: quiz.id } });
  assert.equal(saved.options[saved.correctIndex], 'yes');
});

test('email verification: small AI quota until the link is opened', async () => {
  const email = `coach-new-${tag}@test.dev`;
  const { body } = await call(null, 'post', '/auth/register', { email, password: 'secret-pass', name: 'New' }).expect(201);
  u.fresh = { id: body.user.id };
  const token = mails[0].text.match(/verify-email\?token=(\S+)/)[1];
  assert.equal((await call('fresh', 'get', '/ai/usage').expect(200)).body.limit, 50);

  await prisma.aiUsage.create({ data: { userId: u.fresh.id, day: require('../lib/day').localDay(), tokens: 60 } });
  const blocked = await call('fresh', 'post', '/ai/chat', { message: 'hi' }).expect(429);
  assert.equal(blocked.body.code, 'AI_VERIFY_EMAIL');

  // A verification link is not a sign-in token, and a sign-in token is not a verification link.
  await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`).expect(401);
  await call(null, 'post', '/auth/verify-email', { token: body.access_token }).expect(400);
  await call(null, 'post', '/auth/verify-email', { token }).expect(204);
  const usage = (await call('fresh', 'get', '/ai/usage').expect(200)).body;
  assert.deepEqual([usage.mustVerify, usage.limit > 50], [false, true]);

  mails = [];
  await call('fresh', 'post', '/auth/verify-email/resend').expect(204);
  assert.equal(mails.length, 0, 'nothing to resend once verified');
});

test('the site-wide ceiling stops everybody', async (t) => {
  t.after(() => (process.env.AI_SITE_DAILY_TOKENS = '1000000000'));
  process.env.AI_SITE_DAILY_TOKENS = '1';
  const { body } = await call('student', 'post', '/practice', {}).expect(429);
  assert.equal(body.code, 'AI_SITE_QUOTA');
});

test('sign-ups and password guesses are limited', async () => {
  const signUp = (n) => call(null, 'post', '/auth/register', { email: `coach-many${n}-${tag}@test.dev`, password: 'secret-pass', name: 'M' });
  await signUp(1).expect(201);
  await signUp(2).expect(201);
  await signUp(3).expect(429);

  const guess = () => call(null, 'post', '/auth/login', { email: `coach-new-${tag}@test.dev`, password: 'nope' });
  for (let i = 0; i < 20; i += 1) await guess().expect(401);
  await guess().expect(429);
});
