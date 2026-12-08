import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt, lt } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { can, type Permission, type Role } from "@/lib/permissions";
import { clientIp } from "@/lib/request";

export const SESSION_COOKIE = "anne_admin";
const SESSION_HOURS = 8;
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;
// Used to keep login timing similar when an email does not exist.
let dummyHash: string | null = null;
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync(randomBytes(16).toString("hex"), 12));

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}

export function passwordProblems(pw: string) {
  if (pw.length < 10) return "Password must be at least 10 characters.";
  if (!/[a-z]/i.test(pw) || !/\d/.test(pw)) return "Password must include letters and numbers.";
  return null;
}

export type AdminUser = { id: number; email: string; name: string; role: Role };

export async function login(email: string, password: string) {
  const db = await getDb();
  const user = await db.query.adminUsers.findFirst({ where: eq(schema.adminUsers.email, email.toLowerCase().trim()) });
  if (!user || !user.active) {
    await bcrypt.compare(password, getDummyHash());
    return { ok: false as const, error: "Incorrect email or password." };
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return { ok: false as const, error: "Too many failed attempts. This account is temporarily locked — try again later." };
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    const failed = user.failedAttempts + 1;
    await db
      .update(schema.adminUsers)
      .set({
        failedAttempts: failed >= MAX_FAILED ? 0 : failed,
        lockedUntil: failed >= MAX_FAILED ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
      })
      .where(eq(schema.adminUsers.id, user.id));
    return { ok: false as const, error: "Incorrect email or password." };
  }
  const token = randomBytes(32).toString("base64url");
  const h = await headers();
  await db.delete(schema.adminSessions).where(lt(schema.adminSessions.expiresAt, new Date()));
  await db.insert(schema.adminSessions).values({
    id: sha256(token),
    userId: user.id,
    expiresAt: new Date(Date.now() + SESSION_HOURS * 3600_000),
    ip: await clientIp(),
    userAgent: h.get("user-agent")?.slice(0, 300) ?? null,
  });
  await db
    .update(schema.adminUsers)
    .set({ failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date() })
    .where(eq(schema.adminUsers.id, user.id));
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
  return { ok: true as const, user: { id: user.id, email: user.email, name: user.name, role: user.role } };
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.delete(schema.adminSessions).where(eq(schema.adminSessions.id, sha256(token)));
  }
  jar.delete(SESSION_COOKIE);
}

export const getCurrentAdmin = cache(async (): Promise<AdminUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const db = await getDb();
  const session = await db.query.adminSessions.findFirst({
    where: and(eq(schema.adminSessions.id, sha256(token)), gt(schema.adminSessions.expiresAt, new Date())),
    with: { user: true },
  });
  if (!session || !session.user.active) return null;
  const u = session.user;
  return { id: u.id, email: u.email, name: u.name, role: u.role };
});

/** Use at the top of every admin page and server action. Redirects to login when signed out. */
export async function requireAdmin(perm?: Permission): Promise<AdminUser> {
  const user = await getCurrentAdmin();
  if (!user) redirect("/admin/login");
  if (perm && !can(user.role, perm)) redirect("/admin?denied=" + perm);
  return user;
}

/** For server actions that return errors instead of redirecting. */
export async function assertAdmin(perm: Permission): Promise<AdminUser> {
  const user = await getCurrentAdmin();
  if (!user) throw new Error("Your session has expired. Please sign in again.");
  if (!can(user.role, perm)) throw new Error("You do not have permission to do this.");
  return user;
}
