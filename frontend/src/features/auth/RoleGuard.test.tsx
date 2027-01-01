import { useStats } from "@/features/admin/admin.service";
import { useWebsites } from "@/features/websites/websites.service";
import { apiClient } from "@/lib/apiClient";
import QueryProvider from "@/providers/QueryProvider";
import { render, screen, waitFor } from "@testing-library/react";
import { AxiosError, type AxiosResponse } from "axios";
import { Toaster } from "sonner";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CurrentUserProvider, useSignedInUser } from "./CurrentUserProvider";
import { findClosedArea } from "./roleAreas";
import RoleGuard from "./RoleGuard";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/admin/websites",
}));

const get = vi.spyOn(apiClient, "get");
let answers: Record<string, unknown>;

const refusal = (status: number, code: string) =>
  new AxiosError("failed", undefined, undefined, undefined, {
    status,
    data: { success: false, code, message: "Refused" },
  } as AxiosResponse);

const signInAs = (role: "user" | "admin", id = "1") => {
  answers["/users/me"] = { id, role, name: `Person ${id}` };
};

const returnToTab = () => window.dispatchEvent(new Event("visibilitychange"));

beforeEach(() => {
  answers = { "/admin/stats": {}, "/websites": { total: 3 } };
  get.mockImplementation((url) =>
    answers[url] instanceof Error
      ? Promise.reject(answers[url])
      : Promise.resolve({ data: { data: answers[url] } }),
  );
});
afterEach(() => {
  vi.resetAllMocks();
});

const AdminPage = () => {
  useStats();
  return "Numbers of all customers";
};

const OwnPage = () => {
  const { data } = useWebsites(1);
  return `${useSignedInUser().name} has ${data?.total ?? "unknown"} websites`;
};

const show = (ui: React.ReactNode) =>
  render(
    <QueryProvider>
      <CurrentUserProvider fallback="Loading">{ui}</CurrentUserProvider>
      <Toaster />
    </QueryProvider>,
  );

it.each([
  ["user", "/admin", true],
  ["user", "/admin/users?plan=pro", true],
  ["user", "/administrator", false],
  ["user", "/dashboard/billing", false],
  ["admin", "/admin/users", false],
  ["admin", "/dashboard", false],
  ["admin", "/dashboard/billing/checkout?plan=pro", true],
] as const)("for the role %s, %s is closed: %s", (role, path, isClosed) => {
  expect(Boolean(findClosedArea(path, role))).toBe(isClosed);
});

it("leads a user out of the admin area before anything is loaded", async () => {
  signInAs("user");
  show(
    <RoleGuard area="/admin">
      <AdminPage />
    </RoleGuard>,
  );

  expect(
    await screen.findByText("Only admins can open that page."),
  ).toBeVisible();
  expect(router.replace).toHaveBeenCalledWith("/dashboard");
  expect(screen.queryByText("Numbers of all customers")).toBeNull();
  expect(get).not.toHaveBeenCalledWith("/admin/stats", expect.anything());
});

it("leads an admin from the billing pages to the plans", async () => {
  signInAs("admin");
  show(<RoleGuard area="/dashboard/billing">Pay now</RoleGuard>);

  await waitFor(() =>
    expect(router.replace).toHaveBeenCalledWith("/admin/plans"),
  );
  expect(screen.queryByText("Pay now")).toBeNull();
});

it("closes an open admin page as soon as the role is gone", async () => {
  signInAs("admin");
  answers["/admin/stats"] = refusal(403, "FORBIDDEN");
  get.mockResolvedValueOnce({ data: { data: answers["/users/me"] } });
  signInAs("user");
  show(
    <RoleGuard area="/admin">
      <AdminPage />
    </RoleGuard>,
  );

  await waitFor(() =>
    expect(router.replace).toHaveBeenCalledWith("/dashboard"),
  );
  expect(screen.queryByText("Numbers of all customers")).toBeNull();
});

it("shows nothing of the former account when another tab signs in as somebody else", async () => {
  signInAs("user", "1");
  show(<OwnPage />);
  expect(await screen.findByText("Person 1 has 3 websites")).toBeVisible();

  signInAs("user", "2");
  answers["/websites"] = new Promise(() => {});
  returnToTab();

  expect(
    await screen.findByText("Person 2 has unknown websites"),
  ).toBeVisible();
});

it("asks for a new sign-in and remembers the page when the session ran out", async () => {
  signInAs("admin");
  show("Private content");
  expect(await screen.findByText("Private content")).toBeVisible();

  answers["/users/me"] = refusal(401, "UNAUTHENTICATED");
  returnToTab();

  await waitFor(() =>
    expect(router.replace).toHaveBeenCalledWith(
      "/login?next=%2Fadmin%2Fwebsites",
    ),
  );
  expect(screen.queryByText("Private content")).toBeNull();
});
