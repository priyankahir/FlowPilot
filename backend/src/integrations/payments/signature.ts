import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentConfirmation } from "./payment-gateway.js";

export const sign = (content: string | Buffer, secret: string): string =>
  createHmac("sha256", secret).update(content).digest("hex");

/** Takes the same time for every wrong signature, so it cannot be guessed step by step. */
export function isSignatureValid(
  content: string | Buffer,
  signature: unknown,
  secret: string,
): boolean {
  if (typeof signature !== "string") return false;
  const expected = Buffer.from(sign(content, secret));
  const received = Buffer.from(signature);
  return (
    expected.length === received.length && timingSafeEqual(expected, received)
  );
}

/** What is signed when a payment window reports a payment. */
export const getConfirmationContent = ({
  orderId,
  paymentId,
}: Pick<PaymentConfirmation, "orderId" | "paymentId">): string =>
  `${orderId}|${paymentId}`;
