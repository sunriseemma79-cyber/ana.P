import Link from "next/link";
import { and, desc, eq, gte, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/db";
import { Badge, Empty, PageHeader, Table } from "@/components/admin/ui";
import { formatDate, formatKES } from "@/lib/utils";

export const metadata = { title: "Orders" };
const PER = 25;
type SP = Promise<Record<string, string | undefined>>;

export default async function OrdersPage({ searchParams }: { searchParams: SP }) {
  await requireAdmin("orders");
  const sp = await searchParams;
  const db = await getDb();
  const where: SQL[] = [];
  if (sp.q) {
    const q = `%${sp.q.trim().replace(/[%_]/g, "")}%`;
    where.push(or(ilike(schema.orders.reference, q), ilike(schema.orders.customerName, q), ilike(schema.orders.email, q), ilike(schema.orders.phone, q))!);
  }
  if (sp.status) where.push(eq(schema.orders.status, sp.status as "pending"));
  if (sp.payment) where.push(eq(schema.orders.paymentStatus, sp.payment as "paid"));
  if (sp.method) where.push(eq(schema.orders.paymentMethod, sp.method as "mpesa"));
  if (sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from)) where.push(gte(schema.orders.createdAt, new Date(`${sp.from}T00:00:00+03:00`)));
  if (sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to)) where.push(lte(schema.orders.createdAt, new Date(`${sp.to}T23:59:59+03:00`)));
  const cond = where.length ? and(...where) : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const [rows, [{ n }], counts] = await Promise.all([
    db.select().from(schema.orders).where(cond).orderBy(desc(schema.orders.createdAt)).limit(PER).offset((page - 1) * PER),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.orders).where(cond),
    db.select({ status: schema.orders.status, n: sql<number>`count(*)::int` }).from(schema.orders).groupBy(schema.orders.status),
  ]);
  const pages = Math.max(1, Math.ceil(n / PER));
  const qs = (p: number) => {
    const u = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]);
    u.set("page", String(p));
    return `?${u}`;
  };
  const countOf = (s: string) => counts.find((c) => c.status === s)?.n ?? 0;

  return (
    <>
      <PageHeader title="Orders" subtitle={`${n} order${n === 1 ? "" : "s"}${where.length ? " match your filters" : ""}`} />
      <div className="mb-5 flex flex-wrap gap-2 text-[13px]">
        {["", "pending", "processing", "dispatched", "delivered", "cancelled"].map((s) => (
          <Link
            key={s}
            href={s ? `/admin/orders?status=${s}` : "/admin/orders"}
            className={`px-3 py-1.5 border ${(sp.status ?? "") === s ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}
          >
            <span className="capitalize">{s || "All"}</span>
            {s ? <span className="ml-1.5 opacity-60">{countOf(s)}</span> : null}
          </Link>
        ))}
      </div>
      <form className="mb-5 flex flex-wrap gap-3">
        {sp.status ? <input type="hidden" name="status" value={sp.status} /> : null}
        <input name="q" defaultValue={sp.q} placeholder="Reference, name, email or phone" className="input h-10 max-w-xs" />
        <select name="payment" defaultValue={sp.payment ?? ""} className="input h-10 w-auto">
          <option value="">Any payment status</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
        </select>
        <select name="method" defaultValue={sp.method ?? ""} className="input h-10 w-auto">
          <option value="">Any method</option>
          <option value="mpesa">M-Pesa</option>
          <option value="card">Card</option>
          <option value="cod">Cash on delivery</option>
        </select>
        <input type="date" name="from" defaultValue={sp.from} className="input h-10 w-auto" aria-label="From date" />
        <input type="date" name="to" defaultValue={sp.to} className="input h-10 w-auto" aria-label="To date" />
        <button className="btn-dark h-10 px-5 text-[11px]">Search</button>
        {Object.values(sp).some(Boolean) ? <Link href="/admin/orders" className="self-center text-[12px] underline text-muted">Reset</Link> : null}
      </form>
      {rows.length ? (
        <Table>
          <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Delivery</th><th>Payment</th><th>Status</th><th className="text-right">Total</th></tr></thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id}>
                <td><Link href={`/admin/orders/${o.id}`} className="font-medium hover:text-orange-dark">{o.reference}</Link></td>
                <td className="text-muted whitespace-nowrap">{formatDate(o.createdAt, true)}</td>
                <td>{o.customerName}<span className="block text-[12px] text-muted">{o.phone}</span></td>
                <td>{o.city}</td>
                <td className="whitespace-nowrap"><span className="uppercase text-[11px] text-muted mr-1.5">{o.paymentMethod}</span><Badge status={o.paymentStatus} /></td>
                <td><Badge status={o.status} /></td>
                <td className="text-right tabular-nums">{formatKES(o.total)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <Empty>No orders found.</Empty>
      )}
      {pages > 1 ? (
        <div className="mt-6 flex items-center justify-between text-[13px]">
          <span className="text-muted">Page {page} of {pages}</span>
          <div className="flex gap-2">
            {page > 1 ? <Link href={qs(page - 1)} className="btn-outline h-9 px-4 text-[11px]">Previous</Link> : null}
            {page < pages ? <Link href={qs(page + 1)} className="btn-outline h-9 px-4 text-[11px]">Next</Link> : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
