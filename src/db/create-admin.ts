/**
 * Create or reset an administrator from the command line:
 *   npm run admin:create -- --email you@example.com --name "Your Name" --role owner
 * You will be prompted for nothing: the password is read from ADMIN_PASSWORD or generated.
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { getDb, schema } from "./index";

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

async function main() {
  const email = (arg("email") || process.env.ADMIN_EMAIL || "").toLowerCase();
  if (!email) throw new Error("Pass --email");
  const name = arg("name") || "Administrator";
  const role = (arg("role") || "owner") as "owner" | "manager" | "editor" | "support";
  let password = process.env.ADMIN_PASSWORD || "";
  const generated = password.length < 10;
  if (generated) password = randomBytes(12).toString("base64url");
  const db = await getDb();
  const hash = await bcrypt.hash(password, 12);
  await db
    .insert(schema.adminUsers)
    .values({ email, name, role, passwordHash: hash })
    .onConflictDoUpdate({ target: schema.adminUsers.email, set: { passwordHash: hash, role, active: true, failedAttempts: 0, lockedUntil: null } });
  console.log(`✓ Administrator ${email} (${role}) ready.`);
  if (generated) console.log(`  Generated password (shown once): ${password}`);
  process.exit(0);
}
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
