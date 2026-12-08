"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { login, logout, getCurrentAdmin, hashPassword, passwordProblems } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { getDb, schema } from "@/db";
import type { ActionState } from "@/components/admin/forms";

export async function loginAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const ip = await clientIp();
  if (!rateLimit(`login:${ip}`, 10, 15 * 60_000)) return { error: "Too many sign-in attempts. Please wait 15 minutes." };
  const parsed = z
    .object({ email: z.string().trim().email().max(160), password: z.string().min(1).max(200) })
    .safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { error: "Enter your email and password." };
  const r = await login(parsed.data.email, parsed.data.password);
  if (!r.ok) {
    await audit(null, "login_failed", "admin", null, { email: parsed.data.email });
    return { error: r.error };
  }
  await audit(r.user, "login", "admin", r.user.id);
  redirect("/admin");
}

export async function logoutAction() {
  const u = await getCurrentAdmin();
  await logout();
  if (u) await audit(u, "logout", "admin", u.id);
  redirect("/admin/login");
}

export async function changeOwnPasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await getCurrentAdmin();
  if (!u) return { error: "Session expired." };
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  if (next !== confirm) return { error: "New passwords do not match." };
  const problem = passwordProblems(next);
  if (problem) return { error: problem };
  const db = await getDb();
  const user = await db.query.adminUsers.findFirst({ where: eq(schema.adminUsers.id, u.id) });
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) return { error: "Current password is incorrect." };
  await db.update(schema.adminUsers).set({ passwordHash: await hashPassword(next) }).where(eq(schema.adminUsers.id, u.id));
  await audit(u, "password_changed", "admin", u.id);
  return { ok: "Password updated." };
}
