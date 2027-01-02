import { pipeline } from "node:stream/promises";
import type { RequestHandler } from "express";
import { ErrorCode } from "../../constants/errorCodes.js";
import { getAuth } from "../../middleware/authenticate.js";
import { AppError } from "../../utils/AppError.js";
import { getCurrentUser } from "../users/user.service.js";
import { PaymentModel } from "./payment.model.js";
import { createReceipt } from "./receipt.js";

export const downloadReceipt: RequestHandler<{ paymentId: string }> = async (
  req,
  res,
) => {
  const { userId } = getAuth(req);
  const { paymentId } = req.params;
  const payment = await PaymentModel.findOne({
    _id: paymentId,
    userId,
    status: "paid",
  });
  if (!payment) {
    throw new AppError(404, ErrorCode.NOT_FOUND, "Receipt not found");
  }
  const receipt = createReceipt(payment, await getCurrentUser(userId));
  res
    .type("pdf")
    .attachment(`flowpilot-receipt-${payment.id}.pdf`)
    .set("Cache-Control", "private, no-store");
  await pipeline(receipt, res);
};
