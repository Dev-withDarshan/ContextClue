import { describe, expect, it } from 'vitest';
import { sanitizeCsvCell, serializeSessionsToCsv } from '../engine/csvExport.js';

describe('RFC 4180 CSV export & formula-injection protection', () => {
  it('neutralizes formula prefixes including leading whitespace and control characters', () => {
    expect(sanitizeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(sanitizeCsvCell('+1+1')).toBe("'+1+1");
    expect(sanitizeCsvCell('-cmd')).toBe("'-cmd");
    expect(sanitizeCsvCell('@alert')).toBe("'@alert");
    expect(sanitizeCsvCell('   =CMD()')).toBe("'   =CMD()");
    expect(sanitizeCsvCell('\u0001+1')).toBe("'\u0001+1");
    expect(sanitizeCsvCell('\t=1+1')).toBe("'\t=1+1");
    expect(sanitizeCsvCell('plain, "quoted"')).toBe('"plain, ""quoted"""');
    expect(sanitizeCsvCell(null)).toBe('');
  });

  it('serializes complete session metadata cleanly', () => {
    const csv = serializeSessionsToCsv([
      {
        sessionId: 'sess_1',
        participantId: 'P01',
        sessionType: 'formal',
        protocolVersion: '1.1',
        counterbalanceOrder: 1,
        trialNumber: 1,
        consentGiven: true,
        mode: 'A',
        scenarioId: 'S1',
        status: 'completed',
        timingInvalidated: false,
        refreshCount: 0,
        exclusionReason: '',
        telemetry: { resumptionLagMs: 4200, activeTaskTimeMs: 60000, interruptionDurationMs: 10000 },
        questionnaire: {
          status: 'completed',
          sus: { totalScore: 77.5, responses: [4, 2, 4, 2, 4, 2, 5, 2, 4, 2] },
          rawTlx: { meanScore: 20, dimensions: { mental: 30, physical: 10, temporal: 20, performance: 20, effort: 30, frustration: 10 } },
          comment: ' =malicious'
        }
      }
    ]);
    expect(csv).toContain('sessionId,participantId,sessionType');
    expect(csv).toContain('P01,formal,1.1,1,1,true,A,S1,completed');
    expect(csv).toContain("' =malicious");
  });
});
