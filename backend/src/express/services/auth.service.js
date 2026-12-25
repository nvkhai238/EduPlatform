const { UserRole } = require('@prisma/client');
const { OAuth2Client } = require('google-auth-library');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { usersService } = require('./users.service');
const { mailService } = require('./mail.service');
const { httpError } = require('../middlewares/error.middleware');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function jwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }

  return secret;
}

// Signing with the current password hash makes a reset link single use: it dies once the password changes.
const resetSecret = (user) => `${jwtSecret()}:${user.password}`;

// A separate secret, so a verification link can never be used as a sign-in token.
const verifySecret = () => `${jwtSecret()}:verify-email`;
const signVerifyToken = (user) => jwt.sign({ sub: user.id }, verifySecret(), { expiresIn: '7d' });

function signToken(user) {
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    jwtSecret(),
    {
      expiresIn,
    },
  );
}

async function getGoogleUserInfoFromIdToken(token) {
  const ticket = await googleClient.verifyIdToken({
    idToken: token,
    audience: process.env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();
  if (!payload || !payload.email) {
    return null;
  }

  return {
    email: payload.email,
    name: payload.name,
  };
}

async function getGoogleUserInfoFromAccessToken(token) {
  const response = await fetch(
    'https://www.googleapis.com/oauth2/v3/userinfo',
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    return null;
  }

  const payload = await response.json();
  if (!payload.email) {
    return null;
  }

  return {
    email: payload.email,
    name: payload.name,
  };
}

const authService = {
  async validateUser(email, password) {
    const user = await usersService.findByEmail(email);
    if (!user) {
      return null;
    }

    const matched = await bcrypt.compare(password, user.password);
    if (!matched) {
      return null;
    }

    return user;
  },

  buildAuthResponse(user) {
    return {
      access_token: signToken(user),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  },

  async register(data) {
    const existingUser = await usersService.findByEmail(data.email);
    if (existingUser) {
      throw new Error('EMAIL_EXISTS');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const user = await usersService.create({
      ...data,
      password: hashedPassword,
    });
    mailService.sendWelcome(user.email, signVerifyToken(user));

    return this.buildAuthResponse(user);
  },

  async googleLogin(googleToken) {
    let googleUserInfo = null;

    try {
      googleUserInfo = await getGoogleUserInfoFromIdToken(googleToken);
    } catch {
      googleUserInfo = null;
    }

    if (!googleUserInfo) {
      googleUserInfo = await getGoogleUserInfoFromAccessToken(googleToken);
    }

    if (!googleUserInfo || !googleUserInfo.email) {
      throw new Error('INVALID_GOOGLE_TOKEN');
    }

    let user = await usersService.findByEmail(googleUserInfo.email);

    if (!user) {
      user = await usersService.create({
        email: googleUserInfo.email,
        name: googleUserInfo.name || googleUserInfo.email.split('@')[0],
        password: await bcrypt.hash(Math.random().toString(36).slice(-8), 10),
        role: UserRole.STUDENT,
      });
      mailService.sendWelcome(user.email);
    }
    // Google has already confirmed the mailbox.
    await usersService.markEmailVerified(user.id);

    return this.buildAuthResponse(user);
  },

  /** False when the current password is wrong. */
  async changePassword(userId, currentPassword, password) {
    const user = await usersService.findById(userId);
    if (!(await bcrypt.compare(currentPassword, user.password))) return false;
    await usersService.updatePassword(userId, await bcrypt.hash(password, 10));
    return true;
  },

  /** Says nothing about whether the account exists; the link goes to the mailbox only. */
  async requestPasswordReset(email) {
    const user = await usersService.findByEmail(email);
    if (!user) return;
    const token = jwt.sign({ sub: user.id }, resetSecret(user), { expiresIn: '30m' });
    mailService.sendPasswordReset(user.email, token);
  },

  async resetPassword(token, password) {
    const id = jwt.decode(token)?.sub;
    const user = typeof id === 'string' ? await usersService.findById(id) : null;
    if (!user) throw new Error('INVALID_RESET_TOKEN');

    try {
      jwt.verify(token, resetSecret(user));
    } catch {
      throw new Error('INVALID_RESET_TOKEN');
    }
    await usersService.updatePassword(user.id, await bcrypt.hash(password, 10));
    // The link was opened from the mailbox.
    await usersService.markEmailVerified(user.id);
  },

  async resendVerification(userId) {
    const user = await usersService.findById(userId);
    if (!user.emailVerifiedAt) mailService.sendVerification(user.email, signVerifyToken(user));
  },

  async verifyEmail(token) {
    let id;
    try {
      id = jwt.verify(token, verifySecret()).sub;
    } catch {
      throw httpError(400, 'Verification link is invalid or has expired');
    }
    await usersService.markEmailVerified(id);
  },

  // Captcha is enforced only when RECAPTCHA_SECRET_KEY is configured (skipped in local dev).
  async verifyCaptcha(token) {
    const secretKey = process.env.RECAPTCHA_SECRET_KEY;

    if (!secretKey) {
      return;
    }

    if (!token) {
      throw new Error('INVALID_CAPTCHA');
    }

    const response = await fetch(
      'https://www.google.com/recaptcha/api/siteverify',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          secret: secretKey,
          response: token,
        }),
      },
    );

    const data = await response.json();

    if (!data.success) {
      throw new Error('INVALID_CAPTCHA');
    }
  },
};

module.exports = { authService };
