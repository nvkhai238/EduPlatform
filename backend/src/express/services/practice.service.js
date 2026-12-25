const { z } = require('zod');
const { prisma } = require('../lib/prisma');
const { accessibleCourseIds } = require('../lib/access');
const { gradeQuiz, clozeToMultipleChoice, shuffleOptions } = require('../lib/quiz');
const { clozeQuestions } = require('../lib/text');
const { httpError } = require('../middlewares/error.middleware');
const { achievementsService } = require('./achievements.service');
const { draftJson } = require('./ai-draft.service');
const { knowledgeService } = require('./knowledge.service');

const QUESTIONS = 5;
const setSchema = z.object({
  questions: z
    .array(
      z.object({
        source: z.number().int().min(1),
        prompt: z.string().trim().min(1),
        options: z.array(z.string().trim().min(1)).min(2).max(6),
        correctIndex: z.number().int().min(0),
        explanation: z.string().trim().optional(),
      }),
    )
    .min(1),
});

/** Every quiz and practice answer of the learner as { lessonId, prompt, answer, wrong }, newest first. */
async function answerHistory(userId) {
  const [attempts, sets] = await Promise.all([
    prisma.quizAttempt.findMany({
      where: { studentId: userId },
      orderBy: { createdAt: 'desc' },
      take: 60,
      select: {
        answers: true,
        lessonId: true,
        lesson: { select: { quizQuestions: { orderBy: { position: 'asc' }, select: { prompt: true, options: true, correctIndex: true } } } },
      },
    }),
    prisma.practiceSet.findMany({ where: { userId, score: { not: null } }, orderBy: { createdAt: 'desc' }, take: 40 }),
  ]);
  const rows = (questions, answers, lessonId) =>
    // The quiz may have been edited since; answers then no longer line up with the questions.
    questions.length === answers.length
      ? questions.map((q, i) => ({
          lessonId: q.lessonId || lessonId,
          prompt: q.prompt,
          answer: q.options[q.correctIndex],
          wrong: answers[i] !== q.correctIndex,
        }))
      : [];
  return [
    ...sets.flatMap((s) => rows(s.questions, s.answers)),
    ...attempts.flatMap((a) => rows(a.lesson.quizQuestions, a.answers, a.lessonId)),
  ];
}

const present = (set) => ({
  id: set.id,
  createdAt: set.createdAt,
  score: set.score,
  questions: set.questions.map(({ prompt, options }) => ({ prompt, options })),
});

const practiceService = {
  /** Weakest lessons first, and past sets. */
  async overview(userId) {
    const history = await answerHistory(userId);
    const byLesson = new Map();
    for (const row of history) {
      const stat = byLesson.get(row.lessonId) || { answered: 0, wrong: 0 };
      stat.answered += 1;
      if (row.wrong) stat.wrong += 1;
      byLesson.set(row.lessonId, stat);
    }
    const lessons = await prisma.lesson.findMany({
      where: { id: { in: [...byLesson.keys()].filter(Boolean) } },
      select: { id: true, title: true, section: { select: { courseId: true, course: { select: { title: true } } } } },
    });
    const topics = lessons
      .map((l) => ({
        lesson: { id: l.id, title: l.title, courseId: l.section.courseId, courseTitle: l.section.course.title },
        ...byLesson.get(l.id),
      }))
      .filter((topic) => topic.wrong)
      .sort((a, b) => b.wrong / b.answered - a.wrong / a.answered || b.wrong - a.wrong)
      .slice(0, 8);
    const sets = await prisma.practiceSet.findMany({
      where: { userId, score: { not: null } },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: { id: true, score: true, createdAt: true },
    });
    // A set left half-way can be resumed instead of paying for a new one.
    const latest = await prisma.practiceSet.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } });
    return { topics, sets, open: latest && latest.score === null ? present(latest) : null };
  },

  /** New questions on the learner's latest mistakes, or on one course when it is given or nothing went wrong yet. */
  async create(user, { courseId } = {}) {
    const seen = new Set();
    const mistakes = courseId
      ? []
      : (await answerHistory(user.userId)).filter((row) => row.wrong && !seen.has(row.prompt) && seen.add(row.prompt)).slice(0, 4);

    let passages;
    if (mistakes.length) {
      const hits = await Promise.all(mistakes.map((m) => knowledgeService.retrieve(`${m.prompt} ${m.answer}`, { user, limit: 3 })));
      passages = [...new Map(hits.flat().filter((h) => h.sourceType === 'LESSON').map((h) => [h.id, h])).values()]
        .map((h) => ({ lessonId: h.sourceId, title: h.title, content: h.content }));
    } else {
      if (!courseId) throw httpError(422, 'Take a quiz first, or pick a course to practice');
      passages = await coursePassages(user, courseId);
    }
    if (!passages.length) throw httpError(422, 'Not enough course content to practice with yet');

    const draft = await draftJson({
      userId: user.userId,
      schema: setSchema,
      temperature: 0.5,
      system:
        'You write targeted practice for one learner. Reply with JSON only: {"questions":[{"source":1,"prompt":"...","options":["..."],"correctIndex":0,"explanation":"..."}]}. source is the number of the material a question is based on. 4 options each, exactly one correct. Test the idea behind each past mistake with a new situation or example, never the same wording. Explanations say why the right option is right without naming option letters or numbers. Grounded only in the given material, same language as the material. No Markdown.',
      user: `Write ${QUESTIONS} questions.\n${mistakes.length ? `\nPast mistakes:\n${mistakes.map((m) => `- ${m.prompt} (correct: ${m.answer})`).join('\n')}\n` : ''}\nMaterial:\n${passages.map((p, i) => `[${i + 1}] ${p.title}\n${p.content}`).join('\n\n')}`,
    });
    const questions = draft
      ? draft.questions
          .filter((q) => q.correctIndex < q.options.length && passages[q.source - 1])
          .map(({ source, ...q }) => ({ ...shuffleOptions(q), lessonId: passages[source - 1].lessonId }))
      : // Without an LLM: fill-in-the-blank items from the same material.
        passages.flatMap((p) => clozeToMultipleChoice(clozeQuestions([{ content: p.content }], 4)).map((q) => ({ ...q, lessonId: p.lessonId })));
    if (!questions.length) throw httpError(422, 'Not enough course content to practice with yet');

    return present(await prisma.practiceSet.create({ data: { userId: user.userId, questions: questions.slice(0, QUESTIONS) } }));
  },

  /** Graded once; afterwards the learner sees the right answers. */
  async submit(userId, id, answers) {
    const set = await prisma.practiceSet.findFirst({ where: { id, userId } });
    if (!set) throw httpError(404, 'Practice set not found');
    const { score, results } = gradeQuiz(set.questions, answers);
    const { count } = await prisma.practiceSet.updateMany({ where: { id, score: null }, data: { answers, score } });
    if (!count) throw httpError(409, 'This practice set was already submitted');
    await achievementsService.recordActivity(userId);

    const lessons = await prisma.lesson.findMany({
      where: { id: { in: set.questions.map((q) => q.lessonId) } },
      select: { id: true, title: true, section: { select: { courseId: true } } },
    });
    const byId = new Map(lessons.map((l) => [l.id, { id: l.id, title: l.title, courseId: l.section.courseId }]));
    return {
      score,
      results: set.questions.map((q, i) => ({
        correct: results[i].correct,
        correctIndex: q.correctIndex,
        explanation: q.explanation || null,
        lesson: byId.get(q.lessonId) || null,
      })),
    };
  },
};

/** Three random lessons of a course, limited to the text the learner may read. */
async function coursePassages(user, courseId) {
  const allowed = await accessibleCourseIds(user);
  const full = allowed === null || allowed.includes(courseId);
  const lessons = await prisma.lesson.findMany({
    where: {
      content: { not: null },
      type: { in: ['TEXT', 'VIDEO'] },
      section: { courseId, ...(full ? {} : { course: { isPublished: true } }) },
      ...(full ? {} : { isFree: true }),
    },
    select: { id: true, title: true, content: true },
  });
  return lessons
    .sort(() => Math.random() - 0.5)
    .slice(0, 3)
    .map((l) => ({ lessonId: l.id, title: l.title, content: l.content.slice(0, 3500) }));
}

module.exports = { practiceService };
