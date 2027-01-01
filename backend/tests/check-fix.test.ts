import { describe, expect, it } from "vitest";
import type { DetailedReport } from "../src/modules/audits/audit.service.js";
import { checkFix } from "../src/modules/recommendations/check-fix.js";
import type { Fix } from "../src/modules/recommendations/recommendation.model.js";

const page = "https://a.com/";
const report = {
  pages: [{ url: page, title: "Shoes" }],
  pageSummaries: [{ url: page, headings: [{ level: 1, text: "Our shoes" }] }],
} as unknown as DetailedReport;
const check = (kind: Fix["kind"], text: string) =>
  checkFix({ page, kind, text }, report);
const fixOf = (kind: Fix["kind"], text: string) => {
  const result = check(kind, text);
  return "fix" in result ? result.fix : result.problem;
};

it("puts the new text next to the one the audit has read", () => {
  expect(fixOf("title", "<title>Handmade shoes\n from Jaipur</title>")).toEqual(
    {
      page,
      kind: "title",
      before: "Shoes",
      after: "Handmade shoes from Jaipur",
    },
  );
  expect(fixOf("main-heading", "Shoes for life")).toMatchObject({
    before: "Our shoes",
  });
});

it.each<[Fix["kind"], string, RegExp]>([
  ["title", "x".repeat(61), /has 61 characters instead of 10 to 60/],
  ["meta-description", "Good shoes", /has 10 characters instead of 50 to 160/],
  ["title", "Shoes from [your city]", /placeholder/],
  ["main-heading", "Our shoes", /same as the current/],
  ["structured-data", '{"@context": "https://schema.org"', /not valid JSON-LD/],
  [
    "structured-data",
    '{"@context": "https://schema.org"}',
    /not valid JSON-LD/,
  ],
  ["robots-txt", "User-agent: *\nDisallow: /", /hide the whole website/],
  ["robots-txt", "Create a file named robots.txt", /not a valid robots.txt/],
  ["html", "Change the first H3 to an H2", /not HTML/],
])("refuses a %s such as %j", (kind, text, reason) => {
  expect(fixOf(kind, text)).toMatch(reason);
});

it("refuses a text for a page that was not audited", () => {
  const text = "Handmade shoes from Jaipur";
  expect(
    checkFix({ page: "https://b.com/", kind: "title", text }, report),
  ).toMatchObject({
    problem: expect.stringMatching(/not in the report/) as string,
  });
});

describe("structured data", () => {
  it("becomes tidy code that cannot end its own script element", () => {
    const code = fixOf(
      "structured-data",
      '{"@context":"https://schema.org","@type":"Store","name":"</script><b>"}',
    );
    expect(code).toMatchObject({
      after: expect.stringContaining('  "@type": "Store"') as string,
    });
    const { after } = code as Fix;
    expect(after.match(/<\/script>/g)).toHaveLength(1);
  });
});
