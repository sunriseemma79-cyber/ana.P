import Link from "next/link";
import { asc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/db";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";
import { saveProductAction } from "../../../actions/products";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/seo";

export const metadata = { title: "New product" };

export default async function NewProduct() {
  await requireAdmin("products");
  const db = await getDb();
  const [brands, collections] = await Promise.all([
    db.select().from(schema.brands).orderBy(asc(schema.brands.name)),
    db.select().from(schema.collections).orderBy(asc(schema.collections.sort)),
  ]);
  return (
    <>
      <Link href="/admin/products" className="text-[13px] text-muted hover:text-ink">← Products</Link>
      <PageHeader title="Add a perfume" />
      <ProductForm
        titleSuffix={(await getSettings()).seo.titleSuffix}
        siteHost={siteUrl().replace(/^https?:\/\//, "")} action={saveProductAction} brands={brands} collections={collections} />
    </>
  );
}
