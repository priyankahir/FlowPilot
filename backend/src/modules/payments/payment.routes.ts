import express, { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validateIdParam } from "../../middleware/validateIdParam.js";
import { validateBody } from "../../middleware/validateRequest.js";
import * as controller from "./payment.controller.js";
import {
  createOrderSchema,
  simulatedCheckoutSchema,
  verifyPaymentSchema,
} from "./payment.validation.js";
import { downloadReceipt } from "./receipt.controller.js";

export const paymentRoutes = Router()
  .param("paymentId", validateIdParam)
  .use(authenticate)
  .get("/", controller.listPayments)
  .get("/:paymentId/receipt", downloadReceipt)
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
