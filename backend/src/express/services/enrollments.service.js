const { EnrollmentStatus, OrderStatus } = require('@prisma/client');
const { prisma } = require('../lib/prisma');

const enrollmentsService = {
  /** Free courses, or paid ones with a PAID order or an earlier (dropped) enrollment. */
  async enroll(studentId, courseId) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { isPublished: true, price: true },
    });
    if (!course || !course.isPublished) {
      throw new Error('COURSE_NOT_FOUND');
    }

    const existing = await prisma.enrollment.findUnique({
      where: { studentId_courseId: { studentId, courseId } },
    });

    if (!existing && Math.round(course.price) > 0) {
      const paid = await prisma.order.count({ where: { studentId, courseId, status: OrderStatus.PAID } });
      if (!paid) throw new Error('PAYMENT_REQUIRED');
    }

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
