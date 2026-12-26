import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App.jsx';

describe('ContextClue application shell & routing', () => {
  beforeEach(() => {
    window.location.hash = '#/';
    window.localStorage.clear();
  });

  it('renders the overview landing page with links to live workspace, lab, and methodology', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { name: /contextclue task workspace/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /open task workspace/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /skip to main content/i })).toBeInTheDocument();
  });

  it('navigates between all 4 primary routes and updates aria-current', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('link', { name: 'Run Task' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Conference Travel Request' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Run Task' })).toHaveAttribute('aria-current', 'page');

    fireEvent.click(screen.getByRole('link', { name: 'Evaluation Lab' }));
    expect(screen.getByRole('heading', { name: 'Evaluation Lab' })).toBeInTheDocument();
    expect(screen.getByText(/no evaluation sessions recorded yet/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Methodology' }));
    expect(
      screen.getByRole('heading', { name: /study methodology & fairness rules/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Order 4')).toBeInTheDocument();
  });

  it('IA-001 regression: skip-to-content focuses main without changing the active route or hash', () => {
    window.location.hash = '#/lab';
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Evaluation Lab' })).toBeInTheDocument();
    const skipLink = screen.getByRole('link', { name: /skip to main content/i });
    fireEvent.click(skipLink);

    expect(window.location.hash).toBe('#/lab');
    expect(screen.getByRole('heading', { name: 'Evaluation Lab' })).toBeInTheDocument();
    expect(document.activeElement).toBe(document.getElementById('main-content'));
  });
});
