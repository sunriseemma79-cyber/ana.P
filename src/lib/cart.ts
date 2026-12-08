import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getCatalog } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { applyDiscount } from "@/lib/pricing";

export const cartItemsSchema = z
  .array(z.object({ variantId: z.number().int().positive(), quantity: z.number().int().min(1).max(20) }))
  .max(50);

export type CartLine = {
  variantId: number;
  productId: number;
  slug: string;
  name: string;
  brand: string;
  sizeMl: number;
  image: string | null;
  unitPrice: number;
  originalUnitPrice: number;
  quantity: number;
  stock: number;
  lineTotal: number;
  issue: string | null;
};

export type CartQuote = {
  lines: CartLine[];
  subtotal: number;
  savings: number;
  code: { code: string; valid: boolean; message: string; discount: number } | null;
  shipping: number;
  freeThreshold: number;
  total: number;
  hasIssues: boolean;
};

export async function validateDiscountCode(raw: string, subtotal: number) {
  const code = raw.trim().toUpperCase();
  const db = await getDb();
  const dc = await db.query.discountCodes.findFirst({
    where: eq(sql`upper(${schema.discountCodes.code})`, code),
  });
  const now = new Date();
  const fail = (message: string) => ({ code, valid: false, message, discount: 0, id: null as number | null });
  if (!dc || !dc.isActive) return fail("This code is not valid.");
  if (dc.startsAt && dc.startsAt > now) return fail("This code is not active yet.");
  if (dc.endsAt && dc.endsAt <= now) return fail("This code has expired.");
  if (dc.maxUses != null && dc.usedCount >= dc.maxUses) return fail("This code has reached its usage limit.");
  if (subtotal < dc.minSubtotal)
    return fail(`Spend at least KES ${dc.minSubtotal.toLocaleString("en-KE")} to use this code.`);
  const discount = subtotal - applyDiscount(subtotal, dc.discountType, dc.value);
  return {
    code: dc.code,
    valid: true,
    message: dc.discountType === "percent" ? `${dc.value}% off applied` : `KES ${dc.value.toLocaleString("en-KE")} off applied`,
    discount,
    id: dc.id as number | null,
  };
}

/** Server-side source of truth for cart prices. The browser only ever stores variant ids + quantities. */
export async function quoteCart(items: z.infer<typeof cartItemsSchema>, code?: string | null): Promise<CartQuote & { codeId: number | null }> {
  const catalog = await getCatalog();
  const settings = await getSettings();
  const merged = new Map<number, number>();
  for (const i of items) merged.set(i.variantId, Math.min(20, (merged.get(i.variantId) ?? 0) + i.quantity));

  const lines: CartLine[] = [];
  for (const [variantId, quantity] of merged) {
    const product = catalog.find((p) => p.variants.some((v) => v.id === variantId));
    const v = product?.variants.find((x) => x.id === variantId);
    if (!product || !v) continue; // removed or hidden products silently drop out
    let issue: string | null = null;
    let qty = quantity;
    if (v.stock <= 0) {
      issue = "Out of stock";
      qty = 0;
    } else if (v.stock < quantity) {
      issue = `Only ${v.stock} left`;
      qty = v.stock;
    }
    lines.push({
      variantId,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand.name,
      sizeMl: v.sizeMl,
      image: product.images[0]?.url ?? null,
      unitPrice: v.price,
      originalUnitPrice: v.originalPrice ?? v.price,
      quantity: qty,
      stock: v.stock,
      lineTotal: v.price * qty,
      issue,
    });
  }
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const savings = lines.reduce((s, l) => s + (l.originalUnitPrice - l.unitPrice) * l.quantity, 0);
  let codeResult: CartQuote["code"] = null;
  let codeId: number | null = null;
  if (code && code.trim()) {
    const r = await validateDiscountCode(code, subtotal);
    codeResult = { code: r.code, valid: r.valid, message: r.message, discount: r.discount };
    codeId = r.id;
  }
  const afterCode = subtotal - (codeResult?.valid ? codeResult.discount : 0);
  const shipping = subtotal === 0 || afterCode >= settings.shipping.freeThreshold ? 0 : settings.shipping.flatFee;
  return {
    lines,
    subtotal,
    savings,
    code: codeResult,
    codeId,
    shipping,
    freeThreshold: settings.shipping.freeThreshold,
    total: afterCode + shipping,
    hasIssues: lines.some((l) => l.issue),
  };
}
