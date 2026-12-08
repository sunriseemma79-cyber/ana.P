export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function formatKES(amount: number) {
  return "KES " + Math.round(amount).toLocaleString("en-KE");
}

export function slugify(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export const GENDER_LABEL: Record<string, string> = {
  women: "Women's Fragrances",
  men: "Men's Fragrances",
  unisex: "Unisex Fragrances",
};

export const FAMILIES = ["Floral", "Woody", "Amber", "Fresh", "Citrus", "Aquatic", "Gourmand", "Chypre", "Leather", "Aromatic"];

export function formatDate(d: Date | string | null | undefined, withTime = false) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Africa/Nairobi",
  });
}

/** Normalise Kenyan phone numbers to 2547XXXXXXXX / 2541XXXXXXXX. Returns null if invalid. */
export function normaliseKenyanPhone(input: string): string | null {
  const d = input.replace(/[^\d]/g, "");
  let n = d;
  if (n.startsWith("0")) n = "254" + n.slice(1);
  else if (n.length === 9 && /^[17]/.test(n)) n = "254" + n;
  return /^254[17]\d{8}$/.test(n) ? n : null;
}
