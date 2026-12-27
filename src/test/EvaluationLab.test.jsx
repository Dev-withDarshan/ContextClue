import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QuestionnaireForm } from '../components/evaluation/QuestionnaireForm.jsx';
import { LabPage } from '../pages/LabPage.jsx';
import { PROTOCOL_VERSION } from '../engine/index.js';
import { saveEvaluationSession } from '../state/storage.js';

describe('Evaluation Lab & Questionnaires', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('blocks saving QuestionnaireForm when SUS or NASA-TLX responses are missing', () => {
    const onComplete = vi.fn();
    render(<QuestionnaireForm onComplete={onComplete} />);

    fireEvent.click(screen.getByRole('button', { name: /save questionnaire/i }));
    expect(screen.getByText(/answer all 10 system usability scale/i)).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('shows honest empty state with zero records and renders saved formal sessions', () => {
    const onNavigate = vi.fn();
    const view = render(<LabPage onNavigate={onNavigate} />);
    expect(screen.getByText(/no formal sessions recorded yet/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export formal csv \(0\)/i })).toBeDisabled();
    view.unmount();

    saveEvaluationSession({
      sessionId: 'sess_lab_1',
      participantId: 'P01',
      sessionType: 'formal',
      protocolVersion: PROTOCOL_VERSION,
      counterbalanceOrder: 1,
      trialNumber: 1,
      consentGiven: true,
      mode: 'A',
      scenarioId: 'S1',
      status: 'completed',
      timingInvalidated: false,
      telemetry: { resumptionLagMs: 4000, activeTaskTimeMs: 70000 },
      questionnaire: { status: 'completed', sus: { totalScore: 77.5, responses: [4, 2, 4, 2, 4, 2, 5, 2, 4, 2] }, rawTlx: { meanScore: 25, dimensions: { mental: 25, physical: 25, temporal: 25, performance: 25, effort: 25, frustration: 25 } } }
    });

    render(<LabPage onNavigate={onNavigate} />);
    expect(screen.getByText('P01')).toBeInTheDocument();
    expect(screen.getByText(/no complete mode a \+ mode b pairs yet/i)).toBeInTheDocument();
  });
});
