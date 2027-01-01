import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WebhookEvent } from "../src/integrations/payments/payment-gateway.js";
import { createWebhook } from "../src/integrations/payments/simulated-gateway.js";
import { sendWebhook } from "../src/integrations/payments/webhook-sender.js";
import { PaymentModel } from "../src/modules/payments/payment.model.js";
import { WebhookEventModel } from "../src/modules/payments/webhook-event.model.js";
import { getEntitlements } from "../src/modules/subscriptions/entitlement.service.js";
import type { PaidPlanId } from "../src/modules/subscriptions/plans.js";
import { SubscriptionModel } from "../src/modules/subscriptions/subscription.model.js";
import { app, post, signUp, useDatabase } from "./helpers/api.js";

// Tests decide themselves when, and how often, a webhook arrives.
vi.mock("../src/integrations/payments/webhook-sender.js", () => ({
  sendWebhook: vi.fn(() => Promise.resolve()),
}));

const PERIOD_MS = 30 * 24 * 60 * 60 * 1000;

useDatabase();
beforeEach(() => vi.mocked(sendWebhook).mockClear());

type Customer = Awaited<ReturnType<typeof newCustomer>>;
type Confirmation = { orderId: string; paymentId: string; signature: string };

async function newCustomer() {
  const { client, response } = await signUp();
  return { client, id: (response.body as { data: { id: string } }).data.id };
}

const startOrder = ({ client }: Customer, plan: PaidPlanId) =>
  post("/payments/orders", { plan }, client);

async function order(customer: Customer, plan: PaidPlanId): Promise<string> {
  const response = await startOrder(customer, plan);
  expect(response.status).toBe(201);
  return (response.body as { data: { orderId: string } }).data.orderId;
}

/** Pays an order and returns both messages the provider sends about it. */
async function pay({ client }: Customer, orderId: string) {
  const response = await post(
    "/payments/simulated-checkout",
    { orderId, outcome: "success" },
    client,
  );
  expect(response.status).toBe(200);
  const [body, headers] = vi.mocked(sendWebhook).mock.lastCall ?? [];
  return {
    confirmation: (response.body as { data: Confirmation }).data,
    webhook: { body: body ?? "", headers: headers ?? {} },
  };
}

const confirm = ({ client }: Customer, confirmation: Confirmation) =>
  post("/payments/verify", confirmation, client);

/** Like a provider's server: no cookies and no Origin header. */
const deliver = ({
  body,
  headers,
}: {
  body: string;
  headers: Record<string, string>;
}) =>
  request(app)
    .post("/api/v1/payments/webhook")
    .set("Content-Type", "application/json")
    .set(headers)
    .send(body);

/** Whole periods left, which shows how often a payment was counted. */
async function periodsLeft({ id }: Customer): Promise<number> {
  const { currentPeriodEnd } = await getEntitlements(id);
  if (!currentPeriodEnd) return 0;
  return Math.round((currentPeriodEnd.getTime() - Date.now()) / PERIOD_MS);
}

const currentPlan = async ({ id }: Customer) =>
  (await getEntitlements(id)).plan.id;

describe("buying a plan", () => {
  it("activates it after the browser confirms the payment", async () => {
    const customer = await newCustomer();
    const { confirmation } = await pay(customer, await order(customer, "pro"));
    expect(await currentPlan(customer)).toBe("free");

    const response = await confirm(customer, confirmation);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ data: { plan: { id: "pro" } } });
    expect(await periodsLeft(customer)).toBe(1);
  });

  it("activates it through the webhook when the browser never returns", async () => {
    const customer = await newCustomer();
    const { webhook } = await pay(customer, await order(customer, "business"));

    expect((await deliver(webhook)).status).toBe(200);

    expect(await currentPlan(customer)).toBe("business");
  });

  it("counts one payment once, however often and in whatever order it is reported", async () => {
    const customer = await newCustomer();
    const { confirmation, webhook } = await pay(
      customer,
      await order(customer, "pro"),
    );

    const together = await Promise.all([
      deliver(webhook),
      confirm(customer, confirmation),
      deliver(webhook),
      confirm(customer, confirmation),
    ]);
    const later = [
      await deliver(webhook),
      await confirm(customer, confirmation),
    ];

    expect([...together, ...later].map(({ status }) => status)).toEqual(
      Array(6).fill(200),
    );
    expect(await periodsLeft(customer)).toBe(1);
    const { id } = JSON.parse(webhook.body) as WebhookEvent;
    expect(await WebhookEventModel.countDocuments({ eventId: id })).toBe(1);
  });

  it("adds the days when the same plan is bought again", async () => {
    const customer = await newCustomer();
    for (let i = 0; i < 2; i += 1) {
      const { confirmation } = await pay(
        customer,
        await order(customer, "pro"),
      );
      await confirm(customer, confirmation);
    }
    expect(await periodsLeft(customer)).toBe(2);
  });

  it("starts a higher plan today, without the days of the old one", async () => {
    const customer = await newCustomer();
    for (const plan of ["pro", "business"] as const) {
      const { confirmation } = await pay(customer, await order(customer, plan));
      await confirm(customer, confirmation);
    }
    expect(await currentPlan(customer)).toBe("business");
    expect(await periodsLeft(customer)).toBe(1);
  });

  it("changes nothing when the payment is declined, and can be tried again", async () => {
    const customer = await newCustomer();
    const orderId = await order(customer, "pro");

    const declined = await post(
      "/payments/simulated-checkout",
      { orderId, outcome: "failure" },
      customer.client,
    );
    expect(declined.status).toBe(402);
    const [body, headers] = vi.mocked(sendWebhook).mock.lastCall ?? [];
    await deliver({ body: body ?? "", headers: headers ?? {} });
    expect(await currentPlan(customer)).toBe("free");

    const { confirmation } = await pay(customer, orderId);
    expect((await confirm(customer, confirmation)).status).toBe(200);
  });
});

describe("a lower plan", () => {
  const downgrade = async (customer: Customer, plan: string) => {
    const response = await post(
      "/subscriptions/me/downgrade",
      { plan },
      customer.client,
    );
    expect(response.status).toBe(200);
    const [body, headers] = vi.mocked(sendWebhook).mock.lastCall ?? [];
    return { body: body ?? "", headers: headers ?? {} };
  };

  const buy = async (customer: Customer, plan: PaidPlanId) => {
    const { confirmation } = await pay(customer, await order(customer, plan));
    await confirm(customer, confirmation);
  };

  it("is reported by the provider, and the message changes nothing twice", async () => {
    const customer = await newCustomer();
    await buy(customer, "business");

    const changed = await downgrade(customer, "pro");
    expect(JSON.parse(changed.body)).toMatchObject({
      type: "subscription.changed",
      customerId: customer.id,
      plan: "pro",
    });
    expect((await deliver(changed)).status).toBe(200);
    expect((await deliver(changed)).status).toBe(200);
    expect(await currentPlan(customer)).toBe("pro");

    const cancelled = await downgrade(customer, "free");
    expect(JSON.parse(cancelled.body)).toMatchObject({
      type: "subscription.cancelled",
    });
    expect((await deliver(cancelled)).status).toBe(200);
    expect(await currentPlan(customer)).toBe("free");
  });

  it("is applied when only the provider knows about it", async () => {
    const customer = await newCustomer();
    await buy(customer, "business");
    for (const [type, plan] of [
      ["subscription.changed", "pro"],
      ["subscription.cancelled", "free"],
    ] as const) {
      const response = await deliver(
        createWebhook({
          id: `evt_${type}_${customer.id}`,
          type,
          customerId: customer.id,
          plan,
          occurredAt: new Date(),
        }),
      );
      expect(response.status).toBe(200);
      expect(await currentPlan(customer)).toBe(plan);
    }
  });

  it("does not end a period that was paid for after the message", async () => {
    const customer = await newCustomer();
    await buy(customer, "pro");
    const cancelled = await downgrade(customer, "free");
    await buy(customer, "pro");

    expect((await deliver(cancelled)).status).toBe(200);

    expect(await currentPlan(customer)).toBe("pro");
  });
});

describe("orders", () => {
  it("take the price from the server", async () => {
    const customer = await newCustomer();
    const response = await post(
      "/payments/orders",
      { plan: "pro", amount: 1, price: 1 },
      customer.client,
    );
    expect(response.body).toMatchObject({
      data: { amount: 99900, currency: "INR", status: "created" },
    });
  });

  it("are reused when the same plan is chosen again", async () => {
    const customer = await newCustomer();
    expect(await order(customer, "pro")).toBe(await order(customer, "pro"));
  });

  it("are cancelled by a newer one, so an old cheaper order cannot be paid", async () => {
    const customer = await newCustomer();
    const proOrder = await order(customer, "pro");
    const { confirmation, webhook } = await pay(customer, proOrder);
    await order(customer, "business");

    const responses = await Promise.all([
      post(
        "/payments/simulated-checkout",
        { orderId: proOrder, outcome: "success" },
        customer.client,
      ),
      confirm(customer, confirmation),
      deliver(webhook),
    ]);

    expect(responses.map(({ status }) => status)).toEqual([409, 409, 200]);
    expect(await currentPlan(customer)).toBe("free");
  });

  it("never leave two open when several start at once", async () => {
    const customer = await newCustomer();
    await Promise.all(
      (["pro", "business", "pro", "business"] as const).map((plan) =>
        startOrder(customer, plan),
      ),
    );
    const open = await PaymentModel.countDocuments({
      userId: customer.id,
      status: "created",
    });
    expect(open).toBeLessThanOrEqual(1);
  });

  it("are refused for a lower plan, Free and unknown plans", async () => {
    const customer = await newCustomer();
    await SubscriptionModel.create({
      userId: customer.id,
      plan: "business",
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + PERIOD_MS),
    });
    const lower = await startOrder(customer, "pro");
    const free = await post(
      "/payments/orders",
      { plan: "free" },
      customer.client,
    );
    expect([lower.status, free.status]).toEqual([409, 422]);
  });
});

describe("forged messages", () => {
  it("cannot confirm a payment", async () => {
    const customer = await newCustomer();
    const orderId = await order(customer, "pro");
    const { confirmation } = await pay(customer, orderId);

    const responses = await Promise.all([
      confirm(customer, { ...confirmation, signature: "0".repeat(64) }),
      confirm(customer, { ...confirmation, paymentId: "pay_other" }),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({ code: "INVALID_SIGNATURE" });
    }
    expect(await currentPlan(customer)).toBe("free");
  });

  it("cannot confirm the order of someone else", async () => {
    const customer = await newCustomer();
    const stranger = await newCustomer();
    const orderId = await order(customer, "pro");
    const { confirmation } = await pay(customer, orderId);

    const responses = await Promise.all([
      confirm(stranger, confirmation),
      post(
        "/payments/simulated-checkout",
        { orderId, outcome: "success" },
        stranger.client,
      ),
    ]);

    expect(responses.map(({ status }) => status)).toEqual([404, 404]);
    expect(await currentPlan(stranger)).toBe("free");
  });

  it("are refused by the webhook", async () => {
    const customer = await newCustomer();
    const { webhook } = await pay(customer, await order(customer, "pro"));
    const changed = webhook.body.replace("99900", "299900");

    const responses = await Promise.all([
      deliver({ body: webhook.body, headers: {} }),
      deliver({
        body: webhook.body,
        headers: { "x-payment-signature": "0".repeat(64) },
      }),
      deliver({ body: changed, headers: webhook.headers }),
      // The same data in different bytes is not what was signed.
      deliver({ body: `${webhook.body} `, headers: webhook.headers }),
    ]);

    expect(responses.map(({ status }) => status)).toEqual([400, 400, 400, 400]);
    expect(await currentPlan(customer)).toBe("free");
  });

  it("are refused when the signed amount is not the price of the order", async () => {
    const customer = await newCustomer();
    const orderId = await order(customer, "business");
    const response = await deliver(
      createWebhook({
        id: `evt_${orderId}`,
        type: "payment.succeeded",
        orderId,
        paymentId: `pay_${orderId}`,
        amount: 100,
        currency: "INR",
      }),
    );
    expect(response.status).toBe(400);
    expect(await currentPlan(customer)).toBe("free");
  });
});

describe("payment history", () => {
  it("shows only the user's own payments, newest first, in pages", async () => {
    const customer = await newCustomer();
    const stranger = await newCustomer();
    await order(stranger, "pro");
    await order(customer, "pro");
    await order(customer, "business");

    const first = await customer.client.get("/api/v1/payments?pageSize=1");
    expect(first.body).toMatchObject({
      data: {
        results: [{ plan: "business", status: "created" }],
        page: 1,
        pageSize: 1,
        total: 2,
        totalPages: 2,
      },
    });
    const second = await customer.client.get(
      "/api/v1/payments?pageSize=1&page=2",
    );
    expect(second.body).toMatchObject({
      data: { results: [{ plan: "pro", status: "cancelled" }] },
    });
  });

  it("ignores page numbers that make no sense", async () => {
    const { client } = await newCustomer();
    const response = await client.get("/api/v1/payments?page=-3&pageSize=9999");
    expect(response.body).toMatchObject({ data: { page: 1, pageSize: 10 } });
  });

  it("requires sign-in, like every payment action", async () => {
    const responses = await Promise.all([
      request(app).get("/api/v1/payments"),
      post("/payments/orders", { plan: "pro" }),
      post("/payments/verify", {}),
    ]);
    expect(responses.map(({ status }) => status)).toEqual([401, 401, 401]);
  });
});
