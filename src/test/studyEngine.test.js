import { describe, expect, it } from 'vitest';
import {
  buildEvaluationSummary,
  computeDescriptiveStats,
  getOrderForParticipant,
  hasDuplicateTrial,
  PROTOCOL_VERSION,
  SESSION_TYPES,
  validateSessionRecord
} from '../engine/studyEngine.js';

function makeSession(overrides = {}) {
  return {
    sessionId: `s_${Math.random()}`,
    participantId: 'P01',
    sessionType: SESSION_TYPES.FORMAL,
    protocolVersion: PROTOCOL_VERSION,
    counterbalanceOrder: 1,
    trialNumber: 1,
    consentGiven: true,
    mode: 'A',
    scenarioId: 'S1',
    status: 'completed',
    timingInvalidated: false,
    exclusionReason: '',
    telemetry: {
      resumptionLagMs: 5000,
      activeTaskTimeMs: 90000,
      interruptionDurationMs: 10000,
      validationErrors: 1,
      postInterruptionConstraintErrors: 0
    },
    questionnaire: {
      status: 'completed',
      sus: { totalScore: 50, responses: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3] },
      rawTlx: { meanScore: 45, dimensions: { mental: 45, physical: 45, temporal: 45, performance: 45, effort: 45, frustration: 45 } }
    },
    ...overrides
  };
}

describe('studyEngine counterbalancing, deduplication & paired stats', () => {
  it('assigns all four counterbalance orders deterministically', () => {
    expect(getOrderForParticipant('P01').order).toBe(1);
    expect(getOrderForParticipant('P02').order).toBe(2);
    expect(getOrderForParticipant('P03').order).toBe(3);
    expect(getOrderForParticipant('P04').order).toBe(4);
    expect(getOrderForParticipant('P05').order).toBe(1);
  });

  it('prevents duplicate non-abandoned trials while permitting retry after abandoned', () => {
    const existing = [
      makeSession({ participantId: 'P01', mode: 'A', scenarioId: 'S1', status: 'completed' }),
      makeSession({ participantId: 'P02', mode: 'A', scenarioId: 'S1', status: 'abandoned' })
    ];
    expect(hasDuplicateTrial(existing, { participantId: 'p01', sessionType: 'formal', mode: 'A', scenarioId: 'S1' })).toBe(true);
    expect(hasDuplicateTrial(existing, { participantId: 'P02', sessionType: 'formal', mode: 'A', scenarioId: 'S1' })).toBe(false);
  });

  it('excludes demo/pilot/invalidated records and never turns missing values into 0', () => {
    const sessions = [
      makeSession({ sessionId: 'a1', participantId: 'P01', mode: 'A', scenarioId: 'S1', telemetry: { resumptionLagMs: 6000, activeTaskTimeMs: 90000 } }),
      makeSession({ sessionId: 'b1', participantId: 'P01', mode: 'B', scenarioId: 'S2', telemetry: { resumptionLagMs: 3000, activeTaskTimeMs: 80000 } }),
      makeSession({ sessionId: 'p2a', participantId: 'P02', mode: 'A', scenarioId: 'S1', timingInvalidated: true }),
      makeSession({ sessionId: 'demo', participantId: 'P99', sessionType: 'demo', mode: 'A', scenarioId: 'S1' }),
      makeSession({ sessionId: 'pilot', participantId: 'P98', sessionType: 'pilot', mode: 'B', scenarioId: 'S2' })
    ];

    const summary = buildEvaluationSummary(sessions, SESSION_TYPES.FORMAL);
    expect(summary.totalRecords).toBe(3);
    expect(summary.eligibleCount).toBe(2);
    expect(summary.excludedCount).toBe(1);
    expect(summary.pairedParticipants).toBe(1);
    expect(summary.metrics.resumptionLagMs.diffBMinusA.mean).toBe(-3000);

    const missingStats = computeDescriptiveStats([null, undefined, NaN]);
    expect(missingStats.n).toBe(0);
    expect(missingStats.mean).toBeNull();
  });

  it('validates session records strictly', () => {
    expect(validateSessionRecord(makeSession()).valid).toBe(true);
    expect(validateSessionRecord(makeSession({ mode: 'Z' })).valid).toBe(false);
    expect(validateSessionRecord(makeSession({ telemetry: { resumptionLagMs: -5 } })).valid).toBe(false);
  });
});
