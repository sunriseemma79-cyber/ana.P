"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type CartItem = { variantId: number; quantity: number };
type Toast = { id: number; title: string; detail?: string } | null;

type Ctx = {
  items: CartItem[];
  count: number;
  ready: boolean;
  add: (variantId: number, quantity?: number, label?: { title: string; detail?: string }) => void;
  setQuantity: (variantId: number, quantity: number) => void;
  remove: (variantId: number) => void;
  clear: () => void;
  code: string;
  setCode: (c: string) => void;
  toast: Toast;
  dismissToast: () => void;
};

const CartContext = createContext<Ctx | null>(null);
const KEY = "anne_cart_v1";
const CODE_KEY = "anne_code_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [code, setCodeState] = useState("");
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<Toast>(null);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(raw))
        setItems(
          raw
            .filter((x) => Number.isInteger(x?.variantId) && Number.isInteger(x?.quantity) && x.quantity > 0)
            .slice(0, 50),
        );
      setCodeState(localStorage.getItem(CODE_KEY) || "");
    } catch {}
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        try {
          setItems(JSON.parse(e.newValue || "[]"));
        } catch {}
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, ready]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const add = useCallback<Ctx["add"]>((variantId, quantity = 1, label) => {
    setItems((prev) => {
      const found = prev.find((i) => i.variantId === variantId);
      if (found) return prev.map((i) => (i.variantId === variantId ? { ...i, quantity: Math.min(20, i.quantity + quantity) } : i));
      return [...prev, { variantId, quantity: Math.min(20, quantity) }];
    });
    if (label) setToast({ id: Date.now(), ...label });
  }, []);
  const setQuantity = useCallback((variantId: number, quantity: number) => {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.variantId !== variantId)
        : prev.map((i) => (i.variantId === variantId ? { ...i, quantity: Math.min(20, quantity) } : i)),
    );
  }, []);
  const remove = useCallback((variantId: number) => setItems((prev) => prev.filter((i) => i.variantId !== variantId)), []);
  const clear = useCallback(() => {
    setItems([]);
    setCodeState("");
    localStorage.removeItem(CODE_KEY);
  }, []);
  const setCode = useCallback((c: string) => {
    setCodeState(c);
    if (c) localStorage.setItem(CODE_KEY, c);
    else localStorage.removeItem(CODE_KEY);
  }, []);

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((s, i) => s + i.quantity, 0),
      ready,
      add,
      setQuantity,
      remove,
      clear,
      code,
      setCode,
      toast,
      dismissToast: () => setToast(null),
    }),
    [items, ready, add, setQuantity, remove, clear, code, setCode, toast],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
