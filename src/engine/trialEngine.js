/**
 * Explicit Trial State Machine & monotonic duration timing helpers.
 * Keeps trial lifecycle transitions simple, deterministic, and idempotent.
 */

export const TRIAL_STATES = {
  ACTIVE: 'active',
  INTERRUPTED: 'interrupted',
  RETURNED: 'returned',
  COMPLETED: 'completed',
  ABANDONED: 'abandoned',
  INVALIDATED: 'invalidated'
};

const ALLOWED_TRANSITIONS = {
  [TRIAL_STATES.ACTIVE]: new Set([
    TRIAL_STATES.INTERRUPTED,
    TRIAL_STATES.COMPLETED,
    TRIAL_STATES.ABANDONED,
    TRIAL_STATES.INVALIDATED
  ]),
  [TRIAL_STATES.INTERRUPTED]: new Set([
    TRIAL_STATES.RETURNED,
    TRIAL_STATES.ABANDONED,
    TRIAL_STATES.INVALIDATED
  ]),
  [TRIAL_STATES.RETURNED]: new Set([
    TRIAL_STATES.COMPLETED,
    TRIAL_STATES.ABANDONED,
    TRIAL_STATES.INVALIDATED
  ]),
  [TRIAL_STATES.COMPLETED]: new Set([]),
  [TRIAL_STATES.ABANDONED]: new Set([]),
  [TRIAL_STATES.INVALIDATED]: new Set([])
};

export function canTransitionTrial(fromState, toState) {
  return Boolean(ALLOWED_TRANSITIONS[fromState]?.has(toState));
}

export function transitionTrialState(currentState, nextState) {
  if (currentState === nextState) return currentState;
  return canTransitionTrial(currentState, nextState) ? nextState : currentState;
}

export function safeDurationMs(startMs, endMs) {
  if (typeof startMs !== 'number' || typeof endMs !== 'number') {
    return null;
  }
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) {
    return null;
  }
  return Math.round(endMs - startMs);
}

export function computeTrialTimings(timings) {
  if (!timings || timings.timingInvalidated) {
    return {
      interruptionDurationMs: null,
      resumptionLagMs: null,
      recoveryNavTimeMs: null,
      constraintCorrectionTimeMs: null,
      activeTaskTimeMs: null,
      timingInvalidated: true
    };
  }
  const totalElapsedMs = safeDurationMs(timings.startedMonoMs, timings.completedMonoMs);
  const interruptionDurationMs = safeDurationMs(timings.interruptedMonoMs, timings.resumedMonoMs);
  const resumptionLagMs = safeDurationMs(timings.resumedMonoMs, timings.firstCorrectActionMonoMs);
  const recoveryNavTimeMs = safeDurationMs(timings.resumedMonoMs, timings.recoveryNavMonoMs);
  const constraintCorrectionTimeMs = safeDurationMs(
    timings.resumedMonoMs,
    timings.constraintCorrectedMonoMs
  );
  const activeTaskTimeMs =
    totalElapsedMs !== null && interruptionDurationMs !== null
      ? Math.max(0, totalElapsedMs - interruptionDurationMs)
      : totalElapsedMs;

  return {
    interruptionDurationMs,
    resumptionLagMs,
    recoveryNavTimeMs,
    constraintCorrectionTimeMs,
    activeTaskTimeMs,
    timingInvalidated: false
  };
}
