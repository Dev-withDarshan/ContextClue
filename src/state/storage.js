/**
 * Lightweight versioned localStorage module (schema v1).
 * Milestone 2 implements safe schema checks and fallback handling only.
 * Full session/event persistence will be wired in Milestones 3-5.
 */

export const STORAGE_SCHEMA_VERSION = 1;

export const STORAGE_KEYS = {
  ACTIVE_SESSION: 'contextclue_v1_active_session',
  SESSIONS: 'contextclue_v1_sessions',
  META: 'contextclue_v1_meta'
};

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

export function readStoredJson(key, fallbackValue) {
  if (!isLocalStorageAvailable()) {
    return { value: fallbackValue, ok: false, reason: 'unavailable' };
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      return { value: fallbackValue, ok: true, reason: 'empty' };
    }
    const parsed = JSON.parse(raw);
    return { value: parsed, ok: true, reason: 'loaded' };
  } catch {
    return { value: fallbackValue, ok: false, reason: 'corrupt' };
  }
}
