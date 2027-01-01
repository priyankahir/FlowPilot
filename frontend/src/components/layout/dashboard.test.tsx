import { TooltipProvider } from "@/components/ui/tooltip";
import PasswordForm from "@/features/settings/PasswordForm";
import ProfileForm from "@/features/settings/ProfileForm";
import { CurrentUserProvider } from "@/features/auth/CurrentUserProvider";
import { apiClient } from "@/lib/apiClient";
import QueryProvider from "@/providers/QueryProvider";
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, type AxiosResponse } from "axios";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import DashboardShell from "./DashboardShell";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/dashboard/settings",
}));

const get = vi.spyOn(apiClient, "get");
const post = vi.spyOn(apiClient, "post");
const patch = vi.spyOn(apiClient, "patch");

const user = {
  id: "1",
  name: "Demo User",
  email: "demo@example.com",
  role: "user",
};

const mockAccount = (total: number, maxWebsites: number | null) => {
  const answers: Record<string, unknown> = {
    "/users/me": user,
    "/subscriptions/me": { plan: { name: "Pro", maxWebsites } },
    "/websites": { results: [], total },
  };
  get.mockImplementation((url) =>
    Promise.resolve({ data: { data: answers[url] } }),
  );
};

beforeEach(() => {
  mockAccount(7, 10);
  post.mockResolvedValue({ data: { data: null } });
});

afterEach(() => {
  vi.resetAllMocks();
});

const apiFailure = (code: string, error?: Record<string, string[]>) =>
  new AxiosError("failed", undefined, undefined, undefined, {
    status: 400,
    data: { success: false, code, message: "Request failed", error },
  } as AxiosResponse);

const renderDashboard = (children: ReactNode) =>
  render(
    <QueryProvider>
      <TooltipProvider>
        <CurrentUserProvider fallback="Loading">
          <DashboardShell>{children}</DashboardShell>
        </CurrentUserProvider>
      </TooltipProvider>
    </QueryProvider>,
  );

it("shows nothing private to a visitor and asks them to sign in", async () => {
  get.mockRejectedValue(apiFailure("UNAUTHENTICATED"));
  renderDashboard("Private content");

  await waitFor(() =>
    expect(router.replace).toHaveBeenCalledWith(
      "/login?next=%2Fdashboard%2Fsettings",
    ),
  );
  expect(screen.queryByText("Private content")).not.toBeInTheDocument();
});

it("offers a retry instead of signing out when the API is down", async () => {
  get.mockRejectedValueOnce(new AxiosError("Network Error"));
  renderDashboard("Private content");

  await userEvent.click(
    await screen.findByRole("button", { name: "Try again" }),
  );

  expect(await screen.findByText("Private content")).toBeInTheDocument();
  expect(router.replace).not.toHaveBeenCalled();
});

it("marks only the current page in the navigation", async () => {
  renderDashboard("Content");
  const nav = await screen.findByRole("navigation", { name: "Main" });
  expect(within(nav).getByRole("link", { current: "page" })).toHaveTextContent(
    "Settings",
  );
});

it("shows the admin sections to admins only, in the same navigation", async () => {
  renderDashboard("Content");
  const nav = await screen.findByRole("navigation", { name: "Main" });
  expect(within(nav).getAllByRole("link")).toHaveLength(4);

  cleanup();
  get.mockResolvedValue({ data: { data: { ...user, role: "admin" } } });
  renderDashboard("Content");
  const adminNav = await screen.findByRole("navigation", { name: "Main" });
  const links = within(adminNav).getAllByRole("link");
  expect(links.map((link) => link.textContent)).toEqual([
    "Overview",
    "Websites",
    "Settings",
    "Admin overview",
    "Users",
    "Plans",
    "All websites",
    "All audits",
    "All payments",
    "Activity log",
  ]);
});

it.each([
  [7, 10, "Pro plan 7 of 10 websites"],
  [1, 1, "Pro plan 1 of 1 website"],
  [24, null, "Pro plan 24 websites"],
])(
  "shows %i websites with a limit of %s beside the plan",
  async (total, limit, name) => {
    mockAccount(total, limit);
    renderDashboard("Content");

    expect(await screen.findByRole("link", { name })).toHaveAttribute(
      "href",
      "/dashboard/billing",
    );
  },
);

it("opens the mobile menu and closes it with Escape", async () => {
  renderDashboard("Content");
  await userEvent.click(
    await screen.findByRole("button", { name: "Open menu" }),
  );
  const menu = screen.getByRole("dialog", { name: "Menu" });
  expect(
    within(menu).getByRole("link", { name: "Overview" }),
  ).toBeInTheDocument();

  await userEvent.keyboard("{Escape}");

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("closes the mobile menu when a page is chosen", async () => {
  renderDashboard("Content");
  await userEvent.click(
    await screen.findByRole("button", { name: "Open menu" }),
  );
  const menu = screen.getByRole("dialog", { name: "Menu" });
  const link = within(menu).getByRole("link", { name: "Settings" });
  // jsdom cannot open another page.
  link.addEventListener("click", (event) => event.preventDefault());
  await userEvent.click(link);

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("signs out from the account menu", async () => {
  renderDashboard("Private content");
  await userEvent.click(
    await screen.findByRole("button", { name: /Account menu/ }),
  );
  await userEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));

  await waitFor(() => expect(router.replace).toHaveBeenCalled());
  expect(router.replace.mock.calls).toEqual([["/login"]]);
  expect(post).toHaveBeenCalledWith("/auth/logout");
  expect(screen.queryByText("Private content")).not.toBeInTheDocument();
});

it("shows a new name everywhere after saving it", async () => {
  patch.mockResolvedValue({ data: { data: { ...user, name: "New Name" } } });
  renderDashboard(<ProfileForm />);
  const input = await screen.findByLabelText("Name");
  await userEvent.clear(input);
  await userEvent.type(input, "New Name");
  await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

  expect(
    await screen.findByRole("button", { name: "Account menu for New Name" }),
  ).toBeInTheDocument();
  expect(patch).toHaveBeenCalledWith("/users/me", { name: "New Name" });
});

it("shows a wrong current password on its field", async () => {
  const message = "Your current password is incorrect";
  post.mockRejectedValue(
    apiFailure("INVALID_CREDENTIALS", { currentPassword: [message] }),
  );
  renderDashboard(<PasswordForm />);
  await userEvent.type(
    await screen.findByLabelText("Current password"),
    "wrong",
  );
  await userEvent.type(screen.getByLabelText("New password"), "Password2");
  await userEvent.click(
    screen.getByRole("button", { name: "Change password" }),
  );

  await waitFor(() =>
    expect(
      screen.getByLabelText("Current password"),
    ).toHaveAccessibleDescription(message),
  );
});
