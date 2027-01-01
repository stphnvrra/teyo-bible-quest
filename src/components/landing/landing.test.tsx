import React from 'react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LandingPlayerProvider } from './player-context';
import { LandingActions, LandingNavigation, ModeLink } from './navigation';
import { GameplayPreview, MatchingPreview } from './showcases';

const auth = vi.hoisted(() => ({ user: null as { id: string } | null, loading: false }));
vi.mock('@/components/providers/AuthProvider', () => ({ useAuth: () => auth }));
vi.mock('@/components/providers/MotionProvider', () => ({ useMotion: () => ({ disabled: true }) }));
vi.mock('next/image', () => ({ default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => React.createElement('img', { ...props, alt: props.alt ?? '' }) }));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); auth.user = null; auth.loading = false; });
function reply(player: unknown) {
  return Promise.resolve({ ok: true, json: async () => ({ player }) });
}
function renderLanding() {
  vi.stubGlobal('IntersectionObserver', class {
    observe() {}
    disconnect() {}
  });
  return render(<LandingPlayerProvider><LandingNavigation /><LandingActions /><ModeLink mode="matching" /><GameplayPreview /></LandingPlayerProvider>);
}
describe('landing experience', () => {
  it('waits for verification before showing guest actions and opens the mobile menu', async () => {
    vi.stubGlobal('fetch', vi.fn(() => reply(null)));
    renderLanding();
    expect(screen.queryByText('Log In')).not.toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Start Playing' })).toHaveAttribute('href', '/register?redirect=%2Fquiz');
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(screen.getByRole('navigation', { name: 'Mobile landing navigation' })).toBeVisible();
    fireEvent.keyDown(screen.getByRole('button', { name: 'Close menu' }), { key: 'Escape' });
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveFocus();
  });
  it('uses the saved attempt for authenticated resume and mode links', async () => {
    auth.user = { id: 'player' };
    vi.stubGlobal('fetch', vi.fn(() => reply({ name: 'Stephen', xp: 120, overview: {
      lastCompletedMode: null, modes: [{ mode: 'quiz', level: 2, allCompleted: false, lastFailed: false },
        { mode: 'matching', level: 1, allCompleted: false, lastFailed: false }],
      attempts: [{ sessionId: 'saved', mode: 'quiz', level: 2, answered: 5, total: 10, updatedAt: 'today' }],
    } })));
    renderLanding();
    expect(await screen.findByRole('link', { name: 'Resume' })).toHaveAttribute('href', '/quiz?level=2&mode=quiz&attempt=saved');
    expect(screen.getByText('Bible Trivia · Level 2 · Question 6/10')).toBeInTheDocument();
    expect(screen.queryByText('Join Quest')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Play Match Pairs' })).toHaveAttribute('href', '/matching?level=1');
  });
  it('keeps the signed-in profile picture available in the mobile menu', async () => {
    auth.user = { id: 'player' };
    const avatarUrl = 'data:image/png;base64,iVBORw0KGgo=';
    vi.stubGlobal('fetch', vi.fn(() => reply({ name: 'Stephen', avatarUrl, overview: null })));
    renderLanding();
    await screen.findAllByRole('link', { name: 'Player profile, Stephen' });
    expect(screen.getAllByRole('link', { name: 'Player profile, Stephen' })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    const menu = screen.getByRole('navigation', { name: 'Mobile landing navigation' });
    expect(menu).toContainElement(screen.getByText('Player profile'));
    expect(menu.querySelector('img')).toHaveAttribute('src', avatarUrl);
  });
  it('uses the verified daily status and links to the existing daily page', async () => {
    auth.user = { id: 'player' };
    vi.stubGlobal('fetch', vi.fn(() => reply({ name: 'Player', dailyCompleted: true, overview: null })));
    render(<LandingPlayerProvider><ModeLink mode="daily_challenge" /></LandingPlayerProvider>);
    expect(await screen.findByText('Completed today')).toBeVisible();
    expect(screen.getByRole('link')).toHaveAttribute('href', '/daily');
  });
  it('selects either matching tile first and resets the pair', () => {
    render(<MatchingPreview />);
    fireEvent.click(screen.getByRole('button', { name: 'Sea of Galilee' }));
    expect(screen.getByRole('status')).toHaveTextContent('Pick the other tile');
    fireEvent.click(screen.getByRole('button', { name: 'Fishing boat' }));
    expect(screen.getByRole('status')).toHaveTextContent('Matched!');
    fireEvent.click(screen.getByRole('button', { name: /Reset match, Fishing boat/ }));
    expect(screen.getByRole('status')).toHaveTextContent('Try a match');
  });
  it('provides local demo feedback without writing XP or starting a game', async () => {
    const fetchMock = vi.fn(() => reply(null));
    vi.stubGlobal('fetch', fetchMock);
    renderLanding();
    await screen.findByRole('link', { name: 'Start Playing' });
    fireEvent.click(screen.getByRole('button', { name: /Cana/ }));
    expect(screen.getByText('Correct!')).toBeInTheDocument();
    expect(screen.getByText('John 2:1–11')).toBeInTheDocument();
    expect(screen.getByText('10 demo XP')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('0 demo XP')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Nazareth/ }));
    expect(screen.getByText('0 demo XP')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Correct!')).not.toBeInTheDocument();
  });
  it('continues to the remaining mode after completing the last played mode', async () => {
    auth.user = { id: 'player' };
    vi.stubGlobal('fetch', vi.fn(() => reply({ name: 'Player', overview: {
      lastCompletedMode: 'quiz', attempts: [], modes: [
        { mode: 'quiz', level: 5, allCompleted: true, lastFailed: false },
        { mode: 'matching', level: 3, allCompleted: false, lastFailed: false },
      ],
    } })));
    renderLanding();
    expect(await screen.findByRole('link', { name: 'Continue Playing' })).toHaveAttribute('href', '/matching?level=3');
    expect(screen.getByText('Match Pairs · Level 3')).toBeInTheDocument();
  });
});
