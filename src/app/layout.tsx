import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/seo";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getSettings();
  const other: Record<string, string> = {};
  if (seo.bingVerification) other["msvalidate.01"] = seo.bingVerification;
  if (seo.facebookDomainVerification) other["facebook-domain-verification"] = seo.facebookDomainVerification;
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: seo.homeTitle, template: `%s · ${seo.titleSuffix}` },
    description: seo.metaDescription,
    keywords: seo.keywords ? seo.keywords.split(",").map((k) => k.trim()).filter(Boolean) : undefined,
    applicationName: "Anné",
    openGraph: {
      siteName: "Anné",
      type: "website",
      locale: "en_KE",
      title: seo.homeTitle,
      description: seo.metaDescription,
      images: seo.shareImageUrl ? [{ url: seo.shareImageUrl, width: 1200, height: 630, alt: "Anné" }] : undefined,
    },
    twitter: { card: "summary_large_image", title: seo.homeTitle, description: seo.metaDescription, images: seo.shareImageUrl ? [seo.shareImageUrl] : undefined },
    robots: seo.allowIndexing ? { index: true, follow: true } : { index: false, follow: false },
    verification: { google: seo.googleVerification || undefined, other },
  };
}

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
