import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/errors.js';

const SESSION_RE = /^[A-Za-z0-9-]{8,64}$/;

declare module 'express-serve-static-core' {
  interface Request {
    sessionId: string;
  }
}

/** Anonymous client session (no auth in scope). Scopes listing + duplicate detection. */
export function requireSession(req: Request, _res: Response, next: NextFunction) {
  const sid = req.header('x-session-id');
  if (!sid || !SESSION_RE.test(sid)) {
    return next(new AppError(400, 'INVALID_SESSION', 'Missing or invalid X-Session-Id header'));
  }
  req.sessionId = sid;
  next();
}
