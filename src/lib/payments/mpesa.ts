import "server-only";
import { timingSafeEqual } from "node:crypto";
import { siteUrl } from "./config";

const base = () =>
  process.env.MPESA_ENV === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke";

let cachedToken: { value: string; exp: number } | null = null;

async function accessToken() {
  if (cachedToken && cachedToken.exp > Date.now()) return cachedToken.value;
  const auth = Buffer.from(`${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`).toString("base64");
  const res = await fetch(`${base()}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`M-Pesa auth failed (${res.status})`);
  const data = (await res.json()) as { access_token: string; expires_in: string };
  cachedToken = { value: data.access_token, exp: Date.now() + (Number(data.expires_in) - 60) * 1000 };
  return cachedToken.value;
}

function timestamp() {
  // Daraja expects Kenyan local time YYYYMMDDHHmmss
  const d = new Date(Date.now() + 3 * 3600_000);
  return d.toISOString().replace(/[-T:]/g, "").slice(0, 14);
}

function password(ts: string) {
  return Buffer.from(`${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${ts}`).toString("base64");
}

export async function stkPush(opts: { phone: string; amount: number; reference: string }) {
  const ts = timestamp();
  const res = await fetch(`${base()}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: process.env.MPESA_SHORTCODE,
      Password: password(ts),
      Timestamp: ts,
      TransactionType: "CustomerPayBillOnline",
      Amount: Math.ceil(opts.amount),
      PartyA: opts.phone,
      PartyB: process.env.MPESA_SHORTCODE,
      PhoneNumber: opts.phone,
      CallBackURL: `${siteUrl()}/api/payments/mpesa/callback?s=${encodeURIComponent(process.env.MPESA_CALLBACK_SECRET!)}`,
      AccountReference: opts.reference.slice(0, 12),
      TransactionDesc: "Anne order",
    }),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as {
    CheckoutRequestID?: string;
    ResponseCode?: string;
    errorMessage?: string;
    CustomerMessage?: string;
  };
  if (!res.ok || data.ResponseCode !== "0" || !data.CheckoutRequestID) {
    throw new Error(data.errorMessage || "M-Pesa request was not accepted. Please try again.");
  }
  return { checkoutRequestId: data.CheckoutRequestID, message: data.CustomerMessage ?? "" };
}

/** Ask Safaricom directly for the result of an STK push (used to verify callbacks and to poll). */
export async function stkQuery(checkoutRequestId: string) {
  const ts = timestamp();
  const res = await fetch(`${base()}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: process.env.MPESA_SHORTCODE,
      Password: password(ts),
      Timestamp: ts,
      CheckoutRequestID: checkoutRequestId,
    }),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as { ResultCode?: string; ResultDesc?: string; errorCode?: string };
  if (data.ResultCode === undefined) return { state: "pending" as const, raw: data };
  return { state: data.ResultCode === "0" ? ("paid" as const) : ("failed" as const), message: data.ResultDesc, raw: data };
}

export function callbackSecretValid(provided: string | null) {
  const expected = process.env.MPESA_CALLBACK_SECRET;
  if (!expected || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
