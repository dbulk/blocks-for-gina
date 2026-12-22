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
  it('renders Play Again button', () => {
    const view = new GameOverOverlayView();
    document.body.appendChild(view.container);

    const primary = view.container.querySelector('button.game-over-action-primary');

    expect(primary).not.toBeNull();
    expect(primary?.textContent).toBe('New Game');

    document.body.removeChild(view.container);
  });

  it('clicking Play Again fires play-again callback', () => {
    const view = new GameOverOverlayView();
    document.body.appendChild(view.container);
    const callback = vi.fn();
    view.addPlayAgainClickListener(callback);

    (view.container.querySelector('button.game-over-action-primary') as HTMLButtonElement).click();

    expect(callback).toHaveBeenCalledOnce();
    document.body.removeChild(view.container);
  });

  it('clicking Play Again fires play-again callback only once', () => {
    const view = new GameOverOverlayView();
    document.body.appendChild(view.container);
    const playAgain = vi.fn();
    view.addPlayAgainClickListener(playAgain);

    (view.container.querySelector('button.game-over-action-primary') as HTMLButtonElement).click();

    expect(playAgain).toHaveBeenCalledOnce();
    document.body.removeChild(view.container);
  });

  it('setVisible(false) hides the container', () => {
    const view = new GameOverOverlayView();
    view.setVisible(false);
    expect(view.container.style.display).toBe('none');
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

  it('shows Time\'s Up title for timed mode', () => {
    const view = new GameOverOverlayView();
    document.body.appendChild(view.container);

    view.setSummary(summary({ modeId: 'timed' }));

    expect(view.container.textContent).toContain('Time\'s Up!');
    expect(view.container.textContent).not.toContain('Game Over');

    document.body.removeChild(view.container);
  });

  it('shows Game Over title for classic mode', () => {
    const view = new GameOverOverlayView();
    document.body.appendChild(view.container);

    view.setSummary(summary({ modeId: 'classic' }));

    expect(view.container.textContent).toContain('Game Over');
    expect(view.container.textContent).not.toContain('Time\'s Up!');

    document.body.removeChild(view.container);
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

  it('shows sprint title and move budget usage in summary', () => {
    const view = new GameOverOverlayView();
    document.body.appendChild(view.container);

    view.setSummary(summary({ modeId: 'sprint' }));

    expect(view.container.textContent).toContain('Sprint Complete!');
    expect(view.container.textContent).toContain('9/10');

    document.body.removeChild(view.container);
  });
});
