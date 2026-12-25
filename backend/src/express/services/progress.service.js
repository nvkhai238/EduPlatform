const { EnrollmentStatus } = require('@prisma/client');
const { prisma } = require('../lib/prisma');
const { localDay } = require('../lib/day');
const { percent, streakDays } = require('../lib/planner');
const { achievementsService } = require('./achievements.service');
const { certificatesService } = require('./certificates.service');

const DEFAULT_LESSON_MINUTES = 15;

const progressService = {
  async recomputeCourseProgress(studentId, courseId) {
    const [total, done] = await Promise.all([
      prisma.lesson.count({ where: { section: { courseId } } }),
      prisma.progress.count({
        where: { studentId, isCompleted: true, lesson: { section: { courseId } } },
      }),
    ]);
    const value = percent(done, total);

    const { count } = await prisma.enrollment.updateMany({
      where: { studentId, courseId, status: { not: EnrollmentStatus.DROPPED } },
      data: {
        progress: value,
        status: value >= 100 ? EnrollmentStatus.COMPLETED : EnrollmentStatus.ACTIVE,
      },
    });
    if (count && value >= 100) await certificatesService.issue(studentId, courseId);
    return value;
  },

  async setLessonCompletion(studentId, lessonId, completed, { countActivity = true } = {}) {
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { id: true, section: { select: { courseId: true } } },
    });
    if (!lesson) throw new Error('LESSON_NOT_FOUND');

    const courseId = lesson.section.courseId;
    const enrollment = await prisma.enrollment.findUnique({
      where: { studentId_courseId: { studentId, courseId } },
    });
    if (!enrollment || enrollment.status === EnrollmentStatus.DROPPED) {
      throw new Error('NOT_ENROLLED');
    }

    await prisma.progress.upsert({
      where: { studentId_lessonId: { studentId, lessonId } },
      create: { studentId, lessonId, isCompleted: completed },
      update: { isCompleted: completed, lastWatchedAt: new Date() },
    });

    if (completed && countActivity) await achievementsService.recordActivity(studentId);

    return { courseId, progress: await this.recomputeCourseProgress(studentId, courseId) };
  },

  async getCourseProgress(studentId, courseId) {
    const [enrollment, rows] = await Promise.all([
      prisma.enrollment.findUnique({
        where: { studentId_courseId: { studentId, courseId } },
      }),
      prisma.progress.findMany({
        where: { studentId, isCompleted: true, lesson: { section: { courseId } } },
        select: { lessonId: true },
      }),
    ]);
    return {
      enrolled: Boolean(enrollment && enrollment.status !== EnrollmentStatus.DROPPED),
      progress: enrollment?.progress || 0,
      status: enrollment?.status || null,
      completedLessonIds: rows.map((row) => row.lessonId),
    };
  },

  /** Every active course of a student with its next unfinished lesson. */
  async learningStatus(studentId) {
    const [enrollments, completed, activity] = await Promise.all([
      prisma.enrollment.findMany({
        where: { studentId, status: { not: EnrollmentStatus.DROPPED } },
        orderBy: { updatedAt: 'desc' },
        select: {
          progress: true,
          status: true,
          course: {
            select: {
              id: true,
              title: true,
              level: true,
              category: { select: { name: true } },
              sections: {
                orderBy: { order: 'asc' },
                select: {
                  lessons: {
                    orderBy: { position: 'asc' },
                    select: { id: true, title: true, duration: true },
                  },
                },
              },
            },
          },
        },
      }),
      prisma.progress.findMany({
        where: { studentId, isCompleted: true },
        select: { lessonId: true },
      }),
      prisma.activityDay.findMany({ where: { userId: studentId }, orderBy: { day: 'desc' }, take: 1000, select: { day: true } }),
    ]);

    const doneIds = new Set(completed.map((row) => row.lessonId));

    const courses = enrollments.map(({ course, progress, status }) => {
      const lessons = course.sections.flatMap((section) => section.lessons);
      const remaining = lessons.filter((lesson) => !doneIds.has(lesson.id));
      return {
        courseId: course.id,
        title: course.title,
        level: course.level,
        category: course.category?.name || null,
        status,
        progress,
        totalLessons: lessons.length,
        completedLessons: lessons.length - remaining.length,
        nextLesson: remaining[0] ? { id: remaining[0].id, title: remaining[0].title } : null,
        remainingMinutes: remaining.reduce(
          (sum, lesson) => sum + (lesson.duration || DEFAULT_LESSON_MINUTES),
          0,
        ),
      };
    });

    return {
      courses,
      completedLessons: completed.length,
      streakDays: streakDays(activity.map((row) => row.day), localDay()),
    };
  },
};

module.exports = { progressService, DEFAULT_LESSON_MINUTES };
