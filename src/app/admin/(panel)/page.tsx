import Link from "next/link";
import { and, desc, eq, gte, ne, or, sql, lte } from "drizzle-orm";
import { AlertTriangle } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { getDb, schema } from "@/db";
import { Badge, Card, PageHeader, Table } from "@/components/admin/ui";
import { SalesChart } from "@/components/admin/SalesChart";
import { formatDate, formatKES } from "@/lib/utils";
import { isPromoLive } from "@/lib/pricing";

export const metadata = { title: "Overview" };

/** Revenue counts paid orders plus cash-on-delivery orders that are not cancelled. */
const revenueWhere = and(
  ne(schema.orders.status, "cancelled"),
  or(eq(schema.orders.paymentStatus, "paid"), eq(schema.orders.paymentMethod, "cod")),
);

export default async function Overview({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireAdmin("dashboard");
  const { denied } = await searchParams;
  const db = await getDb();
  const since = new Date(Date.now() - 29 * 86400_000);
  since.setHours(0, 0, 0, 0);

  const [[totals], [orderCount], [productCount], [customerCount], lowStock, promos, recent, daily, [last30]] = await Promise.all([
    db.select({ revenue: sql<number>`coalesce(sum(${schema.orders.total}),0)::int` }).from(schema.orders).where(revenueWhere),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.orders),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.products),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.customers),
    db
      .select({
        id: schema.productVariants.id,
        productId: schema.products.id,
        name: schema.products.name,
        sizeMl: schema.productVariants.sizeMl,
        stock: schema.productVariants.stock,
      })
      .from(schema.productVariants)
      .innerJoin(schema.products, eq(schema.products.id, schema.productVariants.productId))
      .where(lte(schema.productVariants.stock, schema.productVariants.lowStockThreshold))
      .orderBy(schema.productVariants.stock)
      .limit(8),
    db.select().from(schema.promotions),
    db.select().from(schema.orders).orderBy(desc(schema.orders.createdAt)).limit(8),
    db
      .select({
        day: sql<string>`to_char(${schema.orders.createdAt} at time zone 'Africa/Nairobi', 'YYYY-MM-DD')`,
        total: sql<number>`coalesce(sum(${schema.orders.total}),0)::int`,
        orders: sql<number>`count(*)::int`,
      })
      .from(schema.orders)
      .where(and(revenueWhere, gte(schema.orders.createdAt, since)))
      .groupBy(sql`1`),
    db
      .select({ revenue: sql<number>`coalesce(sum(${schema.orders.total}),0)::int`, n: sql<number>`count(*)::int` })
      .from(schema.orders)
      .where(and(revenueWhere, gte(schema.orders.createdAt, since))),
  ]);

  const byDay = new Map(daily.map((d) => [d.day, d]));
  const series = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(since.getTime() + i * 86400_000 + 12 * 3600_000);
    const key = d.toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
    const row = byDay.get(key);
    return { date: key, label: d.toLocaleDateString("en-KE", { day: "numeric", month: "short" }), total: row?.total ?? 0, orders: row?.orders ?? 0 };
  });
  const activeOffers = promos.filter((p) => isPromoLive(p)).length;
  const pendingCount = recent.filter((o) => o.status === "processing").length;

  const stats = [
    { label: "Total sales", value: formatKES(totals.revenue), sub: `${formatKES(last30.revenue)} in the last 30 days` },
    { label: "Total orders", value: orderCount.n.toLocaleString(), sub: `${last30.n} in the last 30 days` },
    { label: "Products", value: productCount.n.toLocaleString(), sub: `${lowStock.length} running low` },
    { label: "Customers", value: customerCount.n.toLocaleString(), sub: `${activeOffers} active offers` },
  ];

  return (
    <>
      <PageHeader title={`Welcome back, ${user.name.split(" ")[0]}`} subtitle="Here's how Anné is performing." />
      {denied ? (
        <p className="mb-6 bg-[#fff4e5] text-[#8a4b00] px-4 py-3 text-[14px]" role="alert">
          Your role does not have access to that section.
        </p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white border border-line p-5">
            <p className="text-[12px] uppercase tracking-[0.12em] text-muted">{s.label}</p>
            <p className="mt-3 font-serif text-3xl tabular-nums">{s.value}</p>
            <p className="mt-1 text-[12px] text-muted">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card title="Sales — last 30 days" className="xl:col-span-2">
          <SalesChart data={series} />
        </Card>
        <Card title="Low stock" actions={can(user.role, "products") ? <Link href="/admin/products?stock=low" className="text-[12px] underline">View all</Link> : null}>
          {lowStock.length ? (
            <ul className="divide-y divide-line">
              {lowStock.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                  <Link href={`/admin/products/${v.productId}`} className="hover:text-orange-dark">
                    {v.name} <span className="text-muted">· {v.sizeMl}ml</span>
                  </Link>
                  <Badge status={v.stock <= 0 ? "out" : "low"}>{v.stock <= 0 ? "Out of stock" : `${v.stock} left`}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-muted">All products are well stocked.</p>
          )}
        </Card>
      </div>

      <div className="mt-6">
        <Card
          title="Recent orders"
          actions={can(user.role, "orders") ? <Link href="/admin/orders" className="text-[12px] underline">All orders</Link> : null}
        >
          {pendingCount ? (
            <p className="mb-4 flex items-center gap-2 text-[13px] text-[#8a4b00]">
              <AlertTriangle size={14} /> {pendingCount} recent order{pendingCount > 1 ? "s" : ""} awaiting dispatch
            </p>
          ) : null}
          <Table>
            <thead>
              <tr><th>Order</th><th>Customer</th><th>Date</th><th>Payment</th><th>Status</th><th className="text-right">Total</th></tr>
            </thead>
            <tbody>
              {recent.map((o) => (
                <tr key={o.id}>
                  <td>{can(user.role, "orders") ? <Link className="font-medium hover:text-orange-dark" href={`/admin/orders/${o.id}`}>{o.reference}</Link> : o.reference}</td>
                  <td>{o.customerName}</td>
                  <td className="text-muted">{formatDate(o.createdAt, true)}</td>
                  <td><Badge status={o.paymentStatus}>{o.paymentMethod === "cod" && o.paymentStatus === "pending" ? "COD" : o.paymentStatus}</Badge></td>
                  <td><Badge status={o.status} /></td>
                  <td className="text-right tabular-nums">{formatKES(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </>
  );
}
