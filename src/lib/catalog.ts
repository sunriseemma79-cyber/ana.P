import "server-only";
import { cache } from "react";
import { eq, asc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { isPromoLive, priceVariant, type PricedVariant, type PromoLite } from "@/lib/pricing";
import { runMaintenance } from "@/lib/maintenance";

export type CatalogProduct = {
  id: number;
  slug: string;
  name: string;
  brand: { id: number; name: string; slug: string };
  gender: "women" | "men" | "unisex";
  family: string;
  concentration: string;
  shortDescription: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  updatedAt: Date;
  notesTop: string[];
  notesMiddle: string[];
  notesBase: string[];
  isBestseller: boolean;
  isNewArrival: boolean;
  salesCount: number;
  createdAt: Date;
  images: { url: string; alt: string }[];
  variants: PricedVariant[];
  /** Variant displayed on product cards */
  display: PricedVariant | null;
  collectionIds: number[];
  promotionIds: number[];
  onSale: boolean;
  inStock: boolean;
};

export type ProductCardData = Pick<
  CatalogProduct,
  "id" | "slug" | "name" | "brand" | "images" | "display" | "onSale" | "inStock" | "isNewArrival"
>;

export function toCard(p: CatalogProduct): ProductCardData {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    images: p.images.slice(0, 2),
    display: p.display,
    onSale: p.onSale,
    inStock: p.inStock,
    isNewArrival: p.isNewArrival,
  };
}

/** Load every visible product with live prices. Cached per request. */
export const getCatalog = cache(async (): Promise<CatalogProduct[]> => {
  await runMaintenance();
  const db = await getDb();
  const now = new Date();
  const rows = await db.query.products.findMany({
    where: eq(schema.products.isVisible, true),
    with: {
      brand: true,
      images: { orderBy: [asc(schema.productImages.sort), asc(schema.productImages.id)] },
      variants: { orderBy: [asc(schema.productVariants.sizeMl)] },
      collections: true,
      promotions: { with: { promotion: true } },
    },
  });
  return rows.map((p) => {
    const livePromos: PromoLite[] = p.promotions
      .map((pp) => pp.promotion)
      .filter((pr) => isPromoLive(pr, now))
      .map((pr) => ({ id: pr.id, name: pr.name, discountType: pr.discountType, value: pr.value }));
    const variants = p.variants.map((v) => priceVariant(v, livePromos));
    const display = variants.find((v) => v.stock > 0) ?? variants[0] ?? null;
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      brand: { id: p.brand.id, name: p.brand.name, slug: p.brand.slug },
      gender: p.gender,
      family: p.family,
      concentration: p.concentration,
      shortDescription: p.shortDescription,
      description: p.description,
      seoTitle: p.seoTitle,
      seoDescription: p.seoDescription,
      updatedAt: p.updatedAt,
      notesTop: p.notesTop,
      notesMiddle: p.notesMiddle,
      notesBase: p.notesBase,
      isBestseller: p.isBestseller,
      isNewArrival: p.isNewArrival,
      salesCount: p.salesCount,
      createdAt: p.createdAt,
      images: p.images.map((i) => ({ url: i.url, alt: i.alt || `${p.brand.name} ${p.name}` })),
      variants,
      display,
      collectionIds: p.collections.map((c) => c.collectionId),
      promotionIds: livePromos.map((x) => x.id),
      onSale: variants.some((v) => v.originalPrice !== null),
      inStock: variants.some((v) => v.stock > 0),
    };
  });
});

export type ShopQuery = {
  q?: string;
  gender?: string;
  brand?: string[];
  family?: string[];
  collection?: string;
  min?: number;
  max?: number;
  sale?: boolean;
  sort?: string;
  page?: number;
};

export const PAGE_SIZE = 12;

export async function queryCatalog(query: ShopQuery) {
  const all = await getCatalog();
  const db = await getDb();
  let collectionId: number | null = null;
  if (query.collection) {
    const c = await db.query.collections.findFirst({ where: eq(schema.collections.slug, query.collection) });
    collectionId = c?.id ?? -1;
  }
  const q = query.q?.trim().toLowerCase();
  let list = all.filter((p) => {
    if (query.gender && p.gender !== query.gender) return false;
    if (query.brand?.length && !query.brand.includes(p.brand.slug)) return false;
    if (query.family?.length && !query.family.includes(p.family)) return false;
    if (collectionId !== null && !p.collectionIds.includes(collectionId)) return false;
    if (query.sale && !p.onSale) return false;
    const price = p.display?.price ?? 0;
    if (query.min != null && price < query.min) return false;
    if (query.max != null && price > query.max) return false;
    if (q) {
      const hay = [p.name, p.brand.name, p.family, p.gender, ...p.notesTop, ...p.notesMiddle, ...p.notesBase]
        .join(" ")
        .toLowerCase();
      if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  const price = (p: CatalogProduct) => p.display?.price ?? 0;
  switch (query.sort) {
    case "price-asc":
      list = list.sort((a, b) => price(a) - price(b));
      break;
    case "price-desc":
      list = list.sort((a, b) => price(b) - price(a));
      break;
    case "newest":
      list = list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      break;
    case "popular":
      list = list.sort((a, b) => b.salesCount - a.salesCount);
      break;
    default:
      list = list.sort(
        (a, b) =>
          Number(b.inStock) - Number(a.inStock) ||
          Number(b.isBestseller) - Number(a.isBestseller) ||
          b.salesCount - a.salesCount,
      );
  }
  const page = Math.max(1, query.page ?? 1);
  const total = list.length;
  return {
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    items: list.slice(0, page * PAGE_SIZE).map(toCard), // "load more" keeps earlier pages visible
  };
}

export async function getFacets() {
  const all = await getCatalog();
  const brandMap = new Map<string, { slug: string; name: string; count: number }>();
  const famMap = new Map<string, number>();
  let maxPrice = 0;
  for (const p of all) {
    const b = brandMap.get(p.brand.slug) ?? { slug: p.brand.slug, name: p.brand.name, count: 0 };
    b.count++;
    brandMap.set(p.brand.slug, b);
    famMap.set(p.family, (famMap.get(p.family) ?? 0) + 1);
    maxPrice = Math.max(maxPrice, p.display?.price ?? 0);
  }
  return {
    brands: [...brandMap.values()].sort((a, b) => a.name.localeCompare(b.name)),
    families: [...famMap.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name)),
    maxPrice,
  };
}

export async function getProductBySlug(slug: string) {
  const all = await getCatalog();
  return all.find((p) => p.slug === slug) ?? null;
}

export async function getRelated(p: CatalogProduct, n = 4) {
  const all = await getCatalog();
  return all
    .filter((x) => x.id !== p.id && x.inStock)
    .map((x) => ({
      x,
      score: (x.gender === p.gender ? 2 : 0) + (x.family === p.family ? 3 : 0) + (x.brand.id === p.brand.id ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score || b.x.salesCount - a.x.salesCount)
    .slice(0, n)
    .map((r) => toCard(r.x));
}

export async function getHomeData() {
  const all = await getCatalog();
  const bestsellers = all
    .filter((p) => p.isBestseller)
    .sort((a, b) => b.salesCount - a.salesCount)
    .slice(0, 8);
  const newArrivals = [...all]
    .filter((p) => p.isNewArrival)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 8);
  const latest = newArrivals.length
    ? newArrivals
    : [...all].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 4);
  const offers = await getActiveOffers();
  return { bestsellers: bestsellers.map(toCard), newArrivals: latest.map(toCard), offers };
}

/** Live, featured promotions with their on-sale products. Expired campaigns drop out automatically. */
export async function getActiveOffers(onlyFeatured = true) {
  const db = await getDb();
  const all = await getCatalog();
  const promos = await db.query.promotions.findMany({ with: { products: true } });
  const now = new Date();
  return promos
    .filter((p) => isPromoLive(p, now) && (!onlyFeatured || p.isFeatured))
    .sort((a, b) => (a.endsAt?.getTime() ?? Infinity) - (b.endsAt?.getTime() ?? Infinity))
    .map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      discountType: p.discountType,
      value: p.value,
      endsAt: p.endsAt,
      products: all
        .filter((x) => p.products.some((pp) => pp.productId === x.id) && x.inStock)
        .map(toCard),
    }));
}

export async function getSaleProducts() {
  const all = await getCatalog();
  return all.filter((p) => p.onSale && p.inStock).map(toCard);
}
