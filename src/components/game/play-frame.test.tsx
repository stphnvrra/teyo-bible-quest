import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PlayFrame, PlayLoading } from './play-frame';

vi.mock('./XpIndicator', () => ({ XpIndicator: ({ total }: { total: number }) => <span aria-label={`${total} XP`} /> }));
const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
afterEach(cleanup);

describe('gameplay header', () => {
  it.each(['quiz', 'matching'] as const)('does not show a default level while %s loads', kind => {
    render(<PlayLoading kind={kind} />);
    expect(screen.getByLabelText('Loading game level')).toBeInTheDocument();
    expect(screen.queryByText('Level 1')).not.toBeInTheDocument();
  });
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

  it.each(['quiz', 'matching'] as const)('keeps the %s results focused on the card', kind => {
    render(<PlayFrame kind={kind} results level={1} xp={691} current={10} total={10}><h1>Complete</h1></PlayFrame>);
    expect(screen.queryByRole('link', { name: 'Back to dashboard' })).not.toBeInTheDocument();
    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Complete' })).toBeInTheDocument();
  });
});
