import Image from "next/image";
import Link from "next/link";
import type { ProductCardData } from "@/lib/catalog";
import { Price } from "./Price";
import { AddToCartButton } from "./AddToCartButton";

export function ProductCard({ p, priority }: { p: ProductCardData; priority?: boolean }) {
  const v = p.display;
  const img = p.images[0];
  const href = `/product/${p.slug}`;
  return (
    <article className="group flex flex-col">
      <Link href={href} className="relative block aspect-[4/5] overflow-hidden bg-mist" aria-label={`${p.brand.name} ${p.name}`}>
        {img ? (
          <Image
            src={img.url}
            alt={img.alt}
            fill
            priority={priority}
            sizes="(min-width:1024px) 25vw, (min-width:640px) 33vw, 50vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        ) : null}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {v && v.discountPercent > 0 ? (
            <span className="bg-orange text-white text-[10px] font-semibold uppercase tracking-[0.14em] px-2.5 py-1">
              Sale −{v.discountPercent}%
            </span>
          ) : null}
          {p.isNewArrival ? (
            <span className="bg-baby text-ink text-[10px] font-semibold uppercase tracking-[0.14em] px-2.5 py-1">New</span>
          ) : null}
          {!p.inStock ? (
            <span className="bg-white text-ink text-[10px] font-semibold uppercase tracking-[0.14em] px-2.5 py-1">Sold out</span>
          ) : null}
        </div>
      </Link>
      <div className="flex flex-1 flex-col pt-4">
        <p className="eyebrow">{p.brand.name}</p>
        <h3 className="mt-1.5 font-serif text-lg leading-snug">
          <Link href={href} className="hover:text-orange-dark transition-colors">
            {p.name}
          </Link>
        </h3>
        {v ? (
          <>
            <p className="mt-1 text-[13px] text-muted">{v.sizeMl}ml</p>
            <Price price={v.price} original={v.originalPrice} className="mt-2" />
          </>
        ) : null}
        <div className="mt-auto pt-4 grid grid-cols-2 gap-2">
          {v ? (
            <AddToCartButton
              compact
              variantId={v.id}
              disabled={v.stock <= 0}
              label={{ title: `${p.brand.name} ${p.name}`, detail: `${v.sizeMl}ml` }}
            />
          ) : null}
          <Link href={href} className="btn-outline h-10 px-4 text-[11px]">
            View
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ items, priorityCount = 0 }: { items: ProductCardData[]; priorityCount?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
      {items.map((p, i) => (
        <ProductCard key={p.id} p={p} priority={i < priorityCount} />
      ))}
    </div>
  );
}
