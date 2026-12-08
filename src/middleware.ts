import { NextResponse, type NextRequest } from "next/server";

const COOKIE = "anne_admin";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // Admin: cheap presence check here; the full session + role check runs on the server for every page/action.
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    if (!req.cookies.get(COOKIE)) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }
  // CSRF defence for JSON APIs: browsers must send a same-origin Origin header. Webhooks are exempt (they are signed).
  if (pathname.startsWith("/api/") && req.method !== "GET" && !pathname.startsWith("/api/payments/mpesa/callback") && !pathname.startsWith("/api/payments/paystack/webhook")) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (origin && host && new URL(origin).host !== host) {
      return NextResponse.json({ error: "Cross-origin request blocked" }, { status: 403 });
    }
  }
  const res = NextResponse.next();
  if (pathname.startsWith("/admin")) {
    res.headers.set("Cache-Control", "no-store");
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return res;
}

export const config = { matcher: ["/admin/:path*", "/api/:path*"] };
