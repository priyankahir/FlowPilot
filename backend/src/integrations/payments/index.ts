import { env } from "../../config/env.js";
import type { PaymentGateway } from "./payment-gateway.js";
import { createRazorpayGateway } from "./razorpay-gateway.js";
import { simulatedGateway } from "./simulated-gateway.js";

const {
  RAZORPAY_KEY_ID: keyId,
  RAZORPAY_KEY_SECRET: keySecret,
  RAZORPAY_WEBHOOK_SECRET: webhookSecret,
} = env;

/** Razorpay where its keys are set. Without them, payments are simulated. */
export const paymentGateway: PaymentGateway =
  keyId && keySecret
    ? createRazorpayGateway({ keyId, keySecret, webhookSecret })
    : simulatedGateway;
