import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getHomeData } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { ProductGrid } from "@/components/store/ProductCard";
import { NewsletterForm } from "@/components/store/NewsletterForm";
import { formatDate } from "@/lib/utils";
import { storeJsonLd, jsonLd } from "@/lib/seo";

export const metadata: Metadata = { alternates: { canonical: "/" } };

function SectionHeading({ eyebrow, title, href, linkLabel }: { eyebrow: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-10 flex items-end justify-between gap-6">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-3 font-serif text-3xl sm:text-4xl">{title}</h2>
      </div>
      {href ? (
        <Link href={href} className="link-underline hidden sm:inline-flex shrink-0">
          {linkLabel}
        </Link>
      ) : null}
    </div>
  );
}

export default async function HomePage() {
  const [s, data] = await Promise.all([getSettings(), getHomeData()]);
  const offerProducts = data.offers.flatMap((o) => o.products);
  const uniqueOffer = [...new Map(offerProducts.map((p) => [p.id, p])).values()].slice(0, 4);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(storeJsonLd(s)) }} />
      {/* Hero */}
      <section className="container-x pt-6 lg:pt-10">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="order-2 lg:order-1 lg:col-span-5 lg:pr-6 pb-6">
            <p className="eyebrow">{s.hero.eyebrow}</p>
            <h1 className="mt-5 font-serif text-[44px] leading-[1.05] sm:text-6xl lg:text-[68px]">{s.hero.headline}</h1>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-[#555]">{s.hero.subtext}</p>
            <div className="mt-9 flex flex-wrap items-center gap-6">
              <Link href={s.hero.ctaHref || "/shop"} className="btn-primary px-10">
                {s.hero.ctaLabel || "Shop now"}
              </Link>
              <Link href="/offers" className="link-underline">
                View offers
              </Link>
            </div>
          </div>
          <div className="order-1 lg:order-2 lg:col-span-7">
            <div className="relative aspect-[4/5] sm:aspect-[5/4] lg:aspect-[6/5] overflow-hidden bg-mist">
              <Image
                src={s.hero.imageUrl}
                alt="A bottle of perfume photographed among soft roses"
                fill
                priority
                sizes="(min-width:1024px) 58vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Featured collections */}
      <section className="container-x mt-24 lg:mt-32" aria-labelledby="collections-heading">
        <div className="mb-10 text-center">
          <p className="eyebrow">Featured collections</p>
          <h2 id="collections-heading" className="mt-3 font-serif text-3xl sm:text-4xl">
            Shop by fragrance wardrobe
          </h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {(["women", "men", "unisex"] as const).map((g) => {
            const c = s.collections[g];
            return (
              <Link key={g} href={`/shop?gender=${g}`} className="group block">
                <div className="relative aspect-[4/5] overflow-hidden bg-mist">
                  <Image
                    src={c.imageUrl}
                    alt={c.title}
                    fill
                    sizes="(min-width:768px) 33vw, 100vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="pt-5">
                  <h3 className="font-serif text-2xl">{c.title}</h3>
                  <p className="mt-2 text-[14px] text-muted">{c.blurb}</p>
                  <span className="mt-4 inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.18em] group-hover:text-orange-dark">
                    Shop collection <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Bestsellers */}
      {data.bestsellers.length ? (
        <section className="container-x mt-24 lg:mt-32" aria-label="Bestsellers">
          <SectionHeading eyebrow="Most loved" title="Bestsellers" href="/shop?sort=popular" linkLabel="Shop all bestsellers" />
          <ProductGrid items={data.bestsellers} />
        </section>
      ) : null}

      {/* Special offers */}
      {data.offers.length ? (
        <section className="mt-24 lg:mt-32 bg-baby-light" aria-labelledby="offers-heading">
          <div className="container-x py-16 lg:py-24">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-end mb-12">
              <div className="lg:col-span-7">
                <p className="eyebrow text-ink/70">Special offers</p>
                <h2 id="offers-heading" className="mt-3 font-serif text-4xl sm:text-5xl leading-tight">
                  {s.offers.title}
                </h2>
                <p className="mt-4 max-w-lg text-[16px] text-[#4a4a4a]">{s.offers.subtitle}</p>
              </div>
              <div className="lg:col-span-5 flex flex-col gap-3">
                {data.offers.map((o) => (
                  <div key={o.id} className="flex items-center justify-between gap-4 bg-white px-5 py-4">
                    <div>
                      <p className="font-serif text-lg">{o.name}</p>
                      <p className="text-[13px] text-muted">{o.description}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-block bg-orange text-white text-[11px] font-semibold uppercase tracking-[0.12em] px-2.5 py-1">
                        {o.discountType === "percent" ? `${o.value}% off` : `KES ${o.value.toLocaleString("en-KE")} off`}
                      </span>
                      {o.endsAt ? <p className="mt-1 text-[11px] text-muted">Ends {formatDate(o.endsAt)}</p> : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <ProductGrid items={uniqueOffer} />
            <div className="mt-12 text-center">
              <Link href="/offers" className="btn-dark px-10">
                Shop all offers
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {/* New arrivals */}
      {data.newArrivals.length ? (
        <section className="container-x mt-24 lg:mt-32" aria-label="New arrivals">
          <SectionHeading eyebrow="Just landed" title="New arrivals" href="/shop?sort=newest" linkLabel="See what's new" />
          <ProductGrid items={data.newArrivals.slice(0, 4)} />
        </section>
      ) : null}

      {/* Brand story */}
      <section className="container-x mt-24 lg:mt-32" aria-labelledby="story-heading">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
          <div className="relative aspect-[4/3] overflow-hidden bg-mist">
            <Image src={s.brandStory.imageUrl} alt="Perfume bottles in warm light" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="max-w-lg">
            <p className="eyebrow">Our story</p>
            <h2 id="story-heading" className="mt-3 font-serif text-4xl sm:text-5xl leading-tight">
              {s.brandStory.heading}
            </h2>
            <p className="mt-6 font-serif text-xl leading-relaxed text-[#3a3a3a] italic">“{s.brandStory.text}”</p>
            <Link href="/about" className="link-underline mt-8 inline-block">
              About Anné
            </Link>
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="container-x mt-24 lg:mt-32" aria-labelledby="newsletter-heading">
        <div className="border border-line px-6 py-14 sm:px-14 text-center flex flex-col items-center">
          <p className="eyebrow">Newsletter</p>
          <h2 id="newsletter-heading" className="mt-3 font-serif text-4xl sm:text-5xl">
            {s.newsletter.heading}
          </h2>
          <p className="mt-4 max-w-md text-[15px] text-muted">{s.newsletter.text}</p>
          <div className="mt-8 w-full flex justify-center">
            <NewsletterForm />
          </div>
        </div>
      </section>
    </>
  );
}
