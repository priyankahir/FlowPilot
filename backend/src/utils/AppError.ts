import type { ErrorCode } from "../constants/errorCodes.js";

export type FieldErrors = Record<string, string[]>;

/** An expected failure whose message is safe to show to the client. */
export class AppError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: ErrorCode,
    message: string,
    readonly fieldErrors?: FieldErrors,
  ) {
    super(message);
    this.name = "AppError";
  }
}
