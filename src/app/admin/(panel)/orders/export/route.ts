import { getCurrentAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { audit } from "@/lib/audit";
import { ordersCsv } from "@/lib/admin-orders";

export const dynamic = "force-dynamic";

/** CSV download of the orders matching the same filters as the orders list. */
export async function GET(req: Request) {
  const user = await getCurrentAdmin();
  if (!user || !can(user.role, "orders")) return new Response("Not allowed", { status: 403 });
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const csv = await ordersCsv(sp);
  await audit(user, "orders_exported", "order", "csv", sp);
  const day = new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="anne-orders-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
