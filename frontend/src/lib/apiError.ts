import type { ApiErrorResponse } from "@/types/api.types";
import { isAxiosError } from "axios";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

const FALLBACK_MESSAGE = "Something went wrong. Please try again.";
const NETWORK_MESSAGE =
  "We couldn't reach the server. Check your connection and try again.";

const UNAVAILABLE_MESSAGE =
  "The service is temporarily unavailable. Please try again shortly.";

const isApiErrorResponse = (data: unknown): data is ApiErrorResponse =>
  typeof data === "object" &&
  data !== null &&
  "success" in data &&
  data.success === false &&
  "message" in data &&
  typeof data.message === "string";

const getApiErrorResponse = (error: unknown) => {
  const data: unknown = isAxiosError(error) ? error.response?.data : undefined;
  return isApiErrorResponse(data) ? data : undefined;
};

/** The API's stable error code. Branch on this, never on messages. */
export const getApiErrorCode = (error: unknown): string | undefined =>
  getApiErrorResponse(error)?.code;

/** A message that is safe and useful to show to the user. */
export function getApiErrorMessage(error: unknown): string {
  if (isAxiosError(error) && !error.response) return NETWORK_MESSAGE;

  const apiMessage = getApiErrorResponse(error)?.message;
  if (apiMessage) return apiMessage;

  // The API always sends its own error body, so a bare 5xx came from the proxy.
  const status = isAxiosError(error) ? (error.response?.status ?? 0) : 0;
  return status >= 500 ? UNAVAILABLE_MESSAGE : FALLBACK_MESSAGE;
}

/**
 * Shows server validation messages on the matching form fields.
 * Returns false when there were none, so the caller can show a toast instead.
 */
export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): boolean {
  const fieldErrors = getApiErrorResponse(error)?.error ?? {};
  let applied = false;
  for (const field of fields) {
    const message = fieldErrors[field]?.[0];
    if (!message) continue;
    setError(field, { type: "server", message });
    applied = true;
  }
  return applied;
}

/** Shows a failed submit on its fields, or above the form when it belongs to no field. */
export function showSubmitError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): void {
  if (!applyFieldErrors(error, setError, fields)) {
    setError("root", { type: "server", message: getApiErrorMessage(error) });
  }
}
