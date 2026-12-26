import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { GameIcon, type GameIconName } from './game-icons';

const names: GameIconName[] = [
  'bible-trivia', 'match-pairs', 'daily-challenge', 'practice-mistakes',
  'level', 'level-completed', 'level-locked', 'streak', 'accuracy', 'xp',
  'leaderboard', 'medal-gold', 'medal-silver', 'medal-bronze', 'scholar',
];

describe('game icon artwork', () => {
  it.each(names)('renders %s as a decorative scalable SVG', name => {
    const markup = renderToStaticMarkup(<GameIcon name={name} size={20} />);
    expect(markup).toContain('viewBox="0 0 64 64"');
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain('data-compact="true"');
    expect(markup).toContain('data-game-icon="' + name + '"');
    expect(markup).toContain('<path');
  });

  it('keeps detailed artwork available at larger sizes', () => {
    const markup = renderToStaticMarkup(<GameIcon name="bible-trivia" size={48} />);
    expect(markup).not.toContain('data-compact=');
  });
});
