import type { Metadata } from "next";
import Link from "next/link";
import { getFacets, queryCatalog } from "@/lib/catalog";
import { getDb } from "@/db";
import { ProductGrid } from "@/components/store/ProductCard";
import { ShopFilters, SortSelect } from "@/components/store/ShopFilters";
import { GENDER_LABEL } from "@/lib/utils";

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const many = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const num = (v: string | undefined) => (v && /^\d+$/.test(v) ? Number(v) : undefined);

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  const g = one(sp.gender);
  const title = g && GENDER_LABEL[g] ? GENDER_LABEL[g] : one(sp.q) ? `Search: ${one(sp.q)}` : "Shop all fragrances";
  return { title, description: `${title} — authentic perfumes at Anné, delivered across Kenya.` };
}

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const gender = one(sp.gender);
  const query = {
    q: one(sp.q)?.slice(0, 100),
    gender: gender && ["men", "women", "unisex"].includes(gender) ? gender : undefined,
    brand: many(sp.brand),
    family: many(sp.family),
    collection: one(sp.collection),
    min: num(one(sp.min)),
    max: num(one(sp.max)),
    sale: one(sp.sale) === "1",
    sort: one(sp.sort),
    page: num(one(sp.page)) ?? 1,
  };
  const db = await getDb();
  const [result, facets, collections] = await Promise.all([
    queryCatalog(query),
    getFacets(),
    db.query.collections.findMany({ where: (c, { eq }) => eq(c.featured, true), orderBy: (c, { asc }) => [asc(c.sort)] }),
  ]);
  const title = query.gender ? GENDER_LABEL[query.gender] : query.sale ? "Special offers" : "Shop all";
  const nextParams = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) many(v).forEach((x) => nextParams.append(k, x));
  nextParams.set("page", String(result.page + 1));

  return (
    <div className="container-x pt-10 lg:pt-14">
      <nav aria-label="Breadcrumb" className="text-[12px] text-muted">
        <Link href="/" className="hover:text-ink">Home</Link> <span className="mx-1.5">/</span> <span className="text-ink">{title}</span>
      </nav>
      <div className="mt-4 mb-10 flex flex-col gap-2">
        <h1 className="font-serif text-4xl sm:text-5xl">{title}</h1>
        {query.q ? <p className="text-muted">Results for “{query.q}”</p> : null}
      </div>
      <div className="grid gap-10 lg:grid-cols-[240px_1fr] lg:gap-14">
        <div className="lg:sticky lg:top-28 lg:self-start lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:pr-2">
          <ShopFilters
            facets={{ ...facets, collections: collections.map((c) => ({ slug: c.slug, name: c.name })) }}
          />
        </div>
        <div>
          <div className="mb-6 flex items-center justify-between gap-4 border-b border-line pb-4">
            <p className="text-[13px] text-muted">
              {result.total} {result.total === 1 ? "fragrance" : "fragrances"}
            </p>
            <SortSelect />
          </div>
          {result.items.length ? (
            <ProductGrid items={result.items} priorityCount={4} />
          ) : (
            <div className="py-24 text-center">
              <p className="font-serif text-2xl">No fragrances match your selection.</p>
              <p className="mt-2 text-muted">Try removing a filter or searching for a different note.</p>
              <Link href="/shop" className="btn-outline mt-8">Clear filters</Link>
            </div>
          )}
          {result.page < result.pages ? (
            <div className="mt-14 flex flex-col items-center gap-3">
              <p className="text-[12px] text-muted">
                Showing {result.items.length} of {result.total}
              </p>
              <Link href={`/shop?${nextParams}`} scroll={false} className="btn-outline px-10">
                Load more
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
