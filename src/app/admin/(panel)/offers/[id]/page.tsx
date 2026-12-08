import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/db";
import { PageHeader } from "@/components/admin/ui";
import { ConfirmDelete } from "@/components/admin/forms";
import { PromotionForm } from "@/components/admin/PromotionForm";
import { deletePromotionAction, savePromotionAction } from "../../../actions/offers";

export const metadata = { title: "Edit offer" };

const local = (d: Date | null) =>
  d ? new Date(d.getTime() + 3 * 3600_000).toISOString().slice(0, 16) : "";

export default async function EditOffer({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin("offers");
  const id = Number((await params).id);
  const { saved } = await searchParams;
  const db = await getDb();
  const promo = await db.query.promotions.findFirst({ where: eq(schema.promotions.id, id), with: { products: true } });
  if (!promo) notFound();
  const products = await db.query.products.findMany({ with: { brand: true }, orderBy: [asc(schema.products.name)] });
  return (
    <>
      <Link href="/admin/offers" className="text-[13px] text-muted hover:text-ink">← Offers</Link>
      <PageHeader
        title={promo.name}
        actions={<ConfirmDelete action={deletePromotionAction} hidden={{ id: promo.id }} title={`Delete “${promo.name}”?`} description="Prices of the products in this offer return to their regular price immediately." />}
      />
      {saved ? <p className="mb-6 bg-[#eef7f0] text-[#245c30] px-4 py-3 text-[14px]">Offer created.</p> : null}
      <PromotionForm
        action={savePromotionAction}
        products={products.map((p) => ({ id: p.id, name: p.name, brand: p.brand.name, gender: p.gender }))}
        promo={{
          id: promo.id,
          name: promo.name,
          description: promo.description,
          discountType: promo.discountType,
          value: promo.value,
          startsAt: local(promo.startsAt),
          endsAt: local(promo.endsAt),
          isActive: promo.isActive,
          isFeatured: promo.isFeatured,
          productIds: promo.products.map((p) => p.productId),
        }}
      />
    </>
  );
}
