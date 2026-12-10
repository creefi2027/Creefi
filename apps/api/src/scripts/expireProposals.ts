import 'dotenv/config';
import { connectDb, disconnectDb } from '../db';
import { expireDueProposals } from '../services/proposalLifecycle';
import { reconcileCredits } from '../services/creditReconciliation';

/** One-off sweep + reconciliation, for cron or manual runs. */
async function main(): Promise<void> {
  await connectDb();
  let total = 0;
  let failed = 0;
  let batch;
  do {
    batch = await expireDueProposals(100);
    total += batch.expired;
    failed += batch.failed;
  } while (batch.scanned === 100 && batch.expired > 0);
  const report = await reconcileCredits();
  console.log(JSON.stringify({ expired: total, failed, reconciliation: report }, null, 2));
  await disconnectDb();
  process.exit(report.ok && failed === 0 ? 0 : 2);
}

void main();
