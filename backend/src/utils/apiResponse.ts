import type { ErrorCode } from "../constants/errorCodes.js";
import type { FieldErrors } from "./AppError.js";

type ApiSuccess<T> = {
  success: true;
  message: string;
  data: T;
};

type ApiFailure = {
  success: false;
  message: string;
  code: ErrorCode;
  error?: FieldErrors;
};

export const successBody = <T>(data: T, message = "OK"): ApiSuccess<T> => ({
  success: true,
  message,
  data,
});

export const failureBody = (
  code: ErrorCode,
  message: string,
  error?: FieldErrors,
): ApiFailure => ({
  success: false,
  message,
  code,
  ...(error && { error }),
});
