import { describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env';

/** Rule 9 — the API must crash on startup, never silently default a secret. */

const valid = {
  NODE_ENV: 'development',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/creefi',
  JWT_SECRET: 'a-secret-that-is-at-least-thirty-two-chars',
  RAZORPAY_KEY_ID: 'rzp_id',
  RAZORPAY_KEY_SECRET: 'rzp_secret',
  RAZORPAY_WEBHOOK_SECRET: 'rzp_webhook_secret',
  INSTAGRAM_CLIENT_ID: 'ig_id',
  INSTAGRAM_CLIENT_SECRET: 'ig_secret',
  YOUTUBE_DATA_API_KEY: 'yt_key',
  NEXT_PUBLIC_API_URL: 'http://localhost:4000',
} satisfies NodeJS.ProcessEnv;

describe('loadEnv', () => {
  it('accepts a complete environment', () => {
    const env = loadEnv({ ...valid });
    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(4000);
  });

  it.each(Object.keys(valid))('throws when %s is missing', (key) => {
    const partial = { ...valid } as Record<string, string | undefined>;
    delete partial[key];
    expect(() => loadEnv(partial)).toThrow(/Invalid environment configuration/);
  });

  it('names the offending variable in the message', () => {
    const partial = { ...valid, JWT_SECRET: undefined } as Record<string, string | undefined>;
    expect(() => loadEnv(partial)).toThrow(/JWT_SECRET/);
  });

  it('rejects a JWT_SECRET shorter than 32 characters', () => {
    expect(() => loadEnv({ ...valid, JWT_SECRET: 'too-short' })).toThrow(/JWT_SECRET/);
  });

  it('rejects a MONGODB_URI that is not a mongo connection string', () => {
    expect(() => loadEnv({ ...valid, MONGODB_URI: 'postgres://localhost/creefi' })).toThrow(
      /MONGODB_URI/,
    );
  });

  it('rejects an unknown NODE_ENV', () => {
    expect(() => loadEnv({ ...valid, NODE_ENV: 'qa' })).toThrow(/NODE_ENV/);
  });

  it('refuses ADMIN_SEED_EMAIL in production', () => {
    expect(() =>
      loadEnv({ ...valid, NODE_ENV: 'production', ADMIN_SEED_EMAIL: 'admin@creefi.in' }),
    ).toThrow(/ADMIN_SEED_EMAIL/);
  });

  it('allows ADMIN_SEED_EMAIL outside production', () => {
    const env = loadEnv({ ...valid, NODE_ENV: 'staging', ADMIN_SEED_EMAIL: 'admin@creefi.in' });
    expect(env.ADMIN_SEED_EMAIL).toBe('admin@creefi.in');
  });

  it('never invents a value for a missing secret', () => {
    const partial = { ...valid, RAZORPAY_KEY_SECRET: '' };
    expect(() => loadEnv(partial)).toThrow();
  });
});
