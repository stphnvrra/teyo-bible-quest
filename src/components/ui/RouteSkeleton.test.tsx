import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { RouteSkeleton } from './RouteSkeleton';
import { Button } from './Button';

afterEach(cleanup);

describe('loading states', () => {
  it('announces the functional status once and hides decorative placeholders and devotional text', () => {
    const { container } = render(<RouteSkeleton shape="game" message="Preparing your questions…" devotional="learning" />);
    expect(screen.getByRole('status')).toHaveTextContent('Preparing your questions…');
    expect(container.querySelector('[data-loading-shape="game"]')).toBeInTheDocument();
    expect(container.querySelector('[data-loading-scene="game"]')).toBeInTheDocument();
    expect(screen.getByText('Growing in Scripture.')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('.ui-skeleton')).not.toBeInTheDocument();
  });

  it('selects the account page scenery for route loading', () => {
    const { container, rerender } = render(<RouteSkeleton shape="public" scene="login" />);
    expect(container.querySelector('[data-loading-scene="login"]')).toBeInTheDocument();
    rerender(<RouteSkeleton shape="public" scene="signup" />);
    expect(container.querySelector('[data-loading-scene="signup"]')).toBeInTheDocument();
  });

  it('removes the decorative spinner and enables the control after loading', () => {
    const { rerender, container } = render(<Button loading>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(container.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
    rerender(<Button>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeInTheDocument();
  });
});
