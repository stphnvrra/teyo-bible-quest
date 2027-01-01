import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CompactResults } from './CompactResults';

afterEach(cleanup);

describe('game result headings', () => {
  it.each([
    { gameName: 'Bible Trivia', daily: false, pair: false },
    { gameName: 'Match Pairs', daily: false, pair: true },
    { gameName: 'Daily Challenge', daily: true, pair: false },
  ])('shows Try again for a failed $gameName round', props => {
    render(<CompactResults {...props} title="Round complete" correct={1} total={6} accuracy={17}
      xp={10} level={1} passed={false} primary={<button>Continue</button>} />);
    expect(screen.getByRole('heading', { name: 'Try again' })).toBeInTheDocument();
  });
});
