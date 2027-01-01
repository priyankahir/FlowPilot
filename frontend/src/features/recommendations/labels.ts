import { CATEGORY_LABELS } from "@/features/audits/labels";
import type { Fix, Recommendation } from "./recommendations.service";

export const EFFORT_LABELS: Record<Recommendation["effort"], string> = {
  small: "Takes minutes",
  medium: "Takes hours",
  large: "Takes days",
};

export const FIX_LABELS: Record<Fix["kind"], string> = {
  title: "Page title",
  "meta-description": "Meta description",
  "main-heading": "Main heading",
  "image-alt": "Image description",
  "structured-data": "Structured data",
  "robots-txt": "robots.txt",
  html: "HTML",
};

const CODE_KINDS: Fix["kind"][] = ["structured-data", "robots-txt", "html"];
export const isCode = ({ kind }: Pick<Fix, "kind">): boolean =>
  CODE_KINDS.includes(kind);

export const getCategoryLabel = (
  category: Recommendation["category"],
): string => (category === "content" ? "Content" : CATEGORY_LABELS[category]);

export const formatPoints = (points: number): string =>
  `+${points} ${points === 1 ? "point" : "points"}`;
