import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { getDb, schema } from "@/db";
import { Badge, Card, PageHeader, Table } from "@/components/admin/ui";
import { ActionForm, Field, Submit } from "@/components/admin/forms";
import { addOrderNoteAction, markCodPaidAction, updateOrderStatusAction } from "../../../actions/orders";
import { ORDER_FLOW } from "@/lib/orders";
import { formatDate, formatKES } from "@/lib/utils";

export const metadata = { title: "Order" };
const METHOD = { mpesa: "M-Pesa", card: "Card", cod: "Cash on delivery", test: "Test (development)" } as const;

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAdmin("orders");
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const db = await getDb();
  const o = await db.query.orders.findFirst({
    where: eq(schema.orders.id, id),
    with: {
      items: true,
      payments: { orderBy: [desc(schema.payments.createdAt)] },
      history: { orderBy: [asc(schema.orderStatusHistory.createdAt)] },
    },
  });
  if (!o) notFound();
  const next = ORDER_FLOW[o.status] ?? [];
  const label: Record<string, string> = { processing: "Mark processing", dispatched: "Mark dispatched", delivered: "Mark delivered", cancelled: "Cancel order" };

  return (
    <>
      <Link href="/admin/orders" className="text-[13px] text-muted hover:text-ink">← Orders</Link>
      <PageHeader
        title={`Order ${o.reference}`}
        subtitle={`Placed ${formatDate(o.createdAt, true)} · ${METHOD[o.paymentMethod]}`}
        actions={<><Badge status={o.paymentStatus}>{`Payment: ${o.paymentStatus}`}</Badge><Badge status={o.status} /></>}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6 min-w-0">
          <Card title="Items">
            <ul className="divide-y divide-line">
              {o.items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 py-3 text-[14px]">
                  <span className="relative h-14 w-11 shrink-0 bg-mist">{i.imageUrl ? <Image src={i.imageUrl} alt="" fill sizes="44px" className="object-cover" /> : null}</span>
                  <span className="flex-1">
                    {i.productId ? <Link href={`/admin/products/${i.productId}`} className="font-medium hover:text-orange-dark">{i.productName}</Link> : <span className="font-medium">{i.productName}</span>}
                    <span className="block text-[12px] text-muted">{i.brandName} · {i.sizeMl}ml</span>
                  </span>
                  <span className="text-muted tabular-nums">{formatKES(i.unitPrice)} × {i.quantity}</span>
                  <span className="w-28 text-right tabular-nums">{formatKES(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 border-t border-line pt-4 space-y-1.5 text-[14px] ml-auto max-w-xs">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{formatKES(o.subtotal)}</dd></div>
              {o.savings ? <div className="flex justify-between text-muted"><dt>Offer savings (included)</dt><dd className="tabular-nums">{formatKES(o.savings)}</dd></div> : null}
              {o.codeDiscount ? <div className="flex justify-between"><dt className="text-muted">Code {o.discountCode}</dt><dd className="tabular-nums">− {formatKES(o.codeDiscount)}</dd></div> : null}
              <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="tabular-nums">{o.shippingFee ? formatKES(o.shippingFee) : "Free"}</dd></div>
              <div className="flex justify-between font-medium text-[16px] border-t border-line pt-2"><dt>Total</dt><dd className="tabular-nums">{formatKES(o.total)}</dd></div>
            </dl>
          </Card>
          <Card title="Payments">
            {o.payments.length ? (
              <Table>
                <thead><tr><th>Date</th><th>Method</th><th>Reference</th><th>Receipt</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>
                  {o.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="text-muted whitespace-nowrap">{formatDate(p.createdAt, true)}</td>
                      <td>{METHOD[p.provider]}</td>
                      <td className="font-mono text-[11px] break-all">{p.providerRef}</td>
                      <td className="font-mono text-[12px]">{p.receipt ?? "—"}</td>
                      <td className="tabular-nums">{formatKES(p.amount)}</td>
                      <td><Badge status={p.status} />{p.message ? <span className="block text-[11px] text-muted">{p.message}</span> : null}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <p className="text-[13px] text-muted">{o.paymentMethod === "cod" ? "Cash on delivery — collect payment from the customer on delivery." : "No payment attempts recorded."}</p>
            )}
            {o.paymentMethod === "cod" && o.paymentStatus === "pending" && o.status !== "cancelled" ? (
              <ActionForm action={markCodPaidAction} className="mt-4">
                <input type="hidden" name="id" value={o.id} />
                <Submit variant="outline">Record cash payment received</Submit>
              </ActionForm>
            ) : null}
          </Card>
          <Card title="Timeline">
            <ol className="space-y-4">
              {o.history.map((h) => (
                <li key={h.id} className="flex gap-4 text-[13px]">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-orange" />
                  <div>
                    <p>
                      {h.fromStatus && h.fromStatus !== h.toStatus ? <><span className="capitalize">{h.fromStatus}</span> → </> : null}
                      <span className="font-medium capitalize">{h.toStatus}</span>
                      {h.note ? <span className="text-muted"> — {h.note}</span> : null}
                    </p>
                    <p className="text-[12px] text-muted">{formatDate(h.createdAt, true)} · {h.by}</p>
                  </div>
                </li>
              ))}
            </ol>
            <ActionForm action={addOrderNoteAction} resetOnSuccess className="mt-6 flex gap-3">
              <input type="hidden" name="id" value={o.id} />
              <input name="note" placeholder="Add an internal note…" className="input h-11" maxLength={500} />
              <Submit variant="outline">Add</Submit>
            </ActionForm>
          </Card>
        </div>
        <div className="space-y-6">
          {next.length ? (
            <Card title="Update status">
              <ActionForm action={updateOrderStatusAction} className="space-y-4">
                <input type="hidden" name="id" value={o.id} />
                <Field label="Note (optional)"><input name="note" className="input" placeholder="e.g. Rider: Peter, 0711…" /></Field>
                <Field label="New status">
                  <select name="to" className="input" defaultValue={next[0]}>
                    {next.map((s) => (
                      <option key={s} value={s}>{label[s]}</option>
                    ))}
                  </select>
                </Field>
                <Submit className="w-full">Update order</Submit>
                {next.includes("cancelled") ? (
                  <p className="text-[12px] text-muted">Cancelling returns the items to stock.{o.paymentStatus === "paid" ? " This order is paid — refund the customer through the payment provider." : ""}</p>
                ) : null}
                {o.paymentMethod !== "cod" && o.paymentStatus !== "paid" ? (
                  <p className="text-[12px] text-muted">Awaiting payment. Unpaid online orders are cancelled automatically after 45 minutes and their stock released.</p>
                ) : null}
              </ActionForm>
            </Card>
          ) : null}
          <Card title="Customer">
            <p className="font-medium">{o.customerName}</p>
            <p className="text-[14px]"><a href={`mailto:${o.email}`} className="hover:text-orange-dark">{o.email}</a></p>
            <p className="text-[14px]"><a href={`tel:+${o.phone}`} className="hover:text-orange-dark">+{o.phone}</a></p>
            {o.customerId && can(user.role, "customers") ? <Link href={`/admin/customers/${o.customerId}`} className="mt-3 inline-block text-[12px] underline">Order history</Link> : null}
          </Card>
          <Card title="Delivery">
            <p className="text-[14px]">{o.addressLine}</p>
            <p className="text-[14px] text-muted">{[o.city, o.county].filter(Boolean).join(", ")}</p>
            {o.deliveryInstructions ? <p className="mt-3 text-[13px] bg-mist p-3">“{o.deliveryInstructions}”</p> : <p className="mt-3 text-[12px] text-muted">No delivery instructions.</p>}
          </Card>
        </div>
      </div>
    </>
  );
}
