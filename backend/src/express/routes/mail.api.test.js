// Mail flows against a real database, with the SMTP call replaced so nothing leaves the machine.
process.env.SMTP_HOST = 'smtp.test';
process.env.SMTP_USER = 'support@test.dev';
process.env.SMTP_PASSWORD = 'x';
process.env.CORS_ORIGIN = 'https://app.test';
process.env.VNPAY_TMN_CODE = 'TESTTMN';
process.env.VNPAY_HASH_SECRET = 'TESTSECRET';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const request = require('supertest');
const { createApp } = require('../app');
const { prisma } = require('../lib/prisma');
const { sign } = require('../lib/vnpay');
const { mailService } = require('../services/mail.service');

const app = createApp();
const tag = crypto.randomBytes(4).toString('hex');
const email = `mail-${tag}@test.dev`;
const teacherEmail = `mail-teacher-${tag}@test.dev`;
const post = (path, body) => request(app).post(`/api${path}`).send(body);
let sent = [];

test.beforeEach((t) => {
  sent = [];
  t.mock.method(mailService, 'send', async (message) => void sent.push(message));
});

test.after(async () => {
  const where = { email: { in: [email, teacherEmail] } };
  await prisma.order.deleteMany({ where: { student: where } });
  await prisma.course.deleteMany({ where: { teacher: where } });
  await prisma.user.deleteMany({ where });
  await prisma.$disconnect();
});

test('signup sends a welcome mail without the user-chosen name', async () => {
  await post('/auth/register', { email, password: 'old-pass', name: 'http://spam.example' }).expect(201);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, email);
  assert.ok(!sent[0].text.includes('spam.example'));
});

test('a mail failure does not fail the signup', async (t) => {
  t.mock.method(console, 'error', () => {});
  t.mock.method(mailService, 'send', async () => {
    throw new Error('smtp down');
  });
  await post('/auth/register', { email: teacherEmail, password: 'old-pass', name: 'T', role: 'TEACHER' }).expect(201);
});

test('password reset: single use, no account disclosure, limited per address', async () => {
  await post('/auth/forgot-password', { email: `nobody-${tag}@test.dev` }).expect(204);
  assert.equal(sent.length, 0);

  await post('/auth/forgot-password', { email }).expect(204);
  const token = sent[0].text.match(/https:\/\/app\.test\/reset-password\?token=(\S+)/)[1];

  await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`).expect(401);
  await post('/auth/reset-password', { token: `${token}x`, password: 'new-pass' }).expect(400);
  await post('/auth/reset-password', { token: 'garbage', password: 'new-pass' }).expect(400);
  await post('/auth/reset-password', { token, password: 'new-pass' }).expect(204);
  await post('/auth/reset-password', { token, password: 'again-pass' }).expect(400);
  await post('/auth/login', { email, password: 'old-pass' }).expect(401);
  const login = await post('/auth/login', { email, password: 'new-pass' }).expect(200);
  await post('/auth/reset-password', { token: login.body.access_token, password: 'again-pass' }).expect(400);

  await post('/auth/forgot-password', { email }).expect(204);
  await post('/auth/forgot-password', { email }).expect(204);
  await post('/auth/forgot-password', { email }).expect(429);
});

test('a paid order sends one receipt even when VNPay repeats the callback', async () => {
  const student = await prisma.user.findUnique({ where: { email } });
  const teacher = await prisma.user.findUnique({ where: { email: teacherEmail } });
  const course = await prisma.course.create({
    data: { title: `Mail course ${tag}`, description: 'x', price: 150000, isPublished: true, teacherId: teacher.id },
  });
  const txnRef = `mail${tag}`;
  await prisma.order.create({ data: { studentId: student.id, courseId: course.id, amount: 150000, txnRef } });
  const query = sign({
    vnp_TxnRef: txnRef,
    vnp_Amount: '15000000',
    vnp_ResponseCode: '00',
    vnp_TransactionStatus: '00',
  });

  await request(app).get('/api/payments/vnpay/ipn').query(query).expect(200);
  await request(app).get('/api/payments/vnpay/ipn').query(query).expect(200);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, email);
  assert.match(sent[0].text, new RegExp(`Mail course ${tag}[\\s\\S]*150\\.000 VND[\\s\\S]*${txnRef}`));
});

test('contact form: replies go to the visitor, failures are reported, then rate limited', async (t) => {
  const body = { name: 'Visitor', email: 'visitor@test.dev', message: 'Hello' };
  await post('/contact', body).expect(204);
  assert.equal(sent[0].to, 'support@test.dev');
  assert.deepEqual(sent[0].replyTo, { name: 'Visitor', address: 'visitor@test.dev' });

  await post('/contact', { ...body, message: ' ' }).expect(400);

  t.mock.method(console, 'error', () => {});
  t.mock.method(mailService, 'send', async () => {
    throw new Error('smtp down');
  });
  await post('/contact', body).expect(502);

  t.mock.method(mailService, 'isEnabled', () => false);
  await post('/contact', body).expect(503);
  await post('/contact', body).expect(503);
  await post('/contact', body).expect(429);
});
