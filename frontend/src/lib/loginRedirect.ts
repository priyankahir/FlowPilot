import { RoutePaths } from "@/constants/routePaths";

const PROTECTED_PATH = /^\/(dashboard|admin)(?=$|[/?])/;

const withReturnPath = (path: string, returnTo: string): string =>
  `${path}?${new URLSearchParams({ next: returnTo })}`;

/** The sign-in page, with a note of where to return afterwards. */
export const getLoginPath = (returnTo: string): string =>
  withReturnPath(RoutePaths.LOGIN, returnTo);

export const getRegisterPath = (returnTo: string): string =>
  withReturnPath(RoutePaths.REGISTER, returnTo);

/**
 * Where to go after signing in. The value comes from the address bar, so only
 * our own protected pages are accepted. Anything else could lead to another site.
 */
export const getReturnPath = (next: unknown): string =>
  typeof next === "string" && PROTECTED_PATH.test(next)
    ? next
    : RoutePaths.DASHBOARD;
