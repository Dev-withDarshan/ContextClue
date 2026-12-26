import { describe, expect, it } from 'vitest';
import { computeRawTlxScore, computeSusScore } from '../engine/scoring.js';

describe('standardized SUS and Raw NASA-TLX scoring', () => {
  it('computes valid odd/even SUS scores accurately including 77.5, 0, and 100', () => {
    expect(computeSusScore([4, 2, 4, 2, 4, 2, 5, 2, 4, 2])).toEqual({
      valid: true,
      totalScore: 77.5,
      reason: 'ok'
    });
    expect(computeSusScore([1, 5, 1, 5, 1, 5, 1, 5, 1, 5]).totalScore).toBe(0);
    expect(computeSusScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]).totalScore).toBe(100);
  });

  it('rejects missing or out-of-range SUS responses without midpoint defaults', () => {
    expect(computeSusScore([4, 2, null, 2, 4, 2, 5, 2, 4, 2]).valid).toBe(false);
    expect(computeSusScore([4, 2, 6, 2, 4, 2, 5, 2, 4, 2]).valid).toBe(false);
    expect(computeSusScore([4, 2, 4]).valid).toBe(false);
  });

  it('computes unweighted Raw NASA-TLX mean and rejects missing/invalid dimensions', () => {
    const res = computeRawTlxScore({
      mental: 30,
      physical: 10,
      temporal: 20,
      performance: 20,
      effort: 30,
      frustration: 10
    });
    expect(res).toEqual({ valid: true, meanScore: 20, reason: 'ok' });

    expect(
      computeRawTlxScore({ mental: 30, physical: 10, temporal: 20, performance: null, effort: 30, frustration: 10 })
        .valid
    ).toBe(false);
    expect(
      computeRawTlxScore({ mental: 101, physical: 10, temporal: 20, performance: 20, effort: 30, frustration: 10 })
        .valid
    ).toBe(false);
  });
});
