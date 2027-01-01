import { ErrorCode } from "../../constants/errorCodes.js";
import { AppError } from "../../utils/AppError.js";
import { AuditError } from "../audits/engine/audit-error.js";
import { fetchResource } from "../audits/engine/fetch-resource.js";

/** Including redirects. Somebody is waiting for the form. */
const TIME_LIMIT_MS = 15_000;
const MISSING_PAGE = [404, 410];

const unreachable = (message: string) =>
  new AppError(422, ErrorCode.WEBSITE_UNREACHABLE, message, { url: [message] });

/**
 * Makes one request, with the same rules for addresses as an audit. Any answer but
 * "not found" proves that the website exists. Whether it can be audited, for example
 * because it refuses crawlers, is the business of the audit.
 */
export async function assertReachable(url: string): Promise<void> {
  try {
    const { status } = await fetchResource(new URL(url), {
      // Only the status matters, so the rest of the page is not loaded.
      maxBytes: 1,
      signal: AbortSignal.timeout(TIME_LIMIT_MS),
    });
    if (MISSING_PAGE.includes(status)) {
      throw unreachable(`There is no page at this address (HTTP ${status}).`);
    }
  } catch (error) {
    throw error instanceof AuditError ? unreachable(error.message) : error;
  }
}
