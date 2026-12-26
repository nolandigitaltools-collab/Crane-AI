import { NextRequest, NextResponse } from "next/server";

/** First gate only: the API checks the session and role on every request. */
export function proxy(req: NextRequest) {
  if (req.cookies.has("crane_session")) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = { matcher: ["/app/:path*", "/admin/:path*"] };
