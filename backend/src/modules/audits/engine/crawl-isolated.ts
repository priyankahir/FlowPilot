import {
  runInProcess,
  ProcessLimitError,
} from "../../../utils/runInProcess.js";
import { AuditError } from "./audit-error.js";
import { CRAWL_TIME_LIMIT_MS, type CrawledSite } from "./crawl.js";
import type { CrawlOutcome } from "./crawl-process.js";

const PROGRAM = new URL(
  import.meta.url.endsWith(".ts") ? "./crawl-process.ts" : "./crawl-process.js",
  import.meta.url,
);
const LIMITS = {
  // The crawl ends by itself before that, unless a page keeps the processor busy.
  timeMs: CRAWL_TIME_LIMIT_MS + 10_000,
  memoryMb: 256,
};

/**
 * Websites belong to strangers, and a page of 100 KB can keep a parser busy for
 * minutes. In a process of its own it delays only its own audit.
 */
export async function crawlIsolated(address: string): Promise<CrawledSite> {
  try {
    const outcome = (await runInProcess(
      PROGRAM,
      address,
      LIMITS,
    )) as CrawlOutcome;
    if ("site" in outcome) return outcome.site;
    const { message, isTemporary } = outcome.failure;
    throw new AuditError(message, isTemporary);
  } catch (error) {
    if (!(error instanceof ProcessLimitError)) throw error;
    throw new AuditError(
      `The pages of ${new URL(address).hostname} are too complex to be read.`,
      false,
    );
  }
}
