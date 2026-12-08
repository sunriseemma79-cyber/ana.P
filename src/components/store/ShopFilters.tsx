"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Facets = {
  brands: { slug: string; name: string; count: number }[];
  families: { name: string; count: number }[];
  collections: { slug: string; name: string }[];
  maxPrice: number;
};

const SORTS = [
  { v: "", l: "Featured" },
  { v: "newest", l: "Newest" },
  { v: "popular", l: "Most popular" },
  { v: "price-asc", l: "Price: low to high" },
  { v: "price-desc", l: "Price: high to low" },
];

const PRICE_BANDS = [
  { l: "Under KES 10,000", min: "", max: "10000" },
  { l: "KES 10,000 – 20,000", min: "10000", max: "20000" },
  { l: "KES 20,000 – 30,000", min: "20000", max: "30000" },
  { l: "Over KES 30,000", min: "30000", max: "" },
];

export function SortSelect() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  return (
    <label className="flex items-center gap-3 text-[13px]">
      <span className="text-muted hidden sm:inline">Sort by</span>
      <select
        className={cn("h-10 border border-line bg-white px-3 pr-8 text-[13px]", pending && "opacity-60")}
        value={params.get("sort") ?? ""}
        onChange={(e) => {
          const p = new URLSearchParams(params);
          if (e.target.value) p.set("sort", e.target.value);
          else p.delete("sort");
          p.delete("page");
          start(() => router.push(`${pathname}?${p}`, { scroll: false }));
        }}
        aria-label="Sort products"
      >
        {SORTS.map((s) => (
          <option key={s.v} value={s.v}>
            {s.l}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ShopFilters({ facets }: { facets: Facets }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(params.get("q") ?? "");
  useEffect(() => setQ(params.get("q") ?? ""), [params]);

  const update = (fn: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(params);
    fn(p);
    p.delete("page");
    start(() => router.push(`${pathname}?${p}`, { scroll: false }));
  };
  const toggleMulti = (key: string, value: string) =>
    update((p) => {
      const cur = p.getAll(key);
      p.delete(key);
      (cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value]).forEach((v) => p.append(key, v));
    });
  const setOne = (key: string, value: string | null) => update((p) => (value ? p.set(key, value) : p.delete(key)));
  const activeCount = ["gender", "brand", "family", "min", "max", "sale", "collection", "q"].reduce(
    (n, k) => n + params.getAll(k).length,
    0,
  );

  const panel = (
    <div className={cn("space-y-9 transition-opacity", pending && "opacity-60")}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setOne("q", q.trim() || null);
        }}
      >
        <label className="label" htmlFor="shop-q">Search</label>
        <div className="flex">
          <input id="shop-q" className="input h-11" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, brand or note" />
          <button className="btn-dark h-11 px-4 text-[11px]">Go</button>
        </div>
      </form>

      <fieldset>
        <legend className="label">Category</legend>
        <div className="flex flex-wrap gap-2">
          {[
            ["", "All"],
            ["women", "Women"],
            ["men", "Men"],
            ["unisex", "Unisex"],
          ].map(([v, l]) => {
            const active = (params.get("gender") ?? "") === v;
            return (
              <button
                key={v}
                type="button"
                onClick={() => setOne("gender", v || null)}
                aria-pressed={active}
                className={cn("h-9 px-4 border text-[13px] transition-colors", active ? "border-ink bg-ink text-white" : "border-line hover:border-ink")}
              >
                {l}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Offers</legend>
        <label className="flex items-center gap-3 text-[14px] cursor-pointer">
          <input type="checkbox" className="h-4 w-4 accent-[#f28c45]" checked={params.get("sale") === "1"} onChange={(e) => setOne("sale", e.target.checked ? "1" : null)} />
          On sale only
        </label>
      </fieldset>

      <fieldset>
        <legend className="label">Price</legend>
        <div className="space-y-2.5">
          {PRICE_BANDS.map((b) => {
            const active = (params.get("min") ?? "") === b.min && (params.get("max") ?? "") === b.max;
            return (
              <label key={b.l} className="flex items-center gap-3 text-[14px] cursor-pointer">
                <input
                  type="radio"
                  name="price"
                  className="h-4 w-4 accent-[#f28c45]"
                  checked={active}
                  onChange={() =>
                    update((p) => {
                      b.min ? p.set("min", b.min) : p.delete("min");
                      b.max ? p.set("max", b.max) : p.delete("max");
                    })
                  }
                />
                {b.l}
              </label>
            );
          })}
          {params.get("min") || params.get("max") ? (
            <button type="button" className="text-[12px] underline text-muted" onClick={() => update((p) => { p.delete("min"); p.delete("max"); })}>
              Any price
            </button>
          ) : null}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Brand</legend>
        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
          {facets.brands.map((b) => (
            <label key={b.slug} className="flex items-center gap-3 text-[14px] cursor-pointer">
              <input type="checkbox" className="h-4 w-4 accent-[#f28c45]" checked={params.getAll("brand").includes(b.slug)} onChange={() => toggleMulti("brand", b.slug)} />
              <span className="flex-1">{b.name}</span>
              <span className="text-[12px] text-muted">{b.count}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Fragrance family</legend>
        <div className="space-y-2.5">
          {facets.families.map((f) => (
            <label key={f.name} className="flex items-center gap-3 text-[14px] cursor-pointer">
              <input type="checkbox" className="h-4 w-4 accent-[#f28c45]" checked={params.getAll("family").includes(f.name)} onChange={() => toggleMulti("family", f.name)} />
              <span className="flex-1">{f.name}</span>
              <span className="text-[12px] text-muted">{f.count}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {facets.collections.length ? (
        <fieldset>
          <legend className="label">Collections</legend>
          <div className="space-y-2.5">
            {facets.collections.map((c) => (
              <label key={c.slug} className="flex items-center gap-3 text-[14px] cursor-pointer">
                <input
                  type="radio"
                  name="collection"
                  className="h-4 w-4 accent-[#f28c45]"
                  checked={params.get("collection") === c.slug}
                  onChange={() => setOne("collection", c.slug)}
                />
                {c.name}
              </label>
            ))}
            {params.get("collection") ? (
              <button type="button" className="text-[12px] underline text-muted" onClick={() => setOne("collection", null)}>
                All collections
              </button>
            ) : null}
          </div>
        </fieldset>
      ) : null}

      {activeCount ? (
        <button type="button" className="btn-outline w-full h-11" onClick={() => start(() => router.push(pathname, { scroll: false }))}>
          Clear all filters
        </button>
      ) : null}
    </div>
  );

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="lg:hidden btn-outline h-10 px-4 text-[11px]">
        <SlidersHorizontal size={14} /> Filters {activeCount ? `(${activeCount})` : ""}
      </button>
      <aside className="hidden lg:block" aria-label="Filters">
        {panel}
      </aside>
      {open ? (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-[90%] max-w-sm bg-white flex flex-col" role="dialog" aria-label="Filters">
            <div className="flex items-center justify-between h-16 px-5 border-b border-line">
              <p className="font-serif text-xl">Filters</p>
              <button aria-label="Close filters" onClick={() => setOpen(false)} className="p-2 -mr-2">
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{panel}</div>
            <div className="p-5 border-t border-line">
              <button className="btn-primary w-full" onClick={() => setOpen(false)}>
                Show results
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
