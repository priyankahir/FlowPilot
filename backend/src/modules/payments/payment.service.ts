import mongoose, { type ClientSession } from "mongoose";
import { logger } from "../../config/logger.js";
import { ErrorCode } from "../../constants/errorCodes.js";
import { isDuplicateKeyError } from "../../database/isDuplicateKeyError.js";
import type {
  PaymentConfirmation,
  PaymentEvent,
  WebhookEvent,
} from "../../integrations/payments/payment-gateway.js";
import {
  simulatedGateway as gateway,
  simulatePayment,
} from "../../integrations/payments/simulated-gateway.js";
import { AppError } from "../../utils/AppError.js";
import { type Page, type PageQuery, toPage } from "../../utils/pagination.js";
import {
  type Entitlements,
  getEntitlements,
} from "../subscriptions/entitlement.service.js";
import { CURRENCY, getPlansAbove, PLANS } from "../subscriptions/plans.js";
import {
  activatePlan,
  applyDowngrade,
} from "../subscriptions/subscription.service.js";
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

/** Returns the open order when there already is one for this plan and price. */
export async function createOrder(
  userId: string,
  { plan }: CreateOrderInput,
): Promise<PublicPayment> {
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
  if (open?.plan === plan && open.amount === amount) {
    return toPublicPayment(open);
  }

  const { orderId } = await gateway.createOrder({ amount, currency: CURRENCY });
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
      gatewayOrderId: orderId,
    });
    return toPublicPayment(payment);
  } catch (error) {
    if (isDuplicateKeyError(error)) throw orderClosed();
    throw error;
  }
}

/** The customer's step on the provider's page, which the simulation replaces. */
export async function payAtSimulatedCheckout(
  userId: string,
  { orderId, outcome }: SimulatedCheckoutInput,
): Promise<PaymentConfirmation> {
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

/** The browser's confirmation after checkout. */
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

async function assertMatchesOrder(event: PaymentEvent): Promise<void> {
  const { orderId, paymentId, amount, currency } = event;
  const payment = await PaymentModel.findOne({ gatewayOrderId: orderId });
  if (payment?.amount === amount && payment.currency === currency) return;
  logger.error({ orderId, paymentId }, "Webhook does not match an order");
  throw new AppError(
    400,
    ErrorCode.MALFORMED_REQUEST,
    "The event does not match an order",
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
      // The plan stays as it is, and the order stays open for another try.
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
export async function handleWebhookEvent(event: WebhookEvent): Promise<void> {
  if (event.type === "payment.succeeded") await assertMatchesOrder(event);

  try {
    await mongoose.connection.transaction(async (session) => {
      await WebhookEventModel.create(
        [
          {
            provider: gateway.name,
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
        provider: gateway.name,
        eventId: event.id,
      }));
    if (!wasHandled) throw error;
  }
}

export async function listPayments(
  userId: string,
  query: PageQuery,
): Promise<Page<PublicPayment>> {
  const [payments, total] = await Promise.all([
    PaymentModel.find({ userId })
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.pageSize)
      .limit(query.pageSize),
    PaymentModel.countDocuments({ userId }),
  ]);
  return toPage(payments.map(toPublicPayment), total, query);
}

export const readWebhook = gateway.readWebhook.bind(gateway);
