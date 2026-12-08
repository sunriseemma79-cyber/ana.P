import { Suspense } from "react";
import { CartProvider } from "@/components/store/CartProvider";
import { Header } from "@/components/store/Header";
import { Footer } from "@/components/store/Footer";
import { CartToast } from "@/components/store/CartToast";
import { getSettings } from "@/lib/settings";
import { CookieConsent } from "@/components/store/CookieConsent";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <CartProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[70] bg-white px-4 py-2">
        Skip to content
      </a>
      {s.announcement.enabled && s.announcement.text ? (
        <div className="bg-baby-light text-ink text-center text-[12px] tracking-[0.08em] py-2.5 px-4">{s.announcement.text}</div>
      ) : null}
      <Suspense fallback={<div className="h-16 lg:h-20" />}>
        <Header />
      </Suspense>
      <main id="main">{children}</main>
      <Footer s={s} />
      <CartToast />
      <CookieConsent gaId={s.seo.googleAnalyticsId} pixelId={s.seo.metaPixelId} />
    </CartProvider>
  );
}
