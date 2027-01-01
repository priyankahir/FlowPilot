import { type CheerioAPI, loadBuffer } from "cheerio";

/** Enough to know what a page is about, without storing the page. */
export type PageSummary = {
  language?: string;
  headings: { level: number; text: string }[];
  /** The beginning of the text, without menus and footers. */
  text: string;
  /** The addresses of some images that nobody has described. */
  imagesWithoutAlt: string[];
};

/** What the checks need to know about the HTML of a page. */
export type PageContent = {
  title: string;
  description: string;
  /** The levels in the order of the page, such as [1, 2, 3, 2]. */
  headingLevels: number[];
  imageCount: number;
  imagesWithoutAlt: number;
  hasStructuredData: boolean;
  /** As written, and resolved by the caller. */
  hrefs: string[];
  summary: PageSummary;
};

const TEXT_NODE = 3;
const MAX_HEADINGS = 10;
const MAX_HEADING_LENGTH = 120;
const MAX_TEXT_LENGTH = 800;
const MAX_IMAGES = 5;
const MAX_ADDRESS_LENGTH = 200;
const NOT_CONTENT = new Set([
  "script",
  "style",
  "noscript",
  "template",
  "svg",
  "nav",
  "header",
  "footer",
  "form",
]);

const tidy = (text = "") => text.replace(/\s+/g, " ").trim();

const isSchemaOrgJson = (text: string): boolean => {
  try {
    return /schema\.org/i.test(JSON.stringify(JSON.parse(text)));
  } catch {
    return false;
  }
};

const hasStructuredData = ($: CheerioAPI): boolean =>
  $('[itemscope][itemtype*="schema.org" i]').length > 0 ||
  $('script[type="application/ld+json" i]')
    .toArray()
    .some((script) => isSchemaOrgJson($(script).text()));

/** Stops as soon as there is enough, because a page can be very long. */
function readText($: CheerioAPI): string {
  const root = $("main")[0] ?? $("body")[0];
  const waiting = root ? root.children.toReversed() : [];
  let text = "";
  while (waiting.length > 0 && text.length < MAX_TEXT_LENGTH) {
    const node = waiting.pop();
    if (node?.nodeType === TEXT_NODE && "data" in node) {
      text = tidy(`${text} ${node.data}`);
    } else if (node && "children" in node) {
      const isContent = !("name" in node) || !NOT_CONTENT.has(node.name);
      if (isContent) waiting.push(...node.children.toReversed());
    }
  }
  return text.slice(0, MAX_TEXT_LENGTH);
}

/** An empty alt text is right for decoration. Only a missing one is a problem. */
const isImageWithoutAlt = (attributes: Record<string, string>): boolean =>
  attributes.alt === undefined &&
  !attributes["aria-label"] &&
  !attributes["aria-labelledby"];

/** The server names the encoding, or the page does. Otherwise it is most likely UTF-8. */
export function parsePage(html: Buffer, contentType = ""): PageContent {
  const charset = /charset=["']?([\w-]+)/i.exec(contentType)?.[1];
  const $ = loadBuffer(html, {
    encoding: {
      defaultEncoding: "utf-8",
      ...(charset && { transportLayerEncodingLabel: charset }),
    },
  });
  const headings = $("h1, h2, h3, h4, h5, h6")
    .toArray()
    .map((heading) => ({
      level: Number(heading.tagName.slice(1)),
      text: tidy($(heading).text()).slice(0, MAX_HEADING_LENGTH),
    }));
  const images = $("img")
    .not('[aria-hidden="true"], [role="presentation"], [role="none"]')
    .toArray();
  const imagesWithoutAlt = images.filter(({ attribs }) =>
    isImageWithoutAlt(attribs),
  );

  return {
    title: tidy($("head title").first().text()),
    description: tidy($('meta[name="description" i]').first().attr("content")),
    headingLevels: headings.map(({ level }) => level),
    imageCount: images.length,
    imagesWithoutAlt: imagesWithoutAlt.length,
    hasStructuredData: hasStructuredData($),
    hrefs: $("a[href]")
      .toArray()
      .map(({ attribs }) => attribs.href ?? ""),
    summary: {
      language: $("html").attr("lang")?.slice(0, 20),
      headings: headings.filter(({ text }) => text).slice(0, MAX_HEADINGS),
      text: readText($),
      imagesWithoutAlt: imagesWithoutAlt
        .map(({ attribs }) => attribs.src ?? "")
        .filter((src) => src && !src.startsWith("data:"))
        .slice(0, MAX_IMAGES)
        .map((src) => src.slice(0, MAX_ADDRESS_LENGTH)),
    },
  };
}
