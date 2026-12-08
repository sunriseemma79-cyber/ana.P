import type { SiteSettings } from "./settings";

/** Public base address of the site, without a trailing slash. */
export function siteUrl() {
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function absoluteUrl(path: string) {
  return /^https?:\/\//.test(path) ? path : `${siteUrl()}${path.startsWith("/") ? "" : "/"}${path}`;
}

/** schema.org data for Google: the shop as a local business, plus site search. */
export function storeJsonLd(s: SiteSettings) {
  const base = siteUrl();
  const sameAs = [s.social.instagram, s.social.facebook, s.social.tiktok, s.social.x, s.seo.googleBusinessUrl].filter(
    (u) => u && !/^https:\/\/(www\.)?(instagram|facebook|tiktok)\.com\/?$/.test(u),
  );
  const [locality = "", country = "Kenya"] = (() => {
    const parts = s.contact.address.split(",").map((x) => x.trim()).filter(Boolean);
    return [parts.length > 1 ? parts[parts.length - 2] : parts[0], parts.length > 1 ? parts[parts.length - 1] : "Kenya"];
  })();
  const business = {
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": `${base}/#store`,
    name: "Anné",
    description: s.seo.metaDescription,
    url: base,
    logo: absoluteUrl("/icon.svg"),
    image: absoluteUrl(s.seo.shareImageUrl),
    telephone: s.contact.phone || undefined,
    email: s.contact.email || undefined,
    priceRange: s.seo.priceRange || undefined,
    currenciesAccepted: "KES",
    paymentAccepted: "M-Pesa, Credit Card, Debit Card, Cash",
    address: {
      "@type": "PostalAddress",
      streetAddress: s.contact.address,
      addressLocality: locality,
      addressCountry: /kenya/i.test(country) ? "KE" : country,
    },
    openingHours: s.seo.openingHours ? s.seo.openingHours.split(/[;\n]/).map((x) => x.trim()).filter(Boolean) : undefined,
    hasMap: s.seo.googleBusinessUrl || undefined,
    sameAs: sameAs.length ? sameAs : undefined,
  };
  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${base}/#website`,
    name: "Anné",
    url: base,
    publisher: { "@id": `${base}/#store` },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${base}/shop?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
  return [business, website];
}

/** Serialise JSON-LD safely for a <script> tag. */
export function jsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
