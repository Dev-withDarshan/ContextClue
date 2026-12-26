import { render, screen, fireEvent, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SCENARIOS } from '../data/scenarios.js';
import {
  PROTOCOL_VERSION,
  SESSION_STATUSES,
  SESSION_TYPES,
  validateSessionRecord
} from '../engine/index.js';
import { removeStoredKey, saveEvaluationSession, STORAGE_KEYS } from '../state/storage.js';
import { TrialRunner } from '../components/trial/TrialRunner.jsx';

function makeCompletedRecord(overrides = {}) {
  return {
    schemaVersion: 1,
    sessionId: 'final_sess_1',
    participantId: 'P01',
    sessionType: SESSION_TYPES.FORMAL,
    protocolVersion: PROTOCOL_VERSION,
    counterbalanceOrder: 1,
    trialNumber: 1,
    consentGiven: true,
    mode: 'A',
    scenarioId: 'S1',
    status: SESSION_STATUSES.COMPLETED,
    timingInvalidated: false,
    exclusionReason: '',
    startedAt: '2027-01-10T10:00:00.000Z',
    interruptedAt: '2027-01-10T10:01:00.000Z',
    resumedAt: '2027-01-10T10:01:10.000Z',
    completedAt: '2027-01-10T10:02:00.000Z',
    telemetry: {
      totalElapsedMs: 120000,
      resumptionLagMs: 4000,
      activeTaskTimeMs: 110000,
      interruptionDurationMs: 10000,
      recoveryNavTimeMs: null,
      constraintCorrectionTimeMs: 4000,
      validationErrors: 0,
      postInterruptionConstraintErrors: 0,
      unnecessaryInteractions: 0
    },
    questionnaire: {
      status: 'completed',
      sus: { responses: [4, 2, 4, 2, 4, 2, 5, 2, 4, 2], totalScore: 77.5 },
      rawTlx: {
        dimensions: { mental: 20, physical: 20, temporal: 20, performance: 20, effort: 20, frustration: 20 },
        meanScore: 20
      }
    },
    events: [
      { eventId: 'e1', type: 'trial_start', monotonicMs: 100 },
      { eventId: 'e2', type: 'interruption_return', monotonicMs: 500 }
    ],
    ...overrides
  };
}

describe('Final Targeted Release Hardening (FINAL-01 to FINAL-04)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('FINAL-01: displays visible alert error and Retry Withdrawal when active-session deletion throws', () => {
    render(<TrialRunner minInterruptionSec={0} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));
    fireEvent.click(screen.getByRole('button', { name: 'End Session' }));

    const removeSpy = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation((key) => {
      if (key === STORAGE_KEYS.ACTIVE_SESSION) throw new Error('RemoveError');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Withdraw Without Saving' }));
    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByRole('alert')).toHaveTextContent(/withdrawal could not be confirmed/i);
    expect(within(dialog).getByRole('button', { name: 'Retry Withdrawal' })).toBeInTheDocument();
    expect(screen.queryByText(/no participant record was saved/i)).not.toBeInTheDocument();

    // Retry succeeds once storage works again
    removeSpy.mockRestore();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Retry Withdrawal' }));
    expect(screen.getByText(/session withdrawn — no participant record was saved/i)).toBeInTheDocument();
  });

  it('FINAL-02: removeStoredKey attempts deletion directly even when write probe throws', () => {
    window.localStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION, '{"keep":true}');
    // setItem throws (e.g., quota full), removeItem still works
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    const res = removeStoredKey(STORAGE_KEYS.ACTIVE_SESSION);
    expect(res).toEqual({ ok: true, reason: 'removed' });
    expect(window.localStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION)).toBeNull();
  });

  it('FINAL-03: rejects completed session without completed questionnaire while allowing incomplete/abandoned', () => {
    expect(
      validateSessionRecord(makeCompletedRecord({ questionnaire: null })).reason
    ).toBe('missing_completed_questionnaire');
    expect(
      validateSessionRecord(makeCompletedRecord({ questionnaire: { status: 'incomplete' } })).reason
    ).toBe('missing_completed_questionnaire');
    expect(
      validateSessionRecord(
        makeCompletedRecord({
          status: SESSION_STATUSES.INCOMPLETE,
          questionnaire: { status: 'incomplete', sus: null, rawTlx: null }
        })
      ).valid
    ).toBe(true);
    expect(
      validateSessionRecord(
        makeCompletedRecord({
          status: SESSION_STATUSES.ABANDONED,
          questionnaire: null
        })
      ).valid
    ).toBe(true);
  });

  it('FINAL-04: never reopens an already-finalized active session and cleans stale key', () => {
    const finalized = makeCompletedRecord({ sessionId: 'already_done_1' });
    expect(saveEvaluationSession(finalized).ok).toBe(true);

    window.localStorage.setItem(
      STORAGE_KEYS.ACTIVE_SESSION,
      JSON.stringify({
        schemaVersion: 1,
        protocolVersion: PROTOCOL_VERSION,
        trialId: 'already_done_1',
        mode: 'A',
        scenarioId: 'S1',
        state: 'completed',
        liveEnv: { ...SCENARIOS.S1.initialEnv }
      })
    );

    render(<TrialRunner minInterruptionSec={0} />);
    expect(screen.getByRole('heading', { name: 'Start a Guided Session' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /usability & workload feedback/i })).not.toBeInTheDocument();
    expect(window.localStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION)).toBeNull();
  });
});
