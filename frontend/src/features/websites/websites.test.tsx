import type { Plan } from "@/features/billing/billing.service";
import { apiClient } from "@/lib/apiClient";
import QueryProvider from "@/providers/QueryProvider";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, type AxiosResponse } from "axios";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import AddWebsiteForm from "./AddWebsiteForm";
import WebsiteDetails from "./WebsiteDetails";
import WebsiteList from "./WebsiteList";
import type { Website } from "./websites.service";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const get = vi.spyOn(apiClient, "get");
const post = vi.spyOn(apiClient, "post");
const patch = vi.spyOn(apiClient, "patch");
const remove = vi.spyOn(apiClient, "delete");

afterEach(() => {
  vi.resetAllMocks();
});

const pro: Plan = {
  id: "pro",
  name: "Pro",
  price: 99900,
  maxWebsites: 10,
  minAuditIntervalMinutes: 60,
  hasAiRecommendations: true,
  aiQuestionsPerDay: 20,
  hasPriorityProcessing: false,
};
const free: Plan = {
  ...pro,
  id: "free",
  name: "Free",
  maxWebsites: 1,
  minAuditIntervalMinutes: 1440,
};
const shop: Website = {
  id: "w1",
  name: "Shop",
  url: "https://shop.example.com",
  status: "active",
  isPausedByPlan: false,
  auditIntervalMinutes: 1440,
  createdAt: "2027-01-01T10:00:00.000Z",
  nextAuditAt: "2099-01-02T10:00:00.000Z",
  latestScore: 84,
  lastAuditedAt: "2027-01-01T10:01:00.000Z",
};

const serve = (plan: Plan, websites: Website[]) =>
  get.mockImplementation(async (url) => {
    if (url.startsWith("/subscriptions")) {
      return { data: { data: { plan, currentPeriodEnd: null } } };
    }
    return {
      data: {
        data:
          url === "/websites"
            ? {
                results: websites,
                page: 1,
                pageSize: 10,
                total: websites.length,
                totalPages: 1,
              }
            : websites.find(({ id }) => url === `/websites/${id}`),
      },
    };
  });

const apiFailure = (
  status: number,
  code: string,
  message: string,
  error?: Record<string, string[]>,
) =>
  new AxiosError("failed", undefined, undefined, undefined, {
    status,
    data: { success: false, code, message, error },
  } as AxiosResponse);

const show = (children: ReactNode) =>
  render(<QueryProvider>{children}</QueryProvider>);

it("invites a new user to add the first website", async () => {
  serve(free, []);
  show(<WebsiteList />);
  expect(await screen.findByText("No websites yet")).toBeInTheDocument();
  expect(screen.getAllByRole("link", { name: "Add website" })).toHaveLength(1);
});

it("lists websites with their state and the room that is left", async () => {
  serve(pro, [
    shop,
    { ...shop, id: "w2", name: "Blog", status: "paused", isPausedByPlan: true },
  ]);
  show(<WebsiteList />);

  const row = await screen.findByRole("row", { name: /Blog/ });
  expect(within(row).getByRole("link")).toHaveAttribute(
    "href",
    "/dashboard/websites/w2",
  );
  expect(within(row).getByText("Paused by plan")).toBeInTheDocument();
  expect(within(row).getByText("Every 24 hours")).toBeInTheDocument();
  expect(await screen.findByText(/2 of 10/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Add website" })).toBeInTheDocument();
});

it("offers an upgrade instead of adding when the plan is full", async () => {
  serve(free, [shop]);
  show(<WebsiteList />);
  expect(
    await screen.findByRole("link", { name: "Upgrade to add more" }),
  ).toHaveAttribute("href", "/dashboard/billing");
  expect(
    screen.queryByRole("link", { name: "Add website" }),
  ).not.toBeInTheDocument();
});

it("offers only the intervals of the plan and adds a website", async () => {
  serve(pro, []);
  post.mockResolvedValue({ data: { data: shop } });
  show(<AddWebsiteForm />);

  const interval = await screen.findByLabelText("Audit every");
  expect(interval).toHaveTextContent("24 hours");

  await userEvent.type(screen.getByLabelText("Address"), "shop.example.com");
  await userEvent.click(interval);
  const options = screen.getAllByRole("option");
  expect(options.map((option) => option.textContent)).toEqual([
    "hour",
    "6 hours",
    "24 hours",
    "7 days",
  ]);
  await userEvent.click(screen.getByRole("option", { name: "6 hours" }));
  await userEvent.click(screen.getByRole("button", { name: "Add website" }));

  await waitFor(() =>
    expect(router.replace).toHaveBeenCalledWith("/dashboard/websites/w1"),
  );
  expect(post).toHaveBeenCalledWith("/websites", {
    url: "shop.example.com",
    name: "",
    auditIntervalMinutes: 360,
  });
});

it("says next to the form that the plan has no place left", async () => {
  serve(free, [shop]);
  show(<AddWebsiteForm />);
  expect(await screen.findByText("1 of 1")).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "Upgrade to add more" }),
  ).toHaveAttribute("href", "/dashboard/billing");
});

it("shows the API's reasons on the field or above the form", async () => {
  serve(free, []);
  const taken = "You have already added this website";
  const full = "The Free plan allows 1 website.";
  post
    .mockRejectedValueOnce(
      apiFailure(409, "WEBSITE_EXISTS", taken, { url: [taken] }),
    )
    .mockRejectedValueOnce(apiFailure(403, "PLAN_LIMIT_REACHED", full));
  show(<AddWebsiteForm />);
  const address = await screen.findByLabelText("Address");
  const submit = screen.getByRole("button", { name: "Add website" });
  await userEvent.type(address, "example.com");

  await userEvent.click(submit);
  await waitFor(() => expect(address).toHaveAccessibleDescription(taken));

  await userEvent.click(submit);
  expect(await screen.findByText(full)).toHaveAttribute("role", "alert");
  expect(router.replace).not.toHaveBeenCalled();
});

it("pauses a website and saves its settings", async () => {
  serve(pro, [shop]);
  patch.mockImplementation(async (_url, changes) => ({
    data: { data: { ...shop, ...(changes as object) } },
  }));
  show(<WebsiteDetails websiteId="w1" />);

  await userEvent.click(await screen.findByRole("button", { name: "Pause" }));
  expect(
    await screen.findByRole("button", { name: "Resume" }),
  ).toBeInTheDocument();

  const name = screen.getByLabelText("Name");
  await userEvent.clear(name);
  await userEvent.type(name, "Store");
  await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

  expect(
    await screen.findByRole("heading", { name: "Store" }),
  ).toBeInTheDocument();
  expect(patch.mock.calls).toEqual([
    ["/websites/w1", { status: "paused" }],
    ["/websites/w1", { name: "Store", auditIntervalMinutes: 1440 }],
  ]);
});

it("deletes a website only after confirmation", async () => {
  serve(pro, [shop]);
  remove.mockResolvedValue({ data: { data: null } });
  show(<WebsiteDetails websiteId="w1" />);

  await userEvent.click(await screen.findByRole("button", { name: "Delete" }));
  expect(remove).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "Delete website" }));

  await waitFor(() =>
    expect(router.replace).toHaveBeenCalledWith("/dashboard/websites"),
  );
  expect(remove).toHaveBeenCalledWith("/websites/w1");
});

it("says so when a website does not exist", async () => {
  get.mockImplementation(async (url) => {
    if (url.startsWith("/subscriptions")) {
      return { data: { data: { plan: free, currentPeriodEnd: null } } };
    }
    throw apiFailure(404, "NOT_FOUND", "Website not found");
  });
  show(<WebsiteDetails websiteId="gone" />);
  expect(
    await screen.findByRole("heading", { name: "Website not found" }),
  ).toBeInTheDocument();
});
