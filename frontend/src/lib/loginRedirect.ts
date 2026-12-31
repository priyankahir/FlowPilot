import { RoutePaths } from "@/constants/routePaths";

const PROTECTED_PATH = /^\/dashboard(?=$|[/?])/;

/** The sign-in page, with a note of where to return afterwards. */
export const getLoginPath = (returnTo: string): string =>
  `${RoutePaths.LOGIN}?${new URLSearchParams({ next: returnTo })}`;

/**
 * Where to go after signing in. The value comes from the address bar, so only
 * our own protected pages are accepted. Anything else could lead to another site.
 */
export const getReturnPath = (next: unknown): string =>
  typeof next === "string" && PROTECTED_PATH.test(next)
    ? next
    : RoutePaths.DASHBOARD;
