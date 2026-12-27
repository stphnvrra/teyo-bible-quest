import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { JesusGuide } from './JesusGuide';

vi.mock('next/image', () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => React.createElement('img', { ...props, alt: props.alt ?? '' }),
}));

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Jesus guide', () => {
  it('mounts at the document root and retains its accessible toggle', () => {
    const { container } = render(<div style={{ transform: 'translateX(0)' }}><JesusGuide /></div>);
    const toggle = screen.getByRole('button', { name: 'Open Jesus guide' });
    expect(container.contains(toggle)).toBe(false);
    expect(toggle.closest('aside')?.parentElement).toBe(document.body);
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Hide Jesus guide' })).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Close guide' }));
    expect(screen.getByRole('button', { name: 'Open Jesus guide' })).toHaveAttribute('aria-expanded', 'false');
  });
});
