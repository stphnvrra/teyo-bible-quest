import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from './AuthProvider';
import { PLAYER_EVENT_KEY } from '@/lib/cache/tab-events';

const mocks = vi.hoisted(() => ({
  callback: undefined as undefined | ((event: string, session: { user: { id: string } } | null) => void),
  getSession: vi.fn(), unsubscribe: vi.fn(), clear: vi.fn(),
  cancelQueries: vi.fn().mockResolvedValue(undefined), removeQueries: vi.fn(), invalidateQueries: vi.fn(), replace: vi.fn(),
}));

vi.mock('@supabase/ssr', () => ({ createBrowserClient: () => ({ auth: {
  getSession: mocks.getSession,
  onAuthStateChange: (callback: typeof mocks.callback) => {
    mocks.callback = callback;
    return { data: { subscription: { unsubscribe: mocks.unsubscribe } } };
  },
} }) }));
vi.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({
  cancelQueries: mocks.cancelQueries, removeQueries: mocks.removeQueries, invalidateQueries: mocks.invalidateQueries,
}) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock('@/lib/cache/player-snapshot', () => ({ clearPlayerSnapshot: mocks.clear }));

function Controls() {
  const { user, signOut, refreshUser, initializationError, retryInitialization } = useAuth();
  return <><p>{user?.id ?? 'signed out'}</p>
    {initializationError && <button onClick={() => void retryInitialization()}>Retry session</button>}
    <button onClick={() => void signOut().catch(() => {})}>Log out</button>
    <button onClick={() => void refreshUser()}>Refresh session</button></>;
}

describe('authentication cache privacy', () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.callback = undefined; });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it('clears account caches and redirects on another tab signing out', async () => {
    render(<AuthProvider><Controls /></AuthProvider>);
    act(() => mocks.callback?.('SIGNED_IN', { user: { id: 'account-a' } }));
    expect(screen.getByText('account-a')).toBeInTheDocument();
    act(() => window.dispatchEvent(new StorageEvent('storage', { key: PLAYER_EVENT_KEY, newValue: '{"event":"signed-out"}' })));
    expect(screen.getByText('signed out')).toBeInTheDocument();
    await waitFor(() => expect(mocks.clear).toHaveBeenCalledWith('account-a'));
    expect(mocks.removeQueries).toHaveBeenCalledWith({ queryKey: ['user', 'account-a'] });
    expect(mocks.removeQueries).toHaveBeenCalledWith({ queryKey: ['leaderboard'] });
    expect(mocks.replace).toHaveBeenCalledWith('/login');
  });

  it('keeps the current session when the logout request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    render(<AuthProvider><Controls /></AuthProvider>);
    act(() => mocks.callback?.('SIGNED_IN', { user: { id: 'account-a' } }));
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(screen.getByText('account-a')).toBeInTheDocument();
    expect(mocks.clear).not.toHaveBeenCalled();
  });

  it('clears the previous account when the session changes', async () => {
    render(<AuthProvider><Controls /></AuthProvider>);
    act(() => mocks.callback?.('SIGNED_IN', { user: { id: 'account-a' } }));
    act(() => mocks.callback?.('SIGNED_IN', { user: { id: 'account-b' } }));
    expect(screen.getByText('account-b')).toBeInTheDocument();
    await waitFor(() => expect(mocks.clear).toHaveBeenCalledWith('account-a'));
  });

  it('restores the server-created browser session on refresh', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: { user: { id: 'account-b' } } }, error: null });
    render(<AuthProvider><Controls /></AuthProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Refresh session' }));
    expect(await screen.findByText('account-b')).toBeInTheDocument();
  });

  it('recovers when initial session discovery never completes', async () => {
    vi.useFakeTimers();
    try {
      mocks.getSession.mockResolvedValue({ data: { session: { user: { id: 'recovered' } } }, error: null });
      render(<AuthProvider><Controls /></AuthProvider>);
      act(() => { vi.advanceTimersByTime(15000); });
      expect(screen.getByRole('button', { name: 'Retry session' })).toBeInTheDocument();
      await act(async () => { screen.getByRole('button', { name: 'Retry session' }).click(); });
      expect(screen.getByText('recovered')).toBeInTheDocument();
    } finally { cleanup(); vi.useRealTimers(); }
  });
});
