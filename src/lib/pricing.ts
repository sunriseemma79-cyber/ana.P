export type PromoLite = { id: number; name: string; discountType: "percent" | "fixed"; value: number };

export type PricedVariant = {
  id: number;
  sizeMl: number;
  sku: string;
  stock: number;
  /** Regular price set by admin */
  basePrice: number;
  /** What the customer pays now */
  price: number;
  /** Struck-through reference price, if the customer is getting a discount */
  originalPrice: number | null;
  discountPercent: number;
  promotion: string | null;
};

export function applyDiscount(amount: number, type: "percent" | "fixed", value: number) {
  if (type === "percent") return Math.max(0, Math.round((amount * (100 - Math.min(100, value))) / 100));
  return Math.max(0, amount - value);
}

export function isPromoLive(
  p: { isActive: boolean; startsAt: Date; endsAt: Date | null },
  now = new Date(),
) {
  return p.isActive && p.startsAt <= now && (!p.endsAt || p.endsAt > now);
}

export function priceVariant(
  v: { id: number; sizeMl: number; sku: string; stock: number; price: number; compareAtPrice: number | null },
  promos: PromoLite[],
): PricedVariant {
  let price = v.price;
  let promotion: string | null = null;
  for (const p of promos) {
    const candidate = applyDiscount(v.price, p.discountType, p.value);
    if (candidate < price) {
      price = candidate;
      promotion = p.name;
    }
  }
  const reference = Math.max(v.compareAtPrice ?? 0, v.price);
  const originalPrice = reference > price ? reference : null;
  const discountPercent = originalPrice ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;
  return {
    id: v.id,
    sizeMl: v.sizeMl,
    sku: v.sku,
    stock: v.stock,
    basePrice: v.price,
    price,
    originalPrice,
    discountPercent,
    promotion,
  };
}
