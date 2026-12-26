import { render, screen, fireEvent, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SCENARIOS } from '../data/scenarios.js';
import {
  createInteractionEvent,
  EVENT_TYPES,
  isTaskProgressEvent,
  isValidCalendarDate
} from '../engine/index.js';
import { loadScenarioDraft, resetSeenDraftLoads, STORAGE_KEYS } from '../state/storage.js';
import { TaskWorkspace } from '../components/task/TaskWorkspace.jsx';
import { RunTaskPage } from '../pages/RunTaskPage.jsx';

describe('Milestone 3 independent audit regression suite (IA-007 to IA-012)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetSeenDraftLoads();
    vi.restoreAllMocks();
  });

  it('IA-007: persistent write failure does not retry-loop or show contradictory saved message', () => {
    let draftWriteAttempts = 0;
    const origSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (key, value) {
      if (key === '__contextclue_probe__') {
        return origSetItem.call(this, key, value);
      }
      if (key === STORAGE_KEYS.draftForScenario('S1')) {
        draftWriteAttempts += 1;
        throw new Error('QuotaExceededError');
      }
      return origSetItem.call(this, key, value);
    });

    render(<TaskWorkspace scenario={SCENARIOS.S1} />);
    fireEvent.change(screen.getByLabelText(/requester reference code/i), {
      target: { value: 'LAB-ERR' }
    });

    expect(draftWriteAttempts).toBe(1);
    expect(screen.getByText(/unable to save draft/i)).toBeInTheDocument();
    expect(screen.queryByText(/draft saved locally/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/requester reference code/i)).toHaveValue('LAB-ERR');
  });

  it('IA-008: rejects invalid/incomplete submitted drafts and nested wrong types', () => {
    // Missing submissionId / submittedAt
    window.localStorage.setItem(
      STORAGE_KEYS.draftForScenario('S1'),
      JSON.stringify({
        schemaVersion: 1,
        scenarioId: 'S1',
        stepIndex: 3,
        values: { requesterRef: 'LAB-1' },
        status: 'submitted'
      })
    );
    expect(loadScenarioDraft('S1').reason).toBe('missing_submission_metadata');

    // Has metadata but invalid/incomplete form values
    window.localStorage.setItem(
      STORAGE_KEYS.draftForScenario('S1'),
      JSON.stringify({
        schemaVersion: 1,
        scenarioId: 'S1',
        stepIndex: 3,
        values: { requesterRef: 'LAB-1' },
        status: 'submitted',
        submissionId: 'S1-FAKE',
        submittedAt: '2027-01-10T10:00:00.000Z'
      })
    );
    expect(loadScenarioDraft('S1').reason).toBe('invalid_submitted_values');

    // Nested object inside field value
    window.localStorage.setItem(
      STORAGE_KEYS.draftForScenario('S1'),
      JSON.stringify({
        schemaVersion: 1,
        scenarioId: 'S1',
        stepIndex: 0,
        values: { requesterRef: { nested: 'bad' } },
        status: 'in_progress'
      })
    );
    expect(loadScenarioDraft('S1').reason).toBe('invalid_field_type');

    // Unexpected field key
    window.localStorage.setItem(
      STORAGE_KEYS.draftForScenario('S1'),
      JSON.stringify({
        schemaVersion: 1,
        scenarioId: 'S1',
        stepIndex: 0,
        values: { bogusKey: 'bad' },
        status: 'in_progress'
      })
    );
    expect(loadScenarioDraft('S1').reason).toBe('invalid_field_key');

    // UI must NOT render submitted confirmation screen from corrupt submitted record
    window.localStorage.setItem(
      STORAGE_KEYS.draftForScenario('S1'),
      JSON.stringify({
        schemaVersion: 1,
        scenarioId: 'S1',
        stepIndex: 3,
        values: { requesterRef: 'LAB-1' },
        status: 'submitted',
        submissionId: 'S1-INVALID',
        submittedAt: '2027-01-10T10:00:00.000Z'
      })
    );
    render(<TaskWorkspace scenario={SCENARIOS.S1} />);
    expect(screen.queryByRole('heading', { name: /completed/i })).not.toBeInTheDocument();
    expect(screen.getByText(/failed validation checks/i)).toBeInTheDocument();
  });

  it('IA-009: restores active S2 scenario, does not bump refreshCount on switch, and keeps memory drafts when storage unavailable', () => {
    // 1. Switch to S2, enter draft, unmount/remount -> stays on S2, refreshCount remains 0
    const view1 = render(<RunTaskPage />);
    fireEvent.click(screen.getByRole('button', { name: /S2: Procurement Request/i }));
    fireEvent.change(screen.getByLabelText(/requester reference code/i), { target: { value: 'LAB-S2' } });
    fireEvent.click(screen.getByRole('button', { name: /S1: Travel Request/i }));
    fireEvent.click(screen.getByRole('button', { name: /S2: Procurement Request/i }));
    const rawS2 = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.draftForScenario('S2')));
    expect(rawS2.refreshCount).toBe(0);
    view1.unmount();

    render(<RunTaskPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Equipment Procurement Request' })).toBeInTheDocument();
    expect(screen.getByLabelText(/requester reference code/i)).toHaveValue('LAB-S2');
  });

  it('IA-009b: preserves in-memory draft across scenario switches when localStorage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });

    render(<RunTaskPage />);
    fireEvent.change(screen.getByLabelText(/requester reference code/i), { target: { value: 'MEM-S1' } });
    fireEvent.click(screen.getByRole('button', { name: /S2: Procurement Request/i }));
    fireEvent.click(screen.getByRole('button', { name: /S1: Travel Request/i }));

    expect(screen.getByLabelText(/requester reference code/i)).toHaveValue('MEM-S1');
  });

  it('IA-010: ConfirmDialog traps Tab/Shift+Tab focus, handles Escape, and restores focus to trigger', () => {
    render(<TaskWorkspace scenario={SCENARIOS.S1} />);
    const discardTrigger = screen.getByRole('button', { name: 'Discard Draft' });
    discardTrigger.focus();
    fireEvent.click(discardTrigger);

    const dialog = screen.getByRole('alertdialog');
    const cancelBtn = within(dialog).getByRole('button', { name: 'Keep Editing' });
    const confirmBtn = within(dialog).getByRole('button', { name: 'Discard Draft' });

    expect(document.activeElement).toBe(cancelBtn);
    fireEvent.keyDown(window, { key: 'Shift' });
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(confirmBtn);
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(document.activeElement).toBe(cancelBtn);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(discardTrigger);
  });

  it('IA-011: validates real calendar dates and leap years', () => {
    expect(isValidCalendarDate('2027-01-99')).toBe(false);
    expect(isValidCalendarDate('2027-02-30')).toBe(false);
    expect(isValidCalendarDate('2026-02-29')).toBe(false);
    expect(isValidCalendarDate('2024-02-29')).toBe(true);
    expect(isValidCalendarDate('2028-02-29')).toBe(true);
  });

  it('IA-012 + IA-013: preserves active draft and warns when persistent deletion fails (even across scenario switch)', () => {
    render(<RunTaskPage />);
    fireEvent.change(screen.getByLabelText(/requester reference code/i), { target: { value: 'KEEP-ME' } });

    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation((key) => {
      if (key === STORAGE_KEYS.draftForScenario('S1')) {
        throw new Error('RemoveError');
      }
    });

    fireEvent.click(screen.getByRole('button', { name: 'Discard Draft' }));
    const dialog = screen.getByRole('alertdialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Discard Draft' }));

    expect(screen.getByText(/could not delete the saved draft/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/requester reference code/i)).toHaveValue('KEEP-ME');

    // Switch away and back -> draft still preserved
    fireEvent.click(screen.getByRole('button', { name: /S2: Procurement Request/i }));
    fireEvent.click(screen.getByRole('button', { name: /S1: Travel Request/i }));
    expect(screen.getByLabelText(/requester reference code/i)).toHaveValue('KEEP-ME');
  });

  it('IA-014: failed subsequent save preserves newer dirty in-memory draft across scenario switch', () => {
    render(<RunTaskPage />);
    fireEvent.change(screen.getByLabelText(/requester reference code/i), { target: { value: 'OLD-SAVED' } });
    expect(screen.getByText(/draft saved locally/i)).toBeInTheDocument();

    const origSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (key, value) {
      if (key === STORAGE_KEYS.draftForScenario('S1')) {
        throw new Error('QuotaExceededError');
      }
      return origSetItem.call(this, key, value);
    });

    fireEvent.change(screen.getByLabelText(/requester reference code/i), { target: { value: 'NEW-UNSAVED' } });
    expect(screen.getByText(/unable to save draft/i)).toBeInTheDocument();
    expect(screen.queryByText(/draft saved locally/i)).not.toBeInTheDocument();

    // Switch to S2 and back to S1 -> must restore NEW-UNSAVED, NOT OLD-SAVED
    fireEvent.click(screen.getByRole('button', { name: /S2: Procurement Request/i }));
    fireEvent.click(screen.getByRole('button', { name: /S1: Travel Request/i }));
    expect(screen.getByLabelText(/requester reference code/i)).toHaveValue('NEW-UNSAVED');
    expect(screen.queryByText(/draft saved locally/i)).not.toBeInTheDocument();
  });

  it('IA-015: distinguishes valid, changed, user-initiated task progress from invalid/unchanged/focus/recovery events', () => {
    expect(
      isTaskProgressEvent(
        createInteractionEvent(EVENT_TYPES.FIELD_COMMIT, {
          isValid: true,
          didChange: true,
          isUserInitiated: true
        })
      )
    ).toBe(true);
    // Invalid value
    expect(
      isTaskProgressEvent(
        createInteractionEvent(EVENT_TYPES.FIELD_COMMIT, {
          isValid: false,
          didChange: true,
          isUserInitiated: true
        })
      )
    ).toBe(false);
    // Unchanged repeated blur
    expect(
      isTaskProgressEvent(
        createInteractionEvent(EVENT_TYPES.FIELD_COMMIT, {
          isValid: true,
          didChange: false,
          isUserInitiated: true
        })
      )
    ).toBe(false);
    // Programmatic/auto focus jump
    expect(
      isTaskProgressEvent(
        createInteractionEvent(EVENT_TYPES.FIELD_COMMIT, {
          isValid: true,
          didChange: true,
          isUserInitiated: false
        })
      )
    ).toBe(false);
    expect(isTaskProgressEvent(createInteractionEvent(EVENT_TYPES.FIELD_FOCUS))).toBe(false);
    expect(isTaskProgressEvent(createInteractionEvent(EVENT_TYPES.RECOVERY_JUMP))).toBe(false);
    expect(isTaskProgressEvent(createInteractionEvent(EVENT_TYPES.RECOVERY_DISMISS))).toBe(false);
  });
});
