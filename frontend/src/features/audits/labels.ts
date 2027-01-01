import type { BadgeProps } from "@/components/ui/badge";
import type { Category, Severity } from "./audits.service";

export const CATEGORY_LABELS: Record<Category, string> = {
  seo: "SEO",
  performance: "Performance",
  accessibility: "Accessibility",
  technical: "Technical",
};

export const SEVERITY_BADGES: Record<
  Severity,
  { label: string; variant: BadgeProps["variant"] }
> = {
  critical: { label: "Critical", variant: "danger" },
  high: { label: "High", variant: "danger" },
  medium: { label: "Medium", variant: "warning" },
  low: { label: "Low", variant: "neutral" },
};

const CHECK_LABELS: Record<string, string> = {
  https: "HTTPS",
  "http-status": "Pages open",
  title: "Page title",
  "meta-description": "Meta description",
  "main-heading": "Main heading",
  "internal-links": "Links on the home page",
  "robots-txt": "robots.txt",
  sitemap: "Sitemap",
  "structured-data": "Structured data",
  "response-time": "Response time",
  "page-size": "HTML size",
  "image-alt": "Image descriptions",
  "heading-order": "Heading order",
};

/** A check that was added to the API later is shown with its id. */
export const getCheckLabel = (id: string): string => CHECK_LABELS[id] ?? id;
