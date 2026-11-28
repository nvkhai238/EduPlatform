const test = require('node:test');
const assert = require('node:assert/strict');
const { canViewContent } = require('./access');

const teacher = { userId: 't1', role: 'TEACHER' };
const student = { userId: 's1', role: 'STUDENT' };
const base = { teacherId: 't1', isPublished: true, isFree: false };

test('admin and owner always see content, even unpublished', () => {
  assert.equal(canViewContent({ ...base, isPublished: false, user: { userId: 'a', role: 'ADMIN' } }), true);
  assert.equal(canViewContent({ ...base, isPublished: false, user: teacher }), true);
});

test('another teacher does not see a paid lesson', () => {
  assert.equal(canViewContent({ ...base, user: { userId: 't2', role: 'TEACHER' } }), false);
});

test('free lessons of published courses are open, even to guests', () => {
  assert.equal(canViewContent({ ...base, isFree: true, user: null }), true);
  assert.equal(canViewContent({ ...base, isFree: true, isPublished: false, user: student }), false);
});

test('paid lessons need an active or completed enrollment', () => {
  assert.equal(canViewContent({ ...base, user: null }), false);
  assert.equal(canViewContent({ ...base, user: student }), false);
  assert.equal(canViewContent({ ...base, user: student, enrollmentStatus: 'DROPPED' }), false);
  assert.equal(canViewContent({ ...base, user: student, enrollmentStatus: 'ACTIVE' }), true);
  assert.equal(canViewContent({ ...base, user: student, enrollmentStatus: 'COMPLETED' }), true);
});
