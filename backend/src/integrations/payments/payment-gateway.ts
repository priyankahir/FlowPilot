import type { IncomingHttpHeaders } from "node:http";
import type { PlanId } from "../../modules/subscriptions/plans.js";

/** What the browser brings back from the checkout. */
export type PaymentConfirmation = {
  orderId: string;
  paymentId: string;
  signature: string;
};

export type PaymentEvent = {
  id: string;
  type: "payment.succeeded" | "payment.failed";
  orderId: string;
  paymentId: string;
  /** In minor units. */
  amount: number;
  currency: string;
};

/** The customer moved to a lower plan, or ended the paid one. */
export type SubscriptionEvent = {
  id: string;
  type: "subscription.changed" | "subscription.cancelled";
  /** Our id of the user. */
  customerId: string;
  plan: PlanId;
  occurredAt: Date;
};

export type WebhookEvent = PaymentEvent | SubscriptionEvent;

/** The only view the application has of a payment provider. */
export type PaymentGateway = {
  name: string;
  createOrder(order: {
    amount: number;
    currency: string;
  }): Promise<{ orderId: string }>;
  isConfirmationAuthentic(confirmation: PaymentConfirmation): boolean;
  /** Undefined unless the provider signed exactly these bytes. */
  readWebhook(
    rawBody: Buffer,
    headers: IncomingHttpHeaders,
  ): WebhookEvent | undefined;
};
