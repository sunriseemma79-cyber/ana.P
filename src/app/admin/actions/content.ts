"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { assertAdmin, hashPassword, passwordProblems } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { getSettings, saveSettings, type SiteSettings } from "@/lib/settings";
import { saveImage } from "@/lib/storage";
import { slugify } from "@/lib/utils";
import type { ActionState } from "@/components/admin/forms";

const str = (fd: FormData, k: string, max = 2000) => String(fd.get(k) ?? "").trim().slice(0, max);
const url = (v: string) => (!v || /^https:\/\//.test(v) || v.startsWith("/") ? v : "");

async function image(fd: FormData, key: string, current: string) {
  const f = fd.get(`${key}__file`);
  if (f instanceof File && f.size > 0) return saveImage(f);
  const v = str(fd, key, 500);
  if (!v) return current;
  if (!/^https:\/\/images\.unsplash\.com\/photo-[\w-]+(\?.*)?$/.test(v) && !v.startsWith("/media/"))
    throw new Error("Image links must be Unsplash photo URLs, or upload a file.");
  return v.split("?")[0];
}

export async function saveContentAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("content");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const cur = await getSettings();
  try {
    const fee = Number(str(fd, "shipping.flatFee"));
    const free = Number(str(fd, "shipping.freeThreshold"));
    if (!Number.isFinite(fee) || fee < 0 || !Number.isFinite(free) || free < 0) return { error: "Delivery fees must be zero or more." };
    const next: SiteSettings = {
      announcement: { enabled: fd.get("announcement.enabled") === "on", text: str(fd, "announcement.text", 160) },
      hero: {
        eyebrow: str(fd, "hero.eyebrow", 60),
        headline: str(fd, "hero.headline", 120) || cur.hero.headline,
        subtext: str(fd, "hero.subtext", 400),
        ctaLabel: str(fd, "hero.ctaLabel", 30) || "Shop now",
        ctaHref: str(fd, "hero.ctaHref", 200).startsWith("/") ? str(fd, "hero.ctaHref", 200) : "/shop",
        imageUrl: await image(fd, "hero.imageUrl", cur.hero.imageUrl),
      },
      collections: {
        women: { title: str(fd, "collections.women.title", 60), blurb: str(fd, "collections.women.blurb", 200), imageUrl: await image(fd, "collections.women.imageUrl", cur.collections.women.imageUrl) },
        men: { title: str(fd, "collections.men.title", 60), blurb: str(fd, "collections.men.blurb", 200), imageUrl: await image(fd, "collections.men.imageUrl", cur.collections.men.imageUrl) },
        unisex: { title: str(fd, "collections.unisex.title", 60), blurb: str(fd, "collections.unisex.blurb", 200), imageUrl: await image(fd, "collections.unisex.imageUrl", cur.collections.unisex.imageUrl) },
      },
      offers: { title: str(fd, "offers.title", 120), subtitle: str(fd, "offers.subtitle", 300), imageUrl: await image(fd, "offers.imageUrl", cur.offers.imageUrl) },
      brandStory: { heading: str(fd, "brandStory.heading", 120), text: str(fd, "brandStory.text", 600), imageUrl: await image(fd, "brandStory.imageUrl", cur.brandStory.imageUrl) },
      newsletter: { heading: str(fd, "newsletter.heading", 120), text: str(fd, "newsletter.text", 300) },
      about: { heading: str(fd, "about.heading", 120), body: str(fd, "about.body", 6000) },
      contact: {
        email: str(fd, "contact.email", 160),
        phone: str(fd, "contact.phone", 40),
        whatsapp: str(fd, "contact.whatsapp", 40),
        address: str(fd, "contact.address", 200),
        hours: str(fd, "contact.hours", 120),
      },
      social: {
        instagram: url(str(fd, "social.instagram", 200)),
        facebook: url(str(fd, "social.facebook", 200)),
        tiktok: url(str(fd, "social.tiktok", 200)),
        x: url(str(fd, "social.x", 200)),
      },
      shipping: { flatFee: Math.round(fee), freeThreshold: Math.round(free), note: str(fd, "shipping.note", 300) },
      policies: {
        shipping: str(fd, "policies.shipping", 8000),
        returns: str(fd, "policies.returns", 8000),
        privacy: str(fd, "policies.privacy", 8000),
        terms: str(fd, "policies.terms", 8000),
      },
    };
    await saveSettings(next);
  } catch (e) {
    return { error: (e as Error).message };
  }
  await audit(user, "content_updated", "settings", "site");
  revalidatePath("/", "layout");
  return { ok: "Website content saved and published.", at: Date.now() };
}

/* ---------- Brands & collections ---------- */

export async function saveBrandAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("products");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const name = str(fd, "name", 80);
  if (name.length < 2) return { error: "Enter a brand name." };
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const db = await getDb();
  try {
    if (id) await db.update(schema.brands).set({ name, slug: slugify(name) }).where(eq(schema.brands.id, id));
    else await db.insert(schema.brands).values({ name, slug: slugify(name) });
  } catch {
    return { error: "A brand with that name already exists." };
  }
  await audit(user, id ? "brand_updated" : "brand_created", "brand", id ?? name, { name });
  revalidatePath("/", "layout");
  return { ok: `Brand “${name}” saved.`, at: Date.now() };
}

export async function deleteBrandAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("products");
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (fd.get("confirm") !== "DELETE") return { error: "Type DELETE to confirm." };
  const id = Number(fd.get("id"));
  const db = await getDb();
  const used = await db.query.products.findFirst({ where: eq(schema.products.brandId, id) });
  if (used) return { error: "This brand still has products. Move or delete them first." };
  await db.delete(schema.brands).where(eq(schema.brands.id, id));
  await audit(user, "brand_deleted", "brand", id);
  revalidatePath("/admin/catalogue");
  return { ok: "Brand deleted." };
}

export async function saveCollectionAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("products");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const name = str(fd, "name", 80);
  if (name.length < 2) return { error: "Enter a collection name." };
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const values = {
    name,
    slug: slugify(str(fd, "slug", 80) || name),
    description: str(fd, "description", 300),
    featured: fd.get("featured") === "on",
    sort: Number(fd.get("sort") || 0) || 0,
  };
  const db = await getDb();
  try {
    if (id) await db.update(schema.collections).set(values).where(eq(schema.collections.id, id));
    else await db.insert(schema.collections).values(values);
  } catch {
    return { error: "A collection with that URL already exists." };
  }
  await audit(user, id ? "collection_updated" : "collection_created", "collection", id ?? values.slug, values);
  revalidatePath("/", "layout");
  return { ok: `Collection “${name}” saved.`, at: Date.now() };
}

export async function deleteCollectionAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("products");
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (fd.get("confirm") !== "DELETE") return { error: "Type DELETE to confirm." };
  const id = Number(fd.get("id"));
  const db = await getDb();
  await db.delete(schema.collections).where(eq(schema.collections.id, id));
  await audit(user, "collection_deleted", "collection", id);
  revalidatePath("/", "layout");
  return { ok: "Collection deleted." };
}

/* ---------- Team ---------- */

const roleEnum = z.enum(["owner", "manager", "editor", "support"]);

export async function createAdminAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("users");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const parsed = z
    .object({ name: z.string().trim().min(2).max(80), email: z.string().trim().toLowerCase().email(), role: roleEnum, password: z.string() })
    .safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Enter a name, valid email and role." };
  const problem = passwordProblems(parsed.data.password);
  if (problem) return { error: problem };
  const db = await getDb();
  try {
    await db.insert(schema.adminUsers).values({
      name: parsed.data.name,
      email: parsed.data.email,
      role: parsed.data.role,
      passwordHash: await hashPassword(parsed.data.password),
    });
  } catch {
    return { error: "An administrator with that email already exists." };
  }
  await audit(user, "admin_created", "admin", parsed.data.email, { role: parsed.data.role });
  revalidatePath("/admin/team");
  return { ok: `${parsed.data.name} can now sign in. Share the password with them securely.`, at: Date.now() };
}

export async function updateAdminAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("users");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = Number(fd.get("id"));
  const role = roleEnum.safeParse(fd.get("role"));
  if (!role.success) return { error: "Invalid role." };
  const active = fd.get("active") === "on";
  const password = String(fd.get("password") ?? "");
  if (id === user.id && (role.data !== "owner" || !active)) return { error: "You cannot demote or deactivate your own account." };
  const db = await getDb();
  const set: Partial<typeof schema.adminUsers.$inferInsert> = { role: role.data, active };
  if (password) {
    const problem = passwordProblems(password);
    if (problem) return { error: problem };
    set.passwordHash = await hashPassword(password);
    set.failedAttempts = 0;
    set.lockedUntil = null;
  }
  await db.update(schema.adminUsers).set(set).where(eq(schema.adminUsers.id, id));
  if (!active || password) await db.delete(schema.adminSessions).where(eq(schema.adminSessions.userId, id));
  await audit(user, "admin_updated", "admin", id, { role: role.data, active, passwordReset: Boolean(password) });
  revalidatePath("/admin/team");
  return { ok: "Administrator updated.", at: Date.now() };
}
