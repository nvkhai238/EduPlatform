process.env.LLM_ORDER = 'primary';
// API tests for the V2 features against a real database. Each run creates its own users and course
// and deletes them afterwards, so it never touches seeded data.
process.env.LLM_API_KEY = '';
process.env.OPENAI_API_KEY = '';
process.env.EMBEDDING_API_KEY = '';
process.env.SMTP_HOST = '';
process.env.VNPAY_TMN_CODE = 'TESTTMN';
process.env.VNPAY_HASH_SECRET = 'TESTSECRET';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const { createApp } = require('../app');
const { prisma } = require('../lib/prisma');
const { sign } = require('../lib/vnpay');
const { knowledgeService } = require('../services/knowledge.service');
const { VIDEO_UPLOAD_DIR, ensureVideoUploadDir } = require('../services/videos.service');

const app = createApp();
const tag = crypto.randomBytes(4).toString('hex');
const ids = {};
const auth = (user) => ({ Authorization: `Bearer ${jwt.sign({ sub: user.id }, process.env.JWT_SECRET)}` });
const videoFile = `test-${tag}.mp4`;

/** Parses an SSE body into [{ event, data }]. */
const sseEvents = (text) =>
  text
    .split('\n\n')
    .filter((block) => block.startsWith('event:'))
    .map((block) => {
      const [eventLine, dataLine] = block.split('\n');
      return { event: eventLine.slice(7), data: JSON.parse(dataLine.slice(6)) };
    });

test.before(async () => {
  const mk = (key, role) =>
    prisma.user.create({ data: { name: `${key} ${tag}`, email: `${key}-${tag}@test.dev`, password: 'x', role } });
  ids.teacher = await mk('teacher', 'TEACHER');
  ids.student = await mk('student', 'STUDENT');
  ids.buyer = await mk('buyer', 'STUDENT');

  ensureVideoUploadDir();
  fs.writeFileSync(path.join(VIDEO_UPLOAD_DIR, videoFile), Buffer.alloc(2048, 1));

  const course = await prisma.course.create({
    data: {
      title: `Paid course ${tag}`,
      description: 'Paid test course',
      price: 150000,
      isPublished: true,
      teacherId: ids.teacher.id,
      sections: {
        create: [
          {
            title: 'S1',
            order: 0,
            lessons: {
              create: [
                { title: 'Free intro', position: 0, isFree: true, type: 'TEXT', content: `Open zebracorn${tag} intro text.` },
                { title: 'Secret lesson', position: 1, type: 'TEXT', content: `Private quokkafact${tag} only for buyers.` },
                { title: 'Video', position: 2, type: 'VIDEO', videoUrl: `/api/videos/stream/${videoFile}` },
                {
                  title: 'Quiz',
                  position: 3,
                  type: 'QUIZ',
                  quizQuestions: {
                    create: [
                      { prompt: 'One?', options: ['a', 'b'], correctIndex: 0, position: 0 },
                      { prompt: 'Two?', options: ['a', 'b'], correctIndex: 1, position: 1 },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    include: { sections: { include: { lessons: { orderBy: { position: 'asc' } } } } },
  });
  ids.course = course;
  [ids.free, ids.secret, ids.video, ids.quiz] = course.sections[0].lessons;
  await knowledgeService.indexCourse(course.id);
});

test.after(async () => {
  const users = [ids.teacher, ids.student, ids.buyer].filter(Boolean).map((u) => u.id);
  await prisma.knowledgeChunk.deleteMany({ where: { courseId: ids.course?.id } });
  await prisma.order.deleteMany({ where: { studentId: { in: users } } });
  await prisma.course.deleteMany({ where: { id: ids.course?.id } });
  await prisma.enrollment.deleteMany({ where: { studentId: { in: users } } });
  await prisma.progress.deleteMany({ where: { studentId: { in: users } } });
  await prisma.user.deleteMany({ where: { id: { in: users } } });
  fs.rmSync(path.join(VIDEO_UPLOAD_DIR, videoFile), { force: true });
  await prisma.$disconnect();
});

test('course detail hides paid lesson content from a student who has not bought it', async () => {
  const res = await request(app).get(`/api/courses/${ids.course.id}`).set(auth(ids.student)).expect(200);
  const lessons = res.body.sections[0].lessons;
  assert.equal(lessons[0].locked, false);
  assert.equal(lessons[1].locked, true);
  assert.equal(lessons[1].content, null);
  assert.ok(!JSON.stringify(res.body).includes('correctIndex'));
});

test('video links need access, and the stream needs a valid token', async () => {
  await request(app).get(`/api/lessons/${ids.video.id}/video-url`).set(auth(ids.student)).expect(403);
  await request(app).get(`/api/videos/stream/${videoFile}`).expect(401);
  await request(app).get(`/api/videos/stream/${videoFile}?token=garbage`).expect(401);

  const { body } = await request(app).get(`/api/lessons/${ids.video.id}/video-url`).set(auth(ids.teacher)).expect(200);
  assert.match(body.url, /\?token=/);
  const res = await request(app).get(body.url).set('Range', 'bytes=0-99').expect(206);
  assert.equal(res.headers['content-range'], 'bytes 0-99/2048');

  // A token for one file does not open another.
  const token = new URL(body.url, 'http://x').searchParams.get('token');
  await request(app).get(`/api/videos/stream/other.mp4?token=${token}`).expect(401);
});

test('enrolling in a paid course without paying is refused with 402', async () => {
  await request(app).post('/api/enrollments').set(auth(ids.student)).send({ courseId: ids.course.id }).expect(402);
});

test('quiz: locked for non-buyers, no answer key for learners', async () => {
  await request(app).get(`/api/lessons/${ids.quiz.id}/quiz`).set(auth(ids.student)).expect(403);
  const owner = await request(app).get(`/api/lessons/${ids.quiz.id}/quiz`).set(auth(ids.teacher)).expect(200);
  assert.equal(owner.body.questions[0].correctIndex, 0);
  await request(app)
    .put(`/api/lessons/${ids.quiz.id}/quiz`)
    .set(auth(ids.student))
    .send({ questions: [] })
    .expect(404);
  await request(app)
    .put(`/api/lessons/${ids.quiz.id}/quiz`)
    .set(auth(ids.teacher))
    .send({ questions: [{ prompt: 'x', options: ['a', 'b'], correctIndex: 5 }] })
    .expect(400);
});

test('RAG never returns paid lesson text to a student who has not bought the course', async () => {
  const res = await request(app)
    .post('/api/ai/search')
    .set(auth(ids.student))
    .send({ query: `quokkafact${tag}` })
    .expect(200);
  assert.equal(res.body.results.length, 0);
  const open = await request(app).post('/api/ai/search').set(auth(ids.student)).send({ query: `zebracorn${tag}` });
  assert.equal(open.body.results[0].sourceId, ids.free.id);
  const owner = await request(app).post('/api/ai/search').set(auth(ids.teacher)).send({ query: `quokkafact${tag}` });
  assert.equal(owner.body.results[0].sourceId, ids.secret.id);
});

test('VNPay checkout and IPN: verified, amount-checked, idempotent, then the buyer gets access', async () => {
  const checkout = await request(app)
    .post('/api/payments/checkout')
    .set(auth(ids.buyer))
    .send({ courseId: ids.course.id })
    .expect(201);
  assert.equal(checkout.body.enrolled, false);
  const paymentUrl = new URL(checkout.body.paymentUrl);
  assert.equal(paymentUrl.searchParams.get('vnp_Amount'), '15000000');

  const txnRef = checkout.body.txnRef;
  const ipn = (params) => request(app).get('/api/payments/vnpay/ipn').query(params);
  const good = sign({
    vnp_TxnRef: txnRef,
    vnp_Amount: '15000000',
    vnp_ResponseCode: '00',
    vnp_TransactionStatus: '00',
    vnp_TransactionNo: '123',
  });

  assert.equal((await ipn({ ...good, vnp_Amount: '1' })).body.RspCode, '97');
  assert.equal((await ipn(sign({ ...good, vnp_SecureHash: undefined, vnp_Amount: '1' }))).body.RspCode, '04');
  assert.equal((await ipn(sign({ vnp_TxnRef: 'nope', vnp_Amount: '1' }))).body.RspCode, '01');
  assert.equal((await ipn(good)).body.RspCode, '00');
  assert.equal((await ipn(good)).body.RspCode, '02');

  const order = await request(app).get(`/api/payments/orders/${txnRef}`).set(auth(ids.buyer)).expect(200);
  assert.equal(order.body.status, 'PAID');
  await request(app).get(`/api/payments/orders/${txnRef}`).set(auth(ids.student)).expect(404);
  assert.equal(await prisma.enrollment.count({ where: { studentId: ids.buyer.id, courseId: ids.course.id } }), 1);

  await request(app).get(`/api/lessons/${ids.video.id}/video-url`).set(auth(ids.buyer)).expect(200);
});

test('quiz attempt is graded on the server and a pass completes the lesson', async () => {
  const fail = await request(app)
    .post(`/api/lessons/${ids.quiz.id}/quiz/attempts`)
    .set(auth(ids.buyer))
    .send({ answers: [1, 1] })
    .expect(201);
  assert.equal(fail.body.passed, false);
  assert.equal(fail.body.progress, null);

  const pass = await request(app)
    .post(`/api/lessons/${ids.quiz.id}/quiz/attempts`)
    .set(auth(ids.buyer))
    .send({ answers: [0, 1] })
    .expect(201);
  assert.equal(pass.body.score, 100);
  assert.ok(pass.body.progress > 0);
  const done = await prisma.progress.findUnique({
    where: { studentId_lessonId: { studentId: ids.buyer.id, lessonId: ids.quiz.id } },
  });
  assert.equal(done.isCompleted, true);
});

test('conversations are private and the stream emits conversation, delta and done', async () => {
  const res = await request(app)
    .post('/api/ai/chat/stream')
    .set(auth(ids.buyer))
    .send({ message: `What is zebracorn${tag}?` })
    .expect(200)
    .expect('Content-Type', /text\/event-stream/);
  const events = sseEvents(res.text);
  assert.deepEqual([...new Set(events.map((e) => e.event))], ['conversation', 'tool', 'delta', 'done']);
  const conversationId = events[0].data.id;
  assert.equal(events.at(-1).data.provider, 'offline');

  const list = await request(app).get('/api/ai/conversations').set(auth(ids.buyer)).expect(200);
  assert.equal(list.body[0].id, conversationId);
  const msgs = await request(app).get(`/api/ai/conversations/${conversationId}/messages`).set(auth(ids.buyer));
  assert.deepEqual(msgs.body.messages.map((m) => m.role), ['user', 'assistant']);

  await request(app).get(`/api/ai/conversations/${conversationId}/messages`).set(auth(ids.student)).expect(404);
  await request(app).patch(`/api/ai/conversations/${conversationId}`).set(auth(ids.student)).send({ title: 'x' }).expect(404);
  await request(app).patch(`/api/ai/conversations/${conversationId}`).set(auth(ids.buyer)).send({ title: 'Renamed' }).expect(200);
  await request(app).delete(`/api/ai/conversations/${conversationId}`).set(auth(ids.buyer)).expect(204);
});

test('lesson widget chat needs lesson access and reuses one conversation per lesson', async () => {
  const denied = await request(app)
    .post('/api/ai/chat')
    .set(auth(ids.student))
    .send({ message: 'Summarize this lesson', lessonId: ids.secret.id });
  assert.equal(denied.status, 403);

  const first = await request(app)
    .post('/api/ai/chat')
    .set(auth(ids.buyer))
    .send({ message: 'Summarize this lesson', lessonId: ids.secret.id })
    .expect(200);
  const second = await request(app)
    .post('/api/ai/chat')
    .set(auth(ids.buyer))
    .send({ message: 'Again please', lessonId: ids.secret.id })
    .expect(200);
  assert.equal(first.body.conversation.id, second.body.conversation.id);
  assert.equal(first.body.lessonId, ids.secret.id);
});
