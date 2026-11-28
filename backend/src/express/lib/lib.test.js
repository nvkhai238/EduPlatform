const test = require('node:test');
const assert = require('node:assert/strict');
const { tokenize, chunkText, bm25Scores, cosine, slugify, clozeQuestions } = require('./text');
const { rankCourses, planLearningPath, percent, streakDays } = require('./planner');

test('tokenize folds Vietnamese diacritics and drops stop words', () => {
  assert.deepEqual(tokenize('Tìm kiếm nhị phân là gì?'), ['tim', 'kiem', 'nhi', 'phan']);
  assert.deepEqual(tokenize('What is the useEffect hook'), ['useeffect', 'hook']);
});

test('chunkText keeps short text whole and splits long text on sentence boundaries', () => {
  assert.deepEqual(chunkText('Short text.'), ['Short text.']);
  assert.deepEqual(chunkText('   '), []);

  const sentence = 'This sentence is about forty characters. ';
  const chunks = chunkText(sentence.repeat(60), 300, 90);
  assert.ok(chunks.length > 1);
  for (const chunk of chunks) {
    assert.ok(chunk.length <= 300, `chunk too long: ${chunk.length}`);
    assert.ok(chunk.startsWith('This sentence'), 'chunk must start on a sentence boundary');
  }
});

test('chunkText hard-splits a single oversized piece', () => {
  const chunks = chunkText('x'.repeat(2000), 900);
  assert.ok(chunks.every((c) => c.length <= 900));
  assert.equal(chunks.join('').length, 2000);
});

test('bm25 ranks the document containing the rare query term first', () => {
  const docs = [
    tokenize('React components and props'),
    tokenize('SQL joins combine rows from two tables'),
    tokenize('React hooks: useState and useEffect'),
  ];
  const scores = bm25Scores(tokenize('sql join tables'), docs);
  assert.equal(scores.indexOf(Math.max(...scores)), 1);
  assert.equal(scores[0], 0);
});

test('cosine handles identical, orthogonal and mismatched vectors', () => {
  assert.equal(cosine([1, 2], [1, 2]).toFixed(5), '1.00000');
  assert.equal(cosine([1, 0], [0, 1]), 0);
  assert.equal(cosine([1], [1, 2]), 0);
  assert.equal(cosine([], []), 0);
});

test('slugify produces ascii slugs', () => {
  assert.equal(slugify('Cấu trúc dữ liệu & Giải thuật!'), 'cau-truc-du-lieu-giai-thuat');
  assert.equal(slugify('!!!'), 'article');
});

test('clozeQuestions blanks a keyword that exists in the sentence', () => {
  const questions = clozeQuestions(
    [{ ref: 1, content: 'Binary search works only on sorted arrays and runs in logarithmic time.' }],
    3,
  );
  assert.equal(questions.length, 1);
  assert.ok(questions[0].question.includes('_____'));
  assert.ok(!questions[0].question.includes(questions[0].answer));
  assert.equal(questions[0].ref, 1);
});

test('percent and streakDays', () => {
  assert.equal(percent(0, 0), 0);
  assert.equal(percent(1, 3), 33.3);
  const now = new Date('2026-05-10T12:00:00Z');
  assert.equal(streakDays(['2026-05-10', '2026-05-09', '2026-05-08', '2026-05-05'], now), 3);
  // A streak that ended yesterday still counts until today is over.
  assert.equal(streakDays(['2026-05-09', '2026-05-08'], now), 2);
  assert.equal(streakDays(['2026-05-07'], now), 0);
});

const candidates = [
  { id: 'ml', title: 'Machine Learning', description: 'models', level: 'INTERMEDIATE', category: 'AI', enrollmentCount: 0, minutes: 120 },
  { id: 'api', title: 'Node.js REST APIs', description: 'backend development with express', level: 'INTERMEDIATE', category: 'Web', enrollmentCount: 5, minutes: 180 },
  { id: 'sql', title: 'SQL Basics', description: 'backend databases', level: 'BEGINNER', category: 'Data', enrollmentCount: 1, minutes: 60 },
];
const emptyProfile = { favoriteCategories: new Set(), favoriteLevels: new Set(), learnedTokens: new Set() };

test('rankCourses puts goal-relevant courses first and marks irrelevant ones', () => {
  const ranked = rankCourses(candidates, { ...emptyProfile, query: 'lộ trình học backend' });
  assert.equal(ranked.find((c) => c.id === 'ml').relevant, false);
  assert.ok(['api', 'sql'].includes(ranked[0].id));
});

test('planLearningPath keeps in-progress courses first, orders new ones by level and fits weekly budget', () => {
  const ranked = rankCourses(candidates, { ...emptyProfile, query: 'backend' });
  const plan = planLearningPath({
    goal: 'backend',
    hoursPerWeek: 2,
    current: [{ courseId: 'react', title: 'React', level: 'BEGINNER', progress: 50, remainingMinutes: 90, nextLesson: { title: 'Hooks' } }],
    ranked,
  });

  assert.deepEqual(plan.steps.map((s) => s.courseId), ['react', 'sql', 'api']);
  assert.equal(plan.steps[0].status, 'in-progress');
  // 90 + 60 + 180 = 330 minutes at 120 per week -> 3 weeks, none over budget.
  assert.equal(plan.totalWeeks, 3);
  assert.ok(plan.weeks.every((w) => w.minutes <= 120));
  assert.equal(plan.weeks.reduce((sum, w) => sum + w.minutes, 0), 330);
});
