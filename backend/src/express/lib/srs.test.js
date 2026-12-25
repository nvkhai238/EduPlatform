const test = require('node:test');
const assert = require('node:assert/strict');
const { schedule } = require('./srs');
const { localDay } = require('./day');
const { badges, longestStreak } = require('./badges');

test('localDay rolls over at midnight in Vietnam, not in UTC', () => {
  assert.equal(localDay(new Date('2026-05-10T16:59:00Z')), '2026-05-10');
  assert.equal(localDay(new Date('2026-05-10T17:00:00Z')), '2026-05-11');
});

test('schedule spaces good cards out, skips a step for easy ones and restarts forgotten ones', () => {
  const now = new Date('2026-05-10T15:00:00Z'); // 22:00 in Vietnam
  const due = (box, grade) => {
    const next = schedule(box, grade, now);
    return [next.box, next.dueAt.toISOString()];
  };
  assert.deepEqual(due(0, 'good'), [1, '2026-05-10T17:00:00.000Z']); // 2026-05-11 00:00 local
  assert.deepEqual(due(1, 'good'), [2, '2026-05-12T17:00:00.000Z']);
  assert.deepEqual(due(0, 'easy'), [2, '2026-05-12T17:00:00.000Z']);
  assert.deepEqual(due(4, 'again'), [0, '2026-05-10T15:10:00.000Z']);
  // The last box keeps its interval instead of running off the table.
  assert.deepEqual(due(6, 'easy'), [6, '2026-08-07T17:00:00.000Z']);
});

test('longestStreak ignores order, repeats and gaps', () => {
  assert.equal(longestStreak([]), 0);
  assert.equal(longestStreak(['2026-03-01', '2026-02-28', '2026-02-27', '2026-02-27', '2026-02-20']), 3);
});

test('badges cap progress at the target', () => {
  const list = badges({ lessons: 12, courses: 0, longestStreak: 3, perfectQuizzes: 1, answers: 5 });
  const get = (id) => list.find((b) => b.id === id);
  assert.deepEqual(get('ten-lessons'), { id: 'ten-lessons', value: 10, target: 10, earned: true });
  assert.equal(get('first-course').earned, false);
  assert.equal(get('week-streak').value, 3);
});
