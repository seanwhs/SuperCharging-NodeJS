import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodTypeAny } from 'zod';
import { ApiError } from '../lib/errors.js';

export interface Schemas {
  params?: ZodTypeAny;
  query?: ZodTypeAny;
  body?: ZodTypeAny;
}

export interface FormattedIssue {
  path: string;
  message: string;
}

/**
 * Declarative request validation: attach Zod schemas, and invalid requests
 * never reach your handler. Validated values are stored on
 * req.validated — Express 5 exposes req.query as a read-only getter, so
 * mutating req.query (the Express 4 trick) no longer works.
 */
export function validate(schemas: Schemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const validated: NonNullable<Request['validated']> = {};
      if (schemas.params) validated.params = schemas.params.parse(req.params);
      if (schemas.query) validated.query = schemas.query.parse(req.query);
      if (schemas.body) validated.body = schemas.body.parse(req.body);
      req.validated = validated;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        throw ApiError.validationError(formatZodIssues(err));
      }
      throw err;
    }
  };
}

export function getValidated<T>(req: Request, key: 'params' | 'query' | 'body'): T {
  return (req.validated?.[key] ?? {}) as T;
}

export function formatZodIssues(err: ZodError): FormattedIssue[] {
  return err.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}
