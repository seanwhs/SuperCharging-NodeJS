import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from './errors.js';

export type UserRole = 'customer' | 'admin';

export interface AuthUser {
  id: string;
  role: UserRole;
  email: string;
}

const TOKEN_ISSUER = 'aerodesk-api';

/**
 * Sign a short-lived HS256 access token carrying the user's identity.
 * Long-lived refresh tokens, key rotation, and revocation lists are
 * production concerns covered in Part 04 of the tutorial series.
 */
export function signToken(user: AuthUser): string {
  return jwt.sign({ role: user.role, email: user.email }, env.JWT_SECRET, {
    subject: user.id,
    expiresIn: `${env.JWT_TTL_HOURS}h`,
    issuer: TOKEN_ISSUER,
  });
}

export function verifyToken(token: string): AuthUser {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, { issuer: TOKEN_ISSUER });
    if (typeof decoded === 'string' || !decoded.sub) {
      throw new Error('unexpected token shape');
    }
    const payload = decoded as { sub: string; role?: string; email?: string };
    if (payload.role !== 'customer' && payload.role !== 'admin') {
      throw new Error('unknown role');
    }
    return {
      id: payload.sub,
      role: payload.role,
      email: typeof payload.email === 'string' ? payload.email : '',
    };
  } catch {
    throw ApiError.unauthorized('Invalid or expired token');
  }
}
