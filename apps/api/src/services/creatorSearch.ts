import mongoose from 'mongoose';
import type { CreatorSearchInput, PublicCreatorList } from '@creefi/shared-types';
import { PUBLIC_CREATOR_FIELDS } from '../models/CreatorProfile';
import { CreatorProfile } from '../models/CreatorProfile';
import { toPublicCreator } from './contactVisibility';
import { boostScoreStage, getBoostConfig } from './boostRanker';

type SortSpec = Record<string, 1 | -1>;

/**
 * Explicit sort orders. 'relevance' is not here: since Sprint 6 it is the
 * weighted boost score (Section 6.2), computed from the live BoostConfig and
 * applied in the aggregation below.
 */
const SORTS: Record<string, SortSpec> = {
  followers: { followerCount: -1 },
  engagement: { engagementRate: -1 },
  newest: { createdAt: -1 },
};

const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function buildCreatorFilter(input: CreatorSearchInput): Record<string, unknown> {
  // A deleted account is never listed (DPDP erasure).
  const filter: Record<string, unknown> = { deletedAt: mongoose.trusted({ $exists: false }) };

  if (input.tier) filter.tier = input.tier;
  if (input.category) filter.categories = input.category;
  if (input.barterOpen !== undefined) filter.barterOpen = input.barterOpen;
  if (input.verifiedOnly) filter.verifiedBadge = true;

  /*
   * RegExp instances, not { $regex } objects. sanitizeFilter (see
   * lib/mongooseSettings) rewrites any $-prefixed operator object reached from
   * user input into a literal comparison, which would turn this search into a
   * string equality check against the operator itself.
   *
   * Metacharacters are escaped first: an unescaped user string would let a
   * crafted query burn CPU on a pathological pattern.
   */
  if (input.city) {
    filter.city = new RegExp(`^${escapeRegex(input.city)}`, 'i');
  }

  if (input.q) {
    const rx = new RegExp(escapeRegex(input.q), 'i');
    // Never search across a gated field. displayName, bio and city only.
    filter.$or = [{ displayName: rx }, { bio: rx }, { city: rx }];
  }

  return filter;
}

/**
 * The public directory query.
 *
 * Every document is loaded through PUBLIC_CREATOR_FIELDS, so contact values are
 * excluded by the query itself rather than removed afterwards (Section 2). The
 * returned objects always carry `contact: null`; only a per-creator reveal
 * lookup can change that, and this endpoint never performs one — a directory
 * listing is not a place where contact can be granted.
 */
export async function searchPublicCreators(input: CreatorSearchInput): Promise<PublicCreatorList> {
  const filter = buildCreatorFilter(input);
  const skip = (input.page - 1) * input.limit;
  const explicitSort = SORTS[input.sort];

  const total = await CreatorProfile.countDocuments(filter);

  let docs;

  if (explicitSort) {
    docs = await CreatorProfile.find(filter)
      .select(PUBLIC_CREATOR_FIELDS)
      .sort(explicitSort)
      .skip(skip)
      .limit(input.limit);
  } else {
    /*
     * Boost-ranked relevance. Scored inside MongoDB so sort and pagination
     * agree across pages: ranking one page in application code would order that
     * page only, and page 2 would overlap page 1.
     *
     * The projection is still the Section 2 allowlist — an aggregation is just
     * another query, and gated fields must not appear in one either.
     */
    const config = await getBoostConfig();
    const projection = Object.fromEntries(
      PUBLIC_CREATOR_FIELDS.split(' ').map((field) => [field, 1]),
    );

    const ranked = await CreatorProfile.aggregate([
      { $match: filter },
      boostScoreStage(config),
      { $sort: { boostScore: -1, followerCount: -1, _id: 1 } },
      { $skip: skip },
      { $limit: input.limit },
      { $project: projection },
    ]);

    docs = ranked.map((raw) => CreatorProfile.hydrate(raw));
  }

  return {
    creators: docs.map((doc) => toPublicCreator(doc)),
    page: input.page,
    limit: input.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / input.limit)),
  };
}
