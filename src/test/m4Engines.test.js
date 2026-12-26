import { describe, expect, it } from 'vitest';
import { SCENARIOS } from '../data/scenarios.js';
import {
  applyEnvironmentMutation,
  canTransitionTrial,
  computeTrialTimings,
  createContextCapsule,
  detectEnvironmentChanges,
  TRIAL_STATES,
  transitionTrialState
} from '../engine/index.js';

describe('Milestone 4 pure engines', () => {
  it('creates a deeply frozen immutable ContextCapsule with zero shared references', () => {
    const values = {
      requesterRef: 'LAB-104',
      title: 'HCI Symposium',
      targetDate: '2027-02-10',
      category: 'rail',
      vendor: 'Campus Hotel',
      quantity: '2',
      unitCost: '200'
    };
    const env = { ...SCENARIOS.S1.initialEnv };
    const capsule = createContextCapsule({
      trialId: 'trial_test_1',
      scenario: SCENARIOS.S1,
      stepIndex: 2,
      visitedMaxStep: 2,
      values,
      lastFieldId: 'unitCost',
      envSnapshot: env,
      capturedAt: '2027-01-10T10:00:00.000Z'
    });

    // Mutate originals — capsule must remain unchanged
    values.unitCost = '999';
    env.unitCap = 50;

    expect(capsule.formSnapshot.unitCost).toBe('200');
    expect(capsule.envSnapshot.unitCap).toBe(220);
    expect(capsule.completedSteps.length).toBe(2);
    expect(capsule.invalidSteps.length).toBe(0);
    expect(capsule.pendingSteps.length).toBe(2);
    expect(Object.isFrozen(capsule)).toBe(true);
    expect(Object.isFrozen(capsule.formSnapshot)).toBe(true);
    expect(Object.isFrozen(capsule.envSnapshot)).toBe(true);
  });

  it('mutates environment exactly once (220 -> 180) identically for S1 and S2', () => {
    for (const scenario of [SCENARIOS.S1, SCENARIOS.S2]) {
      const first = applyEnvironmentMutation(scenario, scenario.initialEnv, false);
      expect(first.mutated).toBe(true);
      expect(first.nextEnv.unitCap).toBe(180);

      const second = applyEnvironmentMutation(scenario, first.nextEnv, true);
      expect(second.mutated).toBe(false);
      expect(second.nextEnv.unitCap).toBe(180);

      const changes = detectEnvironmentChanges(scenario, scenario.initialEnv, first.nextEnv);
      expect(changes).toHaveLength(1);
      expect(changes[0].affectedFieldId).toBe('unitCost');
      expect(changes[0].affectedStepIndex).toBe(2);
      expect(changes[0].previousValue).toBe('USD 220');
      expect(changes[0].newValue).toBe('USD 180');
      expect(changes[0].severity).toBe('action_required');
    }
  });

  it('enforces explicit trial state machine transitions and monotonic timing math', () => {
    expect(canTransitionTrial(TRIAL_STATES.ACTIVE, TRIAL_STATES.INTERRUPTED)).toBe(true);
    expect(canTransitionTrial(TRIAL_STATES.INTERRUPTED, TRIAL_STATES.COMPLETED)).toBe(false);
    expect(transitionTrialState(TRIAL_STATES.INTERRUPTED, TRIAL_STATES.RETURNED)).toBe(
      TRIAL_STATES.RETURNED
    );
    expect(transitionTrialState(TRIAL_STATES.COMPLETED, TRIAL_STATES.ACTIVE)).toBe(
      TRIAL_STATES.COMPLETED
    );

    const timings = computeTrialTimings({
      startedMonoMs: 1000,
      interruptedMonoMs: 11000,
      resumedMonoMs: 26000,
      recoveryNavMonoMs: 28000,
      firstCorrectActionMonoMs: 31000,
      constraintCorrectedMonoMs: 31500,
      completedMonoMs: 41000,
      timingInvalidated: false
    });
    expect(timings.interruptionDurationMs).toBe(15000);
    expect(timings.recoveryNavTimeMs).toBe(2000);
    expect(timings.resumptionLagMs).toBe(5000);
    expect(timings.activeTaskTimeMs).toBe(25000);

    const invalidated = computeTrialTimings({ timingInvalidated: true });
    expect(invalidated.timingInvalidated).toBe(true);
    expect(invalidated.resumptionLagMs).toBeNull();
  });
});
