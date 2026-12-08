"use client";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { useCart } from "./CartProvider";

export function CartToast() {
  const { toast, dismissToast } = useCart();
  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed z-[60] bottom-5 right-5 left-5 sm:left-auto sm:w-96 bg-white border border-line shadow-[0_12px_40px_rgba(0,0,0,0.08)] p-5"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid place-items-center h-6 w-6 rounded-full bg-orange text-white">
          <Check size={14} />
        </span>
        <div className="flex-1">
          <p className="text-sm font-medium">Added to your bag</p>
          <p className="text-sm text-muted">
            {toast.title}
            {toast.detail ? ` · ${toast.detail}` : ""}
          </p>
          <div className="mt-4 flex gap-3">
            <Link href="/cart" onClick={dismissToast} className="btn-dark h-10 px-5 text-[11px]">
              View bag
            </Link>
            <Link href="/checkout" onClick={dismissToast} className="btn-outline h-10 px-5 text-[11px]">
              Checkout
            </Link>
          </div>
        </div>
        <button aria-label="Close" onClick={dismissToast} className="text-muted hover:text-ink">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
