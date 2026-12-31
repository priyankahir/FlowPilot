import express, { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validateBody } from "../../middleware/validateRequest.js";
import * as controller from "./payment.controller.js";
import {
  createOrderSchema,
  simulatedCheckoutSchema,
  verifyPaymentSchema,
} from "./payment.validation.js";

export const paymentRoutes = Router()
  .use(authenticate)
  .get("/", controller.listPayments)
  .post("/orders", validateBody(createOrderSchema), controller.createOrder)
  .post(
    "/simulated-checkout",
    validateBody(simulatedCheckoutSchema),
    controller.payAtSimulatedCheckout,
  )
  .post("/verify", validateBody(verifyPaymentSchema), controller.verifyPayment);

/**
 * Called by the provider's servers, which have no cookies and send no Origin.
 * The signature covers the exact bytes, so the body must not be parsed first.
 */
export const paymentWebhookRoutes = Router().post(
  "/",
  express.raw({ type: "application/json", limit: "100kb" }),
  controller.receiveWebhook,
);
