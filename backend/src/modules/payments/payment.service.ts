import type { IncomingHttpHeaders } from "node:http";
import mongoose, { type ClientSession } from "mongoose";
import { logger } from "../../config/logger.js";
import { ErrorCode } from "../../constants/errorCodes.js";
import { isDuplicateKeyError } from "../../database/isDuplicateKeyError.js";
import { paymentGateway as gateway } from "../../integrations/payments/index.js";
import {
  type PaymentConfirmation,
  type PaymentEvent,
  PaymentGatewayError,
  type PaymentProvider,
  type WebhookEvent,
} from "../../integrations/payments/payment-gateway.js";
import {
  simulatedGateway,
  simulatePayment,
} from "../../integrations/payments/simulated-gateway.js";
import { AppError } from "../../utils/AppError.js";
import { findPage, type Page, type PageQuery } from "../../utils/pagination.js";
import {
  type Entitlements,
  getEntitlements,
} from "../subscriptions/entitlement.service.js";
import { CURRENCY, getPlansAbove, PLANS } from "../subscriptions/plans.js";
import {
  activatePlan,
  applyDowngrade,
} from "../subscriptions/subscription.service.js";
import { isAdmin } from "../users/user.service.js";
import {
  type Payment,
  type PaymentDocument,
  PaymentModel,
} from "./payment.model.js";
import type {
  CreateOrderInput,
  SimulatedCheckoutInput,
} from "./payment.validation.js";
import { WebhookEventModel } from "./webhook-event.model.js";

export type PublicPayment = Pick<
  Payment,
  "plan" | "amount" | "currency" | "status" | "createdAt"
> & { id: string; orderId: string };

export const toPublicPayment = (payment: PaymentDocument): PublicPayment => ({
  id: payment.id,
  orderId: payment.gatewayOrderId,
  plan: payment.plan,
  amount: payment.amount,
  currency: payment.currency,
  status: payment.status,
  createdAt: payment.createdAt,
});

const orderNotFound = () =>
  new AppError(404, ErrorCode.NOT_FOUND, "Order not found");

const orderClosed = () =>
  new AppError(
    409,
    ErrorCode.ORDER_CLOSED,
    "This order can no longer be paid. Please start again.",
  );

async function createGatewayOrder(amount: number): Promise<string> {
  try {
    const { orderId } = await gateway.createOrder({
      amount,
      currency: CURRENCY,
    });
    return orderId;
  } catch (error) {
    if (!(error instanceof PaymentGatewayError)) throw error;
    logger.error({ err: error }, "The payment provider created no order");
    throw new AppError(
      503,
      ErrorCode.PAYMENT_UNAVAILABLE,
      "The payment service does not answer. Nothing was charged. Please try again in a moment.",
    );
  }
}

export async function createOrder(
  userId: string,
  { plan }: CreateOrderInput,
): Promise<PublicPayment> {
  if (await isAdmin(userId)) {
    throw new AppError(
      409,
      ErrorCode.ADMIN_HAS_NO_PLAN,
      "Admins have every feature and do not need a plan",
    );
  }
  const { plan: currentPlan } = await getEntitlements(userId);
  if (getPlansAbove(plan).some((id) => id === currentPlan.id)) {
    throw new AppError(
      409,
      ErrorCode.PLAN_CHANGE_NOT_ALLOWED,
      "You are already on a higher plan",
    );
  }

  const amount = PLANS[plan].price;
  const open = await PaymentModel.findOne({ userId, status: "created" });
  if (
    open?.plan === plan &&
    open.amount === amount &&
    open.provider === gateway.name
  ) {
    return toPublicPayment(open);
  }

  const orderId = await createGatewayOrder(amount);
  await PaymentModel.updateMany(
    { userId, status: "created" },
    { status: "cancelled" },
  );
  try {
    const payment = await PaymentModel.create({
      userId,
      plan,
      amount,
      currency: CURRENCY,
      provider: gateway.name,
      gatewayOrderId: orderId,
    });
    return toPublicPayment(payment);
  } catch (error) {
    if (isDuplicateKeyError(error)) throw orderClosed();
    throw error;
  }
}

export async function payAtSimulatedCheckout(
  userId: string,
  { orderId, outcome }: SimulatedCheckoutInput,
): Promise<PaymentConfirmation> {
  // With a real provider, this would be a way to a plan without paying.
  if (gateway !== simulatedGateway) throw orderNotFound();
  const payment = await PaymentModel.findOne({
    userId,
    gatewayOrderId: orderId,
  });
  if (!payment) throw orderNotFound();
  if (payment.status !== "created") throw orderClosed();

  const { amount, currency } = payment;
  const confirmation = simulatePayment({ orderId, amount, currency }, outcome);
  if (!confirmation) {
    throw new AppError(
      402,
      ErrorCode.PAYMENT_DECLINED,
      "The payment was declined. Nothing was charged.",
    );
  }
  return confirmation;
}

/**
 * Marks the order as paid and activates its plan, both or neither. The browser
 * and the webhook both end here, in any order. Only the first one finds the
 * order open, so a payment never counts twice.
 */
async function settleOrder(
  { orderId, paymentId }: Pick<PaymentConfirmation, "orderId" | "paymentId">,
  session: ClientSession,
): Promise<"settled" | "already-settled" | "closed"> {
  const payment = await PaymentModel.findOneAndUpdate(
    { gatewayOrderId: orderId, status: "created" },
    { status: "paid", gatewayPaymentId: paymentId, paidAt: new Date() },
    { session },
  );
  if (payment) {
    await activatePlan(payment.userId, payment.plan, session);
    return "settled";
  }
  const settled = await PaymentModel.exists({
    gatewayOrderId: orderId,
    gatewayPaymentId: paymentId,
    status: "paid",
  }).session(session);
  return settled ? "already-settled" : "closed";
}

export async function confirmPayment(
  userId: string,
  confirmation: PaymentConfirmation,
): Promise<Entitlements> {
  const { orderId, paymentId } = confirmation;
  if (!(await PaymentModel.exists({ userId, gatewayOrderId: orderId }))) {
    throw orderNotFound();
  }
  if (!gateway.isConfirmationAuthentic(confirmation)) {
    logger.warn({ userId, orderId }, "Payment confirmation with bad signature");
    throw new AppError(
      400,
      ErrorCode.INVALID_SIGNATURE,
      "The payment could not be verified",
    );
  }

  const outcome = await mongoose.connection.transaction((session) =>
    settleOrder(confirmation, session),
  );
  if (outcome === "closed") {
    logger.error({ orderId, paymentId }, "Paid order was closed, refund it");
    throw orderClosed();
  }
  return getEntitlements(userId);
}

/** Whether the order is one of ours. Throws if the paid amount is not its price. */
async function isOwnOrder(event: PaymentEvent): Promise<boolean> {
  const { orderId, paymentId, amount, currency } = event;
  const payment = await PaymentModel.findOne({ gatewayOrderId: orderId });
  if (!payment) return false;
  if (payment.amount === amount && payment.currency === currency) return true;
  logger.error({ orderId, paymentId }, "Webhook does not match its order");
  throw new AppError(
    400,
    ErrorCode.MALFORMED_REQUEST,
    "The event does not match its order",
  );
}

async function applyEvent(
  event: WebhookEvent,
  session: ClientSession,
): Promise<void> {
  switch (event.type) {
    case "payment.succeeded": {
      if ((await settleOrder(event, session)) !== "closed") return;
      const { orderId, paymentId } = event;
      logger.error({ orderId, paymentId }, "Paid order was closed, refund it");
      return;
    }
    case "payment.failed":
      return;
    case "subscription.changed":
    case "subscription.cancelled":
      await applyDowngrade(
        event.customerId,
        event.plan,
        event.occurredAt,
        session,
      );
  }
}

/**
 * Saving the event and its effect together means that a failure leaves nothing
 * behind and the provider's next delivery is handled from the start.
 */
async function handleWebhookEvent(
  provider: PaymentProvider,
  event: WebhookEvent,
): Promise<void> {
  // One account can serve several installations, and each gets the events of all.
  // An error would make the provider repeat them, and at last stop sending.
  if ("orderId" in event && !(await isOwnOrder(event))) {
    logger.info({ orderId: event.orderId }, "Webhook about an unknown order");
    return;
  }

  try {
    await mongoose.connection.transaction(async (session) => {
      await WebhookEventModel.create(
        [
          {
            provider,
            eventId: event.id,
            type: event.type,
            ...("orderId" in event
              ? { gatewayOrderId: event.orderId }
              : { userId: event.customerId }),
          },
        ],
        { session },
      );
      await applyEvent(event, session);
    });
  } catch (error) {
    const wasHandled =
      isDuplicateKeyError(error) &&
      (await WebhookEventModel.exists({
        provider,
        eventId: event.id,
      }));
    if (!wasHandled) throw error;
  }
}

export async function listPayments(
  userId: string,
  query: PageQuery,
): Promise<Page<PublicPayment>> {
  const page = await findPage(PaymentModel, { userId }, query);
  return { ...page, results: page.results.map(toPublicPayment) };
}

/** Plan changes are reported by the simulation, also when Razorpay takes the payments. */
const WEBHOOK_SOURCES = new Set([gateway, simulatedGateway]);

/** Returns false if nobody we know has signed the message. */
export async function receiveWebhook(
  rawBody: Buffer,
  headers: IncomingHttpHeaders,
): Promise<boolean> {
  for (const source of WEBHOOK_SOURCES) {
    const event = source.readWebhook(rawBody, headers);
    if (!event) continue;
    if (event !== "not-needed") await handleWebhookEvent(source.name, event);
    return true;
  }
  return false;
}
