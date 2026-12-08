import Link from "next/link";
import { desc, eq, ilike, or, sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/db";
import { Empty, PageHeader, Table } from "@/components/admin/ui";
import { formatDate, formatKES } from "@/lib/utils";

export const metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin("customers");
  const { q } = await searchParams;
  const db = await getDb();
  const like = q ? `%${q.trim().replace(/[%_]/g, "")}%` : null;
  const rows = await db
    .select({
      id: schema.customers.id,
      name: schema.customers.name,
      email: schema.customers.email,
      phone: schema.customers.phone,
      createdAt: schema.customers.createdAt,
      orders: sql<number>`count(${schema.orders.id})::int`,
      spent: sql<number>`coalesce(sum(case when ${schema.orders.status} <> 'cancelled' and (${schema.orders.paymentStatus} = 'paid' or ${schema.orders.paymentMethod} = 'cod') then ${schema.orders.total} else 0 end),0)::int`,
      lastOrder: sql<Date | null>`max(${schema.orders.createdAt})`,
    })
    .from(schema.customers)
    .leftJoin(schema.orders, eq(schema.orders.customerId, schema.customers.id))
    .where(like ? or(ilike(schema.customers.name, like), ilike(schema.customers.email, like), ilike(schema.customers.phone, like)) : undefined)
    .groupBy(schema.customers.id)
    .orderBy(desc(sql`max(${schema.orders.createdAt})`))
    .limit(200);
  const [subs] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.newsletterSubscribers);
  return (
    <>
      <PageHeader title="Customers" subtitle={`${rows.length} customers · ${subs.n} newsletter subscribers`} />
      <p className="mb-5 text-[12px] text-muted">Customer data is personal information. Use it only to fulfil orders and provide support.</p>
      <form className="mb-5 flex gap-3">
        <input name="q" defaultValue={q} placeholder="Name, email or phone" className="input h-10 max-w-xs" />
        <button className="btn-dark h-10 px-5 text-[11px]">Search</button>
      </form>
      {rows.length ? (
        <Table>
          <thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th>Orders</th><th>Total purchases</th><th>Last order</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td><Link href={`/admin/customers/${c.id}`} className="font-medium hover:text-orange-dark">{c.name}</Link></td>
                <td>{c.email}</td>
                <td>+{c.phone}</td>
                <td className="tabular-nums">{c.orders}</td>
                <td className="tabular-nums">{formatKES(c.spent)}</td>
                <td className="text-muted">{c.lastOrder ? formatDate(c.lastOrder) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <Empty>No customers found.</Empty>
      )}
    </>
  );
}
