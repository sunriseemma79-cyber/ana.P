"use client";
import Link from "next/link";
import { Printer } from "lucide-react";

/** Buttons above an invoice; hidden when printing. */
export function InvoiceToolbar({ backHref, backLabel }: { backHref?: string; backLabel?: string }) {
  return (
    <div className="print:hidden mx-auto mb-5 flex max-w-[210mm] flex-wrap items-center justify-between gap-3">
      {backHref ? (
        <Link href={backHref} className="text-[13px] text-muted hover:text-ink">← {backLabel ?? "Back"}</Link>
      ) : <span />}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[12px] text-muted hidden sm:inline">To save a PDF, choose “Save as PDF” in the print window.</span>
        <button type="button" onClick={() => window.print()} className="btn-primary h-10 px-5 text-[10px]">
          <Printer size={14} /> Print / Save PDF
        </button>
      </div>
    </div>
  );
}
