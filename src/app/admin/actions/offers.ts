"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { assertAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import type { ActionState } from "@/components/admin/forms";

const nairobi = (s: FormDataEntryValue | null) => {
  const v = String(s ?? "");
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? new Date(`${v}:00+03:00`) : null;
};

const promoSchema = z.object({
  name: z.string().trim().min(2, "Give the campaign a name").max(80),
  description: z.string().trim().max(240).default(""),
  discountType: z.enum(["percent", "fixed"]),
  value: z.coerce.number().int().positive("Discount must be greater than zero"),
});

export async function savePromotionAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("offers");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const parsed = promoSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (d.discountType === "percent" && d.value >= 100) return { error: "Percentage discount must be below 100%." };
  const startsAt = nairobi(fd.get("startsAt")) ?? new Date();
  const endsAt = nairobi(fd.get("endsAt"));
  if (endsAt && endsAt <= startsAt) return { error: "End date must be after the start date." };
  const productIds = fd.getAll("products").map(Number).filter(Boolean);
  if (!productIds.length) return { error: "Choose at least one product for this offer." };
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const values = {
    ...d,
    startsAt,
    endsAt,
    isActive: fd.get("isActive") === "on",
    isFeatured: fd.get("isFeatured") === "on",
  };
  const db = await getDb();
  let savedId = id;
  await db.transaction(async (tx) => {
    if (id) {
      await tx.update(schema.promotions).set(values).where(eq(schema.promotions.id, id));
    } else {
      const [row] = await tx.insert(schema.promotions).values(values).returning();
      savedId = row.id;
    }
    await tx.delete(schema.promotionProducts).where(eq(schema.promotionProducts.promotionId, savedId!));
    await tx.insert(schema.promotionProducts).values(productIds.map((productId) => ({ promotionId: savedId!, productId })));
  });
  await audit(user, id ? "promotion_updated" : "promotion_created", "promotion", savedId, { ...values, productIds });
  revalidatePath("/", "layout");
  if (!id) redirect(`/admin/offers/${savedId}?saved=1`);
  return { ok: "Offer saved. Storefront prices updated.", at: Date.now() };
}

export async function togglePromotionAction(fd: FormData) {
  const user = await assertAdmin("offers");
  const id = Number(fd.get("id"));
  const field = fd.get("field") === "isFeatured" ? "isFeatured" : "isActive";
  const value = fd.get("value") === "1";
  const db = await getDb();
  await db.update(schema.promotions).set({ [field]: value }).where(eq(schema.promotions.id, id));
  await audit(user, "promotion_toggled", "promotion", id, { [field]: value });
  revalidatePath("/", "layout");
}

export async function deletePromotionAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("offers");
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (fd.get("confirm") !== "DELETE") return { error: "Type DELETE to confirm." };
  const id = Number(fd.get("id"));
  const db = await getDb();
  await db.delete(schema.promotions).where(eq(schema.promotions.id, id));
  await audit(user, "promotion_deleted", "promotion", id);
  revalidatePath("/", "layout");
  redirect("/admin/offers");
}

const codeSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, "Codes use 3–30 letters, numbers, - or _"),
  description: z.string().trim().max(160).default(""),
  discountType: z.enum(["percent", "fixed"]),
  value: z.coerce.number().int().positive("Discount must be greater than zero"),
  minSubtotal: z.coerce.number().int().min(0).default(0),
  maxUses: z.union([z.literal("").transform(() => null), z.coerce.number().int().positive()]).nullable().default(null),
});

export async function saveCodeAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("offers");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const parsed = codeSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (d.discountType === "percent" && d.value >= 100) return { error: "Percentage must be below 100%." };
  const values = { ...d, startsAt: nairobi(fd.get("startsAt")), endsAt: nairobi(fd.get("endsAt")), isActive: fd.get("isActive") === "on" };
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const db = await getDb();
  try {
    if (id) await db.update(schema.discountCodes).set(values).where(eq(schema.discountCodes.id, id));
    else await db.insert(schema.discountCodes).values(values);
  } catch {
    return { error: "That code already exists." };
  }
  await audit(user, id ? "code_updated" : "code_created", "discount_code", id ?? d.code, values);
  revalidatePath("/admin/offers");
  return { ok: `Code ${d.code} saved.`, at: Date.now() };
}

export async function toggleCodeAction(fd: FormData) {
  const user = await assertAdmin("offers");
  const id = Number(fd.get("id"));
  const value = fd.get("value") === "1";
  const db = await getDb();
  await db.update(schema.discountCodes).set({ isActive: value }).where(eq(schema.discountCodes.id, id));
  await audit(user, "code_toggled", "discount_code", id, { isActive: value });
  revalidatePath("/admin/offers");
}

export async function deleteCodeAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("offers");
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (fd.get("confirm") !== "DELETE") return { error: "Type DELETE to confirm." };
  const id = Number(fd.get("id"));
  const db = await getDb();
  await db.delete(schema.discountCodes).where(eq(schema.discountCodes.id, id));
  await audit(user, "code_deleted", "discount_code", id);
  revalidatePath("/admin/offers");
  return { ok: "Code deleted." };
}
