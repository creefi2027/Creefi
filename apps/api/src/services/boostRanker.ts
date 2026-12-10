import type { Tier } from '@creefi/shared-types';
import { DEFAULT_BOOST_WEIGHTS, DEFAULT_TIER_WEIGHTS } from '@creefi/shared-types';
import type { PipelineStage } from 'mongoose';
import { BoostConfig, type BoostConfigDoc } from '../models/BoostConfig';

/**
 * Small-creator boost — CLAUDE.md Section 6.2, PRD 6.6.
 *
 *   score = tierWeight[tier]
 *         × (engagementWeight × engagement
 *          + responseWeight   × responseScore
 *          + dealRateWeight   × dealCompletionRate)
 *
 * Weights come from the admin-editable BoostConfig singleton. They are never
 * hardcoded into the ranking query — that is the whole point of the document
 * existing, and a copy in the query would silently outrank the admin's edits.
 */

/** Engagement is stored as a percentage; the other two factors are already 0–1. */
const ENGAGEMENT_CEILING = 20;

export const normaliseEngagement = (ratePercent: number): number =>
  Math.min(Math.max(ratePercent, 0) / ENGAGEMENT_CEILING, 1);

export interface RankableCreator {
  tier: Tier;
  engagementRate: number;
  responseScore: number;
  dealCompletionRate: number;
}

export function scoreCreator(creator: RankableCreator, config: BoostConfigDoc): number {
  const tierWeight = config.tierWeights[creator.tier] ?? 1;

  const quality =
    config.engagementWeight * normaliseEngagement(creator.engagementRate) +
    config.responseWeight * creator.responseScore +
    config.dealRateWeight * creator.dealCompletionRate;

  return tierWeight * quality;
}

/**
 * Reads the singleton, creating it with the PRD's seed weights on first call.
 * A missing config must not silently rank everything equally — it would look
 * like the boost was working while doing nothing at all.
 */
export async function getBoostConfig(): Promise<BoostConfigDoc> {
  const existing = await BoostConfig.findOne({ key: 'singleton' });
  if (existing) return existing;

  return BoostConfig.create({
    key: 'singleton',
    tierWeights: DEFAULT_TIER_WEIGHTS,
    ...DEFAULT_BOOST_WEIGHTS,
  });
}

/**
 * The `$addFields` stage that computes the score inside MongoDB.
 *
 * Built from the live config on each search rather than scored in Node, so
 * sorting and pagination stay correct across pages — ranking a single page in
 * application code would order that page only, and page 2 would overlap page 1.
 */
export function boostScoreStage(config: BoostConfigDoc): PipelineStage {
  const tierBranches = (Object.keys(config.tierWeights) as Tier[]).map((tier) => ({
    case: { $eq: ['$tier', tier] },
    then: config.tierWeights[tier],
  }));

  return {
    $addFields: {
      boostScore: {
        $multiply: [
          { $switch: { branches: tierBranches, default: 1 } },
          {
            $add: [
              {
                $multiply: [
                  config.engagementWeight,
                  {
                    $min: [
                      { $divide: [{ $max: ['$engagementRate', 0] }, ENGAGEMENT_CEILING] },
                      1,
                    ],
                  },
                ],
              },
              { $multiply: [config.responseWeight, { $ifNull: ['$responseScore', 0] }] },
              { $multiply: [config.dealRateWeight, { $ifNull: ['$dealCompletionRate', 0] }] },
            ],
          },
        ],
      },
    },
  };
}
