import React from 'react';
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useReadingTimer } from './AnswerReadingTimer';
import { BibleIntroduction } from './BibleIntroduction';
import { XpIndicator } from './XpIndicator';

vi.mock('@/components/providers/MotionProvider', () => ({ useMotion: () => ({ disabled: true }) }));
vi.mock('next/image', () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => React.createElement('img', { ...props, alt: props.alt ?? '' }),
}));
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('reading time', () => {
  it('waits three seconds per explanation and cleans up when leaving', () => {
    vi.useFakeTimers();
    const { result, rerender, unmount } = renderHook(({ id }) => useReadingTimer(id), { initialProps: { id: 'one' as string | null } });
    expect(result.current.ready).toBe(false);
    act(() => vi.advanceTimersByTime(2900));
    expect(result.current.canAdvance()).toBe(false);
    act(() => vi.advanceTimersByTime(100));
    expect(result.current.ready).toBe(true);
    rerender({ id: 'two' });
    expect(result.current.ready).toBe(false);
    act(() => vi.advanceTimersByTime(3000));
    expect(result.current.ready).toBe(true);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('introduction and rewards', () => {
  it('supports scene navigation, back and starting a profile', () => {
    const start = vi.fn();
    render(<BibleIntroduction onStart={start} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start Journey' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apostles' }));
    expect(screen.getByRole('button', { name: 'Apostles' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next scene' }));
    expect(screen.getByText(/John 2:1–11/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start Journey' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create Profile' }));
    expect(start).toHaveBeenCalledOnce();
  });
  it('shows confirmed totals without motion', () => {
    const { rerender } = render(<XpIndicator total={100} />);
    rerender(<XpIndicator total={110} reward={{ id: 'answer', amount: 10 }} />);
    const badge = screen.getByLabelText('110 XP');
    expect(badge).toBeInTheDocument();
    expect(badge.querySelectorAll('svg')).toHaveLength(1);
    expect(document.querySelectorAll('[aria-hidden="true"].flyingCoin')).toHaveLength(0);
  });
});
