import { NextRequest, NextResponse } from "next/server";

/** First gate only: the API checks the session and role on every request. */
export function proxy(req: NextRequest) {
  const pathname = req.nextUrl.pathname;
  const isProtected = pathname === "/app" || pathname.startsWith("/app/")
    || pathname === "/admin" || pathname.startsWith("/admin/")
    || pathname === "/parliament" || pathname.startsWith("/parliament/");

  // Every matched application route requires a sign-in cookie.
  if (isProtected && !req.cookies.has("crane_session")) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Keep the public URL as /parliament while reusing the existing admin pages.
  if (pathname === "/parliament" || pathname.startsWith("/parliament/")) {
    const target = req.nextUrl.clone();
    target.pathname = pathname.replace(/^\/parliament(?=\/|$)/, "/admin");
    return NextResponse.rewrite(target);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/app", "/app/:path*", "/admin", "/admin/:path*", "/parliament", "/parliament/:path*"],
};
