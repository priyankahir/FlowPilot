// @vitest-environment node
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import { proxy } from "./proxy";

const visit = (path: string, cookie = "") =>
  proxy(
    new NextRequest(`http://localhost:3000${path}`, { headers: { cookie } }),
  ).headers.get("location");

it("sends visitors to sign in and remembers the page", () => {
  expect(visit("/dashboard/settings?a=1")).toBe(
    "http://localhost:3000/login?next=%2Fdashboard%2Fsettings%3Fa%3D1",
  );
});

it("protects the admin area in the same way", () => {
  expect(visit("/admin/users")).toBe(
    "http://localhost:3000/login?next=%2Fadmin%2Fusers",
  );
  expect(visit("/admin/users", "fp_access=token")).toBeNull();
});

it("sends signed-in users past the sign-in pages", () => {
  expect(visit("/login", "fp_access=token")).toBe(
    "http://localhost:3000/dashboard",
  );
  expect(visit("/register", "fp_access=token")).toBe(
    "http://localhost:3000/dashboard",
  );
});

it("lets everyone else through", () => {
  expect(visit("/dashboard", "fp_access=token")).toBeNull();
  expect(visit("/login")).toBeNull();
});
