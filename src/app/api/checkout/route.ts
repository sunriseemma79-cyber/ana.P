import { NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { cartItemsSchema, quoteCart } from "@/lib/cart";
import { CheckoutError, createOrder } from "@/lib/orders";
import { availablePaymentMethods } from "@/lib/payments/config";
import { startMpesaPayment } from "@/lib/payments/flow";
import { initializeCardPayment } from "@/lib/payments/paystack";
import { getDb, schema } from "@/db";
import { markOrderPaid } from "@/lib/orders";
import { normaliseKenyanPhone } from "@/lib/utils";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";

const clean = (max: number) => z.string().trim().max(max).transform((s) => s.replace(/[\u0000-\u001f]/g, ""));

const body = z.object({
  items: cartItemsSchema.min(1),
  code: z.string().max(40).optional().nullable(),
  method: z.enum(["mpesa", "card", "cod", "test"]),
  customer: z.object({
    name: clean(100).pipe(z.string().min(2, "Please enter your full name")),
    email: z.string().trim().toLowerCase().email("Please enter a valid email").max(160),
    phone: z.string().trim().max(20),
    addressLine: clean(200).pipe(z.string().min(4, "Please enter your delivery address")),
    city: clean(80).pipe(z.string().min(2, "Please enter your town or city")),
    county: clean(80).default(""),
    deliveryInstructions: clean(500).default(""),
  }),
});

export async function POST(req: Request) {
  if (!rateLimit(`checkout:${await clientIp()}`, 10, 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Please wait a minute and try again." }, { status: 429 });
  }
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Please check your details." }, { status: 400 });
  }
  const { items, code, method, customer } = parsed.data;
  const phone = normaliseKenyanPhone(customer.phone);
  if (!phone) return NextResponse.json({ error: "Please enter a valid Kenyan phone number, e.g. 0712 345 678." }, { status: 400 });

  const methods = availablePaymentMethods();
  if (!methods[method]) return NextResponse.json({ error: "That payment method is not available." }, { status: 400 });

  try {
    const quote = await quoteCart(items, code);
    const order = await createOrder({ ...customer, phone }, quote, method);
    const base = { reference: order.reference, token: order.accessToken };

    if (method === "mpesa") {
      const r = await startMpesaPayment(order, phone);
      return NextResponse.json({ ...base, mpesa: r });
    }
    if (method === "card") {
      const ref = `${order.reference}-${randomBytes(3).toString("hex")}`;
      const db = await getDb();
      await db.insert(schema.payments).values({ orderId: order.id, provider: "card", providerRef: ref, amount: order.total });
      try {
        const url = await initializeCardPayment({ email: order.email, amount: order.total, reference: ref, orderId: order.id });
        return NextResponse.json({ ...base, redirect: url });
      } catch (e) {
        return NextResponse.json({ ...base, cardError: (e as Error).message });
      }
    }
    if (method === "test") {
      const db = await getDb();
      const ref = `TEST-${order.reference}`;
      await db.insert(schema.payments).values({ orderId: order.id, provider: "test", providerRef: ref, amount: order.total });
      await markOrderPaid(order.id, { provider: "test", providerRef: ref, amount: order.total, receipt: "DEV-TEST" });
    }
    return NextResponse.json(base);
  } catch (e) {
    if (e instanceof CheckoutError) return NextResponse.json({ error: e.message }, { status: 409 });
    console.error("[checkout]", e);
    return NextResponse.json({ error: "We could not place your order. Please try again." }, { status: 500 });
  }
}
