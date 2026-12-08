import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/db";
import { Badge, Card, PageHeader, Table } from "@/components/admin/ui";
import { formatDate, formatKES } from "@/lib/utils";

export const metadata = { title: "Customer" };

export default async function CustomerDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("customers");
  const id = Number((await params).id);
  const db = await getDb();
  const c = await db.query.customers.findFirst({
    where: eq(schema.customers.id, id),
    with: { orders: { orderBy: [desc(schema.orders.createdAt)], with: { items: true } } },
  });
  if (!c) notFound();
  const counted = c.orders.filter((o) => o.status !== "cancelled" && (o.paymentStatus === "paid" || o.paymentMethod === "cod"));
  const spent = counted.reduce((s, o) => s + o.total, 0);
  return (
    <>
      <Link href="/admin/customers" className="text-[13px] text-muted hover:text-ink">← Customers</Link>
      <PageHeader title={c.name} subtitle={`Customer since ${formatDate(c.createdAt)}`} />
      <div className="grid gap-4 sm:grid-cols-4 mb-6">
        <Card><p className="text-[12px] uppercase tracking-[0.12em] text-muted">Email</p><p className="mt-2 break-all">{c.email}</p></Card>
        <Card><p className="text-[12px] uppercase tracking-[0.12em] text-muted">Phone</p><p className="mt-2">+{c.phone}</p></Card>
        <Card><p className="text-[12px] uppercase tracking-[0.12em] text-muted">Orders</p><p className="mt-2 font-serif text-2xl">{c.orders.length}</p></Card>
        <Card><p className="text-[12px] uppercase tracking-[0.12em] text-muted">Total purchases</p><p className="mt-2 font-serif text-2xl">{formatKES(spent)}</p></Card>
      </div>
      <Card title="Order history">
        <Table>
          <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Payment</th><th>Status</th><th className="text-right">Total</th></tr></thead>
          <tbody>
            {c.orders.map((o) => (
              <tr key={o.id}>
                <td><Link className="font-medium hover:text-orange-dark" href={`/admin/orders/${o.id}`}>{o.reference}</Link></td>
                <td className="text-muted">{formatDate(o.createdAt, true)}</td>
                <td className="text-[12px]">{o.items.map((i) => `${i.productName} ${i.sizeMl}ml ×${i.quantity}`).join(", ")}</td>
                <td><Badge status={o.paymentStatus} /></td>
                <td><Badge status={o.status} /></td>
                <td className="text-right tabular-nums">{formatKES(o.total)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
