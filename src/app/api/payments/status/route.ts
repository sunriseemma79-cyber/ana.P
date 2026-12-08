import { NextResponse } from "next/server";
import { getOrderForCustomer } from "@/lib/orders";
import { refreshPaymentStatus } from "@/lib/payments/flow";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const ref = url.searchParams.get("ref") ?? "";
  const t = url.searchParams.get("t") ?? "";
  if (!rateLimit(`status:${await clientIp()}`, 60, 60_000)) return NextResponse.json({ error: "Slow down" }, { status: 429 });
  let order = await getOrderForCustomer(ref, t);
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
  try {
    await refreshPaymentStatus(order);
  } catch (e) {
    console.error("[payment status]", e);
  }
  order = (await getOrderForCustomer(ref, t))!;
  const last = [...order.payments].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
  return NextResponse.json(
    {
      paymentStatus: order.paymentStatus,
      status: order.status,
      lastAttempt: last ? { status: last.status, message: last.message, provider: last.provider } : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
