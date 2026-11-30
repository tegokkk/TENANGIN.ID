import crypto from 'node:crypto';
import argon2 from 'argon2';
import { env } from '../config/env.js';

export async function hashPassword(plainPassword: string): Promise<string> {
  return argon2.hash(plainPassword, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });
}

export async function verifyPassword(hash: string, plainPassword: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plainPassword);
  } catch {
    return false;
  }
}

export function generateRandomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function hashToken(rawToken: string): string {
  return crypto.createHmac('sha256', env.SESSION_SECRET).update(rawToken).digest('hex');
}

export function generateTrackingCode(): string {
  const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `MULAI-${randomPart}`;
}

export function signCsrfToken(nonce: string): string {
  const sig = crypto.createHmac('sha256', env.CSRF_SECRET).update(nonce).digest('hex');
  return `${nonce}.${sig}`;
}

export function verifySignedCsrfToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [nonce, sig] = parts;
  if (!nonce || !sig) return false;
  const expected = crypto.createHmac('sha256', env.CSRF_SECRET).update(nonce).digest('hex');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
