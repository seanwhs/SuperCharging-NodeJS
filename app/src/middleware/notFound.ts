import type { Request, Response } from 'express';

/** Final middleware: anything that reached here matched no route. */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: {
      code: 'not_found',
      message: `No route matches ${req.method} ${req.originalUrl}`,
    },
  });
}
