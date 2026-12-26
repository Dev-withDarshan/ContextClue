/**
 * Versioned, schema-validated localStorage persistence (schema v1).
 * Handles corrupt JSON, structurally invalid objects, unsupported schema versions,
 * unavailable storage, and write/quota errors gracefully without throwing.
 */

export const STORAGE_SCHEMA_VERSION = 1;

export const STORAGE_KEYS = {
  ACTIVE_SESSION: 'contextclue_v1_active_session',
  SESSIONS: 'contextclue_v1_sessions',
  META: 'contextclue_v1_meta',
  draftForScenario: (scenarioId) => `contextclue_v1_draft_${scenarioId}`
};

const VALID_SCENARIO_IDS = new Set(['S1', 'S2']);
const VALID_DRAFT_STATUSES = new Set(['in_progress', 'submitted']);

function isPlainObject(val) {
  return val !== null && typeof val === 'object' && !Array.isArray(val);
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

export function removeStoredKey(key) {
  if (!isLocalStorageAvailable()) {
    return { ok: false, reason: 'unavailable' };
  }
  try {
    window.localStorage.removeItem(key);
    return { ok: true, reason: 'removed' };
  } catch {
    return { ok: false, reason: 'remove_failed' };
  }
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
