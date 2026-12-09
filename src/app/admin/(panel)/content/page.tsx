import Image from "next/image";
import { requireAdmin } from "@/lib/auth";
import { getSettings, POLICY_KEYS, POLICY_TITLES } from "@/lib/settings";
import { PageHeader } from "@/components/admin/ui";
import { ActionForm, Field, Submit } from "@/components/admin/forms";
import { saveContentAction, reapplyWatermarkAction } from "../../actions/content";
import { WatermarkFields } from "@/components/admin/WatermarkFields";

export const metadata = { title: "Website content" };

function Section({ title, children, hint }: { title: string; children: React.ReactNode; hint?: string }) {
  return (
    <section className="bg-white border border-line p-6">
      <h2 className="text-[13px] font-semibold uppercase tracking-[0.12em]">{title}</h2>
      {hint ? <p className="mt-1 text-[12px] text-muted">{hint}</p> : null}
      <div className="mt-5 grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function ImageField({ name, value, label }: { name: string; value: string; label: string }) {
  return (
    <div className="sm:col-span-2 flex gap-4 items-start">
      <div className="relative h-24 w-20 shrink-0 bg-mist">{value ? <Image src={value} alt="" fill sizes="80px" className="object-cover" /> : null}</div>
      <div className="flex-1 grid gap-3">
        <Field label={label}><input name={name} defaultValue={value} className="input" placeholder="https://images.unsplash.com/photo-…" /></Field>
        <input name={`${name}__file`} type="file" accept="image/jpeg,image/png,image/webp,image/avif" aria-label={`Upload ${label}`} className="text-[12px] file:mr-3 file:border file:border-ink file:bg-white file:px-3 file:py-1.5 file:text-[11px] file:uppercase" />
      </div>
    </div>
  );
}

export default async function ContentPage() {
  await requireAdmin("content");
  const s = await getSettings();
  const area = "input h-auto py-3";
  return (
    <>
      <PageHeader title="Website content" subtitle="Update homepage text, images, contact details and policies. Changes publish as soon as you save." />
      <ActionForm action={saveContentAction} className="space-y-6">
        <Section title="Announcement bar">
          <Field label="Message" className="sm:col-span-2"><input name="announcement.text" defaultValue={s.announcement.text} className="input" /></Field>
          <label className="flex items-center gap-3 text-[14px]"><input type="checkbox" name="announcement.enabled" defaultChecked={s.announcement.enabled} className="h-4 w-4 accent-[#f28c45]" /> Show announcement bar</label>
        </Section>
        <Section title="Homepage hero">
          <Field label="Small heading"><input name="hero.eyebrow" defaultValue={s.hero.eyebrow} className="input" /></Field>
          <Field label="Headline"><input name="hero.headline" defaultValue={s.hero.headline} className="input" /></Field>
          <Field label="Supporting text" className="sm:col-span-2"><textarea name="hero.subtext" rows={2} defaultValue={s.hero.subtext} className={area} /></Field>
          <Field label="Button label"><input name="hero.ctaLabel" defaultValue={s.hero.ctaLabel} className="input" /></Field>
          <Field label="Button link" hint="A page on this site, e.g. /shop or /offers"><input name="hero.ctaHref" defaultValue={s.hero.ctaHref} className="input" /></Field>
          <ImageField name="hero.imageUrl" value={s.hero.imageUrl} label="Hero photograph" />
        </Section>
        <Section title="Featured collections">
          {(["women", "men", "unisex"] as const).map((g) => (
            <div key={g} className="sm:col-span-2 grid gap-4 sm:grid-cols-2 border-t border-line pt-5 first:border-0 first:pt-0">
              <Field label={`${g} — title`}><input name={`collections.${g}.title`} defaultValue={s.collections[g].title} className="input" /></Field>
              <Field label="Short text"><input name={`collections.${g}.blurb`} defaultValue={s.collections[g].blurb} className="input" /></Field>
              <ImageField name={`collections.${g}.imageUrl`} value={s.collections[g].imageUrl} label="Photograph" />
            </div>
          ))}
        </Section>
        <Section title="Special offers section">
          <Field label="Title"><input name="offers.title" defaultValue={s.offers.title} className="input" /></Field>
          <Field label="Subtitle"><input name="offers.subtitle" defaultValue={s.offers.subtitle} className="input" /></Field>
          <ImageField name="offers.imageUrl" value={s.offers.imageUrl} label="Offers page banner" />
        </Section>
        <Section title="Brand story & about page">
          <Field label="Heading"><input name="brandStory.heading" defaultValue={s.brandStory.heading} className="input" /></Field>
          <Field label="About page heading"><input name="about.heading" defaultValue={s.about.heading} className="input" /></Field>
          <Field label="Brand story" className="sm:col-span-2"><textarea name="brandStory.text" rows={3} defaultValue={s.brandStory.text} className={area} /></Field>
          <Field label="About page text" hint="Separate paragraphs with a blank line." className="sm:col-span-2"><textarea name="about.body" rows={8} defaultValue={s.about.body} className={area} /></Field>
          <ImageField name="brandStory.imageUrl" value={s.brandStory.imageUrl} label="Brand story photograph" />
        </Section>
        <Section title="Newsletter">
          <Field label="Heading"><input name="newsletter.heading" defaultValue={s.newsletter.heading} className="input" /></Field>
          <Field label="Text"><input name="newsletter.text" defaultValue={s.newsletter.text} className="input" /></Field>
        </Section>
        <Section title="Contact information">
          <Field label="Email"><input name="contact.email" type="email" defaultValue={s.contact.email} className="input" /></Field>
          <Field label="Phone"><input name="contact.phone" defaultValue={s.contact.phone} className="input" /></Field>
          <Field label="WhatsApp"><input name="contact.whatsapp" defaultValue={s.contact.whatsapp} className="input" /></Field>
          <Field label="Opening hours"><input name="contact.hours" defaultValue={s.contact.hours} className="input" /></Field>
          <Field label="Address" className="sm:col-span-2"><input name="contact.address" defaultValue={s.contact.address} className="input" /></Field>
        </Section>
        <Section title="Social media links" hint="Leave empty to hide an icon.">
          {(["instagram", "facebook", "tiktok", "x"] as const).map((k) => (
            <Field key={k} label={k === "x" ? "X (Twitter)" : k}><input name={`social.${k}`} type="url" defaultValue={s.social[k]} className="input" placeholder="https://…" /></Field>
          ))}
        </Section>
        <Section title="Delivery">
          <Field label="Flat delivery fee (KES)"><input name="shipping.flatFee" type="number" min={0} defaultValue={s.shipping.flatFee} className="input" /></Field>
          <Field label="Free delivery above (KES)"><input name="shipping.freeThreshold" type="number" min={0} defaultValue={s.shipping.freeThreshold} className="input" /></Field>
          <Field label="Delivery note" className="sm:col-span-2"><input name="shipping.note" defaultValue={s.shipping.note} className="input" /></Field>
        </Section>
        <Section title="Invoices" hint="Shown on every invoice. Your address, phone and email come from Contact information above.">
          <Field label="Business name on invoices" hint="Your registered business name, if different from Anné."><input name="invoice.businessName" defaultValue={s.invoice.businessName} className="input" /></Field>
          <Field label="KRA PIN" hint="Optional. e.g. P051234567X"><input name="invoice.kraPin" defaultValue={s.invoice.kraPin} className="input uppercase" maxLength={11} /></Field>
          <label className="sm:col-span-2 flex items-start gap-3 text-[14px]">
            <input type="checkbox" name="invoice.vatRegistered" defaultChecked={s.invoice.vatRegistered} className="mt-1 h-4 w-4 accent-[#f28c45]" />
            <span>I am registered for VAT<span className="block text-[12px] text-muted">Shows the 16% VAT included in each total. Leave unticked if you are not VAT-registered.</span></span>
          </label>
          <Field label="Note at the bottom of invoices" className="sm:col-span-2"><textarea name="invoice.footer" rows={2} defaultValue={s.invoice.footer} className={area} /></Field>
        </Section>
        <Section title="Product photo watermark" hint="Drawn on product photos when they are uploaded in Products. Homepage and banner images are never watermarked. Photos added as Unsplash links can't be watermarked.">
          <WatermarkFields value={s.watermark} sampleImage={s.collections.women.imageUrl} />
        </Section>
        <Section title="Policies" hint="Blank line = new paragraph · “## ” = heading · “- ” = bullet point. {{email}}, {{phone}}, {{whatsapp}}, {{address}}, {{hours}}, {{flatFee}} and {{freeThreshold}} are filled in automatically from the settings above.">
          {POLICY_KEYS.map((k) => (
            <Field key={k} label={POLICY_TITLES[k]} hint={`Shown at /policies/${k}`} className="sm:col-span-2"><textarea name={`policies.${k}`} rows={10} defaultValue={s.policies[k]} className={`${area} font-mono text-[13px]`} /></Field>
          ))}
        </Section>
        <div className="sticky bottom-0 -mx-4 sm:mx-0 bg-white/95 backdrop-blur border-t border-line p-4 flex justify-end">
          <Submit>Save &amp; publish</Submit>
        </div>
      </ActionForm>
      <section className="mt-6 bg-white border border-line p-6">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.12em]">Update watermark on existing photos</h2>
        <p className="mt-1 text-[12px] text-muted max-w-2xl">
          Changed the watermark? Save the settings above first, then redraw it on every product photo you have already uploaded. The original photos are kept, so this can be done as often as you like, or used to remove the watermark (untick it and save first).
        </p>
        <ActionForm action={reapplyWatermarkAction} className="mt-4">
          <Submit variant="outline">Apply to all uploaded photos</Submit>
        </ActionForm>
      </section>
    </>
  );
}
