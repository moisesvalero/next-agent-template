import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";

export interface RecordAuditLogParams {
  userId?: string;
  action: string;
  entity: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

function serializeMetadata(
  metadata?: Record<string, unknown>,
): Prisma.InputJsonValue | undefined {
  if (!metadata) {
    return undefined;
  }

  try {
    return JSON.parse(JSON.stringify(metadata)) as Prisma.InputJsonValue;
  } catch {
    return { serializationError: true };
  }
}

export async function recordAuditLog({
  userId,
  action,
  entity,
  entityId,
  metadata,
  ipAddress,
  userAgent,
}: RecordAuditLogParams) {
  try {
    return await db.auditLog.create({
      data: {
        userId,
        action,
        entity,
        entityId,
        metadata: serializeMetadata(metadata),
        ipAddress,
        userAgent,
      },
    });
  } catch (error) {
    console.error("Failed to write to audit log:", error);
    return null;
  }
}
