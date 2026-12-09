import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { getOrderForCustomer } from "@/lib/orders";
import { formatDate, formatKES } from "@/lib/utils";
import { mpesaConfigured } from "@/lib/payments/config";
import { PaymentStatus } from "./PaymentStatus";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

type Props = { params: Promise<{ reference: string }>; searchParams: Promise<Record<string, string | undefined>> };

const METHOD = { mpesa: "M-Pesa", card: "Card", cod: "Cash on delivery", test: "Test payment" } as const;

export default async function OrderPage({ params, searchParams }: Props) {
  const { reference } = await params;
  const sp = await searchParams;
  const order = await getOrderForCustomer(reference, sp.t ?? "");
  if (!order) notFound();
  const paid = order.paymentStatus === "paid";
  const confirmed = paid || order.paymentMethod === "cod";

  return (
    <div className="container-x pt-12 lg:pt-16 max-w-4xl">
      <div className="text-center">
        {confirmed ? <CheckCircle2 className="mx-auto text-orange" size={44} strokeWidth={1.25} /> : null}
        <p className="eyebrow mt-5">Order {order.reference}</p>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl">
          {order.status === "cancelled" ? "This order was cancelled" : confirmed ? "Thank you for your order" : "Complete your payment"}
        </h1>
        <p className="mt-4 text-muted max-w-xl mx-auto">
          {order.status === "cancelled"
            ? "If you were charged, contact us with your order reference and we will refund you in full."
            : confirmed
              ? `We've received your order and will call you on ${order.phone.replace(/^254/, "0")} to arrange delivery. Save this page's link to check your order status at any time.`
              : "Your items are reserved while we wait for payment."}
        </p>
        <p className="mt-2 text-[13px] text-muted">Placed {formatDate(order.createdAt, true)}</p>
      </div>

      {!paid && order.paymentMethod !== "cod" && order.status !== "cancelled" ? (
        <PaymentStatus
          reference={order.reference}
          token={sp.t ?? ""}
          method={order.paymentMethod}
          phone={order.phone}
          mpesaAvailable={mpesaConfigured()}
          initialError={sp.mpesaError ?? sp.cardError ?? null}
        />
      ) : null}

      <div className="mt-12 grid gap-10 md:grid-cols-[1fr_300px]">
        <section aria-labelledby="items-h">
          <h2 id="items-h" className="font-serif text-2xl mb-4">Items</h2>
          <ul className="divide-y divide-line border-y border-line">
            {order.items.map((i) => (
              <li key={i.id} className="flex gap-4 py-4">
                <div className="relative h-20 w-16 shrink-0 bg-mist">
                  {i.imageUrl ? <Image src={i.imageUrl} alt="" fill sizes="64px" className="object-cover" /> : null}
                </div>
                <div className="flex-1 text-[14px]">
                  <p className="eyebrow text-[10px]">{i.brandName}</p>
                  <p className="font-serif text-lg">{i.productName}</p>
                  <p className="text-muted">{i.sizeMl}ml × {i.quantity}</p>
                </div>
                <p>{formatKES(i.lineTotal)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-6 space-y-2 text-[14px]">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatKES(order.subtotal)}</dd></div>
            {order.codeDiscount ? (
              <div className="flex justify-between text-orange-dark"><dt>Code {order.discountCode}</dt><dd>− {formatKES(order.codeDiscount)}</dd></div>
            ) : null}
            <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{order.shippingFee ? formatKES(order.shippingFee) : "Free"}</dd></div>
            <div className="flex justify-between border-t border-line pt-3 text-[17px] font-medium"><dt>Total</dt><dd>{formatKES(order.total)}</dd></div>
          </dl>
        </section>
        <aside className="space-y-8 text-[14px]">
          <div>
            <h2 className="eyebrow text-ink mb-3">Delivery</h2>
            <p>{order.customerName}</p>
            <p className="text-muted">{order.addressLine}</p>
            <p className="text-muted">{[order.city, order.county].filter(Boolean).join(", ")}</p>
            {order.deliveryInstructions ? <p className="mt-2 text-muted italic">“{order.deliveryInstructions}”</p> : null}
          </div>
          <div>
            <h2 className="eyebrow text-ink mb-3">Payment</h2>
            <p>{METHOD[order.paymentMethod]}</p>
            <p className="text-muted capitalize">{order.paymentStatus}</p>
          </div>
          <div>
            <h2 className="eyebrow text-ink mb-3">Status</h2>
            <p className="capitalize">{order.status}</p>
          </div>
          <p className="text-[12px] text-muted">Keep this page&apos;s link to check your order later.</p>
        </aside>
      </div>
      <div className="mt-14 flex flex-wrap justify-center gap-3">
        {confirmed || order.status === "cancelled" ? (
          <Link href={`/invoice/${order.reference}?t=${encodeURIComponent(sp.t ?? "")}`} className="btn-dark">View / download invoice</Link>
        ) : null}
        <Link href="/shop" className="btn-outline">Continue shopping</Link>
      </div>
    </div>
  );
}
