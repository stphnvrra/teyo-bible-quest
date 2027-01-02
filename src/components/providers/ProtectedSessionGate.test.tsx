import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProtectedSessionGate } from './ProtectedSessionGate';

const state = vi.hoisted(() => ({
  path: '/dashboard', initializationError: true, loading: false, retry: vi.fn(),
}));
vi.mock('next/navigation', () => ({ usePathname: () => state.path }));
vi.mock('./AuthProvider', () => ({ useAuth: () => ({
  initializationError: state.initializationError, loading: state.loading, retryInitialization: state.retry,
}) }));

afterEach(() => {
  cleanup(); state.path = '/dashboard'; state.initializationError = true; state.loading = false; state.retry.mockClear();
});

describe('protected session recovery', () => {
  it('offers a retry and login when session discovery fails', () => {
    render(<ProtectedSessionGate><p>Dashboard content</p></ProtectedSessionGate>);
    expect(screen.queryByText('Dashboard content')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Unable to restore your session' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(state.retry).toHaveBeenCalledOnce();
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
  });
  it('leaves public content available and restores protected content after recovery', () => {
    state.path = '/login';
    const { rerender } = render(<ProtectedSessionGate><p>Form</p></ProtectedSessionGate>);
    expect(screen.getByText('Form')).toBeInTheDocument();
    state.path = '/quiz'; state.initializationError = false;
    rerender(<ProtectedSessionGate><p>Game</p></ProtectedSessionGate>);
    expect(screen.getByText('Game')).toBeInTheDocument();
  });
});
