import Link from "next/link";
import { Logo } from "./Logo";
import { SocialIcon } from "./SocialIcons";
import type { SiteSettings } from "@/lib/settings";
import { CookieSettingsLink } from "./CookieConsent";

export function Footer({ s }: { s: SiteSettings }) {
  const socials = (["instagram", "facebook", "tiktok", "x"] as const).filter((k) => s.social[k]);
  const tracking = Boolean(s.seo.googleAnalyticsId || s.seo.metaPixelId);
  return (
    <footer className="border-t border-line mt-24 bg-white">
      <div className="container-x grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2 max-w-sm">
          <Logo className="text-[34px]" />
          <p className="mt-5 text-[14px] leading-relaxed text-muted">
            Authentic designer and niche fragrances, curated in Nairobi and delivered across Kenya.
          </p>
          {socials.length ? (
            <div className="mt-6 flex gap-2">
              {socials.map((k) => (
                <a
                  key={k}
                  href={s.social[k]}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={k}
                  className="grid h-10 w-10 place-items-center border border-line hover:border-ink transition-colors"
                >
                  <SocialIcon name={k} />
                </a>
              ))}
            </div>
          ) : null}
        </div>
        <div>
          <h3 className="eyebrow text-ink mb-5">Shop</h3>
          <ul className="space-y-3 text-[14px] text-[#4a4a4a]">
            <li><Link className="hover:text-orange-dark" href="/shop">Shop All</Link></li>
            <li><Link className="hover:text-orange-dark" href="/shop?gender=women">Women&apos;s Fragrances</Link></li>
            <li><Link className="hover:text-orange-dark" href="/shop?gender=men">Men&apos;s Fragrances</Link></li>
            <li><Link className="hover:text-orange-dark" href="/shop?gender=unisex">Unisex Fragrances</Link></li>
            <li><Link className="hover:text-orange-dark" href="/offers">Special Offers</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="eyebrow text-ink mb-5">Customer care</h3>
          <ul className="space-y-3 text-[14px] text-[#4a4a4a]">
            <li><Link className="hover:text-orange-dark" href="/contact">Contact us</Link></li>
            <li><Link className="hover:text-orange-dark" href="/policies/shipping">Delivery &amp; shipping</Link></li>
            <li><Link className="hover:text-orange-dark" href="/policies/returns">Returns &amp; exchanges</Link></li>
            <li><Link className="hover:text-orange-dark" href="/policies/refunds">Refund policy</Link></li>
            <li><Link className="hover:text-orange-dark" href="/policies/privacy">Privacy policy</Link></li>
            <li><Link className="hover:text-orange-dark" href="/policies/cookies">Cookie policy</Link></li>
            <li><Link className="hover:text-orange-dark" href="/policies/terms">Terms &amp; conditions</Link></li>
            <li><Link className="hover:text-orange-dark" href="/about">About Anné</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="eyebrow text-ink mb-5">Visit &amp; contact</h3>
          <address className="not-italic space-y-3 text-[14px] text-[#4a4a4a]">
            <p>{s.contact.address}</p>
            <p><a className="hover:text-orange-dark" href={`tel:${s.contact.phone.replace(/\s/g, "")}`}>{s.contact.phone}</a></p>
            <p><a className="hover:text-orange-dark" href={`mailto:${s.contact.email}`}>{s.contact.email}</a></p>
            <p className="text-muted">{s.contact.hours}</p>
          </address>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="container-x flex flex-col sm:flex-row gap-3 justify-between py-6 text-[12px] text-muted">
          <p>
            © {new Date().getFullYear()} Anné. All rights reserved.
            {tracking ? <> · <CookieSettingsLink /></> : null}
          </p>
          <p>Secure payments · M-Pesa · Visa · Mastercard · Cash on delivery</p>
        </div>
      </div>
    </footer>
  );
}
