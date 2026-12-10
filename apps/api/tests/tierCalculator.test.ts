import { describe, expect, it } from 'vitest';
import { calculateTier } from '@creefi/shared-types';
import { totalFollowers } from '../src/services/tierCalculator';

/** CLAUDE.md Section 6.1, cross-checked against PRD 6.1. */
describe('calculateTier', () => {
  it.each([
    [0, 'nano'],
    [999, 'nano'],
    [9_999, 'nano'],
    [10_000, 'micro'],
    [99_999, 'micro'],
    [100_000, 'mid'],
    [499_999, 'mid'],
    [500_000, 'macro'],
    [999_999, 'macro'],
    [1_000_000, 'mega'],
    [24_000_000, 'mega'],
  ])('maps %i followers to %s', (count, tier) => {
    expect(calculateTier(count)).toBe(tier);
  });

  it('places every boundary on the lower tier, exclusive at the top', () => {
    // The band is [floor, ceiling): 10,000 is micro, not nano.
    expect(calculateTier(9_999)).toBe('nano');
    expect(calculateTier(10_000)).toBe('micro');
    expect(calculateTier(499_999)).toBe('mid');
    expect(calculateTier(500_000)).toBe('macro');
  });

  it('rejects negative or non-finite counts rather than guessing a tier', () => {
    expect(() => calculateTier(-1)).toThrow(RangeError);
    expect(() => calculateTier(Number.NaN)).toThrow(RangeError);
    expect(() => calculateTier(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe('totalFollowers', () => {
  it('sums every connected account', () => {
    expect(
      totalFollowers([{ followerCount: 4_000 }, { followerCount: 8_000 }, { followerCount: 1_500 }]),
    ).toBe(13_500);
  });

  it('is zero for a creator with no connected accounts', () => {
    expect(totalFollowers([])).toBe(0);
  });

  it('treats a negative count from a bad sync as zero', () => {
    expect(totalFollowers([{ followerCount: -50 }, { followerCount: 100 }])).toBe(100);
  });
});
