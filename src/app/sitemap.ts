import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { POLICY_KEYS } from "@/lib/settings";
import { siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const products = await getCatalog();
  const pages = ["", "/shop", "/shop?gender=women", "/shop?gender=men", "/shop?gender=unisex", "/offers", "/about", "/contact", ...POLICY_KEYS.map((k) => `/policies/${k}`)];
  return [
    ...pages.map((p) => ({ url: base + p, changeFrequency: "daily" as const })),
    ...products.map((p) => ({ url: `${base}/product/${p.slug}`, lastModified: p.updatedAt, priority: 0.8, changeFrequency: "weekly" as const })),
  ];
}
