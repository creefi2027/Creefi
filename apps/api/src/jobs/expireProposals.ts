import { expireDueProposals } from '../services/proposalLifecycle';
import { lapseDueSubscriptions } from '../services/subscriptions';

/**
 * Expiry worker — ADR-0002. Runs in-process on an interval (single-server
 * pilot). Correctness does not depend on it: accept/counter already refuse a
 * proposal past its DB-time deadline, so a late or stopped worker only delays
 * the brand getting its reserved credit back. Safe on multiple instances —
 * every expiry is a status-guarded transaction.
 */
export function startExpiryWorker(intervalMs = 60_000): () => void {
  // Runs regardless of FEATURE_PROTECTED_CREDITS: it only touches proposals
  // that carry a deadline, and after a rollback those still hold reserved
  // credit that must come back to brands (finance review #2).
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      let batch;
      do {
        batch = await expireDueProposals(100);
        if (batch.expired || batch.failed) {
          // eslint-disable-next-line no-console -- operator signal
          console.log(`[expiry] released ${batch.expired}, failed ${batch.failed}`);
        }
        // Continue only while full batches are making progress.
      } while (batch.scanned === 100 && batch.expired > 0);

      // Prepaid plans lapse at renewsAt; nothing charges a brand automatically.
      const lapsed = await lapseDueSubscriptions();
      if (lapsed) {
        // eslint-disable-next-line no-console -- operator signal
        console.log(`[expiry] subscriptions lapsed: ${lapsed}`);
      }
    } catch (err) {
      // eslint-disable-next-line no-console -- operator signal
      console.error('[expiry] sweep failed:', err);
    } finally {
      running = false;
    }
  };

  const handle = setInterval(() => void tick(), intervalMs);
  handle.unref();
  void tick();
  return () => clearInterval(handle);
}
