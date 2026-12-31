import { z } from "zod";
import { PAID_PLAN_IDS } from "../subscriptions/plans.js";

const gatewayId = z.string().min(1).max(100);

export const createOrderSchema = z.object({ plan: z.enum(PAID_PLAN_IDS) });

export const verifyPaymentSchema = z.object({
  orderId: gatewayId,
  paymentId: gatewayId,
  signature: z.string().min(1).max(200),
});

export const simulatedCheckoutSchema = z.object({
  orderId: gatewayId,
  outcome: z.enum(["success", "failure"]),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
export type SimulatedCheckoutInput = z.infer<typeof simulatedCheckoutSchema>;
