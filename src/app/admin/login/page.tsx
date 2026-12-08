import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { getCurrentAdmin } from "@/lib/auth";
import { ActionForm, Submit } from "@/components/admin/forms";
import { PasswordInput } from "@/components/admin/PasswordInput";
import { loginAction } from "../actions/auth";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLogin() {
  if (await getCurrentAdmin()) redirect("/admin");
  return (
    <div className="min-h-screen grid place-items-center bg-mist px-4">
      <div className="w-full max-w-sm bg-white border border-line p-8 sm:p-10">
        <p className="font-serif text-4xl text-center">
          Anné<span className="text-orange">.</span>
        </p>
        <p className="mt-2 text-center eyebrow">Administration</p>
        <ActionForm action={loginAction} className="mt-8 space-y-5">
          <label className="block">
            <span className="label">Email</span>
            <input name="email" type="email" required autoComplete="username" className="input" />
          </label>
          <label className="block">
            <span className="label">Password</span>
            <PasswordInput name="password" required autoComplete="current-password" />
          </label>
          <Submit className="w-full h-12">
            <Lock size={14} /> Sign in
          </Submit>
        </ActionForm>
        <p className="mt-6 text-center text-[12px] text-muted">Authorised staff only. Sign-ins are logged.</p>
      </div>
    </div>
  );
}
