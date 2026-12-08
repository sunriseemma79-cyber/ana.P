"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";

const KEY = "anne_cookie_consent";
const OPEN_EVENT = "anne:cookie-settings";
type Consent = { analytics: boolean; marketing: boolean; at: number };

function readConsent(): Consent | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    return v && typeof v.analytics === "boolean" ? v : null;
  } catch {
    return null;
  }
}

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

/**
 * Asks for consent before loading Google Analytics or the Meta Pixel.
 * Renders nothing when neither is configured.
 */
export function CookieConsent({ gaId, pixelId }: { gaId: string; pixelId: string }) {
  const [consent, setConsent] = useState<Consent | null>(null);
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [marketing, setMarketing] = useState(true);
  const pathname = usePathname();
  const firstPath = useRef(true);

  useEffect(() => {
    const c = readConsent();
    setConsent(c);
    if (!c) setOpen(true);
    const reopen = () => {
      const cur = readConsent();
      setAnalytics(cur?.analytics ?? true);
      setMarketing(cur?.marketing ?? true);
      setCustom(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, []);

  // The Meta Pixel needs a PageView on every client-side navigation.
  useEffect(() => {
    if (firstPath.current) {
      firstPath.current = false;
      return;
    }
    if (consent?.marketing && pixelId) window.fbq?.("track", "PageView");
  }, [pathname, consent, pixelId]);

  if (!gaId && !pixelId) return null;

  const save = (c: Omit<Consent, "at">) => {
    const hadTracking = consent && (consent.analytics || consent.marketing);
    const next = { ...c, at: Date.now() };
    localStorage.setItem(KEY, JSON.stringify(next));
    setConsent(next);
    setOpen(false);
    // Scripts already running cannot be unloaded: reload so a withdrawal takes effect.
    if (hadTracking && ((consent.analytics && !c.analytics) || (consent.marketing && !c.marketing))) window.location.reload();
  };

  return (
    <>
      {consent?.analytics && gaId ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(gaId)},{anonymize_ip:true});`}
          </Script>
        </>
      ) : null}
      {consent?.marketing && pixelId ? (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',${JSON.stringify(pixelId)});fbq('track','PageView');`}
        </Script>
      ) : null}

      {open ? (
        <div role="dialog" aria-label="Cookie choices" className="fixed inset-x-3 bottom-3 z-[60] sm:left-auto sm:right-5 sm:bottom-5 sm:max-w-md bg-white border border-line shadow-[0_10px_40px_rgba(0,0,0,0.12)] p-5">
          <p className="font-serif text-xl">Your cookie choices</p>
          <p className="mt-2 text-[13px] leading-relaxed text-[#555]">
            We use essential storage to run the store. With your permission we also use
            {gaId ? " analytics to see how the site is used" : ""}
            {gaId && pixelId ? " and" : ""}
            {pixelId ? " marketing cookies to measure our adverts" : ""}.{" "}
            <Link href="/policies/cookies" className="underline">Cookie policy</Link>
          </p>
          {custom ? (
            <div className="mt-4 space-y-3 text-[13px]">
              <label className="flex items-center gap-3 text-muted"><input type="checkbox" checked disabled className="h-4 w-4" /> Essential (always on)</label>
              {gaId ? <label className="flex items-center gap-3"><input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} className="h-4 w-4 accent-[#f28c45]" /> Analytics (Google Analytics)</label> : null}
              {pixelId ? <label className="flex items-center gap-3"><input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="h-4 w-4 accent-[#f28c45]" /> Marketing (Meta Pixel)</label> : null}
            </div>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            {custom ? (
              <button type="button" className="btn-dark h-10 px-5 text-[10px]" onClick={() => save({ analytics: Boolean(gaId) && analytics, marketing: Boolean(pixelId) && marketing })}>
                Save choices
              </button>
            ) : (
              <>
                <button type="button" className="btn-primary h-10 px-5 text-[10px]" onClick={() => save({ analytics: Boolean(gaId), marketing: Boolean(pixelId) })}>
                  Accept all
                </button>
                <button type="button" className="btn-outline h-10 px-5 text-[10px]" onClick={() => save({ analytics: false, marketing: false })}>
                  Reject
                </button>
                <button type="button" className="h-10 px-2 text-[12px] underline text-muted" onClick={() => setCustom(true)}>
                  Choose
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}

export function CookieSettingsLink() {
  return (
    <button type="button" className="underline hover:text-orange-dark" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      Cookie settings
    </button>
  );
}
