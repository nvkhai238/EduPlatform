const { EnrollmentStatus } = require('@prisma/client');
const { prisma } = require('../lib/prisma');

const enrollmentsService = {
  async enroll(studentId, courseId) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { isPublished: true },
    });
    if (!course || !course.isPublished) {
      throw new Error('COURSE_NOT_FOUND');
    }

    const existing = await prisma.enrollment.findUnique({
      where: { studentId_courseId: { studentId, courseId } },
    });

    if (existing) {
      if (existing.status === EnrollmentStatus.DROPPED) {
        return prisma.enrollment.update({
          where: { id: existing.id },
          data: { status: EnrollmentStatus.ACTIVE },
          include: {
            course: true,
          },
        });
      }

      throw new Error('ALREADY_ENROLLED');
    }

    return prisma.enrollment.create({
      data: {
        studentId,
        courseId,
      },
      include: {
        course: true,
      },
    });
  },

  listMyEnrollments(studentId) {
    return prisma.enrollment.findMany({
      where: {
        studentId,
        status: {
          not: EnrollmentStatus.DROPPED,
        },
      },
      include: {
        course: {
          include: {
            teacher: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: { enrolledAt: 'desc' },
    });
  },

  dropCourse(studentId, courseId) {
    return prisma.enrollment.update({
      where: { studentId_courseId: { studentId, courseId } },
      data: {
        status: EnrollmentStatus.DROPPED,
      },
    });
  },
};

module.exports = { enrollmentsService };
