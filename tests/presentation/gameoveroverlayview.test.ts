// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest';
import GameOverOverlayView, { type RunSummary } from '@/presentation/gameoveroverlayview';

const summary = (overrides: Partial<RunSummary>): RunSummary => ({
  modeId: 'classic',
  score: 200,
  time: '00:45',
  blocksPopped: 20,
  blocksRemaining: 5,
  largestCluster: 4,
  totalMoves: 9,
  highScores: [],
  rank: null,
  sandboxBest: null,
  isNewSandboxBest: false,
  ...overrides
});

describe('GameOverOverlayView', () => {
  it('reports a click on New Game', () => {
    const view = new GameOverOverlayView();
    document.body.appendChild(view.container);
    const callback = vi.fn();
    view.addPlayAgainClickListener(callback);

    (view.container.querySelector('button.game-over-action-primary') as HTMLButtonElement).click();

    expect(callback).toHaveBeenCalledOnce();
    document.body.removeChild(view.container);
  });

  it('renders sandbox personal best summary instead of ranked highscores', () => {
    const view = new GameOverOverlayView();
    document.body.appendChild(view.container);

    view.setSummary(summary({
      modeId: 'sandbox',
      sandboxBest: { score: 140, elapsedSeconds: 70, rows: 8, columns: 12, playedAt: 1 },
      isNewSandboxBest: true
    }));

    expect(view.container.textContent).toContain('Sandbox Personal Best');
    expect(view.container.textContent).toContain('New personal best');
    expect(view.container.textContent).toContain('140 pts');
    expect(view.container.textContent).not.toContain('High Scores');

    document.body.removeChild(view.container);
  });

  it('shows the figures of the run, worded by its mode', () => {
    const view = new GameOverOverlayView();
    view.setSummary(summary({ modeId: 'sprint', rank: 1, highScores: [{ score: 200, elapsedSeconds: 45, rows: 10, columns: 20, playedAt: 1 }] }));

    const { textContent } = view.container;
    for (const text of ['Sprint Complete!', 'Score200', 'Time00:45', 'Blocks Popped20', 'Blocks Remaining5', 'Largest Cluster4', 'Moves9/10', 'High Scores']) {
      expect(textContent).toContain(text);
    }
    expect(view.container.querySelectorAll('li.new')).toHaveLength(1);
  });

  it('hides blocks remaining card for timed mode', () => {
    const view = new GameOverOverlayView();
    document.body.appendChild(view.container);

    view.setSummary(summary({ modeId: 'timed' }));
    const cards = Array.from(view.container.querySelectorAll('div[style*="border"]'));
    const remainingCard = cards.find(c => c.textContent?.includes('Blocks Remaining'));

    expect((remainingCard as HTMLElement | undefined)?.style.display).toBe('none');

    document.body.removeChild(view.container);
  });
});
