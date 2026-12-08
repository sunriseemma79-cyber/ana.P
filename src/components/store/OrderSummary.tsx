"use client";
import Image from "next/image";
import { useState } from "react";
import type { CartQuote } from "@/lib/cart";
import { formatKES } from "@/lib/utils";
import { useCart } from "./CartProvider";

export function PromoCodeField({ quote }: { quote: CartQuote }) {
  const { code, setCode } = useCart();
  const [value, setValue] = useState(code);
  return (
    <div>
      <form
        className="flex"
        onSubmit={(e) => {
          e.preventDefault();
          setCode(value.trim().toUpperCase());
        }}
      >
        <label htmlFor="promo" className="sr-only">Promotional code</label>
        <input id="promo" className="input h-11 uppercase" placeholder="Promotional code" value={value} onChange={(e) => setValue(e.target.value)} />
        <button className="btn-dark h-11 px-5 text-[11px]">Apply</button>
      </form>
      {quote.code ? (
        <p className={`mt-2 text-[13px] ${quote.code.valid ? "text-[#2f6b3a]" : "text-red-700"}`} role="status">
          {quote.code.code}: {quote.code.message}
          {code ? (
            <button
              type="button"
              className="ml-2 underline text-muted"
              onClick={() => {
                setCode("");
                setValue("");
              }}
            >
              Remove
            </button>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}

export function Totals({ quote }: { quote: CartQuote }) {
  const remaining = quote.freeThreshold - (quote.subtotal - (quote.code?.valid ? quote.code.discount : 0));
  return (
    <dl className="space-y-3 text-[14px]">
      <div className="flex justify-between">
        <dt className="text-muted">Subtotal</dt>
        <dd>{formatKES(quote.subtotal + quote.savings)}</dd>
      </div>
      {quote.savings > 0 ? (
        <div className="flex justify-between text-orange-dark">
          <dt>Offer savings</dt>
          <dd>− {formatKES(quote.savings)}</dd>
        </div>
      ) : null}
      {quote.code?.valid ? (
        <div className="flex justify-between text-orange-dark">
          <dt>Code {quote.code.code}</dt>
          <dd>− {formatKES(quote.code.discount)}</dd>
        </div>
      ) : null}
      <div className="flex justify-between">
        <dt className="text-muted">Delivery</dt>
        <dd>{quote.shipping === 0 ? "Free" : formatKES(quote.shipping)}</dd>
      </div>
      {quote.shipping > 0 && remaining > 0 ? (
        <p className="text-[12px] text-muted bg-baby-light px-3 py-2">
          Add {formatKES(remaining)} more for free delivery.
        </p>
      ) : null}
      <div className="flex justify-between border-t border-line pt-4 text-[17px] font-medium">
        <dt>Total</dt>
        <dd>{formatKES(quote.total)}</dd>
      </div>
      <p className="text-[12px] text-muted">Prices in Kenyan Shillings, VAT included.</p>
    </dl>
  );
}

export function MiniLines({ quote }: { quote: CartQuote }) {
  return (
    <ul className="divide-y divide-line">
      {quote.lines.map((l) => (
        <li key={l.variantId} className="flex gap-4 py-4">
          <div className="relative h-20 w-16 shrink-0 bg-mist">
            {l.image ? <Image src={l.image} alt="" fill sizes="64px" className="object-cover" /> : null}
            <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[10px] text-white">{l.quantity}</span>
          </div>
          <div className="flex-1 text-[14px]">
            <p className="eyebrow text-[10px]">{l.brand}</p>
            <p className="font-serif">{l.name}</p>
            <p className="text-muted text-[13px]">{l.sizeMl}ml</p>
            {l.issue ? <p className="text-[12px] text-red-700">{l.issue}</p> : null}
          </div>
          <p className="text-[14px]">{formatKES(l.lineTotal)}</p>
        </li>
      ))}
    </ul>
  );
}
