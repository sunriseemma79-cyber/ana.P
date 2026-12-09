import Link from "next/link";
import { sql } from "drizzle-orm";
import { Download } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/db";
import { Badge, Empty, PageHeader, Table } from "@/components/admin/ui";
import { OrdersBulkForm } from "@/components/admin/OrdersBulkForm";
import { bulkOrderStatusAction } from "../../actions/orders";
import { itemSummaries, METHOD_LABEL, orderFilter, orderSort, orderStats, STATUS_LABEL, type OrderSearch } from "@/lib/admin-orders";
import { cn, formatDate, formatKES } from "@/lib/utils";

export const metadata = { title: "Orders" };
const PER = 25;

function age(d: Date) {
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 60) return `${Math.max(1, mins)} min`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h} h`;
  return `${Math.floor(h / 24)} d`;
}

function Stat({ label, value, sub, href, tone }: { label: string; value: string | number; sub?: string; href?: string; tone?: "warn" | "info" }) {
  const body = (
    <div className={cn("h-full border bg-white p-4 transition-colors", href && "hover:border-ink", tone === "warn" ? "border-[#f3c58f]" : "border-line")}>
      <p className="text-[11px] uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className={cn("mt-2 font-serif text-3xl", tone === "warn" && "text-[#8a4b00]")}>{value}</p>
      {sub ? <p className="mt-1 text-[12px] text-muted">{sub}</p> : null}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export default async function OrdersPage({ searchParams }: { searchParams: Promise<OrderSearch> }) {
  await requireAdmin("orders");
  const sp = await searchParams;
  const db = await getDb();
  const cond = orderFilter(sp);
  const page = Math.max(1, Number(sp.page) || 1);
  const [rows, [{ n }], counts, stats] = await Promise.all([
    db.select().from(schema.orders).where(cond).orderBy(...orderSort(sp.sort)).limit(PER).offset((page - 1) * PER),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.orders).where(cond),
    db.select({ status: schema.orders.status, n: sql<number>`count(*)::int` }).from(schema.orders).groupBy(schema.orders.status),
    orderStats(),
  ]);
  const items = await itemSummaries(rows.map((r) => r.id));
  const pages = Math.max(1, Math.ceil(n / PER));
  const filtered = Boolean(sp.q || sp.payment || sp.method || sp.from || sp.to);
  const qs = (over: Record<string, string | undefined>) => {
    const u = new URLSearchParams(Object.entries({ ...sp, ...over }).filter(([, v]) => v) as [string, string][]);
    const s = u.toString();
    return s ? `?${s}` : "";
  };
  const countOf = (s: string) => counts.find((c) => c.status === s)?.n ?? 0;
  const total = counts.reduce((a, c) => a + c.n, 0);
  const tabs: { key: string; label: string; n: number; href: string; active: boolean }[] = [
    { key: "all", label: "All", n: total, href: "/admin/orders", active: !sp.status && !sp.view },
    { key: "action", label: "Needs action", n: stats.action, href: "/admin/orders?view=action", active: sp.view === "action" },
    ...(["pending", "processing", "dispatched", "delivered", "cancelled"] as const).map((s) => ({
      key: s,
      label: STATUS_LABEL[s],
      n: countOf(s),
      href: `/admin/orders?status=${s}`,
      active: !sp.view && sp.status === s,
    })),
  ];
  const isActive = (o: (typeof rows)[number]) => o.status === "pending" || o.status === "processing";
  const actionable = (o: (typeof rows)[number]) => isActive(o) && (o.paymentStatus === "paid" || o.paymentMethod === "cod");

  return (
    <>
      <PageHeader
        title="Orders"
        subtitle={`${n} order${n === 1 ? "" : "s"}${filtered || sp.status || sp.view ? " match your filters" : ""}`}
        actions={
          <a href={`/admin/orders/export${qs({ page: undefined })}`} className="btn-outline h-10 px-4 text-[10px]">
            <Download size={13} /> Download CSV
          </a>
        }
      />

      <div className="mb-6 grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Stat label="Needs action" value={stats.action} sub="Confirmed, not yet dispatched" href="/admin/orders?view=action" tone={stats.action ? "warn" : undefined} />
        <Stat label="Out for delivery" value={stats.dispatched} sub="Dispatched, not yet delivered" href="/admin/orders?status=dispatched" />
        <Stat label="Cash to collect" value={formatKES(stats.codTotal)} sub={`${stats.codCount} cash-on-delivery order${stats.codCount === 1 ? "" : "s"}`} href="/admin/orders?method=cod&payment=pending" />
        <Stat label="Today" value={formatKES(stats.todayTotal)} sub={`${stats.todayCount} order${stats.todayCount === 1 ? "" : "s"} today`} />
      </div>
      {stats.awaitingPayment || stats.refundsDue ? (
        <div className="mb-6 flex flex-wrap gap-x-6 gap-y-2 text-[13px]">
          {stats.awaitingPayment ? (
            <Link href="/admin/orders?status=pending&payment=pending" className="underline text-muted hover:text-ink">
              {stats.awaitingPayment} online order{stats.awaitingPayment === 1 ? " is" : "s are"} waiting for payment
            </Link>
          ) : null}
          {stats.refundsDue ? (
            <Link href="/admin/orders?status=cancelled&payment=paid" className="underline text-red-700">
              {stats.refundsDue} cancelled order{stats.refundsDue === 1 ? " needs" : "s need"} a refund
            </Link>
          ) : null}
        </div>
      ) : null}

      <nav aria-label="Order status" className="mb-5 flex flex-wrap gap-2 text-[13px]">
        {tabs.map((t) => (
          <Link key={t.key} href={t.href} aria-current={t.active ? "page" : undefined} className={cn("px-3 py-1.5 border", t.active ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink")}>
            {t.label}
            <span className={cn("ml-1.5", t.active ? "opacity-70" : "opacity-60", t.key === "action" && t.n > 0 && !t.active && "text-[#8a4b00] opacity-100 font-medium")}>{t.n}</span>
          </Link>
        ))}
      </nav>

      <form className="mb-5 flex flex-wrap gap-3">
        {sp.status ? <input type="hidden" name="status" value={sp.status} /> : null}
        {sp.view ? <input type="hidden" name="view" value={sp.view} /> : null}
        <input name="q" defaultValue={sp.q} placeholder="Reference, name, phone, email or town" className="input h-10 max-w-xs" />
        <select name="payment" defaultValue={sp.payment ?? ""} className="input h-10 w-auto" aria-label="Payment status">
          <option value="">Any payment status</option>
          <option value="paid">Paid</option>
          <option value="pending">Not paid yet</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
        <select name="method" defaultValue={sp.method ?? ""} className="input h-10 w-auto" aria-label="Payment method">
          <option value="">Any method</option>
          <option value="mpesa">M-Pesa</option>
          <option value="card">Card</option>
          <option value="cod">Cash on delivery</option>
        </select>
        <input type="date" name="from" defaultValue={sp.from} className="input h-10 w-auto" aria-label="From date" />
        <input type="date" name="to" defaultValue={sp.to} className="input h-10 w-auto" aria-label="To date" />
        <select name="sort" defaultValue={sp.sort ?? ""} className="input h-10 w-auto" aria-label="Sort">
          <option value="">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="total-desc">Highest total</option>
          <option value="total-asc">Lowest total</option>
        </select>
        <button className="btn-dark h-10 px-5 text-[11px]">Search</button>
        {filtered || sp.sort ? <Link href={`/admin/orders${qs({ q: undefined, payment: undefined, method: undefined, from: undefined, to: undefined, sort: undefined, page: undefined })}`} className="self-center text-[12px] underline text-muted">Clear filters</Link> : null}
      </form>

      {rows.length ? (
        <OrdersBulkForm action={bulkOrderStatusAction}>
          <Table>
            <thead>
              <tr>
                <th className="w-10"><input type="checkbox" name="all" aria-label="Select all orders on this page" className="h-4 w-4 accent-[#f28c45]" /></th>
                <th>Order</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Payment</th>
                <th>Status</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => {
                const it = items.get(o.id);
                return (
                  <tr key={o.id} className={cn("hover:bg-mist/40", actionable(o) && "bg-[#fffaf3]")}>
                    <td><input type="checkbox" name="ids" value={o.id} aria-label={`Select order ${o.reference}`} className="h-4 w-4 accent-[#f28c45]" /></td>
                    <td className="whitespace-nowrap">
                      <Link href={`/admin/orders/${o.id}`} className="font-medium hover:text-orange-dark">{o.reference}</Link>
                      <span className="block text-[12px] text-muted">
                        {formatDate(o.createdAt, true)}
                        {isActive(o) ? <span className={cn("ml-1.5", actionable(o) && Date.now() - o.createdAt.getTime() > 86_400_000 && "text-[#8a4b00] font-medium")}>· {age(o.createdAt)} ago</span> : null}
                      </span>
                    </td>
                    <td>
                      <Link href={`/admin/orders/${o.id}`} className="hover:text-orange-dark">{o.customerName}</Link>
                      <span className="block text-[12px] text-muted">+{o.phone} · {o.city}</span>
                    </td>
                    <td className="max-w-[240px]">
                      <span className="block truncate" title={it?.text}>{it?.text}</span>
                      <span className="block text-[12px] text-muted">{it?.count ?? 0} item{it?.count === 1 ? "" : "s"}</span>
                    </td>
                    <td className="whitespace-nowrap">
                      <Badge status={o.paymentStatus}>{o.paymentStatus === "pending" ? "Not paid" : o.paymentStatus}</Badge>
                      <span className="block mt-1 text-[11px] text-muted">{METHOD_LABEL[o.paymentMethod]}</span>
                    </td>
                    <td><Badge status={o.status} /></td>
                    <td className="text-right tabular-nums whitespace-nowrap">{formatKES(o.total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </OrdersBulkForm>
      ) : (
        <Empty>{sp.view === "action" ? "Nothing needs action right now." : "No orders found."}</Empty>
      )}

      {pages > 1 ? (
        <div className="mt-6 flex items-center justify-between text-[13px]">
          <span className="text-muted">Page {page} of {pages}</span>
          <div className="flex gap-2">
            {page > 1 ? <Link href={qs({ page: String(page - 1) })} className="btn-outline h-9 px-4 text-[11px]">Previous</Link> : null}
            {page < pages ? <Link href={qs({ page: String(page + 1) })} className="btn-outline h-9 px-4 text-[11px]">Next</Link> : null}
          </div>
        </div>
      ) : null}
    </>
  );
}

