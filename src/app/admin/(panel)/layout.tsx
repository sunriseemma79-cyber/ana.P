import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { can, type Permission } from "@/lib/permissions";
import { Sidebar } from "@/components/admin/Sidebar";
import { logoutAction } from "../actions/auth";
import { runMaintenance } from "@/lib/maintenance";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Anné Admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const ALL: Permission[] = ["dashboard", "products", "pricing", "offers", "orders", "customers", "content", "audit", "users"];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  await runMaintenance();
  return (
    <div className="min-h-screen bg-[#fafafa]">
      <Sidebar perms={ALL.filter((p) => can(user.role, p))} user={{ name: user.name, role: user.role }} logout={logoutAction} />
      <div className="lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8 lg:py-10">{children}</div>
      </div>
    </div>
  );
}
