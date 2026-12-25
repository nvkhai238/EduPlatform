const { EnrollmentStatus, UserRole } = require('@prisma/client');
const { prisma } = require('../lib/prisma');
const { withRatings } = require('./community.service');
const { knowledgeService } = require('./knowledge.service');
const { progressService } = require('./progress.service');
const { canViewContent } = require('../lib/access');

// Catalog cards only need these columns; avoids pulling full descriptions of relations.
const courseCardSelect = {
  id: true,
  title: true,
  description: true,
  thumbnail: true,
  level: true,
  price: true,
  isPublished: true,
  createdAt: true,
  updatedAt: true,
  teacher: { select: { id: true, name: true } },
  category: { select: { id: true, name: true } },
  _count: { select: { sections: true, enrollments: true } },
};

/** Re-embeds the course and refreshes every enrolled student's percentage after curriculum edits. */
function afterCurriculumChange(courseId) {
  knowledgeService.queue(`course:${courseId}`, async () => {
    await knowledgeService.indexCourse(courseId);
    const enrollments = await prisma.enrollment.findMany({
      where: { courseId, status: { not: EnrollmentStatus.DROPPED } },
      select: { studentId: true },
    });
    for (const { studentId } of enrollments) {
      await progressService.recomputeCourseProgress(studentId, courseId);
    }
  });
}

const coursesService = {
  afterCurriculumChange,

  async createCourse(data) {
    const course = await prisma.course.create({ data, select: courseCardSelect });
    knowledgeService.queue(`course:${course.id}`, () => knowledgeService.indexCourse(course.id));
    return course;
  },

  async listCourses({ q, level, category } = {}) {
    const courses = await prisma.course.findMany({
      where: {
        isPublished: true,
        ...(level ? { level } : {}),
        ...(category ? { category: { name: category } } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: 'insensitive' } },
                { description: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: courseCardSelect,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return withRatings(courses);
  },

  async listSaved(userId) {
    const saved = await prisma.savedCourse.findMany({
      where: { userId, course: { isPublished: true } },
      orderBy: { createdAt: 'desc' },
      select: { course: { select: courseCardSelect } },
    });
    return withRatings(saved.map((s) => s.course));
  },

  saveCourse(userId, courseId) {
    const key = { userId, courseId };
    return prisma.savedCourse.upsert({ where: { userId_courseId: key }, create: key, update: {} });
  },

  unsaveCourse(userId, courseId) {
    return prisma.savedCourse.deleteMany({ where: { userId, courseId } });
  },

  async listCoursesForTeacher(user) {
    const courses = await prisma.course.findMany({
      where: user.role === UserRole.ADMIN ? {} : { teacherId: user.userId },
      select: courseCardSelect,
      orderBy: { updatedAt: 'desc' },
    });
    return withRatings(courses);
  },

  findCourseById(courseId) {
    return prisma.course.findUnique({
      where: { id: courseId },
      include: {
        teacher: { select: { id: true, name: true, bio: true, avatar: true } },
        category: true,
        _count: { select: { enrollments: true } },
        sections: {
          include: { lessons: { orderBy: { position: 'asc' } } },
          orderBy: { order: 'asc' },
        },
      },
    });
  },

  /**
   * Course detail for a viewer. Unpublished courses are visible to their owner and admins only;
   * lesson bodies and videos are visible to enrolled students, owners, admins, or when the lesson is free.
   */
  async getCourseForViewer(courseId, user) {
    const course = await this.findCourseById(courseId);
    if (!course) return null;

    const canManage =
      Boolean(user) && (user.role === UserRole.ADMIN || course.teacherId === user.userId);
    if (!course.isPublished && !canManage) return null;

    const enrollment = user
      ? await prisma.enrollment.findUnique({
          where: { studentId_courseId: { studentId: user.userId, courseId } },
        })
      : null;
    const enrolled = Boolean(enrollment && enrollment.status !== EnrollmentStatus.DROPPED);

    const sections = course.sections.map((section) => ({
      ...section,
      lessons: section.lessons.map((lesson) => {
        const unlocked = canViewContent({
          user,
          teacherId: course.teacherId,
          isPublished: course.isPublished,
          isFree: lesson.isFree,
          enrollmentStatus: enrollment?.status,
        });
        return unlocked
          ? { ...lesson, locked: false }
          : { ...lesson, content: null, videoUrl: null, locked: true };
      }),
    }));

    return {
      ...course,
      sections,
      access: {
        canManage,
        enrolled,
        progress: enrollment?.progress || 0,
        status: enrollment?.status || null,
      },
    };
  },

  async updateCourse(courseId, data) {
    const course = await prisma.course.update({
      where: { id: courseId },
      data,
      select: courseCardSelect,
    });
    knowledgeService.queue(`course:${courseId}`, () => knowledgeService.indexCourse(courseId));
    return course;
  },

  async deleteCourse(courseId) {
    await prisma.course.delete({ where: { id: courseId } });
    knowledgeService.queue(`course:${courseId}`, () => knowledgeService.indexCourse(courseId));
  },

  async canManageCourse(userId, role, courseId) {
    if (role === UserRole.ADMIN) {
      const exists = await prisma.course.count({ where: { id: courseId } });
      return exists > 0;
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { teacherId: true },
    });
    return Boolean(course) && course.teacherId === userId;
  },

  /** Returns the owning courseId when the user may edit the section, otherwise null. */
  async manageableCourseIdForSection(user, sectionId) {
    const section = await prisma.section.findUnique({
      where: { id: sectionId },
      select: { courseId: true, course: { select: { teacherId: true } } },
    });
    if (!section) return null;
    if (user.role !== UserRole.ADMIN && section.course.teacherId !== user.userId) return null;
    return section.courseId;
  },

  async manageableCourseIdForLesson(user, lessonId) {
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { sectionId: true },
    });
    return lesson ? this.manageableCourseIdForSection(user, lesson.sectionId) : null;
  },

  async createSection(courseId, { title, order }) {
    const nextOrder =
      order ?? (await prisma.section.count({ where: { courseId } }));
    const section = await prisma.section.create({
      data: { courseId, title, order: nextOrder },
      include: { lessons: true },
    });
    afterCurriculumChange(courseId);
    return section;
  },

  async updateSection(sectionId, courseId, data) {
    const section = await prisma.section.update({ where: { id: sectionId }, data });
    afterCurriculumChange(courseId);
    return section;
  },

  async deleteSection(sectionId, courseId) {
    await prisma.section.delete({ where: { id: sectionId } });
    afterCurriculumChange(courseId);
  },

  async createLesson(sectionId, courseId, data) {
    const position =
      data.position ?? (await prisma.lesson.count({ where: { sectionId } }));
    const lesson = await prisma.lesson.create({
      data: {
        ...data,
        position,
        sectionId,
        type: data.type || (data.videoUrl ? 'VIDEO' : 'TEXT'),
      },
    });
    afterCurriculumChange(courseId);
    return lesson;
  },

  async updateLesson(lessonId, courseId, data) {
    const lesson = await prisma.lesson.update({ where: { id: lessonId }, data });
    afterCurriculumChange(courseId);
    return lesson;
  },

  async deleteLesson(lessonId, courseId) {
    await prisma.lesson.delete({ where: { id: lessonId } });
    afterCurriculumChange(courseId);
  },

  listCategories() {
    return prisma.category.findMany({ orderBy: { name: 'asc' } });
  },
};

module.exports = { coursesService };
