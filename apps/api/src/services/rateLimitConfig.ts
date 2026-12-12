import { env } from '../config/env';
import { RateLimitConfig, type RateLimitConfigDoc } from '../models/RateLimitConfig';

/**
 * The live limit. Created from the env seed on first read; after that the
 * document is the only source (Section 6.6). Upsert rather than create so two
 * first requests racing each other cannot both insert.
 */
export async function getRateLimitConfig(): Promise<RateLimitConfigDoc> {
  const existing = await RateLimitConfig.findOne({ key: 'singleton' });
  if (existing) return existing;

  const doc = await RateLimitConfig.findOneAndUpdate(
    { key: 'singleton' },
    {
      $setOnInsert: {
        key: 'singleton',
        proposalWindowMinutes: Math.max(1, Math.round(env().PROPOSAL_RATE_LIMIT_WINDOW_MS / 60_000)),
        proposalMaxPerWindow: env().PROPOSAL_RATE_LIMIT_MAX,
      },
    },
    { upsert: true, new: true },
  );
  return doc!;
}

export const rateLimitView = (c: RateLimitConfigDoc) => ({
  proposalWindowMinutes: c.proposalWindowMinutes,
  proposalMaxPerWindow: c.proposalMaxPerWindow,
  updatedAt: c.updatedAt?.toISOString() ?? null,
});
