import type { ErrorRequestHandler, RequestHandler } from "express";
import { logger } from "../config/logger.js";
import { ErrorCode } from "../constants/errorCodes.js";
import { failureBody } from "../utils/apiResponse.js";
import { AppError } from "../utils/AppError.js";

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new AppError(404, ErrorCode.NOT_FOUND, "Resource not found"));
};

/** Errors raised by Express and its body parsers carry a 4xx status. */
const getClientErrorStatus = (error: unknown): number | undefined => {
  if (!(error instanceof Error) || !("status" in error)) return undefined;
  const { status } = error;
  return typeof status === "number" && status >= 400 && status < 500
    ? status
    : undefined;
};

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof AppError) {
    res
      .status(error.statusCode)
      .json(failureBody(error.code, error.message, error.fieldErrors));
    return;
  }

  const clientErrorStatus = getClientErrorStatus(error);
  if (clientErrorStatus) {
    res
      .status(clientErrorStatus)
      .json(
        failureBody(
          ErrorCode.MALFORMED_REQUEST,
          "The request could not be processed",
        ),
      );
    return;
  }

  logger.error({ err: error as unknown, reqId: req.id }, "Unhandled error");
  res
    .status(500)
    .json(failureBody(ErrorCode.INTERNAL_ERROR, "Something went wrong"));
};
