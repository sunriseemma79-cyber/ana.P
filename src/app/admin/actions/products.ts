"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray, ne } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { assertAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { saveImage, deleteImage } from "@/lib/storage";
import { getSettings } from "@/lib/settings";
import { slugify } from "@/lib/utils";
import type { ActionState } from "@/components/admin/forms";

const list = (s: FormDataEntryValue | null) =>
  String(s ?? "")
    .split(/[,\n]/)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 20)
    .map((x) => x.slice(0, 60));

const intOrNull = (v: FormDataEntryValue | null | undefined) => {
  const s = String(v ?? "").replace(/[,\s]/g, "");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n) : NaN;
};

const productSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  brandId: z.coerce.number().int().optional(),
  newBrand: z.string().trim().max(80).optional(),
  gender: z.enum(["women", "men", "unisex"]),
  family: z.string().trim().min(2).max(40),
  concentration: z.string().trim().min(2).max(40),
  shortDescription: z.string().trim().max(300),
  description: z.string().trim().max(5000),
  slug: z.string().trim().max(100).optional(),
  seoTitle: z.string().trim().max(120, "Search title is too long").optional().default(""),
  seoDescription: z.string().trim().max(320, "Search description is too long").optional().default(""),
});

type VariantInput = {
  id: number | null;
  sizeMl: number;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  lowStockThreshold: number;
};

function readVariants(fd: FormData): VariantInput[] | string {
  const ids = fd.getAll("v_id");
  const out: VariantInput[] = [];
  for (let i = 0; i < ids.length; i++) {
    if (fd.getAll("v_remove")[i] === "1") continue;
    const sizeMl = intOrNull(fd.getAll("v_size")[i]);
    const price = intOrNull(fd.getAll("v_price")[i]);
    const compare = intOrNull(fd.getAll("v_compare")[i]);
    const stock = intOrNull(fd.getAll("v_stock")[i]);
    const threshold = intOrNull(fd.getAll("v_threshold")[i]);
    const sku = String(fd.getAll("v_sku")[i] ?? "").trim().slice(0, 40);
    if (sizeMl == null || Number.isNaN(sizeMl) || sizeMl < 1 || sizeMl > 1000) return "Each size needs a bottle size in ml (1–1000).";
    if (price == null || Number.isNaN(price) || price < 1 || price > 10_000_000) return "Each size needs a valid selling price.";
    if (compare != null && (Number.isNaN(compare) || compare <= price))
      return "Original (compare-at) price must be higher than the selling price, or left empty.";
    if (stock == null || Number.isNaN(stock) || stock < 0 || stock > 100000) return "Stock must be zero or more.";
    const idRaw = String(ids[i] ?? "");
    out.push({
      id: idRaw ? Number(idRaw) : null,
      sizeMl,
      sku,
      price,
      compareAtPrice: compare,
      stock,
      lowStockThreshold: threshold == null || Number.isNaN(threshold) ? 5 : Math.max(0, threshold),
    });
  }
  if (!out.length) return "Add at least one bottle size.";
  if (new Set(out.map((v) => v.sizeMl)).size !== out.length) return "Each bottle size can only be listed once.";
  return out;
}

export async function saveProductAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("products");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const parsed = productSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const variants = readVariants(fd);
  if (typeof variants === "string") return { error: variants };

  const db = await getDb();
  let createdId: number | null = null;

  try {
    // Upload new photos first (validated by file signature)
    const files = fd.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
    if (files.length > 8) return { error: "Upload up to 8 photos at a time." };
    const uploaded: string[] = [];
    const { watermark } = await getSettings();
    for (const f of files) uploaded.push(await saveImage(f, { watermark }));
    const imageUrl = String(fd.get("imageUrl") ?? "").trim();
    if (imageUrl) {
      if (!/^https:\/\/images\.unsplash\.com\/photo-[\w-]+(\?.*)?$/.test(imageUrl) && !imageUrl.startsWith("/media/"))
        return { error: "Image links must be Unsplash photo URLs (https://images.unsplash.com/photo-…), or upload a file instead." };
      uploaded.push(imageUrl.split("?")[0]);
    }

    await db.transaction(async (tx) => {
      let brandId = d.brandId;
      if (d.newBrand) {
        const [b] = await tx
          .insert(schema.brands)
          .values({ name: d.newBrand, slug: slugify(d.newBrand) })
          .onConflictDoUpdate({ target: schema.brands.name, set: { name: d.newBrand } })
          .returning();
        brandId = b.id;
      }
      if (!brandId) throw new Error("Choose a brand or add a new one.");
      const brand = await tx.query.brands.findFirst({ where: eq(schema.brands.id, brandId) });
      if (!brand) throw new Error("Brand not found.");

      let slug = slugify(d.slug || `${brand.name} ${d.name}`) || `product-${Date.now()}`;
      const clash = await tx.query.products.findFirst({
        where: id ? and(eq(schema.products.slug, slug), ne(schema.products.id, id)) : eq(schema.products.slug, slug),
      });
      if (clash) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

      const values = {
        name: d.name,
        slug,
        brandId,
        gender: d.gender,
        family: d.family,
        concentration: d.concentration,
        shortDescription: d.shortDescription,
        description: d.description,
        seoTitle: d.seoTitle.replace(/\s+/g, " "),
        seoDescription: d.seoDescription.replace(/\s+/g, " "),
        notesTop: list(fd.get("notesTop")),
        notesMiddle: list(fd.get("notesMiddle")),
        notesBase: list(fd.get("notesBase")),
        isVisible: fd.get("isVisible") === "on",
        isBestseller: fd.get("isBestseller") === "on",
        isNewArrival: fd.get("isNewArrival") === "on",
        updatedAt: new Date(),
      };

      let productId: number;
      if (id) {
        const res = await tx.update(schema.products).set(values).where(eq(schema.products.id, id)).returning({ id: schema.products.id });
        if (!res.length) throw new Error("Product not found.");
        productId = id;
      } else {
        const [row] = await tx.insert(schema.products).values(values).returning({ id: schema.products.id });
        productId = row.id;
        createdId = row.id;
      }

      // Variants: update / insert / delete, keeping a price history
      const existing = await tx.select().from(schema.productVariants).where(eq(schema.productVariants.productId, productId));
      const keepIds = variants.filter((v) => v.id).map((v) => v.id!);
      const toDelete = existing.filter((e) => !keepIds.includes(e.id)).map((e) => e.id);
      if (toDelete.length) await tx.delete(schema.productVariants).where(inArray(schema.productVariants.id, toDelete));
      for (const v of variants) {
        const sku = v.sku || `ANN-${String(productId).padStart(3, "0")}-${v.sizeMl}`;
        const prev = v.id ? existing.find((e) => e.id === v.id) : undefined;
        if (v.id && !prev) throw new Error("Variant mismatch — reload the page and try again.");
        if (prev) {
          await tx
            .update(schema.productVariants)
            .set({ sizeMl: v.sizeMl, sku, price: v.price, compareAtPrice: v.compareAtPrice, stock: v.stock, lowStockThreshold: v.lowStockThreshold })
            .where(eq(schema.productVariants.id, prev.id));
          if (prev.price !== v.price || prev.compareAtPrice !== v.compareAtPrice) {
            await tx.insert(schema.priceHistory).values({
              variantId: prev.id,
              oldPrice: prev.price,
              newPrice: v.price,
              oldCompareAt: prev.compareAtPrice,
              newCompareAt: v.compareAtPrice,
              reason: "Edited in product form",
              changedBy: user.email,
            });
          }
        } else {
          const [nv] = await tx
            .insert(schema.productVariants)
            .values({ productId, sizeMl: v.sizeMl, sku, price: v.price, compareAtPrice: v.compareAtPrice, stock: v.stock, lowStockThreshold: v.lowStockThreshold })
            .returning();
          await tx.insert(schema.priceHistory).values({
            variantId: nv.id,
            newPrice: v.price,
            newCompareAt: v.compareAtPrice,
            reason: "Initial price",
            changedBy: user.email,
          });
        }
      }

      // Images: removals, cover choice, new uploads
      const removeIds = fd.getAll("img_remove").map(Number);
      if (removeIds.length) {
        const gone = await tx
          .delete(schema.productImages)
          .where(and(eq(schema.productImages.productId, productId), inArray(schema.productImages.id, removeIds)))
          .returning();
        for (const g of gone) await deleteImage(g.url);
      }
      const order = fd.getAll("img_id").map(Number).filter((x) => !removeIds.includes(x));
      const cover = Number(fd.get("img_cover") || 0);
      const sorted = cover && order.includes(cover) ? [cover, ...order.filter((x) => x !== cover)] : order;
      for (const [i, imgId] of sorted.entries()) {
        await tx
          .update(schema.productImages)
          .set({ sort: i })
          .where(and(eq(schema.productImages.id, imgId), eq(schema.productImages.productId, productId)));
      }
      if (uploaded.length) {
        await tx.insert(schema.productImages).values(
          uploaded.map((url, i) => ({ productId, url, alt: `${brand.name} ${d.name}`, sort: sorted.length + i })),
        );
      }

      // Collections
      const cols = fd.getAll("collections").map(Number).filter(Boolean);
      await tx.delete(schema.productCollections).where(eq(schema.productCollections.productId, productId));
      if (cols.length) await tx.insert(schema.productCollections).values(cols.map((c) => ({ productId, collectionId: c })));
    });
  } catch (e) {
    return { error: (e as Error).message || "Could not save product." };
  }

  await audit(user, id ? "product_updated" : "product_created", "product", id ?? createdId, { name: d.name });
  revalidatePath("/", "layout");
  if (createdId) redirect(`/admin/products/${createdId}?created=1`);
  return { ok: "Product saved. The storefront has been updated.", at: Date.now() };
}

export async function toggleProductFlagAction(fd: FormData) {
  const user = await assertAdmin("products");
  const id = Number(fd.get("id"));
  const flag = String(fd.get("flag"));
  const value = fd.get("value") === "1";
  const col = { isVisible: "isVisible", isBestseller: "isBestseller", isNewArrival: "isNewArrival" }[flag] as
    | "isVisible"
    | "isBestseller"
    | "isNewArrival"
    | undefined;
  if (!col || !id) return;
  const db = await getDb();
  await db.update(schema.products).set({ [col]: value, updatedAt: new Date() }).where(eq(schema.products.id, id));
  await audit(user, "product_flag", "product", id, { [col]: value });
  revalidatePath("/", "layout");
}

export async function deleteProductAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("products");
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (fd.get("confirm") !== "DELETE") return { error: "Type DELETE to confirm." };
  const id = Number(fd.get("id"));
  const db = await getDb();
  const product = await db.query.products.findFirst({ where: eq(schema.products.id, id), with: { images: true } });
  if (!product) return { error: "Product not found." };
  // Past orders keep their own copy of name, size and price, so history is preserved.
  await db.delete(schema.products).where(eq(schema.products.id, id));
  for (const img of product.images) await deleteImage(img.url);
  await audit(user, "product_deleted", "product", id, { name: product.name, slug: product.slug });
  revalidatePath("/", "layout");
  redirect("/admin/products?deleted=1");
}
