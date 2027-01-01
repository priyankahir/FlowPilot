import { TooltipProvider } from "@/components/ui/tooltip";
import { CurrentUserProvider } from "@/features/auth/CurrentUserProvider";
import { apiClient } from "@/lib/apiClient";
import QueryProvider from "@/providers/QueryProvider";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import ActivityFeed from "./ActivityFeed";
import type {
  AdminAudit,
  AdminUserDetails,
  AdminWebsite,
  Stats,
} from "./admin.service";
import AdminOnly from "./AdminOnly";
import AdminOverview from "./AdminOverview";
import AllAudits from "./AllAudits";
import AllWebsites from "./AllWebsites";
import { getAxisMax } from "./ChartFrame";
import { describeDevice } from "./describeDevice";
import UserDetails from "./UserDetails";
import UserList from "./UserList";

const navigation = vi.hoisted(() => ({ replace: vi.fn(), query: "" }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: navigation.replace }),
  usePathname: () => "/admin/users",
  useSearchParams: () => new URLSearchParams(navigation.query),
}));
const toast = vi.hoisted(() => vi.fn());
vi.mock("@/components/feedback/showToast", () => ({ showToast: toast }));

const get = vi.spyOn(apiClient, "get");
const patch = vi.spyOn(apiClient, "patch");
const post = vi.spyOn(apiClient, "post");
const put = vi.spyOn(apiClient, "put");

const user: AdminUserDetails = {
  id: "u2",
  name: "Sam Lee",
  email: "sam@example.com",
  role: "user",
  isActive: true,
  createdAt: "2026-12-01T10:00:00.000Z",
  planId: "pro",
  websiteCount: 2,
  lastSeenAt: null,
  currentPeriodEnd: "2027-01-20T10:00:00.000Z",
  paid: { amount: 199_800, currency: "INR" },
};
const person = { id: "u2", name: "Sam Lee", email: user.email, isActive: true };
const nothing = {
  newUsers: 0,
  revenue: 0,
  payments: 0,
  completed: 0,
  failed: 0,
};
const stats: Stats = {
  currency: "INR",
  users: { total: 40, active: 37, deactivated: 3, admins: 2 },
  plans: [
    { id: "free", users: 30 },
    { id: "pro", users: 8 },
    { id: "business", users: 2 },
  ],
  websites: { total: 55, active: 50 },
  queue: { waiting: 4, running: 1 },
  days: [
    { ...nothing, date: "2026-12-31", completed: 12, failed: 2 },
    { ...nothing, date: "2027-01-01" },
  ],
  current: {
    newUsers: 9,
    revenue: 1_398_600,
    payments: 10,
    completed: 12,
    failed: 2,
  },
  previous: { ...nothing, newUsers: 12, revenue: 699_300 },
};
const failedAudit: AdminAudit = {
  id: "a1",
  websiteId: "w1",
  trigger: "scheduled",
  status: "failed",
  attempts: 3,
  overallScore: null,
  failureReason: "The website did not answer in time.",
  createdAt: "2026-12-31T10:00:00.000Z",
  finishedAt: "2026-12-31T10:00:09.000Z",
  retryAt: null,
  website: { name: "Shop", url: "https://shop.example.com" },
  user: person,
};
const website: AdminWebsite = {
  id: "w1",
  name: "Shop",
  url: "https://shop.example.com",
  status: "active",
  isPausedByPlan: false,
  auditIntervalMinutes: 60,
  createdAt: "2026-12-01T10:00:00.000Z",
  nextAuditAt: null,
  latestScore: 82,
  lastAuditedAt: null,
  user: person,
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
    "/admin/users/u2/sessions": [],
    "/admin/audits": pageOf(failedAudit),
    "/admin/websites": pageOf(website),
  };
  get.mockImplementation((url) =>
    Promise.resolve({ data: { data: answers[url] ?? pageOf() } }),
  );
  for (const method of [patch, post, put]) {
    method.mockResolvedValue({ data: { data: null } });
  }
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
  expect(await screen.findByText("This page is for admins")).toBeVisible();
  expect(get).not.toHaveBeenCalledWith("/admin/stats", expect.anything());
});

it("compares the numbers with the month before, where there is one", async () => {
  show(<AdminOverview />);
  const card = (name: string) =>
    within(
      screen
        .getByRole("heading", { name })
        .closest(".rounded-xl") as HTMLElement,
    );
  expect(await screen.findByText("₹13,986")).toBeInTheDocument();
  expect(card("Revenue").getByText(/^\+100%/)).toBeInTheDocument();
  expect(card("New users").getByText(/^-25%/)).toBeInTheDocument();
  expect(card("Audits").getByText("86% completed")).toBeInTheDocument();
  expect(card("Audits").queryByText(/compared/)).toBeNull();
  expect(card("On a paid plan").getByText("25%")).toBeInTheDocument();
  // The same numbers as the chart, for everybody who cannot see it.
  expect(screen.getByRole("row", { name: "31 Dec 12 2" })).toBeInTheDocument();
});

it("runs a failed audit again", async () => {
  show(<AllAudits />);
  expect(await screen.findByText(/did not answer in time/)).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: /audit of Shop/ }));
  expect(post).toHaveBeenCalledWith("/admin/websites/w1/audits");
  expect(toast).toHaveBeenCalledWith("success", "Audit started");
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
  navigation.query = "search=sam&plan=pro&group=wrong&sort=name&page=2";
  show(<UserList />);
  expect(await screen.findByRole("link", { name: "Sam Lee" })).toBeVisible();
  const params = {
    search: "sam",
    plan: "pro",
    group: "",
    sort: "name",
    page: 2,
  };
  expect(get).toHaveBeenCalledWith(
    "/admin/users",
    expect.objectContaining({ params }),
  );
  expect(screen.getByRole("searchbox")).toHaveValue("sam");
});

it("searches once after typing, from the first page", async () => {
  navigation.query = "plan=pro&page=3";
  show(<UserList />);
  await userEvent.type(await screen.findByRole("searchbox"), " asha ");
  await waitFor(() => expect(navigation.replace).toHaveBeenCalled());
  expect(navigation.replace.mock.calls).toEqual([
    ["/admin/users?plan=pro&search=asha", { scroll: false }],
  ]);
});

it("counts the groups of users and filters by them", async () => {
  show(<UserList />);
  const group = await screen.findByRole("button", {
    name: /^Deactivated\s*3$/,
  });
  expect(group).toHaveAttribute("aria-pressed", "false");
  await userEvent.click(group);
  expect(navigation.replace).toHaveBeenCalledWith(
    "/admin/users?group=deactivated",
    { scroll: false },
  );
});

it("says so when nobody matches", async () => {
  answers["/admin/users"] = pageOf();
  show(<UserList />);
  expect(await screen.findByText("No users found")).toBeVisible();
});

const startAction = async (name: string) => {
  await userEvent.click(
    await screen.findByRole("button", { name: "Actions for Sam Lee" }),
  );
  await userEvent.click(await screen.findByRole("menuitem", { name }));
};

it("deactivates an account from the list, after a question", async () => {
  show(<UserList />);
  await startAction("Deactivate account");
  const dialog = await screen.findByRole("alertdialog", {
    name: "Deactivate Sam Lee?",
  });
  expect(patch).not.toHaveBeenCalled();
  await userEvent.click(
    within(dialog).getByRole("button", { name: "Deactivate account" }),
  );

  expect(patch).toHaveBeenCalledWith("/admin/users/u2", { isActive: false });
  await waitFor(() =>
    expect(toast).toHaveBeenCalledWith("success", "Account deactivated"),
  );
});

it("gives a plan for some days, and Free without an end", async () => {
  show(<UserList />);
  await startAction("Change plan");
  const choose = (name: string | RegExp) =>
    userEvent.click(screen.getByRole("radio", { name }));
  const save = () =>
    userEvent.click(screen.getByRole("button", { name: "Save plan" }));
  expect(await screen.findByRole("radio", { name: /^Pro/ })).toBeChecked();
  await choose(/^Business/);
  await choose("90 days");
  await save();
  expect(put).toHaveBeenLastCalledWith("/admin/users/u2/plan", {
    plan: "business",
    days: 90,
  });

  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await startAction("Change plan");
  await choose(/^Free/);
  expect(screen.queryByRole("radio", { name: "90 days" })).toBeNull();
  await save();
  expect(put).toHaveBeenLastCalledWith("/admin/users/u2/plan", {
    plan: "free",
  });
});

it("signs a user out of every device", async () => {
  show(<UserDetails userId="u2" />);
  const name = "Sign out everywhere";
  await userEvent.click(await screen.findByRole("button", { name }));
  const dialog = await screen.findByRole("alertdialog");
  await userEvent.click(within(dialog).getByRole("button", { name }));
  expect(post).toHaveBeenCalledWith("/admin/users/u2/sign-out");
});

it("offers only the plan for the own account", async () => {
  show(<UserDetails userId="u1" />);
  expect(await screen.findByText(/This is your own account/)).toBeVisible();
  expect(screen.getByRole("button", { name: "Change plan" })).toBeVisible();
  expect(
    screen.queryByRole("button", { name: /admin role|account|Sign out/ }),
  ).toBeNull();
});

it("pauses a website and shows why something was refused", async () => {
  show(<AllWebsites />);
  const pause = async () => {
    await userEvent.click(
      await screen.findByRole("button", { name: "Actions for Shop" }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Pause website" }),
    );
  };
  await pause();
  expect(patch).toHaveBeenCalledWith("/admin/websites/w1", {
    status: "paused",
  });
  await waitFor(() =>
    expect(toast).toHaveBeenCalledWith("success", "Website paused"),
  );

  patch.mockRejectedValue(new AxiosError("Network Error"));
  await pause();
  await waitFor(() =>
    expect(toast).toHaveBeenLastCalledWith("error", expect.any(String)),
  );
});

it("tells in words who changed what", () => {
  const entry = {
    admin: { ...person, name: "Priya" },
    user: person,
    createdAt: "2026-12-31T10:00:00.000Z",
  };
  render(
    <ActivityFeed
      entries={[
        { ...entry, id: "1", action: "admin_added", detail: null },
        { ...entry, id: "2", action: "plan_changed", detail: "Pro for 7 days" },
        { ...entry, id: "3", action: "website_paused", detail: "Shop" },
      ]}
    />,
  );
  const [first, second, third] = screen.getAllByRole("listitem");
  expect(first).toHaveTextContent("Priya made Sam Lee an admin");
  expect(second).toHaveTextContent("the plan of Sam Lee to Pro for 7 days");
  expect(third).toHaveTextContent("Priya paused “Shop” of Sam Lee");
});

it.each([
  [null, "Unknown device"],
  ["curl/8.9", "Unknown device"],
  [
    "Mozilla/5.0 (Windows NT 10.0) Chrome/140.0 Safari/537.36 Edg/140.0",
    "Edge on Windows",
  ],
  [
    "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Version/19.0 Safari/604.1",
    "Safari on iPhone",
  ],
])("describes the device %s", (userAgent, device) => {
  expect(describeDevice(userAgent)).toBe(device);
});
