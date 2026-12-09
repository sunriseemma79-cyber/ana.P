import type { schema } from "@/db";
import type { SiteSettings } from "@/lib/settings";
import { formatDate, formatKES } from "@/lib/utils";

type Order = typeof schema.orders.$inferSelect & {
  items: (typeof schema.orderItems.$inferSelect)[];
  payments: (typeof schema.payments.$inferSelect)[];
};

const METHOD = { mpesa: "M-Pesa", card: "Card", cod: "Cash on delivery", test: "Test payment" } as const;

export const invoiceNumber = (reference: string) => `INV-${reference.replace(/^ANN-/, "")}`;

function stamp(o: Order) {
  if (o.paymentStatus === "refunded") return { text: "Refunded", cls: "border-[#9a9a9a] text-[#6b6b6b]" };
  if (o.status === "cancelled") return { text: "Cancelled", cls: "border-[#9a9a9a] text-[#6b6b6b]" };
  if (o.paymentStatus === "paid") return { text: "Paid", cls: "border-[#2f7a3d] text-[#2f7a3d]" };
  if (o.paymentMethod === "cod") return { text: "Pay on delivery", cls: "border-[#b25e00] text-[#b25e00]" };
  return { text: "Unpaid", cls: "border-red-700 text-red-700" };
}

/** A printable A4 invoice. Prices already include VAT where it applies. */
export function Invoice({ o, s }: { o: Order; s: SiteSettings }) {
  const st = stamp(o);
  const paidPayment = o.payments.find((p) => p.status === "paid");
  const vat = s.invoice.vatRegistered ? Math.round((o.total * 16) / 116) : 0;
  return (
    <article className="invoice mx-auto bg-white text-ink w-full max-w-[210mm] min-h-[297mm] p-[14mm] text-[13px] leading-relaxed shadow-sm print:shadow-none print:p-[12mm]">
      <header className="flex items-start justify-between gap-8">
        <div>
          <p className="font-serif text-[40px] leading-none">
            Anné<span className="text-orange">.</span>
          </p>
          <div className="mt-4 text-[12px] text-[#555] space-y-0.5">
            {s.invoice.businessName && s.invoice.businessName !== "Anné" ? <p className="font-medium text-ink">{s.invoice.businessName}</p> : null}
            <p>{s.contact.address}</p>
            <p>{s.contact.phone} · {s.contact.email}</p>
            {s.invoice.kraPin ? <p>KRA PIN: {s.invoice.kraPin}</p> : null}
          </div>
        </div>
        <div className="text-right">
          <h1 className="font-serif text-[30px] leading-none">Invoice</h1>
          <dl className="mt-4 text-[12px] grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5 justify-end">
            <dt className="text-[#777]">Invoice no.</dt><dd className="font-medium">{invoiceNumber(o.reference)}</dd>
            <dt className="text-[#777]">Order</dt><dd>{o.reference}</dd>
            <dt className="text-[#777]">Date</dt><dd>{formatDate(o.createdAt)}</dd>
            {o.paidAt ? <><dt className="text-[#777]">Paid</dt><dd>{formatDate(o.paidAt)}</dd></> : null}
          </dl>
          <span className={`mt-4 inline-block border-2 px-3 py-1 text-[12px] font-semibold uppercase tracking-[0.18em] ${st.cls}`}>{st.text}</span>
        </div>
      </header>

      <section className="mt-10 grid grid-cols-2 gap-8 border-t border-line pt-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#777]">Billed to</p>
          <p className="mt-2 font-medium">{o.customerName}</p>
          <p>+{o.phone}</p>
          <p className="break-all">{o.email}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#777]">Deliver to</p>
          <p className="mt-2">{o.addressLine}</p>
          <p>{[o.city, o.county].filter(Boolean).join(", ")}</p>
          {o.deliveryInstructions ? <p className="mt-1 text-[12px] text-[#555]">“{o.deliveryInstructions}”</p> : null}
        </div>
      </section>

      <table className="mt-8 w-full border-collapse text-[13px]">
        <thead>
          <tr className="border-b-2 border-ink text-left text-[10px] uppercase tracking-[0.14em] text-[#555]">
            <th className="py-2 font-medium">Item</th>
            <th className="py-2 font-medium text-center w-16">Qty</th>
            <th className="py-2 font-medium text-right w-32">Unit price</th>
            <th className="py-2 font-medium text-right w-32">Amount</th>
          </tr>
        </thead>
        <tbody>
          {o.items.map((i) => (
            <tr key={i.id} className="border-b border-line align-top">
              <td className="py-3">
                <span className="font-medium">{i.brandName} {i.productName}</span>
                <span className="block text-[12px] text-[#777]">{i.sizeMl}ml{i.originalUnitPrice > i.unitPrice ? ` · was ${formatKES(i.originalUnitPrice)}` : ""}</span>
              </td>
              <td className="py-3 text-center tabular-nums">{i.quantity}</td>
              <td className="py-3 text-right tabular-nums">{formatKES(i.unitPrice)}</td>
              <td className="py-3 text-right tabular-nums">{formatKES(i.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="mt-6 flex justify-between gap-8">
        <div className="text-[12px] text-[#555] max-w-[95mm]">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#777]">Payment</p>
          <p className="mt-2 text-ink">{METHOD[o.paymentMethod]}</p>
          {paidPayment?.receipt ? <p>Receipt: <span className="font-mono">{paidPayment.receipt}</span></p> : null}
          {o.paymentStatus !== "paid" && o.paymentMethod === "cod" && o.status !== "cancelled" ? <p>Amount due on delivery: <strong className="text-ink">{formatKES(o.total)}</strong> (cash or M-Pesa).</p> : null}
        </div>
        <dl className="w-[80mm] space-y-1.5 tabular-nums">
          <div className="flex justify-between"><dt className="text-[#555]">Subtotal</dt><dd>{formatKES(o.subtotal)}</dd></div>
          {o.savings ? <div className="flex justify-between text-[12px] text-[#777]"><dt>You saved (offers)</dt><dd>{formatKES(o.savings)}</dd></div> : null}
          {o.codeDiscount ? <div className="flex justify-between"><dt className="text-[#555]">Discount ({o.discountCode})</dt><dd>− {formatKES(o.codeDiscount)}</dd></div> : null}
          <div className="flex justify-between"><dt className="text-[#555]">Delivery</dt><dd>{o.shippingFee ? formatKES(o.shippingFee) : "Free"}</dd></div>
          <div className="flex justify-between border-t-2 border-ink pt-2 text-[16px] font-semibold"><dt>Total (KES)</dt><dd>{formatKES(o.total)}</dd></div>
          {vat ? <div className="flex justify-between text-[12px] text-[#777]"><dt>Includes VAT at 16%</dt><dd>{formatKES(vat)}</dd></div> : <p className="text-[11px] text-[#777] text-right">All prices are in Kenyan Shillings.</p>}
        </dl>
      </section>

      <footer className="mt-16 border-t border-line pt-5 text-[11px] text-[#777] space-y-1">
        {s.invoice.footer ? <p>{s.invoice.footer}</p> : null}
        <p>Returns and refunds: see our Returns &amp; Refund policies on our website.</p>
      </footer>
    </article>
  );
}
