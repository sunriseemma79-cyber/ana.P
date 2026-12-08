import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { absoluteUrl, jsonLd as toJsonLd } from "@/lib/seo";
import { getProductBySlug, getRelated } from "@/lib/catalog";
import { ProductGallery } from "@/components/store/ProductGallery";
import { ProductPurchase } from "@/components/store/ProductPurchase";
import { ProductGrid } from "@/components/store/ProductCard";
import { GENDER_LABEL } from "@/lib/utils";

type P = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return { title: "Fragrance not found" };
  const title = p.seoTitle || `${p.brand.name} ${p.name}`;
  const description = (p.seoDescription || p.shortDescription || p.description).slice(0, 300);
  const images = p.images[0] ? [{ url: p.images[0].url, alt: p.images[0].alt }] : [];
  return {
    title,
    description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { type: "website", title, description, url: `/product/${p.slug}`, images },
    twitter: { card: "summary_large_image", title, description, images: images.map((i) => i.url) },
  };
}

export default async function ProductPage({ params }: { params: P }) {
  const p = await getProductBySlug((await params).slug);
  if (!p) notFound();
  const related = await getRelated(p);
  const title = `${p.brand.name} ${p.name}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: title,
    brand: { "@type": "Brand", name: p.brand.name },
    description: p.description || p.shortDescription,
    image: p.images.map((i) => absoluteUrl(i.url)),
    url: absoluteUrl(`/product/${p.slug}`),
    category: `${GENDER_LABEL[p.gender] ?? "Fragrance"} > ${p.family}`,
    offers: p.variants.map((v) => ({
      "@type": "Offer",
      sku: v.sku,
      url: absoluteUrl(`/product/${p.slug}`),
      priceCurrency: "KES",
      price: v.price,
      itemCondition: "https://schema.org/NewCondition",
      availability: v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: "Anné" },
    })),
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Shop", item: absoluteUrl("/shop") },
      { "@type": "ListItem", position: 3, name: title, item: absoluteUrl(`/product/${p.slug}`) },
    ],
  };
  const notes = [
    { label: "Top notes", items: p.notesTop, hint: "The first impression" },
    { label: "Heart notes", items: p.notesMiddle, hint: "The character" },
    { label: "Base notes", items: p.notesBase, hint: "The lasting trail" },
  ].filter((n) => n.items.length);

  return (
    <div className="container-x pt-8 lg:pt-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd([jsonLd, breadcrumbLd]) }} />
      <nav aria-label="Breadcrumb" className="text-[12px] text-muted">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="mx-1.5">/</span>
        <Link href={`/shop?gender=${p.gender}`} className="hover:text-ink">{GENDER_LABEL[p.gender]}</Link>
        <span className="mx-1.5">/</span>
        <span className="text-ink">{p.name}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-16">
        <ProductGallery images={p.images} name={title} />
        <div className="lg:py-4">
          <Link href={`/shop?brand=${p.brand.slug}`} className="eyebrow hover:text-ink">{p.brand.name}</Link>
          <h1 className="mt-3 font-serif text-4xl sm:text-5xl leading-tight">{p.name}</h1>
          <p className="mt-3 text-[14px] text-muted">
            {p.concentration} · {p.family} · {GENDER_LABEL[p.gender].replace(" Fragrances", "")}
          </p>
          <p className="mt-6 text-[16px] leading-relaxed text-[#4a4a4a]">{p.shortDescription}</p>
          <div className="mt-8 border-t border-line pt-8">
            <ProductPurchase variants={p.variants} title={title} initialVariantId={p.display?.id} />
          </div>

          <div className="mt-12 border-t border-line pt-8">
            <h2 className="eyebrow text-ink">Description</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#4a4a4a]">{p.description}</p>
          </div>
          {notes.length ? (
            <div className="mt-10 border-t border-line pt-8">
              <h2 className="eyebrow text-ink">Fragrance notes</h2>
              <dl className="mt-6 grid gap-6 sm:grid-cols-3">
                {notes.map((n) => (
                  <div key={n.label} className="bg-mist p-5">
                    <dt className="font-serif text-lg">{n.label}</dt>
                    <dd className="mt-1 text-[11px] uppercase tracking-[0.14em] text-muted">{n.hint}</dd>
                    <dd className="mt-3 text-[14px] leading-relaxed">{n.items.join(", ")}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
        </div>
      </div>

      {related.length ? (
        <section className="mt-24" aria-labelledby="related-heading">
          <p className="eyebrow">You may also like</p>
          <h2 id="related-heading" className="mt-3 mb-10 font-serif text-3xl sm:text-4xl">Related fragrances</h2>
          <ProductGrid items={related} />
        </section>
      ) : null}
    </div>
  );
}
