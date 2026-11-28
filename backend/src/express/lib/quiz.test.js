const test = require('node:test');
const assert = require('node:assert/strict');
const { gradeQuiz, clozeToMultipleChoice } = require('./quiz');

const questions = [
  { id: 'q1', correctIndex: 0, explanation: 'because' },
  { id: 'q2', correctIndex: 2 },
  { id: 'q3', correctIndex: 1 },
];

test('gradeQuiz scores, passes at 70% and never returns the answer key', () => {
  const all = gradeQuiz(questions, [0, 2, 1]);
  assert.equal(all.score, 100);
  assert.equal(all.passed, true);
  assert.ok(all.results.every((r) => !('correctIndex' in r)));

  const two = gradeQuiz(questions, [0, 2, 0]);
  assert.equal(two.score, 67);
  assert.equal(two.passed, false);
  assert.deepEqual(two.results.map((r) => r.correct), [true, true, false]);
  assert.equal(two.results[0].explanation, 'because');
});

test('gradeQuiz rejects a wrong number of answers with 400', () => {
  assert.throws(() => gradeQuiz(questions, [0]), { status: 400 });
  assert.throws(() => gradeQuiz(questions, 'x'), { status: 400 });
});

test('clozeToMultipleChoice puts the right answer among distractors', () => {
  const mc = clozeToMultipleChoice([
    { question: 'A _____ b', answer: 'React' },
    { question: 'C _____ d', answer: 'Express' },
    { question: 'E _____ f', answer: 'Prisma' },
  ]);
  assert.equal(mc.length, 3);
  for (const [i, q] of mc.entries()) {
    assert.equal(q.options[q.correctIndex], ['React', 'Express', 'Prisma'][i]);
    assert.equal(new Set(q.options).size, q.options.length);
  }
  assert.deepEqual(clozeToMultipleChoice([{ question: 'x', answer: 'only' }]), []);
});
