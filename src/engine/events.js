/**
 * Interaction event factory interface.
 * Distinguishes objectively verified task-progress actions (IA-015 / IA-022)
 * from raw input edits, focus changes, automatic focus jumps, and recovery navigation.
 */

export const EVENT_CATEGORIES = {
  TASK_PROGRESS: 'task_progress',
  FOCUS: 'focus',
  NAVIGATION: 'navigation',
  RECOVERY_NAV: 'recovery_nav',
  VALIDATION: 'validation',
  SYSTEM: 'system'
};

export const EVENT_TYPES = {
  FIELD_FOCUS: 'field_focus',
  FIELD_CHANGE: 'field_change',
  FIELD_COMMIT: 'field_commit',
  STEP_NAV: 'step_nav',
  VALIDATION_ERROR: 'validation_error',
  RECOVERY_JUMP: 'recovery_jump',
  RECOVERY_DISMISS: 'recovery_dismiss',
  TRIAL_START: 'trial_start',
  INTERRUPTION_START: 'interruption_start',
  INTERRUPTION_RETURN: 'interruption_return',
  SUBMIT_SUCCESS: 'submit_success',
  TRIAL_INVALIDATED: 'trial_invalidated',
  TRIAL_ABANDONED: 'trial_abandoned',
  DRAFT_DISCARDED: 'draft_discarded'
};

export const VALID_EVENT_TYPE_SET = new Set(Object.values(EVENT_TYPES));

const CATEGORY_BY_TYPE = {
  [EVENT_TYPES.FIELD_FOCUS]: EVENT_CATEGORIES.FOCUS,
  [EVENT_TYPES.FIELD_CHANGE]: EVENT_CATEGORIES.TASK_PROGRESS,
  [EVENT_TYPES.FIELD_COMMIT]: EVENT_CATEGORIES.TASK_PROGRESS,
  [EVENT_TYPES.STEP_NAV]: EVENT_CATEGORIES.NAVIGATION,
  [EVENT_TYPES.VALIDATION_ERROR]: EVENT_CATEGORIES.VALIDATION,
  [EVENT_TYPES.RECOVERY_JUMP]: EVENT_CATEGORIES.RECOVERY_NAV,
  [EVENT_TYPES.RECOVERY_DISMISS]: EVENT_CATEGORIES.RECOVERY_NAV,
  [EVENT_TYPES.TRIAL_START]: EVENT_CATEGORIES.SYSTEM,
  [EVENT_TYPES.INTERRUPTION_START]: EVENT_CATEGORIES.SYSTEM,
  [EVENT_TYPES.INTERRUPTION_RETURN]: EVENT_CATEGORIES.SYSTEM,
  [EVENT_TYPES.SUBMIT_SUCCESS]: EVENT_CATEGORIES.TASK_PROGRESS,
  [EVENT_TYPES.TRIAL_INVALIDATED]: EVENT_CATEGORIES.SYSTEM,
  [EVENT_TYPES.TRIAL_ABANDONED]: EVENT_CATEGORIES.SYSTEM,
  [EVENT_TYPES.DRAFT_DISCARDED]: EVENT_CATEGORIES.SYSTEM
};

export function getMonotonicMs() {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

/**
 * Returns true ONLY for objectively verified, valid, changed, user-initiated task progress.
 */
export function isTaskProgressEvent(event) {
  if (!event || event.category !== EVENT_CATEGORIES.TASK_PROGRESS) {
    return false;
  }
  const meta = event.meta || {};
  if (event.type === EVENT_TYPES.SUBMIT_SUCCESS) {
    return meta.isUserInitiated === true && meta.isValid === true;
  }
  return (
    meta.isUserInitiated === true &&
    meta.isValid === true &&
    meta.didChange === true
  );
}

/**
 * IA-022: Equivalent resumption-lag stop condition for both Mode A and Mode B.
 * Requires a valid, changed, user-initiated COMMITTED action on an impacted or required
 * pending field (ignores raw keystroke typing, optional notes, focus jumps, recovery nav).
 */
export function isResumptionStopEvent(event, { impactedFieldIds = ['unitCost'], requiredFieldIds = [] } = {}) {
  if (!isTaskProgressEvent(event)) return false;
  if (event.type === EVENT_TYPES.SUBMIT_SUCCESS) return true;
  if (event.type !== EVENT_TYPES.FIELD_COMMIT) return false;
  const relevant = new Set([...impactedFieldIds, ...requiredFieldIds]);
  return Boolean(event.fieldId && relevant.has(event.fieldId));
}

let eventSeq = 0;

export function createInteractionEvent(type, payload = {}) {
  eventSeq += 1;
  const meta = {
    isValid: Boolean(payload.isValid),
    didChange: Boolean(payload.didChange),
    isUserInitiated: payload.isUserInitiated !== false,
    constraintError: Boolean(payload.constraintError),
    constraintKey: typeof payload.constraintKey === 'string' ? payload.constraintKey : null,
    fromStepIndex: typeof payload.fromStepIndex === 'number' ? payload.fromStepIndex : null
  };
  return {
    eventId: `evt_${Date.now()}_${eventSeq}`,
    type,
    category: CATEGORY_BY_TYPE[type] || EVENT_CATEGORIES.SYSTEM,
    stepIndex: typeof payload.stepIndex === 'number' ? payload.stepIndex : null,
    fieldId: typeof payload.fieldId === 'string' ? payload.fieldId : null,
    monotonicMs: typeof payload.monotonicMs === 'number' ? payload.monotonicMs : getMonotonicMs(),
    timestamp: new Date().toISOString(),
    meta
  };
}

export function appendUniqueEvent(events, nextEvent) {
  if (!nextEvent || !nextEvent.eventId) {
    return Array.isArray(events) ? events : [];
  }
  const list = Array.isArray(events) ? events : [];
  if (list.some((item) => item?.eventId === nextEvent.eventId)) {
    return list;
  }
  return [...list, nextEvent];
}
