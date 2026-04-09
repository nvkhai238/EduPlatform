import { UserRole } from '@prisma/client';
import { OAuth2Client } from 'google-auth-library';
import * as bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { StringValue } from 'ms';
import { usersService } from './users.service';

type GoogleUserInfo = {
  email: string;
  name?: string;
};

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function signToken(user: { id: string; email: string; role: UserRole }) {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }

  const expiresIn =
    (process.env.JWT_EXPIRES_IN as StringValue | undefined) || '7d';
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    secret,
    {
      expiresIn,
    },
  );
}

async function getGoogleUserInfoFromIdToken(
  token: string,
): Promise<GoogleUserInfo | null> {
  const ticket = await googleClient.verifyIdToken({
    idToken: token,
    audience: process.env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();
  if (!payload?.email) {
    return null;
  }

  return {
    email: payload.email,
    name: payload.name,
  };
}

async function getGoogleUserInfoFromAccessToken(
  token: string,
): Promise<GoogleUserInfo | null> {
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

  const payload = (await response.json()) as {
    email?: string;
    name?: string;
  };

  if (!payload.email) {
    return null;
  }

  return {
    email: payload.email,
    name: payload.name,
  };
}

export const authService = {
  async validateUser(email: string, password: string) {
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

  buildAuthResponse(user: {
    id: string;
    email: string;
    name: string;
    role: UserRole;
  }) {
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

  async register(data: {
    email: string;
    password: string;
    name: string;
    role?: UserRole;
  }) {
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

  async googleLogin(googleToken: string) {
    let googleUserInfo: GoogleUserInfo | null = null;

    try {
      googleUserInfo = await getGoogleUserInfoFromIdToken(googleToken);
    } catch {
      googleUserInfo = null;
    }

    if (!googleUserInfo) {
      googleUserInfo = await getGoogleUserInfoFromAccessToken(googleToken);
    }

    if (!googleUserInfo?.email) {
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
};
