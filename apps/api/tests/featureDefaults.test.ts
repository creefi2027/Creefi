import { describe, expect, it } from 'vitest';
import { features } from '../src/config/features';

/**
 * The defaults ARE the founder's decisions of 2026-12-11 (docs/DECISIONS.md):
 * an environment that sets nothing must run the adopted rules.
 */
describe('feature defaults — founder decisions 2026-12-11', () => {
  const f = features({} as NodeJS.ProcessEnv);

  it('Q3: protected credits on (lock on send, charge on accept)', () => {
    expect(f.protectedCredits).toBe(true);
  });
  it('Q4: auto-share off and escrow off at launch', () => {
    expect(f.autoShare).toBe(false);
    expect(f.escrow).toBe(false);
  });
  it('keeps the 72 h response window', () => {
    expect(f.responseWindowHours).toBe(72);
  });
});
