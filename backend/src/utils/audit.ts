import type { Prisma, PrismaClient } from '@prisma/client';
import type { Request } from 'express';

type DbClient = PrismaClient | Prisma.TransactionClient;

export interface AuditInput {
  actorId?: number | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  req?: Request;
  metadata?: Prisma.InputJsonValue;
}

export async function recordAuditLog(db: DbClient, input: AuditInput): Promise<void> {
  await db.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId !== undefined && input.entityId !== null ? String(input.entityId) : null,
      ipAddress: input.req?.ip ?? null,
      userAgent: input.req?.get('user-agent')?.slice(0, 250) ?? null,
      metadata: input.metadata,
    },
  });
}
