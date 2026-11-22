const { UserRole } = require('@prisma/client');
const { OAuth2Client } = require('google-auth-library');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { usersService } = require('./users.service');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function signToken(user) {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }

  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    secret,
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
    }

    return this.buildAuthResponse(user);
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
