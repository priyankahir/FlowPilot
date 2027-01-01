import type { DetailedReport } from "../audits/audit.service.js";
import { DESCRIPTION_LENGTH, TITLE_LENGTH } from "../audits/engine/checks.js";
import type { Fix } from "./recommendation.model.js";

/**
 * Language models cannot count and sometimes write broken code. Everything here can be
 * decided without one, so nothing that fails our own audit is suggested to a user.
 */

const HEADING_LENGTH = { min: 3, max: 120 };
const ALT_LENGTH = { min: 3, max: 150 };

type Result = { fix: Fix } | { problem: string };

const withoutTags = (text: string) =>
  text
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** What the audit read on the page. */
function getCurrent(
  { page, kind }: Pick<Fix, "page" | "kind">,
  { pages, pageSummaries }: DetailedReport,
): string | undefined {
  const isPage = ({ url }: { url: string }) => url === page;
  if (kind === "title") return pages.find(isPage)?.title;
  if (kind === "meta-description") return pages.find(isPage)?.description;
  if (kind === "main-heading") {
    return pageSummaries
      ?.find(isPage)
      ?.headings.find(({ level }) => level === 1)?.text;
  }
  return undefined;
}

function checkText(
  text: string,
  { min, max }: { min: number; max: number },
): string | undefined {
  if (/[[\]{}]/.test(text)) return "contains a placeholder";
  if (text.length < min || text.length > max) {
    return `has ${text.length} characters instead of ${min} to ${max}`;
  }
  return undefined;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Returns tidy code, or nothing if it is not schema.org data. */
function formatStructuredData(text: string): string | undefined {
  try {
    const data: unknown = JSON.parse(text.replace(/<\/?script[^>]*>/gi, ""));
    if (!isObject(data) || !/schema\.org/.test(String(data["@context"]))) {
      return undefined;
    }
    if (!data["@type"] && !Array.isArray(data["@graph"])) return undefined;
    // "<" is escaped, so no text can close the script element.
    const json = JSON.stringify(data, null, 2).replace(/</g, "\\u003c");
    return `<script type="application/ld+json">\n${json}\n</script>`;
  } catch {
    return undefined;
  }
}

function checkRobotsTxt(text: string): string | undefined {
  const lines = text.split("\n").filter((line) => line.trim());
  if (!lines.every((line) => /^\s*(#|[a-z-]+\s*:)/i.test(line))) {
    return "is not a valid robots.txt";
  }
  return lines.some((line) => /^\s*disallow\s*:\s*\/\s*$/i.test(line))
    ? "would hide the whole website from search engines"
    : undefined;
}

const LENGTHS = {
  title: TITLE_LENGTH,
  "meta-description": DESCRIPTION_LENGTH,
  "main-heading": HEADING_LENGTH,
  "image-alt": ALT_LENGTH,
};

/** Accepts a suggestion, or says what is wrong with it in words that help the AI. */
export function checkFix(
  { page, kind, text }: Pick<Fix, "page" | "kind"> & { text: string },
  report: DetailedReport,
): Result {
  const reject = (reason: string): Result => ({
    problem: `The ${kind} for ${page} ${reason}.`,
  });
  if (!report.pages.some(({ url }) => url === page)) {
    return reject("is for a page that is not in the report");
  }
  const before = getCurrent({ page, kind }, report);
  const accept = (after: string): Result => ({
    fix: { page, kind, after, ...(before && { before }) },
  });

  if (kind === "structured-data") {
    const code = formatStructuredData(text);
    return code
      ? accept(code)
      : reject("is not valid JSON-LD with @context and @type");
  }
  if (kind === "robots-txt") {
    const problem = checkRobotsTxt(text);
    return problem ? reject(problem) : accept(text);
  }
  if (kind === "html") {
    return /^<[a-z!]/i.test(text)
      ? accept(text)
      : reject("is not HTML. Write the code, or leave the fix out");
  }

  const plainText = withoutTags(text);
  const problem = checkText(plainText, LENGTHS[kind]);
  if (problem) return reject(problem);
  return plainText === before
    ? reject("is the same as the current one")
    : accept(plainText);
}
