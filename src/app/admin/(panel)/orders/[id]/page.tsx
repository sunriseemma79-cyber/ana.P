import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { ChevronLeft, ChevronRight, FileText, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { getDb, schema } from "@/db";
import { Badge, Card, PageHeader, Table } from "@/components/admin/ui";
import { ActionForm, Field, Submit } from "@/components/admin/forms";
import { CopyButton } from "@/components/admin/CopyButton";
import { addOrderNoteAction, markCodPaidAction, recordRefundAction, updateOrderStatusAction } from "../../../actions/orders";
import { ORDER_FLOW } from "@/lib/orders";
import { customerMessage, METHOD_LABEL, neighbours } from "@/lib/admin-orders";
import { invoiceNumber } from "@/components/Invoice";
import { siteUrl } from "@/lib/seo";
import { cn, formatDate, formatKES } from "@/lib/utils";

export const metadata = { title: "Order" };

const STEPS = ["pending", "processing", "dispatched", "delivered"] as const;
const STEP_LABEL = { pending: "Placed", processing: "Processing", dispatched: "Dispatched", delivered: "Delivered" } as const;
const NEXT_LABEL: Record<string, { label: string; hint: string; placeholder: string }> = {
  processing: { label: "Start processing", hint: "You've confirmed the order and are packing it.", placeholder: "e.g. Confirmed by phone with customer" },
  dispatched: { label: "Mark as dispatched", hint: "The parcel has left with the rider or courier.", placeholder: "e.g. Rider Peter, 0711 000 000" },
  delivered: { label: "Mark as delivered", hint: "The customer has received the parcel.", placeholder: "e.g. Received by customer" },
};

function Stepper({ status, history, placedAt }: { status: string; history: { toStatus: string; createdAt: Date }[]; placedAt: Date }) {
  const cancelled = status === "cancelled";
  const reached = (s: string) => history.some((h) => h.toStatus === s) || s === "pending";
  const current = STEPS.indexOf(status as (typeof STEPS)[number]);
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Order progress">
      {STEPS.map((s, i) => {
        const done = cancelled ? reached(s) : i <= current;
        const when = s === "pending" ? placedAt : [...history].reverse().find((h) => h.toStatus === s)?.createdAt;
        return (
          <li key={s} className="min-w-0" aria-current={!cancelled && i === current ? "step" : undefined}>
            <div className={cn("h-1.5", done ? (cancelled ? "bg-[#c9c9c9]" : "bg-orange") : "bg-line")} />
            <p className={cn("mt-2 text-[12px] font-medium", done ? "text-ink" : "text-muted")}>{STEP_LABEL[s]}</p>
            <p className="text-[11px] text-muted truncate">{when ? formatDate(when, true) : "—"}</p>
          </li>
        );
      })}
    </ol>
  );
}

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAdmin("orders");
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const db = await getDb();
  const [o, nav] = await Promise.all([
    db.query.orders.findFirst({
      where: eq(schema.orders.id, id),
      with: {
        items: true,
        payments: { orderBy: [desc(schema.payments.createdAt)] },
        history: { orderBy: [asc(schema.orderStatusHistory.createdAt)] },
      },
    }),
    neighbours(id),
  ]);
  if (!o) notFound();

  const next = (ORDER_FLOW[o.status] ?? []).filter((s) => s !== "cancelled");
  const canCancel = (ORDER_FLOW[o.status] ?? []).includes("cancelled");
  const confirmed = o.paymentStatus === "paid" || o.paymentMethod === "cod";
  const wa = o.phone.replace(/\D/g, "");
  const invoiceLink = `${siteUrl()}/invoice/${o.reference}?t=${encodeURIComponent(o.accessToken)}`;
  const first = o.customerName.split(/\s+/)[0];
  const invoiceMsg = `Hi ${first}, here is your Anné invoice ${invoiceNumber(o.reference)} for order ${o.reference}: ${invoiceLink}`;
  const address = [o.addressLine, o.city, o.county, "Kenya"].filter(Boolean).join(", ");
  const itemCount = o.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <>
      <div className="flex items-center justify-between gap-4 text-[13px]">
        <Link href="/admin/orders" className="text-muted hover:text-ink">← Orders</Link>
        <div className="flex items-center gap-1">
          {nav.newer ? <Link href={`/admin/orders/${nav.newer.id}`} className="inline-flex items-center gap-1 px-2 py-1 text-muted hover:text-ink" title={`Newer: ${nav.newer.reference}`}><ChevronLeft size={14} /> Newer</Link> : null}
          {nav.older ? <Link href={`/admin/orders/${nav.older.id}`} className="inline-flex items-center gap-1 px-2 py-1 text-muted hover:text-ink" title={`Older: ${nav.older.reference}`}>Older <ChevronRight size={14} /></Link> : null}
        </div>
      </div>
      <PageHeader
        title={`Order ${o.reference}`}
        subtitle={`Placed ${formatDate(o.createdAt, true)} · ${METHOD_LABEL[o.paymentMethod]} · ${itemCount} item${itemCount === 1 ? "" : "s"} · ${formatKES(o.total)}`}
        actions={
          <>
            <Badge status={o.paymentStatus}>{o.paymentStatus === "pending" ? (o.paymentMethod === "cod" ? "Pay on delivery" : "Not paid") : `Payment ${o.paymentStatus}`}</Badge>
            <Badge status={o.status} />
            <Link href={`/admin/invoice/${o.id}`} className="btn-outline h-9 px-4 text-[10px]"><FileText size={13} /> Invoice</Link>
          </>
        }
      />

      <div className="mb-6 bg-white border border-line p-5">
        <Stepper status={o.status} history={o.history} placedAt={o.createdAt} />
        {o.status === "cancelled" ? (
          <p className="mt-4 text-[13px] text-muted">
            This order was cancelled{o.paymentStatus === "paid" ? <> and <strong className="text-red-700">still needs a refund</strong> — record it below once done.</> : o.paymentStatus === "refunded" ? " and refunded." : "."}
          </p>
        ) : null}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6 min-w-0 order-2 xl:order-1">
          <Card title="Items">
            <ul className="divide-y divide-line">
              {o.items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 py-3 text-[14px]">
                  <span className="relative h-14 w-11 shrink-0 bg-mist">{i.imageUrl ? <Image src={i.imageUrl} alt="" fill sizes="44px" className="object-cover" /> : null}</span>
                  <span className="flex-1 min-w-0">
                    {i.productId ? <Link href={`/admin/products/${i.productId}`} className="font-medium hover:text-orange-dark">{i.productName}</Link> : <span className="font-medium">{i.productName}</span>}
                    <span className="block text-[12px] text-muted">{i.brandName} · {i.sizeMl}ml</span>
                  </span>
                  <span className="text-muted tabular-nums whitespace-nowrap">{formatKES(i.unitPrice)} × {i.quantity}</span>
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
                <thead><tr><th>Date</th><th>Method</th><th>Receipt</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>
                  {o.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="text-muted whitespace-nowrap">{formatDate(p.createdAt, true)}</td>
                      <td>{METHOD_LABEL[p.provider]}<span className="block font-mono text-[10px] text-muted break-all">{p.providerRef}</span></td>
                      <td className="font-mono text-[12px]">{p.receipt ?? "—"}</td>
                      <td className="tabular-nums">{formatKES(p.amount)}</td>
                      <td><Badge status={p.status} />{p.message ? <span className="block text-[11px] text-muted">{p.message}</span> : null}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <p className="text-[13px] text-muted">{o.paymentMethod === "cod" ? `Cash on delivery — collect ${formatKES(o.total)} from the customer on delivery.` : "No payment attempts recorded."}</p>
            )}
            {o.paymentMethod === "cod" && o.paymentStatus === "pending" && o.status !== "cancelled" ? (
              <ActionForm action={markCodPaidAction} className="mt-4">
                <input type="hidden" name="id" value={o.id} />
                <Submit variant="outline">Record {formatKES(o.total)} received</Submit>
              </ActionForm>
            ) : null}
          </Card>

          <Card title="Timeline & notes">
            <ol className="space-y-4">
              {[...o.history].reverse().map((h) => (
                <li key={h.id} className="flex gap-4 text-[13px]">
                  <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", h.fromStatus === h.toStatus ? "bg-[#c9c9c9]" : "bg-orange")} />
                  <div>
                    <p>
                      {h.fromStatus && h.fromStatus !== h.toStatus ? <><span className="capitalize">{h.fromStatus}</span> → <span className="font-medium capitalize">{h.toStatus}</span></> : h.fromStatus ? <span className="text-muted">Note</span> : <span className="font-medium capitalize">Order {h.toStatus === "pending" ? "placed" : h.toStatus}</span>}
                      {h.note ? <span className={h.fromStatus === h.toStatus ? "" : "text-muted"}> — {h.note}</span> : null}
                    </p>
                    <p className="text-[12px] text-muted">{formatDate(h.createdAt, true)} · {h.by}</p>
                  </div>
                </li>
              ))}
            </ol>
            <ActionForm action={addOrderNoteAction} resetOnSuccess className="mt-6 flex gap-3">
              <input type="hidden" name="id" value={o.id} />
              <input name="note" placeholder="Add an internal note (only staff see this)…" className="input h-11" maxLength={500} aria-label="Internal note" />
              <Submit variant="outline">Add</Submit>
            </ActionForm>
          </Card>
        </div>

        <div className="space-y-6 order-1 xl:order-2">
          {next.length || canCancel ? (
            <Card title="Next step">
              {next.map((s) =>
                confirmed ? (
                  <ActionForm key={s} action={updateOrderStatusAction} className="space-y-3">
                    <input type="hidden" name="id" value={o.id} />
                    <input type="hidden" name="to" value={s} />
                    <p className="text-[13px] text-muted">{NEXT_LABEL[s].hint}</p>
                    <Field label="Note (optional)"><input name="note" className="input" placeholder={NEXT_LABEL[s].placeholder} maxLength={500} /></Field>
                    <Submit className="w-full">{NEXT_LABEL[s].label}</Submit>
                  </ActionForm>
                ) : (
                  <p key={s} className="text-[13px] bg-[#fff4e5] text-[#8a4b00] p-3">
                    Waiting for the customer&apos;s {METHOD_LABEL[o.paymentMethod]} payment. Unpaid online orders are cancelled automatically after 45 minutes and their stock released.
                  </p>
                ),
              )}
              {canCancel ? (
                <details className="mt-5 border-t border-line pt-4 group">
                  <summary className="cursor-pointer text-[13px] text-red-700 list-none">Cancel this order…</summary>
                  <ActionForm action={updateOrderStatusAction} className="mt-3 space-y-3">
                    <input type="hidden" name="id" value={o.id} />
                    <input type="hidden" name="to" value="cancelled" />
                    <Field label="Reason (required)"><input name="note" required minLength={3} maxLength={500} className="input" placeholder="e.g. Customer asked to cancel" /></Field>
                    <p className="text-[12px] text-muted">The items go back into stock.{o.paymentStatus === "paid" ? " This order is paid — refund the customer, then record the refund here." : ""}</p>
                    <Submit variant="danger" className="w-full">Cancel order</Submit>
                  </ActionForm>
                </details>
              ) : null}
            </Card>
          ) : null}

          {o.status === "cancelled" && o.paymentStatus === "paid" ? (
            <Card title="Record refund">
              <ActionForm action={recordRefundAction} className="space-y-3">
                <input type="hidden" name="id" value={o.id} />
                <p className="text-[13px] text-muted">Send {formatKES(o.total)} back to the customer through M-Pesa or your card provider first, then record it here.</p>
                <Field label="Refund reference" hint="e.g. the M-Pesa transaction code"><input name="refundRef" required className="input uppercase" maxLength={60} /></Field>
                <Field label="Note (optional)"><input name="note" className="input" maxLength={300} /></Field>
                <Submit className="w-full">Mark as refunded</Submit>
              </ActionForm>
            </Card>
          ) : null}

          <Card title="Customer">
            <p className="font-medium">{o.customerName}</p>
            <p className="mt-1 flex items-center gap-3 text-[14px]">+{o.phone} <CopyButton text={`+${o.phone}`} /></p>
            <p className="text-[14px] break-all">{o.email}</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <a href={`https://wa.me/${wa}?text=${encodeURIComponent(customerMessage(o))}`} target="_blank" rel="noopener noreferrer" className="btn-outline h-10 px-2 text-[10px]"><MessageCircle size={13} /> WhatsApp</a>
              <a href={`tel:+${wa}`} className="btn-outline h-10 px-2 text-[10px]"><Phone size={13} /> Call</a>
              <a href={`mailto:${o.email}?subject=${encodeURIComponent(`Your Anné order ${o.reference}`)}`} className="btn-outline h-10 px-2 text-[10px]"><Mail size={13} /> Email</a>
            </div>
            <p className="mt-2 text-[11px] text-muted">WhatsApp opens with a ready-made message for this stage, which you can edit before sending.</p>
            {o.customerId && can(user.role, "customers") ? <Link href={`/admin/customers/${o.customerId}`} className="mt-3 inline-block text-[12px] underline">All orders from this customer</Link> : null}
          </Card>

          <Card title="Invoice">
            <p className="text-[13px] text-muted">Invoice <span className="text-ink font-medium">{invoiceNumber(o.reference)}</span>. Print it, save it as a PDF, or send the customer their own link.</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link href={`/admin/invoice/${o.id}`} className="btn-dark h-10 px-2 text-[10px]"><FileText size={13} /> Open invoice</Link>
              <a href={`https://wa.me/${wa}?text=${encodeURIComponent(invoiceMsg)}`} target="_blank" rel="noopener noreferrer" className="btn-outline h-10 px-2 text-[10px]"><MessageCircle size={13} /> Send by WhatsApp</a>
            </div>
            <div className="mt-3"><CopyButton text={invoiceLink} label="Copy customer's invoice link" /></div>
            {/localhost|127\.0\.0\.1/.test(invoiceLink) ? <p className="mt-2 text-[11px] text-[#8a4b00]">The customer link only works for customers once the site is live on its real address.</p> : null}
          </Card>

          <Card title="Delivery">
            <p className="text-[14px]">{o.addressLine}</p>
            <p className="text-[14px] text-muted">{[o.city, o.county].filter(Boolean).join(", ")}</p>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[12px] underline"><MapPin size={12} /> Open in Google Maps</a>
              <CopyButton text={`${o.customerName}\n+${o.phone}\n${address}${o.deliveryInstructions ? `\n${o.deliveryInstructions}` : ""}`} label="Copy for rider" />
            </div>
            {o.deliveryInstructions ? <p className="mt-3 text-[13px] bg-mist p-3">“{o.deliveryInstructions}”</p> : <p className="mt-3 text-[12px] text-muted">No delivery instructions.</p>}
          </Card>
        </div>
      </div>
    </>
  );
}
