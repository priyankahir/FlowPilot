import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { env } from "../../config/env.js";
import { PLAN_IDS, type PlanId } from "../../modules/subscriptions/plans.js";
import type {
  PaymentConfirmation,
  PaymentGateway,
  WebhookEvent,
} from "./payment-gateway.js";
import { sendWebhook } from "./webhook-sender.js";

/**
 * Stands in for a real provider. No money moves. It signs its messages the way
 * Razorpay does, so everything that receives them works as it would in production.
 */

const SIGNATURE_HEADER = "x-payment-signature";

const sign = (content: string | Buffer, secret: string) =>
  createHmac("sha256", secret).update(content).digest("hex");

function isSignatureValid(
  content: string | Buffer,
  signature: string,
  secret: string,
): boolean {
  const expected = Buffer.from(sign(content, secret));
  const received = Buffer.from(signature);
  return (
    expected.length === received.length && timingSafeEqual(expected, received)
  );
}

const confirmationContent = (orderId: string, paymentId: string) =>
  `${orderId}|${paymentId}`;

const webhookSchema: z.ZodType<WebhookEvent> = z.discriminatedUnion("type", [
  z.object({
    id: z.string().min(1),
    type: z.enum(["payment.succeeded", "payment.failed"]),
    orderId: z.string().min(1),
    paymentId: z.string().min(1),
    amount: z.number().int(),
    currency: z.string(),
  }),
  z.object({
    id: z.string().min(1),
    type: z.enum(["subscription.changed", "subscription.cancelled"]),
    customerId: z.string().regex(/^[\da-f]{24}$/),
    plan: z.enum(PLAN_IDS),
    occurredAt: z.coerce.date(),
  }),
]);

export const simulatedGateway: PaymentGateway = {
  name: "simulated",

  createOrder: () => Promise.resolve({ orderId: `order_${randomUUID()}` }),

  isConfirmationAuthentic: ({ orderId, paymentId, signature }) =>
    isSignatureValid(
      confirmationContent(orderId, paymentId),
      signature,
      env.PAYMENT_KEY_SECRET,
    ),

  readWebhook(rawBody, headers) {
    const signature = headers[SIGNATURE_HEADER];
    if (
      typeof signature !== "string" ||
      !isSignatureValid(rawBody, signature, env.PAYMENT_WEBHOOK_SECRET)
    ) {
      return undefined;
    }
    return webhookSchema.parse(JSON.parse(rawBody.toString("utf8")));
  },
};

/** The signed message a provider would send for an event. */
export function createWebhook(event: WebhookEvent) {
  const body = JSON.stringify(event);
  return {
    body,
    headers: { [SIGNATURE_HEADER]: sign(body, env.PAYMENT_WEBHOOK_SECRET) },
  };
}

/** The provider reports a change of the subscription too, whoever asked for it. */
export function simulatePlanChange(
  customerId: string,
  plan: PlanId,
  occurredAt: Date,
): void {
  const { body, headers } = createWebhook({
    id: `evt_${randomUUID()}`,
    type: plan === "free" ? "subscription.cancelled" : "subscription.changed",
    customerId,
    plan,
    occurredAt,
  });
  void sendWebhook(body, headers);
}

/**
 * What happens on the provider's checkout when the customer pays. The webhook
 * travels on its own, so it can arrive before or after the browser's confirmation.
 */
export function simulatePayment(
  order: { orderId: string; amount: number; currency: string },
  outcome: "success" | "failure",
): PaymentConfirmation | undefined {
  const paymentId = `pay_${randomUUID()}`;
  const { body, headers } = createWebhook({
    ...order,
    id: `evt_${randomUUID()}`,
    type: outcome === "success" ? "payment.succeeded" : "payment.failed",
    paymentId,
  });
  void sendWebhook(body, headers);

  if (outcome === "failure") return undefined;
  return {
    orderId: order.orderId,
    paymentId,
    signature: sign(
      confirmationContent(order.orderId, paymentId),
      env.PAYMENT_KEY_SECRET,
    ),
  };
}
