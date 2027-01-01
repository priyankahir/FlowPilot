/** Stable, machine-readable codes. Clients branch on these, never on messages. */
export const ErrorCode = {
  VALIDATION_FAILED: "VALIDATION_FAILED",
  MALFORMED_REQUEST: "MALFORMED_REQUEST",
  NOT_FOUND: "NOT_FOUND",
  UNAUTHENTICATED: "UNAUTHENTICATED",
  FORBIDDEN: "FORBIDDEN",
  /** Admins cannot lock themselves out. */
  OWN_ACCOUNT: "OWN_ACCOUNT",
  /** An admin tried to start something for a deactivated user. */
  ACCOUNT_DEACTIVATED: "ACCOUNT_DEACTIVATED",
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  EMAIL_TAKEN: "EMAIL_TAKEN",
  INVALID_RESET_TOKEN: "INVALID_RESET_TOKEN",
  /** Another request just refreshed this session: retry with the new cookies. */
  REFRESH_CONFLICT: "REFRESH_CONFLICT",
  PLAN_CHANGE_NOT_ALLOWED: "PLAN_CHANGE_NOT_ALLOWED",
  /** Allowed on a higher plan. */
  PLAN_LIMIT_REACHED: "PLAN_LIMIT_REACHED",
  WEBSITE_EXISTS: "WEBSITE_EXISTS",
  /** It does not exist, does not answer or is not public. */
  WEBSITE_UNREACHABLE: "WEBSITE_UNREACHABLE",
  WEBSITE_PAUSED: "WEBSITE_PAUSED",
  AUDIT_RUNNING: "AUDIT_RUNNING",
  /** The plan sets how long to wait between two audits. */
  AUDIT_TOO_SOON: "AUDIT_TOO_SOON",
  /** Finished or on their way. */
  RECOMMENDATIONS_EXIST: "RECOMMENDATIONS_EXIST",
  /** Not written yet, or rewritten as often as possible. */
  REWRITE_NOT_ALLOWED: "REWRITE_NOT_ALLOWED",
  NOTHING_TO_IMPROVE: "NOTHING_TO_IMPROVE",
  AI_UNAVAILABLE: "AI_UNAVAILABLE",
  PAYMENT_DECLINED: "PAYMENT_DECLINED",
  /** The order was paid or replaced by a newer one. */
  ORDER_CLOSED: "ORDER_CLOSED",
  INVALID_SIGNATURE: "INVALID_SIGNATURE",
  RATE_LIMITED: "RATE_LIMITED",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];
