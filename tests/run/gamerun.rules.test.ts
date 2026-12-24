// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGameRun, runFrame } from '../fixtures/gamerun';
import { createState } from '../fixtures/state';
import type { GameStateSnapshot } from '@/core/gamestate';
import { cascadeState } from '@/core/modes/cascade';
import { precisionState } from '@/core/modes/precision';

type Grid = Array<Array<number | null>>;

const play = (modeId: string, grid: Grid, overrides: Partial<GameStateSnapshot> = {}, deps: object = {}, page: object = {}) => {
  let cell = { row: 0, col: 0 };
  let onUndo = (): void => {};
  let onRedo = (): void => {};
  let onHome = (): void => {};
  let undoEnabled = false;
  let redoEnabled = false;
  const save = vi.fn();
  const showGameOver = vi.fn();
  const setSessionUIState = vi.fn();
  const { run, canvas } = createGameRun({
    modeId,
    setup: { numRows: grid.length, numColumns: grid[0].length },
    savedState: createState(grid, overrides),
    renderer: { getGridIndicesFromClientPosition: () => cell, showGameOver },
    ui: {
      addNewGameClickListener: (callback: () => void) => { onHome = callback; },
      addUndoListener: (callback: () => void) => { onUndo = callback; },
      addRedoListener: (callback: () => void) => { onRedo = callback; },
      setUndoEnabled: (enabled: boolean) => { undoEnabled = enabled; },
      setRedoEnabled: (enabled: boolean) => { redoEnabled = enabled; }
    },
    page: { setSessionUIState, ...page },
    deps: { sessionStorage: { save, clear: () => {} }, ...deps }
  });
  const click = (row: number, col: number, button: number = 0): void => {
    cell = { row, col };
    const event = new Event('pointerup');
    Object.defineProperties(event, { clientX: { value: 0 }, clientY: { value: 0 }, button: { value: button }, pointerType: { value: 'mouse' } });
    canvas.dispatchEvent(event);
  };
  const frame = (): void => { runFrame(run); };
  const settle = (): void => {
    frame();
    run.gameState.animating = false;
    frame();
  };
  return {
    run, state: run.gameState, save, showGameOver, setSessionUIState, click, frame, settle,
    undo: () => { onUndo(); },
    redo: () => { onRedo(); },
    home: () => { onHome(); },
    undoEnabled: () => undoEnabled,
    redoEnabled: () => redoEnabled
  };
};

// column 0 is a pair, column 1 a pair, so one pop leaves another move
const TWO_PAIRS: Grid = [[1, 2], [1, 2]];
const ONE_PAIR: Grid = [[1, 2], [1, 3]];

describe('run rules', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  describe('undo', () => {
    it('restores the board but never the clock', () => {
      const game = play('timed', TWO_PAIRS, { serializedGameDuration: 10000 });
      game.click(0, 0);
      game.frame();
      vi.advanceTimersByTime(5000);
      game.undo();
      expect(game.state.getNumBlocksRemaining()).toBe(4);
      expect(game.state.getScore()).toBe(0);
      expect(game.state.getPlayedDurationSeconds()).toBe(15);

      vi.advanceTimersByTime(5000);
      game.redo();
      expect(game.state.getNumBlocksRemaining()).toBe(2);
      expect(game.state.getPlayedDurationSeconds()).toBe(20);
    });

    it('is off once the run is over, so a score is recorded only once', () => {
      const record = vi.fn(() => ({ rank: 1, topEntries: [] }));
      const game = play('classic', ONE_PAIR, {}, { highScores: { record } });
      game.click(0, 0);
      game.frame();
      expect(record).toHaveBeenCalledOnce();
      expect(game.undoEnabled()).toBe(false);

      game.undo();
      game.frame();
      game.click(0, 0);
      game.frame();
      expect(game.state.getNumBlocksRemaining()).toBe(2);
      expect(record).toHaveBeenCalledOnce();
      expect(game.setSessionUIState).toHaveBeenLastCalledWith('gameOverSummary');
    });

    it('is off as soon as the last move is made, even before the next frame', () => {
      const game = play('classic', ONE_PAIR);
      game.click(0, 0);
      game.undo();
      expect(game.state.getNumBlocksRemaining()).toBe(2);
    });

    it('reverses a whole cascade turn', () => {
      const game = play('cascade', [[1, 2, 3, 4], [1, 3, 3, 4]]);
      game.click(0, 0);
      game.frame();
      game.settle();
      expect(game.state.getBlocksPopped()).toBe(5);

      game.undo();
      expect(game.state.getNumBlocksRemaining()).toBe(8);
      expect(game.state.getScore()).toBe(0);
      expect(game.state.hasUndo()).toBe(false);

      game.redo();
      expect(game.state.getNumBlocksRemaining()).toBe(3);
      expect(game.state.getBlocksPopped()).toBe(5);
    });

    it('waits for a pending cascade follow-up', () => {
      const game = play('cascade', [[1, 2, 3, 4], [1, 3, 3, 4]]);
      game.click(0, 0);
      game.frame();
      expect(game.undoEnabled()).toBe(false);
      game.undo();
      expect(game.state.getNumBlocksRemaining()).toBe(6);

      game.settle();
      game.frame();
      expect(game.undoEnabled()).toBe(true);
    });

    it('keeps precision strikes', () => {
      const game = play('precision', [[1, 2, 3], [1, 2, 3]], { precisionTargetSize: 2 });
      game.click(0, 0);
      game.settle();
      precisionState.update(game.state, { precisionTargetSize: 5 });
      game.click(0, 0);
      expect(precisionState.read(game.state).precisionStrikes).toBe(1);
      game.undo();
      expect(game.state.getNumBlocksRemaining()).toBe(6);
      expect(precisionState.read(game.state).precisionStrikes).toBe(1);
    });
  });

  describe('pop timing', () => {
    it('scores a cluster once when clicked twice in one frame', () => {
      const game = play('classic', TWO_PAIRS);
      game.click(0, 0);
      game.click(0, 0);
      game.frame();
      expect(game.state.getScore()).toBe(20);
      expect(game.state.getTotalMoves()).toBe(1);
    });

    it('keeps a cascade follow-up when clicked twice in one frame', () => {
      const game = play('cascade', [[1, 2, 3, 4], [1, 3, 3, 4]]);
      game.click(0, 0);
      game.click(0, 0);
      game.frame();
      game.settle();
      expect(game.state.getBlocksPopped()).toBe(5);
    });

    it('keeps a cascade follow-up when a click that pops nothing lands during the fall', () => {
      const game = play('cascade', [[1, 2, 3, 4], [1, 3, 3, 4]]);
      game.click(0, 0);
      game.frame();
      game.click(-1, -1);
      game.settle();
      expect(game.state.getBlocksPopped()).toBe(5);
      expect(cascadeState.read(game.state).cascadeBestChainDepth).toBe(2);
    });

    it('applies the pop before redo state or a save is captured', () => {
      const game = play('classic', TWO_PAIRS);
      game.click(0, 0);
      game.run.save();
      expect(game.save.mock.calls[0][0]).toMatchObject({ score: 20, griddata: [[2, null], [2, null]] });

      const other = play('classic', TWO_PAIRS);
      other.click(0, 0);
      other.undo();
      other.redo();
      expect(other.state.getNumBlocksRemaining()).toBe(2);
    });
  });

  it('slides blocks into place by itself, then lets the next turn go on', () => {
    const game = play('cascade', [[1, 2, 3, 4], [1, 3, 3, 4]]);
    game.click(0, 0);
    game.frame();
    expect(game.state.animating).toBe(true);
    expect(game.state.getBlockOffset({ row: 1, col: 0 }).x).toBe(1);

    vi.advanceTimersByTime(40);
    const halfway = game.state.getBlockOffset({ row: 1, col: 0 }).x;
    expect(halfway).toBeGreaterThan(0);
    expect(halfway).toBeLessThan(1);

    vi.advanceTimersByTime(200);
    expect(game.state.animating).toBe(false);
    expect(game.state.getBlockOffset({ row: 1, col: 0 }).x).toBe(0);
    game.frame();
    expect(game.state.getBlocksPopped()).toBe(5);
  });

  describe('saving', () => {
    it('saves when the page is hidden or left, and not when shown', () => {
      const game = play('classic', TWO_PAIRS);
      const visibility = vi.spyOn(document, 'visibilityState', 'get');
      visibility.mockReturnValue('visible');
      document.dispatchEvent(new Event('visibilitychange'));
      expect(game.save).not.toHaveBeenCalled();

      visibility.mockReturnValue('hidden');
      document.dispatchEvent(new Event('visibilitychange'));
      expect(game.save).toHaveBeenCalledTimes(1);
      window.dispatchEvent(new Event('pagehide'));
      expect(game.save).toHaveBeenCalledTimes(2);

      visibility.mockRestore();
      game.run.dispose();
      window.dispatchEvent(new Event('pagehide'));
      expect(game.save).toHaveBeenCalledTimes(2);
    });

    it('keeps a cascade follow-up still to come', () => {
      const game = play('cascade', [[1, 2, 3, 4], [1, 3, 3, 4]]);
      game.click(0, 0);
      game.run.save();
      const saved: GameStateSnapshot = JSON.parse(JSON.stringify(game.save.mock.calls[0][0]));
      game.settle();
      game.frame();
      expect(game.state.getBlocksPopped()).toBe(5);

      const resumed = play('cascade', saved.griddata, saved);
      resumed.settle();
      resumed.frame();
      expect(resumed.state.serialize()).toEqual(game.state.serialize());
      expect(cascadeState.read(resumed.state).cascadeFollowUpMinSize).toBeNull();
    });
  });

  describe('leaving a run', () => {
    const setVisibility = (value: 'hidden' | 'visible'): void => {
      const spy = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(value);
      document.dispatchEvent(new Event('visibilitychange'));
      spy.mockRestore();
    };
    const recorder = () => vi.fn((entry: { score: number, elapsedSeconds: number }) => ({ rank: 1, topEntries: [entry] }));

    it('stops the clock when the page is hidden, until the player resumes', () => {
      const showPause = vi.fn();
      const game = play('timed', TWO_PAIRS, { serializedGameDuration: 10000 }, {}, { showPause });
      vi.advanceTimersByTime(5000);
      setVisibility('hidden');
      window.dispatchEvent(new Event('pagehide'));
      vi.advanceTimersByTime(120000);
      expect(game.save.mock.lastCall?.[0].serializedGameDuration).toBe(15000);
      setVisibility('visible');
      window.dispatchEvent(new Event('pageshow'));
      vi.advanceTimersByTime(3000);
      expect(game.state.getPlayedDurationSeconds()).toBe(15);
      expect(showPause).toHaveBeenCalledOnce();
      showPause.mock.calls[0][0].onResume();
      vi.advanceTimersByTime(2000);
      expect(game.state.getPlayedDurationSeconds()).toBe(17);
      game.frame();
      expect(game.setSessionUIState).toHaveBeenLastCalledWith('inGame');
    });

    it.each([0, 1, 5])('records the full early-finish score when going home after %i frames', (frames) => {
      const record = recorder();
      const game = play('timed', ONE_PAIR, { serializedGameDuration: 20000 }, { highScores: { record } });
      game.click(0, 0);
      for (let i = 0; i < frames; i++) {
        game.frame();
        vi.advanceTimersByTime(16);
      }
      expect(record).not.toHaveBeenCalled();
      game.home();
      expect(record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ score: 4020, elapsedSeconds: 60 }), 'timed');
      expect(game.setSessionUIState).toHaveBeenLastCalledWith('modeSelect');
      expect(game.save).not.toHaveBeenCalled();
    });

    it('records a finished run once when the page is hidden during the early finish', () => {
      const record = recorder();
      const game = play('timed', ONE_PAIR, { serializedGameDuration: 20000 }, { highScores: { record } });
      game.click(0, 0);
      game.frame();
      setVisibility('hidden');
      expect(record).toHaveBeenCalledOnce();
      setVisibility('visible');
      vi.advanceTimersByTime(1000);
      game.frame();
      game.home();
      expect(record).toHaveBeenCalledOnce();
      expect(record.mock.calls[0][0].score).toBe(4020);
    });
  });

  describe('input', () => {
    it('pops with the primary button only', () => {
      const game = play('classic', TWO_PAIRS);
      game.click(0, 0, 2);
      game.click(0, 0, 1);
      expect(game.state.getTotalMoves()).toBe(0);
      game.click(0, 0);
      expect(game.state.getTotalMoves()).toBe(1);
    });

    it('gives a precision strike only for popping a cluster of the wrong size', () => {
      const game = play('precision', [[null, 2, 4], [1, 3, 4], [5, 3, 4]], { precisionTargetSize: 3 });
      game.click(0, 0);
      game.click(1, 0);
      expect(precisionState.read(game.state).precisionStrikes).toBe(0);
      game.click(1, 1);
      expect(precisionState.read(game.state).precisionStrikes).toBe(1);
    });
  });

  describe('boards without moves', () => {
    it('reshuffles in infinite, keeping score, stats and clock', () => {
      const game = play('infinite', [[1, 2, 3], [4, 0, 1], [2, 3, 4]], { score: 500, totalMoves: 9, blocksPopped: 40, serializedGameDuration: 30000 });
      game.settle();
      expect(game.state.hasMoreMoves()).toBe(true);
      expect(game.state.getNumBlocksRemaining()).toBe(9);
      expect(game.state.getScore()).toBe(500);
      expect(game.state.getTotalMoves()).toBe(9);
      expect(game.state.getBlocksPopped()).toBe(40);
      expect(game.state.getPlayedDurationSeconds()).toBe(30);
    });

    it('never starts a run on a board without moves', () => {
      let next = 0;
      // consecutive blocks always differ, so random boards never have a match
      const random = (): number => (next++ % 7) / 7;
      const { run } = createGameRun({ modeId: 'sandbox', setup: { numRows: 5, numColumns: 5, numBlockTypes: 7, clusterStrength: 0 }, deps: { random } });
      expect(run.gameState.hasMoreMoves()).toBe(true);
    });
  });

  it('stops redrawing a finished board once the fade is done, until something changes', () => {
    const game = play('classic', ONE_PAIR);
    game.click(0, 0);
    game.settle();
    for (let i = 0; i < 60; i++) game.frame();
    expect(game.showGameOver).toHaveBeenLastCalledWith(0.9);
    game.showGameOver.mockClear();
    game.frame();
    expect(game.showGameOver).not.toHaveBeenCalled();

    game.state.blocksDirty = true;
    game.frame();
    expect(game.showGameOver).toHaveBeenCalledOnce();
  });
});
