import type { IncomingHttpHeaders } from "node:http";

/** What the browser brings back from the checkout. */
export type PaymentConfirmation = {
  orderId: string;
  paymentId: string;
  signature: string;
};

export type WebhookEvent = {
  id: string;
  type: "payment.succeeded" | "payment.failed";
  orderId: string;
  paymentId: string;
  /** In minor units. */
  amount: number;
  currency: string;
};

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
