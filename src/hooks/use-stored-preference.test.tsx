import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useStoredPreference } from './use-stored-preference';

const choices = ['all', 'weekly', 'monthly'] as const;
function Control() {
  const [value, setValue] = useStoredPreference('test-period', 'all', choices);
  return <><p>{value}</p><button onClick={() => setValue('weekly')}>Weekly</button></>;
}

describe('stored display preferences', () => {
  let values: Map<string, string>;
  beforeEach(() => {
    values = new Map();
    vi.mocked(localStorage.getItem).mockImplementation(key => values.get(key) ?? null);
    vi.mocked(localStorage.setItem).mockImplementation((key, value) => { values.set(key, value); });
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it('persists changes and restores them on remount', () => {
    const view = render(<Control />);
    fireEvent.click(screen.getByRole('button', { name: 'Weekly' }));
    expect(values.get('test-period')).toBe('weekly');
    view.unmount();
    render(<Control />);
    expect(screen.getByText('weekly')).toBeInTheDocument();
  });

  it('validates stored values and responds to another tab', () => {
    values.set('test-period', 'invalid');
    render(<Control />);
    expect(screen.getByText('all')).toBeInTheDocument();
    values.set('test-period', 'monthly');
    act(() => window.dispatchEvent(new StorageEvent('storage', { key: 'test-period', newValue: 'monthly' })));
    expect(screen.getByText('monthly')).toBeInTheDocument();
  });

  it('keeps working in memory if storage writes fail', () => {
    vi.mocked(localStorage.setItem).mockImplementation(() => { throw new Error('Storage unavailable'); });
    render(<Control />);
    fireEvent.click(screen.getByRole('button', { name: 'Weekly' }));
    expect(screen.getByText('weekly')).toBeInTheDocument();
  });
});
