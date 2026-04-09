const { UserRole } = require('@prisma/client');
const { prisma } = require('../lib/prisma');

const coursesService = {
  createCourse(data) {
    return prisma.course.create({
      data,
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        category: true,
      },
    });
  },

  listCourses() {
    return prisma.course.findMany({
      where: { isPublished: true },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
          },
        },
        category: true,
        _count: {
          select: {
            sections: true,
            enrollments: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  listCoursesForTeacher(teacherId) {
    return prisma.course.findMany({
      where: { teacherId },
      include: {
        category: true,
        _count: {
          select: {
            sections: true,
            enrollments: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  findCourseById(courseId) {
    return prisma.course.findUnique({
      where: { id: courseId },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        category: true,
        sections: {
          include: {
            lessons: {
              orderBy: { position: 'asc' },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
    });
  },

  updateCourse(courseId, data) {
    return prisma.course.update({
      where: { id: courseId },
      data,
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
          },
        },
        category: true,
      },
    });
  },

  deleteCourse(courseId) {
    return prisma.course.delete({ where: { id: courseId } });
  },

  async canManageCourse(userId, role, courseId) {
    if (role === UserRole.ADMIN) {
      return true;
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { teacherId: true },
    });

    if (!course) {
      return false;
    }

    return course.teacherId === userId;
  },
};

module.exports = { coursesService };
