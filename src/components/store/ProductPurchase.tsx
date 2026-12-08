"use client";
import { useState } from "react";
import { Minus, Plus, ShoppingBag, Truck } from "lucide-react";
import { useCart } from "./CartProvider";
import { Price } from "./Price";
import { cn } from "@/lib/utils";
import type { PricedVariant } from "@/lib/pricing";

export function ProductPurchase({
  variants,
  title,
  initialVariantId,
}: {
  variants: PricedVariant[];
  title: string;
  initialVariantId?: number;
}) {
  const { add } = useCart();
  const [vid, setVid] = useState(initialVariantId ?? variants[0]?.id);
  const [qty, setQty] = useState(1);
  const v = variants.find((x) => x.id === vid) ?? variants[0];
  if (!v) return <p className="text-muted">This fragrance is currently unavailable.</p>;
  const max = Math.min(20, v.stock);
  const stockLabel = v.stock <= 0 ? "Out of stock" : v.stock <= 5 ? `Only ${v.stock} left in stock` : "In stock";

  return (
    <div>
      <div className="flex items-center gap-3">
        <Price price={v.price} original={v.originalPrice} size="lg" />
        {v.discountPercent > 0 ? (
          <span className="bg-orange text-white text-[10px] font-semibold uppercase tracking-[0.14em] px-2.5 py-1">
            Save {v.discountPercent}%
          </span>
        ) : null}
      </div>
      {v.promotion ? <p className="mt-2 text-[13px] text-orange-dark">{v.promotion} price</p> : null}

      <fieldset className="mt-8">
        <legend className="label">Size</legend>
        <div className="flex flex-wrap gap-2">
          {variants.map((x) => (
            <button
              key={x.id}
              type="button"
              onClick={() => {
                setVid(x.id);
                setQty(1);
              }}
              aria-pressed={x.id === v.id}
              className={cn(
                "min-w-20 h-12 px-4 border text-[14px] transition-colors",
                x.id === v.id ? "border-ink bg-ink text-white" : "border-line hover:border-ink",
                x.stock <= 0 && "line-through text-muted",
              )}
            >
              {x.sizeMl}ml
            </button>
          ))}
        </div>
      </fieldset>

      <p className={cn("mt-6 flex items-center gap-2 text-[13px]", v.stock <= 0 ? "text-red-700" : v.stock <= 5 ? "text-orange-dark" : "text-[#2f6b3a]")}>
        <span className={cn("h-2 w-2 rounded-full", v.stock <= 0 ? "bg-red-600" : v.stock <= 5 ? "bg-orange" : "bg-[#3c8a4a]")} />
        {stockLabel}
      </p>

      <div className="mt-6 flex gap-3">
        <div className="flex h-12 items-center border border-line" aria-label="Quantity">
          <button type="button" className="h-full px-4 disabled:opacity-30" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">
            <Minus size={14} />
          </button>
          <span className="w-8 text-center text-[15px]" aria-live="polite">{qty}</span>
          <button type="button" className="h-full px-4 disabled:opacity-30" onClick={() => setQty((q) => Math.min(max, q + 1))} disabled={qty >= max} aria-label="Increase quantity">
            <Plus size={14} />
          </button>
        </div>
        <button
          type="button"
          className="btn-primary flex-1"
          disabled={v.stock <= 0}
          onClick={() => add(v.id, qty, { title, detail: `${v.sizeMl}ml × ${qty}` })}
        >
          <ShoppingBag size={16} /> {v.stock <= 0 ? "Sold out" : "Add to bag"}
        </button>
      </div>
      <p className="mt-5 flex items-center gap-2 text-[13px] text-muted">
        <Truck size={16} strokeWidth={1.5} /> Delivery across Kenya · Pay with M-Pesa, card or cash on delivery
      </p>
    </div>
  );
}
