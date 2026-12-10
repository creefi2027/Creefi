/**
 * The web app's view of the API contract.
 *
 * Mirrors PublicCreator in packages/shared-types. It is restated here rather
 * than imported because the web app is a separate build and importing the API's
 * Zod runtime into the browser bundle would ship server validation code to
 * every visitor for no benefit.
 *
 * `contact` is nullable by construction — CLAUDE.md Section 2. A component that
 * forgets to check gets a type error, not an undefined render.
 */
export type Tier = "nano" | "micro" | "mid" | "macro" | "mega";

export interface PublicCreator {
  id: string;
  displayName: string;
  bio: string;
  categories: string[];
  tier: Tier;
  followerCount: number;
  engagementRate: number;
  barterOpen: boolean;
  verifiedBadge: boolean;
  portfolioUrls: string[];
  city?: string;
  platforms: string[];
  contact: { phone?: string; email?: string; handle?: string } | null;
}

export interface PublicCreatorList {
  creators: PublicCreator[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
