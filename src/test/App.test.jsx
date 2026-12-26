import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App.jsx';
import { readStoredJson, STORAGE_KEYS, STORAGE_SCHEMA_VERSION } from '../state/storage.js';

describe('ContextClue Milestone 2 foundation shell', () => {
  beforeEach(() => {
    window.location.hash = '#/';
    window.localStorage.clear();
  });

  it('renders the overview landing page with honest Milestone 2 scope notice', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', {
        name: /interruption-resilient interface for multi-step digital tasks/i
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/foundation shell, design system, and navigation only/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /skip to main content/i })).toBeInTheDocument();
  });

  it('navigates between all 4 primary routes and updates aria-current', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('link', { name: 'Run Task' }));
    expect(screen.getByRole('heading', { name: 'Task Workspace' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Run Task' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Conference Travel Request')).toBeInTheDocument();
    expect(screen.getByText('Equipment Procurement Request')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Evaluation Lab' }));
    expect(screen.getByRole('heading', { name: 'Evaluation Lab' })).toBeInTheDocument();
    expect(screen.getByText(/no evaluation sessions recorded yet/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Methodology' }));
    expect(
      screen.getByRole('heading', { name: /study methodology & fairness rules/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Order 4')).toBeInTheDocument();
  });

  it('handles corrupt localStorage JSON safely without throwing', () => {
    window.localStorage.setItem(STORAGE_KEYS.SESSIONS, '{not-valid-json');
    const result = readStoredJson(STORAGE_KEYS.SESSIONS, []);
    expect(STORAGE_SCHEMA_VERSION).toBe(1);
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('corrupt');
    expect(result.value).toEqual([]);
  });
});
