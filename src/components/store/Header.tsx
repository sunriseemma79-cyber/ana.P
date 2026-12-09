"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { Logo } from "./Logo";
import { useCart } from "./CartProvider";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop All" },
  { href: "/shop?gender=men", label: "Men" , long: "Men's Fragrances" },
  { href: "/shop?gender=women", label: "Women", long: "Women's Fragrances" },
  { href: "/shop?gender=unisex", label: "Unisex", long: "Unisex Fragrances" },
  { href: "/offers", label: "Special Offers" },
  { href: "/about", label: "About Us" },
];

export function Header() {
  const { count: rawCount, ready } = useCart();
  // The header hydrates inside a Suspense boundary, after the cart has loaded from storage:
  // render the count only once mounted so server and client HTML match.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const count = mounted ? rawCount : 0;
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    setOpen(false);
    setSearchOpen(false);
  }, [pathname, params]);
  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) => {
    const [path, qs] = href.split("?");
    if (path !== pathname) return false;
    const g = new URLSearchParams(qs || "").get("gender");
    return (params.get("gender") || null) === g;
  };

  return (
    <>
    <header className={cn("sticky top-0 z-50 bg-white/95 backdrop-blur transition-[border-color] border-b", scrolled ? "border-line" : "border-transparent")}>
      <div className="container-x flex h-16 lg:h-20 items-center gap-4">
        <button className="lg:hidden -ml-2 p-2" aria-label="Open menu" onClick={() => setOpen(true)}>
          <Menu size={22} strokeWidth={1.5} />
        </button>
        <Logo className="text-[30px] lg:text-[34px] lg:mr-6" />
        <nav aria-label="Main" className="hidden lg:flex flex-1 items-center justify-center gap-7 xl:gap-9">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                "text-[12px] uppercase tracking-[0.16em] transition-colors hover:text-orange-dark py-2 border-b",
                isActive(n.href) ? "border-orange text-ink" : "border-transparent text-[#4a4a4a]",
              )}
            >
              {n.long ? <span title={n.long}>{n.label}</span> : n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto lg:ml-0 flex items-center gap-1">
          <button className="p-2.5 hover:text-orange-dark" aria-label="Search" onClick={() => setSearchOpen((s) => !s)}>
            <Search size={20} strokeWidth={1.5} />
          </button>
          <Link href="/cart" className="relative p-2.5 hover:text-orange-dark" aria-label={`Shopping bag, ${count} items`}>
            <ShoppingBag size={20} strokeWidth={1.5} />
            {mounted && ready && count > 0 ? (
              <span className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-orange px-1 text-[10px] font-semibold text-white">
                {count}
              </span>
            ) : null}
          </Link>
        </div>
      </div>

      {searchOpen ? (
        <div className="border-t border-line bg-white">
          <form
            className="container-x flex items-center gap-3 py-4"
            onSubmit={(e) => {
              e.preventDefault();
              const q = inputRef.current?.value.trim();
              router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
            }}
            role="search"
          >
            <Search size={18} className="text-muted" />
            <input
              ref={inputRef}
              name="q"
              defaultValue={params.get("q") ?? ""}
              placeholder="Search perfumes, brands or notes — e.g. vanilla, Dior, oud"
              className="flex-1 h-11 text-[16px] outline-none placeholder:text-[#9a9a9a]"
              aria-label="Search the boutique"
            />
            <button type="submit" className="btn-primary h-10 px-5 text-[11px]">Search</button>
            <button type="button" aria-label="Close search" onClick={() => setSearchOpen(false)} className="p-2 text-muted">
              <X size={18} />
            </button>
          </form>
        </div>
      ) : null}
    </header>

      {/* Mobile menu: rendered outside <header>, whose backdrop blur would otherwise
          trap this fixed, full-screen panel inside the header's own small box. */}
      <div className={cn("lg:hidden fixed inset-0 z-[70] transition-[visibility] duration-300", open ? "visible" : "invisible")} aria-hidden={!open} inert={!open}>
        <div className={cn("absolute inset-0 bg-black/30 transition-opacity", open ? "opacity-100" : "opacity-0")} onClick={() => setOpen(false)} />
        <div
          className={cn(
            "absolute inset-y-0 left-0 w-[86%] max-w-sm bg-white flex flex-col transition-transform duration-300",
            open ? "translate-x-0" : "-translate-x-full",
          )}
          role="dialog"
          aria-label="Menu"
        >
          <div className="flex h-16 items-center justify-between px-5 border-b border-line">
            <Logo className="text-[28px]" />
            <button aria-label="Close menu" className="p-2 -mr-2" onClick={() => setOpen(false)}>
              <X size={22} strokeWidth={1.5} />
            </button>
          </div>
          <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 py-4">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(n.href) ? "page" : undefined}
                className={cn("flex items-center justify-between py-4 border-b border-line font-serif text-xl", isActive(n.href) && "text-orange-dark")}
              >
                {n.long ?? n.label}
              </Link>
            ))}
          </nav>
          <div className="p-5 border-t border-line">
            <Link href="/cart" onClick={() => setOpen(false)} className="btn-primary w-full">
              <ShoppingBag size={16} /> View bag {count > 0 ? `(${count})` : ""}
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
