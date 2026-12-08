import Link from "next/link";
import { asc, desc } from "drizzle-orm";
import { Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/db";
import { Badge, Card, PageHeader, Table, Empty } from "@/components/admin/ui";
import { ActionForm, ConfirmDelete, Field, Submit } from "@/components/admin/forms";
import { PromotionForm } from "@/components/admin/PromotionForm";
import { deleteCodeAction, saveCodeAction, savePromotionAction, toggleCodeAction, togglePromotionAction } from "../../actions/offers";
import { formatDate, formatKES } from "@/lib/utils";

export const metadata = { title: "Offers & codes" };

function promoState(p: { isActive: boolean; startsAt: Date; endsAt: Date | null }) {
  const now = new Date();
  if (!p.isActive) return "inactive";
  if (p.startsAt > now) return "scheduled";
  if (p.endsAt && p.endsAt <= now) return "expired";
  return "active";
}

export default async function OffersAdmin({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  await requireAdmin("offers");
  const sp = await searchParams;
  const db = await getDb();
  const [promos, codes, products] = await Promise.all([
    db.query.promotions.findMany({ with: { products: true }, orderBy: [desc(schema.promotions.createdAt)] }),
    db.select().from(schema.discountCodes).orderBy(desc(schema.discountCodes.createdAt)),
    db.query.products.findMany({ with: { brand: true }, orderBy: [asc(schema.products.name)] }),
  ]);
  const plist = products.map((p) => ({ id: p.id, name: p.name, brand: p.brand.name, gender: p.gender }));

  return (
    <>
      <PageHeader
        title="Offers & promotions"
        subtitle="Campaign discounts apply automatically to the chosen products between their start and end dates."
        actions={!sp.new ? <Link href="/admin/offers?new=1" className="btn-primary h-11 px-5 text-[11px]"><Plus size={14} /> New offer</Link> : null}
      />
      {sp.new ? (
        <div className="mb-8">
          <h2 className="font-serif text-2xl mb-4">New offer</h2>
          <PromotionForm action={savePromotionAction} products={plist} />
        </div>
      ) : null}

      {promos.length ? (
        <Table>
          <thead><tr><th>Campaign</th><th>Discount</th><th>Products</th><th>Runs</th><th>Status</th><th>Homepage</th><th /></tr></thead>
          <tbody>
            {promos.map((p) => {
              const st = promoState(p);
              return (
                <tr key={p.id}>
                  <td><Link href={`/admin/offers/${p.id}`} className="font-medium hover:text-orange-dark">{p.name}</Link><span className="block text-[12px] text-muted">{p.description}</span></td>
                  <td className="whitespace-nowrap">{p.discountType === "percent" ? `${p.value}%` : formatKES(p.value)} off</td>
                  <td>{p.products.length}</td>
                  <td className="text-[12px] whitespace-nowrap">{formatDate(p.startsAt)} – {p.endsAt ? formatDate(p.endsAt) : "no end"}</td>
                  <td>
                    <form action={togglePromotionAction} className="flex items-center gap-2">
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="field" value="isActive" />
                      <input type="hidden" name="value" value={p.isActive ? "0" : "1"} />
                      <Badge status={st} />
                      {st !== "expired" ? <button className="text-[11px] underline text-muted">{p.isActive ? "Deactivate" : "Activate"}</button> : null}
                    </form>
                  </td>
                  <td>
                    <form action={togglePromotionAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="field" value="isFeatured" />
                      <input type="hidden" name="value" value={p.isFeatured ? "0" : "1"} />
                      <button className="text-[12px] underline">{p.isFeatured ? "Featured ✓" : "Feature"}</button>
                    </form>
                  </td>
                  <td className="text-right"><Link href={`/admin/offers/${p.id}`} className="text-[12px] underline">Edit</Link></td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      ) : (
        <Empty>No offers yet.</Empty>
      )}

      <h2 id="codes" className="font-serif text-3xl mt-14 mb-2">Promotional codes</h2>
      <p className="text-[14px] text-muted mb-6">Customers enter these in their bag or at checkout.</p>
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div>
          {codes.length ? (
            <Table>
              <thead><tr><th>Code</th><th>Discount</th><th>Minimum</th><th>Used</th><th>Valid</th><th>Status</th><th /></tr></thead>
              <tbody>
                {codes.map((c) => {
                  const expired = c.endsAt && c.endsAt <= new Date();
                  return (
                    <tr key={c.id}>
                      <td><span className="font-mono font-medium">{c.code}</span><span className="block text-[12px] text-muted">{c.description}</span></td>
                      <td>{c.discountType === "percent" ? `${c.value}%` : formatKES(c.value)}</td>
                      <td>{c.minSubtotal ? formatKES(c.minSubtotal) : "—"}</td>
                      <td className="tabular-nums">{c.usedCount}{c.maxUses ? ` / ${c.maxUses}` : ""}</td>
                      <td className="text-[12px] whitespace-nowrap">{c.endsAt ? `until ${formatDate(c.endsAt)}` : "no expiry"}</td>
                      <td>
                        <form action={toggleCodeAction} className="flex items-center gap-2">
                          <input type="hidden" name="id" value={c.id} />
                          <input type="hidden" name="value" value={c.isActive ? "0" : "1"} />
                          <Badge status={expired ? "expired" : c.isActive ? "active" : "inactive"} />
                          <button className="text-[11px] underline text-muted">{c.isActive ? "Disable" : "Enable"}</button>
                        </form>
                      </td>
                      <td className="text-right">
                        <ConfirmDelete action={deleteCodeAction} hidden={{ id: c.id }} title={`Delete code ${c.code}?`} description="Customers will no longer be able to use this code. Past orders are not affected." />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          ) : (
            <Empty>No promotional codes yet.</Empty>
          )}
        </div>
        <Card title="New code">
          <ActionForm action={saveCodeAction} resetOnSuccess className="grid gap-4 grid-cols-2">
            <Field label="Code" className="col-span-2"><input name="code" required className="input uppercase" placeholder="e.g. SPRING15" /></Field>
            <Field label="Description" className="col-span-2"><input name="description" className="input" /></Field>
            <Field label="Type">
              <select name="discountType" className="input"><option value="percent">% off</option><option value="fixed">KES off</option></select>
            </Field>
            <Field label="Value"><input name="value" type="number" min={1} required className="input" /></Field>
            <Field label="Min. spend (KES)"><input name="minSubtotal" type="number" min={0} defaultValue={0} className="input" /></Field>
            <Field label="Max uses"><input name="maxUses" type="number" min={1} placeholder="Unlimited" className="input" /></Field>
            <Field label="Starts"><input name="startsAt" type="datetime-local" className="input" /></Field>
            <Field label="Expires"><input name="endsAt" type="datetime-local" className="input" /></Field>
            <label className="col-span-2 flex items-center gap-3 text-[14px]"><input type="checkbox" name="isActive" defaultChecked className="h-4 w-4 accent-[#f28c45]" /> Active</label>
            <div className="col-span-2"><Submit className="w-full">Create code</Submit></div>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
