import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { callbackSecretValid, stkQuery } from "@/lib/payments/mpesa";
import { markOrderPaid, markPaymentFailed } from "@/lib/orders";

type Item = { Name: string; Value?: string | number };
type Callback = {
  Body?: {
    stkCallback?: {
      CheckoutRequestID: string;
      ResultCode: number;
      ResultDesc: string;
      CallbackMetadata?: { Item: Item[] };
    };
  };
};

/** Safaricom Daraja STK callback. Authenticated by a secret in the URL and re-verified via STK Query. */
export async function POST(req: Request) {
  const url = new URL(req.url);
  if (!callbackSecretValid(url.searchParams.get("s"))) {
    return NextResponse.json({ ResultCode: 1, ResultDesc: "Rejected" }, { status: 401 });
  }
  const data = (await req.json().catch(() => null)) as Callback | null;
  const cb = data?.Body?.stkCallback;
  if (!cb?.CheckoutRequestID) return NextResponse.json({ ResultCode: 0, ResultDesc: "Ignored" });

  const db = await getDb();
  const payment = await db.query.payments.findFirst({
    where: and(eq(schema.payments.provider, "mpesa"), eq(schema.payments.providerRef, cb.CheckoutRequestID)),
  });
  if (!payment) return NextResponse.json({ ResultCode: 0, ResultDesc: "Unknown request" });

  if (cb.ResultCode === 0) {
    const meta = Object.fromEntries((cb.CallbackMetadata?.Item ?? []).map((i) => [i.Name, i.Value]));
    // Defence in depth: confirm the result with Safaricom before trusting the callback body.
    const confirm = await stkQuery(cb.CheckoutRequestID).catch(() => ({ state: "pending" as const }));
    if (confirm.state === "paid") {
      await markOrderPaid(payment.orderId, {
        provider: "mpesa",
        providerRef: cb.CheckoutRequestID,
        amount: Number(meta.Amount ?? 0),
        receipt: meta.MpesaReceiptNumber ? String(meta.MpesaReceiptNumber) : null,
        raw: cb,
      });
    }
  } else {
    await markPaymentFailed("mpesa", cb.CheckoutRequestID, cb.ResultDesc, cb);
  }
  return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
