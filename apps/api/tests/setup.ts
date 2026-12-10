import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { applyMongooseSettings } from '../src/lib/mongooseSettings';

// Same global Mongoose rules the server runs under. Without this the suite
// would pass queries that fail in production (sanitizeFilter, strictQuery).
applyMongooseSettings();

/**
 * A replica set rather than a standalone server: MongoDB only offers
 * multi-document transactions on a replica set, and the credit-deduction path
 * (Rule 11) is defined by its transaction.
 */
let replSet: MongoMemoryReplSet | undefined;

/** Set before any module reads env() — the config module caches on first call. */
export function stubEnv(): void {
  // Suites share one process (singleFork): start every suite from the adopted
  // flag defaults rather than whatever the previous suite left behind.
  for (const k of [
    'FEATURE_PROTECTED_CREDITS',
    'FEATURE_AUTO_SHARE',
    'FEATURE_ESCROW',
    'FEATURE_CREATOR_OUTREACH',
    'PROPOSAL_RESPONSE_WINDOW_HOURS',
  ]) {
    delete process.env[k];
  }
  process.env.NODE_ENV = 'development';
  process.env.PORT = '4010';
  process.env.JWT_SECRET = 'test-secret-value-that-is-definitely-long-enough';
  process.env.JWT_EXPIRES_IN = '1h';
  process.env.RAZORPAY_KEY_ID = 'rzp_test_key';
  process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret';
  process.env.RAZORPAY_WEBHOOK_SECRET = 'rzp_test_webhook_secret';
  process.env.INSTAGRAM_CLIENT_ID = 'ig_client';
  process.env.INSTAGRAM_CLIENT_SECRET = 'ig_secret';
  process.env.YOUTUBE_DATA_API_KEY = 'yt_key';
  process.env.NEXT_PUBLIC_API_URL = 'http://localhost:3000';
  process.env.CORS_ORIGINS = 'http://localhost:3000';
  process.env.PROPOSAL_RATE_LIMIT_WINDOW_MS = '3600000';
  process.env.PROPOSAL_RATE_LIMIT_MAX = '30';
}

export async function startTestDb(): Promise<string> {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
  const uri = replSet.getUri();
  process.env.MONGODB_URI = uri;
  await mongoose.connect(uri);
  await mongoose.syncIndexes();
  return uri;
}

export async function stopTestDb(): Promise<void> {
  await mongoose.disconnect();
  await replSet?.stop();
}

export async function clearDb(): Promise<void> {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
}

/**
 * Pin the pre-2026-12-11 (V1) rule set. The adopted defaults are protected
 * credits on, auto-share off, escrow off (docs/DECISIONS.md, Q3/Q4); the old
 * behaviour survives only as rollback switches, and the suites that cover those
 * paths call this so they keep testing them explicitly.
 */
export function useLegacyV1Flags(): void {
  process.env.FEATURE_PROTECTED_CREDITS = 'false';
  process.env.FEATURE_AUTO_SHARE = 'true';
  process.env.FEATURE_ESCROW = 'true';
  process.env.FEATURE_CREATOR_OUTREACH = 'true';
}
