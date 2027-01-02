import { apiClient } from "@/lib/apiClient";
import QueryProvider from "@/providers/QueryProvider";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, type AxiosResponse } from "axios";
import { afterEach, expect, it, vi } from "vitest";
import type { Plan, PlanCatalogue } from "./billing.service";
import BillingPlans from "./BillingPlans";
import Checkout from "./Checkout";
import PaymentHistory from "./PaymentHistory";
import PricingPlans from "./PricingPlans";

const free: Plan = {
  id: "free",
  name: "Free",
  price: 0,
  maxWebsites: 1,
  minAuditIntervalMinutes: 1440,
  hasAiRecommendations: false,
  aiQuestionsPerDay: 0,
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
  delete window.Razorpay;
});

const serve = (
  plan: Plan,
  currentPeriodEnd: string | null,
  checkout: PlanCatalogue["checkout"] = { provider: "simulated" },
) => {
  const answers: Record<string, unknown> = {
    "/subscriptions/plans": {
      currency: "INR",
      periodDays: 30,
      plans: [free, pro, business],
      checkout,
    },
    "/subscriptions/me": { plan, currentPeriodEnd },
    "/websites": {
      results: [],
      page: 1,
      pageSize: 10,
      total: 4,
      totalPages: 1,
    },
  };
  get.mockImplementation(async (url) => ({ data: { data: answers[url] } }));
};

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
  expect(businessPlan.getByRole("link")).toHaveAttribute(
    "href",
    "/dashboard/billing/checkout?plan=business",
  );
  expect(businessPlan.getByText("Unlimited websites")).toBeInTheDocument();
  expect(
    businessPlan.getByText("Audits up to every 15 minutes"),
  ).toBeInTheDocument();
});

it("offers a user on Free only upgrades", async () => {
  serve(free, null);
  renderBilling();
  expect(await screen.findByText(/no time limit\.$/)).toBeInTheDocument();
  await findPlan("Pro");
  expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
    "Upgrade to Pro",
    "Upgrade to Business",
  ]);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

it("shows how much of the plan is used", async () => {
  serve(pro, "2027-02-10T10:00:00.000Z");
  renderBilling();
  expect(await screen.findByText("4 of 10")).toBeInTheDocument();
  expect(screen.getByRole("meter", { name: "Websites used" })).toHaveAttribute(
    "aria-valuetext",
    "4 of 10",
  );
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

const orderedPayment = {
  id: "1",
  orderId: "order_1",
  plan: "pro",
  amount: 99900,
  currency: "INR",
  status: "created",
  createdAt: "2027-01-11T10:00:00.000Z",
};

const renderCheckout = (planId: unknown) =>
  render(
    <QueryProvider>
      <Checkout planId={planId} />
    </QueryProvider>,
  );

it("pays in the steps of a real provider and shows the new plan", async () => {
  serve(free, null);
  const confirmation = { orderId: "order_1", paymentId: "p", signature: "s" };
  post
    .mockResolvedValueOnce({ data: { data: orderedPayment } })
    .mockResolvedValueOnce({ data: { data: confirmation } })
    .mockResolvedValueOnce({
      data: {
        data: { plan: pro, currentPeriodEnd: "2027-02-10T10:00:00.000Z" },
      },
    });
  renderCheckout("pro");
  expect(await screen.findByText(/No money moves/)).toBeInTheDocument();

  await userEvent.click(
    screen.getByRole("button", { name: "Pay ₹999 (simulated)" }),
  );

  expect(await screen.findByRole("status")).toHaveTextContent(
    /You are on the Pro plan.*10 February 2027/,
  );
  expect(post.mock.calls).toEqual([
    ["/payments/orders", { plan: "pro" }],
    [
      "/payments/simulated-checkout",
      { orderId: "order_1", outcome: "success" },
    ],
    ["/payments/verify", confirmation],
  ]);
});

it("explains a declined payment and lets the user try again", async () => {
  serve(free, null);
  post
    .mockResolvedValueOnce({ data: { data: orderedPayment } })
    .mockRejectedValueOnce(
      new AxiosError("failed", undefined, undefined, undefined, {
        status: 402,
        data: {
          success: false,
          code: "PAYMENT_DECLINED",
          message: "The payment was declined. Nothing was charged.",
        },
      } as AxiosResponse),
    );
  renderCheckout("pro");

  await userEvent.click(
    await screen.findByRole("button", { name: "Simulate a declined payment" }),
  );

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Nothing was charged",
  );
  expect(screen.getByRole("button", { name: /^Pay/ })).toBeEnabled();
});

const razorpayCheckout = { provider: "razorpay", keyId: "rzp_test_1" } as const;

/** Stands in for the script of Razorpay. The test decides what happens in the window. */
const openWindow = () => {
  const open = vi.fn();
  const Razorpay = vi.fn(function (this: { open: () => void }) {
    this.open = open;
  });
  window.Razorpay = Razorpay as unknown as typeof window.Razorpay;
  return {
    open,
    getOptions: () => (Razorpay.mock.calls as unknown[][])[0]?.[0],
  };
};

it("opens the window of Razorpay and lets the API check its answer", async () => {
  const { open, getOptions } = openWindow();
  serve(free, null, razorpayCheckout);
  post
    .mockResolvedValueOnce({ data: { data: orderedPayment } })
    .mockResolvedValueOnce({
      data: {
        data: { plan: pro, currentPeriodEnd: "2027-02-10T10:00:00.000Z" },
      },
    });
  renderCheckout("pro");
  await userEvent.click(
    await screen.findByRole("button", { name: "Pay ₹999" }),
  );
  await waitFor(() => expect(open).toHaveBeenCalled());
  const options = getOptions() as {
    handler: (answer: Record<string, string>) => void;
  };
  expect(options).toMatchObject({ key: "rzp_test_1", order_id: "order_1" });
  expect(post).toHaveBeenCalledTimes(1);

  options.handler({
    razorpay_order_id: "order_1",
    razorpay_payment_id: "pay_1",
    razorpay_signature: "signature",
  });

  expect(await screen.findByText("You are on the Pro plan")).toBeVisible();
  expect(post).toHaveBeenLastCalledWith("/payments/verify", {
    orderId: "order_1",
    paymentId: "pay_1",
    signature: "signature",
  });
});

it("starts no plan when the window of Razorpay is closed", async () => {
  const { open, getOptions } = openWindow();
  serve(free, null, razorpayCheckout);
  post.mockResolvedValueOnce({ data: { data: orderedPayment } });
  renderCheckout("pro");
  await userEvent.click(
    await screen.findByRole("button", { name: "Pay ₹999" }),
  );
  await waitFor(() => expect(open).toHaveBeenCalled());

  (getOptions() as { modal: { ondismiss: () => void } }).modal.ondismiss();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    /You closed the payment window/,
  );
  expect(post).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("button", { name: "Pay ₹999" })).toBeEnabled();
});

it("says what happens to the days of the current plan", async () => {
  serve(pro, "2027-02-10T10:00:00.000Z");
  const { unmount } = renderCheckout("pro");
  expect(await screen.findByText(/^Adds 30 days/)).toBeInTheDocument();
  unmount();

  renderCheckout("business");
  expect(await screen.findByText(/not carried over/)).toBeInTheDocument();
});

it.each([undefined, "free", "enterprise", ["pro"]])(
  "does not sell the plan %j",
  async (planId) => {
    serve(free, null);
    renderCheckout(planId);
    expect(await screen.findByText(/Choose a paid plan/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  },
);

it("lists payments page by page", async () => {
  get.mockImplementation(async (_url, config) => {
    const page = (config?.params as { page: number }).page;
    return {
      data: {
        data: {
          results: [
            { ...orderedPayment, status: page === 1 ? "paid" : "cancelled" },
          ],
          page,
          pageSize: 1,
          total: 2,
          totalPages: 2,
        },
      },
    };
  });
  render(
    <QueryProvider>
      <PaymentHistory />
    </QueryProvider>,
  );
  expect(await screen.findByText("Paid")).toBeInTheDocument();
  expect(screen.getByText("₹999")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "Next" }));

  expect(await screen.findByText("Cancelled")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
});
