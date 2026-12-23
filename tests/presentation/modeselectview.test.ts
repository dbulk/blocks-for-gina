// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GAME_MODES } from '@/core/modes';
import ModeSelectView from '@/presentation/modeselectview';

function open (): { view: ModeSelectView, button: (text: string) => HTMLButtonElement, selected: () => Array<string | null> } {
  const view = new ModeSelectView();
  view.setModes(GAME_MODES);
  document.body.replaceChildren(view.container);
  const buttons = (): HTMLButtonElement[] => Array.from(view.container.querySelectorAll('button'));
  return {
    view,
    button: (text) => {
      const match = buttons().find((el) => el.textContent === text);
      if (match === undefined) throw new Error(`no button: ${text}`);
      return match;
    },
    selected: () => buttons().filter((el) => el.ariaPressed === 'true' || el.getAttribute('aria-pressed') === 'true').map((el) => el.textContent)
  };
}

describe('ModeSelectView', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => { store.set(key, value); }
    });
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('offers every mode, with Classic chosen', () => {
    const { button, selected } = open();
    for (const { name } of GAME_MODES) {
      expect(button(name)).toBeDefined();
    }
    expect(selected()).toEqual(['Classic']);
  });

  it('plays the chosen mode, and chooses it again next time', () => {
    const { view, button } = open();
    const play = vi.fn();
    view.addModeCardClickListener(play);
    button('Timed').click();
    expect(play).not.toHaveBeenCalled();
    button('Play').click();
    expect(play).toHaveBeenCalledExactlyOnceWith('timed');
    expect(open().selected()).toEqual(['Timed']);
  });

  it('only shows scores for modes that keep them', () => {
    const { view, button } = open();
    const source = vi.fn(() => Object.assign(document.createElement('div'), { textContent: 'the scores' }));
    view.setHighScoresSource(source);
    button('Sandbox').click();
    button('High Scores').click();
    expect(view.container.textContent).toContain('Sandbox doesn’t keep high scores');
    expect(source).not.toHaveBeenCalled();
    button('Back').click();
    button('Classic').click();
    button('High Scores').click();
    expect(source).toHaveBeenCalledWith('classic');
    expect(view.container.textContent).toContain('the scores');
  });

  it('resumes a saved game', () => {
    const { view, button } = open();
    const resume = vi.fn();
    view.addResumeClickListener(resume);
    view.setResumeVisible(true);
    button('Resume').click();
    expect(resume).toHaveBeenCalledOnce();
  });
});
