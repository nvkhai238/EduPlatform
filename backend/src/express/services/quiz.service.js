const { z } = require('zod');
const { prisma } = require('../lib/prisma');
const { lessonAccess } = require('../lib/access');
const { gradeQuiz, clozeToMultipleChoice } = require('../lib/quiz');
const { clozeQuestions } = require('../lib/text');
const { chatCompletion, isLlmEnabled } = require('../lib/llm');
const { recordAiTokens } = require('../middlewares/ai-quota.middleware');
const { httpError } = require('../middlewares/error.middleware');
const { knowledgeService } = require('./knowledge.service');
const { progressService } = require('./progress.service');

const draftSchema = z.object({
  questions: z
    .array(
      z.object({
        prompt: z.string().min(1),
        options: z.array(z.string().min(1)).min(2).max(6),
        correctIndex: z.number().int().min(0),
        explanation: z.string().optional(),
      }),
    )
    .min(1),
});

async function requireAccess(user, lessonId, { manage = false } = {}) {
  const access = await lessonAccess(user, lessonId);
  if (!access) throw httpError(404, 'Lesson not found');
  // Owners get 404 rather than 403 elsewhere in the CMS; keep that for manage routes.
  if (manage && !access.canManage) throw httpError(404, 'Lesson not found');
  if (!manage && !access.allowed) throw httpError(403, 'Enroll in this course to open the quiz');
  return access;
}

/** LLM draft as strict JSON; null when the model is unavailable or returns something unusable. */
async function llmDraft(userId, title, passages, count) {
  if (!isLlmEnabled()) return null;
  try {
    const reply = await chatCompletion({
      temperature: 0.2,
      onUsage: (tokens) => recordAiTokens(userId, tokens),
      messages: [
        {
          role: 'system',
          content:
            'You write multiple-choice quizzes for an online course. Reply with JSON only: {"questions":[{"prompt":"...","options":["..."],"correctIndex":0,"explanation":"..."}]}. 4 options each, exactly one correct, grounded only in the given material, same language as the material.',
        },
        {
          role: 'user',
          content: `Lesson: ${title}\nWrite ${count} questions.\n\nMaterial:\n${passages.map((p) => p.content).join('\n\n')}`,
        },
      ],
    });
    const json = String(reply.content || '').replace(/^```(json)?|```$/g, '').trim();
    const parsed = draftSchema.parse(JSON.parse(json));
    return parsed.questions.filter((q) => q.correctIndex < q.options.length).slice(0, count);
  } catch (error) {
    console.warn('LLM quiz draft failed, using offline draft:', error.message);
    return null;
  }
}

const quizService = {
  async getQuiz(user, lessonId) {
    const access = await requireAccess(user, lessonId);
    const questions = await prisma.quizQuestion.findMany({
      where: { lessonId },
      orderBy: { position: 'asc' },
      select: {
        id: true,
        prompt: true,
        options: true,
        position: true,
        // The answer key only goes to the course owner (for the editor).
        ...(access.canManage ? { correctIndex: true, explanation: true } : {}),
      },
    });
    const lastAttempt = user
      ? await prisma.quizAttempt.findFirst({
          where: { studentId: user.userId, lessonId },
          orderBy: { createdAt: 'desc' },
          select: { score: true, passed: true, createdAt: true },
        })
      : null;
    return { lessonId, questions, lastAttempt };
  },

  async replaceQuiz(user, lessonId, questions) {
    await requireAccess(user, lessonId, { manage: true });
    await prisma.$transaction([
      prisma.quizQuestion.deleteMany({ where: { lessonId } }),
      prisma.quizQuestion.createMany({
        data: questions.map((q, position) => ({ ...q, lessonId, position })),
      }),
    ]);
    return this.getQuiz(user, lessonId);
  },

  async submit(user, lessonId, answers) {
    const access = await requireAccess(user, lessonId);
    const questions = await prisma.quizQuestion.findMany({
      where: { lessonId },
      orderBy: { position: 'asc' },
      select: { id: true, correctIndex: true, explanation: true },
    });
    if (!questions.length) throw httpError(404, 'This lesson has no quiz yet');

    const result = gradeQuiz(questions, answers);
    await prisma.quizAttempt.create({
      data: { studentId: user.userId, lessonId, answers, score: result.score, passed: result.passed },
    });

    let progress = null;
    // Free-lesson visitors who are not enrolled get a score but no course progress.
    if (result.passed && access.enrolled) {
      progress = (await progressService.setLessonCompletion(user.userId, lessonId, true)).progress;
    }
    return { ...result, progress };
  },

  /** Draft questions from the course material; not saved, the teacher edits and saves them. */
  async draft(user, lessonId, count = 5) {
    const { lesson, courseId } = await requireAccess(user, lessonId, { manage: true });
    const hits = await knowledgeService.retrieve(lesson.title, { user, courseId, limit: 6 });
    const passages = hits.map((hit, i) => ({ ref: i + 1, content: hit.content }));
    if (!passages.length) throw httpError(422, 'Not enough course content to draft a quiz yet');

    const questions = (await llmDraft(user.userId, lesson.title, passages, count)) ||
      clozeToMultipleChoice(clozeQuestions(passages, count + 1)).slice(0, count);
    if (!questions.length) throw httpError(422, 'Not enough course content to draft a quiz yet');
    return { questions };
  },
};

module.exports = { quizService };
