import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Contact us" };

export default async function ContactPage() {
  const s = await getSettings();
  const wa = s.contact.whatsapp.replace(/[^\d]/g, "");
  return (
    <div className="container-x pt-12 lg:pt-16 max-w-3xl">
      <p className="eyebrow">Customer care</p>
      <h1 className="mt-4 font-serif text-5xl">Contact us</h1>
      <p className="mt-5 text-[16px] text-muted">
        Need help choosing a fragrance or have a question about your order? Our team is happy to help.
      </p>
      <dl className="mt-12 grid gap-8 sm:grid-cols-2">
        <div className="bg-mist p-6">
          <dt className="eyebrow text-ink">Phone</dt>
          <dd className="mt-3 text-lg"><a className="hover:text-orange-dark" href={`tel:${s.contact.phone.replace(/\s/g, "")}`}>{s.contact.phone}</a></dd>
        </div>
        <div className="bg-mist p-6">
          <dt className="eyebrow text-ink">WhatsApp</dt>
          <dd className="mt-3 text-lg">{wa ? <a className="hover:text-orange-dark" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">{s.contact.whatsapp}</a> : "—"}</dd>
        </div>
        <div className="bg-mist p-6">
          <dt className="eyebrow text-ink">Email</dt>
          <dd className="mt-3 text-lg"><a className="hover:text-orange-dark" href={`mailto:${s.contact.email}`}>{s.contact.email}</a></dd>
        </div>
        <div className="bg-mist p-6">
          <dt className="eyebrow text-ink">Boutique</dt>
          <dd className="mt-3 text-lg">{s.contact.address}</dd>
          <dd className="mt-1 text-[14px] text-muted">{s.contact.hours}</dd>
          {s.seo.googleBusinessUrl ? (
            <dd className="mt-3"><a className="link-underline" href={s.seo.googleBusinessUrl} target="_blank" rel="noopener noreferrer">Find us on Google Maps</a></dd>
          ) : null}
        </div>
      </dl>
      {s.seo.googleReviewUrl ? (
        <div className="mt-10 border border-line p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-serif text-2xl">Loved your fragrance?</p>
            <p className="mt-1 text-[14px] text-muted">A short review on Google helps other fragrance lovers find us.</p>
          </div>
          <a href={s.seo.googleReviewUrl} target="_blank" rel="noopener noreferrer" className="btn-dark px-8 shrink-0">Review us on Google</a>
        </div>
      ) : null}
    </div>
  );
}
