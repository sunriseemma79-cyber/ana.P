import Link from "next/link";
import { desc, ilike, or, sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/db";
import { PageHeader, Table } from "@/components/admin/ui";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Audit log" };
const PER = 50;

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin("audit");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const db = await getDb();
  const like = sp.q ? `%${sp.q.replace(/[%_]/g, "")}%` : null;
  const where = like ? or(ilike(schema.auditLogs.action, like), ilike(schema.auditLogs.entity, like), ilike(schema.auditLogs.adminEmail, like)) : undefined;
  const [rows, [{ n }]] = await Promise.all([
    db.select().from(schema.auditLogs).where(where).orderBy(desc(schema.auditLogs.createdAt)).limit(PER).offset((page - 1) * PER),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.auditLogs).where(where),
  ]);
  return (
    <>
      <PageHeader title="Audit log" subtitle="A permanent record of sign-ins and important changes." />
      <form className="mb-5 flex gap-3">
        <input name="q" defaultValue={sp.q} placeholder="Action, entity or admin email" className="input h-10 max-w-xs" />
        <button className="btn-dark h-10 px-5 text-[11px]">Filter</button>
      </form>
      <Table>
        <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Entity</th><th>Details</th><th>IP</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap text-muted">{formatDate(r.createdAt, true)}</td>
              <td>{r.adminEmail ?? "—"}</td>
              <td className="font-medium">{r.action.replace(/_/g, " ")}</td>
              <td>{r.entity}{r.entityId ? ` #${r.entityId}` : ""}</td>
              <td className="max-w-md"><code className="block truncate text-[11px] text-muted" title={r.details ? JSON.stringify(r.details) : ""}>{r.details ? JSON.stringify(r.details) : ""}</code></td>
              <td className="text-muted text-[12px]">{r.ip}</td>
            </tr>
          ))}
        </tbody>
      </Table>
      <div className="mt-5 flex justify-between text-[13px]">
        <span className="text-muted">{n} entries</span>
        <div className="flex gap-2">
          {page > 1 ? <Link className="btn-outline h-9 px-4 text-[11px]" href={`?page=${page - 1}${sp.q ? `&q=${encodeURIComponent(sp.q)}` : ""}`}>Newer</Link> : null}
          {page * PER < n ? <Link className="btn-outline h-9 px-4 text-[11px]" href={`?page=${page + 1}${sp.q ? `&q=${encodeURIComponent(sp.q)}` : ""}`}>Older</Link> : null}
        </div>
      </div>
    </>
  );
}
