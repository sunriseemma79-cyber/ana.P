import { asc, eq, sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/db";
import { Card, PageHeader, Table } from "@/components/admin/ui";
import { ActionForm, ConfirmDelete, Field, Submit } from "@/components/admin/forms";
import { deleteBrandAction, deleteCollectionAction, saveBrandAction, saveCollectionAction } from "../../actions/content";

export const metadata = { title: "Brands & collections" };

export default async function CataloguePage() {
  await requireAdmin("products");
  const db = await getDb();
  const [brands, collections] = await Promise.all([
    db
      .select({ id: schema.brands.id, name: schema.brands.name, slug: schema.brands.slug, n: sql<number>`count(${schema.products.id})::int` })
      .from(schema.brands)
      .leftJoin(schema.products, eq(schema.products.brandId, schema.brands.id))
      .groupBy(schema.brands.id)
      .orderBy(asc(schema.brands.name)),
    db
      .select({
        id: schema.collections.id, name: schema.collections.name, slug: schema.collections.slug, description: schema.collections.description,
        featured: schema.collections.featured, sort: schema.collections.sort, n: sql<number>`count(${schema.productCollections.productId})::int`,
      })
      .from(schema.collections)
      .leftJoin(schema.productCollections, eq(schema.productCollections.collectionId, schema.collections.id))
      .groupBy(schema.collections.id)
      .orderBy(asc(schema.collections.sort)),
  ]);
  return (
    <>
      <PageHeader title="Brands & collections" subtitle="Brands power the shop's brand filter. Collections group products for curated edits; assign products to them from each product's page." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Brands">
          <Table>
            <thead><tr><th>Brand</th><th>Products</th><th /></tr></thead>
            <tbody>
              {brands.map((b) => (
                <tr key={b.id}>
                  <td>
                    <ActionForm action={saveBrandAction} className="flex gap-2">
                      <input type="hidden" name="id" value={b.id} />
                      <input name="name" defaultValue={b.name} className="input h-9" aria-label="Brand name" />
                      <Submit variant="outline" className="h-9 px-3">Save</Submit>
                    </ActionForm>
                  </td>
                  <td className="tabular-nums">{b.n}</td>
                  <td className="text-right">{b.n === 0 ? <ConfirmDelete action={deleteBrandAction} hidden={{ id: b.id }} title={`Delete ${b.name}?`} description="This brand has no products." /> : null}</td>
                </tr>
              ))}
            </tbody>
          </Table>
          <ActionForm action={saveBrandAction} resetOnSuccess className="mt-5 flex gap-3">
            <input name="name" placeholder="New brand name" className="input h-11" required />
            <Submit>Add brand</Submit>
          </ActionForm>
        </Card>
        <Card title="Collections">
          <div className="space-y-6">
            {collections.map((c) => (
              <div key={c.id} className="border border-line p-4">
                <ActionForm action={saveCollectionAction} className="grid gap-3 sm:grid-cols-2">
                  <input type="hidden" name="id" value={c.id} />
                  <Field label="Name"><input name="name" defaultValue={c.name} className="input h-10" /></Field>
                  <Field label="URL slug" hint={`/shop?collection=${c.slug} · ${c.n} products`}><input name="slug" defaultValue={c.slug} className="input h-10" /></Field>
                  <Field label="Description" className="sm:col-span-2"><input name="description" defaultValue={c.description ?? ""} className="input h-10" /></Field>
                  <Field label="Order"><input name="sort" type="number" defaultValue={c.sort} className="input h-10" /></Field>
                  <label className="flex items-center gap-3 text-[14px] self-end h-10"><input type="checkbox" name="featured" defaultChecked={c.featured} className="h-4 w-4 accent-[#f28c45]" /> Show in shop filters</label>
                  <div className="sm:col-span-2 flex justify-between items-center">
                    <Submit variant="outline" className="h-9 px-4">Save</Submit>
                    <ConfirmDelete action={deleteCollectionAction} hidden={{ id: c.id }} title={`Delete ${c.name}?`} description="Products stay in the catalogue; only the grouping is removed." />
                  </div>
                </ActionForm>
              </div>
            ))}
            <ActionForm action={saveCollectionAction} resetOnSuccess className="grid gap-3 sm:grid-cols-2 border-t border-line pt-5">
              <Field label="New collection"><input name="name" required className="input h-10" placeholder="e.g. Date Night" /></Field>
              <Field label="Description"><input name="description" className="input h-10" /></Field>
              <label className="flex items-center gap-3 text-[14px]"><input type="checkbox" name="featured" defaultChecked className="h-4 w-4 accent-[#f28c45]" /> Show in shop filters</label>
              <div className="flex justify-end"><Submit>Add collection</Submit></div>
            </ActionForm>
          </div>
        </Card>
      </div>
    </>
  );
}
