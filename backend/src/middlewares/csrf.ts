import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import {
  generateRandomToken,
  signCsrfToken,
  timingSafeEqualStr,
  verifySignedCsrfToken,
} from '../utils/crypto.js';
import { ForbiddenError } from '../utils/errors.js';

export const CSRF_COOKIE_NAME = 'mulai_csrf';

export function issueCsrfCookie(res: Response, existingSigned?: string): string {
  const token =
    existingSigned && verifySignedCsrfToken(existingSigned)
      ? existingSigned
      : signCsrfToken(generateRandomToken(24));

  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
    maxAge: env.SESSION_TTL_HOURS * 60 * 60 * 1000,
  });

  return token;
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function requireCsrf(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const headerToken = req.get('x-csrf-token');
  if (!headerToken) {
    throw new ForbiddenError('Token keamanan CSRF tidak ditemukan', 'CSRF_MISSING');
  }

  // Authenticated requests must match either the session's CSRF token or valid signed CSRF cookie
  if (req.authUser) {
    if (timingSafeEqualStr(headerToken, req.authUser.csrfToken)) {
      next();
      return;
    }
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  if (
    typeof cookieToken === 'string' &&
    verifySignedCsrfToken(cookieToken) &&
    timingSafeEqualStr(headerToken, cookieToken)
  ) {
    next();
    return;
  }

  throw new ForbiddenError('Token keamanan CSRF tidak valid atau kedaluwarsa', 'CSRF_INVALID');
}
