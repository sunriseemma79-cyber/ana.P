"use client";
import { useEffect, useRef, useState } from "react";

const A4_WIDTH_PX = 794; // 210mm at 96dpi

/**
 * Keeps the invoice laid out at full A4 width and shrinks the whole page to fit
 * narrow screens (phones), like a PDF viewer, instead of squashing the layout.
 * Printing always uses the real size.
 */
export function InvoiceFit({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / A4_WIDTH_PX));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={box} className="w-full">
      <div className="invoice-fit mx-auto w-[210mm]" style={{ zoom: scale }}>
        {children}
      </div>
    </div>
  );
}
