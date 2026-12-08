import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";

export async function POST(req: Request) {
  if (!rateLimit(`nl:${await clientIp()}`, 5, 60_000)) return NextResponse.json({ error: "Please try again shortly." }, { status: 429 });
  const parsed = z.object({ email: z.string().trim().toLowerCase().email().max(160) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  const db = await getDb();
  await db.insert(schema.newsletterSubscribers).values({ email: parsed.data.email }).onConflictDoNothing();
  return NextResponse.json({ message: "Thank you — you're on the list. Watch your inbox for new arrivals and offers." });
}
