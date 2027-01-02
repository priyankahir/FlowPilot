import { AuditError, tooComplex } from "./audit-error.js";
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
  status?: number;
  responseTimeMs?: number;
  sizeBytes?: number;
  content?: PageContent;
};

export type CrawledSite = {
  isHttps: boolean;
  hasRobotsTxt: boolean;
  hasSitemap: boolean;
  internalLinkCount: number;
  pages: CrawledPage[];
};

const isOk = ({ status }: Resource) => status >= 200 && status < 300;
const isHtml = ({ contentType }: Resource) =>
  /text\/html|application\/xhtml\+xml/i.test(contentType);

function readContent(resource: Resource): PageContent | undefined {
  if (!isOk(resource) || !isHtml(resource)) return undefined;
  try {
    return parsePage(resource.body, resource.contentType);
  } catch (error) {
    // Elements inside each other, thousands of levels deep, overflow the call stack.
    if (error instanceof RangeError) return undefined;
    throw error;
  }
}

const toPage = (resource: Resource): CrawledPage => ({
  url: resource.url.href,
  status: resource.status,
  responseTimeMs: resource.responseTimeMs,
  sizeBytes: resource.sizeBytes,
  content: readContent(resource),
});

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
  if (!firstPage.content) throw tooComplex(home.href);
  const links = getInternalLinks(firstPage.content.hrefs, home);
  const pages = [firstPage];
  const visited = new Set([getPageKey(home)]);

  for (const url of links.filter(robots.isAllowed)) {
    if (pages.length > MAX_INTERNAL_PAGES || signal.aborted) break;
    try {
      const page = await fetchResource(url, {
        maxBytes: MAX_PAGE_BYTES,
        signal,
      });
      const key = getPageKey(page.url);
      const isPageOfSite =
        isSameWebsite(page.url, home) && (isHtml(page) || !isOk(page));
      if (visited.has(key) || !isPageOfSite) continue;
      visited.add(key);
      pages.push(toPage(page));
    } catch {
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
