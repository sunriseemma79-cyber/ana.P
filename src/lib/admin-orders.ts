import "server-only";
import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql, type SQL } from "drizzle-orm";
import { getDb, schema, type DB } from "@/db";
import { ORDER_FLOW, releaseOrderStock } from "./orders";

type Order = typeof schema.orders.$inferSelect;
type Status = Order["status"];
export type OrderSearch = Record<string, string | undefined>;

export const STATUS_LABEL: Record<Status, string> = {
  pending: "Pending",
  processing: "Processing",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
export const METHOD_LABEL = { mpesa: "M-Pesa", card: "Card", cod: "Cash on delivery", test: "Test" } as const;

/** Orders the shop has to do something with: confirmed (paid, or cash on delivery) but not yet dispatched. */
export const needsAction = () =>
  and(
    inArray(schema.orders.status, ["pending", "processing"]),
    or(eq(schema.orders.paymentStatus, "paid"), eq(schema.orders.paymentMethod, "cod")),
  )!;

/** Start of today in Nairobi time (UTC+3, no daylight saving). */
export function startOfTodayEAT() {
  const now = new Date(Date.now() + 3 * 3600_000);
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - 3 * 3600_000);
}

export function orderFilter(sp: OrderSearch) {
  const where: SQL[] = [];
  if (sp.q?.trim()) {
    const q = `%${sp.q.trim().replace(/[%_\\]/g, "")}%`;
    where.push(or(ilike(schema.orders.reference, q), ilike(schema.orders.customerName, q), ilike(schema.orders.email, q), ilike(schema.orders.phone, q), ilike(schema.orders.city, q))!);
  }
  if (sp.view === "action") where.push(needsAction());
  else if (sp.status && sp.status in STATUS_LABEL) where.push(eq(schema.orders.status, sp.status as Status));
  if (sp.payment && ["pending", "paid", "failed", "refunded"].includes(sp.payment)) where.push(eq(schema.orders.paymentStatus, sp.payment as Order["paymentStatus"]));
  if (sp.method && sp.method in METHOD_LABEL) where.push(eq(schema.orders.paymentMethod, sp.method as Order["paymentMethod"]));
  if (sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from)) where.push(gte(schema.orders.createdAt, new Date(`${sp.from}T00:00:00+03:00`)));
  if (sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to)) where.push(lte(schema.orders.createdAt, new Date(`${sp.to}T23:59:59.999+03:00`)));
  return where.length ? and(...where) : undefined;
}

export function orderSort(sort?: string) {
  switch (sort) {
    case "oldest":
      return [asc(schema.orders.createdAt)];
    case "total-desc":
      return [desc(schema.orders.total), desc(schema.orders.createdAt)];
    case "total-asc":
      return [asc(schema.orders.total), desc(schema.orders.createdAt)];
    default:
      return [desc(schema.orders.createdAt)];
  }
}

export async function orderStats() {
  const db = await getDb();
  const today = startOfTodayEAT();
  const [row] = await db
    .select({
      action: sql<number>`count(*) filter (where ${needsAction()})::int`,
      dispatched: sql<number>`count(*) filter (where ${schema.orders.status} = 'dispatched')::int`,
      awaitingPayment: sql<number>`count(*) filter (where ${schema.orders.status} = 'pending' and ${schema.orders.paymentMethod} <> 'cod' and ${schema.orders.paymentStatus} = 'pending')::int`,
      codCount: sql<number>`count(*) filter (where ${schema.orders.paymentMethod} = 'cod' and ${schema.orders.paymentStatus} = 'pending' and ${schema.orders.status} <> 'cancelled')::int`,
      codTotal: sql<number>`coalesce(sum(${schema.orders.total}) filter (where ${schema.orders.paymentMethod} = 'cod' and ${schema.orders.paymentStatus} = 'pending' and ${schema.orders.status} <> 'cancelled'), 0)::int`,
      todayCount: sql<number>`count(*) filter (where ${schema.orders.createdAt} >= ${today} and ${schema.orders.status} <> 'cancelled')::int`,
      todayTotal: sql<number>`coalesce(sum(${schema.orders.total}) filter (where ${schema.orders.createdAt} >= ${today} and ${schema.orders.status} <> 'cancelled'), 0)::int`,
      refundsDue: sql<number>`count(*) filter (where ${schema.orders.status} = 'cancelled' and ${schema.orders.paymentStatus} = 'paid')::int`,
    })
    .from(schema.orders);
  return row;
}

/** Applies one status change with the same rules everywhere (single order and bulk). */
export async function transitionOrder(db: DB, order: Order, to: string, note: string, by: string) {
  if (!ORDER_FLOW[order.status]?.includes(to)) throw new Error(`${order.reference}: an order that is ${order.status} cannot be marked ${to}.`);
  if (to !== "cancelled" && order.paymentMethod !== "cod" && order.paymentStatus !== "paid")
    throw new Error(`${order.reference} has not been paid yet. Wait for payment confirmation or cancel it.`);
  await db.transaction(async (tx) => {
    const res = await tx
      .update(schema.orders)
      .set({ status: to as Status, updatedAt: new Date() })
      .where(and(eq(schema.orders.id, order.id), eq(schema.orders.status, order.status)))
      .returning({ id: schema.orders.id });
    if (!res.length) throw new Error(`${order.reference} changed while you were editing. Reload and try again.`);
    if (to === "cancelled") await releaseOrderStock(tx, order.id);
    await tx.insert(schema.orderStatusHistory).values({
      orderId: order.id,
      fromStatus: order.status,
      toStatus: to,
      note: note || (to === "cancelled" && order.paymentStatus === "paid" ? "Cancelled — refund required" : null),
      by,
    });
  });
}

/** Previous (older) and next (newer) order ids, for navigating between orders. */
export async function neighbours(id: number) {
  const db = await getDb();
  const [older] = await db.select({ id: schema.orders.id, reference: schema.orders.reference }).from(schema.orders).where(sql`${schema.orders.id} < ${id}`).orderBy(desc(schema.orders.id)).limit(1);
  const [newer] = await db.select({ id: schema.orders.id, reference: schema.orders.reference }).from(schema.orders).where(sql`${schema.orders.id} > ${id}`).orderBy(asc(schema.orders.id)).limit(1);
  return { older, newer };
}

/** Short "Sauvage 100ml ×2, +1 more" style summary of each order's items. */
export async function itemSummaries(orderIds: number[]) {
  if (!orderIds.length) return new Map<number, { text: string; count: number }>();
  const db = await getDb();
  const items = await db
    .select({ orderId: schema.orderItems.orderId, name: schema.orderItems.productName, size: schema.orderItems.sizeMl, qty: schema.orderItems.quantity })
    .from(schema.orderItems)
    .where(inArray(schema.orderItems.orderId, orderIds))
    .orderBy(asc(schema.orderItems.id));
  const map = new Map<number, { text: string; count: number }>();
  for (const id of orderIds) {
    const mine = items.filter((i) => i.orderId === id);
    const count = mine.reduce((s, i) => s + i.qty, 0);
    const first = mine[0];
    const text = first ? `${first.name} ${first.size}ml${first.qty > 1 ? ` ×${first.qty}` : ""}${mine.length > 1 ? `, +${mine.length - 1} more` : ""}` : "—";
    map.set(id, { text, count });
  }
  return map;
}

/** Ready-made WhatsApp message for the order's current stage. */
export function customerMessage(o: Order, shopName = "Anné") {
  const first = o.customerName.split(/\s+/)[0] || o.customerName;
  const amount = `KES ${o.total.toLocaleString("en-KE")}`;
  const cash = o.paymentMethod === "cod" && o.paymentStatus !== "paid" ? ` Please have ${amount} ready (cash or M-Pesa) when the rider arrives.` : "";
  switch (o.status) {
    case "dispatched":
      return `Hi ${first}, great news — your ${shopName} order ${o.reference} is on its way! Our rider will call you before delivery.${cash}`;
    case "delivered":
      return `Hi ${first}, your ${shopName} order ${o.reference} has been delivered. We hope you love your fragrance! If anything isn't right, just reply to this message.`;
    case "cancelled":
      return `Hi ${first}, this is ${shopName} about your order ${o.reference}. `;
    default:
      return `Hi ${first}, thank you for your ${shopName} order ${o.reference} (${amount}). We're preparing it now and will let you know as soon as it's on its way.${cash}`;
  }
}

/** 254701999888 → "0701 999 888": keeps the leading 0 in Excel and reads naturally in Kenya. */
const localPhone = (p: string) => {
  const d = p.replace(/\D/g, "");
  const local = d.startsWith("254") ? `0${d.slice(3)}` : d;
  return local.length === 10 ? `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}` : local;
};

const csvCell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  // Stop spreadsheet apps treating customer-typed text as a formula.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function ordersCsv(sp: OrderSearch) {
  const db = await getDb();
  const rows = await db.select().from(schema.orders).where(orderFilter(sp)).orderBy(...orderSort(sp.sort)).limit(10_000);
  const items = await itemSummaries(rows.map((r) => r.id));
  const header = ["Reference", "Date (EAT)", "Status", "Payment status", "Payment method", "Customer", "Phone", "Email", "Address", "City", "County", "Items", "Item count", "Subtotal", "Code", "Code discount", "Delivery fee", "Total", "Paid at"];
  const fmt = (d: Date | null) => (d ? new Date(d.getTime() + 3 * 3600_000).toISOString().replace("T", " ").slice(0, 16) : "");
  const lines = [header.join(",")];
  for (const o of rows) {
    lines.push(
      [o.reference, fmt(o.createdAt), o.status, o.paymentStatus, METHOD_LABEL[o.paymentMethod], o.customerName, localPhone(o.phone), o.email, o.addressLine, o.city, o.county, items.get(o.id)?.text, items.get(o.id)?.count, o.subtotal, o.discountCode, o.codeDiscount, o.shippingFee, o.total, fmt(o.paidAt)]
        .map(csvCell)
        .join(","),
    );
  }
  // BOM so Excel reads "Anné" and other accented names correctly.
  return "﻿" + lines.join("\r\n");
}

