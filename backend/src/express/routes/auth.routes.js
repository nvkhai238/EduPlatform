const { Router } = require('express');
const { authService } = require('../services/auth.service');
const { requireAuth } = require('../middlewares/auth.middleware');
const { usersService } = require('../services/users.service');
const { validateBody } = require('../middlewares/validation.middleware');
const {
  googleAuthSchema,
  loginSchema,
  registerSchema,
} = require('../validation/schemas');

const authRouter = Router();

authRouter.post(
  '/register',
  validateBody(registerSchema),
  async (req, res, next) => {
    try {
      const { email, password, name, role, recaptchaToken } = req.body;
      await authService.verifyCaptcha(recaptchaToken);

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

      if (error instanceof Error && error.message === 'INVALID_CAPTCHA') {
        return res
          .status(400)
          .json({ message: 'Xác thực Captcha thất bại, vui lòng thử lại.' });
      }

      return next(error);
    }
  },
);

authRouter.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password, recaptchaToken } = req.body;
    await authService.verifyCaptcha(recaptchaToken);

    const user = await authService.validateUser(email, password);
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    return res.json(authService.buildAuthResponse(user));
  } catch (error) {
    if (error instanceof Error && error.message === 'INVALID_CAPTCHA') {
      return res
        .status(400)
        .json({ message: 'Xác thực Captcha thất bại, vui lòng thử lại.' });
    }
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

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await usersService.findPublicById(req.user.userId);
    return res.json(user);
  } catch (error) {
    return next(error);
  }
});

module.exports = { authRouter };
