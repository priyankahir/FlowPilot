import type { RequestHandler } from "express";
import { logger } from "../../config/logger.js";
import { ErrorCode } from "../../constants/errorCodes.js";
import { getAuth } from "../../middleware/authenticate.js";
import { successBody } from "../../utils/apiResponse.js";
import { AppError } from "../../utils/AppError.js";
import { parsePageQuery } from "../../utils/pagination.js";
import * as paymentService from "./payment.service.js";
import type {
  CreateOrderInput,
  SimulatedCheckoutInput,
  VerifyPaymentInput,
} from "./payment.validation.js";

export const createOrder: RequestHandler = async (req, res) => {
  const order = await paymentService.createOrder(
    getAuth(req).userId,
    req.body as CreateOrderInput,
  );
  res.status(201).json(successBody(order, "Order created"));
};

export const payAtSimulatedCheckout: RequestHandler = async (req, res) => {
  const confirmation = await paymentService.payAtSimulatedCheckout(
    getAuth(req).userId,
    req.body as SimulatedCheckoutInput,
  );
  res.json(successBody(confirmation, "Simulated payment accepted"));
};

export const verifyPayment: RequestHandler = async (req, res) => {
  const entitlements = await paymentService.confirmPayment(
    getAuth(req).userId,
    req.body as VerifyPaymentInput,
  );
  res.json(successBody(entitlements, "Payment confirmed"));
};

export const listPayments: RequestHandler = async (req, res) => {
  const page = await paymentService.listPayments(
    getAuth(req).userId,
    parsePageQuery(req.query),
  );
  res.json(successBody(page));
};

export const receiveWebhook: RequestHandler = async (req, res) => {
  const event = Buffer.isBuffer(req.body)
    ? paymentService.readWebhook(req.body, req.headers)
    : undefined;
  if (!event) {
    logger.warn({ reqId: req.id }, "Webhook with bad signature");
    throw new AppError(
      400,
      ErrorCode.INVALID_SIGNATURE,
      "The signature is not valid",
    );
  }
  await paymentService.handleWebhookEvent(event);
  res.json(successBody(null, "Event received"));
};
