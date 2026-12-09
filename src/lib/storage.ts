import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import type { WatermarkSettings } from "./settings";
import { applyWatermark } from "./watermark";

export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || "./.data/uploads");
/** Un-watermarked originals. Not served publicly (/media only serves files directly in UPLOAD_DIR). */
const ORIGINALS_DIR = path.join(UPLOAD_DIR, "originals");
const MAX_BYTES = 5 * 1024 * 1024;

function sniff(buf: Buffer): string | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "webp";
  if (buf.subarray(4, 12).toString() === "ftypavif") return "avif";
  return null;
}

/**
 * Validates (by file signature, not by name) and stores an uploaded photograph.
 * With `watermark`, the brand mark is drawn on the public copy and the untouched
 * original is kept privately, so the watermark can be re-applied later.
 */
export async function saveImage(file: File, opts: { watermark?: WatermarkSettings } = {}): Promise<string> {
  if (file.size === 0) throw new Error("Empty file.");
  if (file.size > MAX_BYTES) throw new Error("Images must be 5 MB or smaller.");
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniff(buf);
  if (!ext) throw new Error("Only JPG, PNG, WebP or AVIF images are allowed.");
  await mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${Date.now().toString(36)}-${randomBytes(8).toString("hex")}.${ext}`;
  if (opts.watermark?.enabled) {
    let marked: Buffer;
    try {
      marked = await applyWatermark(buf, ext, opts.watermark);
    } catch {
      throw new Error("That image could not be read. Try saving it again as JPG or PNG.");
    }
    await mkdir(ORIGINALS_DIR, { recursive: true });
    await writeFile(path.join(ORIGINALS_DIR, name), buf);
    await writeFile(path.join(UPLOAD_DIR, name), marked);
  } else {
    await writeFile(path.join(UPLOAD_DIR, name), buf);
  }
  return `/media/${name}`;
}

/** Uploaded names are "<time>-<random>.<ext>"; re-watermarked copies add "-r<time>". */
function originalName(name: string) {
  const m = name.match(/^([a-z0-9]+-[a-f0-9]+)(?:-r[a-z0-9]+)?\.(jpg|png|webp|avif)$/);
  return m ? `${m[1]}.${m[2]}` : null;
}

/**
 * Redraws the watermark on an uploaded photo from its private original, saved
 * under a new name so browsers and the image cache pick up the change.
 * Returns the new URL, or null when there is no original (e.g. photos uploaded
 * before watermarking existed).
 */
export async function rewatermarkImage(url: string, wm: WatermarkSettings): Promise<string | null> {
  if (!url.startsWith("/media/")) return null;
  const name = path.basename(url);
  const orig = originalName(name);
  if (!orig) return null;
  let original: Buffer;
  try {
    original = await readFile(path.join(ORIGINALS_DIR, orig));
  } catch {
    return null;
  }
  const ext = orig.split(".").pop()!;
  const next = `${orig.slice(0, -(ext.length + 1))}-r${Date.now().toString(36)}.${ext}`;
  await writeFile(path.join(UPLOAD_DIR, next), await applyWatermark(original, ext, wm));
  await unlink(path.join(UPLOAD_DIR, name)).catch(() => {});
  return `/media/${next}`;
}

export async function deleteImage(url: string) {
  if (!url.startsWith("/media/")) return;
  const name = path.basename(url);
  await unlink(path.join(UPLOAD_DIR, name)).catch(() => {});
  const orig = originalName(name);
  if (orig) await unlink(path.join(ORIGINALS_DIR, orig)).catch(() => {});
}
