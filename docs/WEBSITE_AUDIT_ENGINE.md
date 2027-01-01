# Website audit engine

**Status: built.** The code is in `backend/src/modules/audits/engine`, and `tests/scoring.test.ts` fixes the rules below.

## Before a website is saved

`website-reachability.ts` opens the address once, for at most 15 seconds and with the rules of an audit. An unknown domain, a private address, an invalid certificate, no answer, 404 and 410 are refused with the reason. Any other answer shows that the website exists.

## Stages

1. **Validate** the URL and its addresses. Rules are in [SECURITY.md](../SECURITY.md#ssrf).
2. **Read** `robots.txt`.
3. **Crawl** the homepage and up to five internal pages, one after another, and look for the sitemap.
4. **Check** each page with small, pure functions that take parsed HTML and return findings.
5. **Score** the findings and save the report.

## Crawl limits

| Limit | Value |
| --- | --- |
| Pages | 6 including the homepage |
| Scope | Same hostname, treating `www` as equal |
| Request timeout | 10 seconds |
| Redirects | 5, each destination checked again |
| Response size | 2 MB after decompression. The rest is not read |
| Whole audit | 2 minutes, in a process of its own with 256 MB of memory. A page that keeps the processor busy for longer ends the audit, see [SECURITY.md](../SECURITY.md#pages-that-attack-the-parser) |

Text is read in the encoding that the server or the page names, and as UTF-8 otherwise. URLs are normalised before comparison, so fragments, trailing slashes and tracking parameters do not produce duplicates. Links are taken only from the homepage, which makes endless crawling impossible. The crawler identifies itself as `FlowPilotBot` and obeys `robots.txt`; a disallowed homepage is reported as a clear failure. Without a `robots.txt` everything is allowed; if the server fails to answer for it, the audit is tried later (RFC 9309). An inaccessible internal page becomes an issue and does not stop the audit.

## Checks and weights

| Category | Weight | Check | Part | Full points | Half | None |
| --- | --- | --- | --- | --- | --- | --- |
| SEO | 40 | Title | 3 | 10 to 60 characters | Other length | Missing |
| | | Meta description | 2 | 50 to 160 characters | Other length | Missing |
| | | Main heading | 2 | One H1 | Several | None |
| | | Structured data | 1 | schema.org data | | None |
| | | Internal links | 1 | 3 or more on the homepage | 1 or 2 | None |
| | | `robots.txt`, sitemap | 1 each | Found | | Not found |
| Performance | 20 | Response time | 1 | Up to 800 ms | Up to 1,800 ms | Slower |
| | | HTML size | 1 | Up to 150 KB | Up to 500 KB | Larger |
| Accessibility | 20 | Images with `alt` | 2 | By share of the images | | |
| | | Heading order | 1 | No level skipped | | A level skipped |
| Technical | 20 | HTTPS | 1 | The homepage ends on HTTPS | | It does not |
| | | HTTP status | 1 | The page opens | | Error or no answer |

Response time is measured until the first byte and includes the connection.

## Scoring

- Each check returns a value from 0 to 1. Page-level checks are averaged over the crawled pages.
- A category score is the weighted average of its checks, times 100.
- The overall score is the weighted average of the categories, rounded.
- A check that cannot run, such as `alt` texts on a page without images, is left out of the average rather than counted as a failure.
- Reports store `scoringVersion`, so old scores stay explainable when rules change.

Each issue records its check, category, severity (`critical`, `high`, `medium`, `low`), description, affected URL and recommended improvement.

## What this does not measure

The engine reads HTML and does not run a browser. Response time and page size are **not** Core Web Vitals, and the accessibility checks are not a WCAG audit. The report page says so next to the scores. PageSpeed Insights is an optional later addition and would be shown separately.
