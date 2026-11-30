import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root .env first, then backend/.env if present
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL wajib dikonfigurasi pada environment variable'),
  APP_ORIGIN: z.string().default('http://localhost:5173,https://tenanginid-xi.vercel.app'),
  SESSION_COOKIE_NAME: z.string().min(1).default('tenangin_sid'),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(168).default(24),
  SESSION_SECRET: z
    .string()
    .min(16, 'SESSION_SECRET minimal 16 karakter')
    .default('tenangin_default_session_secret_9f8a7b6c5d4e3f2a'),
  CSRF_SECRET: z
    .string()
    .min(16, 'CSRF_SECRET minimal 16 karakter')
    .default('tenangin_default_csrf_secret_1a2b3c4d5e6f7a8b'),
  TRUST_PROXY: z
    .string()
    .optional()
    .transform((v) => v === 'true' || process.env.VERCEL === '1'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Konfigurasi environment tidak valid:', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment configuration');
}

export const env = parsed.data;
