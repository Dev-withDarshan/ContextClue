import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App.jsx';

describe('ContextClue application shell & routing', () => {
  beforeEach(() => {
    window.location.hash = '#/';
    window.localStorage.clear();
  });

  it('renders the polished overview page with workspace, lab, methodology, and quick demo actions', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { name: /interruption-resilient multi-step tasks/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /launch mode b demo/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /launch mode a demo/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /skip to main content/i })).toBeInTheDocument();
  });

  it('navigates between all 4 primary routes (including lazy-loaded Evaluation Lab) and updates aria-current', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('link', { name: 'Run Task' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Conference Travel Request' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Run Task' })).toHaveAttribute('aria-current', 'page');

    fireEvent.click(screen.getByRole('link', { name: 'Evaluation Lab' }));
    expect(await screen.findByRole('heading', { name: 'Evaluation Lab' }, { timeout: 5000 })).toBeInTheDocument();
    expect(await screen.findByText(/no formal sessions recorded yet/i, {}, { timeout: 5000 })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Methodology' }));
    expect(
      screen.getByRole('heading', { name: /study methodology & fairness rules/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Order 4')).toBeInTheDocument();
  });

  it('IA-001 regression: skip-to-content focuses main without changing the active route or hash', async () => {
    window.location.hash = '#/lab';
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Evaluation Lab' }, { timeout: 5000 })).toBeInTheDocument();
    const skipLink = screen.getByRole('link', { name: /skip to main content/i });
    fireEvent.click(skipLink);

    expect(window.location.hash).toBe('#/lab');
    expect(document.activeElement).toBe(document.getElementById('main-content'));
  });
});
