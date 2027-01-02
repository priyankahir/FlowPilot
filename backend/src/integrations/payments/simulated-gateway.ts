import { randomUUID } from "node:crypto";
import { z } from "zod";
import { env } from "../../config/env.js";
import { PLAN_IDS, type PlanId } from "../../modules/subscriptions/plans.js";
import type {
  PaymentConfirmation,
  PaymentGateway,
  WebhookEvent,
} from "./payment-gateway.js";
import { getConfirmationContent, isSignatureValid, sign } from "./signature.js";
import { sendWebhook } from "./webhook-sender.js";

/**
 * Stands in for Razorpay where no keys are set, so the project runs without an account.
 * It signs its messages the same way, so everything that receives them stays the same.
 */

const SIGNATURE_HEADER = "x-payment-signature";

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
  checkout: { provider: "simulated" },

  createOrder: () => Promise.resolve({ orderId: `order_${randomUUID()}` }),

  isConfirmationAuthentic: (confirmation) =>
    isSignatureValid(
      getConfirmationContent(confirmation),
      confirmation.signature,
      env.PAYMENT_KEY_SECRET,
    ),

  readWebhook(rawBody, headers) {
    return isSignatureValid(
      rawBody,
      headers[SIGNATURE_HEADER],
      env.PAYMENT_WEBHOOK_SECRET,
    )
      ? webhookSchema.parse(JSON.parse(rawBody.toString("utf8")))
      : undefined;
  },
};

export function createWebhook(event: WebhookEvent) {
  const body = JSON.stringify(event);
  return {
    body,
    headers: { [SIGNATURE_HEADER]: sign(body, env.PAYMENT_WEBHOOK_SECRET) },
  };
}

/**
 * A plan is a period that is paid once, so Razorpay knows of no subscription and
 * reports no change of one. These messages are our own with either provider.
 */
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
      getConfirmationContent({ orderId: order.orderId, paymentId }),
      env.PAYMENT_KEY_SECRET,
    ),
  };
}
