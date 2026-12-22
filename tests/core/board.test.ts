import { describe, expect, it } from 'vitest';
import Board, { findClusterAt, findClusters } from '@/core/board';
import { seeded } from '@/core/random';

const makeBoard = (grid: Array<Array<number | null>>, gravity: 'down' | 'up' = 'down'): Board => {
  const board = new Board(seeded(1));
  board.setGravityDirection(gravity);
  board.load(grid);
  return board;
};

describe('cluster finding', () => {
  it('joins orthogonal neighbors only and ignores empty cells', () => {
    const grid = [[null, null, 2], [1, null, 2], [1, 3, 1]];
    expect(findClusterAt(grid, { row: 1, col: 0 })).toHaveLength(2);
    expect(findClusterAt(grid, { row: 2, col: 2 })).toHaveLength(1);
    expect(findClusterAt(grid, { row: 0, col: 0 })).toEqual([]);
    expect(findClusters(grid).map((cluster) => cluster.length)).toEqual([2, 2]);
  });
});

describe('Board', () => {
  it('settles down, closes emptied columns, and records how far blocks slide', () => {
    const board = makeBoard([[1, 2, 3], [4, 2, 5], [4, 2, 6]]);
    board.remove([{ row: 1, col: 0 }, { row: 2, col: 0 }, { row: 0, col: 1 }, { row: 1, col: 1 }, { row: 2, col: 1 }]);

    expect(board.toGrid()).toEqual([[null, 3, null], [null, 5, null], [1, 6, null]]);
    expect(board.getBlockOffset({ row: 2, col: 0 })).toEqual({ x: 0, y: 2 });
    expect(board.getBlockOffset({ row: 0, col: 1 })).toEqual({ x: 1, y: 0 });
    expect(board.animating).toBe(true);
  });

  it('settles up under reversed gravity', () => {
    const board = makeBoard([[1, 2], [1, 3], [4, 5]], 'up');
    board.remove([{ row: 0, col: 0 }, { row: 1, col: 0 }]);
    expect(board.toGrid()).toEqual([[4, 2], [null, 3], [null, 5]]);
    expect(board.getBlockOffset({ row: 0, col: 0 }).y).toBe(-2);
  });

  it('does not animate when nothing has to move', () => {
    const board = makeBoard([[1, 2], [3, 4]]);
    board.remove([{ row: 0, col: 0 }]);
    expect(board.animating).toBe(false);
  });

  it('reports whether a refill added blocks', () => {
    const board = makeBoard([[null, 1], [2, 3]]);
    expect(board.refillFromTop(3)).toBe(true);
    expect(board.refillFromTop(3)).toBe(false);
    expect(board.countBlocks()).toBe(4);
  });

  it('deals and refills the same blocks from the same seed', () => {
    const deal = (seed: number): unknown[] => {
      const board = new Board(seeded(seed));
      const setup = { numRows: 6, numColumns: 8, numBlockTypes: 5, clusterStrength: 0.3 };
      board.generate(setup);
      const first = board.toGrid();
      board.remove([{ row: 0, col: 0 }, { row: 0, col: 1 }]);
      board.refillFromTop(5);
      const refilled = board.toGrid();
      board.reshuffle(setup);
      return [first, refilled, board.toGrid()];
    };
    expect(deal(7)).toEqual(deal(7));
    expect(deal(7)).not.toEqual(deal(8));
  });
});
