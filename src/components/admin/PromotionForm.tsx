"use client";
import { useMemo, useState } from "react";
import { ActionForm, Field, Submit, type ActionState } from "./forms";

type P = { id: number; name: string; brand: string; gender: string };
export type PromoInput = {
  id: number; name: string; description: string; discountType: "percent" | "fixed"; value: number;
  startsAt: string; endsAt: string; isActive: boolean; isFeatured: boolean; productIds: number[];
};

export function PromotionForm({ action, products, promo }: { action: (p: ActionState, f: FormData) => Promise<ActionState>; products: P[]; promo?: PromoInput }) {
  const [selected, setSelected] = useState<number[]>(promo?.productIds ?? []);
  const [filter, setFilter] = useState("");
  const shown = useMemo(
    () => products.filter((p) => `${p.name} ${p.brand} ${p.gender}`.toLowerCase().includes(filter.toLowerCase())),
    [products, filter],
  );
  return (
    <ActionForm action={action} className="grid gap-6 xl:grid-cols-[1fr_380px]">
      {promo ? <input type="hidden" name="id" value={promo.id} /> : null}
      <section className="bg-white border border-line p-6 space-y-5">
        <Field label="Campaign name"><input name="name" required defaultValue={promo?.name} className="input" placeholder="e.g. Festive Edit" /></Field>
        <Field label="Description" hint="Shown on the offers page and homepage."><input name="description" defaultValue={promo?.description} className="input" /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Discount type">
            <select name="discountType" defaultValue={promo?.discountType ?? "percent"} className="input">
              <option value="percent">Percentage off</option>
              <option value="fixed">Fixed amount off (KES)</option>
            </select>
          </Field>
          <Field label="Discount value"><input name="value" type="number" min={1} required defaultValue={promo?.value} className="input" /></Field>
          <Field label="Starts (Nairobi time)" hint="Leave empty to start now."><input name="startsAt" type="datetime-local" defaultValue={promo?.startsAt} className="input" /></Field>
          <Field label="Ends (Nairobi time)" hint="Expired offers disappear from the store automatically."><input name="endsAt" type="datetime-local" defaultValue={promo?.endsAt} className="input" /></Field>
        </div>
        <div className="flex flex-wrap gap-8">
          <label className="flex items-center gap-3 text-[14px]"><input type="checkbox" name="isActive" defaultChecked={promo?.isActive ?? true} className="h-4 w-4 accent-[#f28c45]" /> Active</label>
          <label className="flex items-center gap-3 text-[14px]"><input type="checkbox" name="isFeatured" defaultChecked={promo?.isFeatured ?? true} className="h-4 w-4 accent-[#f28c45]" /> Feature on homepage</label>
        </div>
        <Submit>{promo ? "Save offer" : "Create offer"}</Submit>
      </section>
      <section className="bg-white border border-line p-6">
        <div className="flex items-center justify-between">
          <p className="label mb-0">Products in this offer</p>
          <span className="text-[12px] text-muted">{selected.length} selected</span>
        </div>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter…" className="input h-10 mt-3" />
        <div className="mt-3 max-h-[420px] overflow-y-auto divide-y divide-line border border-line">
          {products.map((p) => (
            <label key={p.id} className={`flex items-center gap-3 px-3 py-2 text-[13px] cursor-pointer ${shown.includes(p) ? "" : "hidden"}`}>
              <input
                type="checkbox"
                name="products"
                value={p.id}
                checked={selected.includes(p.id)}
                onChange={(e) => setSelected((s) => (e.target.checked ? [...s, p.id] : s.filter((x) => x !== p.id)))}
                className="h-4 w-4 accent-[#f28c45]"
              />
              <span className="flex-1">{p.name}<span className="block text-[11px] text-muted">{p.brand} · {p.gender}</span></span>
            </label>
          ))}
        </div>
      </section>
    </ActionForm>
  );
}
