import { createHmac } from "node:crypto";
import { createServer, type Server } from "node:http";
import request from "supertest";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { PaymentModel } from "../src/modules/payments/payment.model.js";
import { getEntitlements } from "../src/modules/subscriptions/entitlement.service.js";
import { app, post, signUp, useDatabase } from "./helpers/api.js";

const { KEY_ID, KEY_SECRET, WEBHOOK_SECRET, PORT } = vi.hoisted(() => ({
  KEY_ID: "rzp_test_key",
  KEY_SECRET: "razorpay-key-secret",
  WEBHOOK_SECRET: "razorpay-webhook-secret",
  PORT: 47_311,
}));

vi.mock("../src/integrations/payments/index.js", async () => {
  const { createRazorpayGateway } =
    await import("../src/integrations/payments/razorpay-gateway.js");
  return {
    paymentGateway: createRazorpayGateway(
      { keyId: KEY_ID, keySecret: KEY_SECRET, webhookSecret: WEBHOOK_SECRET },
      `http://127.0.0.1:${PORT}`,
    ),
  };
});
vi.mock("../src/integrations/payments/webhook-sender.js", () => ({
  sendWebhook: vi.fn(() => Promise.resolve()),
}));

useDatabase();

/** Answers like the Orders API of Razorpay. */
let razorpay: Server;
let received: { url?: string; authorization?: string; body?: unknown }[] = [];
let failure: { status: number; body: unknown } | undefined;
let orderNumber = 0;

beforeAll(async () => {
  razorpay = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      received.push({
        url: req.url,
        authorization: req.headers.authorization,
        body: JSON.parse(Buffer.concat(chunks).toString()),
      });
      orderNumber += 1;
      const id = `order_${Date.now()}_${orderNumber}`;
      res.writeHead(failure?.status ?? 200, {
        "Content-Type": "application/json",
      });
      res.end(JSON.stringify(failure?.body ?? { id, entity: "order" }));
    });
  });
  await new Promise<void>((resolve) =>
    razorpay.listen(PORT, "127.0.0.1", resolve),
  );
});
afterAll(() => {
  razorpay.close();
});
beforeEach(() => {
  received = [];
  failure = undefined;
});

const sign = (content: string, secret: string) =>
  createHmac("sha256", secret).update(content).digest("hex");

async function newCustomer() {
  const { client, response } = await signUp();
  return { client, id: (response.body as { data: { id: string } }).data.id };
}
type Customer = Awaited<ReturnType<typeof newCustomer>>;

async function order({ client }: Customer, plan = "pro"): Promise<string> {
  const response = await post("/payments/orders", { plan }, client);
  expect(response.status).toBe(201);
  return (response.body as { data: { orderId: string } }).data.orderId;
}

const currentPlan = async ({ id }: Customer) =>
  (await getEntitlements(id)).plan.id;

const createEvent = (
  orderId: string | null,
  {
    event = "payment.captured",
    amount = 99900,
    paymentId = `pay_${orderId}`,
  } = {},
) =>
  JSON.stringify({
    entity: "event",
    event,
    contains: ["payment"],
    payload: {
      payment: {
        entity: { id: paymentId, order_id: orderId, amount, currency: "INR" },
      },
    },
  });

const deliver = (body: string, signature = sign(body, WEBHOOK_SECRET)) =>
  request(app)
    .post("/api/v1/payments/webhook")
    .set("Content-Type", "application/json")
    .set("X-Razorpay-Signature", signature)
    .send(body);

describe("an order", () => {
  it("is created at Razorpay with our price, and captured automatically", async () => {
    const customer = await newCustomer();
    const orderId = await order(customer);

    expect(received).toEqual([
      {
        url: "/orders",
        authorization: `Basic ${Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString("base64")}`,
        body: {
          amount: 99900,
          currency: "INR",
          payment: { capture: "automatic" },
        },
      },
    ]);
    expect(
      await PaymentModel.findOne({ gatewayOrderId: orderId }),
    ).toMatchObject({ provider: "razorpay", status: "created" });
  });

  it("is not taken over from the simulation", async () => {
    const customer = await newCustomer();
    const simulated = `order_simulated_${customer.id}`;
    await PaymentModel.create({
      userId: customer.id,
      plan: "pro",
      amount: 99900,
      currency: "INR",
      gatewayOrderId: simulated,
    });
    expect(await order(customer)).not.toBe(simulated);
    expect(await order(customer)).toBe(await order(customer));
  });

  it("fails with a clear message, and keeps the secret out of it", async () => {
    const customer = await newCustomer();
    failure = {
      status: 401,
      body: { error: { description: "Authentication failed" } },
    };
    const response = await post(
      "/payments/orders",
      { plan: "pro" },
      customer.client,
    );
    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({ code: "PAYMENT_UNAVAILABLE" });
    expect(response.text).not.toMatch(/Authentication|razorpay-key-secret/);
    expect(await PaymentModel.countDocuments({ userId: customer.id })).toBe(0);
  });

  it("cannot be paid at the simulated checkout", async () => {
    const customer = await newCustomer();
    const response = await post(
      "/payments/simulated-checkout",
      { orderId: await order(customer), outcome: "success" },
      customer.client,
    );
    expect(response.status).toBe(404);
    expect(await currentPlan(customer)).toBe("free");
  });
});

it("tells the browser the public key and never the secret", async () => {
  const response = await request(app).get("/api/v1/subscriptions/plans");
  expect(response.body).toMatchObject({
    data: { checkout: { provider: "razorpay", keyId: KEY_ID } },
  });
  expect(response.text).not.toContain(KEY_SECRET);
});

describe("a payment", () => {
  it("starts the plan once, reported by the window and the webhook", async () => {
    const customer = await newCustomer();
    const orderId = await order(customer);
    const paymentId = `pay_${orderId}`;
    const signature = sign(`${orderId}|${paymentId}`, KEY_SECRET);

    const responses = await Promise.all([
      post(
        "/payments/verify",
        { orderId, paymentId, signature },
        customer.client,
      ),
      deliver(createEvent(orderId)),
      deliver(createEvent(orderId)),
    ]);

    expect(responses.map(({ status }) => status)).toEqual([200, 200, 200]);
    const { plan, currentPeriodEnd } = await getEntitlements(customer.id);
    expect(plan.id).toBe("pro");
    const days = (Number(currentPeriodEnd) - Date.now()) / 86_400_000;
    expect(Math.round(days)).toBe(30);
  });

  it("is refused if the signature is not from Razorpay", async () => {
    const customer = await newCustomer();
    const orderId = await order(customer);
    const paymentId = `pay_${orderId}`;
    const body = createEvent(orderId);

    const responses = await Promise.all([
      post(
        "/payments/verify",
        {
          orderId,
          paymentId,
          signature: sign(`${orderId}|${paymentId}`, WEBHOOK_SECRET),
        },
        customer.client,
      ),
      deliver(body, sign(body, KEY_SECRET)),
      deliver(body, ""),
      deliver(createEvent(orderId, { amount: 100 })),
    ]);

    expect(responses.map(({ status }) => status)).toEqual([400, 400, 400, 400]);
    expect(await currentPlan(customer)).toBe("free");
  });

  it("changes nothing when it fails, and can be tried again", async () => {
    const customer = await newCustomer();
    const orderId = await order(customer);
    const failed = createEvent(orderId, {
      event: "payment.failed",
      paymentId: `pay_failed_${orderId}`,
    });
    expect((await deliver(failed)).status).toBe(200);
    expect(await currentPlan(customer)).toBe("free");

    expect((await deliver(createEvent(orderId))).status).toBe(200);
    expect(await currentPlan(customer)).toBe("pro");
  });
});

it("accepts events that are not about our orders, so Razorpay does not repeat them", async () => {
  const bodies = [
    JSON.stringify({ event: "order.paid", payload: {} }),
    createEvent(null, { paymentId: "pay_link" }),
    createEvent("order_of_another_installation"),
  ];
  const responses = await Promise.all(bodies.map((body) => deliver(body)));
  expect(responses.map(({ status }) => status)).toEqual([200, 200, 200]);
});

it("still reports a lower plan, which Razorpay knows nothing about", async () => {
  const { createWebhook } =
    await import("../src/integrations/payments/simulated-gateway.js");
  const customer = await newCustomer();
  await deliver(createEvent(await order(customer)));
  const { body, headers } = createWebhook({
    id: `evt_${customer.id}`,
    type: "subscription.cancelled",
    customerId: customer.id,
    plan: "free",
    occurredAt: new Date(),
  });
  const response = await request(app)
    .post("/api/v1/payments/webhook")
    .set("Content-Type", "application/json")
    .set(headers)
    .send(body);
  expect(response.status).toBe(200);
  expect(await currentPlan(customer)).toBe("free");
});
