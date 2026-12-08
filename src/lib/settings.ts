import { eq } from "drizzle-orm";
import { cache } from "react";
import { getDb, schema } from "@/db";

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
  policies: { shipping: string; returns: string; privacy: string; terms: string };
};

export const DEFAULT_SETTINGS: SiteSettings = {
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
  policies: {
    shipping:
      "We deliver across Kenya. Orders placed before 2pm (Mon–Fri) are dispatched the same day.\n\nNairobi: 1–2 business days. Other counties: 2–4 business days.\n\nDelivery is free on orders above the free-delivery threshold shown at checkout; otherwise a flat delivery fee applies. You will receive a call or message from our rider before delivery.",
    returns:
      "For hygiene reasons, opened fragrances cannot be returned. Unopened products in their original sealed packaging may be returned within 7 days of delivery for a full refund or exchange.\n\nIf your order arrives damaged or incorrect, contact us within 48 hours with your order reference and a photo, and we will replace it at no cost.",
    privacy:
      "We collect only the information needed to process and deliver your order (name, email, phone number and delivery address) and, if you subscribe, your email for our newsletter.\n\nWe never sell your personal data. Payment details are handled directly by our payment providers (Safaricom M-Pesa and our card processor) and are never stored on our servers.\n\nYou may request access to, or deletion of, your personal data at any time by contacting us.",
    terms:
      "By placing an order with Anné you agree to these terms. All prices are in Kenyan Shillings (KES) and include VAT where applicable. Prices and promotions may change without notice, but the price confirmed at checkout is the price you pay.\n\nOrders are confirmed once payment is verified (or, for cash on delivery, once our team confirms the order by phone). We reserve the right to cancel orders in the event of pricing errors or stock unavailability, in which case any payment will be refunded in full.",
  },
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
