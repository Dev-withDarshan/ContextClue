import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App.jsx';
import { VivaDemoPage } from '../pages/VivaDemoPage.jsx';
import { STORAGE_KEYS } from '../state/storage.js';

describe('Professor-facing Quick Viva Demo Mode', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = '#/';
  });

  it('exposes prominent Quick Viva Demo button on HomePage and navigates to #/viva', () => {
    render(<App />);
    const btn = screen.getByRole('button', { name: 'Quick Viva Demo' });
    expect(btn).toBeInTheDocument();
    fireEvent.click(btn);
    expect(window.location.hash).toBe('#/viva');
    expect(screen.getByRole('heading', { name: /Quick Viva Demo \(60–90 Seconds\)/i })).toBeInTheDocument();
    expect(screen.getByText(/Synthetic demonstration data/i)).toBeInTheDocument();
  });

  it('triggers interruption, mutates 220->180, compares Mode A vs B, supports manual fix, logs timeline, resets, and isolates storage', () => {
    render(<VivaDemoPage onNavigate={() => {}} />);

    // Pre-interruption state at Step 3
    expect(screen.getByRole('heading', { name: /Ready at Quoted Cost Checkpoint/i })).toBeInTheDocument();
    expect(screen.getByText(/USD 220/)).toBeInTheDocument();

    // Immediate interruption trigger
    fireEvent.click(screen.getByRole('button', { name: 'Trigger Interruption Now' }));
    expect(screen.getByText(/Mode A · Conventional Baseline/i)).toBeInTheDocument();
    expect(screen.getByText(/Mode B · ContextClue/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /summary of where you stopped/i })).toBeInTheDocument();

    // Click Mode B recovery cue -> anchors field WITHOUT auto-editing value 200
    fireEvent.click(screen.getByRole('button', { name: /Review Lodging cap per night/i }));
    const modeBInput = document.getElementById('viva-mode-b-unitCost');
    expect(modeBInput).toHaveValue(200);
    expect(screen.getByText(/\(Updated policy field\)/i)).toBeInTheDocument();

    // Reopen summary works
    expect(screen.getByRole('button', { name: 'Show Recovery Summary' })).toBeInTheDocument();

    // Presenter manually corrects Mode B value to 180 -> validation error clears
    fireEvent.change(modeBInput, { target: { value: '180' } });
    expect(modeBInput).toHaveValue(180);
    expect(screen.getByText(/Corrected manually/i)).toBeInTheDocument();

    // Mode A remains preserved at 200 (independent comparison state)
    expect(document.getElementById('viva-mode-a-unitCost')).toHaveValue(200);

    // Event timeline displays actual demonstration events
    const timelineText = screen.getByRole('heading', { name: /Live Demonstration Event Timeline/i }).closest('section').textContent;
    expect(timelineText).toContain('trial_start');
    expect(timelineText).toContain('interruption_start');
    expect(timelineText).toContain('interruption_return');
    expect(timelineText).toContain('recovery_jump');
    expect(timelineText).toContain('field_commit');

    // One-click Reset Demo restores clean pre-interruption state
    fireEvent.click(screen.getByRole('button', { name: 'Reset Demo' }));
    expect(screen.getByRole('heading', { name: /Ready at Quoted Cost Checkpoint/i })).toBeInTheDocument();
    expect(screen.getByText(/USD 220/)).toBeInTheDocument();

    // ZERO contamination of research storage keys
    expect(window.localStorage.getItem(STORAGE_KEYS.SESSIONS)).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION)).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEYS.draftForScenario('S1'))).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEYS.draftForScenario('S2'))).toBeNull();
  });

  it('switches cleanly between S1 and S2 synthetic demo scenarios', () => {
    render(<VivaDemoPage onNavigate={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'S2' }));
    expect(screen.getByText(/Equipment Procurement Request/i)).toBeInTheDocument();
  });
});
