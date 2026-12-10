import { CreatorProfile } from '../models/CreatorProfile';
import { syncCreatorTier, type TierSyncResult } from '../services/tierCalculator';

/**
 * Scheduled tier refresh — CLAUDE.md Section 6.1.
 *
 * "Runs on every OAuth follower-count sync (scheduled job, not on every profile
 * read)." Recomputing on read would put a provider round-trip in the path of
 * every directory query; this walks profiles in batches instead.
 *
 * Sprint 2 recomputes tier from the follower counts already stored. Re-polling
 * the providers for fresh counts needs stored refresh tokens, which arrive with
 * the full OAuth token lifecycle — deliberately not invented here.
 */
export interface TierRefreshSummary {
  scanned: number;
  changed: number;
  failed: number;
  changes: TierSyncResult[];
}

export async function refreshAllTiers(batchSize = 100): Promise<TierRefreshSummary> {
  const summary: TierRefreshSummary = { scanned: 0, changed: 0, failed: 0, changes: [] };

  const cursor = CreatorProfile.find({}).select('_id').batchSize(batchSize).cursor();

  for await (const doc of cursor) {
    summary.scanned += 1;
    try {
      const result = await syncCreatorTier(doc.id);
      if (result.changed) {
        summary.changed += 1;
        summary.changes.push(result);
      }
    } catch (err) {
      // One bad profile must not abort the sweep for everyone else.
      summary.failed += 1;
      // eslint-disable-next-line no-console -- job output is the operator's only signal
      console.error(`[tierRefresh] ${doc.id} failed:`, err);
    }
  }

  return summary;
}
