// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest';
import ModeSelectView from '@/presentation/modeselectview';

const ALL_MODES = [
  { id: 'classic', name: 'Classic', description: 'Play until there are no valid moves.', implemented: true, competitive: true },
  { id: 'sandbox', name: 'Sandbox', description: 'Custom board.', implemented: true, competitive: false },
  { id: 'timed', name: 'Timed', description: 'Beat the clock.', implemented: true, competitive: true },
  { id: 'sprint', name: 'Sprint', description: 'Fixed move budget.', implemented: true, competitive: true },
  { id: 'antigravity', name: 'Antigravity', description: 'Blocks float upward.', implemented: true, competitive: true },
  { id: 'cascade', name: 'Cascade', description: 'Chain reactions.', implemented: true, competitive: true },
  { id: 'precision', name: 'Precision', description: 'Min cluster size required.', implemented: true, competitive: true },
  { id: 'infinite', name: 'Infinite', description: 'No pressure.', implemented: true, competitive: false }
];

describe('ModeSelectView', () => {
  it('renders all modes as toggle buttons after setModes()', () => {
    const view = new ModeSelectView();
    view.setModes(ALL_MODES);
    document.body.appendChild(view.container);

    const toggles = view.container.querySelectorAll('button.mode-toggle');
    expect(toggles.length).toBe(8);

    const modeIds = Array.from(toggles).map((btn) => (btn as HTMLButtonElement).dataset.modeId);
    expect(modeIds).toContain('classic');
    expect(modeIds).toContain('sandbox');
    expect(modeIds).toContain('timed');
    expect(modeIds).toContain('sprint');
    expect(modeIds).toContain('antigravity');

    document.body.removeChild(view.container);
  });

  it('selects Classic until another mode is clicked, and only offers scores for modes that keep them', () => {
    const view = new ModeSelectView();
    view.setModes(ALL_MODES);
    const selected = (): Array<string | null> => Array.from(view.container.querySelectorAll('.mode-toggle.selected')).map((el) => el.textContent);
    const scores = view.container.querySelector('.mode-scores-btn') as HTMLButtonElement;
    expect(selected()).toEqual(['Classic']);
    expect(scores.style.visibility).toBe('');

    (view.container.querySelector('[data-mode-id="sandbox"]') as HTMLButtonElement).click();
    expect(selected()).toEqual(['Sandbox']);
    expect(scores.style.visibility).toBe('hidden');
  });

  it('clicking Play calls callback with selected mode', () => {
    const view = new ModeSelectView();
    view.setModes(ALL_MODES);
    document.body.appendChild(view.container);
    const callback = vi.fn();
    view.addModeCardClickListener(callback);

    const sandboxToggle = view.container.querySelector('button.mode-toggle[data-mode-id="sandbox"]') as HTMLButtonElement;
    sandboxToggle.click();
    const playBtn = view.container.querySelector('button.mode-play-btn') as HTMLButtonElement;
    playBtn.click();

    expect(callback).toHaveBeenCalledOnce();
    expect(callback).toHaveBeenCalledWith('sandbox');

    document.body.removeChild(view.container);
  });

  it('setModes replaces existing toggles', () => {
    const view = new ModeSelectView();
    view.setModes([{ id: 'classic', name: 'Classic', description: '', implemented: true, competitive: true }]);
    view.setModes(ALL_MODES);
    document.body.appendChild(view.container);

    const toggles = view.container.querySelectorAll('button.mode-toggle');
    expect(toggles.length).toBe(8);

    document.body.removeChild(view.container);
  });
});

