import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED = ["/dashboard", "/members", "/follow-ups", "/team", "/reports", "/import-export", "/settings", "/audit", "/account"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Supabase SSR stores the session in chunked `sb-<ref>-auth-token[.n]` cookies
  const hasSession = request.cookies
    .getAll()
    .some((c) => c.name.includes("auth-token"));
  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(p + "/"));

  if (isProtected && !hasSession) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (pathname === "/login" && hasSession) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/members/:path*", "/follow-ups/:path*", "/team/:path*", "/reports/:path*", "/import-export/:path*", "/settings/:path*", "/audit/:path*", "/account/:path*", "/login"],
};
