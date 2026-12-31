import type { CookieOptions, Request, Response } from "express";
import { env } from "../../config/env.js";
import { REFRESH_TOKEN_TTL_MS } from "./refresh-session.service.js";

const ACCESS_COOKIE = "fp_access";
const REFRESH_COOKIE = "fp_refresh";

const baseOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: env.NODE_ENV === "production",
};
const accessOptions: CookieOptions = { ...baseOptions, path: "/" };
// Sent only where it is needed, so other endpoints never receive it.
const refreshOptions: CookieOptions = { ...baseOptions, path: "/api/v1/auth" };

export type AuthTokens = { accessToken: string; refreshToken: string };

export function setAuthCookies(res: Response, tokens: AuthTokens): void {
  // Kept for as long as the session, although the token inside expires sooner.
  // The frontend can then tell a session worth refreshing from a visitor.
  res.cookie(ACCESS_COOKIE, tokens.accessToken, {
    ...accessOptions,
    maxAge: REFRESH_TOKEN_TTL_MS,
  });
  res.cookie(REFRESH_COOKIE, tokens.refreshToken, {
    ...refreshOptions,
    maxAge: REFRESH_TOKEN_TTL_MS,
  });
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(ACCESS_COOKIE, accessOptions);
  res.clearCookie(REFRESH_COOKIE, refreshOptions);
}

const readCookie = (req: Request, name: string): string | undefined => {
  const value = (req.cookies as Record<string, unknown>)[name];
  return typeof value === "string" ? value : undefined;
};

export const readAccessToken = (req: Request) => readCookie(req, ACCESS_COOKIE);
export const readRefreshToken = (req: Request) =>
  readCookie(req, REFRESH_COOKIE);
