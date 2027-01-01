import { AuditError } from "./audit-error.js";
import { type CrawledSite, crawlSite } from "./crawl.js";

/** Runs in a process of its own. An error loses its class on the way out, so it is sent as data. */
export type CrawlOutcome =
  | { site: CrawledSite }
  | { failure: { message: string; isTemporary: boolean } };

const crawl = async (address: string): Promise<CrawlOutcome> => {
  try {
    return { site: await crawlSite(address) };
  } catch (error) {
    if (!(error instanceof AuditError)) throw error;
    const { message, isTemporary } = error;
    return { failure: { message, isTemporary } };
  }
};

// Ctrl+C reaches this process too, but the worker lets its audits finish first.
process.on("SIGINT", () => undefined);
process.on("SIGTERM", () => undefined);
process.once("disconnect", () => process.exit());
process.once("message", (address: string) => {
  void crawl(address).then((outcome) => process.send?.(outcome));
});
