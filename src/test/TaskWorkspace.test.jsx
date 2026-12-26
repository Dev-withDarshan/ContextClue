import { render, screen, fireEvent, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { SCENARIOS } from '../data/scenarios.js';
import { TaskWorkspace } from '../components/task/TaskWorkspace.jsx';
import { RunTaskPage } from '../pages/RunTaskPage.jsx';
import { STORAGE_KEYS } from '../state/storage.js';

function fillValidS1Steps1To3() {
  fireEvent.change(screen.getByLabelText(/requester reference code/i), { target: { value: 'LAB-104' } });
  fireEvent.change(screen.getByLabelText(/conference name/i), { target: { value: 'HCI Symposium' } });
  fireEvent.change(screen.getByLabelText(/departure date/i), { target: { value: '2027-02-10' } });
  fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));

  fireEvent.change(screen.getByLabelText(/primary transport mode/i), { target: { value: 'rail' } });
  fireEvent.change(screen.getByLabelText(/preferred carrier or hotel/i), { target: { value: 'Campus Hotel' } });
  fireEvent.change(screen.getByLabelText(/number of lodging nights/i), { target: { value: '3' } });
  fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));

  fireEvent.change(screen.getByLabelText(/estimated lodging cost/i), { target: { value: '180' } });
  fireEvent.change(screen.getByLabelText(/total estimated trip cost/i), { target: { value: '600' } });
  fireEvent.change(screen.getByLabelText(/justification/i), {
    target: { value: 'Attending paper sessions directly aligned with our undergraduate HCI study.' }
  });
  fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));
}

describe('TaskWorkspace shared form engine (Mode A baseline)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('completes S1 end-to-end with review, edit, and duplicate-submit protection', () => {
    render(<TaskWorkspace scenario={SCENARIOS.S1} />);

    // Cannot advance with empty required fields
    fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));
    expect(screen.getByText(/requester reference code is required/i)).toBeInTheDocument();

    fillValidS1Steps1To3();
    expect(screen.getByRole('heading', { name: 'Review & Submit' })).toBeInTheDocument();

    // Edit Step 1 and verify values stay intact
    fireEvent.click(screen.getByRole('button', { name: /edit step 1/i }));
    expect(screen.getByLabelText(/conference name/i)).toHaveValue('HCI Symposium');
    fireEvent.change(screen.getByLabelText(/conference name/i), { target: { value: 'Annual HCI Symposium' } });
    fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));

    expect(screen.getByText('Annual HCI Symposium')).toBeInTheDocument();

    // Must acknowledge policy before submitting
    fireEvent.click(screen.getByRole('button', { name: 'Submit Request' }));
    expect(screen.getByText(/please confirm before submitting/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('checkbox'));
    const submitBtn = screen.getByRole('button', { name: 'Submit Request' });
    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn); // duplicate attempt ignored

    expect(screen.getByRole('heading', { name: /conference travel request completed/i })).toBeInTheDocument();
  });

  it('completes S2 end-to-end through RunTaskPage scenario switcher', () => {
    render(<RunTaskPage />);
    fireEvent.click(screen.getByRole('button', { name: /S2: Procurement Request/i }));

    fireEvent.change(screen.getByLabelText(/requester reference code/i), { target: { value: 'LAB-208' } });
    fireEvent.change(screen.getByLabelText(/equipment item name/i), { target: { value: 'USB Microphone' } });
    fireEvent.change(screen.getByLabelText(/needed-by date/i), { target: { value: '2027-02-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));

    fireEvent.change(screen.getByLabelText(/equipment category/i), { target: { value: 'workstation_accessory' } });
    fireEvent.change(screen.getByLabelText(/preferred supplier/i), { target: { value: 'Campus Supply' } });
    fireEvent.change(screen.getByLabelText(/number of units/i), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));

    fireEvent.change(screen.getByLabelText(/estimated unit cost/i), { target: { value: '150' } });
    fireEvent.change(screen.getByLabelText(/total estimated order cost/i), { target: { value: '350' } });
    fireEvent.change(screen.getByLabelText(/justification/i), {
      target: { value: 'Required for recording consented participant think-aloud sessions.' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Submit Request' }));
    expect(screen.getByRole('heading', { name: /equipment procurement request completed/i })).toBeInTheDocument();
  });

  it('restores saved draft on remount (refresh) and requires confirmation to discard', () => {
    const first = render(<TaskWorkspace scenario={SCENARIOS.S1} />);
    fireEvent.change(screen.getByLabelText(/requester reference code/i), { target: { value: 'LAB-777' } });
    first.unmount();

    // Also put an S2 draft in storage to confirm discard isolation
    window.localStorage.setItem(
      STORAGE_KEYS.draftForScenario('S2'),
      JSON.stringify({
        schemaVersion: 1,
        scenarioId: 'S2',
        stepIndex: 0,
        values: { requesterRef: 'KEEP-S2' },
        status: 'in_progress'
      })
    );

    render(<TaskWorkspace scenario={SCENARIOS.S1} />);
    expect(screen.getByText(/draft restored/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/requester reference code/i)).toHaveValue('LAB-777');

    // Open discard dialog and cancel -> draft preserved
    fireEvent.click(screen.getByRole('button', { name: 'Discard Draft' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep Editing' }));
    expect(screen.getByLabelText(/requester reference code/i)).toHaveValue('LAB-777');

    // Confirm discard -> S1 cleared, S2 preserved
    fireEvent.click(screen.getByRole('button', { name: 'Discard Draft' }));
    const dialog = screen.getByRole('alertdialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Discard Draft' }));
    expect(screen.getByLabelText(/requester reference code/i)).toHaveValue('');
    expect(window.localStorage.getItem(STORAGE_KEYS.draftForScenario('S2'))).toContain('KEEP-S2');
  });
});
