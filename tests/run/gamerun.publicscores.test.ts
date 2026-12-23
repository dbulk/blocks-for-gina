// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest';
import { createGameRun, createState, dispatchPointerUp, runFrame } from '../fixtures/gamerun';
import type { RunSetup } from '@/core/runcontext';

const scores = { start: vi.fn(), top: vi.fn(), submit: vi.fn() };

// the standard board with one pair left, so a click ends the run
const lastMove = createState(Array.from({ length: 10 }, (_, row) =>
  Array.from({ length: 20 }, (_, col) => (row === 9 && col < 2 ? 1 : null))));

/** Plays the last move and returns what the summary was told about public scores */
const finish = (modeId: string, setup?: Partial<RunSetup>): unknown => {
  const setGameOverSummary = vi.fn();
  const { run, canvas } = createGameRun({
    modeId,
    setup,
    savedState: lastMove,
    renderer: { getGridIndicesFromClientPosition: () => ({ row: 9, col: 0 }) },
    page: { setGameOverSummary },
    deps: { scores }
  });
  dispatchPointerUp(canvas);
  runFrame(run);
  run.dispose();
  expect(setGameOverSummary).toHaveBeenCalledOnce();
  return setGameOverSummary.mock.calls[0][0].publicBoard;
};

describe('public scores in a run', () => {
  it('starts one for a mode with a board, resumed or not', () => {
    scores.start.mockClear();
    createGameRun({ modeId: 'classic', deps: { scores } }).run.dispose();
    createGameRun({ modeId: 'sprint', savedState: lastMove, deps: { scores } }).run.dispose();

    expect(scores.start).toHaveBeenCalledTimes(2);
  });

  it.each(['sandbox', 'infinite'])('does not start one for %s', (modeId) => {
    scores.start.mockClear();
    createGameRun({ modeId, deps: { scores } }).run.dispose();

    expect(scores.start).not.toHaveBeenCalled();
  });

  it('offers the finished game to its mode\'s board', () => {
    expect(finish('arcade')).toEqual({ scores, board: 'classic' });
  });

  it('offers nothing from another size of board', () => {
    expect(finish('classic', { numRows: 8 })).toBeUndefined();
  });

  it('offers nothing from Sandbox', () => {
    expect(finish('sandbox')).toBeUndefined();
  });
});
