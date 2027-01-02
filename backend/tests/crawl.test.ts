import { gzipSync } from "node:zlib";
import { describe, expect, it, vi } from "vitest";
import { crawlSite } from "../src/modules/audits/engine/crawl.js";
import { fetchResource } from "../src/modules/audits/engine/fetch-resource.js";
import { getInternalLinks } from "../src/modules/audits/engine/links.js";
import { parsePage } from "../src/modules/audits/engine/parse-page.js";
import { useSite } from "./helpers/site.js";

vi.mock(
  "../src/modules/audits/engine/network-guard.js",
  async () => (await import("./helpers/site.js")).openGuard,
);

const site = useSite();
const linkTo = (...paths: string[]) =>
  paths.map((path) => `<a href="${path}">Link</a>`).join("");
const pathsOf = (pages: { url: string }[]) =>
  pages.map(({ url }) => new URL(url).pathname);

describe("crawling", () => {
  it("visits the home page and five pages that it links to", async () => {
    site.serve({
      "/": linkTo("/a", "/b", "/c", "/d", "/e", "/f", "https://other.test/x"),
      ...Object.fromEntries(
        ["/a", "/b", "/c", "/d", "/e", "/f"].map((path) => [
          path,
          linkTo("/deeper"),
        ]),
      ),
      "/robots.txt": {
        headers: { "Content-Type": "text/plain" },
        body: "User-agent: *\nDisallow: /b",
      },
      "/sitemap.xml": "<?xml version='1.0'?><urlset></urlset>",
    });
    const result = await crawlSite(site.url());
    expect(pathsOf(result.pages)).toEqual(["/", "/a", "/c", "/d", "/e", "/f"]);
    expect(site.requests).not.toContain("/b");
    expect(site.requests).not.toContain("/deeper");
    expect(result).toMatchObject({
      isHttps: false,
      hasRobotsTxt: true,
      hasSitemap: true,
      internalLinkCount: 6,
    });
  });

  it("counts a page once, however it is linked", async () => {
    site.serve({
      "/": linkTo(
        "/",
        "/a",
        "/a/",
        "/a#top",
        "/a?utm_source=x",
        "/old",
        "/f.pdf",
      ),
      "/a": "A",
      "/old": { status: 301, headers: { Location: "/a" } },
    });
    const { pages } = await crawlSite(site.url());
    expect(pathsOf(pages)).toEqual(["/", "/a"]);
  });

  it("keeps a page that fails as a finding", async () => {
    site.serve({ "/": linkTo("/gone", "/a"), "/a": "A" });
    const { pages } = await crawlSite(site.url());
    expect(pages.map(({ status }) => status)).toEqual([200, 404, 200]);
    expect(pages[1]?.content).toBeUndefined();
  });

  it("says so if the elements of a page are nested too deeply", async () => {
    const tooDeep = `<h1>${"<span>".repeat(20_000)}Hi`;
    site.serve({ "/": linkTo("/deep"), "/deep": tooDeep });
    const { pages } = await crawlSite(site.url());
    expect(pages[1]).toMatchObject({ status: 200, content: undefined });

    site.serve({ "/": tooDeep });
    await expect(crawlSite(site.url())).rejects.toMatchObject({
      message: expect.stringContaining("too complex") as string,
      isTemporary: false,
    });
  });

  it("does not take a home page for a robots.txt or a sitemap", async () => {
    site.serve({ "/": "Hi", "/robots.txt": "Hi", "/sitemap.xml": "Hi" });
    expect(await crawlSite(site.url())).toMatchObject({
      hasRobotsTxt: false,
      hasSitemap: false,
    });
  });

  it.each([
    ["an error that can pass", { "/": { status: 503 } }, /HTTP 503/, true],
    ["an error that stays", { "/": { status: 403 } }, /HTTP 403/, false],
    [
      "a file",
      { "/": { headers: { "Content-Type": "image/png" } } },
      /web page/,
      false,
    ],
    [
      "rules that forbid the visit",
      {
        "/": "Hi",
        "/robots.txt": {
          headers: { "Content-Type": "text/plain" },
          body: "User-agent: FlowPilotBot\nDisallow: /",
        },
      },
      /do not allow/,
      false,
    ],
    [
      "rules that cannot be read",
      { "/": "Hi", "/robots.txt": { status: 500 } },
      /crawling rules/,
      true,
    ],
  ])("stops at %s", async (_name, routes, message, isTemporary) => {
    site.serve(routes);
    const attempt = crawlSite(site.url());
    await expect(attempt).rejects.toThrow(message);
    await expect(attempt).rejects.toMatchObject({ isTemporary });
  });
});

describe("loading one address", () => {
  const load = (path: string, maxBytes = 1_000, signal?: AbortSignal) =>
    fetchResource(new URL(site.url(path)), {
      maxBytes,
      signal: signal ?? new AbortController().signal,
    });

  it("gives up on endless redirects", async () => {
    site.serve({ "/": { status: 302, headers: { Location: "/" } } });
    await expect(load("/")).rejects.toThrow(/redirects too often/);
    expect(site.requests).toHaveLength(6);
  });

  it("stops reading at the limit, also in a compressed page", async () => {
    site.serve({
      "/": {
        headers: { "Content-Encoding": "gzip" },
        body: gzipSync(Buffer.alloc(5_000_000, "a")),
      },
    });
    expect((await load("/")).sizeBytes).toBe(1_000);
  });

  it("does not wait longer than it may", async () => {
    site.serve({ "/": { delayMs: 2_000 } });
    await expect(
      load("/", 1_000, AbortSignal.timeout(50)),
    ).rejects.toMatchObject({ isTemporary: true, message: /too long/ });
  });
});

describe("reading a page", () => {
  const parse = (html: string) => parsePage(Buffer.from(html));

  it("finds what the checks need", () => {
    const page = parse(`<html><head><title> My
      shop </title><META NAME="Description" content="We sell."></head><body>
      <h1>A</h1><h3>B</h3><img src=a alt=""><img src=b><img src=c aria-hidden="true">
      <svg><title>Icon</title></svg>
      <script type="application/ld+json">{"@context":"https://schema.org"}</script>`);
    expect(page).toMatchObject({
      title: "My shop",
      description: "We sell.",
      headingLevels: [1, 3],
      imageCount: 2,
      imagesWithoutAlt: 1,
      hasStructuredData: true,
    });
  });

  it("reads the text in the encoding of the page", () => {
    const html = "<title>Café · Menü</title>";
    const latin1 = Buffer.from(html, "latin1");
    const titles = [
      parsePage(Buffer.from(html)),
      parsePage(Buffer.from(html), "text/html; charset=utf-8"),
      parsePage(latin1, 'text/html; charset="ISO-8859-1"'),
      parsePage(
        Buffer.concat([Buffer.from('<meta charset="iso-8859-1">'), latin1]),
      ),
    ].map(({ title }) => title);
    expect(new Set(titles)).toEqual(new Set(["Café · Menü"]));
  });

  it("keeps what the page is about for the recommendations", () => {
    const { summary } = parse(`<html lang="de"><body><nav>Menu</nav><main>
      <h1>Our <b>shoes</b></h1><p>Sewn by hand<br>in Jaipur.</p>
      <script>hidden()</script><style>p{}</style><img src="/red-shoe.jpg">
      ${"word ".repeat(1_000)}</main></body></html>`);
    expect(summary).toMatchObject({
      language: "de",
      headings: [{ level: 1, text: "Our shoes" }],
      imagesWithoutAlt: ["/red-shoe.jpg"],
    });
    expect(summary.text).toMatch(/^Our shoes Sewn by hand in Jaipur. word/);
    expect(summary.text.length).toBeLessThanOrEqual(800);
  });

  it("survives broken and empty pages", () => {
    expect(parse("").title).toBe("");
    expect(
      parse('<h1><script type="application/ld+json">{oops</script>')
        .hasStructuredData,
    ).toBe(false);
  });

  it("treats www as the same website, and other names as another", () => {
    const links = getInternalLinks(
      [
        "https://www.a.com/x",
        "https://blog.a.com",
        "mailto:a@a.com",
        "http://",
      ],
      new URL("https://a.com"),
    );
    expect(links.map(String)).toEqual(["https://www.a.com/x"]);
  });
});
