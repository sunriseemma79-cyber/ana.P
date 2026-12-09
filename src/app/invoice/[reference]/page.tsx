import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getOrderForCustomer } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { Invoice } from "@/components/Invoice";
import { InvoiceToolbar } from "@/components/InvoiceToolbar";
import { InvoiceFit } from "@/components/InvoiceFit";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your invoice · Anné", robots: { index: false, follow: false } };

type Props = { params: Promise<{ reference: string }>; searchParams: Promise<Record<string, string | undefined>> };

/** Customer copy of the invoice. Needs the order's private link token, like the order page. */
export default async function CustomerInvoicePage({ params, searchParams }: Props) {
  const { reference } = await params;
  const { t } = await searchParams;
  const [o, s] = await Promise.all([getOrderForCustomer(reference, t ?? ""), getSettings()]);
  if (!o) notFound();
  return (
    <div className="min-h-screen bg-mist py-6 px-3 sm:py-8 sm:px-4 print:bg-white print:p-0">
      <InvoiceToolbar backHref={`/order/${o.reference}?t=${encodeURIComponent(t ?? "")}`} backLabel="Your order" />
      <InvoiceFit>
        <Invoice o={o} s={s} />
      </InvoiceFit>
    </div>
  );
}
