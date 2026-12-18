import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED = ["/dashboard", "/members", "/follow-ups", "/team", "/reports", "/import-export", "/settings", "/audit", "/account"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(p + "/"));
  if (!isProtected && pathname !== "/login") return NextResponse.next();

  // Verify the Supabase session against the Auth server — a stale cookie from
  // a deleted account must not count as logged in (prevents redirect loops).
  let user = null;
  try {
    const response = NextResponse.next({ request });
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: (cookiesToSet) =>
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            ),
        },
      }
    );
    const { data } = await supabase.auth.getUser();
    user = data.user;
    if (user) return finalize(response, request, pathname, true);
    return finalize(response, request, pathname, false);
  } catch {
    user = null;
  }
  return finalize(NextResponse.next({ request }), request, pathname, false);
}

function finalize(
  response: NextResponse,
  request: NextRequest,
  pathname: string,
  authed: boolean
) {
  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(p + "/"));
  if (isProtected && !authed) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (pathname === "/login" && authed) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/members/:path*", "/follow-ups/:path*", "/team/:path*", "/reports/:path*", "/import-export/:path*", "/settings/:path*", "/audit/:path*", "/account/:path*", "/login"],
};
