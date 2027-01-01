import { AuditError } from "./audit-error.js";
import { fetchResource, type Resource } from "./fetch-resource.js";
import { getInternalLinks, getPageKey, isSameWebsite } from "./links.js";
import { type PageContent, parsePage } from "./parse-page.js";
import { loadRobots, type Robots } from "./robots.js";

const MAX_INTERNAL_PAGES = 5;
export const MAX_PAGE_BYTES = 2_000_000;
const MAX_SITEMAP_BYTES = 500_000;
export const CRAWL_TIME_LIMIT_MS = 120_000;

export type CrawledPage = {
  url: string;
  /** Missing if the page did not answer. */
  status?: number;
  responseTimeMs?: number;
  sizeBytes?: number;
  /** Missing if the answer was an error or not HTML. */
  content?: PageContent;
};

export type CrawledSite = {
  isHttps: boolean;
  hasRobotsTxt: boolean;
  hasSitemap: boolean;
  /** Found on the home page. */
  internalLinkCount: number;
  /** The home page is the first. */
  pages: CrawledPage[];
};

const isOk = ({ status }: Resource) => status >= 200 && status < 300;
const isHtml = ({ contentType }: Resource) =>
  /text\/html|application\/xhtml\+xml/i.test(contentType);

const toPage = (resource: Resource): CrawledPage => ({
  url: resource.url.href,
  status: resource.status,
  responseTimeMs: resource.responseTimeMs,
  sizeBytes: resource.sizeBytes,
  ...(isOk(resource) &&
    isHtml(resource) && {
      content: parsePage(resource.body, resource.contentType),
    }),
});

/** An audit needs the home page, so every problem with it ends the audit. */
function assertUsable(homePage: Resource): void {
  const { hostname } = homePage.url;
  if (!isOk(homePage)) {
    const isTemporary = homePage.status >= 500 || homePage.status === 429;
    throw new AuditError(
      `The home page of ${hostname} answered with an error: HTTP ${homePage.status}.`,
      isTemporary,
    );
  }
  if (!isHtml(homePage)) {
    throw new AuditError(`${hostname} did not answer with a web page.`, false);
  }
}

function assertAllowed(robots: Robots, url: URL): void {
  if (robots.isAllowed(url)) return;
  throw new AuditError(
    `The rules of ${url.hostname} (robots.txt) do not allow FlowPilot to visit it.`,
    false,
  );
}

async function hasSitemap(
  { sitemapUrl }: Robots,
  home: URL,
  signal: AbortSignal,
): Promise<boolean> {
  const url = URL.parse(sitemapUrl ?? "/sitemap.xml", home.href);
  if (!url) return false;
  try {
    const sitemap = await fetchResource(url, {
      maxBytes: MAX_SITEMAP_BYTES,
      signal,
    });
    const isCompressedFile = url.pathname.endsWith(".gz");
    return (
      isOk(sitemap) &&
      (isCompressedFile ||
        /<(?:\w+:)?(?:urlset|sitemapindex)[\s>]/.test(
          sitemap.body.toString("utf8"),
        ))
    );
  } catch {
    return false;
  }
}

/**
 * Visits the home page and up to five pages that it links to, one after another.
 * Links on those pages are not followed, so a crawl always ends.
 */
export async function crawlSite(address: string): Promise<CrawledSite> {
  const signal = AbortSignal.timeout(CRAWL_TIME_LIMIT_MS);
  const start = new URL(address);

  let robots = await loadRobots(start.origin, signal);
  assertAllowed(robots, start);
  const homePage = await fetchResource(start, {
    maxBytes: MAX_PAGE_BYTES,
    signal,
  });
  const home = homePage.url;
  if (home.origin !== start.origin) {
    robots = await loadRobots(home.origin, signal);
    assertAllowed(robots, home);
  }
  assertUsable(homePage);

  const firstPage = toPage(homePage);
  const links = getInternalLinks(firstPage.content?.hrefs ?? [], home);
  const pages = [firstPage];
  const visited = new Set([getPageKey(home)]);

  for (const url of links.filter(robots.isAllowed)) {
    if (pages.length > MAX_INTERNAL_PAGES || signal.aborted) break;
    try {
      const page = await fetchResource(url, {
        maxBytes: MAX_PAGE_BYTES,
        signal,
      });
      // A link can lead to a page that was seen, to another website or to a file.
      const key = getPageKey(page.url);
      const isPageOfSite =
        isSameWebsite(page.url, home) && (isHtml(page) || !isOk(page));
      if (visited.has(key) || !isPageOfSite) continue;
      visited.add(key);
      pages.push(toPage(page));
    } catch {
      // One page that does not answer is a finding, not the end of the audit.
      if (!signal.aborted) pages.push({ url: url.href });
    }
  }

  return {
    isHttps: home.protocol === "https:",
    hasRobotsTxt: robots.isFound,
    hasSitemap: await hasSitemap(robots, home, signal),
    internalLinkCount: links.length,
    pages,
  };
}
