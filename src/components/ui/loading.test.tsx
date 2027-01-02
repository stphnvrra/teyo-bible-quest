import '@testing-library/jest-dom/vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { FullPageLoading, LoadingMessage } from './CenteredLoading';
import { ComponentSkeleton, SkeletonButton, SkeletonCard, SkeletonText, type SkeletonKind } from './Skeletons';

afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('loading experience', () => {
  it('renders a decorative wave with one accessible loading status', () => {
    const { container } = render(<LoadingMessage message="Checking your answer…" />);
    expect(screen.getByRole('status')).toHaveTextContent('Checking your answer…');
    const wave = container.querySelector('[aria-hidden=true]');
    expect(wave?.children).toHaveLength(5);
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
  it('hydrates deterministic markup and announces only the functional status', async () => {
    const markup = renderToString(<FullPageLoading message="Loading your quest…" />);
    const container = document.createElement('div');
    container.innerHTML = markup;
    document.body.appendChild(container);
    const errors: unknown[] = [];
    let root: ReturnType<typeof hydrateRoot>;
    await act(async () => { root = hydrateRoot(container, <FullPageLoading message="Loading your quest…" />, { onRecoverableError: e => errors.push(e) }); });
    expect(errors).toEqual([]);
    expect(container.querySelector('[aria-hidden=true]')).toBeTruthy();
    expect(container.querySelector('[role=status]')?.textContent).toBe('Loading your quest…');
    await act(async () => root!.unmount());
    container.remove();
  });

  it('rotates quietly only while mounted and clears its timer', async () => {
    vi.useFakeTimers();
    const clear = vi.spyOn(window, 'clearInterval');
    const { container, unmount } = render(<FullPageLoading />);
    await act(async () => {});
    const first = container.querySelector('p')?.textContent;
    act(() => vi.advanceTimersByTime(5000));
    expect(container.querySelector('p')?.textContent).not.toBe(first);
    expect(container.querySelector('p')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getAllByRole('status')).toHaveLength(1);
    unmount();
    expect(clear).toHaveBeenCalled();
  });

  it.each<SkeletonKind>(['dashboard', 'collection', 'form', 'trivia', 'matching', 'leaderboard', 'history', 'profile', 'lobby'])(
    'renders a non-interactive %s skeleton with a single status', kind => {
      const { container } = render(<ComponentSkeleton kind={kind} message="Loading data…" />);
      expect(screen.getByRole('status')).toHaveTextContent('Loading data…');
      expect(container.querySelector('[aria-busy=true] [aria-hidden=true]')).toBeTruthy();
      expect(container.querySelector('button, a, input')).toBeNull();
    },
  );

  it('renders reusable text, button and card placeholders', () => {
    const { container } = render(<><SkeletonText /><SkeletonButton /><SkeletonCard /></>);
    expect(container.querySelectorAll('[aria-hidden=true]').length).toBeGreaterThan(3);
  });
});
