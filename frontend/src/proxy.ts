import { NextResponse, type NextRequest } from "next/server";
import { RoutePaths } from "./constants/routePaths";
import { getLoginPath } from "./lib/loginRedirect";
import { SESSION_COOKIE } from "./lib/session";

/**
 * Sends people to the right page before anything is rendered. It only looks at
 * whether a session cookie exists: the API decides whether it is valid.
 */
export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has(SESSION_COOKIE);
  const { pathname, search } = request.nextUrl;
  const isProtected =
    pathname.startsWith(RoutePaths.DASHBOARD) ||
    pathname.startsWith(RoutePaths.ADMIN);

  if (isProtected && !hasSession) {
    return NextResponse.redirect(
      new URL(getLoginPath(pathname + search), request.url),
    );
  }
  if (!isProtected && hasSession) {
    return NextResponse.redirect(new URL(RoutePaths.DASHBOARD, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/login", "/register"],
};
