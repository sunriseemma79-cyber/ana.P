import { and, eq, ne, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { getDb, schema, type DB } from "@/db";
import type { CartQuote } from "@/lib/cart";

type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];

export class CheckoutError extends Error {}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newOrderReference() {
  const b = randomBytes(7);
  let s = "";
  for (const x of b) s += ALPHABET[x % ALPHABET.length];
  return "ANN-" + s;
}

export type CheckoutCustomer = {
  name: string;
  email: string;
  phone: string;
  addressLine: string;
  city: string;
  county: string;
  deliveryInstructions: string;
};

/** Creates the order, reserving stock atomically. Prices come from the server-side quote. */
export async function createOrder(
  customer: CheckoutCustomer,
  quote: CartQuote & { codeId: number | null },
  method: "mpesa" | "card" | "cod" | "test",
) {
  if (!quote.lines.length) throw new CheckoutError("Your bag is empty.");
  if (quote.hasIssues) throw new CheckoutError("Some items in your bag are no longer available in that quantity.");
  if (quote.code && !quote.code.valid) throw new CheckoutError(quote.code.message);
  const db = await getDb();
  return db.transaction(async (tx) => {
    for (const l of quote.lines) {
      const res = await tx
        .update(schema.productVariants)
        .set({ stock: sql`${schema.productVariants.stock} - ${l.quantity}` })
        .where(and(eq(schema.productVariants.id, l.variantId), sql`${schema.productVariants.stock} >= ${l.quantity}`))
        .returning({ id: schema.productVariants.id });
      if (!res.length) throw new CheckoutError(`${l.brand} ${l.name} (${l.sizeMl}ml) just sold out. Please review your bag.`);
    }
    if (quote.codeId) {
      const used = await tx
        .update(schema.discountCodes)
        .set({ usedCount: sql`${schema.discountCodes.usedCount} + 1` })
        .where(
          and(
            eq(schema.discountCodes.id, quote.codeId),
            sql`(${schema.discountCodes.maxUses} is null or ${schema.discountCodes.usedCount} < ${schema.discountCodes.maxUses})`,
          ),
        )
        .returning({ id: schema.discountCodes.id });
      if (!used.length) throw new CheckoutError("This discount code has reached its usage limit.");
    }
    const email = customer.email.toLowerCase();
    const [cust] = await tx
      .insert(schema.customers)
      .values({ name: customer.name, email, phone: customer.phone })
      .onConflictDoUpdate({ target: schema.customers.email, set: { name: customer.name, phone: customer.phone } })
      .returning();
    const reference = newOrderReference();
    const accessToken = randomBytes(24).toString("base64url");
    const [order] = await tx
      .insert(schema.orders)
      .values({
        reference,
        accessToken,
        customerId: cust.id,
        customerName: customer.name,
        email,
        phone: customer.phone,
        addressLine: customer.addressLine,
        city: customer.city,
        county: customer.county,
        deliveryInstructions: customer.deliveryInstructions,
        subtotal: quote.subtotal,
        savings: quote.savings,
        codeDiscount: quote.code?.valid ? quote.code.discount : 0,
        discountCode: quote.code?.valid ? quote.code.code : null,
        shippingFee: quote.shipping,
        total: quote.total,
        paymentMethod: method,
        status: method === "cod" ? "processing" : "pending",
      })
      .returning();
    await tx.insert(schema.orderItems).values(
      quote.lines.map((l) => ({
        orderId: order.id,
        productId: l.productId,
        variantId: l.variantId,
        productName: l.name,
        brandName: l.brand,
        sizeMl: l.sizeMl,
        imageUrl: l.image,
        unitPrice: l.unitPrice,
        originalUnitPrice: l.originalUnitPrice,
        quantity: l.quantity,
        lineTotal: l.lineTotal,
      })),
    );
    await tx.insert(schema.orderStatusHistory).values({
      orderId: order.id,
      toStatus: order.status,
      note: method === "cod" ? "Order placed — cash on delivery" : "Order placed — awaiting payment",
      by: "customer",
    });
    if (method === "cod") await bumpSales(tx, order.id);
    return order;
  });
}

async function bumpSales(tx: Tx, orderId: number) {
  const items = await tx.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, orderId));
  for (const i of items) {
    if (!i.productId) continue;
    await tx
      .update(schema.products)
      .set({ salesCount: sql`${schema.products.salesCount} + ${i.quantity}` })
      .where(eq(schema.products.id, i.productId));
  }
}

/** Returns reserved stock to inventory exactly once. */
export async function releaseOrderStock(tx: Tx, orderId: number) {
  const res = await tx
    .update(schema.orders)
    .set({ stockReleased: true })
    .where(and(eq(schema.orders.id, orderId), eq(schema.orders.stockReleased, false)))
    .returning({ id: schema.orders.id });
  if (!res.length) return;
  const items = await tx.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, orderId));
  for (const i of items) {
    if (!i.variantId) continue;
    await tx
      .update(schema.productVariants)
      .set({ stock: sql`${schema.productVariants.stock} + ${i.quantity}` })
      .where(eq(schema.productVariants.id, i.variantId));
  }
}

/**
 * Marks an order paid after the backend has verified the payment with the provider.
 * Idempotent: repeated webhooks are ignored. If the order had already been cancelled
 * (e.g. payment arrived late), stock is re-reserved when available, else it is flagged.
 */
export async function markOrderPaid(
  orderId: number,
  payment: { provider: "mpesa" | "card" | "test"; providerRef: string; amount: number; receipt?: string | null; raw?: unknown },
) {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(schema.orders).where(eq(schema.orders.id, orderId));
    if (!order) throw new Error("Order not found");
    if (payment.amount < order.total) {
      await tx
        .update(schema.payments)
        .set({ status: "failed", message: `Amount mismatch: received ${payment.amount}, expected ${order.total}`, raw: payment.raw ?? null, updatedAt: new Date() })
        .where(and(eq(schema.payments.provider, payment.provider), eq(schema.payments.providerRef, payment.providerRef)));
      return { ok: false as const, reason: "amount_mismatch" };
    }
    await tx
      .update(schema.payments)
      .set({ status: "paid", receipt: payment.receipt ?? null, raw: payment.raw ?? null, message: "Verified", updatedAt: new Date() })
      .where(and(eq(schema.payments.provider, payment.provider), eq(schema.payments.providerRef, payment.providerRef)));
    if (order.paymentStatus === "paid") return { ok: true as const, already: true };
    let note = `Payment verified (${payment.provider}${payment.receipt ? ` · ${payment.receipt}` : ""})`;
    let status = order.status === "pending" ? "processing" : order.status;
    if (order.status === "cancelled" && order.stockReleased) {
      // Late payment for an expired order — try to reserve stock again.
      const items = await tx.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, order.id));
      let ok = true;
      for (const i of items) {
        if (!i.variantId) continue;
        const r = await tx
          .update(schema.productVariants)
          .set({ stock: sql`${schema.productVariants.stock} - ${i.quantity}` })
          .where(and(eq(schema.productVariants.id, i.variantId), sql`${schema.productVariants.stock} >= ${i.quantity}`))
          .returning({ id: schema.productVariants.id });
        if (!r.length) ok = false;
      }
      status = "processing";
      note += ok ? " — late payment, order reinstated" : " — late payment, some items need restocking (review order)";
      await tx.update(schema.orders).set({ stockReleased: false }).where(eq(schema.orders.id, order.id));
    }
    await tx
      .update(schema.orders)
      .set({ paymentStatus: "paid", paidAt: new Date(), status: status as typeof order.status, updatedAt: new Date() })
      .where(eq(schema.orders.id, order.id));
    await tx.insert(schema.orderStatusHistory).values({
      orderId: order.id,
      fromStatus: order.status,
      toStatus: status,
      note,
      by: "payment-gateway",
    });
    await bumpSales(tx, order.id);
    return { ok: true as const, already: false };
  });
}

export async function markPaymentFailed(provider: "mpesa" | "card", providerRef: string, message: string, raw?: unknown) {
  const db = await getDb();
  await db
    .update(schema.payments)
    .set({ status: "failed", message, raw: raw ?? null, updatedAt: new Date() })
    .where(and(eq(schema.payments.provider, provider), eq(schema.payments.providerRef, providerRef), ne(schema.payments.status, "paid")));
}

export const ORDER_FLOW: Record<string, string[]> = {
  pending: ["processing", "cancelled"],
  processing: ["dispatched", "cancelled"],
  dispatched: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

export async function getOrderForCustomer(reference: string, token: string) {
  const db = await getDb();
  const order = await db.query.orders.findFirst({
    where: eq(schema.orders.reference, reference),
    with: { items: true, payments: true },
  });
  if (!order) return null;
  // constant-time-ish comparison of the access token
  const a = Buffer.from(order.accessToken);
  const b = Buffer.from(token || "");
  if (a.length !== b.length) return null;
  const { timingSafeEqual } = await import("node:crypto");
  return timingSafeEqual(a, b) ? order : null;
}

