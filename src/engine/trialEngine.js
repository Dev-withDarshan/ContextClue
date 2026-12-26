/**
 * Explicit Trial State Machine, monotonic duration timing helpers,
 * and objective event-derived post-interruption metrics (IA-022).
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
      totalElapsedMs: null,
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
    totalElapsedMs,
    interruptionDurationMs,
    resumptionLagMs,
    recoveryNavTimeMs,
    constraintCorrectionTimeMs,
    activeTaskTimeMs,
    timingInvalidated: false
  };
}

/**
 * IA-022: Derives postInterruptionConstraintErrors and unnecessaryInteractions
 * objectively and identically for Mode A and Mode B from deduplicated trial events.
 * - postInterruptionConstraintErrors counts ONLY validation_error events matching
 *   a policy constraint that ACTUALLY changed (default: ['unitCap']).
 * - unnecessaryInteractions counts ONLY user-initiated backward step_nav events
 *   to unrelated already-completed steps (stepIndex < affectedStepIndex).
 * Returns null (never silently 0) when evidence is missing or invalidated.
 */
export function computePostInterruptionMetrics(
  events,
  {
    affectedStepIndex = 2,
    changedConstraintKeys = ['unitCap'],
    timingInvalidated = false
  } = {}
) {
  if (timingInvalidated || !Array.isArray(events) || events.length === 0) {
    return {
      postInterruptionConstraintErrors: null,
      unnecessaryInteractions: null
    };
  }

  const changedSet = new Set(changedConstraintKeys || []);
  const seen = new Set();
  const uniqueEvents = [];
  for (const evt of events) {
    if (!evt || typeof evt.eventId !== 'string' || typeof evt.type !== 'string') {
      continue;
    }
    if (seen.has(evt.eventId)) continue;
    seen.add(evt.eventId);
    uniqueEvents.push(evt);
  }

  const returnIdx = uniqueEvents.findIndex((e) => e.type === 'interruption_return');
  if (returnIdx === -1) {
    return {
      postInterruptionConstraintErrors: null,
      unnecessaryInteractions: null
    };
  }

  let postInterruptionConstraintErrors = 0;
  let unnecessaryInteractions = 0;

  for (let i = returnIdx + 1; i < uniqueEvents.length; i += 1) {
    const evt = uniqueEvents[i];

    // Only errors tied to a policy constraint that actually changed during interruption
    if (evt.type === 'validation_error') {
      const errKey = evt.meta?.constraintKey;
      if (errKey && changedSet.has(errKey)) {
        postInterruptionConstraintErrors += 1;
      } else if (!errKey && evt.meta?.constraintError === true && evt.fieldId === 'unitCost' && changedSet.has('unitCap')) {
        postInterruptionConstraintErrors += 1;
      }
    }

    // Only user-initiated backward navigation to unrelated completed steps
    if (
      evt.type === 'step_nav' &&
      evt.meta?.isUserInitiated !== false &&
      typeof evt.stepIndex === 'number' &&
      evt.stepIndex < affectedStepIndex &&
      (typeof evt.meta?.fromStepIndex !== 'number' || evt.meta.fromStepIndex >= affectedStepIndex)
    ) {
      unnecessaryInteractions += 1;
    }
  }

  return {
    postInterruptionConstraintErrors,
    unnecessaryInteractions
  };
}
