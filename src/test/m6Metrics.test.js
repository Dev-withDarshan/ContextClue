import { describe, expect, it } from 'vitest';
import { computePostInterruptionMetrics } from '../engine/trialEngine.js';

describe('M5-002 derived post-interruption metrics', () => {
  it('returns null (never silently 0) when events are missing, unrecorded, or timingInvalidated', () => {
    expect(computePostInterruptionMetrics(null)).toEqual({
      postInterruptionConstraintErrors: null,
      unnecessaryInteractions: null
    });
    expect(computePostInterruptionMetrics([])).toEqual({
      postInterruptionConstraintErrors: null,
      unnecessaryInteractions: null
    });
    expect(
      computePostInterruptionMetrics([
        { eventId: 'e1', type: 'trial_start', stepIndex: 0 }
      ])
    ).toEqual({
      postInterruptionConstraintErrors: null,
      unnecessaryInteractions: null
    });
    expect(
      computePostInterruptionMetrics(
        [{ eventId: 'e1', type: 'interruption_return', stepIndex: 2 }],
        { timingInvalidated: true }
      )
    ).toEqual({
      postInterruptionConstraintErrors: null,
      unnecessaryInteractions: null
    });
  });

  it('counts genuine positive constraint errors and unnecessary backward navigation', () => {
    const events = [
      { eventId: 'e0', type: 'validation_error', stepIndex: 1, meta: { constraintError: true } }, // before return -> ignored
      { eventId: 'e1', type: 'interruption_return', stepIndex: 2 },
      { eventId: 'e2', type: 'validation_error', stepIndex: 2, fieldId: 'unitCost', meta: { constraintError: true, constraintKey: 'unitCap' } }, // +1 error
      { eventId: 'e3', type: 'validation_error', stepIndex: 2, fieldId: 'justification', meta: { constraintError: false } }, // non-constraint -> not counted
      { eventId: 'e4', type: 'step_nav', stepIndex: 0 }, // unnecessary backtrack to Step 1 -> +1
      { eventId: 'e5', type: 'step_nav', stepIndex: 1 }, // unnecessary backtrack to Step 2 -> +1
      { eventId: 'e6', type: 'step_nav', stepIndex: 2 }, // corrective return to affected Step 3 -> legitimate
      { eventId: 'e7', type: 'step_nav', stepIndex: 3 }  // forward to Review -> legitimate
    ];

    expect(computePostInterruptionMetrics(events, { affectedStepIndex: 2 })).toEqual({
      postInterruptionConstraintErrors: 1,
      unnecessaryInteractions: 2
    });
  });

  it('returns genuine 0 when return is recorded with clean corrective completion and deduplicates repeated eventIds', () => {
    const events = [
      { eventId: 'r1', type: 'interruption_return', stepIndex: 2 },
      { eventId: 'bad', type: 'malformed_missing_id' }, // ignored
      { eventId: 'c1', type: 'step_nav', stepIndex: 2 },
      { eventId: 'c2', type: 'step_nav', stepIndex: 3 },
      { eventId: 'dup_err', type: 'validation_error', stepIndex: 2, fieldId: 'unitCost', meta: { constraintError: true, constraintKey: 'unitCap' } },
      { eventId: 'dup_err', type: 'validation_error', stepIndex: 2, fieldId: 'unitCost', meta: { constraintError: true, constraintKey: 'unitCap' } }
    ];

    // Duplicate eventId counts only once
    expect(computePostInterruptionMetrics(events, { affectedStepIndex: 2 })).toEqual({
      postInterruptionConstraintErrors: 1,
      unnecessaryInteractions: 0
    });

    const clean = [
      { eventId: 'r1', type: 'interruption_return', stepIndex: 2 },
      { eventId: 'c1', type: 'step_nav', stepIndex: 3 }
    ];
    expect(computePostInterruptionMetrics(clean, { affectedStepIndex: 2 })).toEqual({
      postInterruptionConstraintErrors: 0,
      unnecessaryInteractions: 0
    });
  });
});
