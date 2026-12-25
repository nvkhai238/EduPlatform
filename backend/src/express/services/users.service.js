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
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  updatePassword(id, password) {
    return prisma.user.update({ where: { id }, data: { password }, select: { id: true } });
  },

  updateRole(id, role) {
    return prisma.user.update({ where: { id }, data: { role }, select: publicUserSelect });
  },
};

module.exports = { usersService };
