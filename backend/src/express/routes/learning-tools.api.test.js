process.env.LLM_ORDER = 'primary';
// Reviews, discussion, announcements, notes, flashcards, certificates and profile, against a real database.
process.env.LLM_API_KEY = '';
process.env.OPENAI_API_KEY = '';
process.env.EMBEDDING_API_KEY = '';
process.env.RAG_SERVICE_URL = '';
process.env.SMTP_HOST = '';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const { createApp } = require('../app');
const { prisma } = require('../lib/prisma');
const { localDay } = require('../lib/day');

const app = createApp();
const tag = crypto.randomBytes(4).toString('hex');
const u = {};
let course;
let lessons;

/** call('student', 'get', '/notes').expect(200) */
const call = (who, method, path, body) => {
  const req = request(app)[method](`/api${path}`);
  if (who) req.set('Authorization', `Bearer ${jwt.sign({ sub: u[who].id }, process.env.JWT_SECRET)}`);
  return body ? req.send(body) : req;
};
const inbox = async (who) => (await call(who, 'get', '/notifications').expect(200)).body;

test.before(async () => {
  const password = await bcrypt.hash('old-password', 4);
  for (const [key, role] of [['teacher', 'TEACHER'], ['student', 'STUDENT'], ['peer', 'STUDENT'], ['outsider', 'STUDENT'], ['rival', 'TEACHER']]) {
    u[key] = await prisma.user.create({ data: { name: `${key} ${tag}`, email: `${key}-${tag}@test.dev`, password, role } });
  }
  course = await prisma.course.create({
    data: {
      title: `Tools ${tag}`,
      description: 'd',
      isPublished: true,
      teacherId: u.teacher.id,
      sections: {
        create: {
          title: 'S',
          order: 0,
          lessons: {
            create: [
              { title: 'L1', position: 0, type: 'TEXT', content: 'Binary search works only on sorted arrays and runs in logarithmic time. A hash table finds a value by its key in constant time on average.' },
              { title: 'L2', position: 1, type: 'TEXT' },
            ],
          },
        },
      },
      enrollments: { create: [{ studentId: u.student.id }, { studentId: u.peer.id }] },
    },
    include: { sections: { include: { lessons: { orderBy: { position: 'asc' } } } } },
  });
  lessons = course.sections[0].lessons;
});

test.after(async () => {
  const users = Object.values(u).map((x) => x.id);
  await prisma.course.deleteMany({ where: { id: course?.id } });
  await prisma.progress.deleteMany({ where: { studentId: { in: users } } });
  await prisma.user.deleteMany({ where: { id: { in: users } } });
  await prisma.$disconnect();
});

test('reviews: enrolled learners only, one each, averaged on the catalogue', async () => {
  const path = `/courses/${course.id}/reviews`;
  await call(null, 'put', `${path}/mine`, { rating: 5 }).expect(401);
  await call('outsider', 'put', `${path}/mine`, { rating: 1 }).expect(403);
  await call('teacher', 'put', `${path}/mine`, { rating: 5 }).expect(403);
  await call('student', 'put', `${path}/mine`, { rating: 6 }).expect(400);

  await call('student', 'put', `${path}/mine`, { rating: 2 }).expect(200);
  await call('student', 'put', `${path}/mine`, { rating: 4, comment: 'Better on a second read' }).expect(200);
  const { body: second } = await call('peer', 'put', `${path}/mine`, { rating: 5 }).expect(200);

  const { body } = await call(null, 'get', path).expect(200);
  assert.deepEqual([body.average, body.count, body.items.length], [4.5, 2, 2]);
  assert.ok(!JSON.stringify(body).includes('@test.dev'), 'emails stay private');

  const cards = (await call(null, 'get', `/courses?q=${tag}`).expect(200)).body;
  assert.deepEqual(cards[0].rating, { average: 4.5, count: 2 });
  // Changing a review does not notify the teacher again.
  assert.equal((await inbox('teacher')).items.filter((n) => n.type === 'REVIEW').length, 2);

  await call('student', 'delete', `/reviews/${second.id}`).expect(404);
  await call('peer', 'delete', `/reviews/${second.id}`).expect(204);
});

test('discussion: follows lesson access, notifies the other side, and only the right people delete', async () => {
  const path = `/lessons/${lessons[0].id}/comments`;
  await call('outsider', 'get', path).expect(403);
  await call('outsider', 'post', path, { content: 'hi' }).expect(403);

  const { body: question } = await call('student', 'post', path, { content: 'Why sorted?' }).expect(201);
  assert.equal((await inbox('teacher')).items[0].type, 'QUESTION');

  const { body: answer } = await call('teacher', 'post', path, { content: 'To halve the range.', parentId: question.id }).expect(201);
  const mine = await inbox('student');
  assert.deepEqual([mine.items[0].type, mine.unread], ['REPLY', 1]);
  assert.equal(mine.items[0].link, `/learn/${course.id}/${lessons[0].id}#discussion`);

  // Replies attach to questions of the same lesson only.
  await call('peer', 'post', path, { content: 'x', parentId: answer.id }).expect(404);
  await call('peer', 'post', `/lessons/${lessons[1].id}/comments`, { content: 'x', parentId: question.id }).expect(404);

  const { body: list } = await call('peer', 'get', path).expect(200);
  assert.equal(list[0].replies[0].author.isTeacher, true);
  assert.equal(list[0].canDelete, false);

  await call('peer', 'delete', `/comments/${question.id}`).expect(404);
  await call('rival', 'delete', `/comments/${question.id}`).expect(404);
  await call('teacher', 'delete', `/comments/${question.id}`).expect(204);
  assert.deepEqual((await call('peer', 'get', path).expect(200)).body, []);

  await call('student', 'post', '/notifications/read').expect(204);
  assert.equal((await inbox('student')).unread, 0);
});

test('announcements: only the course owner posts, every learner is told, deleting withdraws it', async () => {
  const path = `/courses/${course.id}/announcements`;
  const body = { title: 'Live session', content: 'Friday 8 pm' };
  await call('student', 'post', path, body).expect(404);
  await call('rival', 'post', path, body).expect(404);
  const { body: sent } = await call('teacher', 'post', path, body).expect(201);
  assert.equal(sent.recipients, 2);

  await call('outsider', 'get', path).expect(403);
  assert.equal((await call('peer', 'get', path).expect(200)).body.length, 1);
  assert.equal((await inbox('peer')).items[0].data.title, 'Live session');

  await call('rival', 'delete', `/announcements/${sent.id}`).expect(404);
  await call('teacher', 'delete', `/announcements/${sent.id}`).expect(204);
  assert.ok((await inbox('peer')).items.every((n) => n.type !== 'ANNOUNCEMENT'));
});

test('notes are private, need lesson access, and disappear when cleared', async () => {
  const path = `/lessons/${lessons[0].id}/note`;
  await call('outsider', 'put', path, { content: 'x' }).expect(403);
  await call('student', 'put', path, { content: 'halve it' }).expect(200);
  assert.equal((await call('peer', 'get', path).expect(200)).body.content, '');

  const { body } = await call('student', 'get', '/notes').expect(200);
  assert.equal(body[0].lesson.courseTitle, course.title);
  await call('student', 'put', path, { content: '  ' }).expect(200);
  assert.deepEqual((await call('student', 'get', '/notes').expect(200)).body, []);
});

test('flashcards: private deck, drafts without repeats, reviews reschedule and count as activity', async () => {
  const draft = `/lessons/${lessons[0].id}/flashcards/draft`;
  await call('outsider', 'post', draft).expect(403);
  await call('student', 'post', `/lessons/${lessons[1].id}/flashcards/draft`).expect(422);
  const { body: first } = await call('student', 'post', draft).expect(201);
  assert.equal(first.created, 2);
  await call('student', 'post', draft).expect(422);

  const { body: card } = await call('student', 'post', '/flashcards', { front: 'Q', back: 'A' }).expect(201);
  await call('peer', 'post', `/flashcards/${card.id}/review`, { grade: 'good' }).expect(404);
  await call('peer', 'delete', `/flashcards/${card.id}`).expect(404);
  await call('student', 'post', `/flashcards/${card.id}/review`, { grade: 'maybe' }).expect(400);
  const { body: reviewed } = await call('student', 'post', `/flashcards/${card.id}/review`, { grade: 'good' }).expect(200);
  assert.ok(new Date(reviewed.dueAt) > new Date());

  const { learning } = (await call('student', 'get', '/dashboard').expect(200)).body;
  assert.equal(learning.dueCards, 2);
  assert.deepEqual(learning.activity, [{ day: localDay(), count: 1 }]);
  assert.equal(learning.streakDays, 1);
  await call('student', 'delete', `/flashcards/${card.id}`).expect(204);
});

test('finishing a course issues one certificate that anyone can verify', async () => {
  const complete = (lesson, completed) => call('student', 'post', `/progress/lessons/${lesson.id}`, { completed }).expect(200);
  await complete(lessons[0], true);
  assert.deepEqual((await call('student', 'get', '/certificates').expect(200)).body, []);
  await complete(lessons[1], true);
  await complete(lessons[1], false);
  await complete(lessons[1], true);

  const { body: mine } = await call('student', 'get', '/certificates').expect(200);
  assert.equal(mine.length, 1);
  const { body } = await call(null, 'get', `/certificates/${mine[0].code.toLowerCase()}`).expect(200);
  assert.deepEqual([body.studentName, body.courseTitle, body.teacherName], [u.student.name, course.title, u.teacher.name]);
  assert.ok(!JSON.stringify(body).includes('@'));
  await call(null, 'get', '/certificates/NOPE').expect(404);
});

test('saved courses, profile and password', async () => {
  await call('peer', 'put', `/saved-courses/${course.id}`).expect(204);
  await call('peer', 'put', `/saved-courses/${course.id}`).expect(204);
  await call('peer', 'put', '/saved-courses/nope').expect(400);
  assert.equal((await call('peer', 'get', '/saved-courses').expect(200)).body.length, 1);
  await call('peer', 'delete', `/saved-courses/${course.id}`).expect(204);

  // Role and email in the body are ignored.
  const { body } = await call('peer', 'patch', '/users/me', { name: 'New Name', bio: '', role: 'ADMIN', email: 'a@b.c' }).expect(200);
  assert.deepEqual([body.name, body.bio, body.role, body.email], ['New Name', null, 'STUDENT', u.peer.email]);

  const change = (currentPassword) => call('peer', 'post', '/users/me/password', { currentPassword, password: 'new-password' });
  await change('wrong').expect(400);
  await change('old-password').expect(204);
  const login = (password) => call(null, 'post', '/auth/login', { email: u.peer.email, password });
  await login('old-password').expect(401);
  await login('new-password').expect(200);
});

test('AI usage starts at zero with the configured limit', async () => {
  const { body } = await call('student', 'get', '/ai/usage').expect(200);
  assert.equal(body.used, 0);
  assert.ok(body.limit > 0);
});
