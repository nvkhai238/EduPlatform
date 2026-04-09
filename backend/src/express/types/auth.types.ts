import { UserRole } from '@prisma/client';
import { Request } from 'express';

export type AuthUser = {
  userId: string;
  email: string;
  role: UserRole;
};

export type JwtPayload = {
  sub: string;
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
};

export type AuthenticatedRequest = Request & {
  user?: AuthUser;
};
