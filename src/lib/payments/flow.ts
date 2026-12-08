import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { stkPush, stkQuery } from "./mpesa";
import { verifyCardPayment } from "./paystack";
import { markOrderPaid, markPaymentFailed } from "@/lib/orders";
import { mpesaConfigured, cardConfigured } from "./config";

type Order = typeof schema.orders.$inferSelect;

export async function startMpesaPayment(order: Order, phone: string) {
  try {
    const r = await stkPush({ phone, amount: order.total, reference: order.reference });
    const db = await getDb();
    await db.insert(schema.payments).values({
      orderId: order.id,
      provider: "mpesa",
      providerRef: r.checkoutRequestId,
      amount: order.total,
      message: `STK push sent to ${phone.slice(0, 6)}••••${phone.slice(-2)}`,
    });
    return { ok: true as const, message: "Check your phone and enter your M-Pesa PIN to complete payment." };
  } catch (e) {
    return { ok: false as const, message: (e as Error).message };
  }
}

/**
 * Backend verification of the latest payment attempt. Pending attempts are checked
 * directly with the provider, so a missed webhook never leaves an order stuck.
 */
export async function refreshPaymentStatus(order: Order) {
  if (order.paymentStatus === "paid") return;
  const db = await getDb();
  const latest = await db.query.payments.findFirst({
    where: and(eq(schema.payments.orderId, order.id), eq(schema.payments.status, "pending")),
    orderBy: [desc(schema.payments.createdAt)],
  });
  if (!latest?.providerRef) return;
  const ageMs = Date.now() - latest.createdAt.getTime();
  if (latest.provider === "mpesa" && mpesaConfigured() && ageMs > 15_000) {
    const r = await stkQuery(latest.providerRef);
    if (r.state === "paid") {
      await markOrderPaid(order.id, { provider: "mpesa", providerRef: latest.providerRef, amount: latest.amount, raw: r.raw });
    } else if (r.state === "failed") {
      await markPaymentFailed("mpesa", latest.providerRef, r.message ?? "Payment was not completed", r.raw);
    }
  }
  if (latest.provider === "card" && cardConfigured()) {
    const r = await verifyCardPayment(latest.providerRef);
    if (r.state === "paid") {
      await markOrderPaid(order.id, { provider: "card", providerRef: latest.providerRef, amount: r.amount, raw: r.raw });
    } else if (r.state === "failed" || (r.state === "pending" && ageMs > 30 * 60_000)) {
      await markPaymentFailed("card", latest.providerRef, r.state === "failed" ? r.message : "Payment not completed", r.raw);
    }
  }
}
