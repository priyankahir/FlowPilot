import axios, { type AxiosError } from "axios";
import { z } from "zod";
import {
  type PaymentGateway,
  PaymentGatewayError,
  type WebhookResult,
} from "./payment-gateway.js";
import { getConfirmationContent, isSignatureValid } from "./signature.js";

const API_URL = "https://api.razorpay.com/v1";
const TIMEOUT_MS = 10_000;
const SIGNATURE_HEADER = "x-razorpay-signature";

const orderSchema = z.object({ id: z.string().min(1) });

const EVENT_TYPES = {
  "payment.captured": "payment.succeeded",
  "payment.failed": "payment.failed",
} as const;

const webhookSchema = z.object({ event: z.string() });
const paymentEventSchema = z.object({
  event: z.enum(["payment.captured", "payment.failed"]),
  payload: z.object({
    payment: z.object({
      entity: z.object({
        id: z.string().min(1),
        /** Empty for payments that did not start at our checkout. */
        order_id: z.string().nullish(),
        amount: z.number().int(),
        currency: z.string(),
      }),
    }),
  }),
});

const errorSchema = z.object({
  error: z.object({ description: z.string().default("no details") }),
});

/** Leaves the request out of the error, because its headers contain the secret. */
function toGatewayError({ response, code }: AxiosError): PaymentGatewayError {
  const details = errorSchema.safeParse(response?.data).data?.error.description;
  return new PaymentGatewayError(
    response
      ? `Status ${response.status}: ${details ?? "no details"}`
      : `No answer: ${code ?? "unknown"}`,
  );
}

function readEvent(body: unknown): WebhookResult {
  const { event } = webhookSchema.parse(body);
  if (!(event in EVENT_TYPES)) return "not-needed";

  const { event: type, payload } = paymentEventSchema.parse(body);
  const { id, order_id: orderId, amount, currency } = payload.payment.entity;
  if (!orderId) return "not-needed";
  return {
    // Razorpay also sends an id in a header, but the signature does not cover it.
    id: `${type}:${id}`,
    type: EVENT_TYPES[type],
    orderId,
    paymentId: id,
    amount,
    currency,
  };
}

type RazorpayKeys = {
  keyId: string;
  keySecret: string;
  webhookSecret?: string;
};

export const createRazorpayGateway = (
  { keyId, keySecret, webhookSecret }: RazorpayKeys,
  apiUrl = API_URL,
): PaymentGateway => ({
  name: "razorpay",
  checkout: { provider: "razorpay", keyId },

  async createOrder({ amount, currency }) {
    const { data } = await axios
      .post<unknown>(
        `${apiUrl}/orders`,
        // Without this, a setting of the Razorpay account could hold payments back.
        { amount, currency, payment: { capture: "automatic" } },
        {
          auth: { username: keyId, password: keySecret },
          timeout: TIMEOUT_MS,
        },
      )
      .catch((error: AxiosError) => {
        throw toGatewayError(error);
      });
    const order = orderSchema.safeParse(data);
    if (!order.success) throw new PaymentGatewayError("Unexpected answer");
    return { orderId: order.data.id };
  },

  isConfirmationAuthentic: (confirmation) =>
    isSignatureValid(
      getConfirmationContent(confirmation),
      confirmation.signature,
      keySecret,
    ),

  readWebhook(rawBody, headers) {
    const isAuthentic =
      webhookSecret !== undefined &&
      isSignatureValid(rawBody, headers[SIGNATURE_HEADER], webhookSecret);
    return isAuthentic
      ? readEvent(JSON.parse(rawBody.toString("utf8")))
      : undefined;
  },
});
