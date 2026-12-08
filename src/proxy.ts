import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/constants";

// Presence check only; the signature is verified by route handlers and server components.
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  // Skip /login, /api (handlers return 401 JSON themselves), Next internals and files with an extension.
  matcher: ["/((?!login|api|_next|.*\\..*).*)"],
};
