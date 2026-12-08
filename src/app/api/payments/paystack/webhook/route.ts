import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { verifyCardPayment, webhookSignatureValid } from "@/lib/payments/paystack";
import { markOrderPaid } from "@/lib/orders";

export async function POST(req: Request) {
  const raw = await req.text();
  if (!webhookSignatureValid(raw, req.headers.get("x-paystack-signature"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  const event = JSON.parse(raw) as { event: string; data?: { reference?: string } };
  const reference = event.data?.reference;
  if (event.event === "charge.success" && reference) {
    const db = await getDb();
    const payment = await db.query.payments.findFirst({
      where: and(eq(schema.payments.provider, "card"), eq(schema.payments.providerRef, reference)),
    });
    if (payment) {
      const v = await verifyCardPayment(reference);
      if (v.state === "paid") {
        await markOrderPaid(payment.orderId, { provider: "card", providerRef: reference, amount: v.amount, raw: v.raw });
      }
    }
  }
  return NextResponse.json({ received: true });
}
