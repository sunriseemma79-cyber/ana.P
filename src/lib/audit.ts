import "server-only";
import { getDb, schema } from "@/db";
import type { AdminUser } from "@/lib/auth";
import { clientIp } from "@/lib/request";

export async function audit(
  user: AdminUser | null,
  action: string,
  entity: string,
  entityId?: string | number | null,
  details?: Record<string, unknown>,
) {
  try {
    const db = await getDb();
    await db.insert(schema.auditLogs).values({
      adminId: user?.id ?? null,
      adminEmail: user?.email ?? null,
      action,
      entity,
      entityId: entityId != null ? String(entityId) : null,
      details: details ?? null,
      ip: await clientIp().catch(() => null),
    });
  } catch (e) {
    console.error("[audit] failed", e);
  }
}
