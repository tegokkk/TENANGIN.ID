import type { AccountStatus, RoleName } from '@prisma/client';

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: RoleName;
  status: AccountStatus;
  sessionId: string;
  csrfToken: string;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
      validatedQuery?: Record<string, unknown>;
    }
  }
}
