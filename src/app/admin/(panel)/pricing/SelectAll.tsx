"use client";
export function SelectAll() {
  return (
    <input
      type="checkbox"
      aria-label="Select all"
      className="h-4 w-4 accent-[#f28c45]"
      onChange={(e) => document.querySelectorAll<HTMLInputElement>("input[data-select]").forEach((c) => (c.checked = e.target.checked))}
    />
  );
}
