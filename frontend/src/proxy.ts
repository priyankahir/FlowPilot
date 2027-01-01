import { NextResponse, type NextRequest } from "next/server";
import { RoutePaths } from "./constants/routePaths";
import {
  getContentSecurityPolicy,
  NONCE_HEADER,
} from "./lib/contentSecurityPolicy";
import { getLoginPath } from "./lib/loginRedirect";
import { SESSION_COOKIE } from "./lib/session";

const CSP_HEADER = "Content-Security-Policy";
const GUEST_PAGES: string[] = [RoutePaths.LOGIN, RoutePaths.REGISTER];

/**
 * Where somebody belongs instead, if anywhere. It only looks at whether a session
 * cookie exists: the API decides whether it is valid.
 */
const getRedirect = ({ cookies, nextUrl }: NextRequest): string | undefined => {
  const hasSession = cookies.has(SESSION_COOKIE);
  const { pathname, search } = nextUrl;
  const isProtected = [RoutePaths.DASHBOARD, RoutePaths.ADMIN].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  if (isProtected && !hasSession) return getLoginPath(pathname + search);
  if (GUEST_PAGES.includes(pathname) && hasSession) return RoutePaths.DASHBOARD;
};

/** Runs before a page is rendered. */
export function proxy(request: NextRequest) {
  const redirect = getRedirect(request);
  if (redirect) return NextResponse.redirect(new URL(redirect, request.url));

  const nonce = btoa(crypto.randomUUID());
  const policy = getContentSecurityPolicy(nonce);

  // Next.js reads the code from the policy and puts it on its own scripts.
  const headers = new Headers(request.headers);
  headers.set(NONCE_HEADER, nonce);
  headers.set(CSP_HEADER, policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set(CSP_HEADER, policy);
  return response;
}

export const config = {
  // All pages, but not the API and the files of the build.
  matcher: ["/((?!api/|_next/).*)"],
};
