import robotsParser from "robots-parser";
import { AuditError } from "./audit-error.js";
import { BOT_NAME, fetchResource } from "./fetch-resource.js";

const MAX_BYTES = 500_000;

export type Robots = {
  isFound: boolean;
  isAllowed: (url: URL) => boolean;
  /** The first sitemap that the file names. */
  sitemapUrl?: string;
};

/**
 * Reads the crawling rules of a website. Without a file everything is allowed. If
 * the server fails to answer, nothing is (RFC 9309), so the audit is tried later.
 */
export async function loadRobots(
  origin: string,
  signal: AbortSignal,
): Promise<Robots> {
  const url = new URL("/robots.txt", origin);
  const { status, contentType, body } = await fetchResource(url, {
    maxBytes: MAX_BYTES,
    signal,
  });
  if (status >= 500 || status === 429) {
    throw new AuditError(
      `The crawling rules of ${url.hostname} (robots.txt) could not be read: HTTP ${status}.`,
      true,
    );
  }
  // Some websites answer every unknown address with their home page.
  if (status >= 300 || contentType.includes("html")) {
    return { isFound: false, isAllowed: () => true };
  }

  const rules = robotsParser(url.href, body.toString("utf8"));
  return {
    isFound: true,
    isAllowed: (target) => rules.isAllowed(target.href, BOT_NAME) !== false,
    sitemapUrl: rules.getSitemaps()[0],
  };
}
