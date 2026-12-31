import { apiClient } from "@/lib/apiClient";
import QueryProvider from "@/providers/QueryProvider";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import { afterEach, expect, it, vi } from "vitest";
import type { Plan } from "./billing.service";
import BillingPlans from "./BillingPlans";
import PricingPlans from "./PricingPlans";

const free: Plan = {
  id: "free",
  name: "Free",
  price: 0,
  maxWebsites: 1,
  minAuditIntervalMinutes: 1440,
  hasAiRecommendations: false,
  hasPriorityProcessing: false,
};
const pro: Plan = {
  ...free,
  id: "pro",
  name: "Pro",
  price: 99900,
  maxWebsites: 10,
  minAuditIntervalMinutes: 60,
  hasAiRecommendations: true,
};
const business: Plan = {
  ...pro,
  id: "business",
  name: "Business",
  price: 299900,
  maxWebsites: null,
  minAuditIntervalMinutes: 15,
  hasPriorityProcessing: true,
};

const get = vi.spyOn(apiClient, "get");
const post = vi.spyOn(apiClient, "post");

afterEach(() => {
  vi.resetAllMocks();
});

const serve = (plan: Plan, currentPeriodEnd: string | null) =>
  get.mockImplementation(async (url) => ({
    data: {
      data: url.endsWith("/plans")
        ? { currency: "INR", periodDays: 30, plans: [free, pro, business] }
        : { plan, currentPeriodEnd },
    },
  }));

const renderBilling = () =>
  render(
    <QueryProvider>
      <BillingPlans />
    </QueryProvider>,
  );

const findPlan = async (name: string) => {
  const heading = await screen.findByRole("heading", { name });
  return within(heading.closest("li") as HTMLElement);
};

it("describes each plan from the limits of the API", async () => {
  serve(free, null);
  render(
    <QueryProvider>
      <PricingPlans />
    </QueryProvider>,
  );

  const freePlan = await findPlan("Free");
  expect(freePlan.getByText("1 website")).toBeInTheDocument();
  expect(freePlan.getByText("Audits up to every 24 hours")).toBeInTheDocument();
  expect(freePlan.getByRole("link")).toHaveAttribute("href", "/register");

  const businessPlan = await findPlan("Business");
  expect(businessPlan.getByText("₹2,999")).toBeInTheDocument();
  expect(businessPlan.getByText("Unlimited websites")).toBeInTheDocument();
  expect(
    businessPlan.getByText("Audits up to every 15 minutes"),
  ).toBeInTheDocument();
});

it("offers a user on Free nothing to change to", async () => {
  serve(free, null);
  renderBilling();
  expect(await screen.findByText(/no time limit\.$/)).toBeInTheDocument();
  await findPlan("Pro");
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

it("changes to a lower plan only after confirmation", async () => {
  serve(business, "2027-02-10T10:00:00.000Z");
  post.mockResolvedValue({
    data: { data: { plan: free, currentPeriodEnd: null } },
  });
  renderBilling();
  expect(await screen.findByText(/10 February 2027/)).toBeInTheDocument();

  await userEvent.click(
    await screen.findByRole("button", { name: "Change to Free" }),
  );
  const dialog = screen.getByRole("alertdialog", { name: "Change to Free?" });
  expect(dialog).toHaveAccessibleDescription(/not refunded/);
  expect(post).not.toHaveBeenCalled();

  await userEvent.click(
    within(dialog).getByRole("button", { name: "Change to Free" }),
  );

  await waitFor(() =>
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
  );
  expect(post).toHaveBeenCalledWith("/subscriptions/me/downgrade", {
    plan: "free",
  });
  expect(
    (await findPlan("Free")).getByText("Current plan"),
  ).toBeInTheDocument();
});

it("changes nothing when the dialog is cancelled", async () => {
  serve(pro, "2027-02-10T10:00:00.000Z");
  renderBilling();
  await userEvent.click(
    await screen.findByRole("button", { name: "Change to Free" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  expect(post).not.toHaveBeenCalled();
});

it("explains a failure to load and can retry", async () => {
  get.mockRejectedValue(new AxiosError("Network Error"));
  renderBilling();
  await waitFor(() =>
    expect(screen.getAllByText(/couldn't reach the server/)).toHaveLength(2),
  );

  serve(free, null);
  for (const button of screen.getAllByRole("button", { name: "Try again" })) {
    await userEvent.click(button);
  }

  expect(await screen.findByText(/no time limit\.$/)).toBeInTheDocument();
});
