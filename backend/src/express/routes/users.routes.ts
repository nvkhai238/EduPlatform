import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth, requireRoles } from '../middlewares/auth.middleware';
import { usersService } from '../services/users.service';
import { AuthenticatedRequest } from '../types/auth.types';

export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.get('/', requireRoles(UserRole.ADMIN), async (_req, res, next) => {
  try {
    const users = await usersService.findAllPublic();
    return res.json(users);
  } catch (error) {
    return next(error);
  }
});

usersRouter.get('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const isAdmin = req.user.role === UserRole.ADMIN;
    const isOwner = req.user.userId === req.params.id;

    if (!isAdmin && !isOwner) {
      return res
        .status(403)
        .json({ message: 'You can only access your own profile' });
    }

    const user = await usersService.findPublicById(req.params.id);
    return res.json(user);
  } catch (error) {
    return next(error);
  }
});
