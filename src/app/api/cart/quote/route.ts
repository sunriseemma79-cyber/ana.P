import { NextResponse } from "next/server";
import { z } from "zod";
import { cartItemsSchema, quoteCart } from "@/lib/cart";

const body = z.object({ items: cartItemsSchema, code: z.string().max(40).optional().nullable() });

export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid cart" }, { status: 400 });
  const { codeId: _omit, ...quote } = await quoteCart(parsed.data.items, parsed.data.code);
  void _omit;
  return NextResponse.json(quote, { headers: { "Cache-Control": "no-store" } });
}
