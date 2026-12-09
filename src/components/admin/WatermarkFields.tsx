"use client";
import Image from "next/image";
import { useState } from "react";
import { Field } from "./forms";
import type { WatermarkSettings } from "@/lib/settings";

const POSITIONS: { value: WatermarkSettings["position"]; label: string }[] = [
  { value: "bottom-right", label: "Bottom right" },
  { value: "bottom-left", label: "Bottom left" },
  { value: "top-right", label: "Top right" },
  { value: "top-left", label: "Top left" },
  { value: "center", label: "Centre (large)" },
];
const SIZE = { small: 0.045, medium: 0.065, large: 0.09 } as const;

/** Watermark settings with a live preview on a sample product photo. */
export function WatermarkFields({ value, sampleImage }: { value: WatermarkSettings; sampleImage: string }) {
  const [wm, setWm] = useState(value);
  const set = <K extends keyof WatermarkSettings>(k: K, v: WatermarkSettings[K]) => setWm((w) => ({ ...w, [k]: v }));

  // Preview box is 240×300; the real watermark scales with each photo's shorter side the same way.
  const box = 240;
  const fontSize = Math.max(12, box * (wm.position === "center" ? SIZE[wm.size] * 1.8 : SIZE[wm.size]));
  const pad = fontSize * 0.7;
  const pos: React.CSSProperties =
    wm.position === "center"
      ? { left: 0, right: 0, top: "50%", transform: "translateY(-50%)", textAlign: "center" }
      : {
          [wm.position.endsWith("left") ? "left" : "right"]: pad,
          [wm.position.startsWith("top") ? "top" : "bottom"]: pad * 0.6,
        };

  return (
    <div className="sm:col-span-2 grid gap-6 md:grid-cols-[1fr_240px]">
      <div className="grid gap-5 sm:grid-cols-2 content-start">
        <label className="sm:col-span-2 flex items-center gap-3 text-[14px]">
          <input type="checkbox" name="watermark.enabled" checked={wm.enabled} onChange={(e) => set("enabled", e.target.checked)} className="h-4 w-4 accent-[#f28c45]" />
          Add my brand watermark to product photos I upload
        </label>
        <Field label="Watermark text" hint="An orange full stop is added after it, like the logo.">
          <input name="watermark.text" value={wm.text} maxLength={30} onChange={(e) => set("text", e.target.value)} className="input" />
        </Field>
        <Field label="Position">
          <select name="watermark.position" value={wm.position} onChange={(e) => set("position", e.target.value as WatermarkSettings["position"])} className="input">
            {POSITIONS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
        </Field>
        <Field label="Colour" hint="Light suits darker photos; dark suits white backgrounds.">
          <select name="watermark.style" value={wm.style} onChange={(e) => set("style", e.target.value as WatermarkSettings["style"])} className="input">
            <option value="light">Light (white)</option>
            <option value="dark">Dark (charcoal)</option>
          </select>
        </Field>
        <Field label="Size">
          <select name="watermark.size" value={wm.size} onChange={(e) => set("size", e.target.value as WatermarkSettings["size"])} className="input">
            <option value="small">Small</option>
            <option value="medium">Medium</option>
            <option value="large">Large</option>
          </select>
        </Field>
        <Field label={`Visibility — ${wm.opacity}%`} className="sm:col-span-2">
          <input type="range" name="watermark.opacity" min={10} max={100} step={5} value={wm.opacity} onChange={(e) => set("opacity", Number(e.target.value))} className="w-full accent-[#f28c45]" />
        </Field>
      </div>
      <div>
        <p className="label">Preview</p>
        <div className="relative h-[300px] w-[240px] overflow-hidden bg-mist">
          <Image src={sampleImage} alt="Sample product photo" fill sizes="240px" className="object-cover" />
          {wm.enabled && wm.text.trim() ? (
            <span
              aria-hidden
              className="absolute font-serif whitespace-nowrap leading-none"
              style={{
                ...pos,
                fontSize,
                color: wm.style === "light" ? "#fff" : "#242424",
                opacity: wm.opacity / 100,
                textShadow: wm.style === "light" ? "0 1px 3px rgba(0,0,0,.35)" : "0 1px 3px rgba(255,255,255,.35)",
              }}
            >
              {wm.text}
              <span style={{ color: "#F28C45" }}>.</span>
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
