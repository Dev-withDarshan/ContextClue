/**
 * Pure engine module boundaries.
 * Milestone 3 implements validation and interaction event interfaces.
 * Capsule, Change-Awareness, Scoring, and CSV Export are scheduled for Milestones 4 & 5.
 */

export { isValidCalendarDate, validateField, validateStep, validateAllSteps } from './validation.js';
export {
  EVENT_CATEGORIES,
  EVENT_TYPES,
  getMonotonicMs,
  isTaskProgressEvent,
  createInteractionEvent,
  appendUniqueEvent
} from './events.js';
export { createContextCapsule } from './capsuleEngine.js';
export { applyEnvironmentMutation, detectEnvironmentChanges } from './changeEngine.js';
export {
  TRIAL_STATES,
  canTransitionTrial,
  transitionTrialState,
  safeDurationMs,
  computeTrialTimings
} from './trialEngine.js';

export const ENGINE_STATUS = {
  validation: 'implemented-m3',
  events: 'implemented-m4',
  capsuleEngine: 'implemented-m4',
  changeEngine: 'implemented-m4',
  trialEngine: 'implemented-m4',
  scoring: 'planned-m5',
  csvExport: 'planned-m5'
};
