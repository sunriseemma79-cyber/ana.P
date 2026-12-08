"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, Smartphone } from "lucide-react";

type Props = {
  reference: string;
  token: string;
  method: "mpesa" | "card" | "cod" | "test";
  phone: string;
  mpesaAvailable: boolean;
  initialError: string | null;
};

export function PaymentStatus({ reference, token, method, phone, mpesaAvailable, initialError }: Props) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(initialError);
  const [failed, setFailed] = useState(Boolean(initialError));
  const [busy, setBusy] = useState(false);
  const [phoneValue, setPhoneValue] = useState(phone.replace(/^254/, "0"));

  useEffect(() => {
    let stop = false;
    let n = 0;
    const tick = async () => {
      if (stop) return;
      n++;
      try {
        const r = await fetch(`/api/payments/status?ref=${encodeURIComponent(reference)}&t=${encodeURIComponent(token)}`, { cache: "no-store" });
        const d = await r.json();
        if (d.paymentStatus === "paid" || d.status === "cancelled") {
          router.refresh();
          return;
        }
        if (d.lastAttempt?.status === "failed") {
          setFailed(true);
          setMessage(d.lastAttempt.message || "The payment was not completed.");
        }
      } catch {}
      if (n < 60) setTimeout(tick, n < 10 ? 4000 : 8000);
    };
    const t = setTimeout(tick, 4000);
    return () => {
      stop = true;
      clearTimeout(t);
    };
  }, [reference, token, router]);

  async function retry() {
    setBusy(true);
    setMessage(null);
    const r = await fetch("/api/payments/mpesa/pay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ref: reference, t: token, phone: phoneValue }),
    });
    const d = await r.json();
    setBusy(false);
    setFailed(!r.ok);
    setMessage(d.message || d.error);
  }

  return (
    <div className="mt-10 border border-line p-6 sm:p-8 bg-baby-light/40" role="status" aria-live="polite">
      {method === "mpesa" ? (
        <>
          <div className="flex items-start gap-4">
            <Smartphone className="shrink-0 text-orange" size={28} strokeWidth={1.5} />
            <div>
              <p className="font-medium">{failed ? "Payment not completed" : "Waiting for M-Pesa confirmation…"}</p>
              <p className="text-[14px] text-muted mt-1">
                {message ?? "Check your phone and enter your M-Pesa PIN. This page will update automatically once Safaricom confirms the payment."}
              </p>
            </div>
            {!failed ? <Loader2 className="ml-auto animate-spin text-muted shrink-0" size={20} /> : null}
          </div>
          {mpesaAvailable ? (
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <label className="sr-only" htmlFor="retry-phone">M-Pesa phone number</label>
              <input id="retry-phone" className="input h-11 sm:max-w-xs" value={phoneValue} onChange={(e) => setPhoneValue(e.target.value)} />
              <button className="btn-primary h-11" onClick={retry} disabled={busy}>
                {busy ? "Sending…" : "Resend M-Pesa prompt"}
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <div className="flex items-start gap-4">
          <Loader2 className="shrink-0 animate-spin text-muted" size={22} />
          <div>
            <p className="font-medium">{failed ? "Card payment not completed" : "Confirming your card payment…"}</p>
            <p className="text-[14px] text-muted mt-1">{message ?? "This usually takes a few seconds."}</p>
          </div>
        </div>
      )}
    </div>
  );
}
