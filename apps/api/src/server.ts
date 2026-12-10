// Must run before anything reads process.env — env() caches on first call.
import 'dotenv/config';

import { createApp } from './app';
import { env, loadEnv } from './config/env';
import { connectDb, disconnectDb } from './db';
import { features } from './config/features';
import { startExpiryWorker } from './jobs/expireProposals';

/**
 * Boot order matters: validate the environment first so a misconfigured deploy
 * dies immediately with a readable message rather than after opening a port
 * (CLAUDE.md Rule 9).
 */
async function main(): Promise<void> {
  try {
    loadEnv();
    // Fail fast on malformed flags too.
    const f = features();
    console.log(`feature flags: ${JSON.stringify(f)}`);
  } catch (err) {
    console.error(`\n${(err as Error).message}\n`);
    process.exit(1);
  }

  const config = env();

  await connectDb();

  const stopExpiry = startExpiryWorker();

  const server = createApp().listen(config.PORT, () => {
    console.log(`creefi-api listening on :${config.PORT} [${config.NODE_ENV}]`);
  });

  const shutdown = (signal: string) => {
    console.log(`${signal} received, shutting down`);
    stopExpiry();
    server.close(() => {
      void disconnectDb().finally(() => process.exit(0));
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

void main();
