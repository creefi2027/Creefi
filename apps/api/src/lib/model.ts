import mongoose, { type Model, type Schema } from 'mongoose';

/**
 * Idempotent model registration.
 *
 * mongoose.model() throws OverwriteModelError if the same name is registered
 * twice in one process. That happens whenever a module graph is evaluated more
 * than once — the test runner sharing a process across files, or a dev server
 * hot-reloading. Returning the already-compiled model keeps both working
 * without weakening anything: the schema is still declared exactly once.
 */
export function registerModel<T>(name: string, schema: Schema<T>): Model<T> {
  const existing = mongoose.models[name] as Model<T> | undefined;
  return existing ?? mongoose.model<T>(name, schema);
}
