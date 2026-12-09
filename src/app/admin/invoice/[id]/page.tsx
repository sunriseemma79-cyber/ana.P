import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/db";
import { getSettings } from "@/lib/settings";
import { Invoice, invoiceNumber } from "@/components/Invoice";
import { InvoiceToolbar } from "@/components/InvoiceToolbar";
import { InvoiceFit } from "@/components/InvoiceFit";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: P) {
  const db = await getDb();
  const o = await db.query.orders.findFirst({ where: eq(schema.orders.id, Number((await params).id) || 0), columns: { reference: true } });
  return { title: o ? `Invoice ${invoiceNumber(o.reference)}` : "Invoice", robots: { index: false, follow: false } };
}

export default async function AdminInvoicePage({ params }: P) {
  await requireAdmin("orders");
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const db = await getDb();
  const [o, s] = await Promise.all([
    db.query.orders.findFirst({ where: eq(schema.orders.id, id), with: { items: true, payments: true } }),
    getSettings(),
  ]);
  if (!o) notFound();
  return (
    <div className="min-h-screen bg-mist py-6 px-3 sm:py-8 sm:px-4 print:bg-white print:p-0">
      <InvoiceToolbar backHref={`/admin/orders/${o.id}`} backLabel={`Order ${o.reference}`} />
      <InvoiceFit>
        <Invoice o={o} s={s} />
      </InvoiceFit>
    </div>
  );
}
