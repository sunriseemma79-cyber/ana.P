"use server";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { assertAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { runMaintenance } from "@/lib/maintenance";
import type { ActionState } from "@/components/admin/forms";

const toInt = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").replace(/[,\s]/g, "");
  if (s === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n) : NaN;
};

async function guard() {
  try {
    return { user: await assertAdmin("pricing") };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

/** Saves the inline price table. Only rows that changed are written, each with a history entry. */
export async function savePricesAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guard();
  if (!g.user) return { error: g.error };
  const ids = fd.getAll("vid").map(Number).filter(Boolean);
  const db = await getDb();
  const variants = ids.length ? await db.select().from(schema.productVariants).where(inArray(schema.productVariants.id, ids)) : [];
  let changed = 0;
  const errors: string[] = [];
  await db.transaction(async (tx) => {
    for (const v of variants) {
      const price = toInt(fd.get(`p_${v.id}`));
      const compare = toInt(fd.get(`c_${v.id}`));
      if (price == null || Number.isNaN(price) || price < 1) {
        errors.push(`${v.sku}: invalid price`);
        continue;
      }
      if (compare != null && (Number.isNaN(compare) || compare <= price)) {
        errors.push(`${v.sku}: original price must be higher than selling price`);
        continue;
      }
      if (price === v.price && compare === v.compareAtPrice) continue;
      await tx.update(schema.productVariants).set({ price, compareAtPrice: compare }).where(eq(schema.productVariants.id, v.id));
      await tx.insert(schema.priceHistory).values({
        variantId: v.id,
        oldPrice: v.price,
        newPrice: price,
        oldCompareAt: v.compareAtPrice,
        newCompareAt: compare,
        reason: String(fd.get("reason") || "Price table edit").slice(0, 120),
        changedBy: g.user!.email,
      });
      changed++;
    }
  });
  if (changed) await audit(g.user, "prices_updated", "pricing", null, { count: changed });
  revalidatePath("/", "layout");
  if (errors.length) return { error: `${changed} saved. Not saved — ${errors.slice(0, 3).join("; ")}` };
  return { ok: changed ? `${changed} price${changed > 1 ? "s" : ""} updated. Live on the storefront now.` : "No changes to save.", at: Date.now() };
}

export async function bulkPriceAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guard();
  if (!g.user) return { error: g.error };
  const ids = fd.getAll("sel").map(Number).filter(Boolean);
  if (!ids.length) return { error: "Select at least one product size in the table." };
  const op = String(fd.get("op"));
  const amount = toInt(fd.get("amount"));
  const roundTo = Number(fd.get("round") || 1);
  const needsAmount = op !== "remove_discount";
  if (needsAmount && (amount == null || Number.isNaN(amount) || amount <= 0)) return { error: "Enter an amount greater than zero." };
  if ((op === "inc_pct" || op === "dec_pct" || op === "markdown_pct") && amount! >= 100 && op !== "inc_pct") return { error: "Percentage must be below 100." };
  const round = (n: number) => Math.max(1, Math.round(n / roundTo) * roundTo);

  const db = await getDb();
  const variants = await db.select().from(schema.productVariants).where(inArray(schema.productVariants.id, ids));
  let changed = 0;
  await db.transaction(async (tx) => {
    for (const v of variants) {
      let price = v.price;
      let compare = v.compareAtPrice;
      switch (op) {
        case "inc_pct": price = round(v.price * (1 + amount! / 100)); break;
        case "dec_pct": price = round(v.price * (1 - amount! / 100)); break;
        case "inc_fixed": price = round(v.price + amount!); break;
        case "dec_fixed": price = round(v.price - amount!); break;
        case "set": price = round(amount!); break;
        case "markdown_pct":
          compare = v.compareAtPrice ?? v.price;
          price = round(compare * (1 - amount! / 100));
          break;
        case "remove_discount":
          price = v.compareAtPrice ?? v.price;
          compare = null;
          break;
        default: throw new Error("Unknown operation");
      }
      if (compare != null && compare <= price) compare = null;
      if (price === v.price && compare === v.compareAtPrice) continue;
      await tx.update(schema.productVariants).set({ price, compareAtPrice: compare }).where(eq(schema.productVariants.id, v.id));
      await tx.insert(schema.priceHistory).values({
        variantId: v.id, oldPrice: v.price, newPrice: price, oldCompareAt: v.compareAtPrice, newCompareAt: compare,
        reason: `Bulk: ${op}${needsAmount ? ` ${amount}` : ""}`, changedBy: g.user!.email,
      });
      changed++;
    }
  });
  await audit(g.user, "prices_bulk_updated", "pricing", null, { op, amount, count: changed, variantIds: ids });
  revalidatePath("/", "layout");
  return { ok: `${changed} of ${ids.length} selected prices updated.`, at: Date.now() };
}

export async function schedulePriceAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guard();
  if (!g.user) return { error: g.error };
  const variantId = Number(fd.get("variantId"));
  const newPrice = toInt(fd.get("newPrice"));
  const newCompare = toInt(fd.get("newCompare"));
  const when = String(fd.get("effectiveAt") ?? "");
  if (!variantId) return { error: "Choose a product size." };
  if (newPrice == null || Number.isNaN(newPrice) || newPrice < 1) return { error: "Enter the new selling price." };
  if (newCompare != null && (Number.isNaN(newCompare) || newCompare <= newPrice)) return { error: "Original price must be higher than the new price." };
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when)) return { error: "Choose a date and time." };
  const effectiveAt = new Date(`${when}:00+03:00`); // Nairobi time
  if (effectiveAt.getTime() < Date.now() - 60_000) return { error: "Choose a time in the future." };
  const db = await getDb();
  const [row] = await db.insert(schema.priceSchedules).values({ variantId, newPrice, newCompareAt: newCompare, effectiveAt, createdBy: g.user.email }).returning();
  await audit(g.user, "price_scheduled", "pricing", row.id, { variantId, newPrice, newCompare, effectiveAt });
  await runMaintenance(true);
  revalidatePath("/admin/pricing");
  return { ok: "Price change scheduled. It will apply automatically at the chosen time.", at: Date.now() };
}

export async function cancelScheduleAction(fd: FormData) {
  const user = await assertAdmin("pricing");
  const id = Number(fd.get("id"));
  const db = await getDb();
  await db
    .update(schema.priceSchedules)
    .set({ cancelledAt: new Date() })
    .where(and(eq(schema.priceSchedules.id, id), isNull(schema.priceSchedules.appliedAt)));
  await audit(user, "price_schedule_cancelled", "pricing", id);
  revalidatePath("/admin/pricing");
}
