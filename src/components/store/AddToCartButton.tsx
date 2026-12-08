"use client";
import { ShoppingBag } from "lucide-react";
import { useCart } from "./CartProvider";
import { cn } from "@/lib/utils";

export function AddToCartButton({
  variantId,
  disabled,
  label,
  quantity = 1,
  className,
  compact,
}: {
  variantId: number;
  disabled?: boolean;
  label: { title: string; detail?: string };
  quantity?: number;
  className?: string;
  compact?: boolean;
}) {
  const { add } = useCart();
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => add(variantId, quantity, label)}
      className={cn(compact ? "btn-dark h-10 px-4 text-[11px] w-full" : "btn-primary w-full", className)}
    >
      {!compact && <ShoppingBag size={16} />}
      {disabled ? "Sold out" : "Add to bag"}
    </button>
  );
}
