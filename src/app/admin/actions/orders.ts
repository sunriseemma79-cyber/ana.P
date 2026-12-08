"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { assertAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { ORDER_FLOW, releaseOrderStock } from "@/lib/orders";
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
  if (!ORDER_FLOW[order.status]?.includes(to)) return { error: `An order that is ${order.status} cannot be marked ${to}.` };
  if (to !== "cancelled" && order.paymentMethod !== "cod" && order.paymentStatus !== "paid")
    return { error: "This order has not been paid yet. Wait for payment confirmation or cancel it." };

  await db.transaction(async (tx) => {
    const res = await tx
      .update(schema.orders)
      .set({ status: to as typeof order.status, updatedAt: new Date() })
      .where(and(eq(schema.orders.id, id), eq(schema.orders.status, order.status)))
      .returning({ id: schema.orders.id });
    if (!res.length) throw new Error("The order changed while you were editing. Reload and try again.");
    if (to === "cancelled") await releaseOrderStock(tx, id);
    await tx.insert(schema.orderStatusHistory).values({
      orderId: id,
      fromStatus: order.status,
      toStatus: to,
      note: note || (to === "cancelled" && order.paymentStatus === "paid" ? "Cancelled — refund required" : null),
      by: user.email,
    });
  });
  await audit(user, "order_status", "order", id, { from: order.status, to, note });
  revalidatePath(`/admin/orders/${id}`);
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
  revalidatePath(`/admin/orders/${id}`);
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
  revalidatePath(`/admin/orders/${id}`);
  return { ok: "Note added.", at: Date.now() };
}
