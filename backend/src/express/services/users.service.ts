import { UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';

type CreateUserInput = {
  email: string;
  name: string;
  password: string;
  role?: UserRole;
};

export const usersService = {
  create(data: CreateUserInput) {
    return prisma.user.create({ data });
  },

  findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  },

  findById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  },

  findPublicById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatar: true,
        createdAt: true,
      },
    });
  },

  findAllPublic() {
    return prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatar: true,
        createdAt: true,
      },
    });
  },
};
