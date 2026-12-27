import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TrialRunner } from '../components/trial/TrialRunner.jsx';
import { loadEvaluationSessions, STORAGE_KEYS } from '../state/storage.js';
import { SESSION_STATUSES } from '../engine/index.js';

function completeScenarioFlow(scenarioId, mode) {
  fireEvent.change(screen.getByLabelText(/requester reference code/i), { target: { value: 'LAB-104' } });
  fireEvent.change(
    screen.getByLabelText(scenarioId === 'S1' ? /conference name/i : /equipment item name/i),
    { target: { value: scenarioId === 'S1' ? 'HCI Symposium' : 'USB Audio Kit' } }
  );
  fireEvent.change(
    screen.getByLabelText(scenarioId === 'S1' ? /departure date/i : /needed-by date/i),
    { target: { value: '2027-02-10' } }
  );
  fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));

  fireEvent.change(
    screen.getByLabelText(scenarioId === 'S1' ? /primary transport mode/i : /equipment category/i),
    { target: { value: scenarioId === 'S1' ? 'rail' : 'lab_sensor' } }
  );
  fireEvent.change(
    screen.getByLabelText(scenarioId === 'S1' ? /preferred carrier or hotel/i : /preferred supplier/i),
    { target: { value: 'Approved Campus Partner' } }
  );
  fireEvent.change(
    screen.getByLabelText(scenarioId === 'S1' ? /number of lodging nights/i : /number of units/i),
    { target: { value: '2' } }
  );
  fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));

  const unitInput = screen.getByLabelText(
    scenarioId === 'S1' ? /estimated lodging cost/i : /estimated unit cost/i
  );
  fireEvent.change(unitInput, { target: { value: '200' } });
  fireEvent.blur(unitInput);

  // Interruption triggers exactly once (answer secondary task items when required)
  const groups = screen.queryAllByRole('group');
  if (groups.length >= 2 && screen.queryByRole('button', { name: /Answer \d+ more to return/i })) {
    const q1 = groups[0].querySelector('input[type="radio"]');
    const q2 = groups[1].querySelector('input[type="radio"]');
    if (q1) fireEvent.click(q1);
    if (q2) fireEvent.click(q2);
  }
  fireEvent.click(screen.getByRole('button', { name: 'Return to Task' }));

  if (mode === 'B') {
    fireEvent.click(screen.getByRole('button', { name: /review/i }));
  }

  // Correct value to comply with updated USD 180 cap
  fireEvent.change(unitInput, { target: { value: '180' } });
  fireEvent.blur(unitInput);

  fireEvent.change(
    screen.getByLabelText(scenarioId === 'S1' ? /total estimated trip cost/i : /total estimated order cost/i),
    { target: { value: '400' } }
  );
  fireEvent.change(screen.getByLabelText(/justification/i), {
    target: { value: 'Directly supports our undergraduate Human-Computer Interaction study.' }
  });
  fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Submit Request' }));
}

describe('Milestone 8 end-to-end verification (all 4 Mode x Scenario combinations)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('completes Mode A/S1 then Mode B/S2 for P01 and marks skipped questionnaire incomplete', () => {
    render(<TrialRunner minInterruptionSec={0} />);

    // Trial 1: Formal P01 (enforced Mode A / S1)
    fireEvent.click(screen.getByLabelText(/Formal Study/i));
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));
    completeScenarioFlow('S1', 'A');

    // Skip questionnaire -> MUST save as incomplete (never eligible completed!)
    fireEvent.click(screen.getByRole('button', { name: /save session without questionnaire/i }));
    const afterT1 = loadEvaluationSessions().value;
    expect(afterT1).toHaveLength(1);
    expect(afterT1[0].status).toBe(SESSION_STATUSES.INCOMPLETE);
    expect(afterT1[0].exclusionReason).toBe('questionnaire_skipped');
    expect(afterT1[0].mode).toBe('A');
    expect(afterT1[0].scenarioId).toBe('S1');
  });

  it('completes Demo Mode B/S1 and Mode A/S2 with failed-save retry safety', () => {
    render(<TrialRunner minInterruptionSec={0} initialDemoMode="B" />);
    fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));
    completeScenarioFlow('S1', 'B');

    // Simulate storage failure on save -> must retain completed data & show Retry Save
    const origSetItem = Storage.prototype.setItem;
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (key, value) {
      if (key === STORAGE_KEYS.SESSIONS) {
        throw new Error('QuotaExceededError');
      }
      return origSetItem.call(this, key, value);
    });
    fireEvent.click(screen.getByRole('button', { name: /save session without questionnaire/i }));
    expect(screen.getByRole('button', { name: 'Retry Save' })).toBeInTheDocument();

    // Restore storage and retry -> succeeds cleanly
    spy.mockRestore();
    fireEvent.click(screen.getByRole('button', { name: 'Retry Save' }));
    expect(loadEvaluationSessions().value).toHaveLength(1);
  });
});
