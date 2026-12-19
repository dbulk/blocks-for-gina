// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest';
import GameEventBus from '@/events/eventbus';
import { STANDARD_RUN_SETUP } from '@/core/standardboard';
import { createGameRun, createState, dispatchPointerUp, runFrame } from '../fixtures/gamerun';
import type { GameStartedEvent } from '@/events/events';

const CUSTOM_SETUP = { numRows: 7, numColumns: 15, numBlockTypes: 3, clusterStrength: 0.4 };

describe('run setup', () => {
  it('keeps the standard board within valid bounds and immutable', () => {
    expect(STANDARD_RUN_SETUP).toEqual({ numRows: 10, numColumns: 20, numBlockTypes: 5, clusterStrength: 0.2 });
    expect(Object.isFrozen(STANDARD_RUN_SETUP)).toBe(true);
  });

  it('builds the board and gameStarted payload from the run context', () => {
    const bus = new GameEventBus();
    const started: GameStartedEvent[] = [];
    bus.on('gameStarted', (event) => { started.push(event); });

    const { run } = createGameRun({ modeId: 'sandbox', setup: CUSTOM_SETUP, bus });

    expect(run.gameState.getNumBlocksRemaining()).toBe(7 * 15);
    expect(started).toHaveLength(1);
    expect(started[0]).toMatchObject({
      rows: 7,
      columns: 15,
      blockTypes: 3,
      modeId: 'sandbox',
      runContext: { modeId: 'sandbox', source: 'modeSelect', setup: CUSTOM_SETUP }
    });
  });

  it('restores saved state and starts exactly once', () => {
    const bus = new GameEventBus();
    const started = vi.fn();
    bus.on('gameStarted', started);

    const { run } = createGameRun({
      modeId: 'precision',
      setup: { numRows: 2, numColumns: 2 },
      savedState: createState([[1, 1], [2, 3]], { score: 45, totalMoves: 4, precisionStrikes: 2, precisionTargetSize: 2 }),
      bus
    });

    expect(started).toHaveBeenCalledOnce();
    expect(run.gameState.getScore()).toBe(45);
    expect(run.gameState.getTotalMoves()).toBe(4);
    expect(run.gameState.getPrecisionStrikes()).toBe(2);
    expect(run.gameState.getNumBlocksRemaining()).toBe(4);
  });

  it('records high scores with the dimensions of the active run', () => {
    const record = vi.fn(() => ({ rank: null, topEntries: [] }));
    const { run, canvas } = createGameRun({
      setup: { numRows: 2, numColumns: 2 },
      savedState: createState([[1, 1], [2, 3]]),
      deps: { highScores: { record } }
    });

    dispatchPointerUp(canvas);
    runFrame(run);

    expect(record).toHaveBeenCalledWith(expect.objectContaining({ rows: 2, columns: 2 }), 'classic');
  });

  it('saves the run setup with the mode id', () => {
    const save = vi.fn();
    const { run } = createGameRun({ modeId: 'sandbox', setup: CUSTOM_SETUP, deps: { sessionStorage: { save, clear: () => {} } } });

    run.serialize();

    expect(save).toHaveBeenCalledWith(expect.anything(), { ...CUSTOM_SETUP, modeId: 'sandbox' });
  });
});
