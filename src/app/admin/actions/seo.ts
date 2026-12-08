"use server";
import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { getSettings, saveSettings } from "@/lib/settings";
import { saveImage } from "@/lib/storage";
import type { ActionState } from "@/components/admin/forms";

const str = (fd: FormData, k: string, max = 500) =>
  String(fd.get(k) ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

/** Accepts either the bare code or the full <meta …content="CODE"> tag that Google/Bing show. */
function verificationCode(raw: string) {
  const fromTag = raw.match(/content\s*=\s*["']([^"']+)["']/i);
  const code = (fromTag ? fromTag[1] : raw).trim();
  if (code && !/^[\w\-.=+/]{6,120}$/.test(code)) throw new Error("That verification code doesn't look right. Paste just the code, or the whole <meta> tag.");
  return code;
}

function httpsUrl(v: string, label: string) {
  if (!v) return "";
  if (!/^https:\/\/[^\s<>"]+$/.test(v)) throw new Error(`The ${label} must start with https://`);
  return v;
}

export async function saveSeoAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let user;
  try {
    user = await assertAdmin("content");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const cur = await getSettings();
  try {
    const homeTitle = str(fd, "homeTitle", 120);
    const metaDescription = str(fd, "metaDescription", 320);
    if (homeTitle.length < 5) return { error: "Enter a homepage title." };
    if (metaDescription.length < 20) return { error: "Enter a site description of at least 20 characters." };

    const ga = str(fd, "googleAnalyticsId", 30).toUpperCase();
    if (ga && !/^G-[A-Z0-9]{4,20}$/.test(ga)) return { error: "The Google Analytics ID should look like G-XXXXXXXXXX." };

    const metaPixelId = str(fd, "metaPixelId", 30).replace(/\s/g, "");
    if (metaPixelId && !/^\d{8,20}$/.test(metaPixelId)) return { error: "The Meta Pixel ID should be a number (8–20 digits)." };
    const hours = str(fd, "openingHours", 200);
    if (hours && !/^((Mo|Tu|We|Th|Fr|Sa|Su)(-(Mo|Tu|We|Th|Fr|Sa|Su))?(,(Mo|Tu|We|Th|Fr|Sa|Su)(-(Mo|Tu|We|Th|Fr|Sa|Su))?)* \d{2}:\d{2}-\d{2}:\d{2})(\s*;\s*(Mo|Tu|We|Th|Fr|Sa|Su)(-(Mo|Tu|We|Th|Fr|Sa|Su))?(,(Mo|Tu|We|Th|Fr|Sa|Su)(-(Mo|Tu|We|Th|Fr|Sa|Su))?)* \d{2}:\d{2}-\d{2}:\d{2})*$/.test(hours))
      return { error: "Opening hours should look like: Mo-Sa 09:00-19:00 (separate several with ;), e.g. Mo-Fr 09:00-19:00; Sa 10:00-16:00" };

    let shareImageUrl = cur.seo.shareImageUrl;
    const file = fd.get("shareImage__file");
    if (file instanceof File && file.size > 0) shareImageUrl = await saveImage(file);
    else {
      const v = str(fd, "shareImageUrl", 500);
      if (v) {
        if (!/^https:\/\/images\.unsplash\.com\/photo-[\w-]+(\?.*)?$/.test(v) && !v.startsWith("/media/"))
          return { error: "The share image must be an Unsplash photo link, or upload a file." };
        shareImageUrl = v.split("?")[0];
      }
    }

    await saveSettings({
      ...cur,
      seo: {
        homeTitle,
        titleSuffix: str(fd, "titleSuffix", 40) || "Anné",
        metaDescription,
        keywords: str(fd, "keywords", 400),
        shareImageUrl,
        googleVerification: verificationCode(String(fd.get("googleVerification") ?? "")),
        bingVerification: verificationCode(String(fd.get("bingVerification") ?? "")),
        googleAnalyticsId: ga,
        allowIndexing: fd.get("allowIndexing") === "on",
        googleBusinessUrl: httpsUrl(str(fd, "googleBusinessUrl", 400), "Google Business Profile link"),
        googleReviewUrl: httpsUrl(str(fd, "googleReviewUrl", 400), "Google review link"),
        openingHours: str(fd, "openingHours", 200),
        priceRange: str(fd, "priceRange", 60),
        metaPixelId,
        facebookDomainVerification: verificationCode(String(fd.get("facebookDomainVerification") ?? "")),
      },
    });
  } catch (e) {
    return { error: (e as Error).message };
  }
  await audit(user, "seo_updated", "settings", "seo");
  revalidatePath("/", "layout");
  return { ok: "SEO settings saved and published.", at: Date.now() };
}
