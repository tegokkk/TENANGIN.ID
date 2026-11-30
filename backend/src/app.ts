import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { apiRateLimiter } from './middlewares/rateLimit.js';
import { errorHandler } from './utils/errors.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { notificationsRouter } from './modules/notifications/notifications.routes.js';
import { materialsRouter } from './modules/materials/materials.routes.js';
import { selfCheckRouter } from './modules/self-check/selfCheck.routes.js';
import { studentRouter } from './modules/student-tools/student.routes.js';
import { counselorRouter } from './modules/counselor/counselor.routes.js';
import { adminRouter } from './modules/admin/admin.routes.js';

export function createApp() {
  const app = express();

  if (env.TRUST_PROXY) {
    app.set('trust proxy', 1);
  }

  app.use(
    helmet({
      contentSecurityPolicy: env.NODE_ENV === 'production' ? undefined : false,
    })
  );

  const allowedOrigins = new Set(
    env.APP_ORIGIN.split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
  if (process.env.VERCEL_URL) {
    allowedOrigins.add(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    allowedOrigins.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin) || origin.endsWith('.vercel.app')) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', apiRateLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      data: {
        service: 'tenangin-api',
        status: 'ok',
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/notifications', notificationsRouter);
  app.use('/api/materials', materialsRouter);
  app.use('/api/self-check', selfCheckRouter);
  app.use('/api/student', studentRouter);
  app.use('/api/counselor', counselorRouter);
  app.use('/api/admin', adminRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'ENDPOINT_NOT_FOUND',
        message: 'Endpoint API tidak ditemukan',
      },
    });
  });

  app.use(errorHandler);
  return app;
}
