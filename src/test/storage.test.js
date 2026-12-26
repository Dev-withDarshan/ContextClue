import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearScenarioDraft,
  loadScenarioDraft,
  readStoredJson,
  saveScenarioDraft,
  STORAGE_KEYS,
  STORAGE_SCHEMA_VERSION,
  writeStoredJson
} from '../state/storage.js';

describe('storage schema validation & resilience (IA-004)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('rejects corrupt JSON safely', () => {
    window.localStorage.setItem(STORAGE_KEYS.draftForScenario('S1'), '{broken-json');
    const result = loadScenarioDraft('S1');
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('corrupt');
    expect(result.value).toBeNull();
  });

  it('rejects valid JSON with invalid object structure', () => {
    window.localStorage.setItem(STORAGE_KEYS.draftForScenario('S1'), JSON.stringify(['not', 'an', 'object']));
    expect(loadScenarioDraft('S1').reason).toBe('invalid_shape');

    window.localStorage.setItem(
      STORAGE_KEYS.draftForScenario('S1'),
      JSON.stringify({ schemaVersion: 1, scenarioId: 'S1', stepIndex: 9, values: {}, status: 'in_progress' })
    );
    expect(loadScenarioDraft('S1').reason).toBe('invalid_step');

    window.localStorage.setItem(
      STORAGE_KEYS.draftForScenario('S1'),
      JSON.stringify({ schemaVersion: 1, scenarioId: 'S1', stepIndex: 0, values: 'bad', status: 'in_progress' })
    );
    expect(loadScenarioDraft('S1').reason).toBe('invalid_values');
  });

  it('rejects unsupported schema versions and scenario mismatches', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.draftForScenario('S1'),
      JSON.stringify({ schemaVersion: 99, scenarioId: 'S1', stepIndex: 0, values: {}, status: 'in_progress' })
    );
    expect(loadScenarioDraft('S1').reason).toBe('unsupported_version');

    window.localStorage.setItem(
      STORAGE_KEYS.draftForScenario('S1'),
      JSON.stringify({ schemaVersion: 1, scenarioId: 'S2', stepIndex: 0, values: {}, status: 'in_progress' })
    );
    expect(loadScenarioDraft('S1').reason).toBe('scenario_mismatch');
  });

  it('handles unavailable localStorage and write/quota errors gracefully', () => {
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(readStoredJson(STORAGE_KEYS.SESSIONS, [])).toEqual({
      value: [],
      ok: false,
      reason: 'unavailable'
    });
    expect(writeStoredJson(STORAGE_KEYS.SESSIONS, [])).toEqual({
      ok: false,
      reason: 'unavailable'
    });
    setSpy.mockRestore();

    // Probe succeeds, real write throws
    let calls = 0;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      calls += 1;
      if (calls >= 2) {
        throw new Error('QuotaExceededError');
      }
    });
    expect(writeStoredJson(STORAGE_KEYS.SESSIONS, [{ id: 1 }])).toEqual({
      ok: false,
      reason: 'write_failed'
    });
  });

  it('isolates S1 and S2 drafts independently', () => {
    expect(STORAGE_SCHEMA_VERSION).toBe(1);
    saveScenarioDraft('S1', { stepIndex: 1, values: { requesterRef: 'LAB-101' }, status: 'in_progress' });
    saveScenarioDraft('S2', { stepIndex: 2, values: { requesterRef: 'LAB-202' }, status: 'in_progress' });

    clearScenarioDraft('S1');
    expect(loadScenarioDraft('S1').value).toBeNull();
    const s2 = loadScenarioDraft('S2');
    expect(s2.ok).toBe(true);
    expect(s2.value.values.requesterRef).toBe('LAB-202');
  });
});
