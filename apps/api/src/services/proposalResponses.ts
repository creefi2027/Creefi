/**
 * Proposal responses now live in proposalLifecycle.ts, which handles both the
 * V1 path (no reservation, no deadline) and protected credits (ADR-0002).
 * Re-exported so existing imports keep working.
 */
export { acceptProposal, declineProposal, type AcceptResult } from './proposalLifecycle';
