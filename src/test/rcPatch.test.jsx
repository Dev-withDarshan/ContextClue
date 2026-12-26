import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SCENARIOS } from '../data/scenarios.js';
import {
  buildEvaluationSummary,
  computePostInterruptionMetrics,
  PROTOCOL_VERSION,
  SESSION_STATUSES,
  SESSION_TYPES,
  validateSessionRecord
} from '../engine/index.js';
import { validateFieldWithCode } from '../engine/validation.js';
import { loadEvaluationSessions, saveEvaluationSession, STORAGE_KEYS } from '../state/storage.js';
import { TrialRunner } from '../components/trial/TrialRunner.jsx';
import { RunTaskPage } from '../pages/RunTaskPage.jsx';

function makeValidRecord(overrides = {}) {
  return {
    schemaVersion: 1,
    sessionId: 'rc_sess_1',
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

function moveToStep3InFormalP01() {
  fireEvent.click(screen.getByLabelText(/Formal Study/i));
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));

  fireEvent.change(screen.getByLabelText(/requester reference code/i), { target: { value: 'LAB-104' } });
  fireEvent.change(screen.getByLabelText(/conference name/i), { target: { value: 'HCI Symposium' } });
  fireEvent.change(screen.getByLabelText(/departure date/i), { target: { value: '2027-02-10' } });
  fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));

  fireEvent.change(screen.getByLabelText(/primary transport mode/i), { target: { value: 'rail' } });
  fireEvent.change(screen.getByLabelText(/preferred carrier or hotel/i), { target: { value: 'Hotel A' } });
  fireEvent.change(screen.getByLabelText(/number of lodging nights/i), { target: { value: '2' } });
  fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));
}

describe('Final Release Candidate Patch Regressions (RC-001 to RC-009)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('RC-001: Formal session enforces standardized USD 200 quote before triggering interruption', () => {
    render(<TrialRunner minInterruptionSec={0} />);
    moveToStep3InFormalP01();

    const unitInput = screen.getByLabelText(/estimated lodging cost/i);
    fireEvent.change(unitInput, { target: { value: '100' } });
    fireEvent.blur(unitInput);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    fireEvent.change(unitInput, { target: { value: '200' } });
    fireEvent.blur(unitInput);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('RC-002 & RC-008: End Session offers 3 explicit choices and reports failed active-session cleanup honestly', () => {
    render(<TrialRunner minInterruptionSec={0} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));
    fireEvent.click(screen.getByRole('button', { name: 'End Session' }));

    expect(screen.getByRole('button', { name: 'Return to Session' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Record as Abandoned' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Withdraw Without Saving' })).toBeInTheDocument();

    // Simulate removeItem failure during abandon
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation((key) => {
      if (key === STORAGE_KEYS.ACTIVE_SESSION) throw new Error('RemoveFailed');
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record as Abandoned' }));
    expect(loadEvaluationSessions().value).toHaveLength(1);
    expect(screen.getByText(/could not clear the previous active-session key/i)).toBeInTheDocument();
  });

  it('RC-003: corrupt active session with draftSnapshot.stepIndex = 99 renders safe recovery instead of crashing', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.ACTIVE_SESSION,
      JSON.stringify({
        schemaVersion: 1,
        protocolVersion: PROTOCOL_VERSION,
        trialId: 'bad_active',
        mode: 'A',
        scenarioId: 'S1',
        state: 'active',
        liveEnv: { ...SCENARIOS.S1.initialEnv },
        draftSnapshot: { stepIndex: 99, values: {} }
      })
    );

    render(<TrialRunner minInterruptionSec={0} />);
    expect(screen.getByRole('heading', { name: /could not be restored/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /clear invalid active session/i })).toBeInTheDocument();
  });

  it('RC-004: Mode B Demo conflicts with existing Mode A Demo and clears intent on Resume', () => {
    const onClearDemo = vi.fn();
    const { rerender } = render(<TrialRunner minInterruptionSec={0} initialDemoMode="A" onClearDemo={onClearDemo} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));

    rerender(<TrialRunner minInterruptionSec={0} initialDemoMode="B" onClearDemo={onClearDemo} />);
    expect(screen.getByRole('heading', { name: /already in progress/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Resume Existing Session' }));
    expect(onClearDemo).toHaveBeenCalled();
    expect(screen.queryByRole('heading', { name: /already in progress/i })).not.toBeInTheDocument();
  });

  it('RC-005: switching Practice Form <-> Guided Session does NOT flag an active formal trial as reloaded', () => {
    render(<RunTaskPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Guided Session' }));
    fireEvent.click(screen.getByLabelText(/Formal Study/i));
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));

    fireEvent.click(screen.getByRole('button', { name: 'Practice Form' }));
    fireEvent.click(screen.getByRole('button', { name: 'Guided Session' }));
    expect(screen.queryByText(/session reloaded/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/timing flagged/i)).not.toBeInTheDocument();
  });

  it('RC-006: rejects null consent, trialNumber 99, empty completed questionnaire, active > total, bad timestamps, negative monotonic', () => {
    expect(validateSessionRecord(makeValidRecord({ consentGiven: null })).reason).toBe('invalid_consent');
    expect(validateSessionRecord(makeValidRecord({ trialNumber: 99 })).reason).toBe('invalid_trial_number');
    expect(
      validateSessionRecord(makeValidRecord({ questionnaire: { status: 'completed' } })).reason
    ).toBe('invalid_sus_score');
    expect(
      validateSessionRecord(
        makeValidRecord({ telemetry: { totalElapsedMs: 1000, activeTaskTimeMs: 5000 } })
      ).reason
    ).toBe('invalid_timing');
    expect(
      validateSessionRecord(
        makeValidRecord({
          interruptedAt: '2027-01-10T10:05:00.000Z',
          completedAt: '2027-01-10T10:02:00.000Z'
        })
      ).reason
    ).toBe('non_chronological_timestamps');
    expect(
      validateSessionRecord(
        makeValidRecord({ events: [{ eventId: 'neg', type: 'trial_start', monotonicMs: -1 }] })
      ).reason
    ).toBe('invalid_event_monotonic');
  });

  it('RC-007: enforces true idempotency vs conflicting duplicate ID and rejects ambiguous duplicate pairs', () => {
    const rec = makeValidRecord();
    expect(saveEvaluationSession(rec)).toEqual({ ok: true, reason: 'saved' });
    expect(saveEvaluationSession(rec)).toEqual({ ok: true, reason: 'duplicate_noop' });
    expect(saveEvaluationSession({ ...rec, mode: 'B' })).toEqual({
      ok: false,
      reason: 'conflicting_duplicate_id'
    });

    const summary = buildEvaluationSummary(
      [
        makeValidRecord({ sessionId: 'dup1', participantId: 'P01', mode: 'A', scenarioId: 'S1' }),
        makeValidRecord({ sessionId: 'dup2', participantId: 'P01', mode: 'A', scenarioId: 'S1' }),
        makeValidRecord({ sessionId: 'b1', participantId: 'P01', mode: 'B', scenarioId: 'S2' })
      ],
      SESSION_TYPES.FORMAL
    );
    expect(summary.pairedParticipants).toBe(0);
    expect(summary.invalidPairs).toBe(1);
  });

  it('RC-009: uses explicit validation errorCode and catches backward moves between unrelated completed steps', () => {
    const unitField = SCENARIOS.S1.steps[2].fields[0];
    expect(validateFieldWithCode(unitField, '', {}, SCENARIOS.S1.initialEnv).code).toBe('required');
    expect(validateFieldWithCode(unitField, '200', {}, { ...SCENARIOS.S1.initialEnv, unitCap: 180 }).code).toBe('unit_cap');

    const events = [
      { eventId: 'r1', type: 'interruption_return', stepIndex: 2 },
      { eventId: 'b1', type: 'step_nav', stepIndex: 1, meta: { isUserInitiated: true, fromStepIndex: 2 } },
      { eventId: 'b2', type: 'step_nav', stepIndex: 0, meta: { isUserInitiated: true, fromStepIndex: 1 } }, // Step 2 -> Step 1 unrelated backtrack
      { eventId: 'f1', type: 'step_nav', stepIndex: 2, meta: { isUserInitiated: true, fromStepIndex: 0 } }  // forward corrective
    ];
    expect(computePostInterruptionMetrics(events, { affectedStepIndex: 2 })).toEqual({
      postInterruptionConstraintErrors: 0,
      unnecessaryInteractions: 2
    });
  });
});
