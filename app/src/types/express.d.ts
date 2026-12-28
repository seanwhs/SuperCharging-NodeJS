/**
 * Type augmentation so middleware and handlers can read the authenticated
 * user and the Zod-validated request data off the Express Request object
 * in a fully typed way.
 */
declare module 'express-serve-static-core' {
  interface Request {
    user?: {
      id: string;
      role: 'customer' | 'admin';
      email: string;
    };
    validated?: {
      params?: unknown;
      query?: unknown;
      body?: unknown;
    };
  }
}

export {};
