import { NextResponse } from "next/server";
import { z } from "zod";
import { getOrderForCustomer } from "@/lib/orders";
import { startMpesaPayment } from "@/lib/payments/flow";
import { mpesaConfigured } from "@/lib/payments/config";
import { normaliseKenyanPhone } from "@/lib/utils";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";

const body = z.object({ ref: z.string().max(20), t: z.string().max(64), phone: z.string().max(20) });

/** Start (or retry) an M-Pesa STK push for an unpaid order. */
export async function POST(req: Request) {
  if (!rateLimit(`mpesa:${await clientIp()}`, 5, 60_000))
    return NextResponse.json({ error: "Please wait a minute before trying again." }, { status: 429 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  if (!mpesaConfigured()) return NextResponse.json({ error: "M-Pesa is not available right now." }, { status: 400 });
  const order = await getOrderForCustomer(parsed.data.ref, parsed.data.t);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.paymentStatus === "paid") return NextResponse.json({ ok: true, message: "This order is already paid." });
  if (order.status === "cancelled") return NextResponse.json({ error: "This order has been cancelled." }, { status: 400 });
  const phone = normaliseKenyanPhone(parsed.data.phone);
  if (!phone) return NextResponse.json({ error: "Enter a valid Safaricom number." }, { status: 400 });
  const r = await startMpesaPayment(order, phone);
  return NextResponse.json(r, { status: r.ok ? 200 : 502 });
}
