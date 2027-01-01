import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { XpIndicator } from './XpIndicator';

vi.mock('@/components/providers/MotionProvider', () => ({ useMotion: () => ({ disabled: false }) }));

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('floating XP rewards', () => {
  it('animates coin artwork from the reward source and removes it on unmount', () => {
    const animate = vi.fn(() => ({ onfinish: null }));
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
    const original = Element.prototype.animate;
    Element.prototype.animate = animate as unknown as typeof Element.prototype.animate;
    try {
      const view = render(<><span data-xp-source>+10 XP</span><XpIndicator total={110} reward={{ id: 'answer', amount: 10 }} /></>);
      expect(animate).toHaveBeenCalledTimes(3);
      const coins = document.body.querySelectorAll('span[aria-hidden="true"] > svg');
      expect(coins).toHaveLength(3);
      view.unmount();
      expect(document.body.querySelectorAll('span[aria-hidden="true"] > svg')).toHaveLength(0);
    } finally {
      Element.prototype.animate = original;
      vi.unstubAllGlobals();
    }
  });
});
