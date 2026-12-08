"use client";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, X } from "lucide-react";
import { useCart } from "@/components/store/CartProvider";
import { useQuote } from "@/components/store/useQuote";
import { PromoCodeField, Totals } from "@/components/store/OrderSummary";
import { formatKES } from "@/lib/utils";

export function CartView() {
  const { setQuantity, remove, items } = useCart();
  const { quote, loading, error } = useQuote();

  return (
    <div className="container-x pt-10 lg:pt-14">
      <h1 className="font-serif text-4xl sm:text-5xl">Your bag</h1>
      {error ? <p className="mt-6 text-red-700" role="alert">{error}</p> : null}
      {loading && !quote ? (
        <div className="mt-10 space-y-4 animate-pulse" aria-busy="true">
          <div className="h-28 bg-mist" />
          <div className="h-28 bg-mist" />
        </div>
      ) : !quote || (quote.lines.length === 0 && items.length === 0) || quote.lines.length === 0 ? (
        <div className="py-24 text-center">
          <p className="font-serif text-2xl">Your bag is empty.</p>
          <p className="mt-2 text-muted">Discover something you&apos;ll love wearing every day.</p>
          <Link href="/shop" className="btn-primary mt-8">Start shopping</Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_380px]">
          <ul className={`divide-y divide-line border-y border-line ${loading ? "opacity-60" : ""}`}>
            {quote.lines.map((l) => (
              <li key={l.variantId} className="flex gap-5 py-6">
                <Link href={`/product/${l.slug}`} className="relative h-32 w-24 sm:h-36 sm:w-28 shrink-0 bg-mist">
                  {l.image ? <Image src={l.image} alt={`${l.brand} ${l.name}`} fill sizes="112px" className="object-cover" /> : null}
                </Link>
                <div className="flex flex-1 flex-col">
                  <div className="flex justify-between gap-4">
                    <div>
                      <p className="eyebrow">{l.brand}</p>
                      <Link href={`/product/${l.slug}`} className="mt-1 block font-serif text-xl hover:text-orange-dark">{l.name}</Link>
                      <p className="mt-1 text-[13px] text-muted">{l.sizeMl}ml</p>
                    </div>
                    <button onClick={() => remove(l.variantId)} aria-label={`Remove ${l.name}`} className="self-start p-1 text-muted hover:text-ink">
                      <X size={18} />
                    </button>
                  </div>
                  <div className="mt-auto pt-4 flex flex-wrap items-end justify-between gap-4">
                    <div className="flex h-10 items-center border border-line">
                      <button className="h-full px-3 disabled:opacity-30" aria-label="Decrease quantity" disabled={l.quantity <= 1} onClick={() => setQuantity(l.variantId, l.quantity - 1)}>
                        <Minus size={14} />
                      </button>
                      <span className="w-8 text-center text-[14px]">{l.quantity}</span>
                      <button className="h-full px-3 disabled:opacity-30" aria-label="Increase quantity" disabled={l.quantity >= Math.min(20, l.stock)} onClick={() => setQuantity(l.variantId, l.quantity + 1)}>
                        <Plus size={14} />
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="text-[13px] text-muted">
                        {formatKES(l.unitPrice)} each
                        {l.originalUnitPrice > l.unitPrice ? <span className="ml-2 line-through">{formatKES(l.originalUnitPrice)}</span> : null}
                      </p>
                      <p className="text-[16px] font-medium">{formatKES(l.lineTotal)}</p>
                    </div>
                  </div>
                  {l.issue ? (
                    <p className="mt-3 text-[13px] text-red-700">
                      {l.issue}.{" "}
                      {l.stock > 0 ? (
                        <button className="underline" onClick={() => setQuantity(l.variantId, l.stock)}>Update quantity</button>
                      ) : (
                        <button className="underline" onClick={() => remove(l.variantId)}>Remove</button>
                      )}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
          <aside className="lg:sticky lg:top-28 self-start bg-mist p-6 sm:p-8">
            <h2 className="font-serif text-2xl mb-6">Order summary</h2>
            <PromoCodeField quote={quote} />
            <div className="mt-6">
              <Totals quote={quote} />
            </div>
            <Link
              href="/checkout"
              aria-disabled={quote.hasIssues}
              className={`btn-primary w-full mt-8 ${quote.hasIssues ? "pointer-events-none opacity-50" : ""}`}
            >
              Proceed to checkout
            </Link>
            {quote.hasIssues ? <p className="mt-3 text-[12px] text-red-700">Please resolve the stock issues above to continue.</p> : null}
            <Link href="/shop" className="mt-4 block text-center text-[13px] underline text-muted">Continue shopping</Link>
          </aside>
        </div>
      )}
    </div>
  );
}
