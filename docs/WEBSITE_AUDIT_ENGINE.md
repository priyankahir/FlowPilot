# Website audit engine

**Status: design for Phase 4.** Weights are a starting point and will be fixed by tests.

## Stages

1. **Validate** the URL and its addresses. Rules are in [SECURITY.md](../SECURITY.md#ssrf).
2. **Fetch** `robots.txt` and the sitemap.
3. **Crawl** the homepage and up to five internal pages.
4. **Check** each page with small, pure functions that take parsed HTML and return findings.
5. **Score** the findings and save the report.

## Crawl limits

| Limit | Value |
| --- | --- |
| Pages | 6 including the homepage |
| Scope | Same hostname, treating `www` as equal |
| Request timeout | 10 seconds |
| Redirects | 5, each destination checked again |
| Response size | 2 MB |
| Whole audit | 2 minutes |

URLs are normalised before comparison, so fragments, trailing slashes and tracking parameters do not produce duplicates. Links are taken only from the homepage, which makes endless crawling impossible. The crawler identifies itself as `FlowPilotBot` and obeys `robots.txt`; a disallowed homepage is reported as a clear failure. An inaccessible internal page becomes an issue and does not stop the audit.

## Checks and weights

| Category | Weight | Checks |
| --- | --- | --- |
| SEO | 40 | Title, meta description, H1 and heading order, internal links, `robots.txt`, `sitemap.xml`, structured data |
| Performance | 20 | Server response time, HTML size |
| Accessibility | 20 | Image `alt` attributes, heading order |
| Technical | 20 | HTTPS, HTTP status |

## Scoring

- Each check returns a value from 0 to 1. Page-level checks are averaged over the crawled pages.
- A category score is the weighted average of its checks, times 100.
- The overall score is the weighted average of the categories, rounded.
- A check that cannot run is left out of the average rather than counted as a failure.
- Reports store `scoringVersion`, so old scores stay explainable when rules change.

Each issue records its check, category, severity (`critical`, `high`, `medium`, `low`), description, affected URL and recommended improvement.

## What this does not measure

The engine reads HTML and does not run a browser. Response time and page size are **not** Core Web Vitals, and the accessibility checks are not a WCAG audit. The interface will say so. PageSpeed Insights is an optional later addition and would be shown separately.
