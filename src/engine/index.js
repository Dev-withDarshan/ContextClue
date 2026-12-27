/**
 * Pure engine module boundaries.
 * Milestone 3 implements validation and interaction event interfaces.
 * Capsule, Change-Awareness, Scoring, and CSV Export are scheduled for Milestones 4 & 5.
 */

export {
  isValidCalendarDate,
  validateFieldWithCode,
  validateField,
  validateStep,
  validateAllSteps
} from './validation.js';
export {
  EVENT_CATEGORIES,
  EVENT_TYPES,
  VALID_EVENT_TYPE_SET,
  getMonotonicMs,
  isTaskProgressEvent,
  isResumptionStopEvent,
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
  computeTrialTimings,
  computePostInterruptionMetrics
} from './trialEngine.js';
export {
  SUS_ITEMS,
  RAW_TLX_DIMENSIONS,
  computeSusScore,
  computeRawTlxScore
} from './scoring.js';
export {
  CSV_COLUMNS,
  sanitizeCsvCell,
  serializeSessionsToCsv,
  serializeEventLogsToJson,
  triggerFileDownload,
  triggerCsvDownload
} from './csvExport.js';
export {
  PROTOCOL_VERSION,
  LEGACY_PROTOCOL_VERSION,
  SUPPORTED_PROTOCOL_VERSIONS,
  RECORD_SCHEMA_VERSION,
  SESSION_TYPES,
  SESSION_STATUSES,
  COUNTERBALANCE_ORDERS,
  normalizeParticipantId,
  isValidParticipantId,
  getOrderForParticipant,
  getNextRequiredTrial,
  hasDuplicateTrial,
  isEligibleFormalTrial,
  validateSessionRecord,
  computeDescriptiveStats,
  buildEvaluationSummary
} from './studyEngine.js';

export const ENGINE_STATUS = {
  validation: 'implemented-m3',
  events: 'implemented-m4',
  capsuleEngine: 'implemented-m4',
  changeEngine: 'implemented-m4',
  trialEngine: 'implemented-m4',
  scoring: 'implemented-m5',
  csvExport: 'implemented-m5',
  studyEngine: 'implemented-m5'
};
