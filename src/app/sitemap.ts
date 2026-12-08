import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const products = await getCatalog();
  const pages = ["", "/shop", "/shop?gender=women", "/shop?gender=men", "/shop?gender=unisex", "/offers", "/about", "/contact"];
  return [
    ...pages.map((p) => ({ url: base + p, changeFrequency: "daily" as const })),
    ...products.map((p) => ({ url: `${base}/product/${p.slug}`, lastModified: p.createdAt, changeFrequency: "weekly" as const })),
  ];
}
