import { Router } from 'express';
import { env } from '../../config/env.js';
import { authenticate, clearSessionCookie, requireRole } from '../../middlewares/auth.js';
import { issueCsrfCookie, requireCsrf } from '../../middlewares/csrf.js';
import { authRateLimiter } from '../../middlewares/rateLimit.js';
import { validateBody } from '../../middlewares/validate.js';
import {
  changeEmailSchema,
  changePasswordSchema,
  emailLoginSchema,
  loginSchema,
  reapplySchema,
  registerSchema,
  statusCheckSchema,
  studentLoginSchema,
  updateProfileSchema,
} from './auth.schema.js';
import {
  changeAdminEmail,
  changeOwnPassword,
  checkRegistrationStatus,
  getCurrentUserProfile,
  loginUser,
  logoutUser,
  reapplyRegistration,
  registerUser,
  updateOwnProfile,
} from './auth.service.js';

export const authRouter = Router();

authRouter.get('/csrf', (req, res) => {
  const existing = req.cookies?.mulai_csrf;
  const csrfToken = issueCsrfCookie(res, typeof existing === 'string' ? existing : undefined);
  res.json({ success: true, data: { csrfToken } });
});

authRouter.post('/register', authRateLimiter, requireCsrf, validateBody(registerSchema), async (req, res) => {
  const result = await registerUser(req.body, req);
  res.status(201).json({ success: true, data: result });
});

authRouter.post('/status-check', authRateLimiter, requireCsrf, validateBody(statusCheckSchema), async (req, res) => {
  const result = await checkRegistrationStatus(req.body);
  res.json({ success: true, data: result });
});

authRouter.post('/reapply', authRateLimiter, requireCsrf, validateBody(reapplySchema), async (req, res) => {
  const result = await reapplyRegistration(req.body, req);
  res.json({ success: true, data: result });
});

function setSessionResponse(
  res: import('express').Response,
  result: Awaited<ReturnType<typeof loginUser>>
) {
  res.cookie(env.SESSION_COOKIE_NAME, result.rawSessionToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
    expires: result.expiresAt,
  });

  res.json({
    success: true,
    data: {
      user: result.user,
      csrfToken: result.csrfToken,
    },
  });
}

authRouter.post('/login', authRateLimiter, requireCsrf, validateBody(loginSchema), async (req, res) => {
  const result = await loginUser(req.body, req);
  setSessionResponse(res, result);
});

authRouter.post('/login/siswa', authRateLimiter, requireCsrf, validateBody(studentLoginSchema), async (req, res) => {
  const result = await loginUser({ nisn: req.body.nisn, password: req.body.password, expectedRole: 'student' }, req);
  setSessionResponse(res, result);
});

authRouter.post('/login/bk', authRateLimiter, requireCsrf, validateBody(emailLoginSchema), async (req, res) => {
  const result = await loginUser({ email: req.body.email, password: req.body.password, expectedRole: 'counselor' }, req);
  setSessionResponse(res, result);
});

authRouter.post('/login/superadmin', authRateLimiter, requireCsrf, validateBody(emailLoginSchema), async (req, res) => {
  const result = await loginUser({ email: req.body.email, password: req.body.password, expectedRole: 'admin' }, req);
  setSessionResponse(res, result);
});

authRouter.post('/logout', authenticate, requireCsrf, async (req, res) => {
  await logoutUser(req.authUser!.sessionId, req.authUser!.id, req);
  clearSessionCookie(res);
  res.json({ success: true, data: { message: 'Berhasil keluar dari sesi.' } });
});

authRouter.get('/me', authenticate, async (req, res) => {
  const profile = await getCurrentUserProfile(req.authUser!.id);
  res.json({
    success: true,
    data: {
      ...profile,
      csrfToken: req.authUser!.csrfToken,
    },
  });
});

authRouter.patch('/profile', authenticate, requireCsrf, validateBody(updateProfileSchema), async (req, res) => {
  const updated = await updateOwnProfile(req.authUser!.id, req.authUser!.role, req.body, req);
  res.json({ success: true, data: updated });
});

authRouter.patch('/password', authenticate, requireCsrf, validateBody(changePasswordSchema), async (req, res) => {
  await changeOwnPassword(req.authUser!.id, req.authUser!.sessionId, req.body, req);
  res.json({ success: true, data: { message: 'Kata sandi berhasil diperbarui.' } });
});

authRouter.patch(
  '/email',
  authenticate,
  requireRole('admin'),
  requireCsrf,
  validateBody(changeEmailSchema),
  async (req, res) => {
    const updated = await changeAdminEmail(req.authUser!.id, req.authUser!.sessionId, req.body, req);
    res.json({ success: true, data: updated });
  }
);
