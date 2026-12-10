/**
 * Directory constants: the PRD taxonomies the UI renders labels from.
 *
 * Creator records are no longer defined here — they come from GET /api/creators
 * (Sprint 2). The API contract lives in lib/apiTypes.ts.
 *
 * IMPORTANT — CLAUDE.md Section 2. Nothing resembling a contact detail belongs
 * in this file. It is imported by client components on public routes, so any
 * value declared here is downloadable by anyone who opens the directory.
 *
 * Category slugs match the PRD Section 6.2 taxonomy exactly. Labels for display
 * come from CATEGORY_LABELS below, never stored on the record.
 */

export type Tier = "nano" | "micro" | "mid" | "macro" | "mega";

/** PRD Section 6.2 — the closed category set. */
export const CATEGORY_LABELS: Record<string, string> = {
  "food-restaurants": "Food & restaurants",
  "fashion-beauty": "Fashion & beauty",
  travel: "Travel",
  "fitness-health": "Fitness & health",
  "tech-gadgets": "Tech & gadgets",
  finance: "Finance",
  "comedy-entertainment": "Comedy & entertainment",
  gaming: "Gaming",
  "parenting-family": "Parenting & family",
  education: "Education",
  "regional-vernacular": "Regional / vernacular",
  "b2b-professional": "B2B / professional",
};

export const CATEGORY_SLUGS = Object.keys(CATEGORY_LABELS);

/** PRD Section 6.2 — a creator may select at most three. */
export const MAX_CATEGORIES = 3;

export const categoryLabel = (slug: string): string => CATEGORY_LABELS[slug] ?? slug;

export const TIER_LABELS: Record<Tier, string> = {
  nano: "Nano",
  micro: "Micro",
  mid: "Mid",
  macro: "Macro",
  mega: "Mega",
};

/** PRD Section 6.1 — shown on the directory so brands can read the bands. */
export const TIER_RANGES: Record<Tier, string> = {
  nano: "1K – 10K",
  micro: "10K – 100K",
  mid: "100K – 500K",
  macro: "500K – 1M",
  mega: "1M+",
};
