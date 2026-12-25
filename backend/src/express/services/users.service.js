const { localDay } = require('../lib/day');
const { prisma } = require('../lib/prisma');

const publicUserSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  avatar: true,
  bio: true,
  createdAt: true,
};

const usersService = {
  create(data) {
    return prisma.user.create({ data });
  },

  findByEmail(email) {
    return prisma.user.findUnique({ where: { email } });
  },

  findById(id) {
    return prisma.user.findUnique({ where: { id } });
  },

  findPublicById(id) {
    return prisma.user.findUnique({ where: { id }, select: publicUserSelect });
  },

  findAllPublic() {
    return prisma.user.findMany({
      select: {
        ...publicUserSelect,
        _count: { select: { enrollments: true, teachingCourses: true, articles: true } },
        // At most one row: today's AI tokens.
        aiUsage: { where: { day: localDay() }, select: { tokens: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  updateProfile(id, data) {
    return prisma.user.update({ where: { id }, data, select: publicUserSelect });
  },

  updatePassword(id, password) {
    return prisma.user.update({ where: { id }, data: { password }, select: { id: true } });
  },

  /** Keeps the first date. */
  markEmailVerified(id) {
    return prisma.user.updateMany({ where: { id, emailVerifiedAt: null }, data: { emailVerifiedAt: new Date() } });
  },

  updateRole(id, role) {
    return prisma.user.update({ where: { id }, data: { role }, select: publicUserSelect });
  },
};

module.exports = { usersService };
