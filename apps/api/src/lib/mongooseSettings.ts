import mongoose from 'mongoose';

/**
 * Global Mongoose settings, in one place so the test suite runs under exactly
 * the same rules as the server. Keeping them inline in db.ts meant tests — which
 * connect directly — silently ran without them, and a query that fails in
 * production passed in CI.
 */
export function applyMongooseSettings(): void {
  mongoose.set('strictQuery', true);

  /*
   * Rejects operator objects ($ne, $gt, $regex, ...) arriving inside a filter
   * from user input. Every deliberate operator use must therefore be expressed
   * in a form sanitizeFilter does not rewrite — a RegExp instance rather than
   * a { $regex } object, for example.
   */
  mongoose.set('sanitizeFilter', true);
}
