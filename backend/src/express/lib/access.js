// Single source of truth for "may this user read this lesson's content, video and quiz".
// Course detail, video links, quizzes, RAG retrieval and the lesson widget all go through here.
const { EnrollmentStatus, UserRole } = require('@prisma/client');
const { prisma } = require('./prisma');

const VIEWING_STATUSES = [EnrollmentStatus.ACTIVE, EnrollmentStatus.COMPLETED];

/** Pure rule, in order: admin, course owner, free lesson of a published course, active enrollment. */
function canViewContent({ user, teacherId, isPublished, isFree, enrollmentStatus }) {
  if (user?.role === UserRole.ADMIN) return true;
  if (user && user.userId === teacherId) return true;
  if (!isPublished) return false;
  if (isFree) return true;
  return Boolean(user) && VIEWING_STATUSES.includes(enrollmentStatus);
}

/** Loads the lesson with what the rule needs. Returns null when the lesson does not exist. */
async function lessonAccess(user, lessonId) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: {
      id: true,
      title: true,
      type: true,
      isFree: true,
      content: true,
      videoUrl: true,
      section: {
        select: { courseId: true, course: { select: { teacherId: true, isPublished: true } } },
      },
    },
  });
  if (!lesson) return null;

  const { courseId, course } = lesson.section;
  const enrollment = user
    ? await prisma.enrollment.findUnique({
        where: { studentId_courseId: { studentId: user.userId, courseId } },
        select: { status: true },
      })
    : null;

  const allowed = canViewContent({
    user,
    teacherId: course.teacherId,
    isPublished: course.isPublished,
    isFree: lesson.isFree,
    enrollmentStatus: enrollment?.status,
  });
  const canManage = Boolean(user) && (user.role === UserRole.ADMIN || user.userId === course.teacherId);
  return { lesson, courseId, allowed, canManage, enrolled: VIEWING_STATUSES.includes(enrollment?.status) };
}

/**
 * Course ids whose private (paid) chunks the user may retrieve. Null means every course (admin).
 */
async function accessibleCourseIds(user) {
  if (!user) return [];
  if (user.role === UserRole.ADMIN) return null;
  const [owned, enrolled] = await Promise.all([
    prisma.course.findMany({ where: { teacherId: user.userId }, select: { id: true } }),
    prisma.enrollment.findMany({
      where: { studentId: user.userId, status: { in: VIEWING_STATUSES } },
      select: { courseId: true },
    }),
  ]);
  return [...new Set([...owned.map((c) => c.id), ...enrolled.map((e) => e.courseId)])];
}

module.exports = { canViewContent, lessonAccess, accessibleCourseIds, VIEWING_STATUSES };
