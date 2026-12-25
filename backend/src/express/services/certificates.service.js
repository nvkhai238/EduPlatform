const crypto = require('node:crypto');
const { prisma } = require('../lib/prisma');
const { notificationsService } = require('./notifications.service');

const certificatesService = {
  /** Safe to call every time a course is at 100%: the unique key keeps it to one per student and course. */
  async issue(studentId, courseId) {
    const course = await prisma.course.findUnique({ where: { id: courseId }, select: { title: true } });
    if (!course) return;
    const code = crypto.randomBytes(6).toString('hex').toUpperCase();
    const { count } = await prisma.certificate.createMany({
      data: [{ code, studentId, courseId, courseTitle: course.title }],
      skipDuplicates: true,
    });
    if (!count) return;
    await notificationsService.notify([studentId], { type: 'CERTIFICATE', data: { course: course.title }, link: `/certificates/${code}` });
  },

  listMine(studentId) {
    return prisma.certificate.findMany({
      where: { studentId },
      orderBy: { issuedAt: 'desc' },
      select: { code: true, courseId: true, courseTitle: true, issuedAt: true },
    });
  },

  /** Public check by code: only what is printed on the certificate. */
  async verify(code) {
    const found = await prisma.certificate.findUnique({
      where: { code: code.toUpperCase() },
      select: {
        code: true,
        courseTitle: true,
        issuedAt: true,
        student: { select: { name: true } },
        course: { select: { teacher: { select: { name: true } } } },
      },
    });
    if (!found) return null;
    const { student, course, ...certificate } = found;
    return { ...certificate, studentName: student.name, teacherName: course?.teacher.name || null };
  },
};

module.exports = { certificatesService };
