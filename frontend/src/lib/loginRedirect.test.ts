import { expect, it } from "vitest";
import { getLoginPath, getReturnPath } from "./loginRedirect";

it("returns to the page the visitor asked for", () => {
  const target = "/dashboard/settings?tab=a&b=c";
  const { searchParams } = new URL(getLoginPath(target), "http://localhost");
  expect(getReturnPath(searchParams.get("next"))).toBe(target);
});

it("returns to the admin area", () => {
  expect(getReturnPath("/admin/users?plan=pro")).toBe("/admin/users?plan=pro");
});

it.each([
  undefined,
  ["/dashboard", "/dashboard"],
  "https://evil.example/dashboard",
  "//evil.example",
  "/\\evil.example",
  "javascript:alert(1)",
  "/dashboard.evil.example",
  "/administrator",
  "/login",
])("never follows %j", (next) => {
  expect(getReturnPath(next)).toBe("/dashboard");
});
