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

/**
 * M5-002: Derives postInterruptionConstraintErrors and unnecessaryInteractions
 * objectively and identically for Mode A and Mode B from deduplicated trial events.
 * Returns null (never silently 0) when events are missing, unrecorded, or invalidated.
 */
export function computePostInterruptionMetrics(
  events,
  { affectedStepIndex = 2, timingInvalidated = false } = {}
) {
  if (timingInvalidated || !Array.isArray(events) || events.length === 0) {
    return {
      postInterruptionConstraintErrors: null,
      unnecessaryInteractions: null
    };
  }

  // Deduplicate by eventId and skip malformed entries
  const seen = new Set();
  const uniqueEvents = [];
  for (const evt of events) {
    if (!evt || typeof evt.eventId !== 'string' || typeof evt.type !== 'string') {
      continue;
    }
    if (seen.has(evt.eventId)) {
      continue;
    }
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

    // Objective constraint error: validation_error explicitly flagged with constraintError
    // (or targeting the affected constraint field after interruption return).
    if (evt.type === 'validation_error') {
      if (evt.meta?.constraintError === true || evt.fieldId === 'unitCost') {
        postInterruptionConstraintErrors += 1;
      }
    }

    // Objective unnecessary navigation: moving backward to already-completed steps
    // unrelated to the affected step (e.g., Step 1 or Step 2 when Step 3 changed).
    // Moving to affectedStepIndex or forward to Review is legitimate corrective navigation.
    if (
      evt.type === 'step_nav' &&
      typeof evt.stepIndex === 'number' &&
      evt.stepIndex < affectedStepIndex
    ) {
      unnecessaryInteractions += 1;
    }
  }

  return {
    postInterruptionConstraintErrors,
    unnecessaryInteractions
  };
}
