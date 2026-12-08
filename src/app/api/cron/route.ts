import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { runMaintenance } from "@/lib/maintenance";

/** Point a scheduler (e.g. every 5 minutes) at /api/cron with header `Authorization: Bearer <CRON_SECRET>`. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET || "";
  const given = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "") || new URL(req.url).searchParams.get("key") || "";
  const ok = secret.length >= 16 && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await runMaintenance(true);
  return NextResponse.json({ ok: true, ranAt: new Date().toISOString() });
}
