import type { NextFunction, Request, Response } from 'express';
import type { RoleName } from '@prisma/client';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { hashToken } from '../utils/crypto.js';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';

export function clearSessionCookie(res: Response): void {
  res.clearCookie(env.SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  });
}

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const rawToken = req.cookies?.[env.SESSION_COOKIE_NAME];
  if (!rawToken || typeof rawToken !== 'string') {
    throw new UnauthorizedError('Silakan login terlebih dahulu');
  }

  const tokenHash = hashToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: { role: true },
      },
    },
  });

  if (!session) {
    clearSessionCookie(res);
    throw new UnauthorizedError('Sesi login tidak ditemukan atau telah berakhir');
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    clearSessionCookie(res);
    throw new UnauthorizedError('Sesi Anda telah kedaluwarsa. Silakan login kembali', 'SESSION_EXPIRED');
  }

  if (session.user.status !== 'approved') {
    await prisma.session.deleteMany({ where: { userId: session.user.id } }).catch(() => {});
    clearSessionCookie(res);
    const statusMap: Record<string, string> = {
      pending: 'Akun Anda masih menunggu persetujuan administrator.',
      rejected: 'Pendaftaran akun Anda ditolak oleh administrator.',
      suspended: 'Akun Anda sedang dinonaktifkan sementara oleh administrator.',
    };
    throw new ForbiddenError(
      statusMap[session.user.status] ?? 'Akses akun tidak aktif',
      `ACCOUNT_${session.user.status.toUpperCase()}`
    );
  }

  req.authUser = {
    id: session.user.id,
    email: session.user.email,
    fullName: session.user.fullName,
    role: session.user.role.name,
    status: session.user.status,
    sessionId: session.id,
    csrfToken: session.csrfToken,
  };

  next();
}

export function requireRole(...allowedRoles: RoleName[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      throw new UnauthorizedError('Silakan login terlebih dahulu');
    }
    if (!allowedRoles.includes(req.authUser.role)) {
      throw new ForbiddenError('Peran Anda tidak berwenang mengakses halaman atau fitur ini');
    }
    next();
  };
}
