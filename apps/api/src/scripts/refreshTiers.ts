/**
 * Entry point for the scheduled tier refresh. Wire to cron / a scheduled task:
 *   node dist/scripts/refreshTiers.js
 */
import 'dotenv/config';

import { connectDb, disconnectDb } from '../db';
import { refreshAllTiers } from '../jobs/tierRefresh';

async function main(): Promise<void> {
  await connectDb();
  const summary = await refreshAllTiers();

  console.log(
    `tier refresh: scanned=${summary.scanned} changed=${summary.changed} failed=${summary.failed}`,
  );
  for (const change of summary.changes) {
    console.log(`  ${change.creatorId}: ${change.previousTier} -> ${change.tier}`);
  }

  await disconnectDb();
  process.exit(summary.failed > 0 ? 1 : 0);
}

main().catch(async (err) => {
  console.error(err);
  await disconnectDb();
  process.exit(1);
});
