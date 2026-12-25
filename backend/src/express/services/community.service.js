const { prisma } = require('../lib/prisma');
const { lessonAccess, VIEWING_STATUSES } = require('../lib/access');
const { httpError } = require('../middlewares/error.middleware');
const { notificationsService } = require('./notifications.service');

const excerpt = (text) => (text.length > 120 ? `${text.slice(0, 117)}...` : text);
const authorSelect = { select: { id: true, name: true } };
const average = (value) => (value ? Math.round(value * 10) / 10 : null);

/** Adds rating: { average, count } to course cards with one query. */
async function withRatings(courses) {
  const rows = await prisma.review.groupBy({
    by: ['courseId'],
    where: { courseId: { in: courses.map((c) => c.id) } },
    _avg: { rating: true },
    _count: true,
  });
  const byCourse = new Map(rows.map((r) => [r.courseId, { average: average(r._avg.rating), count: r._count }]));
  return courses.map((course) => ({ ...course, rating: byCourse.get(course.id) || { average: null, count: 0 } }));
}

async function requireLesson(user, lessonId) {
  const access = await lessonAccess(user, lessonId);
  if (!access) throw httpError(404, 'Lesson not found');
  if (!access.allowed) throw httpError(403, 'Enroll in this course to join the discussion');
  return access;
}

const isEnrolled = (studentId, courseId) =>
  prisma.enrollment.count({ where: { studentId, courseId, status: { in: VIEWING_STATUSES } } }).then(Boolean);

const communityService = {
  // ---------- Reviews ----------

  async listReviews(courseId) {
    const where = { courseId, course: { isPublished: true } };
    const [stats, items] = await Promise.all([
      prisma.review.aggregate({ where, _avg: { rating: true }, _count: true }),
      prisma.review.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        take: 50,
        select: { id: true, rating: true, comment: true, updatedAt: true, student: authorSelect },
      }),
    ]);
    return { average: average(stats._avg.rating), count: stats._count, items };
  },

  async saveReview(user, courseId, { rating, comment = null }) {
    const course = await prisma.course.findUnique({ where: { id: courseId }, select: { title: true, teacherId: true } });
    if (!course) throw httpError(404, 'Course not found');
    if (course.teacherId === user.userId) throw httpError(403, 'You cannot review your own course');
    if (!(await isEnrolled(user.userId, courseId))) throw httpError(403, 'Only enrolled learners can review this course');

    const key = { studentId_courseId: { studentId: user.userId, courseId } };
    const existing = await prisma.review.count({ where: { studentId: user.userId, courseId } });
    const review = await prisma.review.upsert({
      where: key,
      create: { studentId: user.userId, courseId, rating, comment },
      update: { rating, comment },
      select: { id: true, rating: true, comment: true, updatedAt: true, student: authorSelect },
    });
    if (!existing) {
      await notificationsService.notify([course.teacherId], {
        type: 'REVIEW',
        data: { name: review.student.name, course: course.title, rating },
        link: `/courses/${courseId}#reviews`,
      });
    }
    return review;
  },

  async deleteReview(user, id) {
    const review = await prisma.review.findUnique({ where: { id }, select: { studentId: true } });
    if (!review || (review.studentId !== user.userId && user.role !== 'ADMIN')) throw httpError(404, 'Review not found');
    await prisma.review.delete({ where: { id } });
  },

  // ---------- Lesson discussion ----------

  async listComments(user, lessonId) {
    const access = await requireLesson(user, lessonId);
    const { section } = access.lesson;
    const present = (c) => ({
      id: c.id,
      content: c.content,
      createdAt: c.createdAt,
      author: { ...c.user, isTeacher: c.user.id === section.course.teacherId },
      canDelete: access.canManage || c.user.id === user.userId,
    });
    const questions = await prisma.comment.findMany({
      where: { lessonId, parentId: null },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { user: authorSelect, replies: { orderBy: { createdAt: 'asc' }, include: { user: authorSelect } } },
    });
    return questions.map((q) => ({ ...present(q), replies: q.replies.map(present) }));
  },

  async addComment(user, lessonId, { content, parentId }) {
    const { lesson, courseId } = await requireLesson(user, lessonId);
    const parent = parentId
      ? await prisma.comment.findFirst({ where: { id: parentId, lessonId, parentId: null }, select: { userId: true } })
      : null;
    if (parentId && !parent) throw httpError(404, 'Question not found');

    const comment = await prisma.comment.create({
      data: { lessonId, userId: user.userId, parentId, content },
      select: { id: true, user: { select: { name: true } } },
    });
    const recipient = parent ? parent.userId : lesson.section.course.teacherId;
    await notificationsService.notify(recipient === user.userId ? [] : [recipient], {
      type: parent ? 'REPLY' : 'QUESTION',
      data: { name: comment.user.name, lesson: lesson.title, excerpt: excerpt(content) },
      link: `/learn/${courseId}/${lessonId}#discussion`,
    });
    return { id: comment.id };
  },

  async deleteComment(user, id) {
    const comment = await prisma.comment.findUnique({ where: { id }, select: { userId: true, lessonId: true } });
    const allowed = comment && (comment.userId === user.userId || (await lessonAccess(user, comment.lessonId)).canManage);
    if (!allowed) throw httpError(404, 'Comment not found');
    await prisma.comment.delete({ where: { id } });
  },

  // ---------- Course announcements ----------

  async listAnnouncements(user, courseId) {
    const course = await prisma.course.findUnique({ where: { id: courseId }, select: { teacherId: true } });
    if (!course) throw httpError(404, 'Course not found');
    const canManage = user.role === 'ADMIN' || course.teacherId === user.userId;
    if (!canManage && !(await isEnrolled(user.userId, courseId))) throw httpError(403, 'Enroll in this course first');
    return prisma.announcement.findMany({
      where: { courseId },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: { id: true, title: true, content: true, createdAt: true },
    });
  },

  /** Callers check that the user manages the course. */
  async announce(user, courseId, { title, content }) {
    const announcement = await prisma.announcement.create({
      data: { courseId, title, content },
      select: { id: true, title: true, content: true, createdAt: true, course: { select: { title: true } } },
    });
    const { course, ...result } = announcement;
    const students = await prisma.enrollment.findMany({
      where: { courseId, status: { in: VIEWING_STATUSES }, studentId: { not: user.userId } },
      select: { studentId: true },
    });
    await notificationsService.notify(students.map((s) => s.studentId), {
      type: 'ANNOUNCEMENT',
      data: { course: course.title, title, announcementId: result.id },
      link: `/courses/${courseId}#announcements`,
    });
    return { ...result, recipients: students.length };
  },

  /** Also withdraws the notifications it sent. */
  async deleteAnnouncement(user, id) {
    const found = await prisma.announcement.findUnique({ where: { id }, select: { course: { select: { teacherId: true } } } });
    if (!found || (user.role !== 'ADMIN' && found.course.teacherId !== user.userId)) throw httpError(404, 'Announcement not found');
    await prisma.$transaction([
      prisma.notification.deleteMany({ where: { type: 'ANNOUNCEMENT', data: { path: ['announcementId'], equals: id } } }),
      prisma.announcement.delete({ where: { id } }),
    ]);
  },
};

module.exports = { communityService, withRatings };
