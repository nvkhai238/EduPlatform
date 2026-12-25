const { z } = require('zod');
const { prisma } = require('../lib/prisma');
const { lessonAccess } = require('../lib/access');
const { schedule } = require('../lib/srs');
const { chunkText, clozeQuestions } = require('../lib/text');
const { httpError } = require('../middlewares/error.middleware');
const { achievementsService } = require('./achievements.service');
const { draftJson } = require('./ai-draft.service');

const DRAFT_CARDS = 6;
const cardsSchema = z.object({
  cards: z.array(z.object({ front: z.string().trim().min(1).max(500), back: z.string().trim().min(1).max(1000) })).min(1),
});
const lessonRef = {
  select: { id: true, title: true, section: { select: { courseId: true, course: { select: { title: true } } } } },
};
const cardSelect = { id: true, front: true, back: true, box: true, dueAt: true, lesson: lessonRef };

/** Flattens the lesson relation to what a link needs. */
const present = ({ lesson, ...row }) => ({
  ...row,
  lesson: lesson && { id: lesson.id, title: lesson.title, courseId: lesson.section.courseId, courseTitle: lesson.section.course.title },
});

async function requireLesson(user, lessonId) {
  const access = await lessonAccess(user, lessonId);
  if (!access) throw httpError(404, 'Lesson not found');
  if (!access.allowed) throw httpError(403, 'Enroll in this course first');
  return access.lesson;
}

const studyService = {
  // ---------- Notes ----------

  async getNote(userId, lessonId) {
    const note = await prisma.note.findUnique({ where: { userId_lessonId: { userId, lessonId } }, select: { content: true, updatedAt: true } });
    return note || { content: '', updatedAt: null };
  },

  async saveNote(user, lessonId, content) {
    const key = { userId: user.userId, lessonId };
    // Clearing the text deletes the note, even after the course access has ended.
    if (!content.trim()) {
      await prisma.note.deleteMany({ where: key });
      return { content: '', updatedAt: null };
    }
    await requireLesson(user, lessonId);
    return prisma.note.upsert({
      where: { userId_lessonId: key },
      create: { ...key, content },
      update: { content },
      select: { content: true, updatedAt: true },
    });
  },

  async listNotes(userId) {
    const notes = await prisma.note.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: { content: true, updatedAt: true, lesson: lessonRef },
    });
    return notes.map(present);
  },

  // ---------- Flashcards ----------

  async listCards(userId) {
    const cards = await prisma.flashcard.findMany({ where: { userId }, orderBy: { dueAt: 'asc' }, take: 1000, select: cardSelect });
    return cards.map(present);
  },

  async createCard(user, { front, back, lessonId }) {
    if (lessonId) await requireLesson(user, lessonId);
    return present(await prisma.flashcard.create({ data: { userId: user.userId, front, back, lessonId }, select: cardSelect }));
  },

  async deleteCard(userId, id) {
    const { count } = await prisma.flashcard.deleteMany({ where: { id, userId } });
    if (!count) throw httpError(404, 'Flashcard not found');
  },

  async reviewCard(userId, id, grade) {
    const card = await prisma.flashcard.findFirst({ where: { id, userId }, select: { box: true } });
    if (!card) throw httpError(404, 'Flashcard not found');
    const updated = await prisma.flashcard.update({ where: { id }, data: schedule(card.box, grade), select: cardSelect });
    await achievementsService.recordActivity(userId);
    return present(updated);
  },

  /** Writes cards from the lesson text (LLM, or fill-in-the-blank offline) into the learner's own deck. */
  async draftCards(user, lessonId) {
    const lesson = await requireLesson(user, lessonId);
    const passages = chunkText(lesson.content || '').slice(0, 8).map((content, i) => ({ ref: i + 1, content }));
    if (!passages.length) throw httpError(422, 'This lesson has no text to make flashcards from');

    const existing = await prisma.flashcard.findMany({ where: { userId: user.userId, lessonId }, select: { front: true } });
    const known = new Set(existing.map((c) => c.front.toLowerCase()));
    const draft = await draftJson({
      userId: user.userId,
      schema: cardsSchema,
      system:
        'You write flashcards for spaced repetition. Reply with JSON only: {"cards":[{"front":"...","back":"..."}]}. Each card asks for one fact or idea, the back answers in one or two short sentences, grounded only in the given material, same language as the material. No Markdown.',
      user: `Lesson: ${lesson.title}\nWrite ${DRAFT_CARDS} flashcards.${known.size ? `\nThe learner already has these, write different ones:\n${existing.map((c) => `- ${c.front}`).join('\n')}` : ''}\n\nMaterial:\n${passages.map((p) => p.content).join('\n\n')}`,
    });
    const cards = (draft?.cards || clozeQuestions(passages, DRAFT_CARDS + known.size).map((c) => ({ front: c.question, back: c.answer })))
      .filter((c) => !known.has(c.front.toLowerCase()))
      .slice(0, DRAFT_CARDS);
    if (!cards.length) throw httpError(422, 'No new flashcards could be made from this lesson');

    await prisma.flashcard.createMany({ data: cards.map((c) => ({ front: c.front, back: c.back, userId: user.userId, lessonId })) });
    return { created: cards.length };
  },
};

module.exports = { studyService };
