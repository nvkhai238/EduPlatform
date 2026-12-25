const { Router } = require('express');
const { authService } = require('../services/auth.service');
const { requireAuth } = require('../middlewares/auth.middleware');
const { usersService } = require('../services/users.service');
const { mailService } = require('../services/mail.service');
const { asyncHandler } = require('../middlewares/error.middleware');
const { rateLimit } = require('../middlewares/rate-limit.middleware');
const { validateBody } = require('../middlewares/validation.middleware');
const {
  forgotPasswordSchema,
  googleAuthSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} = require('../validation/schemas');

const authRouter = Router();

authRouter.post(
  '/register',
  validateBody(registerSchema),
  // Per IP; SIGNUP_LIMIT can be raised while a whole classroom behind one address signs up.
  rateLimit({ max: Number(process.env.SIGNUP_LIMIT || 10), windowMs: 60 * 60 * 1000 }),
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

// Slows password guessing without locking the owner out from another address.
const loginLimit = rateLimit({ max: 20, key: (req) => `${req.ip} ${req.body.email}` });

authRouter.post('/login', validateBody(loginSchema), loginLimit, async (req, res, next) => {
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

authRouter.post(
  '/forgot-password',
  rateLimit({ max: 10 }),
  validateBody(forgotPasswordSchema),
  // Per address too, so nobody can flood one mailbox from many IPs.
  rateLimit({ max: 3, key: (req) => req.body.email }),
  async (req, res, next) => {
    if (!mailService.isEnabled()) return res.status(503).json({ message: 'Email is not configured' });
    try {
      await authService.requestPasswordReset(req.body.email);
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  },
);

authRouter.post('/reset-password', validateBody(resetPasswordSchema), async (req, res, next) => {
  try {
    await authService.resetPassword(req.body.token, req.body.password);
    return res.status(204).end();
  } catch (error) {
    if (error instanceof Error && error.message === 'INVALID_RESET_TOKEN') {
      return res.status(400).json({ message: 'Reset link is invalid or has expired' });
    }
    return next(error);
  }
});

authRouter.post('/verify-email', validateBody(verifyEmailSchema), asyncHandler(async (req, res) => {
  await authService.verifyEmail(req.body.token);
  res.status(204).end();
}));

authRouter.post(
  '/verify-email/resend',
  requireAuth,
  rateLimit({ max: 3, key: (req) => req.user.userId }),
  asyncHandler(async (req, res) => {
    if (!mailService.isEnabled()) return res.status(503).json({ message: 'Email is not configured' });
    await authService.resendVerification(req.user.userId);
    return res.status(204).end();
  }),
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
