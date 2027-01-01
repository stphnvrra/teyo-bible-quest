import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider, useToast } from './ToastProvider';

function Example({ retry }: { retry: () => void }) {
  const { notify } = useToast();
  return <>
    <button onClick={() => notify({ kind: 'success', title: 'Profile updated' })}>Success</button>
    <button onClick={() => notify({ kind: 'error', title: 'Could not save', action: { label: 'Retry', onClick: retry } })}>Error</button>
    <button onClick={() => notify({ kind: 'info', title: 'Progress saved' })}>Info</button>
    <button onClick={() => notify({ kind: 'xp', title: '+10 XP' })}>XP</button>
  </>;
}

afterEach(() => vi.useRealTimers());

describe('toast feedback', () => {
  it('announces, deduplicates and dismisses notifications', () => {
    render(<ToastProvider><Example retry={vi.fn()} /></ToastProvider>);
    fireEvent.click(screen.getByText('Success'));
    fireEvent.click(screen.getByText('Success'));
    expect(screen.getAllByRole('status')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss Profile updated' }));
    expect(screen.queryByText('Profile updated')).not.toBeInTheDocument();
  });

  it('keeps errors until dismissed and invokes retry', () => {
    vi.useFakeTimers();
    const retry = vi.fn();
    render(<ToastProvider><Example retry={retry} /></ToastProvider>);
    fireEvent.click(screen.getByText('Error'));
    act(() => vi.advanceTimersByTime(30000));
    expect(screen.getByRole('alert')).toHaveTextContent('Could not save');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalledOnce();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('expires noncritical notifications and advances the queue', () => {
    vi.useFakeTimers();
    render(<ToastProvider><Example retry={vi.fn()} /></ToastProvider>);
    for (const label of ['Success', 'Error', 'Info', 'XP']) fireEvent.click(screen.getByText(label));
    expect(screen.queryByText('+10 XP')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.queryByText('Profile updated')).not.toBeInTheDocument();
    expect(screen.getByText('+10 XP')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Could not save');
  });

  it('pauses dismissal while focused', () => {
    vi.useFakeTimers();
    render(<ToastProvider><Example retry={vi.fn()} /></ToastProvider>);
    fireEvent.click(screen.getByText('Success'));
    const close = screen.getByRole('button', { name: 'Dismiss Profile updated' });
    fireEvent.focus(close);
    act(() => vi.advanceTimersByTime(10000));
    expect(screen.getByText('Profile updated')).toBeInTheDocument();
  });
});
