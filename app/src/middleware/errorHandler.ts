import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

interface ErrorWithFields extends Error {
  fields?: Record<string, string>;
  errors?: Array<{ path: string; message: string }>;
  type?: string;
}

/**
 * Central error handler: the ONLY place that translates errors into HTTP
 * responses. Handlers just throw — including from async handlers, which
 * Express 5 forwards here automatically.
 */
export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  const error = err as ErrorWithFields;

  if (error?.name === 'SequelizeUniqueConstraintError') {
    res.status(409).json({
      error: {
        code: 'conflict',
        message: 'A record with the same unique value already exists',
        details: { fields: error.fields ?? {} },
      },
    });
    return;
  }

  if (error?.name === 'SequelizeValidationError') {
    res.status(400).json({
      error: {
        code: 'validation_error',
        message: 'Database validation failed',
        details: { issues: error.errors ?? [] },
      },
    });
    return;
  }

  if (error?.type === 'entity.parse.failed') {
    res.status(400).json({
      error: { code: 'bad_request', message: 'Request body is not valid JSON' },
    });
    return;
  }

  logger.error(
    { requestId: res.getHeader('X-Request-Id'), err: error },
    'unhandled error',
  );
  res.status(500).json({
    error: { code: 'internal_error', message: 'Internal server error' },
  });
}
