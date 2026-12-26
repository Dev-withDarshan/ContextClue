/**
 * Interaction event factory interface (prepared for Milestone 4/5 telemetry).
 * Clearly separates genuine task-progress actions from focus changes and recovery navigation.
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
  SUBMIT_SUCCESS: 'submit_success',
  DRAFT_DISCARDED: 'draft_discarded'
};

const CATEGORY_BY_TYPE = {
  [EVENT_TYPES.FIELD_FOCUS]: EVENT_CATEGORIES.FOCUS,
  [EVENT_TYPES.FIELD_CHANGE]: EVENT_CATEGORIES.TASK_PROGRESS,
  [EVENT_TYPES.FIELD_COMMIT]: EVENT_CATEGORIES.TASK_PROGRESS,
  [EVENT_TYPES.STEP_NAV]: EVENT_CATEGORIES.NAVIGATION,
  [EVENT_TYPES.VALIDATION_ERROR]: EVENT_CATEGORIES.VALIDATION,
  [EVENT_TYPES.RECOVERY_JUMP]: EVENT_CATEGORIES.RECOVERY_NAV,
  [EVENT_TYPES.RECOVERY_DISMISS]: EVENT_CATEGORIES.RECOVERY_NAV,
  [EVENT_TYPES.SUBMIT_SUCCESS]: EVENT_CATEGORIES.TASK_PROGRESS,
  [EVENT_TYPES.DRAFT_DISCARDED]: EVENT_CATEGORIES.SYSTEM
};

export function isTaskProgressEvent(event) {
  return event?.category === EVENT_CATEGORIES.TASK_PROGRESS;
}

let eventSeq = 0;

export function createInteractionEvent(type, payload = {}) {
  eventSeq += 1;
  return {
    eventId: `evt_${Date.now()}_${eventSeq}`,
    type,
    category: CATEGORY_BY_TYPE[type] || EVENT_CATEGORIES.SYSTEM,
    stepIndex: typeof payload.stepIndex === 'number' ? payload.stepIndex : null,
    fieldId: typeof payload.fieldId === 'string' ? payload.fieldId : null,
    timestamp: new Date().toISOString()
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
