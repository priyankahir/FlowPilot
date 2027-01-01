import { type CrawledPage, type CrawledSite, MAX_PAGE_BYTES } from "./crawl.js";
import type { PageContent } from "./parse-page.js";

export const CATEGORIES = [
  "seo",
  "performance",
  "accessibility",
  "technical",
] as const;
export type Category = (typeof CATEGORIES)[number];

/** From the most to the least urgent. */
export const SEVERITIES = ["critical", "high", "medium", "low"] as const;
export type Severity = (typeof SEVERITIES)[number];

export type Problem = {
  severity: Severity;
  title: string;
  description: string;
  recommendation: string;
};

/** The score is from 0 to 1. Everything below 1 comes with the problem that explains it. */
export type Finding = { score: 1 } | { score: number; problem: Problem };

type CheckDetails = {
  id: string;
  category: Category;
  /** Compared with the other checks of the category. */
  weight: number;
};
export type SiteCheck = CheckDetails & { run: (site: CrawledSite) => Finding };
/** Returns nothing if the page gives no answer, for example without images. */
export type PageCheck = CheckDetails & {
  run: (page: CrawledPage) => Finding | undefined;
};

const GOOD: Finding = { score: 1 };

export const TITLE_LENGTH = { min: 10, max: 60 };
export const DESCRIPTION_LENGTH = { min: 50, max: 160 };
const RESPONSE_TIME_MS = { good: 800, slow: 1_800 };
const PAGE_BYTES = { good: 150_000, large: 500_000 };
const ENOUGH_LINKS = 3;

/** Runs only on pages whose HTML could be read. */
const onContent =
  (run: (content: PageContent) => Finding | undefined): PageCheck["run"] =>
  ({ content }) =>
    content && run(content);

const formatKilobytes = (bytes: number) =>
  `${Math.round(bytes / 1_000).toLocaleString("en")} KB`;

export const SITE_CHECKS: SiteCheck[] = [
  {
    id: "https",
    category: "technical",
    weight: 1,
    run: ({ isHttps }) =>
      isHttps
        ? GOOD
        : {
            score: 0,
            problem: {
              severity: "critical",
              title: "The website does not use HTTPS",
              description:
                "Everything that visitors send and receive can be read and changed on the way. Browsers mark the website as not secure.",
              recommendation:
                "Install a certificate, for example a free one from Let's Encrypt, and redirect every HTTP address to HTTPS.",
            },
          },
  },
  {
    id: "internal-links",
    category: "seo",
    weight: 1,
    run: ({ internalLinkCount }) =>
      internalLinkCount >= ENOUGH_LINKS
        ? GOOD
        : {
            score: internalLinkCount === 0 ? 0 : 0.5,
            problem: {
              severity: internalLinkCount === 0 ? "high" : "low",
              title:
                internalLinkCount === 0
                  ? "The home page links to no other page"
                  : "The home page has few links",
              description: `Search engines find pages through links. ${internalLinkCount === 0 ? "None" : `Only ${internalLinkCount}`} to another page of this website could be found in the HTML.`,
              recommendation:
                "Link to your most important pages from the home page with normal links (<a href>).",
            },
          },
  },
  {
    id: "robots-txt",
    category: "seo",
    weight: 1,
    run: ({ hasRobotsTxt }) =>
      hasRobotsTxt
        ? GOOD
        : {
            score: 0,
            problem: {
              severity: "low",
              title: "There is no robots.txt file",
              description:
                "This file tells search engines which pages they may visit and where the sitemap is.",
              recommendation:
                "Add a robots.txt file at the top level of the website, with a line that names the sitemap.",
            },
          },
  },
  {
    id: "sitemap",
    category: "seo",
    weight: 1,
    run: ({ hasSitemap }) =>
      hasSitemap
        ? GOOD
        : {
            score: 0,
            problem: {
              severity: "medium",
              title: "No sitemap was found",
              description:
                "A sitemap lists the pages of a website, so that search engines find new and changed pages sooner.",
              recommendation:
                "Create a sitemap.xml file, which most website systems can do by themselves, and name it in robots.txt.",
            },
          },
  },
];

export const PAGE_CHECKS: PageCheck[] = [
  {
    id: "http-status",
    category: "technical",
    weight: 1,
    run: ({ status }) =>
      status && status < 400
        ? GOOD
        : {
            score: 0,
            problem: {
              severity: "high",
              title: status
                ? `The page answers with error ${status}`
                : "The page does not answer",
              description:
                "The home page links to this page, but visitors and search engines cannot open it.",
              recommendation:
                "Repair the page, redirect it to one that works, or remove the link.",
            },
          },
  },
  {
    id: "title",
    category: "seo",
    weight: 3,
    run: onContent(({ title }) => {
      const { min, max } = TITLE_LENGTH;
      if (!title) {
        return {
          score: 0,
          problem: {
            severity: "high",
            title: "The page has no title",
            description:
              "Search engines show the title as the headline of a result. Without one they invent their own.",
            recommendation: `Add a <title> of ${min} to ${max} characters that says what this page is about.`,
          },
        };
      }
      if (title.length >= min && title.length <= max) return GOOD;
      const isShort = title.length < min;
      return {
        score: 0.5,
        problem: {
          severity: "medium",
          title: `The title is too ${isShort ? "short" : "long"}`,
          description: isShort
            ? `It has ${title.length} characters, which says little about the page.`
            : `It has ${title.length} characters. Search engines cut off the end.`,
          recommendation: `Use ${min} to ${max} characters, with the most important words first.`,
        },
      };
    }),
  },
  {
    id: "meta-description",
    category: "seo",
    weight: 2,
    run: onContent(({ description }) => {
      const { min, max } = DESCRIPTION_LENGTH;
      if (!description) {
        return {
          score: 0,
          problem: {
            severity: "medium",
            title: "The page has no meta description",
            description:
              "Search engines often show this text below the title. Without it they pick a sentence from the page.",
            recommendation: `Add a meta description of ${min} to ${max} characters that gives a reason to open the page.`,
          },
        };
      }
      if (description.length >= min && description.length <= max) return GOOD;
      const isShort = description.length < min;
      return {
        score: 0.5,
        problem: {
          severity: "low",
          title: `The meta description is too ${isShort ? "short" : "long"}`,
          description: `It has ${description.length} characters. ${isShort ? "There is room to say more." : "Search engines cut off the end."}`,
          recommendation: `Use ${min} to ${max} characters.`,
        },
      };
    }),
  },
  {
    id: "main-heading",
    category: "seo",
    weight: 2,
    run: onContent(({ headingLevels }) => {
      const count = headingLevels.filter((level) => level === 1).length;
      if (count === 1) return GOOD;
      return {
        score: count === 0 ? 0 : 0.5,
        problem: {
          severity: count === 0 ? "high" : "low",
          title:
            count === 0
              ? "The page has no main heading"
              : `The page has ${count} main headings`,
          description:
            "The main heading (H1) tells readers and search engines what the page is about.",
          recommendation:
            count === 0
              ? "Add one H1 with the topic of the page."
              : "Keep one H1 for the topic of the page and turn the others into H2.",
        },
      };
    }),
  },
  {
    id: "structured-data",
    category: "seo",
    weight: 1,
    run: onContent(({ hasStructuredData }) =>
      hasStructuredData
        ? GOOD
        : {
            score: 0,
            problem: {
              severity: "low",
              title: "The page has no structured data",
              description:
                "Structured data describes the content in a form that search engines understand, such as an article, a product or a company.",
              recommendation:
                "Add schema.org data as JSON-LD that fits the content of the page.",
            },
          },
    ),
  },
  {
    id: "response-time",
    category: "performance",
    weight: 1,
    run: ({ content, responseTimeMs }) => {
      if (!content || responseTimeMs === undefined) return undefined;
      if (responseTimeMs <= RESPONSE_TIME_MS.good) return GOOD;
      const isSlow = responseTimeMs > RESPONSE_TIME_MS.slow;
      return {
        score: isSlow ? 0 : 0.5,
        problem: {
          severity: isSlow ? "high" : "medium",
          title: `The server answers ${isSlow ? "very slowly" : "slowly"}`,
          description: `It took ${responseTimeMs.toLocaleString("en")} ms until the first part of the page arrived. Nothing can be shown before that.`,
          recommendation: `Aim for less than ${RESPONSE_TIME_MS.good} ms. Cache the page, look for slow database queries, or use a server closer to your visitors.`,
        },
      };
    },
  },
  {
    id: "page-size",
    category: "performance",
    weight: 1,
    run: ({ content, sizeBytes }) => {
      if (!content || sizeBytes === undefined) return undefined;
      if (sizeBytes <= PAGE_BYTES.good) return GOOD;
      const isLarge = sizeBytes > PAGE_BYTES.large;
      const size = `${sizeBytes >= MAX_PAGE_BYTES ? "at least " : ""}${formatKilobytes(sizeBytes)}`;
      return {
        score: isLarge ? 0 : 0.5,
        problem: {
          severity: isLarge ? "high" : "low",
          title: `The HTML of the page is ${isLarge ? "very large" : "large"}`,
          description: `It is ${size}, without images, styles and scripts. Phones need longer to load and read it.`,
          recommendation: `Aim for less than ${formatKilobytes(PAGE_BYTES.good)}. Move styles, scripts and images out of the HTML and split long lists into pages.`,
        },
      };
    },
  },
  {
    id: "image-alt",
    category: "accessibility",
    weight: 2,
    run: onContent(({ imageCount, imagesWithoutAlt }) => {
      if (imageCount === 0) return undefined;
      if (imagesWithoutAlt === 0) return GOOD;
      return {
        score: 1 - imagesWithoutAlt / imageCount,
        problem: {
          severity: imagesWithoutAlt > imageCount / 2 ? "high" : "medium",
          title: "Images have no alternative text",
          description: `${imagesWithoutAlt} of ${imageCount} images have no alt attribute. People who use a screen reader do not learn what they show.`,
          recommendation:
            'Describe each image in its alt attribute. Use an empty one (alt="") for images that are only decoration.',
        },
      };
    }),
  },
  {
    id: "heading-order",
    category: "accessibility",
    weight: 1,
    run: onContent(({ headingLevels }) => {
      if (headingLevels.length === 0) return undefined;
      const skipped = headingLevels.findIndex(
        (level, index) => level > (headingLevels[index - 1] ?? 0) + 1,
      );
      if (skipped === -1) return GOOD;
      const before = headingLevels[skipped - 1];
      return {
        score: 0,
        problem: {
          severity: "medium",
          title: "Heading levels are skipped",
          description: before
            ? `An H${headingLevels[skipped]} follows an H${before}. People who move through a page by its headings miss a step.`
            : `The first heading is an H${headingLevels[skipped]} instead of an H1.`,
          recommendation:
            "Choose headings by their level, not by their size: H1, then H2, then H3.",
        },
      };
    }),
  },
];
