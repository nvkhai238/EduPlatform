const { prisma } = require('../lib/prisma');

const notificationsService = {
  /** Never throws: the action that caused the notification has already succeeded. */
  async notify(userIds, { type, data, link }) {
    if (!userIds.length) return;
    try {
      await prisma.notification.createMany({ data: userIds.map((userId) => ({ userId, type, data, link })) });
    } catch (error) {
      console.error('Creating notifications failed:', error.message);
    }
  },

  async list(userId) {
    const [unread, items] = await Promise.all([
      prisma.notification.count({ where: { userId, readAt: null } }),
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 30,
        select: { id: true, type: true, data: true, link: true, readAt: true, createdAt: true },
      }),
    ]);
    return { unread, items };
  },

  markAllRead(userId) {
    return prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
  },
};

module.exports = { notificationsService };
