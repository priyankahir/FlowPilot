import type { RequestParamHandler } from "express";
import mongoose from "mongoose";
import { ErrorCode } from "../constants/errorCodes.js";
import { AppError } from "../utils/AppError.js";

/** An id that cannot exist is answered like one that does not. */
export const validateIdParam: RequestParamHandler = (_req, _res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError(404, ErrorCode.NOT_FOUND, "Resource not found");
  }
  next();
};
