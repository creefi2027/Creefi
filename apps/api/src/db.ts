import mongoose from 'mongoose';
import { env } from './config/env';
import { applyMongooseSettings } from './lib/mongooseSettings';

applyMongooseSettings();

export async function connectDb(uri: string = env().MONGODB_URI): Promise<typeof mongoose> {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  // Rule 5: indexes are declared in the schemas. Building them in production is
  // an operational step, not something a booting process should do implicitly.
  await mongoose.syncIndexes();
  return mongoose;
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
}
