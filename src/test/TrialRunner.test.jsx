import { render, screen, fireEvent, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { TrialRunner } from '../components/trial/TrialRunner.jsx';
import { PROTOCOL_VERSION } from '../engine/index.js';
import { STORAGE_KEYS } from '../state/storage.js';

function advanceToStep3AndCommitUnitCost(unitCost = '200') {
  fireEvent.change(screen.getByLabelText(/requester reference code/i), { target: { value: 'LAB-104' } });
  fireEvent.change(screen.getByLabelText(/conference name/i), { target: { value: 'HCI Symposium' } });
  fireEvent.change(screen.getByLabelText(/departure date/i), { target: { value: '2027-02-10' } });
  fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));

  fireEvent.change(screen.getByLabelText(/primary transport mode/i), { target: { value: 'rail' } });
  fireEvent.change(screen.getByLabelText(/preferred carrier or hotel/i), { target: { value: 'Campus Hotel' } });
  fireEvent.change(screen.getByLabelText(/number of lodging nights/i), { target: { value: '2' } });
  fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));

  const unitInput = screen.getByLabelText(/estimated lodging cost/i);
  fireEvent.change(unitInput, { target: { value: unitCost } });
  // Interruption must NOT fire on arbitrary keystroke
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  fireEvent.blur(unitInput);
}

describe('TrialRunner Mode A vs Mode B interruption & recovery', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('Mode A preserves values, mutates cap 220->180, and shows NO recovery panel', () => {
    render(<TrialRunner minInterruptionSec={0} />);
    fireEvent.click(screen.getByLabelText(/Formal Study/i));
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));

    // Manual demo button must NOT appear in non-demo session
    expect(screen.queryByRole('button', { name: /trigger interruption now/i })).not.toBeInTheDocument();

    advanceToStep3AndCommitUnitCost('200');
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();

    // Protocol 1.2: Formal session requires answering secondary-task items before returning
    const groups = screen.getAllByRole('group');
    fireEvent.click(within(groups[0]).getByLabelText('BRF-41'));
    fireEvent.click(within(groups[1]).getByLabelText('Desk C'));

    fireEvent.click(screen.getByRole('button', { name: 'Return to Task' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(screen.queryByText(/what changed while you were away/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/estimated lodging cost/i)).toHaveValue(200);
    // Constraints panel updated fairly to USD 180
    expect(screen.getByText('USD 180')).toBeInTheDocument();
  });

  it('Mode B captures capsule, shows 3-zone recovery panel, and focuses unitCost without auto-editing', () => {
    render(<TrialRunner minInterruptionSec={0} />);
    fireEvent.click(screen.getByLabelText(/Mode B — ContextClue Recovery/i));
    fireEvent.click(screen.getByRole('button', { name: 'Start Session' }));

    advanceToStep3AndCommitUnitCost('200');
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();

    // Protocol 1.2: Formal session requires answering secondary-task items before returning
    const groups = screen.getAllByRole('group');
    fireEvent.click(within(groups[0]).getByLabelText('BRF-41'));
    fireEvent.click(within(groups[1]).getByLabelText('Desk C'));

    fireEvent.click(screen.getByRole('button', { name: 'Return to Task' }));
    const recoveryHeading = screen.getByRole('heading', { name: /summary of where you stopped/i });
    const recoveryPanel = recoveryHeading.closest('section');
    expect(within(recoveryPanel).getByText(/1\. Where You Stopped/i)).toBeInTheDocument();
    expect(within(recoveryPanel).getByText(/2\. What Changed While You Were Away/i)).toBeInTheDocument();
    expect(within(recoveryPanel).getByText(/3\. Recommended Next Action/i)).toBeInTheDocument();
    expect(within(recoveryPanel).getByText('USD 220')).toBeInTheDocument();
    expect(within(recoveryPanel).getByText('USD 180')).toBeInTheDocument();

    // Primary recovery action focuses field-unitCost WITHOUT changing value 200
    fireEvent.click(screen.getByRole('button', { name: /review lodging cap per night/i }));
    const unitInput = screen.getByLabelText(/estimated lodging cost/i);
    expect(unitInput).toHaveValue(200);

    // Committing a second time must NOT re-trigger interruption (exactly-once)
    fireEvent.change(unitInput, { target: { value: '175' } });
    fireEvent.blur(unitInput);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('flags reloaded in-progress trial timingInvalidated honestly and supports Demo manual trigger', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.ACTIVE_SESSION,
      JSON.stringify({
        schemaVersion: 1,
        protocolVersion: PROTOCOL_VERSION,
        trialId: 'trial_reload_test',
        mode: 'B',
        scenarioId: 'S1',
        isDemo: true,
        state: 'active',
        preEnv: { unitCapLabel: 'Lodging cap per night', unitCap: 220, totalCapLabel: 'Total trip budget cap', totalCap: 1500, deadline: '2027-02-15', currency: 'USD' },
        liveEnv: { unitCapLabel: 'Lodging cap per night', unitCap: 220, totalCapLabel: 'Total trip budget cap', totalCap: 1500, deadline: '2027-02-15', currency: 'USD' },
        mutationApplied: false,
        interruptionTriggered: false,
        events: []
      })
    );

    render(<TrialRunner minInterruptionSec={0} />);
    expect(screen.getByText(/timing flagged \(reloaded\)/i)).toBeInTheDocument();
    expect(screen.getByText(/session reloaded/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /trigger interruption now \(demo\)/i })).toBeInTheDocument();
  });
});
