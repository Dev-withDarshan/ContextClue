import { render, screen, fireEvent, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App.jsx';
import { VivaDemoPage } from '../pages/VivaDemoPage.jsx';
import { STORAGE_KEYS } from '../state/storage.js';

describe('Interactive Quick Viva Demo Mode', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = '#/';
  });

  it('navigates from HomePage Quick Viva Demo button to #/viva', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Quick Viva Demo' }));
    expect(window.location.hash).toBe('#/viva');
    expect(screen.getByRole('heading', { name: 'Conference Travel Request' })).toBeInTheDocument();
  });

  it('validates blank presenter inputs, runs active interruption, compares Mode A vs B, allows manual fix & submit, resets, and isolates storage', () => {
    render(<VivaDemoPage onNavigate={() => {}} minInterruptionSec={0} />);

    // Submitting blank fields shows real validation error
    fireEvent.click(screen.getByRole('button', { name: /Continue & Trigger Interruption/i }));
    expect(screen.getAllByRole('alert').length).toBeGreaterThanOrEqual(2);

    // Presenter enters USD 200 and valid justification
    fireEvent.change(screen.getByLabelText(/Estimated Lodging Cost per Night/i), {
      target: { value: '200' }
    });
    fireEvent.change(screen.getByLabelText(/Academic \/ Business Justification/i), {
      target: { value: 'Presenting undergraduate HCI findings at the symposium.' }
    });
    fireEvent.click(screen.getByRole('button', { name: /Continue & Trigger Interruption/i }));

    // Active secondary interruption opens (reusing InterruptionOverlay + V1)
    const overlay = screen.getByRole('alertdialog');
    expect(within(overlay).getByRole('heading', { name: 'Brief Coordinator Check' })).toBeInTheDocument();
    const groups = within(overlay).getAllByRole('group');
    fireEvent.click(within(groups[0]).getByLabelText('BRF-41'));
    fireEvent.click(within(groups[1]).getByLabelText('Not sure'));
    fireEvent.click(within(overlay).getByRole('button', { name: 'Return to Task' }));

    // Equivalent Mode A vs. Mode B comparison appears with updated USD 180 cap
    expect(screen.getByText(/Mode A · Conventional Baseline/i)).toBeInTheDocument();
    expect(screen.getByText(/Mode B · ContextClue/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /summary of where you stopped/i })).toBeInTheDocument();

    // Clicking Mode B recovery cue focuses & anchors unitCost WITHOUT auto-editing
    fireEvent.click(screen.getByRole('button', { name: /Review Lodging cap per night/i }));
    const modeBInput = document.getElementById('viva-mode-b-unitCost');
    expect(modeBInput).toHaveValue(200);
    expect(screen.getByText(/\(Updated policy field\)/i)).toBeInTheDocument();

    // Trying to submit 200 is blocked by real validation
    fireEvent.click(screen.getByRole('button', { name: /Review & Submit Synthetic Request/i }));
    expect(screen.getByText(/Cannot submit yet/i)).toBeInTheDocument();

    // Manually correct Mode B to 180 and submit cleanly
    fireEvent.change(modeBInput, { target: { value: '180' } });
    fireEvent.click(screen.getByRole('button', { name: /Review & Submit Synthetic Request/i }));
    expect(screen.getByRole('heading', { name: 'Conference Travel Request Submitted' })).toBeInTheDocument();
    expect(screen.getByText('USD 360')).toBeInTheDocument();

    // Reset returns cleanly to empty Step 3 entry
    fireEvent.click(screen.getByRole('button', { name: 'Run Demo Again' }));
    expect(screen.getByLabelText(/Estimated Lodging Cost per Night/i)).toHaveValue(null);

    // Zero localStorage contamination
    expect(window.localStorage.getItem(STORAGE_KEYS.SESSIONS)).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION)).toBeNull();
  });
});
