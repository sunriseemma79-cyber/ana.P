import { eq } from "drizzle-orm";
import { cache } from "react";
import { getDb, schema } from "@/db";
import { DEFAULT_POLICIES } from "./policies";

export type SiteSettings = {
  announcement: { enabled: boolean; text: string };
  hero: { eyebrow: string; headline: string; subtext: string; ctaLabel: string; ctaHref: string; imageUrl: string };
  collections: Record<"women" | "men" | "unisex", { title: string; blurb: string; imageUrl: string }>;
  offers: { title: string; subtitle: string; imageUrl: string };
  brandStory: { heading: string; text: string; imageUrl: string };
  newsletter: { heading: string; text: string };
  about: { heading: string; body: string };
  contact: { email: string; phone: string; whatsapp: string; address: string; hours: string };
  social: { instagram: string; facebook: string; tiktok: string; x: string };
  shipping: { flatFee: number; freeThreshold: number; note: string };
  policies: Record<PolicyKey, string>;
  seo: SeoSettings;
  watermark: WatermarkSettings;
  invoice: { businessName: string; kraPin: string; vatRegistered: boolean; footer: string };
};

/** Brand mark drawn on uploaded product photos. */
export type WatermarkSettings = {
  enabled: boolean;
  text: string;
  position: "bottom-right" | "bottom-left" | "top-right" | "top-left" | "center";
  style: "light" | "dark";
  /** 10–100 */
  opacity: number;
  size: "small" | "medium" | "large";
};

export const POLICY_KEYS = ["shipping", "returns", "refunds", "privacy", "cookies", "terms"] as const;
export type PolicyKey = (typeof POLICY_KEYS)[number];
export const POLICY_TITLES: Record<PolicyKey, string> = {
  shipping: "Delivery & shipping policy",
  returns: "Returns & exchanges policy",
  refunds: "Refund policy",
  privacy: "Privacy policy",
  cookies: "Cookie policy",
  terms: "Terms & conditions",
};

export type SeoSettings = {
  /** Title shown in Google for the homepage. */
  homeTitle: string;
  /** Added after every other page title, e.g. "Shop all fragrances · Anné". */
  titleSuffix: string;
  /** Default description used where a page has none of its own. */
  metaDescription: string;
  keywords: string;
  /** Image shown when a link is shared on WhatsApp, Facebook, X, etc. */
  shareImageUrl: string;
  googleVerification: string;
  bingVerification: string;
  googleAnalyticsId: string;
  /** When false, search engines are asked not to list the site. */
  allowIndexing: boolean;
  /** Google Business Profile / Google Maps listing. */
  googleBusinessUrl: string;
  googleReviewUrl: string;
  /** schema.org opening hours, e.g. "Mo-Sa 09:00-19:00". */
  openingHours: string;
  priceRange: string;
  /** Meta (Facebook / Instagram). */
  metaPixelId: string;
  facebookDomainVerification: string;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  invoice: {
    businessName: "Anné",
    kraPin: "",
    vatRegistered: false,
    footer: "Thank you for shopping with Anné. Questions about this invoice? Reply on WhatsApp or email us and quote the invoice number.",
  },
  watermark: { enabled: true, text: "Anné", position: "bottom-right", style: "light", opacity: 85, size: "medium" },
  seo: {
    homeTitle: "Anné — Luxury Fragrance Boutique in Kenya",
    titleSuffix: "Anné",
    metaDescription:
      "Discover authentic designer and niche perfumes at Anné. Find your signature scent with delivery across Kenya and secure M-Pesa and card payments.",
    keywords: "perfume Kenya, perfumes Nairobi, designer fragrances, niche perfume, buy perfume online Kenya",
    shareImageUrl: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539",
    googleVerification: "",
    bingVerification: "",
    googleAnalyticsId: "",
    allowIndexing: true,
    googleBusinessUrl: "",
    googleReviewUrl: "",
    openingHours: "Mo-Sa 09:00-19:00",
    priceRange: "KES 5,000 – 40,000",
    metaPixelId: "",
    facebookDomainVerification: "",
  },
  announcement: { enabled: true, text: "Complimentary delivery within Nairobi on orders over KES 15,000" },
  hero: {
    eyebrow: "The Anné Edit",
    headline: "Find Your Signature Scent.",
    subtext:
      "Discover fragrances that express your personality, elevate your presence, and leave a lasting impression.",
    ctaLabel: "Shop Now",
    ctaHref: "/shop",
    imageUrl: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539",
  },
  collections: {
    women: {
      title: "Women's Fragrances",
      blurb: "Luminous florals, soft musks and modern classics.",
      imageUrl: "https://images.unsplash.com/photo-1595425970377-c9703cf48b6d",
    },
    men: {
      title: "Men's Fragrances",
      blurb: "Woods, spice and fresh aromatics with quiet confidence.",
      imageUrl: "https://images.unsplash.com/photo-1610461888750-10bfc601b874",
    },
    unisex: {
      title: "Unisex Fragrances",
      blurb: "Niche signatures designed to be shared.",
      imageUrl: "https://images.unsplash.com/photo-1664198874730-86cd91c757b7",
    },
  },
  offers: {
    title: "Beautiful Scents. Better Prices.",
    subtitle: "Limited-time prices on fragrances we love. While stocks last.",
    imageUrl: "https://images.unsplash.com/photo-1588405748880-12d1d2a59f75",
  },
  brandStory: {
    heading: "More than a scent",
    text: "At Anné, we believe fragrance is more than a scent. It is an expression of identity, a memory, and a statement that stays with you.",
    imageUrl: "https://images.unsplash.com/photo-1615634260167-c8cdede054de",
  },
  newsletter: {
    heading: "Stay in the Scent.",
    text: "New arrivals, exclusive offers and fragrance notes — delivered to your inbox, never more than twice a month.",
  },
  about: {
    heading: "About Anné",
    body: "Anné is a modern fragrance house and boutique, curating authentic designer and niche perfumes for people who treat scent as part of who they are.\n\nEvery bottle we sell is sourced through authorised distributors and stored away from heat and light, so it reaches you exactly as the perfumer intended.\n\nWhether you are searching for your first signature scent or adding to a well-loved wardrobe, our team is here to help you choose with confidence.",
  },
  contact: {
    email: "hello@anne.example",
    phone: "+254 700 000 000",
    whatsapp: "+254 700 000 000",
    address: "Westlands, Nairobi, Kenya",
    hours: "Mon – Sat, 9:00 – 19:00",
  },
  social: {
    instagram: "https://instagram.com/",
    facebook: "https://facebook.com/",
    tiktok: "https://tiktok.com/",
    x: "",
  },
  shipping: {
    flatFee: 350,
    freeThreshold: 15000,
    note: "Nairobi deliveries arrive within 1–2 business days. Other counties within 2–4 business days.",
  },
  policies: DEFAULT_POLICIES,
};

function merge<T>(base: T, over: unknown): T {
  if (!over || typeof over !== "object" || Array.isArray(over)) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over as Record<string, unknown>)) {
    const b = (base as Record<string, unknown>)[k];
    out[k] = b && typeof b === "object" && !Array.isArray(b) ? merge(b, v) : v ?? b;
  }
  return out as T;
}

export const getSettings = cache(async (): Promise<SiteSettings> => {
  const db = await getDb();
  const row = await db.query.siteSettings.findFirst({ where: eq(schema.siteSettings.key, "site") });
  return merge(DEFAULT_SETTINGS, row?.value);
});

export async function saveSettings(value: SiteSettings) {
  const db = await getDb();
  await db
    .insert(schema.siteSettings)
    .values({ key: "site", value, updatedAt: new Date() })
    .onConflictDoUpdate({ target: schema.siteSettings.key, set: { value, updatedAt: new Date() } });
}
