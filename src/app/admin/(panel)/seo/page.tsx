import Image from "next/image";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { CheckCircle2, AlertTriangle, XCircle, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/db";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/seo";
import { Card, PageHeader } from "@/components/admin/ui";
import { ActionForm, Field, Submit } from "@/components/admin/forms";
import { SeoSnippetEditor } from "@/components/admin/SeoSnippetEditor";
import { saveSeoAction } from "../../actions/seo";

export const metadata = { title: "SEO" };

type Check = { level: "ok" | "warn" | "error"; text: string; detail?: string };

function CheckRow({ c }: { c: Check }) {
  const Icon = c.level === "ok" ? CheckCircle2 : c.level === "warn" ? AlertTriangle : XCircle;
  const tone = c.level === "ok" ? "text-[#2f7a3d]" : c.level === "warn" ? "text-orange-dark" : "text-red-700";
  return (
    <li className="flex gap-3 py-2.5 border-b border-line last:border-0">
      <Icon size={17} className={`${tone} shrink-0 mt-0.5`} />
      <div>
        <p className="text-[14px]">{c.text}</p>
        {c.detail ? <p className="mt-0.5 text-[12px] text-muted">{c.detail}</p> : null}
      </div>
    </li>
  );
}

export default async function SeoPage() {
  await requireAdmin("content");
  const [s, db] = await Promise.all([getSettings(), getDb()]);
  const seo = s.seo;
  const base = siteUrl();
  const products = await db.query.products.findMany({
    orderBy: [asc(schema.products.name)],
    with: { brand: true, images: true },
  });
  const visible = products.filter((p) => p.isVisible);

  const descOf = (p: (typeof products)[number]) => p.seoDescription || p.shortDescription || p.description;
  const noDesc = visible.filter((p) => descOf(p).trim().length < 50);
  const noImage = visible.filter((p) => p.images.length === 0);
  const longTitle = visible.filter((p) => (p.seoTitle || `${p.brand.name} ${p.name}`).length + seo.titleSuffix.length + 3 > 60);
  const custom = visible.filter((p) => p.seoTitle || p.seoDescription);
  const isLocal = /localhost|127\.0\.0\.1/.test(base);

  const checks: Check[] = [
    seo.allowIndexing
      ? { level: "ok", text: "Search engines are allowed to list the store." }
      : { level: "error", text: "Search engines are blocked from listing the store.", detail: "Turn on “Allow search engines” below when you are ready to launch." },
    isLocal
      ? { level: "warn", text: "The website address is still set to localhost.", detail: "Set SITE_URL to your real https address when you go live, so Google gets the correct links in the sitemap." }
      : { level: "ok", text: `Website address: ${base}` },
    { level: "ok", text: `Sitemap lists ${visible.length} products and the main pages.`, detail: `${base}/sitemap.xml` },
    seo.googleVerification
      ? { level: "ok", text: "Google Search Console verification code added." }
      : { level: "warn", text: "Google Search Console is not connected yet.", detail: "Add your verification code below so you can see how people find you on Google." },
    seo.googleAnalyticsId
      ? { level: "ok", text: `Google Analytics is on (${seo.googleAnalyticsId}).` }
      : { level: "warn", text: "Google Analytics is not set up.", detail: "Optional: add your G-… measurement ID to count visitors." },
    seo.metaDescription.length >= 70 && seo.metaDescription.length <= 160
      ? { level: "ok", text: "The site description is a good length." }
      : { level: "warn", text: `The site description is ${seo.metaDescription.length} characters.`, detail: "Aim for 70–160 characters." },
    noDesc.length
      ? { level: "warn", text: `${noDesc.length} product${noDesc.length > 1 ? "s have" : " has"} little or no description.`, detail: noDesc.map((p) => p.name).slice(0, 6).join(", ") }
      : { level: "ok", text: "Every product has a description." },
    noImage.length
      ? { level: "error", text: `${noImage.length} product${noImage.length > 1 ? "s have" : " has"} no photo.`, detail: noImage.map((p) => p.name).slice(0, 6).join(", ") }
      : { level: "ok", text: "Every product has a photo." },
    longTitle.length
      ? { level: "warn", text: `${longTitle.length} product title${longTitle.length > 1 ? "s are" : " is"} longer than Google shows.`, detail: "Add a shorter search title on the product page (Search engine listing)." }
      : { level: "ok", text: "All product titles fit in Google results." },
    seo.googleBusinessUrl
      ? { level: "ok", text: "Google Business Profile linked." }
      : { level: "warn", text: "Google Business Profile not linked.", detail: "Create or claim your free profile at business.google.com, then paste its link below." },
    seo.metaPixelId
      ? { level: "ok", text: `Meta Pixel is set up (${seo.metaPixelId}).` }
      : { level: "warn", text: "Meta Pixel not set up.", detail: "Optional: add it to measure Facebook and Instagram adverts." },
    { level: "ok", text: "Store, product and breadcrumb details are given to Google (structured data)." },
    { level: "ok", text: "Privacy, cookie, refund, returns, delivery and terms pages are published." },
  ];
  const score = Math.round((checks.filter((c) => c.level === "ok").length / checks.length) * 100);

  return (
    <>
      <PageHeader
        title="SEO"
        subtitle="Control how Anné appears on Google and when links are shared. Changes publish as soon as you save."
        actions={
          <div className="flex gap-2">
            <a href="/sitemap.xml" target="_blank" className="btn-outline h-10 px-4 text-[10px]"><ExternalLink size={12} /> Sitemap</a>
            <a href="/robots.txt" target="_blank" className="btn-outline h-10 px-4 text-[10px]"><ExternalLink size={12} /> robots.txt</a>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <ActionForm action={saveSeoAction} className="space-y-6 min-w-0">
          <Card title="Homepage in search results">
            <SeoSnippetEditor
              titleName="homeTitle"
              descriptionName="metaDescription"
              titleLabel="Homepage title"
              descriptionLabel="Site description"
              defaultTitle={seo.homeTitle}
              defaultDescription={seo.metaDescription}
              fallbackTitle="Anné — Luxury Fragrance Boutique"
              fallbackDescription="Describe the store in one or two sentences."
              url={base.replace(/^https?:\/\//, "")}
              required
            />
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <Field label="Brand name after page titles" hint={`e.g. “Shop all fragrances · ${seo.titleSuffix}”`}>
                <input name="titleSuffix" defaultValue={seo.titleSuffix} maxLength={40} className="input" />
              </Field>
              <Field label="Keywords" hint="Comma separated. Google mostly ignores these; Bing still reads them.">
                <input name="keywords" defaultValue={seo.keywords} className="input" />
              </Field>
            </div>
          </Card>

          <Card title="Link sharing image">
            <p className="text-[13px] text-muted mb-4">Shown when someone shares a link to the store on WhatsApp, Facebook, Instagram or X. Product links use the product photo instead.</p>
            <div className="flex gap-4 items-start">
              <div className="relative h-24 w-44 shrink-0 bg-mist">{seo.shareImageUrl ? <Image src={seo.shareImageUrl} alt="" fill sizes="176px" className="object-cover" /> : null}</div>
              <div className="flex-1 grid gap-3">
                <Field label="Image link"><input name="shareImageUrl" defaultValue={seo.shareImageUrl} className="input" placeholder="https://images.unsplash.com/photo-…" /></Field>
                <input name="shareImage__file" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload share image" className="text-[12px] file:mr-3 file:border file:border-ink file:bg-white file:px-3 file:py-1.5 file:text-[11px] file:uppercase" />
                <p className="text-[11px] text-muted">Best size: 1200 × 630 pixels.</p>
              </div>
            </div>
          </Card>

          <Card title="Google, Bing & analytics">
            <div className="grid gap-5">
              <Field label="Google Search Console verification" hint="In Search Console choose “HTML tag”, then paste the whole tag or just the code.">
                <input name="googleVerification" defaultValue={seo.googleVerification} className="input" placeholder='<meta name="google-site-verification" content="…" />' />
              </Field>
              <Field label="Bing Webmaster verification" hint="Optional. Paste the msvalidate.01 tag or code.">
                <input name="bingVerification" defaultValue={seo.bingVerification} className="input" />
              </Field>
              <Field label="Google Analytics measurement ID" hint="Optional. Looks like G-XXXXXXXXXX. Leave empty to turn analytics off.">
                <input name="googleAnalyticsId" defaultValue={seo.googleAnalyticsId} className="input" placeholder="G-XXXXXXXXXX" />
              </Field>
              <label className="flex items-start gap-3 text-[14px]">
                <input type="checkbox" name="allowIndexing" defaultChecked={seo.allowIndexing} className="mt-1 h-4 w-4 accent-[#f28c45]" />
                <span>
                  Allow search engines to list the store
                  <span className="block text-[12px] text-muted">Untick to hide the site from Google while you are still preparing it.</span>
                </span>
              </label>
            </div>
          </Card>

          <Card title="Google Business Profile">
            <p className="text-[13px] text-muted mb-4">
              Your Business Profile is what shows on Google Maps and on the right-hand side of Google results.
              The address, phone, email and opening hours below are also given to Google in the format it reads (structured data). Address, phone and email come from <Link href="/admin/content" className="underline">Website content › Contact information</Link>.
            </p>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Google Business Profile / Maps link" className="sm:col-span-2" hint="Open your profile on Google Maps, click Share and copy the link.">
                <input name="googleBusinessUrl" defaultValue={seo.googleBusinessUrl} className="input" placeholder="https://maps.app.goo.gl/…" />
              </Field>
              <Field label="“Write a review” link" className="sm:col-span-2" hint="In your Business Profile choose “Ask for reviews” and copy the link. It is added to the contact page.">
                <input name="googleReviewUrl" defaultValue={seo.googleReviewUrl} className="input" placeholder="https://g.page/r/…/review" />
              </Field>
              <Field label="Opening hours (for Google)" hint="Format: Mo-Sa 09:00-19:00. Separate different days with ;">
                <input name="openingHours" defaultValue={seo.openingHours} className="input" placeholder="Mo-Fr 09:00-19:00; Sa 10:00-16:00" />
              </Field>
              <Field label="Price range" hint="Shown by Google next to your business.">
                <input name="priceRange" defaultValue={seo.priceRange} className="input" placeholder="KES 5,000 – 40,000" />
              </Field>
            </div>
          </Card>

          <Card title="Meta (Facebook & Instagram)">
            <div className="grid gap-5">
              <Field label="Meta Pixel ID" hint="Events Manager › Data sources › your pixel. Only loads for visitors who accept marketing cookies.">
                <input name="metaPixelId" defaultValue={seo.metaPixelId} className="input" placeholder="123456789012345" inputMode="numeric" />
              </Field>
              <Field label="Facebook domain verification" hint="Business settings › Brand safety › Domains › Meta-tag verification. Paste the tag or just the code.">
                <input name="facebookDomainVerification" defaultValue={seo.facebookDomainVerification} className="input" placeholder='<meta name="facebook-domain-verification" content="…" />' />
              </Field>
              <p className="text-[12px] text-muted">Links shared on Facebook, Instagram and WhatsApp already show the title, description and image set on this page (Open Graph).</p>
            </div>
          </Card>

          <Submit className="px-10">Save SEO settings</Submit>
        </ActionForm>

        <div className="space-y-6">
          <Card title="SEO health">
            <div className="flex items-baseline gap-3 mb-3">
              <span className="font-serif text-4xl">{score}%</span>
              <span className="text-[13px] text-muted">{checks.filter((c) => c.level === "ok").length} of {checks.length} checks passed</span>
            </div>
            <ul>{checks.map((c, i) => <CheckRow key={i} c={c} />)}</ul>
          </Card>

          <Card title="Products">
            <p className="text-[13px] text-muted">
              {custom.length} of {visible.length} products have their own search title or description. Products without one use their name and short description.
            </p>
            <ul className="mt-3 max-h-72 overflow-y-auto text-[13px]">
              {visible.map((p) => {
                const ok = descOf(p).trim().length >= 50 && p.images.length > 0;
                return (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-1.5 border-b border-line last:border-0">
                    <Link href={`/admin/products/${p.id}#seo`} className="truncate hover:text-orange-dark">{p.brand.name} {p.name}</Link>
                    <span className={`shrink-0 text-[11px] ${ok ? "text-[#2f7a3d]" : "text-orange-dark"}`}>{ok ? (p.seoTitle || p.seoDescription ? "Custom" : "OK") : "Needs work"}</span>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card title="Getting listed on Google">
            <ol className="list-decimal pl-5 space-y-2 text-[13px] text-[#444]">
              <li>Put the site live on its real domain and set <code>SITE_URL</code>.</li>
              <li>Open <a className="underline" href="https://search.google.com/search-console" target="_blank" rel="noreferrer">Google Search Console</a>, add your domain and choose the “HTML tag” method.</li>
              <li>Paste the tag above and save, then click Verify in Search Console.</li>
              <li>In Search Console › Sitemaps, submit <code>sitemap.xml</code>.</li>
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}
