import { Router } from 'express';
import { authService } from '../services/auth.service';
import { requireAuth } from '../middlewares/auth.middleware';
import { usersService } from '../services/users.service';
import { AuthenticatedRequest } from '../types/auth.types';
import { validateBody } from '../middlewares/validation.middleware';
import {
  googleAuthSchema,
  loginSchema,
  registerSchema,
} from '../validation/schemas';

export const authRouter = Router();

authRouter.post(
  '/register',
  validateBody(registerSchema),
  async (req, res, next) => {
    try {
      const { email, password, name, role } = req.body;

      const response = await authService.register({
        email,
        password,
        name,
        role,
      });
      return res.status(201).json(response);
    } catch (error) {
      if (error instanceof Error && error.message === 'EMAIL_EXISTS') {
        return res.status(409).json({ message: 'Email already exists' });
      }

      return next(error);
    }
  },
);

authRouter.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await authService.validateUser(email, password);
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    return res.json(authService.buildAuthResponse(user));
  } catch (error) {
    return next(error);
  }
});

authRouter.post(
  '/google',
  validateBody(googleAuthSchema),
  async (req, res, next) => {
    try {
      const { token } = req.body;

      const response = await authService.googleLogin(token);
      return res.json(response);
    } catch (error) {
      if (error instanceof Error && error.message === 'INVALID_GOOGLE_TOKEN') {
        return res.status(401).json({ message: 'Google token is invalid' });
      }

      return next(error);
    }
  },
);

authRouter.get(
  '/me',
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const user = await usersService.findPublicById(req.user!.userId);
      return res.json(user);
    } catch (error) {
      return next(error);
    }
  },
);
