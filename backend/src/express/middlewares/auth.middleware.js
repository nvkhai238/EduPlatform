const jwt = require('jsonwebtoken');
const { prisma } = require('../lib/prisma');

function readToken(req) {
  const header = req.headers.authorization;
  return header && header.startsWith('Bearer ') ? header.slice(7) : null;
}

/** Verifies the JWT and reloads the user, so role changes and deletions apply immediately. */
async function resolveUser(token) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured');

  let payload;
  try {
    payload = jwt.verify(token, secret);
  } catch {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, email: true, role: true },
  });
  return user ? { userId: user.id, email: user.email, role: user.role } : null;
}

async function requireAuth(req, res, next) {
  const token = readToken(req);
  if (!token) return res.status(401).json({ message: 'Unauthorized' });

  try {
    req.user = await resolveUser(token);
  } catch (error) {
    return next(error);
  }
  if (!req.user) return res.status(401).json({ message: 'Invalid or expired token' });
  return next();
}

/** Attaches req.user when a valid token is sent, otherwise continues as a guest. */
async function optionalAuth(req, _res, next) {
  const token = readToken(req);
  if (!token) return next();
  try {
    req.user = (await resolveUser(token)) || undefined;
    return next();
  } catch (error) {
    return next(error);
  }
}

function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    return next();
  };
}

module.exports = {
  requireAuth,
  optionalAuth,
  requireRoles,
};
