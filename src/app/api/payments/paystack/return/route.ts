import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { verifyCardPayment } from "@/lib/payments/paystack";
import { markOrderPaid, markPaymentFailed } from "@/lib/orders";
import { siteUrl } from "@/lib/payments/config";

/** Customer returns here from the card page. We verify server-to-server, then show the order. */
export async function GET(req: Request) {
  const reference = new URL(req.url).searchParams.get("reference") ?? "";
  const db = await getDb();
  const payment = await db.query.payments.findFirst({
    where: and(eq(schema.payments.provider, "card"), eq(schema.payments.providerRef, reference)),
    with: { order: true },
  });
  if (!payment) return NextResponse.redirect(`${siteUrl()}/`);
  const v = await verifyCardPayment(reference).catch(() => ({ state: "pending" as const }));
  if (v.state === "paid") {
    await markOrderPaid(payment.orderId, { provider: "card", providerRef: reference, amount: v.amount, raw: v.raw });
  } else if (v.state === "failed") {
    await markPaymentFailed("card", reference, v.message ?? "Card payment failed", v.raw);
  }
  const o = payment.order;
  return NextResponse.redirect(`${siteUrl()}/order/${o.reference}?t=${encodeURIComponent(o.accessToken)}`);
}
