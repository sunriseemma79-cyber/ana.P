import "server-only";
import sharp from "sharp";
import type { WatermarkSettings } from "./settings";

const SIZE = { small: 0.045, medium: 0.065, large: 0.09 } as const;
const MAX_SIDE = 2400;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function overlay(w: number, h: number, wm: WatermarkSettings) {
  const short = Math.min(w, h);
  const fontSize = Math.max(18, Math.round(short * (wm.position === "center" ? SIZE[wm.size] * 1.8 : SIZE[wm.size])));
  const pad = Math.round(fontSize * 0.7);
  const [x, anchor] = wm.position.endsWith("left") ? [pad, "start"] : wm.position === "center" ? [w / 2, "middle"] : [w - pad, "end"];
  const y = wm.position.startsWith("top") ? pad + fontSize * 0.8 : wm.position === "center" ? h / 2 + fontSize * 0.3 : h - pad;
  const opacity = Math.min(1, Math.max(0.1, wm.opacity / 100));
  const fill = wm.style === "light" ? "#ffffff" : "#242424";
  const shadow = wm.style === "light" ? "#000000" : "#ffffff";
  const blur = Math.max(1, Math.round(fontSize * 0.06));
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <defs><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="${blur / 2}" stdDeviation="${blur}" flood-color="${shadow}" flood-opacity="0.35"/></filter></defs>
      <text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Playfair Display, Georgia, 'Times New Roman', serif" font-size="${fontSize}" letter-spacing="${(fontSize * 0.01).toFixed(1)}" fill="${fill}" fill-opacity="${opacity}" filter="url(#s)">${esc(wm.text)}<tspan fill="#F28C45" fill-opacity="${opacity}">.</tspan></text>
    </svg>`,
  );
}

/**
 * Returns the photo with the brand watermark drawn on it.
 * Also turns phone photos the right way up, shrinks very large photos and
 * removes hidden metadata (such as the GPS location the photo was taken at).
 */
export async function applyWatermark(input: Buffer, ext: string, wm: WatermarkSettings): Promise<Buffer> {
  // Upright, at most MAX_SIDE pixels on the longest side; metadata is dropped here.
  const { data, info } = await sharp(input, { failOn: "error" })
    .rotate()
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
    .toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  if (!w || !h) throw new Error("Could not read the image.");
  let img = sharp(data);
  if (wm.enabled && wm.text.trim()) img = img.composite([{ input: overlay(w, h, wm), top: 0, left: 0 }]);
  switch (ext) {
    case "png":
      return img.png({ compressionLevel: 9 }).toBuffer();
    case "webp":
      return img.webp({ quality: 88 }).toBuffer();
    case "avif":
      return img.avif({ quality: 60 }).toBuffer();
    default:
      return img.jpeg({ quality: 88, mozjpeg: true }).toBuffer();
  }
}
