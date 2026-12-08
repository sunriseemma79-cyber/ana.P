import Link from "next/link";
import { and, asc, desc, isNull } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/db";
import { getCatalog } from "@/lib/catalog";
import { Badge, Card, PageHeader, Table } from "@/components/admin/ui";
import { ActionForm, Field, Submit } from "@/components/admin/forms";
import { bulkPriceAction, cancelScheduleAction, savePricesAction, schedulePriceAction } from "../../actions/pricing";
import { formatDate, formatKES } from "@/lib/utils";
import { SelectAll } from "./SelectAll";

export const metadata = { title: "Pricing" };

export default async function PricingPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin("pricing");
  const { q } = await searchParams;
  const db = await getDb();
  const [products, schedules, history, catalog] = await Promise.all([
    db.query.products.findMany({
      with: { brand: true, variants: { orderBy: [asc(schema.productVariants.sizeMl)] } },
      orderBy: [asc(schema.products.name)],
    }),
    db.query.priceSchedules.findMany({
      where: and(isNull(schema.priceSchedules.appliedAt), isNull(schema.priceSchedules.cancelledAt)),
      with: { variant: { with: { product: true } } },
      orderBy: [asc(schema.priceSchedules.effectiveAt)],
    }),
    db.query.priceHistory.findMany({
      with: { variant: { with: { product: true } } },
      orderBy: [desc(schema.priceHistory.createdAt)],
      limit: 25,
    }),
    getCatalog(),
  ]);
  const live = new Map(catalog.flatMap((p) => p.variants.map((v) => [v.id, v])));
  const needle = q?.toLowerCase().trim();
  const rows = products
    .filter((p) => !needle || `${p.name} ${p.brand.name}`.toLowerCase().includes(needle))
    .flatMap((p) => p.variants.map((v) => ({ p, v })));

  return (
    <>
      <PageHeader title="Pricing" subtitle="Edit selling and original prices, run bulk changes and schedule future prices. Changes are live as soon as they're saved." />

      <div className="grid gap-6 xl:grid-cols-2 mb-6">
        <Card title="Bulk update selected">
          <ActionForm action={bulkPriceAction} id="bulk" className="grid gap-4 sm:grid-cols-2">
            <Field label="Change">
              <select name="op" className="input">
                <option value="inc_pct">Increase by %</option>
                <option value="dec_pct">Decrease by %</option>
                <option value="inc_fixed">Increase by KES</option>
                <option value="dec_fixed">Decrease by KES</option>
                <option value="set">Set price to KES</option>
                <option value="markdown_pct">Mark down % (show original struck through)</option>
                <option value="remove_discount">Remove discount (restore original)</option>
              </select>
            </Field>
            <Field label="Amount">
              <input name="amount" type="number" min={0} className="input" placeholder="e.g. 10" />
            </Field>
            <Field label="Round to nearest">
              <select name="round" className="input" defaultValue="50">
                <option value="1">KES 1</option>
                <option value="50">KES 50</option>
                <option value="100">KES 100</option>
                <option value="500">KES 500</option>
              </select>
            </Field>
            <div className="flex items-end"><Submit variant="dark" className="w-full">Apply to selected</Submit></div>
          </ActionForm>
        </Card>
        <Card title="Schedule a price change">
          <ActionForm action={schedulePriceAction} resetOnSuccess className="grid gap-4 sm:grid-cols-2">
            <Field label="Product size" className="sm:col-span-2">
              <select name="variantId" className="input" required>
                {products.flatMap((p) =>
                  p.variants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {p.brand.name} {p.name} — {v.sizeMl}ml (now {formatKES(v.price)})
                    </option>
                  )),
                )}
              </select>
            </Field>
            <Field label="New selling price"><input name="newPrice" type="number" min={1} required className="input" /></Field>
            <Field label="Original price (optional)"><input name="newCompare" type="number" min={0} className="input" /></Field>
            <Field label="Effective (Nairobi time)"><input name="effectiveAt" type="datetime-local" required className="input" /></Field>
            <div className="flex items-end"><Submit variant="dark" className="w-full">Schedule</Submit></div>
          </ActionForm>
        </Card>
      </div>

      {schedules.length ? (
        <Card title="Upcoming scheduled changes" className="mb-6">
          <Table>
            <thead><tr><th>When</th><th>Product</th><th>Change</th><th>By</th><th /></tr></thead>
            <tbody>
              {schedules.map((s) => (
                <tr key={s.id}>
                  <td>{formatDate(s.effectiveAt, true)}</td>
                  <td>{s.variant.product.name} · {s.variant.sizeMl}ml</td>
                  <td className="tabular-nums">{formatKES(s.variant.price)} → <strong>{formatKES(s.newPrice)}</strong>{s.newCompareAt ? <span className="text-muted"> (was {formatKES(s.newCompareAt)})</span> : null}</td>
                  <td className="text-muted">{s.createdBy}</td>
                  <td className="text-right">
                    <form action={cancelScheduleAction}>
                      <input type="hidden" name="id" value={s.id} />
                      <button className="text-[12px] underline text-red-700">Cancel</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      ) : null}

      <Card
        title="Price list"
        actions={
          <form className="flex gap-2">
            <input name="q" defaultValue={q} placeholder="Filter products" className="input h-9 w-48 text-[13px]" />
          </form>
        }
      >
        <ActionForm action={savePricesAction} id="prices">
          <Table>
            <thead>
              <tr>
                <th className="w-8"><SelectAll /></th>
                <th>Product</th><th>Size</th><th>Selling price (KES)</th><th>Original price</th><th>Customer pays now</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ p, v }) => {
                const lv = live.get(v.id);
                return (
                  <tr key={v.id}>
                    <td><input type="checkbox" name="sel" value={v.id} form="bulk" aria-label={`Select ${p.name} ${v.sizeMl}ml`} className="h-4 w-4 accent-[#f28c45]" data-select /></td>
                    <td>
                      <Link href={`/admin/products/${p.id}`} className="font-medium hover:text-orange-dark">{p.name}</Link>
                      <span className="block text-[12px] text-muted">{p.brand.name}{!p.isVisible ? " · hidden" : ""}</span>
                    </td>
                    <td>{v.sizeMl}ml</td>
                    <td>
                      <input type="hidden" name="vid" value={v.id} />
                      <input name={`p_${v.id}`} type="number" min={1} defaultValue={v.price} className="input h-9 w-32" aria-label="Selling price" />
                    </td>
                    <td><input name={`c_${v.id}`} type="number" min={0} defaultValue={v.compareAtPrice ?? ""} placeholder="—" className="input h-9 w-32" aria-label="Original price" /></td>
                    <td className="tabular-nums whitespace-nowrap">
                      {lv ? (
                        <>
                          {formatKES(lv.price)}{" "}
                          {lv.promotion ? <Badge status="scheduled">{lv.promotion}</Badge> : lv.originalPrice ? <Badge status="low">−{lv.discountPercent}%</Badge> : null}
                        </>
                      ) : <span className="text-muted">hidden</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <div className="mt-5 flex flex-wrap items-end gap-4">
            <Field label="Reason (optional)"><input name="reason" className="input h-11 w-72" placeholder="e.g. New supplier pricing" /></Field>
            <Submit>Save price changes</Submit>
          </div>
        </ActionForm>
      </Card>

      <Card title="Price history" className="mt-6">
        <Table>
          <thead><tr><th>Date</th><th>Product</th><th>Change</th><th>Reason</th><th>By</th></tr></thead>
          <tbody>
            {history.map((h) => (
              <tr key={h.id}>
                <td className="text-muted whitespace-nowrap">{formatDate(h.createdAt, true)}</td>
                <td>{h.variant.product.name} · {h.variant.sizeMl}ml</td>
                <td className="tabular-nums whitespace-nowrap">{h.oldPrice != null ? `${formatKES(h.oldPrice)} → ` : ""}<strong>{formatKES(h.newPrice)}</strong></td>
                <td>{h.reason}</td>
                <td className="text-muted">{h.changedBy}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
