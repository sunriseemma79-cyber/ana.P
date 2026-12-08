import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { siteUrl } from "./config";

const API = "https://api.paystack.co";
const key = () => process.env.PAYSTACK_SECRET_KEY!;

export async function initializeCardPayment(opts: { email: string; amount: number; reference: string; orderId: number }) {
  const res = await fetch(`${API}/transaction/initialize`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      email: opts.email,
      amount: Math.round(opts.amount * 100), // minor units
      currency: "KES",
      reference: opts.reference,
      callback_url: `${siteUrl()}/api/payments/paystack/return`,
      channels: ["card", "mobile_money", "apple_pay"],
      metadata: { orderId: opts.orderId },
    }),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as { status?: boolean; message?: string; data?: { authorization_url: string } };
  if (!res.ok || !data.status || !data.data) throw new Error(data.message || "Card payment could not be started.");
  return data.data.authorization_url;
}

/** Server-to-server verification of a transaction — never trust the browser redirect alone. */
export async function verifyCardPayment(reference: string) {
  const res = await fetch(`${API}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${key()}` },
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as {
    status?: boolean;
    data?: { status: string; amount: number; currency: string; reference: string; gateway_response?: string };
  };
  if (!data.status || !data.data) return { state: "pending" as const, raw: data };
  const d = data.data;
  if (d.status === "success" && d.currency === "KES")
    return { state: "paid" as const, amount: Math.floor(d.amount / 100), raw: d };
  if (["failed", "abandoned", "reversed"].includes(d.status))
    return { state: "failed" as const, message: d.gateway_response ?? d.status, raw: d };
  return { state: "pending" as const, raw: d };
}

export function webhookSignatureValid(rawBody: string, signature: string | null) {
  if (!signature || !process.env.PAYSTACK_SECRET_KEY) return false;
  const expected = createHmac("sha512", key()).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
