import type { IncomingHttpHeaders } from "node:http";
import type { PlanId } from "../../modules/subscriptions/plans.js";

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

type SubscriptionEvent = {
  id: string;
  type: "subscription.changed" | "subscription.cancelled";
  customerId: string;
  plan: PlanId;
  occurredAt: Date;
};

export type WebhookEvent = PaymentEvent | SubscriptionEvent;

/** What a provider's message means for us. Undefined unless it signed exactly these bytes. */
export type WebhookResult = WebhookEvent | "not-needed" | undefined;

export type PaymentProvider = "razorpay" | "simulated";

/** What the browser needs to open the payment window. Nothing in it is secret. */
type CheckoutSettings =
  { provider: "razorpay"; keyId: string } | { provider: "simulated" };

/** The provider refused an order or did not answer. */
export class PaymentGatewayError extends Error {
  override name = "PaymentGatewayError";
}

export type PaymentGateway = {
  name: PaymentProvider;
  checkout: CheckoutSettings;
  createOrder(order: {
    amount: number;
    currency: string;
  }): Promise<{ orderId: string }>;
  isConfirmationAuthentic(confirmation: PaymentConfirmation): boolean;
  readWebhook(rawBody: Buffer, headers: IncomingHttpHeaders): WebhookResult;
};
