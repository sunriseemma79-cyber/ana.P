"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import {
  LayoutDashboard, Package, Tags, BadgePercent, ShoppingCart, Users, FileText, ShieldCheck, UserCog, Menu, X, ExternalLink, LogOut, Layers, Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Permission } from "@/lib/permissions";

const ITEMS: { href: string; label: string; icon: React.ElementType; perm: Permission }[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, perm: "dashboard" },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart, perm: "orders" },
  { href: "/admin/products", label: "Products", icon: Package, perm: "products" },
  { href: "/admin/pricing", label: "Pricing", icon: Tags, perm: "pricing" },
  { href: "/admin/offers", label: "Offers & codes", icon: BadgePercent, perm: "offers" },
  { href: "/admin/catalogue", label: "Brands & collections", icon: Layers, perm: "products" },
  { href: "/admin/customers", label: "Customers", icon: Users, perm: "customers" },
  { href: "/admin/content", label: "Website content", icon: FileText, perm: "content" },
  { href: "/admin/seo", label: "SEO & marketing", icon: Search, perm: "content" },
  { href: "/admin/team", label: "Team & roles", icon: UserCog, perm: "users" },
  { href: "/admin/audit", label: "Audit log", icon: ShieldCheck, perm: "audit" },
];

export function Sidebar({ perms, user, logout }: { perms: Permission[]; user: { name: string; role: string }; logout: () => Promise<void> }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const nav = (
    <nav className="flex-1 overflow-y-auto py-4" aria-label="Admin">
      {ITEMS.filter((i) => perms.includes(i.perm)).map((i) => {
        const active = i.href === "/admin" ? pathname === "/admin" : pathname.startsWith(i.href);
        const Icon = i.icon;
        return (
          <Link
            key={i.href}
            href={i.href}
            className={cn(
              "flex items-center gap-3 px-6 py-2.5 text-[14px] border-l-2 transition-colors",
              active ? "border-orange bg-white text-ink font-medium" : "border-transparent text-[#555] hover:text-ink hover:bg-white/60",
            )}
          >
            <Icon size={17} strokeWidth={1.6} />
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
  const footer = (
    <div className="border-t border-line p-5 space-y-3 text-[13px]">
      <Link href="/admin/account" className="block hover:text-orange-dark">
        <span className="block font-medium">{user.name}</span>
        <span className="text-muted capitalize">{user.role} · Account</span>
      </Link>
      <div className="flex gap-2">
        <Link href="/" target="_blank" className="btn-outline h-9 px-3 text-[10px] flex-1">
          <ExternalLink size={12} /> Store
        </Link>
        <form action={logout} className="flex-1">
          <button className="btn-dark h-9 px-3 text-[10px] w-full">
            <LogOut size={12} /> Sign out
          </button>
        </form>
      </div>
    </div>
  );
  return (
    <>
      <div className="lg:hidden sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-white px-4">
        <button aria-label="Open menu" onClick={() => setOpen(true)} className="p-2 -ml-2"><Menu size={20} /></button>
        <span className="font-serif text-2xl">Anné<span className="text-orange">.</span> <span className="text-[11px] font-sans uppercase tracking-[0.18em] text-muted">Admin</span></span>
        <span className="w-8" />
      </div>
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col bg-mist border-r border-line">
        <div className="h-20 flex items-center px-6 border-b border-line">
          <span className="font-serif text-3xl">Anné<span className="text-orange">.</span></span>
          <span className="ml-2 mt-2 text-[10px] uppercase tracking-[0.2em] text-muted">Admin</span>
        </div>
        {nav}
        {footer}
      </aside>
      {open ? (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 flex flex-col bg-mist">
            <div className="h-14 flex items-center justify-between px-6 border-b border-line">
              <span className="font-serif text-2xl">Anné<span className="text-orange">.</span></span>
              <button aria-label="Close menu" onClick={() => setOpen(false)}><X size={20} /></button>
            </div>
            {nav}
            {footer}
          </aside>
        </div>
      ) : null}
    </>
  );
}
