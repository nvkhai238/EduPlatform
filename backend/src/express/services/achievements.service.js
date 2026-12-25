const { EnrollmentStatus } = require('@prisma/client');
const { prisma } = require('../lib/prisma');
const { localDay } = require('../lib/day');
const { badges, longestStreak } = require('../lib/badges');

const achievementsService = {
  /** Counts a study action for today's streak and calendar. A failure must not undo the action itself. */
  async recordActivity(userId) {
    const day = localDay();
    try {
      await prisma.activityDay.upsert({
        where: { userId_day: { userId, day } },
        create: { userId, day, count: 1 },
        update: { count: { increment: 1 } },
      });
    } catch (error) {
      console.error('Recording activity failed:', error.message);
    }
  },

  async summary(userId) {
    const [activity, lessons, courses, perfectQuizzes, answers, dueCards] = await Promise.all([
      prisma.activityDay.findMany({ where: { userId }, orderBy: { day: 'asc' }, select: { day: true, count: true } }),
      prisma.progress.count({ where: { studentId: userId, isCompleted: true } }),
      prisma.enrollment.count({ where: { studentId: userId, status: EnrollmentStatus.COMPLETED } }),
      prisma.quizAttempt.count({ where: { studentId: userId, score: 100 } }),
      // Answers to other people's questions only.
      prisma.comment.count({ where: { userId, parent: { userId: { not: userId } } } }),
      prisma.flashcard.count({ where: { userId, dueAt: { lte: new Date() } } }),
    ]);
    return {
      activity: activity.slice(-126),
      badges: badges({ lessons, courses, perfectQuizzes, answers, longestStreak: longestStreak(activity.map((a) => a.day)) }),
      dueCards,
    };
  },
};

module.exports = { achievementsService };
