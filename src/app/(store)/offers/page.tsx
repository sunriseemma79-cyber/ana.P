import type { Metadata } from "next";
import Image from "next/image";
import { getActiveOffers, getSaleProducts } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { ProductGrid } from "@/components/store/ProductCard";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Special offers", description: "Beautiful scents, better prices — current fragrance offers at Anné." };

export default async function OffersPage() {
  const [s, offers, sale] = await Promise.all([getSettings(), getActiveOffers(false), getSaleProducts()]);
  return (
    <>
      <section className="bg-baby-light">
        <div className="container-x grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="eyebrow text-ink/70">Special offers</p>
            <h1 className="mt-4 font-serif text-5xl sm:text-6xl leading-[1.05]">{s.offers.title}</h1>
            <p className="mt-5 max-w-md text-[16px] text-[#4a4a4a]">{s.offers.subtitle}</p>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden">
            <Image src={s.offers.imageUrl} alt="Perfume bottle in warm light" fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
          </div>
        </div>
      </section>
      <div className="container-x">
        {offers.map((o) => (
          <section key={o.id} className="mt-20" aria-labelledby={`offer-${o.id}`}>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
              <div>
                <span className="inline-block bg-orange text-white text-[11px] font-semibold uppercase tracking-[0.12em] px-2.5 py-1">
                  {o.discountType === "percent" ? `${o.value}% off` : `KES ${o.value.toLocaleString("en-KE")} off`}
                </span>
                <h2 id={`offer-${o.id}`} className="mt-3 font-serif text-3xl">{o.name}</h2>
                <p className="mt-1 text-muted">{o.description}</p>
              </div>
              {o.endsAt ? <p className="text-[13px] text-muted">Ends {formatDate(o.endsAt)}</p> : null}
            </div>
            {o.products.length ? <ProductGrid items={o.products} /> : <p className="text-muted">All products in this offer are currently sold out.</p>}
          </section>
        ))}
        {(() => {
          const inOffers = new Set(offers.flatMap((o) => o.products.map((p) => p.id)));
          const others = sale.filter((p) => !inOffers.has(p.id));
          return others.length ? (
            <section className="mt-20" aria-labelledby="more-sale">
              <h2 id="more-sale" className="mb-8 font-serif text-3xl border-b border-line pb-5">More reduced prices</h2>
              <ProductGrid items={others} />
            </section>
          ) : null;
        })()}
        {!offers.length && !sale.length ? (
          <p className="py-24 text-center font-serif text-2xl">There are no active offers right now — check back soon.</p>
        ) : null}
      </div>
    </>
  );
}
