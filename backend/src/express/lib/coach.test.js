const test = require('node:test');
const assert = require('node:assert/strict');
const { scoreRubric } = require('./grading');
const { shuffleOptions } = require('./quiz');
const { fillOutline, splitDocument } = require('../services/ai-course.service');

test('scoreRubric scales to 100, clamps, and refuses marks that do not match the rubric', () => {
  const rubric = [{ name: 'a', points: 5 }, { name: 'b', points: 15 }];
  const mark = (points) => ({ points, comment: '' });
  assert.equal(scoreRubric(rubric, [mark(5), mark(15)]).score, 100);
  assert.equal(scoreRubric(rubric, [mark(50), mark(-1)]).score, 25);
  assert.equal(scoreRubric(rubric, [mark(5)]), null);
});

test('shuffleOptions keeps the key on the same text', () => {
  const question = { options: ['a', 'b', 'c', 'd'], correctIndex: 2 };
  const seen = new Set();
  for (let i = 0; i < 200; i += 1) {
    const mixed = shuffleOptions(question);
    assert.equal(mixed.options[mixed.correctIndex], 'c');
    assert.deepEqual([...mixed.options].sort(), question.options);
    seen.add(mixed.correctIndex);
  }
  assert.equal(seen.size, 4);
});

test('splitDocument keeps line breaks and loses no text', () => {
  const code = '```js\nconst a = 1;\n\nconst b = 2;\n```';
  const text = [`intro ${'x'.repeat(900)}`, code, `end ${'y'.repeat(900)}`, 'z. '.repeat(1200)].join('\n\n');
  const parts = splitDocument(text);
  assert.ok(parts.length >= 4 && parts.every((p) => p.length <= 600));
  assert.ok(parts.some((p) => p.includes('const a = 1;\n\nconst b = 2;\n```')));
  assert.equal(parts.join('').replace(/\s/g, ''), text.replace(/\s/g, ''));
});

test('fillOutline drops unknown and repeated parts, caps the lessons and counts unused text', () => {
  const parts = Array.from({ length: 16 }, (_, i) => `text ${i + 1}`);
  const lessons = Array.from({ length: 15 }, (_, i) => ({ title: `L${i}`, parts: [i + 1, i + 1, 99] }));
  // Repeats part 1, which already belongs to L0.
  lessons.splice(1, 0, { title: 'Repeat', parts: [1] });
  const { sections, unused } = fillOutline([{ title: 'S', lessons }, { title: 'Empty', lessons: [{ title: 'X', parts: [0] }] }], parts);
  assert.equal(sections.length, 1);
  assert.equal(sections[0].lessons.length, 12);
  assert.deepEqual(sections[0].lessons.slice(0, 2), [{ title: 'L0', content: 'text 1' }, { title: 'L1', content: 'text 2' }]);
  assert.equal(unused, 4);
});
