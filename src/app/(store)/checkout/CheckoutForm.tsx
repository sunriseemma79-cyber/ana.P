"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Lock } from "lucide-react";
import { useCart } from "@/components/store/CartProvider";
import { useQuote } from "@/components/store/useQuote";
import { MiniLines, PromoCodeField, Totals } from "@/components/store/OrderSummary";
import { cn } from "@/lib/utils";

type Methods = { mpesa: boolean; card: boolean; cod: boolean; test: boolean };

const METHOD_INFO = {
  mpesa: { title: "M-Pesa", text: "You'll receive a prompt on your phone to enter your M-Pesa PIN." },
  card: { title: "Debit or credit card", text: "Pay securely with Visa or Mastercard on our payment partner's page." },
  cod: { title: "Cash or M-Pesa on delivery", text: "Pay the rider when your order arrives. We'll call to confirm first." },
  test: { title: "Test payment (development only)", text: "Simulates a verified payment. Disabled automatically in production." },
} as const;

export function CheckoutForm({ methods }: { methods: Methods }) {
  const router = useRouter();
  const { items, code, clear } = useCart();
  const { quote, loading } = useQuote();
  const available = (Object.keys(METHOD_INFO) as (keyof Methods)[]).filter((m) => methods[m]);
  const [method, setMethod] = useState<keyof Methods>(available[0] ?? "cod");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loading && (!quote || quote.lines.length === 0)) {
    return (
      <div className="container-x py-24 text-center">
        <p className="font-serif text-2xl">Your bag is empty.</p>
        <Link href="/shop" className="btn-primary mt-8">Continue shopping</Link>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const f = new FormData(e.currentTarget);
    const customer = Object.fromEntries(
      ["name", "email", "phone", "addressLine", "city", "county", "deliveryInstructions"].map((k) => [k, String(f.get(k) ?? "")]),
    );
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, code: code || null, method, customer }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not place your order");
      clear();
      if (data.redirect) {
        window.location.href = data.redirect;
        return;
      }
      const qs = new URLSearchParams({ t: data.token });
      if (data.mpesa && !data.mpesa.ok) qs.set("mpesaError", data.mpesa.message);
      if (data.cardError) qs.set("cardError", data.cardError);
      router.push(`/order/${data.reference}?${qs}`);
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  }

  return (
    <div className="container-x pt-10 lg:pt-14">
      <nav aria-label="Breadcrumb" className="text-[12px] text-muted">
        <Link href="/cart" className="hover:text-ink">Bag</Link> <span className="mx-1.5">/</span> <span className="text-ink">Checkout</span>
      </nav>
      <h1 className="mt-4 font-serif text-4xl sm:text-5xl">Checkout</h1>
      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_400px]">
        <form onSubmit={onSubmit} className="space-y-12" noValidate={false}>
          <section aria-labelledby="contact-h">
            <h2 id="contact-h" className="font-serif text-2xl mb-6">Contact details</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="name">Full name</label>
                <input id="name" name="name" required minLength={2} maxLength={100} autoComplete="name" className="input" />
              </div>
              <div>
                <label className="label" htmlFor="email">Email address</label>
                <input id="email" name="email" type="email" required autoComplete="email" className="input" />
              </div>
              <div>
                <label className="label" htmlFor="phone">Phone number</label>
                <input id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="0712 345 678" className="input" />
              </div>
            </div>
          </section>

          <section aria-labelledby="delivery-h">
            <h2 id="delivery-h" className="font-serif text-2xl mb-6">Delivery address</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="addressLine">Street address, building &amp; apartment</label>
                <input id="addressLine" name="addressLine" required minLength={4} maxLength={200} autoComplete="street-address" className="input" />
              </div>
              <div>
                <label className="label" htmlFor="city">Town / city</label>
                <input id="city" name="city" required autoComplete="address-level2" className="input" />
              </div>
              <div>
                <label className="label" htmlFor="county">County</label>
                <input id="county" name="county" autoComplete="address-level1" className="input" />
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="deliveryInstructions">Delivery instructions (optional)</label>
                <textarea
                  id="deliveryInstructions"
                  name="deliveryInstructions"
                  maxLength={500}
                  rows={3}
                  placeholder="Gate code, landmark, best time to call…"
                  className="input h-auto py-3"
                />
              </div>
            </div>
          </section>

          <section aria-labelledby="payment-h">
            <h2 id="payment-h" className="font-serif text-2xl mb-6">Payment</h2>
            <div className="space-y-3" role="radiogroup">
              {available.map((m) => (
                <label
                  key={m}
                  className={cn(
                    "flex cursor-pointer gap-4 border p-5 transition-colors",
                    method === m ? "border-ink bg-white" : "border-line hover:border-[#bbb]",
                    m === "test" && "border-dashed",
                  )}
                >
                  <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} className="mt-1 h-4 w-4 accent-[#f28c45]" />
                  <span>
                    <span className="block font-medium">{METHOD_INFO[m].title}</span>
                    <span className="block text-[13px] text-muted mt-1">{METHOD_INFO[m].text}</span>
                  </span>
                </label>
              ))}
              {!methods.mpesa || !methods.card ? (
                <p className="text-[12px] text-muted">
                  {[!methods.mpesa && "M-Pesa", !methods.card && "card"].filter(Boolean).join(" and ")} payments will appear here once the store&apos;s payment keys are configured.
                </p>
              ) : null}
            </div>
          </section>

          {error ? <p className="bg-red-50 text-red-800 px-4 py-3 text-[14px]" role="alert">{error}</p> : null}

          <button className="btn-primary w-full h-14 text-[13px]" disabled={submitting || loading || !quote || quote.hasIssues}>
            <Lock size={15} />
            {submitting ? "Placing order…" : method === "cod" ? "Place order" : `Pay ${quote ? "KES " + quote.total.toLocaleString("en-KE") : ""}`}
          </button>
          <p className="text-[12px] text-muted text-center -mt-8">
            By placing your order you agree to our <Link href="/policies/terms" className="underline">terms</Link> and{" "}
            <Link href="/policies/privacy" className="underline">privacy policy</Link>.
          </p>
        </form>

        <aside className="lg:sticky lg:top-28 self-start bg-mist p-6 sm:p-8">
          <h2 className="font-serif text-2xl mb-2">Your order</h2>
          {quote ? (
            <>
              <MiniLines quote={quote} />
              <div className="my-6">
                <PromoCodeField quote={quote} />
              </div>
              <Totals quote={quote} />
            </>
          ) : (
            <div className="h-40 animate-pulse bg-white/60" />
          )}
        </aside>
      </div>
    </div>
  );
}
