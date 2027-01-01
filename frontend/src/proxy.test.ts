// @vitest-environment node
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import { getContentSecurityPolicy } from "./lib/contentSecurityPolicy";
import { SESSION_COOKIE } from "./lib/session";
import { proxy } from "./proxy";

const open = (path: string, isSignedIn = false) =>
  proxy(
    new NextRequest(`https://flowpilot.test${path}`, {
      headers: isSignedIn ? { cookie: `${SESSION_COOKIE}=token` } : {},
    }),
  );
const getPath = (response: Response) =>
  response.headers.get("location")?.replace("https://flowpilot.test", "");
const getPolicy = (response: Response) =>
  response.headers.get("content-security-policy") ?? "";

it.each([
  ["/dashboard", "/login?next=%2Fdashboard"],
  ["/admin/users?plan=pro", "/login?next=%2Fadmin%2Fusers%3Fplan%3Dpro"],
])("asks visitors of %s to sign in first", (path, expected) => {
  expect(getPath(open(path))).toBe(expected);
});

it.each(["/login", "/register"])(
  "sends people with a session from %s to their dashboard",
  (path) => {
    expect(getPath(open(path, true))).toBe("/dashboard");
  },
);

it.each([
  ["/", false],
  ["/", true],
  ["/pricing", true],
  ["/reset-password?token=x", true],
  ["/login", false],
  ["/dashboard", true],
  ["/administration", false],
])("opens %s with a policy (signed in: %s)", (path, isSignedIn) => {
  const response = open(path, isSignedIn);
  expect(getPath(response)).toBeUndefined();
  expect(getPolicy(response)).toMatch(/script-src 'self' 'nonce-[\w=]{40,}'/);
});

it("gives every answer a code of its own", () => {
  expect(getPolicy(open("/"))).not.toBe(getPolicy(open("/")));
});

it("allows neither inline scripts nor eval in production", () => {
  const scripts = getContentSecurityPolicy("abc", false)
    .split("; ")
    .find((rule) => rule.startsWith("script-src"));
  expect(scripts).toBe("script-src 'self' 'nonce-abc' 'strict-dynamic'");
});
