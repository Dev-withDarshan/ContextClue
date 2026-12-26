/**
 * Versioned, schema-validated localStorage persistence (schema v1).
 * Handles corrupt JSON, structurally invalid objects, invalid submitted records,
 * unsupported schema versions, unavailable storage, and write/delete errors gracefully.
 */

import { SCENARIOS } from '../data/scenarios.js';
import { validateAllSteps } from '../engine/validation.js';
import { validateSessionRecord } from '../engine/studyEngine.js';

export const STORAGE_SCHEMA_VERSION = 1;

export const STORAGE_KEYS = {
  ACTIVE_SESSION: 'contextclue_v1_active_session',
  ACTIVE_SCENARIO: 'contextclue_v1_active_scenario',
  SESSIONS: 'contextclue_v1_sessions',
  META: 'contextclue_v1_meta',
  draftForScenario: (scenarioId) => `contextclue_v1_draft_${scenarioId}`
};

const VALID_SCENARIO_IDS = new Set(['S1', 'S2']);
const VALID_DRAFT_STATUSES = new Set(['in_progress', 'submitted']);

function isPlainObject(val) {
  return val !== null && typeof val === 'object' && !Array.isArray(val);
}

function isValidIsoTimestamp(val) {
  return typeof val === 'string' && val.trim().length > 0 && !Number.isNaN(Date.parse(val));
}

export function isLocalStorageAvailable() {
  try {
    const probeKey = '__contextclue_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

export function validateDraftShape(payload, expectedScenarioId) {
  if (!isPlainObject(payload)) {
    return { valid: false, reason: 'invalid_shape' };
  }
  if (payload.schemaVersion !== STORAGE_SCHEMA_VERSION) {
    return { valid: false, reason: 'unsupported_version' };
  }
  if (!VALID_SCENARIO_IDS.has(payload.scenarioId)) {
    return { valid: false, reason: 'invalid_scenario' };
  }
  if (expectedScenarioId && payload.scenarioId !== expectedScenarioId) {
    return { valid: false, reason: 'scenario_mismatch' };
  }
  if (!Number.isInteger(payload.stepIndex) || payload.stepIndex < 0 || payload.stepIndex > 3) {
    return { valid: false, reason: 'invalid_step' };
  }
  if (!isPlainObject(payload.values)) {
    return { valid: false, reason: 'invalid_values' };
  }
  if (!VALID_DRAFT_STATUSES.has(payload.status)) {
    return { valid: false, reason: 'invalid_status' };
  }
  if (payload.refreshCount !== undefined && (!Number.isInteger(payload.refreshCount) || payload.refreshCount < 0)) {
    return { valid: false, reason: 'invalid_refresh_count' };
  }

  // Validate individual field keys and primitive value types against scenario definition
  const scenarioDef = SCENARIOS[payload.scenarioId];
  const allowedFields = new Map();
  for (const step of scenarioDef.steps) {
    for (const field of step.fields) {
      allowedFields.set(field.id, field);
    }
  }

  for (const [key, val] of Object.entries(payload.values)) {
    const fieldDef = allowedFields.get(key);
    if (!fieldDef) {
      return { valid: false, reason: 'invalid_field_key' };
    }
    if (fieldDef.type === 'checkbox') {
      if (typeof val !== 'boolean') {
        return { valid: false, reason: 'invalid_field_type' };
      }
    } else if (typeof val !== 'string') {
      return { valid: false, reason: 'invalid_field_type' };
    }
  }

  // IA-008: Strict checks for submitted drafts so incomplete records never masquerade as submitted
  if (payload.status === 'submitted') {
    if (typeof payload.submissionId !== 'string' || payload.submissionId.trim().length === 0) {
      return { valid: false, reason: 'missing_submission_metadata' };
    }
    if (!isValidIsoTimestamp(payload.submittedAt)) {
      return { valid: false, reason: 'missing_submission_metadata' };
    }
    const formCheck = validateAllSteps(scenarioDef, payload.values, scenarioDef.initialEnv);
    if (!formCheck.valid) {
      return { valid: false, reason: 'invalid_submitted_values' };
    }
  }

  return { valid: true, reason: 'ok' };
}

export function readStoredJson(key, fallbackValue, validator = null) {
  if (!isLocalStorageAvailable()) {
    return { value: fallbackValue, ok: false, reason: 'unavailable' };
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      return { value: fallbackValue, ok: true, reason: 'empty' };
    }
    const parsed = JSON.parse(raw);
    if (typeof validator === 'function') {
      const check = validator(parsed);
      if (!check.valid) {
        return { value: fallbackValue, ok: false, reason: check.reason };
      }
    }
    return { value: parsed, ok: true, reason: 'loaded' };
  } catch {
    return { value: fallbackValue, ok: false, reason: 'corrupt' };
  }
}

export function writeStoredJson(key, value) {
  if (!isLocalStorageAvailable()) {
    return { ok: false, reason: 'unavailable' };
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true, reason: 'saved' };
  } catch {
    return { ok: false, reason: 'write_failed' };
  }
}

/**
 * FINAL-02: Attempt removeItem directly without gating behind a write probe
 * (storage may still permit deletion even when quota is full or setItem throws).
 */
export function removeStoredKey(key) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ok: false, reason: 'unavailable' };
    }
    window.localStorage.removeItem(key);
    try {
      const stillPresent = window.localStorage.getItem(key);
      if (stillPresent !== null) {
        return { ok: false, reason: 'remove_failed' };
      }
    } catch {
      // If getItem throws after removeItem succeeded, removal itself completed
    }
    return { ok: true, reason: 'removed' };
  } catch {
    return { ok: false, reason: 'remove_failed' };
  }
}

export function loadActiveScenarioId() {
  const res = readStoredJson(STORAGE_KEYS.ACTIVE_SCENARIO, 'S1', (val) => ({
    valid: VALID_SCENARIO_IDS.has(val),
    reason: VALID_SCENARIO_IDS.has(val) ? 'ok' : 'invalid_scenario'
  }));
  return res.ok && VALID_SCENARIO_IDS.has(res.value) ? res.value : 'S1';
}

export function saveActiveScenarioId(scenarioId) {
  if (!VALID_SCENARIO_IDS.has(scenarioId)) {
    return { ok: false, reason: 'invalid_scenario' };
  }
  return writeStoredJson(STORAGE_KEYS.ACTIVE_SCENARIO, scenarioId);
}

export function loadScenarioDraft(scenarioId) {
  const key = STORAGE_KEYS.draftForScenario(scenarioId);
  return readStoredJson(key, null, (payload) => validateDraftShape(payload, scenarioId));
}

export function saveScenarioDraft(scenarioId, draft) {
  const payload = {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    scenarioId,
    stepIndex: draft.stepIndex,
    values: draft.values,
    status: draft.status,
    submissionId: draft.submissionId || null,
    submittedAt: draft.submittedAt || null,
    refreshCount: Number.isInteger(draft.refreshCount) ? draft.refreshCount : 0,
    updatedAt: new Date().toISOString()
  };
  const check = validateDraftShape(payload, scenarioId);
  if (!check.valid) {
    return { ok: false, reason: check.reason };
  }
  return writeStoredJson(STORAGE_KEYS.draftForScenario(scenarioId), payload);
}

export function clearScenarioDraft(scenarioId) {
  return removeStoredKey(STORAGE_KEYS.draftForScenario(scenarioId));
}

// Tracks which scenario drafts were already restored in this document lifetime
// so switching scenarios or React remounts never inflate research refreshCount (IA-009).
const seenDraftLoads = new Set();

export function markDraftLoadSeen(scenarioId) {
  const isFirst = !seenDraftLoads.has(scenarioId);
  seenDraftLoads.add(scenarioId);
  return isFirst;
}

export function resetSeenDraftLoads() {
  seenDraftLoads.clear();
}

export function loadEvaluationSessions() {
  return readStoredJson(STORAGE_KEYS.SESSIONS, [], (payload) => {
    if (!Array.isArray(payload)) {
      return { valid: false, reason: 'invalid_shape' };
    }
    const allValid = payload.every((item) => validateSessionRecord(item).valid);
    return { valid: allValid, reason: allValid ? 'ok' : 'invalid_session_record' };
  });
}

function canonicalStringify(val) {
  if (val === null || typeof val !== 'object') {
    return JSON.stringify(val);
  }
  if (Array.isArray(val)) {
    return `[${val.map(canonicalStringify).join(',')}]`;
  }
  const keys = Object.keys(val).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(val[k])}`).join(',')}}`;
}

/**
 * IA-019 + RC-007:
 * - Never silently overwrite corrupt/unsupported session history.
 * - True idempotency ONLY for identical canonical payloads; rejects conflicting same-ID records.
 */
export function saveEvaluationSession(record) {
  const check = validateSessionRecord(record);
  if (!check.valid) {
    return { ok: false, reason: check.reason };
  }
  const loaded = loadEvaluationSessions();
  if (!loaded.ok && loaded.reason !== 'empty') {
    if (loaded.reason === 'unavailable') {
      return { ok: false, reason: 'unavailable' };
    }
    return { ok: false, reason: 'corrupt_history' };
  }
  const current = Array.isArray(loaded.value) ? loaded.value : [];
  const candidate = { ...record, schemaVersion: STORAGE_SCHEMA_VERSION };
  const existing = current.find((s) => s.sessionId === record.sessionId);
  if (existing) {
    if (canonicalStringify(existing) === canonicalStringify(candidate)) {
      return { ok: true, reason: 'duplicate_noop' };
    }
    return { ok: false, reason: 'conflicting_duplicate_id' };
  }
  const next = [...current, candidate];
  return writeStoredJson(STORAGE_KEYS.SESSIONS, next);
}

export function deleteEvaluationSession(sessionId) {
  const loaded = loadEvaluationSessions();
  if (!loaded.ok && loaded.reason !== 'empty') {
    return { ok: false, reason: loaded.reason === 'unavailable' ? 'unavailable' : 'corrupt_history' };
  }
  const current = Array.isArray(loaded.value) ? loaded.value : [];
  const next = current.filter((s) => s.sessionId !== sessionId);
  return writeStoredJson(STORAGE_KEYS.SESSIONS, next);
}

export function clearAllEvaluationSessions() {
  return removeStoredKey(STORAGE_KEYS.SESSIONS);
}
