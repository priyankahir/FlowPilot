import { type CheerioAPI, loadBuffer } from "cheerio";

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
};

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

/** An empty alt text is right for decoration. Only a missing one is a problem. */
const isImageWithoutAlt = (attributes: Record<string, string>): boolean =>
  attributes.alt === undefined &&
  !attributes["aria-label"] &&
  !attributes["aria-labelledby"];

export function parsePage(html: Buffer): PageContent {
  const $ = loadBuffer(html);
  const images = $("img")
    .not('[aria-hidden="true"], [role="presentation"], [role="none"]')
    .toArray();

  return {
    title: tidy($("head title").first().text()),
    description: tidy($('meta[name="description" i]').first().attr("content")),
    headingLevels: $("h1, h2, h3, h4, h5, h6")
      .toArray()
      .map(({ tagName }) => Number(tagName.slice(1))),
    imageCount: images.length,
    imagesWithoutAlt: images.filter(({ attribs }) => isImageWithoutAlt(attribs))
      .length,
    hasStructuredData: hasStructuredData($),
    hrefs: $("a[href]")
      .toArray()
      .map(({ attribs }) => attribs.href ?? ""),
  };
}
