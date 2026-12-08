import { requireAdmin } from "@/lib/auth";
import { Card, PageHeader } from "@/components/admin/ui";
import { ActionForm, Field, Submit } from "@/components/admin/forms";
import { changeOwnPasswordAction } from "../../actions/auth";
import { ROLE_LABEL } from "@/lib/permissions";

export const metadata = { title: "Your account" };

export default async function AccountPage() {
  const me = await requireAdmin();
  return (
    <>
      <PageHeader title="Your account" subtitle={`${me.email} · ${ROLE_LABEL[me.role]}`} />
      <Card title="Change password" className="max-w-lg">
        <ActionForm action={changeOwnPasswordAction} resetOnSuccess className="space-y-4">
          <Field label="Current password"><input name="current" type="password" required autoComplete="current-password" className="input" /></Field>
          <Field label="New password" hint="At least 10 characters, with letters and numbers."><input name="next" type="password" required autoComplete="new-password" className="input" /></Field>
          <Field label="Confirm new password"><input name="confirm" type="password" required autoComplete="new-password" className="input" /></Field>
          <Submit>Update password</Submit>
        </ActionForm>
      </Card>
    </>
  );
}
