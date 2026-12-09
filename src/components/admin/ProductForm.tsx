"use client";
import Image from "next/image";
import { useState } from "react";
import { Plus, Trash2, Star } from "lucide-react";
import { ActionForm, Field, Submit, type ActionState } from "./forms";
import { SeoSnippetEditor } from "./SeoSnippetEditor";
import { FAMILIES } from "@/lib/utils";

type Variant = { id: number | null; sizeMl: number | ""; sku: string; price: number | ""; compareAtPrice: number | null | ""; stock: number | ""; lowStockThreshold: number; key: string };
type Product = {
  id: number;
  name: string;
  slug: string;
  brandId: number;
  gender: "women" | "men" | "unisex";
  family: string;
  concentration: string;
  shortDescription: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  notesTop: string[];
  notesMiddle: string[];
  notesBase: string[];
  isVisible: boolean;
  isBestseller: boolean;
  isNewArrival: boolean;
  images: { id: number; url: string }[];
  variants: { id: number; sizeMl: number; sku: string; price: number; compareAtPrice: number | null; stock: number; lowStockThreshold: number }[];
  collectionIds: number[];
};

export function ProductForm({
  action,
  product,
  brands,
  collections,
  titleSuffix = "Anné",
  siteHost = "",
}: {
  action: (p: ActionState, fd: FormData) => Promise<ActionState>;
  product?: Product;
  brands: { id: number; name: string }[];
  collections: { id: number; name: string }[];
  titleSuffix?: string;
  siteHost?: string;
}) {
  const [variants, setVariants] = useState<Variant[]>(
    product?.variants.map((v) => ({ ...v, key: String(v.id) })) ?? [
      { id: null, sizeMl: 50, sku: "", price: "", compareAtPrice: "", stock: 0, lowStockThreshold: 5, key: "n1" },
    ],
  );
  const [newBrand, setNewBrand] = useState(false);
  const [cover, setCover] = useState<number | null>(product?.images[0]?.id ?? null);
  const [removed, setRemoved] = useState<number[]>([]);
  const families = Array.from(new Set([...(product ? [product.family] : []), ...FAMILIES]));

  return (
    <ActionForm action={action} className="grid gap-6 xl:grid-cols-[1fr_340px]">
      {product ? <input type="hidden" name="id" value={product.id} /> : null}
      <div className="space-y-6 min-w-0">
        <section className="bg-white border border-line p-6 space-y-5">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.12em]">Details</h2>
          <Field label="Perfume name">
            <input name="name" required defaultValue={product?.name} className="input" />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Brand">
              {newBrand ? (
                <input name="newBrand" required placeholder="New brand name" className="input" />
              ) : (
                <select name="brandId" defaultValue={product?.brandId} className="input">
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              )}
              <button type="button" className="mt-1.5 text-[12px] underline text-muted" onClick={() => setNewBrand((s) => !s)}>
                {newBrand ? "Choose existing brand" : "+ Add a new brand"}
              </button>
            </Field>
            <Field label="Category">
              <select name="gender" defaultValue={product?.gender ?? "women"} className="input">
                <option value="women">Women</option>
                <option value="men">Men</option>
                <option value="unisex">Unisex</option>
              </select>
            </Field>
            <Field label="Fragrance family">
              <select name="family" defaultValue={product?.family ?? "Floral"} className="input">
                {families.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </Field>
            <Field label="Concentration">
              <select name="concentration" defaultValue={product?.concentration ?? "Eau de Parfum"} className="input">
                {["Eau de Parfum", "Eau de Toilette", "Parfum", "Extrait de Parfum", "Cologne", "Eau Fraîche"].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Short description" hint="Shown near the price. One or two sentences.">
            <textarea name="shortDescription" rows={2} maxLength={300} defaultValue={product?.shortDescription} className="input h-auto py-3" />
          </Field>
          <Field label="Full description">
            <textarea name="description" rows={5} maxLength={5000} defaultValue={product?.description} className="input h-auto py-3" />
          </Field>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Top notes" hint="Comma separated">
              <input name="notesTop" defaultValue={product?.notesTop.join(", ")} className="input" />
            </Field>
            <Field label="Heart notes">
              <input name="notesMiddle" defaultValue={product?.notesMiddle.join(", ")} className="input" />
            </Field>
            <Field label="Base notes">
              <input name="notesBase" defaultValue={product?.notesBase.join(", ")} className="input" />
            </Field>
          </div>
          {product ? (
            <Field label="URL slug" hint={`Storefront address: /product/${product.slug}`}>
              <input name="slug" defaultValue={product.slug} className="input" />
            </Field>
          ) : null}
        </section>

        <section id="seo" className="bg-white border border-line p-6 scroll-mt-6">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.12em]">Search engine listing</h2>
          <p className="mt-1 mb-5 text-[12px] text-muted">Optional. Leave empty to use the brand and perfume name, and the short description.</p>
          <SeoSnippetEditor
            titleName="seoTitle"
            descriptionName="seoDescription"
            defaultTitle={product?.seoTitle ?? ""}
            defaultDescription={product?.seoDescription ?? ""}
            fallbackTitle={product ? `${brands.find((b) => b.id === product.brandId)?.name ?? ""} ${product.name}`.trim() : "Brand and perfume name"}
            fallbackDescription={product?.shortDescription || "The short description is used."}
            titleSuffix={titleSuffix}
            url={`${siteHost}/product/${product?.slug ?? "…"}`}
          />
        </section>

        <section className="bg-white border border-line p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.12em]">Sizes, prices &amp; stock</h2>
            <button
              type="button"
              className="btn-outline h-9 px-3 text-[10px]"
              onClick={() =>
                setVariants((v) => [...v, { id: null, sizeMl: "", sku: "", price: "", compareAtPrice: "", stock: 0, lowStockThreshold: 5, key: "n" + Date.now() }])
              }
            >
              <Plus size={12} /> Add size
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] min-w-[640px]">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-[0.08em] text-muted">
                  <th className="pb-2 pr-2 font-medium">Size (ml)</th>
                  <th className="pb-2 pr-2 font-medium">Selling price (KES)</th>
                  <th className="pb-2 pr-2 font-medium">Original price</th>
                  <th className="pb-2 pr-2 font-medium">Stock</th>
                  <th className="pb-2 pr-2 font-medium">Low at</th>
                  <th className="pb-2 pr-2 font-medium">SKU</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {variants.map((v) => (
                  <tr key={v.key} className="align-top">
                    <td className="pr-2 pb-2">
                      <input type="hidden" name="v_id" value={v.id ?? ""} />
                      <input name="v_size" type="number" min={1} max={1000} required defaultValue={v.sizeMl} className="input h-10 w-20" />
                    </td>
                    <td className="pr-2 pb-2"><input name="v_price" type="number" min={1} required defaultValue={v.price} className="input h-10 w-32" /></td>
                    <td className="pr-2 pb-2"><input name="v_compare" type="number" min={0} placeholder="—" defaultValue={v.compareAtPrice ?? ""} className="input h-10 w-28" /></td>
                    <td className="pr-2 pb-2"><input name="v_stock" type="number" min={0} required defaultValue={v.stock} className="input h-10 w-20" /></td>
                    <td className="pr-2 pb-2"><input name="v_threshold" type="number" min={0} defaultValue={v.lowStockThreshold} className="input h-10 w-16" /></td>
                    <td className="pr-2 pb-2"><input name="v_sku" defaultValue={v.sku} placeholder="Auto" className="input h-10 w-32" /></td>
                    <td className="pb-2">
                      <button
                        type="button"
                        aria-label="Remove size"
                        disabled={variants.length <= 1}
                        className="h-10 px-2 text-muted hover:text-red-700 disabled:opacity-30"
                        onClick={() => setVariants((all) => all.filter((x) => x.key !== v.key))}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[12px] text-muted">
            The original price is shown struck through as a discount. Leave empty for no discount. Active offers are applied on top automatically. Price changes are recorded in the price history.
          </p>
        </section>

        <section className="bg-white border border-line p-6">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.12em] mb-5">Photographs</h2>
          {product?.images.length ? (
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 mb-5">
              {product.images.map((img) => {
                const isRemoved = removed.includes(img.id);
                return (
                  <div key={img.id} className={`relative ${isRemoved ? "opacity-30" : ""}`}>
                    <input type="hidden" name="img_id" value={img.id} />
                    {isRemoved ? <input type="hidden" name="img_remove" value={img.id} /> : null}
                    <div className="relative aspect-[4/5] bg-mist">
                      <Image src={img.url} alt="" fill sizes="120px" className="object-cover" />
                    </div>
                    <div className="mt-1.5 flex justify-between">
                      <button type="button" onClick={() => setCover(img.id)} className={`text-[11px] flex items-center gap-1 ${cover === img.id ? "text-orange-dark" : "text-muted"}`}>
                        <Star size={11} fill={cover === img.id ? "currentColor" : "none"} /> {cover === img.id ? "Cover" : "Make cover"}
                      </button>
                      <button type="button" onClick={() => setRemoved((r) => (isRemoved ? r.filter((x) => x !== img.id) : [...r, img.id]))} className="text-[11px] text-muted hover:text-red-700">
                        {isRemoved ? "Undo" : "Remove"}
                      </button>
                    </div>
                  </div>
                );
              })}
              <input type="hidden" name="img_cover" value={cover ?? ""} />
            </div>
          ) : null}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Upload photographs" hint="JPG, PNG, WebP or AVIF, up to 5 MB each. Use genuine product photography. Your brand watermark is added automatically (settings: Website content › Product photo watermark).">
              <input name="images" type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="block w-full text-[13px] file:mr-3 file:border file:border-ink file:bg-white file:px-4 file:py-2 file:text-[11px] file:uppercase file:tracking-[0.12em]" />
            </Field>
            <Field label="…or add an Unsplash photo link">
              <input name="imageUrl" type="url" placeholder="https://images.unsplash.com/photo-…" className="input" />
            </Field>
          </div>
        </section>
      </div>

      <div className="space-y-6">
        <section className="bg-white border border-line p-6 space-y-4 xl:sticky xl:top-6">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.12em]">Visibility &amp; merchandising</h2>
          {[
            ["isVisible", "Visible on storefront", product?.isVisible ?? true, "Untick to hide temporarily without deleting."],
            ["isBestseller", "Bestseller", product?.isBestseller ?? false, "Shown in the homepage Bestsellers grid."],
            ["isNewArrival", "New arrival", product?.isNewArrival ?? true, "Shown in New Arrivals with a NEW badge."],
          ].map(([name, label, checked, hint]) => (
            <label key={name as string} className="flex gap-3 cursor-pointer">
              <input type="checkbox" name={name as string} defaultChecked={checked as boolean} className="mt-1 h-4 w-4 accent-[#f28c45]" />
              <span>
                <span className="block text-[14px]">{label as string}</span>
                <span className="block text-[12px] text-muted">{hint as string}</span>
              </span>
            </label>
          ))}
          {collections.length ? (
            <div className="pt-3 border-t border-line">
              <p className="label">Collections</p>
              <div className="space-y-2">
                {collections.map((c) => (
                  <label key={c.id} className="flex items-center gap-3 text-[14px] cursor-pointer">
                    <input type="checkbox" name="collections" value={c.id} defaultChecked={product?.collectionIds.includes(c.id)} className="h-4 w-4 accent-[#f28c45]" />
                    {c.name}
                  </label>
                ))}
              </div>
            </div>
          ) : null}
          <Submit className="w-full">{product ? "Save changes" : "Create product"}</Submit>
        </section>
      </div>
    </ActionForm>
  );
}
