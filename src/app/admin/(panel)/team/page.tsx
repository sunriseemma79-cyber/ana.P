import { asc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/db";
import { Card, PageHeader, Table } from "@/components/admin/ui";
import { ActionForm, Field, Submit } from "@/components/admin/forms";
import { PasswordInput } from "@/components/admin/PasswordInput";
import { createAdminAction, updateAdminAction } from "../../actions/content";
import { ROLE_DESCRIPTION, ROLE_LABEL, type Role } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Team & roles" };
const ROLES: Role[] = ["owner", "manager", "editor", "support"];

export default async function TeamPage() {
  const me = await requireAdmin("users");
  const db = await getDb();
  const admins = await db.select().from(schema.adminUsers).orderBy(asc(schema.adminUsers.createdAt));
  return (
    <>
      <PageHeader title="Team & roles" subtitle="Control who can access the dashboard and what they can change." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-6">
        {ROLES.map((r) => (
          <div key={r} className="bg-white border border-line p-4">
            <p className="font-medium">{ROLE_LABEL[r]}</p>
            <p className="mt-1 text-[12px] text-muted">{ROLE_DESCRIPTION[r]}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Table>
          <thead><tr><th>Administrator</th><th>Last sign-in</th><th>Role · status · reset password</th></tr></thead>
          <tbody>
            {admins.map((a) => (
              <tr key={a.id}>
                <td><span className="font-medium">{a.name}</span>{a.id === me.id ? <span className="text-muted"> (you)</span> : null}<span className="block text-[12px] text-muted">{a.email}</span></td>
                <td className="text-muted text-[12px]">{a.lastLoginAt ? formatDate(a.lastLoginAt, true) : "Never"}</td>
                <td>
                  <ActionForm action={updateAdminAction} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="id" value={a.id} />
                    <select name="role" defaultValue={a.role} className="input h-9 w-auto text-[13px]" aria-label="Role">
                      {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                    </select>
                    <label className="flex items-center gap-1.5 text-[13px]"><input type="checkbox" name="active" defaultChecked={a.active} className="h-4 w-4 accent-[#f28c45]" /> Active</label>
                    <PasswordInput name="password" autoComplete="new-password" placeholder="New password (optional)" className="input h-9 w-full text-[13px]" wrapperClassName="w-48" aria-label="New password" />
                    <Submit variant="outline" className="h-9 px-3">Save</Submit>
                  </ActionForm>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
        <Card title="Add administrator">
          <ActionForm action={createAdminAction} resetOnSuccess className="space-y-4">
            <Field label="Name"><input name="name" required className="input" /></Field>
            <Field label="Email"><input name="email" type="email" required className="input" autoComplete="off" /></Field>
            <Field label="Role">
              <select name="role" defaultValue="editor" className="input">{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select>
            </Field>
            <Field label="Temporary password" hint="At least 10 characters with letters and numbers. They should change it after signing in."><PasswordInput name="password" required autoComplete="new-password" /></Field>
            <Submit className="w-full">Create account</Submit>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
