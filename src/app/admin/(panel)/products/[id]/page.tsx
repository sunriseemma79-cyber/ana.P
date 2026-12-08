import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/db";
import { Card, PageHeader, Table } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";
import { ConfirmDelete } from "@/components/admin/forms";
import { saveProductAction, deleteProductAction } from "../../../actions/products";
import { formatDate, formatKES } from "@/lib/utils";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/seo";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requireAdmin("products");
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const { created } = await searchParams;
  const db = await getDb();
  const p = await db.query.products.findFirst({
    where: eq(schema.products.id, id),
    with: {
      images: { orderBy: [asc(schema.productImages.sort), asc(schema.productImages.id)] },
      variants: { orderBy: [asc(schema.productVariants.sizeMl)] },
      collections: true,
    },
  });
  if (!p) notFound();
  const [brands, collections, history] = await Promise.all([
    db.select().from(schema.brands).orderBy(asc(schema.brands.name)),
    db.select().from(schema.collections).orderBy(asc(schema.collections.sort)),
    p.variants.length
      ? db
          .select()
          .from(schema.priceHistory)
          .where(inArray(schema.priceHistory.variantId, p.variants.map((v) => v.id)))
          .orderBy(desc(schema.priceHistory.createdAt))
          .limit(15)
      : Promise.resolve([]),
  ]);
  const sizeOf = new Map(p.variants.map((v) => [v.id, v.sizeMl]));

  return (
    <>
      <Link href="/admin/products" className="text-[13px] text-muted hover:text-ink">← Products</Link>
      <PageHeader
        title={p.name}
        subtitle={`Last updated ${formatDate(p.updatedAt, true)}`}
        actions={
          <>
            <Link href={`/product/${p.slug}`} target="_blank" className="btn-outline h-10 px-4 text-[11px]">View on store</Link>
            <ConfirmDelete
              action={deleteProductAction}
              hidden={{ id: p.id }}
              title={`Delete ${p.name}?`}
              description="This permanently removes the product, its sizes, photos and price history. Past orders keep their own record. To remove it from the store temporarily, untick “Visible on storefront” instead."
            />
          </>
        }
      />
      {created ? <p className="mb-6 bg-[#eef7f0] text-[#245c30] px-4 py-3 text-[14px]">Product created and live on the storefront.</p> : null}
      <ProductForm
        titleSuffix={(await getSettings()).seo.titleSuffix}
        siteHost={siteUrl().replace(/^https?:\/\//, "")}
        action={saveProductAction}
        brands={brands}
        collections={collections}
        product={{ ...p, collectionIds: p.collections.map((c) => c.collectionId) }}
      />
      <Card title="Recent price history" className="mt-6" actions={<Link href="/admin/pricing" className="text-[12px] underline">Pricing tools</Link>}>
        {history.length ? (
          <Table>
            <thead><tr><th>Date</th><th>Size</th><th>Old price</th><th>New price</th><th>Original price</th><th>Reason</th><th>By</th></tr></thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.id}>
                  <td className="text-muted">{formatDate(h.createdAt, true)}</td>
                  <td>{sizeOf.get(h.variantId)}ml</td>
                  <td>{h.oldPrice != null ? formatKES(h.oldPrice) : "—"}</td>
                  <td className="font-medium">{formatKES(h.newPrice)}</td>
                  <td>{h.newCompareAt ? formatKES(h.newCompareAt) : "—"}</td>
                  <td>{h.reason}</td>
                  <td className="text-muted">{h.changedBy}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <p className="text-[13px] text-muted">No price changes yet.</p>
        )}
      </Card>
    </>
  );
}
