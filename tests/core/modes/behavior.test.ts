import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import GameState from '@/core/gamestate';
import { getMode } from '@/core/modes';
import { STANDARD_RUN_SETUP } from '@/core/standardboard';
import { createState } from '../../fixtures/state';
import type { ModeBehavior } from '@/core/modes/mode';
import { seeded } from '@/core/random';
import { cascadeState } from '@/core/modes/cascade';
import { precisionState } from '@/core/modes/precision';

const setup = (modeId: string, grid: Array<Array<number | null>>, overrides = {}): { gameState: GameState, behavior: ModeBehavior, reportAutoPop: ReturnType<typeof vi.fn> } => {
  const gameState = new GameState(seeded(1));
  gameState.deserialize(createState(grid, overrides));
  const reportAutoPop = vi.fn();
  const behavior = getMode(modeId).createBehavior({ gameState, setup: STANDARD_RUN_SETUP, reportAutoPop });
  return { gameState, behavior, reportAutoPop };
};

describe('timed behavior', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('awards unused time once and runs the clock out before the summary', () => {
    const { gameState, behavior } = setup('timed', [[1, 2], [3, 4]], { serializedGameDuration: 20000 });

    expect(behavior.onEnding()).toBe(true);
    expect(gameState.getScore()).toBe(4000);

    vi.advanceTimersByTime(325);
    expect(behavior.onEnding()).toBe(true);
    expect(gameState.getPlayedDurationSeconds()).toBe(40);

    vi.advanceTimersByTime(325);
    expect(behavior.onEnding()).toBe(false);
    expect(gameState.getPlayedDurationSeconds()).toBe(60);
    expect(gameState.getScore()).toBe(4000);
  });

  it('gives no bonus when time simply runs out', () => {
    const { gameState, behavior } = setup('timed', [[1, 1], [3, 4]], { serializedGameDuration: 60000 });
    expect(behavior.onEnding()).toBe(false);
    expect(gameState.getScore()).toBe(0);
  });
});

describe('cascade behavior', () => {
  it('reports one automatic follow-up per pop', () => {
    const { gameState, behavior, reportAutoPop } = setup('cascade', [[1, 2, 3], [1, 3, 3]]);
    gameState.updateSelection({ row: 0, col: 0 });

    expect(behavior.onPop()).toBe(2);
    gameState.updateBlocks();
    behavior.onTick();
    expect(reportAutoPop).not.toHaveBeenCalled(); // still settling

    gameState.animating = false;
    behavior.onTick();
    behavior.onTick();
    expect(reportAutoPop).toHaveBeenCalledOnce();
    expect(gameState.getTotalMoves()).toBe(1);
  });
});

describe('cascade chains', () => {
  const playTurn = (grid: Array<Array<number | null>>): GameState => {
    const { gameState, behavior } = setup('cascade', grid);
    gameState.updateSelection({ row: 0, col: 0 });
    behavior.onPop();
    gameState.updateBlocks();
    gameState.animating = false;
    behavior.onTick();
    gameState.updateBlocks();
    return gameState;
  };

  it('doubles the follow-up and counts the extra as combo bonus', () => {
    const gameState = playTurn([[1, 2, 3], [1, 3, 3]]);
    expect(gameState.getScore()).toBe(20 + 2 * 45);
    expect(cascadeState.read(gameState)).toEqual({
      cascadeCurrentChainDepth: 2, cascadeBestChainDepth: 2, cascadeComboBonus: 45, cascadeFollowUpMinSize: null
    });
  });

  it.each([
    ['a pair', [[1, 1], [2, 2]], 2],
    ['a cluster smaller than the opening', [[1, 2, 3], [1, 2, 3], [1, 2, 4], [1, 5, 6]], 4]
  ])('does not follow up with %s', (_what, grid, popped) => {
    const gameState = playTurn(grid);
    expect(gameState.getBlocksPopped()).toBe(popped);
    expect(cascadeState.read(gameState).cascadeCurrentChainDepth).toBe(1);
  });
});

describe('precision behavior', () => {
  it('raises the score by a quarter for each hit in a row, up to double, until a miss', () => {
    const { gameState, behavior } = setup('precision', [[1, 1, 2, 2, 2]], { precisionTargetSize: 2 });
    const hit = (streak: number): number => {
      gameState.deserialize(createState([[1, 1, 2, 2, 2]], { precisionTargetSize: 2, precisionStreak: streak }));
      gameState.updateSelection({ row: 0, col: 0 });
      behavior.onPop();
      return gameState.getScore();
    };
    expect([0, 1, 2, 3, 4, 9].map(hit)).toEqual([20, 25, 30, 35, 40, 40]);

    gameState.updateBlocks();
    gameState.updateSelection({ row: 0, col: 0 });
    behavior.onPop();
    expect(precisionState.read(gameState)).toMatchObject({ precisionStrikes: 1, precisionStreak: 0 });
  });

  it('picks another target when the board no longer has it', () => {
    const { gameState, behavior } = setup('precision', [[1, 1], [2, 3]], { precisionTargetSize: 9 });
    behavior.onTick();
    expect(precisionState.read(gameState).precisionTargetSize).toBe(2);
  });

  it('keeps a resumed target that is still available', () => {
    const { gameState, behavior } = setup('precision', [[1, 1, 2], [3, 3, 3]], { precisionTargetSize: 3 });
    behavior.onStart(true);
    expect(precisionState.read(gameState).precisionTargetSize).toBe(3);
  });

  it('pops only an exact match', () => {
    const { gameState, behavior } = setup('precision', [[1, 1, 2], [3, 3, 3]], { precisionTargetSize: 3 });
    gameState.updateSelection({ row: 0, col: 0 });
    expect(behavior.onPop()).toBe(0);
    expect(precisionState.read(gameState).precisionStrikes).toBe(1);

    gameState.updateSelection({ row: 1, col: 0 });
    expect(behavior.onPop()).toBe(3);
    expect(precisionState.read(gameState).precisionStreak).toBe(1);
  });
});

describe('infinite behavior', () => {
  it('refills the board', () => {
    const { gameState, behavior } = setup('infinite', [[null, null], [1, 1]]);
    behavior.onTick();
    expect(gameState.getNumBlocksRemaining()).toBe(4);
  });
});
