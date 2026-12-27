import { render, screen, fireEvent, within, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  evaluateSecondaryTask,
  SECONDARY_TASK_VARIANTS,
  selectInterruptionVariant
} from '../data/interruptions.js';
import {
  buildEvaluationSummary,
  getNextRequiredTrial,
  hasDuplicateTrial,
  LEGACY_PROTOCOL_VERSION,
  PROTOCOL_VERSION,
  SESSION_STATUSES,
  SESSION_TYPES,
  validateSessionRecord
} from '../engine/index.js';
import { loadEvaluationSessions, saveEvaluationSession, STORAGE_KEYS } from '../state/storage.js';
import { InterruptionOverlay } from '../components/interruption/InterruptionOverlay.jsx';
import { TrialRunner } from '../components/trial/TrialRunner.jsx';
import { LabPage } from '../pages/LabPage.jsx';

function makeRecord(overrides = {}) {
  return {
    schemaVersion: 1,
    sessionId: 'rg_sess_1',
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
    resumedAt: '2027-01-10T10:01:12.000Z',
    completedAt: '2027-01-10T10:02:00.000Z',
    telemetry: {
      totalElapsedMs: 120000,
      resumptionLagMs: 4000,
      activeTaskTimeMs: 108000,
      interruptionDurationMs: 12000,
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

function advanceToStep3() {
  fireEvent.change(screen.getByLabelText(/Requester Reference Code/i), { target: { value: 'LAB-104' } });
  fireEvent.change(screen.getByLabelText(/Conference Name|Equipment Item Name/i), { target: { value: 'Test Request' } });
  fireEvent.change(screen.getByLabelText(/Departure Date|Needed-By Date/i), { target: { value: '2027-02-01' } });
  fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));

  const cat = screen.getByLabelText(/Primary Transport Mode|Equipment Category/i);
  fireEvent.change(cat, { target: { value: cat.options[1].value } });
  fireEvent.change(screen.getByLabelText(/Preferred Carrier or Hotel|Preferred Supplier/i), { target: { value: 'Vendor X' } });
  fireEvent.change(screen.getByLabelText(/Number of Lodging Nights|Number of Units/i), { target: { value: '2' } });
  fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));
}

describe('Research-Grade v1.1 / Protocol 1.2 (RG-01 to RG-10)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('RG-01: evaluates matched secondary-task variants cleanly including incorrect & "Not sure"', () => {
    const v1 = selectInterruptionVariant(1);
    const v2 = selectInterruptionVariant(2);
    expect(v1.id).toBe('V1');
    expect(v2.id).toBe('V2');
    expect(v1.items).toHaveLength(2);
    expect(v2.items).toHaveLength(2);

    const mixed = evaluateSecondaryTask(v1, { v1_q1: 'BRF-41', v1_q2: 'not_sure' });
    expect(mixed).toEqual({
      variantId: 'V1',
      attempted: true,
      itemsPresented: 2,
      itemsAttempted: 2,
      itemsCorrect: 1,
      accuracy: 0.5
    });

    const wrong = evaluateSecondaryTask(v2, { v2_q1: 'USR-26', v2_q2: 'bin_a' });
    expect(wrong.itemsCorrect).toBe(0);
    expect(wrong.accuracy).toBe(0);
  });

  it('RG-01: requires secondary-task response submission in Pilot/Formal but accepts incorrect or "Not sure"', () => {
    const onReturn = vi.fn();
    render(
      <InterruptionOverlay
        open
        variant={SECONDARY_TASK_VARIANTS.V1}
        requireResponses
        minDurationSec={0}
        onReturn={onReturn}
      />
    );
    const returnBtn = screen.getByRole('button', { name: /Answer 2 more to return/i });
    expect(returnBtn).toBeDisabled();

    const groups = screen.getAllByRole('group');
    // Answer 1 incorrect + 1 "Not sure" -> should STILL unlock Return to Task
    fireEvent.click(within(groups[0]).getByLabelText('BRF-14'));
    fireEvent.click(within(groups[1]).getByLabelText('Not sure'));

    const readyBtn = screen.getByRole('button', { name: 'Return to Task' });
    expect(readyBtn).toBeEnabled();
    fireEvent.click(readyBtn);
    expect(onReturn).toHaveBeenCalledTimes(1);
    expect(onReturn.mock.calls[0][1].itemsCorrect).toBe(0);
    expect(onReturn.mock.calls[0][1].itemsAttempted).toBe(2);
  });

  it('RG-02: blocks advancing past Step 3 with non-200 quote in Formal mode and prevents Next Step racing past interruption', () => {
    render(<TrialRunner minInterruptionSec={0} />);
    fireEvent.click(screen.getByLabelText(/Formal Study/i));
    fireEvent.click(screen.getByLabelText(/I confirm voluntary informed consent/i));
    fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));

    advanceToStep3();
    const unitInput = screen.getByLabelText(/Estimated Lodging Cost per Night/i);
    fireEvent.change(unitInput, { target: { value: '150' } });
    fireEvent.change(screen.getByLabelText(/Total Estimated Trip Cost/i), { target: { value: '300' } });
    fireEvent.change(screen.getByLabelText(/Academic \/ Business Justification/i), {
      target: { value: 'Attending to present research findings and gather feedback.' }
    });
    // Clicking Next Step with 150 must block with neutral inline feedback (no policy leak!)
    fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/USD 200/i);
    expect(screen.getByRole('alert').textContent).not.toMatch(/180|220/);
    expect(screen.queryByRole('heading', { name: 'Brief Coordinator Check' })).not.toBeInTheDocument();

    // Entering 200 and IMMEDIATELY clicking Next Step must trigger interruption and NOT advance to Step 4
    fireEvent.change(unitInput, { target: { value: '200' } });
    fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));
    expect(screen.getByRole('heading', { name: 'Brief Coordinator Check' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Review & Submit' })).not.toBeInTheDocument();
  });

  it('RG-05: preserves interruption timer, responses, and variant when opening and cancelling ExitSessionDialog', () => {
    vi.useFakeTimers();
    try {
      render(<TrialRunner minInterruptionSec={10} />);
      fireEvent.click(screen.getByLabelText(/Formal Study/i));
      fireEvent.click(screen.getByLabelText(/I confirm voluntary informed consent/i));
      fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));

      advanceToStep3();
      const unitInput = screen.getByLabelText(/Estimated Lodging Cost per Night/i);
      fireEvent.change(unitInput, { target: { value: '200' } });
      fireEvent.blur(unitInput);

      expect(screen.getByRole('heading', { name: 'Brief Coordinator Check' })).toBeInTheDocument();
      // Answer first question
      const firstGroup = screen.getAllByRole('group')[0];
      const brf41 = within(firstGroup).getByLabelText('BRF-41');
      fireEvent.click(brf41);

      act(() => {
        vi.advanceTimersByTime(4000);
      });
      expect(screen.getByText('Wait 6s')).toBeInTheDocument();

      // Open ExitSessionDialog, then cancel via Escape
      fireEvent.click(screen.getByRole('button', { name: 'Withdraw / End Session' }));
      expect(screen.getByRole('heading', { name: 'End this active session?' })).toBeInTheDocument();
      fireEvent.keyDown(window, { key: 'Escape' });

      // Interruption timer and previously entered response MUST still be preserved!
      expect(screen.queryByRole('heading', { name: 'End this active session?' })).not.toBeInTheDocument();
      expect(screen.getByText('Wait 6s')).toBeInTheDocument();
      expect(within(screen.getAllByRole('group')[0]).getByLabelText('BRF-41')).toBeChecked();
    } finally {
      vi.useRealTimers();
    }
  });

  it('RG-08: coexists safely with legacy Protocol 1.1 records without invalidating or blocking Protocol 1.2', () => {
    const legacy = makeRecord({
      sessionId: 'legacy_v11_1',
      protocolVersion: LEGACY_PROTOCOL_VERSION,
      participantId: 'P01',
      mode: 'A',
      scenarioId: 'S1'
    });
    expect(validateSessionRecord(legacy).valid).toBe(true);
    expect(saveEvaluationSession(legacy).ok).toBe(true);

    // Loaded cleanly alongside future 1.2 records
    const loaded = loadEvaluationSessions();
    expect(loaded.ok).toBe(true);
    expect(loaded.value).toHaveLength(1);

    // Legacy 1.1 record must NOT block or satisfy P01's Protocol 1.2 assignment!
    const seq = getNextRequiredTrial(loaded.value, 'P01', SESSION_TYPES.FORMAL, PROTOCOL_VERSION);
    expect(seq.nextTrial).toEqual({ trialNumber: 1, mode: 'A', scenarioId: 'S1' });
    expect(
      hasDuplicateTrial(loaded.value, {
        participantId: 'P01',
        sessionType: SESSION_TYPES.FORMAL,
        mode: 'A',
        scenarioId: 'S1',
        protocolVersion: PROTOCOL_VERSION
      })
    ).toBe(false);

    // Protocol 1.2 summary strictly excludes legacy 1.1 records
    const summary12 = buildEvaluationSummary(loaded.value, SESSION_TYPES.FORMAL, PROTOCOL_VERSION);
    expect(summary12.totalRecords).toBe(0);
    expect(summary12.eligibleCount).toBe(0);
  });

  it('RG-06/RG-07: Evaluation Lab scopes counts & exports to active filter and protocol version, preserving legacy notice', () => {
    const legacy = makeRecord({
      sessionId: 'legacy_1',
      protocolVersion: LEGACY_PROTOCOL_VERSION,
      sessionType: SESSION_TYPES.FORMAL
    });
    const formal12 = makeRecord({
      sessionId: 'formal12_1',
      protocolVersion: PROTOCOL_VERSION,
      sessionType: SESSION_TYPES.FORMAL,
      secondaryTask: {
        variantId: 'V1',
        attempted: true,
        itemsPresented: 2,
        itemsAttempted: 2,
        itemsCorrect: 2,
        accuracy: 1,
        responseTimeMs: 11200
      }
    });
    const demo12 = makeRecord({
      sessionId: 'demo12_1',
      participantId: 'DEMO1',
      protocolVersion: PROTOCOL_VERSION,
      sessionType: SESSION_TYPES.DEMO
    });
    window.localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify([legacy, formal12, demo12]));

    render(<LabPage onNavigate={() => {}} />);
    expect(screen.getByText(/Legacy Protocol v1\.1 records preserved/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export formal CSV (1)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export formal Events JSON (1)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Backup All CSV (3)' })).toBeInTheDocument();
  });

  it('RG-05 regression: CSS hides paused interruption backdrop and stacks dialog above interruption', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const globalCss = fs.readFileSync(path.resolve('src/styles/global.css'), 'utf8');
    const compCss = fs.readFileSync(path.resolve('src/styles/components.css'), 'utf8');

    expect(globalCss).toMatch(/\[hidden\]\s*\{[^}]*display:\s*none\s*!important/i);
    expect(compCss).toMatch(/\.interruption-backdrop\[hidden\]\s*\{[^}]*display:\s*none/i);

    const dialogZMatch = /\.dialog-backdrop\s*\{[^}]*z-index:\s*(\d+)/s.exec(compCss);
    const interruptZMatch = /\.interruption-backdrop\s*\{[^}]*z-index:\s*(\d+)/s.exec(compCss);
    expect(dialogZMatch).not.toBeNull();
    expect(interruptZMatch).not.toBeNull();
    expect(Number(dialogZMatch[1])).toBeGreaterThan(Number(interruptZMatch[1]));
  });

  it('RG-05 regression: Tab/Shift+Tab stays contained inside InterruptionOverlay and ExitSessionDialog without conflict', () => {
    render(<TrialRunner minInterruptionSec={0} />);
    fireEvent.click(screen.getByLabelText(/Formal Study/i));
    fireEvent.click(screen.getByLabelText(/I confirm voluntary informed consent/i));
    fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));

    advanceToStep3();
    const unitInput = screen.getByLabelText(/Estimated Lodging Cost per Night/i);
    fireEvent.change(unitInput, { target: { value: '200' } });
    fireEvent.blur(unitInput);

    // Open ExitSessionDialog
    const withdrawTrigger = screen.getByRole('button', { name: 'Withdraw / End Session' });
    fireEvent.click(withdrawTrigger);

    // Interruption overlay must carry hidden attribute while ExitSessionDialog is visible
    const hiddenOverlay = document.querySelector('.interruption-backdrop');
    expect(hiddenOverlay).toHaveAttribute('hidden');

    // Focus trap inside ExitSessionDialog wraps Tab and Shift+Tab cleanly
    const returnBtn = screen.getByRole('button', { name: 'Return to Session' });
    const withdrawBtn = screen.getByRole('button', { name: 'Withdraw Without Saving' });
    expect(returnBtn).toHaveFocus();

    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(withdrawBtn).toHaveFocus();

    fireEvent.keyDown(window, { key: 'Tab' });
    expect(returnBtn).toHaveFocus();

    // Cancel via Escape releases ExitSessionDialog and reveals interruption overlay again
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(document.querySelector('.interruption-backdrop')).not.toHaveAttribute('hidden');
  });

  it('reproduces full Pilot session with "Not sure" secondary response, 10 SUS + 6 TLX, and saves cleanly', () => {
    render(<TrialRunner minInterruptionSec={0} />);
    fireEvent.change(screen.getByLabelText(/Anonymous Participant ID/i), { target: { value: 'TEST1' } });
    fireEvent.click(screen.getByLabelText(/Pilot Study/i));
    fireEvent.click(screen.getByLabelText(/I confirm voluntary informed consent/i));
    fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));

    advanceToStep3();
    const unitInput = screen.getByLabelText(/Estimated Lodging Cost per Night/i);
    fireEvent.change(unitInput, { target: { value: '200' } });
    fireEvent.blur(unitInput);

    // Complete mandatory secondary task with 1 valid + 1 "Not sure"
    const groups = screen.getAllByRole('group');
    fireEvent.click(within(groups[0]).getByLabelText('BRF-41'));
    fireEvent.click(within(groups[1]).getByLabelText('Not sure'));
    fireEvent.click(screen.getByRole('button', { name: 'Return to Task' }));

    // Correct unit cost to comply with updated 180 cap and finish form
    fireEvent.change(unitInput, { target: { value: '180' } });
    fireEvent.blur(unitInput);
    fireEvent.change(screen.getByLabelText(/Total Estimated Trip Cost/i), { target: { value: '360' } });
    fireEvent.change(screen.getByLabelText(/Academic \/ Business Justification/i), {
      target: { value: 'Synthetic pilot test justification covering at least twenty characters.' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));
    fireEvent.click(screen.getByLabelText(/I confirm all entered values/i));
    fireEvent.click(screen.getByRole('button', { name: 'Submit Request' }));

    // Complete all 10 SUS items
    for (let i = 1; i <= 10; i += 1) {
      const radios = document.querySelectorAll(`input[name="sus-${i}"]`);
      expect(radios).toHaveLength(5);
      fireEvent.click(radios[3]);
    }
    // Complete all 6 NASA-TLX dimensions
    for (const key of ['mental', 'physical', 'temporal', 'performance', 'effort', 'frustration']) {
      fireEvent.change(document.getElementById(`tlx-${key}`), { target: { value: '25' } });
    }

    fireEvent.click(screen.getByRole('button', { name: /Save Questionnaire & Session/i }));

    // Should persist cleanly and show saved notice
    const saved = loadEvaluationSessions();
    expect(saved.ok).toBe(true);
    expect(saved.value).toHaveLength(1);
    expect(saved.value[0].sessionType).toBe('pilot');
    expect(saved.value[0].status).toBe('completed');
    expect(saved.value[0].secondaryTask.itemsAttempted).toBe(2);
    expect(saved.value[0].secondaryTask.itemsCorrect).toBe(1);
    expect(saved.value[0].secondaryTask.accuracy).toBe(0.5);
    expect(screen.getByText(/saved locally/i)).toBeInTheDocument();
  });

  it('shows accessible inline role="alert" near submit button when SUS item is missing or onComplete throws, preserving answers', async () => {
    const { QuestionnaireForm } = await import('../components/evaluation/QuestionnaireForm.jsx');
    const onComplete = vi.fn(() => {
      throw new Error('Unexpected save error');
    });
    render(<QuestionnaireForm onComplete={onComplete} />);

    // Answer only SUS 1..9 (miss item 10)
    for (let i = 1; i <= 9; i += 1) {
      fireEvent.click(document.querySelectorAll(`input[name="sus-${i}"]`)[3]);
    }
    fireEvent.click(screen.getByRole('button', { name: /Save Questionnaire & Session/i }));

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/missing: 10/i);
    // Entered SUS 1 answer must still be checked
    expect(document.querySelectorAll('input[name="sus-1"]')[3]).toBeChecked();

    // Now answer item 10 and all 6 TLX, trigger thrown error in onComplete
    fireEvent.click(document.querySelectorAll('input[name="sus-10"]')[1]);
    for (const key of ['mental', 'physical', 'temporal', 'performance', 'effort', 'frustration']) {
      fireEvent.change(document.getElementById(`tlx-${key}`), { target: { value: '20' } });
    }
    fireEvent.click(screen.getByRole('button', { name: /Save Questionnaire & Session/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Unexpected save error/i);
    expect(document.getElementById('tlx-mental')).toHaveValue(20);
  });
});
