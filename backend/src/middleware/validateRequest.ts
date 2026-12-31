import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { ErrorCode } from "../constants/errorCodes.js";
import { AppError, type FieldErrors } from "../utils/AppError.js";

/**
 * Validates the JSON body and replaces it with the parsed value, so
 * controllers only ever see known, normalised fields.
 */
export const validateBody =
  (schema: ZodType): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (result.success) {
      req.body = result.data;
      next();
      return;
    }

    const fieldErrors: FieldErrors = {};
    for (const issue of result.error.issues) {
      const field = issue.path.join(".") || "root";
      (fieldErrors[field] ??= []).push(issue.message);
    }
    next(
      new AppError(
        422,
        ErrorCode.VALIDATION_FAILED,
        "Please check the highlighted fields",
        fieldErrors,
      ),
    );
  };
