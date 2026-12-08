"use client";
import { useState } from "react";
import { Field } from "./forms";

const TITLE_MAX = 60;
const DESC_MIN = 70;
const DESC_MAX = 160;

function Counter({ n, min, max }: { n: number; min: number; max: number }) {
  const tone = n === 0 ? "text-muted" : n > max ? "text-red-700" : n < min ? "text-orange-dark" : "text-[#245c30]";
  const note = n === 0 ? "using default" : n > max ? "too long — Google will cut it off" : n < min ? "a little short" : "good length";
  return (
    <span className={`text-[11px] ${tone}`}>
      {n}/{max} · {note}
    </span>
  );
}

/**
 * Title + description inputs with character counters and a live preview of how
 * the page could look in Google results.
 */
export function SeoSnippetEditor({
  titleName,
  descriptionName,
  defaultTitle = "",
  defaultDescription = "",
  fallbackTitle,
  fallbackDescription,
  titleSuffix,
  url,
  titleLabel = "Search title",
  descriptionLabel = "Search description",
  required = false,
}: {
  titleName: string;
  descriptionName: string;
  defaultTitle?: string;
  defaultDescription?: string;
  fallbackTitle: string;
  fallbackDescription: string;
  /** Appended as " · suffix" in the preview (product and inner pages). */
  titleSuffix?: string;
  url: string;
  titleLabel?: string;
  descriptionLabel?: string;
  required?: boolean;
}) {
  const [title, setTitle] = useState(defaultTitle);
  const [desc, setDesc] = useState(defaultDescription);
  const shownTitle = (title.trim() || fallbackTitle) + (titleSuffix ? ` · ${titleSuffix}` : "");
  const shownDesc = desc.trim() || fallbackDescription;
  const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

  return (
    <div className="grid gap-5">
      <Field label={titleLabel}>
        <input
          name={titleName}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          required={required}
          placeholder={fallbackTitle}
          className="input"
        />
        <Counter n={(title.trim() ? title.trim().length : 0) + (title.trim() && titleSuffix ? titleSuffix.length + 3 : 0)} min={30} max={TITLE_MAX} />
      </Field>
      <Field label={descriptionLabel}>
        <textarea
          name={descriptionName}
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          maxLength={320}
          rows={3}
          required={required}
          placeholder={fallbackDescription}
          className="input h-auto py-3"
        />
        <Counter n={desc.trim().length} min={DESC_MIN} max={DESC_MAX} />
      </Field>
      <div>
        <p className="label">Google preview</p>
        <div className="mt-2 border border-line bg-white p-4 font-sans" aria-label="Preview of the Google search result">
          <p className="truncate text-[12px] text-[#4d5156]">{url}</p>
          <p className="mt-1 text-[18px] leading-snug text-[#1a0dab] line-clamp-1">{cut(shownTitle, 65)}</p>
          <p className="mt-1 text-[13px] leading-relaxed text-[#4d5156] line-clamp-2">{cut(shownDesc, DESC_MAX)}</p>
        </div>
        <p className="mt-1.5 text-[11px] text-muted">An approximation: Google sometimes rewrites titles and descriptions.</p>
      </div>
    </div>
  );
}
