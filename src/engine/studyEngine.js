/**
 * Formal study session management, four-order counterbalancing, duplicate prevention,
 * paired participant matching, and conservative descriptive statistics.
 * Never converts missing values into 0 and keeps demo/pilot records strictly separated.
 */

export const PROTOCOL_VERSION = '1.0';

export const SESSION_TYPES = {
  DEMO: 'demo',
  PILOT: 'pilot',
  FORMAL: 'formal'
};

export const COUNTERBALANCE_ORDERS = [
  {
    order: 1,
    label: 'Order 1',
    trials: [
      { mode: 'A', scenarioId: 'S1' },
      { mode: 'B', scenarioId: 'S2' }
    ]
  },
  {
    order: 2,
    label: 'Order 2',
    trials: [
      { mode: 'B', scenarioId: 'S1' },
      { mode: 'A', scenarioId: 'S2' }
    ]
  },
  {
    order: 3,
    label: 'Order 3',
    trials: [
      { mode: 'A', scenarioId: 'S2' },
      { mode: 'B', scenarioId: 'S1' }
    ]
  },
  {
    order: 4,
    label: 'Order 4',
    trials: [
      { mode: 'B', scenarioId: 'S2' },
      { mode: 'A', scenarioId: 'S1' }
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

/**
 * Deterministic 4-order counterbalancing suggestion from participant sequence (e.g., P01 -> Order 1, P04 -> Order 4).
 */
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

export function hasDuplicateTrial(sessions, { participantId, sessionType, mode, scenarioId }) {
  const pid = normalizeParticipantId(participantId);
  return (sessions || []).some(
    (s) =>
      s.sessionType === sessionType &&
      normalizeParticipantId(s.participantId) === pid &&
      s.mode === mode &&
      s.scenarioId === scenarioId &&
      s.status !== 'abandoned'
  );
}

export function isEligibleFormalTrial(record) {
  return (
    record &&
    record.sessionType === SESSION_TYPES.FORMAL &&
    record.status === 'completed' &&
    !record.timingInvalidated &&
    !record.exclusionReason
  );
}

export function validateSessionRecord(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { valid: false, reason: 'invalid_shape' };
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
  if (record.mode !== 'A' && record.mode !== 'B') {
    return { valid: false, reason: 'invalid_mode' };
  }
  if (record.scenarioId !== 'S1' && record.scenarioId !== 'S2') {
    return { valid: false, reason: 'invalid_scenario' };
  }
  const t = record.telemetry || {};
  for (const key of [
    'resumptionLagMs',
    'activeTaskTimeMs',
    'interruptionDurationMs',
    'recoveryNavTimeMs',
    'postInterruptionConstraintErrors',
    'unnecessaryInteractions'
  ]) {
    if (t[key] !== null && t[key] !== undefined && (typeof t[key] !== 'number' || !Number.isFinite(t[key]) || t[key] < 0)) {
      return { valid: false, reason: 'invalid_timing' };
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

export function buildEvaluationSummary(sessions, sessionTypeFilter = SESSION_TYPES.FORMAL) {
  const scoped = (sessions || []).filter((s) => s.sessionType === sessionTypeFilter);
  const excluded = scoped.filter(
    (s) => s.status !== 'completed' || s.timingInvalidated || Boolean(s.exclusionReason)
  );
  const eligible = scoped.filter(
    (s) => s.status === 'completed' && !s.timingInvalidated && !s.exclusionReason
  );

  // Pair participants who completed BOTH eligible Mode A and Mode B
  const byParticipant = new Map();
  for (const s of eligible) {
    const pid = normalizeParticipantId(s.participantId);
    if (!byParticipant.has(pid)) byParticipant.set(pid, {});
    const slot = byParticipant.get(pid);
    if (!slot[s.mode]) slot[s.mode] = s;
  }

  const pairs = [];
  let incompletePairs = 0;
  for (const [participantId, slot] of byParticipant.entries()) {
    if (slot.A && slot.B) {
      pairs.push({ participantId, modeA: slot.A, modeB: slot.B });
    } else {
      incompletePairs += 1;
    }
  }

  const metricStats = (getter) => {
    const aVals = pairs.map((p) => getter(p.modeA));
    const bVals = pairs.map((p) => getter(p.modeB));
    const diffVals = pairs
      .map((p) => {
        const a = getter(p.modeA);
        const b = getter(p.modeB);
        return typeof a === 'number' && typeof b === 'number' ? b - a : null;
      })
      .filter((d) => d !== null);
    return {
      modeA: computeDescriptiveStats(aVals),
      modeB: computeDescriptiveStats(bVals),
      diffBMinusA: computeDescriptiveStats(diffVals)
    };
  };

  return {
    sessionType: sessionTypeFilter,
    totalRecords: scoped.length,
    eligibleCount: eligible.length,
    excludedCount: excluded.length,
    pairedParticipants: pairs.length,
    incompletePairs,
    pairs,
    excluded,
    metrics: {
      resumptionLagMs: metricStats((s) => s.telemetry?.resumptionLagMs),
      activeTaskTimeMs: metricStats((s) => s.telemetry?.activeTaskTimeMs),
      validationErrors: metricStats((s) => s.telemetry?.validationErrors),
      postInterruptionConstraintErrors: metricStats((s) => s.telemetry?.postInterruptionConstraintErrors),
      susScore: metricStats((s) => s.questionnaire?.sus?.totalScore),
      rawTlxScore: metricStats((s) => s.questionnaire?.rawTlx?.meanScore)
    }
  };
}
