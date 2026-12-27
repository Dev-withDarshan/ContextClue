/**
 * Formal study session management, enforced four-order counterbalancing (IA-016),
 * strict schema/score/event validation (IA-020), and identical matched-subset paired stats (IA-021).
 */

import { VALID_EVENT_TYPE_SET } from './events.js';
import { computeRawTlxScore, computeSusScore } from './scoring.js';

export const PROTOCOL_VERSION = '1.2';
export const LEGACY_PROTOCOL_VERSION = '1.1';
export const SUPPORTED_PROTOCOL_VERSIONS = new Set([LEGACY_PROTOCOL_VERSION, PROTOCOL_VERSION]);
export const RECORD_SCHEMA_VERSION = 1;

export const SESSION_TYPES = {
  DEMO: 'demo',
  PILOT: 'pilot',
  FORMAL: 'formal'
};

export const SESSION_STATUSES = {
  COMPLETED: 'completed',
  INCOMPLETE: 'incomplete',
  ABANDONED: 'abandoned',
  INVALIDATED: 'invalidated'
};

export const COUNTERBALANCE_ORDERS = [
  {
    order: 1,
    label: 'Order 1',
    trials: [
      { trialNumber: 1, mode: 'A', scenarioId: 'S1' },
      { trialNumber: 2, mode: 'B', scenarioId: 'S2' }
    ]
  },
  {
    order: 2,
    label: 'Order 2',
    trials: [
      { trialNumber: 1, mode: 'B', scenarioId: 'S1' },
      { trialNumber: 2, mode: 'A', scenarioId: 'S2' }
    ]
  },
  {
    order: 3,
    label: 'Order 3',
    trials: [
      { trialNumber: 1, mode: 'A', scenarioId: 'S2' },
      { trialNumber: 2, mode: 'B', scenarioId: 'S1' }
    ]
  },
  {
    order: 4,
    label: 'Order 4',
    trials: [
      { trialNumber: 1, mode: 'B', scenarioId: 'S2' },
      { trialNumber: 2, mode: 'A', scenarioId: 'S1' }
    ]
  }
];

export function normalizeParticipantId(raw) {
  return String(raw || '').trim().toUpperCase();
}

export function isValidParticipantId(raw) {
  const id = normalizeParticipantId(raw);
  return /^[A-Z0-9_-]{2,16}$/.test(id);
}

export function getOrderForParticipant(participantId) {
  const norm = normalizeParticipantId(participantId);
  const digits = /(\d+)$/.exec(norm);
  if (digits) {
    const num = Number(digits[1]);
    if (Number.isInteger(num) && num >= 1) {
      return COUNTERBALANCE_ORDERS[(num - 1) % 4];
    }
  }
  return COUNTERBALANCE_ORDERS[0];
}

/**
 * IA-016: Determines the exact next required trial for Pilot/Formal participants
 * following the four-order counterbalancing table. Retrying an abandoned or
 * invalidated trial is permitted cleanly; completed/incomplete trials are locked.
 */
export function getNextRequiredTrial(
  sessions,
  participantId,
  sessionType,
  protocolVersion = PROTOCOL_VERSION
) {
  const pid = normalizeParticipantId(participantId);
  const orderDef = getOrderForParticipant(pid);

  if (sessionType === SESSION_TYPES.DEMO) {
    return { orderDef, nextTrial: orderDef.trials[0], allComplete: false };
  }

  // Strict protocol isolation: legacy 1.1 sessions never block or satisfy protocol 1.2 slots
  const activeOrDone = (sessions || []).filter(
    (s) =>
      s.sessionType === sessionType &&
      normalizeParticipantId(s.participantId) === pid &&
      s.protocolVersion === protocolVersion &&
      (s.status === SESSION_STATUSES.COMPLETED || s.status === SESSION_STATUSES.INCOMPLETE) &&
      !s.timingInvalidated
  );

  for (const slot of orderDef.trials) {
    const alreadyRecorded = activeOrDone.some(
      (s) => s.mode === slot.mode && s.scenarioId === slot.scenarioId
    );
    if (!alreadyRecorded) {
      return { orderDef, nextTrial: slot, allComplete: false };
    }
  }

  return { orderDef, nextTrial: null, allComplete: true };
}

export function hasDuplicateTrial(
  sessions,
  { participantId, sessionType, mode, scenarioId, protocolVersion = PROTOCOL_VERSION }
) {
  const pid = normalizeParticipantId(participantId);
  return (sessions || []).some(
    (s) =>
      s.sessionType === sessionType &&
      s.protocolVersion === protocolVersion &&
      normalizeParticipantId(s.participantId) === pid &&
      s.mode === mode &&
      s.scenarioId === scenarioId &&
      s.status !== SESSION_STATUSES.ABANDONED &&
      s.status !== SESSION_STATUSES.INVALIDATED
  );
}

export function isEligibleFormalTrial(record, protocolVersion = PROTOCOL_VERSION) {
  return (
    record &&
    record.sessionType === SESSION_TYPES.FORMAL &&
    record.protocolVersion === protocolVersion &&
    record.status === SESSION_STATUSES.COMPLETED &&
    !record.timingInvalidated &&
    !record.exclusionReason &&
    record.questionnaire?.status === 'completed'
  );
}

function isValidIso(val) {
  return typeof val === 'string' && val.trim().length > 0 && !Number.isNaN(Date.parse(val));
}

function isNonNegativeIntOrNull(val) {
  return val === null || val === undefined || (typeof val === 'number' && Number.isInteger(val) && val >= 0);
}

function isNonNegativeNumOrNull(val) {
  return val === null || val === undefined || (typeof val === 'number' && Number.isFinite(val) && val >= 0);
}

/**
 * IA-020: Comprehensive schema, protocol, timing, event, and recomputed questionnaire validation.
 */
export function validateSessionRecord(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { valid: false, reason: 'invalid_shape' };
  }
  if (record.schemaVersion !== undefined && record.schemaVersion !== RECORD_SCHEMA_VERSION) {
    return { valid: false, reason: 'unsupported_schema_version' };
  }
  if (!SUPPORTED_PROTOCOL_VERSIONS.has(record.protocolVersion)) {
    return { valid: false, reason: 'unsupported_protocol_version' };
  }
  if (typeof record.sessionId !== 'string' || record.sessionId.trim().length === 0) {
    return { valid: false, reason: 'missing_session_id' };
  }
  if (!isValidParticipantId(record.participantId)) {
    return { valid: false, reason: 'invalid_participant_id' };
  }
  if (!Object.values(SESSION_TYPES).includes(record.sessionType)) {
    return { valid: false, reason: 'invalid_session_type' };
  }
  if (!Object.values(SESSION_STATUSES).includes(record.status)) {
    return { valid: false, reason: 'invalid_status' };
  }
  if (record.mode !== 'A' && record.mode !== 'B') {
    return { valid: false, reason: 'invalid_mode' };
  }
  if (record.scenarioId !== 'S1' && record.scenarioId !== 'S2') {
    return { valid: false, reason: 'invalid_scenario' };
  }
  if (typeof record.consentGiven !== 'boolean') {
    return { valid: false, reason: 'invalid_consent' };
  }
  if (
    record.sessionType !== SESSION_TYPES.DEMO &&
    record.status === SESSION_STATUSES.COMPLETED &&
    record.consentGiven !== true
  ) {
    return { valid: false, reason: 'missing_consent' };
  }
  if (
    record.counterbalanceOrder !== null &&
    record.counterbalanceOrder !== undefined &&
    (!Number.isInteger(record.counterbalanceOrder) ||
      record.counterbalanceOrder < 1 ||
      record.counterbalanceOrder > 4)
  ) {
    return { valid: false, reason: 'invalid_counterbalance_order' };
  }
  if (
    record.trialNumber !== null &&
    record.trialNumber !== undefined &&
    (!Number.isInteger(record.trialNumber) ||
      record.trialNumber < 1 ||
      record.trialNumber > 2)
  ) {
    return { valid: false, reason: 'invalid_trial_number' };
  }

  // Chronological timestamp checks when provided
  for (const tsKey of ['startedAt', 'interruptedAt', 'resumedAt', 'completedAt']) {
    if (record[tsKey] !== null && record[tsKey] !== undefined && !isValidIso(record[tsKey])) {
      return { valid: false, reason: 'invalid_timestamp' };
    }
  }
  if (record.startedAt && record.completedAt && Date.parse(record.completedAt) < Date.parse(record.startedAt)) {
    return { valid: false, reason: 'non_chronological_timestamps' };
  }
  if (record.interruptedAt && record.resumedAt && Date.parse(record.resumedAt) < Date.parse(record.interruptedAt)) {
    return { valid: false, reason: 'non_chronological_timestamps' };
  }
  if (record.interruptedAt && record.completedAt && Date.parse(record.interruptedAt) > Date.parse(record.completedAt)) {
    return { valid: false, reason: 'non_chronological_timestamps' };
  }
  if (record.resumedAt && record.completedAt && Date.parse(record.resumedAt) > Date.parse(record.completedAt)) {
    return { valid: false, reason: 'non_chronological_timestamps' };
  }

  // Timing values & integer counters
  const t = record.telemetry || {};
  for (const key of [
    'totalElapsedMs',
    'resumptionLagMs',
    'activeTaskTimeMs',
    'interruptionDurationMs',
    'recoveryNavTimeMs',
    'constraintCorrectionTimeMs'
  ]) {
    if (!isNonNegativeNumOrNull(t[key])) {
      return { valid: false, reason: 'invalid_timing' };
    }
  }
  if (
    typeof t.activeTaskTimeMs === 'number' &&
    typeof t.totalElapsedMs === 'number' &&
    t.activeTaskTimeMs > t.totalElapsedMs
  ) {
    return { valid: false, reason: 'invalid_timing' };
  }
  for (const key of ['validationErrors', 'postInterruptionConstraintErrors', 'unnecessaryInteractions']) {
    if (!isNonNegativeIntOrNull(t[key])) {
      return { valid: false, reason: 'invalid_counter' };
    }
  }

  // Event log validation, monotonicity & uniqueness
  if (record.events !== undefined) {
    if (!Array.isArray(record.events)) {
      return { valid: false, reason: 'invalid_events' };
    }
    const seenIds = new Set();
    for (const evt of record.events) {
      if (!evt || typeof evt !== 'object' || typeof evt.eventId !== 'string' || !evt.eventId) {
        return { valid: false, reason: 'invalid_event' };
      }
      if (!VALID_EVENT_TYPE_SET.has(evt.type)) {
        return { valid: false, reason: 'invalid_event_type' };
      }
      if (evt.monotonicMs !== undefined && (typeof evt.monotonicMs !== 'number' || !Number.isFinite(evt.monotonicMs) || evt.monotonicMs < 0)) {
        return { valid: false, reason: 'invalid_event_monotonic' };
      }
      if (seenIds.has(evt.eventId)) {
        return { valid: false, reason: 'duplicate_event_id' };
      }
      seenIds.add(evt.eventId);
    }
  }

  // FINAL-03 & RC-006: Completed sessions MUST have a completed, valid, recomputed questionnaire
  if (record.status === SESSION_STATUSES.COMPLETED) {
    if (!record.questionnaire || record.questionnaire.status !== 'completed') {
      return { valid: false, reason: 'missing_completed_questionnaire' };
    }
  }
  if (record.questionnaire?.status === 'completed') {
    const susCheck = computeSusScore(record.questionnaire.sus?.responses);
    if (!susCheck.valid || susCheck.totalScore !== record.questionnaire.sus?.totalScore) {
      return { valid: false, reason: 'invalid_sus_score' };
    }
    const tlxCheck = computeRawTlxScore(record.questionnaire.rawTlx?.dimensions);
    if (!tlxCheck.valid || tlxCheck.meanScore !== record.questionnaire.rawTlx?.meanScore) {
      return { valid: false, reason: 'invalid_tlx_score' };
    }
  } else {
    if (record.questionnaire?.sus && record.questionnaire.sus.totalScore !== null && record.questionnaire.sus.totalScore !== undefined) {
      const recomputed = computeSusScore(record.questionnaire.sus.responses);
      if (!recomputed.valid || recomputed.totalScore !== record.questionnaire.sus.totalScore) {
        return { valid: false, reason: 'invalid_sus_score' };
      }
    }
    if (record.questionnaire?.rawTlx && record.questionnaire.rawTlx.meanScore !== null && record.questionnaire.rawTlx.meanScore !== undefined) {
      const recomputed = computeRawTlxScore(record.questionnaire.rawTlx.dimensions);
      if (!recomputed.valid || recomputed.meanScore !== record.questionnaire.rawTlx.meanScore) {
        return { valid: false, reason: 'invalid_tlx_score' };
      }
    }
  }

  // Protocol 1.2 optional secondaryTask validation (never invalidates genuine legacy 1.1 records)
  if (record.secondaryTask !== undefined && record.secondaryTask !== null) {
    const st = record.secondaryTask;
    if (typeof st !== 'object' || Array.isArray(st)) {
      return { valid: false, reason: 'invalid_secondary_task' };
    }
    if (st.variantId !== 'V1' && st.variantId !== 'V2') {
      return { valid: false, reason: 'invalid_secondary_task' };
    }
    if (typeof st.attempted !== 'boolean') {
      return { valid: false, reason: 'invalid_secondary_task' };
    }
    for (const key of ['itemsPresented', 'itemsAttempted', 'itemsCorrect']) {
      if (typeof st[key] !== 'number' || !Number.isInteger(st[key]) || st[key] < 0) {
        return { valid: false, reason: 'invalid_secondary_task' };
      }
    }
    if (st.itemsAttempted > st.itemsPresented || st.itemsCorrect > st.itemsAttempted) {
      return { valid: false, reason: 'invalid_secondary_task' };
    }
    if (
      st.accuracy !== null &&
      st.accuracy !== undefined &&
      (typeof st.accuracy !== 'number' || !Number.isFinite(st.accuracy) || st.accuracy < 0 || st.accuracy > 1)
    ) {
      return { valid: false, reason: 'invalid_secondary_task' };
    }
    if (!isNonNegativeNumOrNull(st.responseTimeMs)) {
      return { valid: false, reason: 'invalid_secondary_task' };
    }
  }

  return { valid: true, reason: 'ok' };
}

export function computeDescriptiveStats(values) {
  const validNums = (values || []).filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (validNums.length === 0) {
    return { n: 0, mean: null, median: null, min: null, max: null };
  }
  const sorted = [...validNums].sort((a, b) => a - b);
  const n = sorted.length;
  const mean = sorted.reduce((acc, v) => acc + v, 0) / n;
  const median = n % 2 === 1 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  return {
    n,
    mean: Math.round(mean * 100) / 100,
    median: Math.round(median * 100) / 100,
    min: sorted[0],
    max: sorted[n - 1]
  };
}

/**
 * IA-021: Paired comparison uses the IDENTICAL matched subset of valid paired
 * participants with finite numeric values in BOTH modes for every metric.
 */
export function buildEvaluationSummary(
  sessions,
  sessionTypeFilter = SESSION_TYPES.FORMAL,
  protocolVersion = PROTOCOL_VERSION
) {
  const scoped = (sessions || []).filter(
    (s) => s.sessionType === sessionTypeFilter && s.protocolVersion === protocolVersion
  );
  const excluded = scoped.filter(
    (s) =>
      s.status !== SESSION_STATUSES.COMPLETED ||
      s.timingInvalidated ||
      Boolean(s.exclusionReason) ||
      s.questionnaire?.status !== 'completed'
  );
  const eligible = scoped.filter(
    (s) =>
      s.status === SESSION_STATUSES.COMPLETED &&
      !s.timingInvalidated &&
      !s.exclusionReason &&
      s.questionnaire?.status === 'completed'
  );

  // RC-007: Detect ambiguous duplicate eligible records per participant/mode and reject instead of picking first
  const byParticipant = new Map();
  for (const s of eligible) {
    const pid = normalizeParticipantId(s.participantId);
    if (!byParticipant.has(pid)) byParticipant.set(pid, { A: [], B: [] });
    byParticipant.get(pid)[s.mode].push(s);
  }

  const pairs = [];
  let incompletePairs = 0;
  let invalidPairs = 0;
  for (const [participantId, slot] of byParticipant.entries()) {
    if (slot.A.length > 1 || slot.B.length > 1) {
      invalidPairs += 1;
      continue;
    }
    const modeA = slot.A[0];
    const modeB = slot.B[0];
    if (modeA && modeB) {
      if (modeA.scenarioId === modeB.scenarioId) {
        invalidPairs += 1;
      } else {
        pairs.push({ participantId, modeA, modeB });
      }
    } else {
      incompletePairs += 1;
    }
  }

  // Strictly matched subset per metric
  const metricStats = (getter) => {
    const matched = pairs
      .map((p) => ({ a: getter(p.modeA), b: getter(p.modeB) }))
      .filter(
        ({ a, b }) =>
          typeof a === 'number' && Number.isFinite(a) && typeof b === 'number' && Number.isFinite(b)
      );
    const aVals = matched.map((m) => m.a);
    const bVals = matched.map((m) => m.b);
    const diffVals = matched.map((m) => m.b - m.a);
    return {
      modeA: computeDescriptiveStats(aVals),
      modeB: computeDescriptiveStats(bVals),
      diffBMinusA: computeDescriptiveStats(diffVals)
    };
  };

  return {
    sessionType: sessionTypeFilter,
    protocolVersion,
    totalRecords: scoped.length,
    eligibleCount: eligible.length,
    excludedCount: excluded.length,
    pairedParticipants: pairs.length,
    incompletePairs,
    invalidPairs,
    pairs,
    excluded,
    metrics: {
      resumptionLagMs: metricStats((s) => s.telemetry?.resumptionLagMs),
      activeTaskTimeMs: metricStats((s) => s.telemetry?.activeTaskTimeMs),
      totalElapsedMs: metricStats((s) => s.telemetry?.totalElapsedMs),
      constraintCorrectionTimeMs: metricStats((s) => s.telemetry?.constraintCorrectionTimeMs),
      validationErrors: metricStats((s) => s.telemetry?.validationErrors),
      postInterruptionConstraintErrors: metricStats((s) => s.telemetry?.postInterruptionConstraintErrors),
      unnecessaryInteractions: metricStats((s) => s.telemetry?.unnecessaryInteractions),
      secondaryTaskAccuracy: metricStats((s) => s.secondaryTask?.accuracy),
      secondaryTaskResponseTimeMs: metricStats((s) => s.secondaryTask?.responseTimeMs),
      susScore: metricStats((s) => s.questionnaire?.sus?.totalScore),
      rawTlxScore: metricStats((s) => s.questionnaire?.rawTlx?.meanScore)
    }
  };
}
