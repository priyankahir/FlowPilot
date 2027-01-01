const FILE_EXTENSION =
  /\.(?:pdf|jpe?g|png|gif|webp|svg|ico|css|js|json|xml|txt|zip|gz|mp[34]|webm|docx?|xlsx?|pptx?|csv)$/i;
const TRACKING_PARAMETER = /^(?:utm_.*|gclid|fbclid|msclkid)$/i;

const withoutWww = (hostname: string) => hostname.replace(/^www\./, "");

export const isSameWebsite = (a: URL, b: URL): boolean =>
  withoutWww(a.hostname) === withoutWww(b.hostname) && a.port === b.port;

/** Equal for addresses that lead to the same page. */
export const getPageKey = (url: URL): string =>
  withoutWww(url.hostname) + url.pathname.replace(/\/+$/, "") + url.search;

/** The pages of the same website that a page links to, without itself. Each of them once. */
export function getInternalLinks(hrefs: string[], page: URL): URL[] {
  const links = new Map<string, URL>();
  for (const href of hrefs) {
    const url = URL.parse(href, page.href);
    if (
      !url ||
      !["http:", "https:"].includes(url.protocol) ||
      !isSameWebsite(url, page) ||
      FILE_EXTENSION.test(url.pathname)
    ) {
      continue;
    }
    url.hash = "";
    for (const name of [...url.searchParams.keys()]) {
      if (TRACKING_PARAMETER.test(name)) url.searchParams.delete(name);
    }
    const key = getPageKey(url);
    if (!links.has(key)) links.set(key, url);
  }
  links.delete(getPageKey(page));
  return [...links.values()];
}
