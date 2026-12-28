import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../lib/errors.js';
import { verifyToken, type UserRole } from '../lib/tokens.js';

/**
 * Express 5 note: throwing inside middleware (sync or async) is caught by
 * the router and forwarded to the error-handling middleware — no more
 * try/catch or async-wrapper ceremony for every handler, which Express 4
 * required.
 */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw ApiError.unauthorized();
  }
  req.user = verifyToken(header.slice(7).trim());
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw ApiError.unauthorized();
    }
    if (!roles.includes(req.user.role)) {
      throw ApiError.forbidden(`This action requires one of the roles: ${roles.join(', ')}`);
    }
    next();
  };
}
