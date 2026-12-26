import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SCENARIOS } from '../data/scenarios.js';
import {
  buildEvaluationSummary,
  computePostInterruptionMetrics,
  createContextCapsule,
  createInteractionEvent,
  EVENT_TYPES,
  getNextRequiredTrial,
  isResumptionStopEvent,
  PROTOCOL_VERSION,
  serializeEventLogsToJson,
  SESSION_STATUSES,
  SESSION_TYPES,
  validateSessionRecord
} from '../engine/index.js';
import { saveEvaluationSession, STORAGE_KEYS } from '../state/storage.js';
import { TrialRunner } from '../components/trial/TrialRunner.jsx';

function makeValidRecord(overrides = {}) {
  return {
    schemaVersion: 1,
    sessionId: `sess_${Math.random().toString(36).slice(2, 8)}`,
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
      { eventId: 'e1', type: 'trial_start' },
      { eventId: 'e2', type: 'interruption_return' }
    ],
    ...overrides
  };
}

describe('Milestone 7 independent audit remediation (IA-016 to IA-026)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('IA-016: enforces all 4 counterbalance orders and allows retry of abandoned trials', () => {
    const p1 = getNextRequiredTrial([], 'P01', SESSION_TYPES.FORMAL);
    expect(p1.orderDef.order).toBe(1);
    expect(p1.nextTrial).toEqual({ trialNumber: 1, mode: 'A', scenarioId: 'S1' });

    const afterP1T1 = [makeValidRecord({ participantId: 'P01', mode: 'A', scenarioId: 'S1' })];
    expect(getNextRequiredTrial(afterP1T1, 'P01', SESSION_TYPES.FORMAL).nextTrial).toEqual({
      trialNumber: 2,
      mode: 'B',
      scenarioId: 'S2'
    });

    // Abandoned trial can be retried
    const withAbandoned = [
      makeValidRecord({ participantId: 'P02', mode: 'B', scenarioId: 'S1', status: SESSION_STATUSES.ABANDONED })
    ];
    expect(getNextRequiredTrial(withAbandoned, 'P02', SESSION_TYPES.FORMAL).nextTrial).toEqual({
      trialNumber: 1,
      mode: 'B',
      scenarioId: 'S1'
    });

    expect(getNextRequiredTrial([], 'P03', SESSION_TYPES.FORMAL).nextTrial).toEqual({
      trialNumber: 1,
      mode: 'A',
      scenarioId: 'S2'
    });
    expect(getNextRequiredTrial([], 'P04', SESSION_TYPES.FORMAL).nextTrial).toEqual({
      trialNumber: 1,
      mode: 'B',
      scenarioId: 'S2'
    });
  });

  it('IA-019: never silently overwrites corrupt session history on save', () => {
    window.localStorage.setItem(STORAGE_KEYS.SESSIONS, '{corrupt-history');
    const res = saveEvaluationSession(makeValidRecord());
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('corrupt_history');
    expect(window.localStorage.getItem(STORAGE_KEYS.SESSIONS)).toBe('{corrupt-history');
  });

  it('IA-020: rejects invalid protocol version, tampered SUS score, negative counter, and duplicate eventId', () => {
    expect(validateSessionRecord(makeValidRecord({ protocolVersion: '0.9' })).reason).toBe(
      'unsupported_protocol_version'
    );
    expect(
      validateSessionRecord(
        makeValidRecord({
          questionnaire: { status: 'completed', sus: { responses: [4, 2, 4, 2, 4, 2, 5, 2, 4, 2], totalScore: 99 } }
        })
      ).reason
    ).toBe('invalid_sus_score');
    expect(
      validateSessionRecord(makeValidRecord({ telemetry: { validationErrors: -1 } })).reason
    ).toBe('invalid_counter');
    expect(
      validateSessionRecord(
        makeValidRecord({
          events: [
            { eventId: 'dup', type: 'trial_start' },
            { eventId: 'dup', type: 'interruption_return' }
          ]
        })
      ).reason
    ).toBe('duplicate_event_id');
  });

  it('IA-021: computes paired metric means only from identical matched subsets and rejects same-scenario pairs', () => {
    const sessions = [
      // P01: Mode A has resumptionLagMs, Mode B missing -> MUST NOT include P01 in resumptionLagMs mean!
      makeValidRecord({
        sessionId: 'p1a',
        participantId: 'P01',
        mode: 'A',
        scenarioId: 'S1',
        telemetry: { resumptionLagMs: 9000, activeTaskTimeMs: 100000 }
      }),
      makeValidRecord({
        sessionId: 'p1b',
        participantId: 'P01',
        mode: 'B',
        scenarioId: 'S2',
        telemetry: { resumptionLagMs: null, activeTaskTimeMs: 90000 }
      }),
      // P02: same-scenario pair -> rejected
      makeValidRecord({ sessionId: 'p2a', participantId: 'P02', mode: 'A', scenarioId: 'S1' }),
      makeValidRecord({ sessionId: 'p2b', participantId: 'P02', mode: 'B', scenarioId: 'S1' })
    ];

    const summary = buildEvaluationSummary(sessions, SESSION_TYPES.FORMAL);
    expect(summary.pairedParticipants).toBe(1);
    expect(summary.invalidPairs).toBe(1);
    expect(summary.metrics.resumptionLagMs.modeA.n).toBe(0);
    expect(summary.metrics.resumptionLagMs.modeB.n).toBe(0);
    expect(summary.metrics.resumptionLagMs.modeA.mean).toBeNull();
    expect(summary.metrics.activeTaskTimeMs.modeA.n).toBe(1);
    expect(summary.metrics.activeTaskTimeMs.diffBMinusA.mean).toBe(-10000);
  });

  it('IA-022: ignores unrelated date errors, counts only changed unitCap errors, and exports event JSON', () => {
    const events = [
      { eventId: 'r1', type: 'interruption_return', stepIndex: 2 },
      { eventId: 'd1', type: 'validation_error', stepIndex: 0, fieldId: 'targetDate', meta: { constraintError: true, constraintKey: 'deadline' } },
      { eventId: 'u1', type: 'validation_error', stepIndex: 2, fieldId: 'unitCost', meta: { constraintError: true, constraintKey: 'unitCap' } },
      { eventId: 'n1', type: 'step_nav', stepIndex: 1, meta: { isUserInitiated: false, fromStepIndex: 2 } } // auto nav ignored
    ];
    expect(computePostInterruptionMetrics(events, { affectedStepIndex: 2, changedConstraintKeys: ['unitCap'] })).toEqual({
      postInterruptionConstraintErrors: 1,
      unnecessaryInteractions: 0
    });

    expect(
      isResumptionStopEvent(
        createInteractionEvent(EVENT_TYPES.FIELD_COMMIT, { fieldId: 'reviewNote', isValid: true, didChange: true, isUserInitiated: true })
      )
    ).toBe(false);
    expect(
      isResumptionStopEvent(
        createInteractionEvent(EVENT_TYPES.FIELD_COMMIT, { fieldId: 'unitCost', isValid: true, didChange: true, isUserInitiated: true })
      )
    ).toBe(true);

    const exported = JSON.parse(serializeEventLogsToJson([makeValidRecord({ sessionId: 'evt_exp' })]));
    expect(exported.records[0].sessionId).toBe('evt_exp');
    expect(exported.records[0].events).toHaveLength(2);
  });

  it('IA-024: resets informed consent when participant ID or session type changes', () => {
    render(<TrialRunner minInterruptionSec={0} />);
    fireEvent.click(screen.getByLabelText(/Formal Study/i));
    const consentBox = screen.getByRole('checkbox');
    fireEvent.click(consentBox);
    expect(consentBox).toBeChecked();

    fireEvent.change(screen.getByLabelText(/anonymous participant id/i), { target: { value: 'P02' } });
    expect(consentBox).not.toBeChecked();
  });

  it('IA-026: ContextCapsule distinguishes completed, invalid, and pending steps via validation', () => {
    const capsule = createContextCapsule({
      trialId: 'cap_test',
      scenario: SCENARIOS.S1,
      stepIndex: 2,
      visitedMaxStep: 2,
      values: {
        // Step 1 valid
        requesterRef: 'LAB-104',
        title: 'HCI Symposium',
        targetDate: '2027-02-10',
        // Step 2 invalid (missing vendor/quantity)
        category: 'rail'
      },
      lastFieldId: 'unitCost',
      envSnapshot: SCENARIOS.S1.initialEnv
    });
    expect(capsule.completedSteps.map((s) => s.index)).toEqual([0]);
    expect(capsule.invalidSteps.map((s) => s.index)).toEqual([1]);
    expect(capsule.pendingSteps.map((s) => s.index)).toEqual([2, 3]);
  });
});
