import { TooltipProvider } from "@/components/ui/tooltip";
import { CurrentUserProvider } from "@/features/auth/CurrentUserProvider";
import { apiClient } from "@/lib/apiClient";
import QueryProvider from "@/providers/QueryProvider";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { AdminUserDetails, Stats } from "./admin.service";
import AdminOnly from "./AdminOnly";
import AdminOverview from "./AdminOverview";
import { getAxisMax } from "./AuditChart";
import UserDetails from "./UserDetails";
import UserList from "./UserList";

const navigation = vi.hoisted(() => ({ replace: vi.fn(), query: "" }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: navigation.replace }),
  usePathname: () => "/admin",
  useSearchParams: () => new URLSearchParams(navigation.query),
}));
const toast = vi.hoisted(() => vi.fn());
vi.mock("@/components/feedback/showToast", () => ({ showToast: toast }));

const get = vi.spyOn(apiClient, "get");
const patch = vi.spyOn(apiClient, "patch");

const user: AdminUserDetails = {
  id: "u2",
  name: "Sam Lee",
  email: "sam@example.com",
  role: "user",
  isActive: true,
  createdAt: "2026-12-01T10:00:00.000Z",
  planId: "pro",
  websiteCount: 2,
  currentPeriodEnd: "2027-01-20T10:00:00.000Z",
  paid: { amount: 199_800, currency: "INR" },
};
const stats: Stats = {
  periodDays: 30,
  users: { total: 40, new: 7, deactivated: 3 },
  plans: [
    { id: "free", users: 30 },
    { id: "pro", users: 8 },
    { id: "business", users: 2 },
  ],
  revenue: { amount: 1_398_600, currency: "INR", payments: 10 },
  websites: { total: 55, active: 50 },
  audits: {
    waiting: 4,
    running: 1,
    days: [
      { date: "2026-12-31", completed: 12, failed: 2 },
      { date: "2027-01-01", completed: 0, failed: 0 },
    ],
    latestFailures: [
      {
        id: "a1",
        website: { name: "Shop", url: "https://shop.example.com" },
        user: { id: "u2", name: "Sam Lee" },
        reason: "The website did not answer in time.",
        failedAt: "2026-12-31T10:00:00.000Z",
      },
    ],
  },
};
const pageOf = (...results: unknown[]) => ({
  results,
  page: 1,
  pageSize: 10,
  total: results.length,
  totalPages: 1,
});

let answers: Record<string, unknown>;
beforeEach(() => {
  navigation.query = "";
  answers = {
    "/users/me": { ...user, id: "u1", name: "Admin", role: "admin" },
    "/health": { status: "ok", database: "up" },
    "/admin/stats": stats,
    "/admin/users": pageOf(user),
    "/admin/users/u1": { ...user, id: "u1" },
    "/admin/users/u2": user,
    "/admin/users/u2/websites": pageOf(),
    "/admin/users/u2/payments": pageOf(),
  };
  get.mockImplementation((url) =>
    Promise.resolve({ data: { data: answers[url] ?? pageOf() } }),
  );
});
afterEach(() => {
  vi.resetAllMocks();
});

const show = (children: ReactNode) =>
  render(
    <QueryProvider>
      <TooltipProvider>
        <CurrentUserProvider fallback="Loading">
          <AdminOnly>{children}</AdminOnly>
        </CurrentUserProvider>
      </TooltipProvider>
    </QueryProvider>,
  );

it("turns away everybody who is not an admin, before anything is loaded", async () => {
  answers["/users/me"] = user;
  show(<AdminOverview />);
  expect(await screen.findByText("This area is for admins")).toBeVisible();
  expect(get).not.toHaveBeenCalledWith("/admin/stats", expect.anything());
});

it("shows the numbers of the service, also without the chart", async () => {
  show(<AdminOverview />);
  expect(await screen.findByText("7 new in 30 days")).toBeInTheDocument();
  expect(screen.getByText("₹13,986")).toBeInTheDocument();
  expect(screen.getByRole("row", { name: "31 Dec 12 2" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Sam Lee" })).toHaveAttribute(
    "href",
    "/admin/users/u2",
  );
});

it.each([
  [0, 2],
  [3, 4],
  [6, 6],
  [14, 20],
  [101, 200],
])("ends the axis of a chart up to %i at %i", (highest, max) => {
  expect(getAxisMax(highest)).toBe(max);
});

it("takes the filters from the address", async () => {
  navigation.query = "search=sam&plan=pro&status=wrong&page=2";
  show(<UserList />);
  expect(await screen.findByRole("link", { name: "Sam Lee" })).toBeVisible();
  expect(get).toHaveBeenCalledWith(
    "/admin/users",
    expect.objectContaining({
      params: { search: "sam", plan: "pro", status: "", page: 2 },
    }),
  );
  expect(screen.getByRole("searchbox")).toHaveValue("sam");
});

it("searches once after typing, from the first page", async () => {
  navigation.query = "plan=pro&page=3";
  show(<UserList />);
  await userEvent.type(await screen.findByRole("searchbox"), " asha ");
  await waitFor(() => expect(navigation.replace).toHaveBeenCalled());
  expect(navigation.replace.mock.calls).toEqual([
    ["/admin/users?search=asha&plan=pro", { scroll: false }],
  ]);
});

it("says so when nobody matches", async () => {
  answers["/admin/users"] = pageOf();
  show(<UserList />);
  expect(await screen.findByText("No users found")).toBeVisible();
});

it("deactivates an account after a question", async () => {
  patch.mockResolvedValue({ data: { data: { ...user, isActive: false } } });
  show(<UserDetails userId="u2" />);
  const label = "Deactivate account";
  await userEvent.click(await screen.findByRole("button", { name: label }));
  const dialog = screen.getByRole("alertdialog", {
    name: "Deactivate Sam Lee?",
  });
  expect(patch).not.toHaveBeenCalled();
  await userEvent.click(within(dialog).getByRole("button", { name: label }));

  expect(patch).toHaveBeenCalledWith("/admin/users/u2", { isActive: false });
  expect(
    await screen.findByRole("button", { name: "Activate account" }),
  ).toBeVisible();
  expect(toast).toHaveBeenCalledWith("success", "Account deactivated");
});

it("offers no change for the own account", async () => {
  show(<UserDetails userId="u1" />);
  expect(await screen.findByText(/This is your own account/)).toBeVisible();
  expect(screen.queryByRole("button", { name: /admin|account/ })).toBeNull();
});
