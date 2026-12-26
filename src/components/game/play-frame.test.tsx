import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PlayFrame } from './play-frame';

vi.mock('./XpIndicator', () => ({ XpIndicator: ({ total }: { total: number }) => <span aria-label={`${total} XP`} /> }));
const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
afterEach(cleanup);

describe('gameplay header', () => {
  it('exposes an arrow-only dashboard link and preserves exit confirmation', () => {
    render(<PlayFrame kind="quiz" level={2} current={3} total={10} xp={691} confirmExit><p>Question</p></PlayFrame>);
    const back = screen.getByRole('link', { name: 'Back to dashboard' });
    expect(back).toHaveAttribute('href', '/dashboard');
    expect(back).toHaveTextContent('');
    expect(screen.getByRole('progressbar', { name: 'Quiz progress' })).toHaveAttribute('aria-valuenow', '3');
    expect(screen.getByLabelText('691 XP')).toBeInTheDocument();
    const dialog = document.querySelector('dialog')!;
    dialog.showModal = vi.fn();
    fireEvent.click(back);
    expect(dialog.showModal).toHaveBeenCalledOnce();
  });

  it.each(['quiz', 'matching'] as const)('shows the %s results header with final progress', kind => {
    render(<PlayFrame kind={kind} results level={1} xp={691} current={10} total={10}><h1>Complete</h1></PlayFrame>);
    expect(screen.getByRole('link', { name: 'Back to dashboard' })).toHaveAttribute('href', '/dashboard');
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '10');
    expect(screen.getByLabelText('691 XP')).toBeInTheDocument();
  });
});
