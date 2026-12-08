import { and, eq, isNull, lte, lt, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { releaseOrderStock } from "@/lib/orders";

type G = typeof globalThis & { __anneMaint?: number };
const g = globalThis as G;

/** Unpaid online orders are cancelled (and stock returned) after this many minutes. */
export const UNPAID_ORDER_TTL_MIN = 45;

/**
 * Applies scheduled price changes that are due and expires stale unpaid orders.
 * Throttled to once a minute per process; also callable from /api/cron.
 */
export async function runMaintenance(force = false) {
  const now = Date.now();
  if (!force && g.__anneMaint && now - g.__anneMaint < 60_000) return;
  g.__anneMaint = now;
  try {
    await applyDuePriceSchedules();
    await expireUnpaidOrders();
  } catch (e) {
    console.error("[maintenance]", e);
  }
}

export async function applyDuePriceSchedules() {
  const db = await getDb();
  const due = await db
    .select()
    .from(schema.priceSchedules)
    .where(
      and(
        lte(schema.priceSchedules.effectiveAt, new Date()),
        isNull(schema.priceSchedules.appliedAt),
        isNull(schema.priceSchedules.cancelledAt),
      ),
    )
    .orderBy(schema.priceSchedules.effectiveAt);
  for (const s of due) {
    await db.transaction(async (tx) => {
      const [v] = await tx.select().from(schema.productVariants).where(eq(schema.productVariants.id, s.variantId));
      if (v) {
        await tx
          .update(schema.productVariants)
          .set({ price: s.newPrice, compareAtPrice: s.newCompareAt })
          .where(eq(schema.productVariants.id, v.id));
        await tx.insert(schema.priceHistory).values({
          variantId: v.id,
          oldPrice: v.price,
          newPrice: s.newPrice,
          oldCompareAt: v.compareAtPrice,
          newCompareAt: s.newCompareAt,
          reason: "Scheduled price change",
          changedBy: s.createdBy ?? "scheduler",
        });
      }
      await tx
        .update(schema.priceSchedules)
        .set({ appliedAt: new Date() })
        .where(eq(schema.priceSchedules.id, s.id));
    });
  }
}

export async function expireUnpaidOrders() {
  const db = await getDb();
  const cutoff = new Date(Date.now() - UNPAID_ORDER_TTL_MIN * 60_000);
  const stale = await db
    .select({ id: schema.orders.id })
    .from(schema.orders)
    .where(
      and(
        eq(schema.orders.status, "pending"),
        eq(schema.orders.paymentStatus, "pending"),
        inArray(schema.orders.paymentMethod, ["mpesa", "card", "test"]),
        lt(schema.orders.createdAt, cutoff),
      ),
    );
  for (const o of stale) {
    await db.transaction(async (tx) => {
      const res = await tx
        .update(schema.orders)
        .set({ status: "cancelled", updatedAt: new Date() })
        .where(and(eq(schema.orders.id, o.id), eq(schema.orders.status, "pending"), eq(schema.orders.paymentStatus, "pending")))
        .returning({ id: schema.orders.id });
      if (!res.length) return;
      await tx.insert(schema.orderStatusHistory).values({
        orderId: o.id,
        fromStatus: "pending",
        toStatus: "cancelled",
        note: `Payment not received within ${UNPAID_ORDER_TTL_MIN} minutes`,
        by: "system",
      });
      await releaseOrderStock(tx, o.id);
    });
  }
}
