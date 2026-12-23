import { describe, expect, it } from 'vitest';
import GameState from '@/core/gamestate';
import { seeded } from '@/core/random';

const makeStateFromGrid = (griddata: Array<Array<number | null>>, score: number = 0): GameState => {
  const state = new GameState(seeded(1));
  state.deserialize({ griddata, score, serializedGameDuration: 0 });
  return state;
};

describe('GameState', () => {
  it('initializes with expected block count', () => {
    const state = new GameState(seeded(1));
    state.reset({ numRows: 6, numColumns: 4, numBlockTypes: 3, clusterStrength: 0 });
    expect(state.getNumBlocksRemaining()).toBe(24);
    expect(state.getScore()).toBe(0);
  });

  it('detects when no moves remain', () => {
    const state = makeStateFromGrid([
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9]
    ]);
    expect(state.hasMoreMoves()).toBe(false);
  });

  it('detects available moves when adjacent matches exist', () => {
    const state = makeStateFromGrid([
      [1, 2, 3],
      [4, 2, 6],
      [7, 8, 9]
    ]);
    expect(state.hasMoreMoves()).toBe(true);
  });

  it('counts number of available moves as removable clusters', () => {
    const state = makeStateFromGrid([
      [1, 1, 2],
      [3, 4, 2],
      [5, 6, 7]
    ]);

    expect(state.getAvailableMoves()).toBe(2);
  });

  it('builds pop preview score from selected cluster', () => {
    const state = makeStateFromGrid([
      [1, 2, 3],
      [1, 4, 5],
      [6, 7, 8]
    ]);

    state.updateSelection({ row: 0, col: 0 });
    expect(state.getNumBlocksToPop()).toBe(2);
    expect(state.getPopListScore()).toBe(state.computeScore(2));
  });

  it('clears preview and pending pop state on reset', () => {
    const state = makeStateFromGrid([
      [1, 2, 3],
      [1, 4, 5],
      [6, 7, 8]
    ]);

    state.updateSelection({ row: 0, col: 0 });
    state.doPop();

    expect(state.getNumBlocksToPop()).toBe(2);

    state.reset({ numRows: 3, numColumns: 3, numBlockTypes: 3, clusterStrength: 0 });

    expect(state.getNumBlocksToPop()).toBe(0);
    expect(state.animating).toBe(false);
    expect(state.getNumBlocksRemaining()).toBe(9);
  });

  it('applies pop, updates score, and supports undo', () => {
    const state = new GameState(seeded(1));
    state.deserialize({
      griddata: [
        [1, 2, 3],
        [1, 4, 5],
        [6, 7, 8]
      ],
      score: 0,
      serializedGameDuration: 0
    });

    state.updateSelection({ row: 0, col: 0 });
    state.doPop();
    expect(state.getScore()).toBe(state.computeScore(2));

    state.updateBlocks();
    expect(state.getNumBlocksRemaining()).toBe(7);
    expect(state.getTotalMoves()).toBe(1);
    expect(state.getLargestCluster()).toBe(2);
    expect(state.hasUndo()).toBe(true);

    state.undo();
    expect(state.getScore()).toBe(0);
    expect(state.getTotalMoves()).toBe(0);
    expect(state.getLargestCluster()).toBe(0);
    expect(state.getNumBlocksRemaining()).toBe(9);
    expect(state.hasUndo()).toBe(false);
  });

  it('still removes blocks if selection changes after a pop is committed', () => {
    const state = makeStateFromGrid([
      [1, 2, 3],
      [1, 4, 5],
      [6, 7, 8]
    ]);

    state.updateSelection({ row: 0, col: 0 });
    state.doPop();

    // Touch/pointer cleanup can clear hover state before the next frame.
    state.updateSelection({ row: -1, col: -1 });
    state.updateBlocks();

    expect(state.getNumBlocksRemaining()).toBe(7);
    expect(state.getScore()).toBe(state.computeScore(2));
  });

  it('supports redo after undo', () => {
    const state = makeStateFromGrid([
      [1, 2, 3],
      [1, 4, 5],
      [6, 7, 8]
    ]);

    state.updateSelection({ row: 0, col: 0 });
    state.doPop();
    state.updateBlocks();

    const afterPop = state.serialize();
    expect(state.hasUndo()).toBe(true);
    expect(state.hasRedo()).toBe(false);

    state.undo();
    expect(state.hasRedo()).toBe(true);

    state.redo();
    expect(state.serialize().griddata).toEqual(afterPop.griddata);
    expect(state.getScore()).toBe(afterPop.score);
    expect(state.getTotalMoves()).toBe(afterPop.totalMoves ?? 0);
    expect(state.getLargestCluster()).toBe(afterPop.largestCluster ?? 0);
  });

  it('clears redo stack after a new action', () => {
    const state = makeStateFromGrid([
      [1, 1, 3],
      [2, 4, 5],
      [2, 7, 8]
    ]);

    state.updateSelection({ row: 0, col: 0 });
    state.doPop();
    state.updateBlocks();
    state.undo();

    expect(state.hasRedo()).toBe(true);

    state.updateSelection({ row: 1, col: 0 });
    state.doPop();
    expect(state.hasRedo()).toBe(false);
  });

  it('does not pop when selection is invalid', () => {
    const state = new GameState(seeded(1));
    state.deserialize({
      griddata: [
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9]
      ],
      score: 0,
      serializedGameDuration: 0
    });

    state.updateSelection({ row: 0, col: 0 });
    expect(state.getNumBlocksToPop()).toBe(0);
    expect(state.doPop()).toBe(0);
    expect(state.getScore()).toBe(0);
    expect(state.hasUndo()).toBe(false);
  });

  it('serializes and deserializes grid + score correctly', () => {
    const state = makeStateFromGrid([
      [1, null, null],
      [4, 5, null],
      [7, 8, 9]
    ], 123);

    const payload = state.serialize();
    const restored = new GameState(seeded(1));
    restored.deserialize(payload);

    expect(restored.serialize().griddata).toEqual(payload.griddata);
    expect(restored.getScore()).toBe(123);
    expect(restored.getTotalMoves()).toBe(payload.totalMoves ?? 0);
    expect(restored.getLargestCluster()).toBe(payload.largestCluster ?? 0);
  });

  it('animates drop offsets and eventually settles', () => {
    const state = makeStateFromGrid([
      [1, 9, 9],
      [2, 9, 8],
      [2, 7, 6]
    ]);

    state.updateSelection({ row: 1, col: 0 });
    state.doPop();
    state.updateBlocks();

    expect(state.animating).toBe(true);

    let stillAnimating = true;
    for (let i = 0; i < 30; i++) {
      stillAnimating = state.decrementOffsets(0.1);
    }

    expect(stillAnimating).toBe(false);
  });

  it('refills null cells from top and restores full board occupancy', () => {
    const state = makeStateFromGrid([
      [1, null, null],
      [4, 2, null],
      [7, 5, 3]
    ]);

    state.refillNullBlocksFromTop(3);

    expect(state.getNumBlocksRemaining()).toBe(9);
    expect(state.getBlockID({ row: 0, col: 1 })).not.toBeNull();
    expect(state.getBlockID({ row: 0, col: 2 })).not.toBeNull();
    expect(state.getBlockID({ row: 1, col: 2 })).not.toBeNull();
    expect(state.getBlockOffset({ row: 1, col: 2 }).y).toBeGreaterThan(0);
  });

  it('applies antigravity settle upward after a pop', () => {
    const state = makeStateFromGrid([
      [1, 9],
      [1, 8],
      [2, 7]
    ]);

    state.setGravityDirection('up');
    state.updateSelection({ row: 0, col: 0 });
    state.doPop();
    state.updateBlocks();

    expect(state.getBlockID({ row: 0, col: 0 })).toBe(2);
    expect(state.getBlockID({ row: 1, col: 0 })).toBeNull();
    expect(state.getBlockID({ row: 2, col: 0 })).toBeNull();
    expect(state.getBlockOffset({ row: 0, col: 0 }).y).toBeLessThan(0);
  });

  describe('state a mode keeps', () => {
    // fields of no real mode, as GameState must not need to know them
    const start = (): GameState => {
      const state = makeStateFromGrid([[1, 2], [1, 2]]);
      state.modeState = { luck: 7, scars: 0 };
      return state;
    };
    const popFirstColumn = (state: GameState): void => {
      state.updateSelection({ row: 0, col: 0 });
      state.doPop();
      state.updateBlocks();
    };

    it('is saved beside the other fields and restored', () => {
      const saved = start().serialize();
      expect(saved).toMatchObject({ score: 0, luck: 7, scars: 0 });

      const restored = new GameState(seeded(1));
      restored.deserialize(saved);
      expect(restored.modeState).toEqual({ luck: 7, scars: 0 });
    });

    it('is undone and redone, apart from the fields to keep', () => {
      const state = start();
      popFirstColumn(state);
      state.modeState = { luck: 8, scars: 1 };

      state.undo(['scars']);
      expect(state.modeState).toEqual({ luck: 7, scars: 1 });
      state.modeState = { ...state.modeState, scars: 2 };
      state.redo(['scars']);
      expect(state.modeState).toEqual({ luck: 8, scars: 2 });
    });

    it('is cleared for a new board', () => {
      const state = start();
      state.reset({ numRows: 3, numColumns: 3, numBlockTypes: 3, clusterStrength: 0 });
      expect(state.modeState).toEqual({});
    });
  });
});
