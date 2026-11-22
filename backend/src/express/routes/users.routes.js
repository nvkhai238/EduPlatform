const { Router } = require('express');
const { UserRole } = require('@prisma/client');
const { requireAuth, requireRoles } = require('../middlewares/auth.middleware');
const { validateBody } = require('../middlewares/validation.middleware');
const { usersService } = require('../services/users.service');
const { roleSchema } = require('../validation/schemas');

const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.get('/', requireRoles(UserRole.ADMIN), async (_req, res, next) => {
  try {
    const users = await usersService.findAllPublic();
    return res.json(users);
  } catch (error) {
    return next(error);
  }
});

usersRouter.patch(
  '/:id/role',
  requireRoles(UserRole.ADMIN),
  validateBody(roleSchema),
  async (req, res, next) => {
    try {
      // Prevents the last admin from locking everyone out by demoting themselves.
      if (req.params.id === req.user.userId && req.body.role !== UserRole.ADMIN) {
        return res.status(400).json({ message: 'You cannot remove your own admin role' });
      }
      return res.json(await usersService.updateRole(req.params.id, req.body.role));
    } catch (error) {
      return next(error);
    }
  },
);

usersRouter.get('/:id', async (req, res, next) => {
  try {
    const isAdmin = req.user.role === UserRole.ADMIN;
    const isOwner = req.user.userId === req.params.id;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: 'You can only access your own profile' });
    }

    const user = await usersService.findPublicById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json(user);
  } catch (error) {
    return next(error);
  }
});

module.exports = { usersRouter };
