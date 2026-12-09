"use server";
import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { assertAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { transitionOrder } from "@/lib/admin-orders";
import type { ActionState } from "@/components/admin/forms";

export async function updateOrderStatusAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("orders");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = Number(fd.get("id"));
  const to = String(fd.get("to"));
  const note = String(fd.get("note") ?? "").trim().slice(0, 500);
  const db = await getDb();
  const order = await db.query.orders.findFirst({ where: eq(schema.orders.id, id) });
  if (!order) return { error: "Order not found." };
  if (to === "cancelled" && note.length < 3) return { error: "Give a reason for cancelling (it is kept in the order timeline)." };

  try {
    await transitionOrder(db, order, to, note, user.email);
  } catch (e) {
    return { error: (e as Error).message };
  }
  await audit(user, "order_status", "order", id, { from: order.status, to, note });
  revalidatePath("/admin/orders", "layout");
  return { ok: `Order marked ${to}.${to === "cancelled" ? " Stock has been returned to inventory." : ""}`, at: Date.now() };
}

export async function markCodPaidAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("orders");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = Number(fd.get("id"));
  const db = await getDb();
  const res = await db
    .update(schema.orders)
    .set({ paymentStatus: "paid", paidAt: new Date(), updatedAt: new Date() })
    .where(and(eq(schema.orders.id, id), eq(schema.orders.paymentMethod, "cod"), eq(schema.orders.paymentStatus, "pending")))
    .returning();
  if (!res.length) return { error: "Only unpaid cash-on-delivery orders can be marked paid here." };
  await db.insert(schema.orderStatusHistory).values({ orderId: id, fromStatus: res[0].status, toStatus: res[0].status, note: "Cash on delivery payment received", by: user.email });
  await audit(user, "order_cod_paid", "order", id);
  revalidatePath("/admin/orders", "layout");
  return { ok: "Payment recorded.", at: Date.now() };
}

export async function addOrderNoteAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("orders");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = Number(fd.get("id"));
  const note = String(fd.get("note") ?? "").trim().slice(0, 500);
  if (!note) return { error: "Write a note first." };
  const db = await getDb();
  const order = await db.query.orders.findFirst({ where: eq(schema.orders.id, id) });
  if (!order) return { error: "Order not found." };
  await db.insert(schema.orderStatusHistory).values({ orderId: id, fromStatus: order.status, toStatus: order.status, note, by: user.email });
  revalidatePath("/admin/orders", "layout");
  return { ok: "Note added.", at: Date.now() };
}

/** Moves several orders to the same next status. Orders that can't make that move are skipped and listed. */
export async function bulkOrderStatusAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("orders");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const to = String(fd.get("to") ?? "");
  if (!["processing", "dispatched", "delivered"].includes(to)) return { error: "Choose what to mark the selected orders as." };
  const ids = [...new Set(fd.getAll("ids").map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 200);
  if (!ids.length) return { error: "Tick at least one order." };
  const db = await getDb();
  const orders = await db.select().from(schema.orders).where(inArray(schema.orders.id, ids));
  let done = 0;
  const skipped: string[] = [];
  for (const o of orders) {
    try {
      await transitionOrder(db, o, to, "Bulk update", user.email);
      done++;
    } catch {
      skipped.push(o.reference);
    }
  }
  await audit(user, "order_status_bulk", "order", ids.join(","), { to, done, skipped });
  revalidatePath("/admin/orders", "layout");
  if (!done) return { error: `None of the selected orders can be marked ${to} (${skipped.join(", ")}). Check their status and payment.` };
  return {
    ok: `${done} order${done === 1 ? "" : "s"} marked ${to}.${skipped.length ? ` Skipped ${skipped.length} that can't be marked ${to} yet: ${skipped.join(", ")}.` : ""}`,
    at: Date.now(),
  };
}

/** Records that a cancelled, paid order has been refunded to the customer. */
export async function recordRefundAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("orders");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = Number(fd.get("id"));
  const ref = String(fd.get("refundRef") ?? "").trim().slice(0, 60);
  const note = String(fd.get("note") ?? "").trim().slice(0, 300);
  if (ref.length < 4) return { error: "Enter the refund reference (e.g. the M-Pesa transaction code)." };
  const db = await getDb();
  const res = await db
    .update(schema.orders)
    .set({ paymentStatus: "refunded", updatedAt: new Date() })
    .where(and(eq(schema.orders.id, id), eq(schema.orders.status, "cancelled"), eq(schema.orders.paymentStatus, "paid")))
    .returning();
  if (!res.length) return { error: "Only cancelled orders that were paid can be marked refunded." };
  await db.insert(schema.orderStatusHistory).values({
    orderId: id,
    fromStatus: "cancelled",
    toStatus: "cancelled",
    note: `Refunded KES ${res[0].total.toLocaleString("en-KE")} · ref ${ref}${note ? ` — ${note}` : ""}`,
    by: user.email,
  });
  await audit(user, "order_refunded", "order", id, { ref });
  revalidatePath("/admin/orders", "layout");
  return { ok: "Refund recorded.", at: Date.now() };
}
