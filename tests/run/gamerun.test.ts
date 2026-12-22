// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest';
import { LocalSandboxBest } from '@/persistence/highscores';
import { createGameRun, createState, dispatchPointerUp, runFrame } from '../fixtures/gamerun';
import { cascadeState } from '@/core/modes/cascade';
import { precisionState } from '@/core/modes/precision';

describe('GameRun', () => {
  it('plays the pop sound for a click that pops and for a cascade follow-up', () => {
    const playSoundEffect = vi.fn();
    const { run, canvas } = createGameRun({
      modeId: 'cascade',
      setup: { numRows: 2, numColumns: 3 },
      savedState: createState([[1, 2, 3], [1, 3, 3]]),
      deps: { audioController: { applySettings: () => {}, playSoundEffect, pauseMusic: () => {} } }
    });

    dispatchPointerUp(canvas);
    expect(playSoundEffect).toHaveBeenCalledTimes(1);

    runFrame(run);
    run.gameState.animating = false;
    runFrame(run);
    expect(playSoundEffect).toHaveBeenCalledTimes(2);
  });

  it('plays no pop sound for a precision miss', () => {
    const playSoundEffect = vi.fn();
    const { canvas } = createGameRun({
      modeId: 'precision',
      setup: { numRows: 2, numColumns: 3 },
      savedState: createState([[1, 1, 2], [3, 3, 3]], { precisionTargetSize: 3 }),
      deps: { audioController: { applySettings: () => {}, playSoundEffect, pauseMusic: () => {} } }
    });

    dispatchPointerUp(canvas);
    expect(playSoundEffect).not.toHaveBeenCalled();
  });

  it('ends sprint mode when move budget reaches 10 moves', () => {
    const setSessionUIState = vi.fn();
    const { run } = createGameRun({ modeId: 'sprint', page: { setSessionUIState } });

    run.gameState.deserialize({
      griddata: [
        [1, 2],
        [3, 4]
      ],
      score: 0,
      serializedGameDuration: 0,
      totalMoves: 10,
      largestCluster: 0,
      blocksPopped: 0
    });

    runFrame(run);

    expect(setSessionUIState).toHaveBeenLastCalledWith('gameOverSummary');
  });

  it('does not record ranked highscores for sandbox runs', () => {
    const record = vi.fn(() => ({ rank: 1, topEntries: [{ score: 25, elapsedSeconds: 10, rows: 8, columns: 8, playedAt: 1 }] }));
    const setGameOverSummary = vi.fn();

    const { run, canvas } = createGameRun({
      modeId: 'sandbox',
      page: { setGameOverSummary },
      deps: { highScores: { record }, sandboxBest: new LocalSandboxBest() }
    });

    run.gameState.deserialize({
      griddata: [
        [1, 1],
        [2, 3]
      ],
      score: 0,
      serializedGameDuration: 180000,
      totalMoves: 0,
      largestCluster: 0,
      blocksPopped: 0
    });

    dispatchPointerUp(canvas);
    runFrame(run);

    expect(record).not.toHaveBeenCalled();
    expect(setGameOverSummary).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      modeId: 'sandbox',
      score: 20,
      time: '03:00',
      blocksPopped: 2,
      blocksRemaining: 2,
      largestCluster: 2,
      totalMoves: 1,
      highScores: [],
      rank: null,
      sandboxBest: expect.objectContaining({ score: 20, rows: 10, columns: 20 }),
      isNewSandboxBest: true,
      publicBoard: undefined
    }));
  });

  it('routes the toolbar Home button back to mode select', () => {
    const setSessionUIState = vi.fn();
    const save = vi.fn();
    let onNewGameClick: null | (() => void) = null;

    createGameRun({
      modeId: 'sandbox',
      ui: { addNewGameClickListener: (callback: () => void) => { onNewGameClick = callback; } },
      page: { setSessionUIState },
      deps: { sessionStorage: { save, load: () => null, clear: () => {} } }
    });

    expect(onNewGameClick).not.toBeNull();
    if (onNewGameClick !== null) {
      (onNewGameClick as () => void)();
    }

    expect(setSessionUIState).toHaveBeenCalledWith('modeSelect');
    expect(save).toHaveBeenCalledOnce();
    expect(save).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ modeId: 'sandbox' }));
  });

  it('clears saved session when save is called after game over', () => {
    const save = vi.fn();
    const clear = vi.fn();

    const { run } = createGameRun({ deps: { sessionStorage: { save, load: () => null, clear } } });

    run.gameState.deserialize({
      griddata: [
        [1, 2],
        [3, 4]
      ],
      score: 0,
      serializedGameDuration: 0,
      totalMoves: 0,
      largestCluster: 0,
      blocksPopped: 0
    });

    run.save();

    expect(clear).toHaveBeenCalledOnce();
    expect(save).not.toHaveBeenCalled();
  });

  it('updates timed HUD to 00:00 when the run ends', () => {
    const render = vi.fn();

    const { run } = createGameRun({ modeId: 'timed', page: { scoreDisplay: { render } } });

    run.gameState.deserialize({
      griddata: [
        [1, 2],
        [3, 4]
      ],
      score: 0,
      serializedGameDuration: 60000,
      totalMoves: 0,
      largestCluster: 0,
      blocksPopped: 0
    });

    runFrame(run);

    const lastMetrics = render.mock.calls[render.mock.calls.length - 1]?.[0] as Array<{ key: string, value: string, visible: boolean }>;
    const timeMetric = lastMetrics.find((m) => m.key === 'time');

    expect(timeMetric?.visible).toBe(true);
    expect(timeMetric?.value).toBe('00:00');
  });

  it('auto-triggers cascade follow-up waves with combo bonus', () => {
    const { run, canvas } = createGameRun({ modeId: 'cascade' });

    run.gameState.deserialize({
      griddata: [
        [1, 2, 3],
        [1, 3, 3]
      ],
      score: 0,
      serializedGameDuration: 0,
      totalMoves: 0,
      largestCluster: 0,
      blocksPopped: 0
    });

    dispatchPointerUp(canvas);
    runFrame(run);
    run.gameState.animating = false;
    runFrame(run);

    expect(cascadeState.read(run.gameState).cascadeCurrentChainDepth).toBeGreaterThanOrEqual(2);
    expect(cascadeState.read(run.gameState).cascadeBestChainDepth).toBeGreaterThanOrEqual(2);
    expect(cascadeState.read(run.gameState).cascadeComboBonus).toBeGreaterThan(0);
    expect(run.gameState.getBlocksPopped()).toBe(5);
  });

  it('does not auto-pop size-2 follow-up clusters in cascade mode', () => {
    const { run, canvas } = createGameRun({ modeId: 'cascade' });

    run.gameState.deserialize({
      griddata: [
        [1, 1],
        [2, 2]
      ],
      score: 0,
      serializedGameDuration: 0,
      totalMoves: 0,
      largestCluster: 0,
      blocksPopped: 0
    });

    dispatchPointerUp(canvas);
    runFrame(run);
    runFrame(run);

    expect(cascadeState.read(run.gameState).cascadeCurrentChainDepth).toBe(1);
    expect(run.gameState.getBlocksPopped()).toBe(2);
  });

  it('requires follow-up wave to meet opening pop size threshold in cascade mode', () => {
    const { run, canvas } = createGameRun({ modeId: 'cascade' });

    run.gameState.deserialize({
      griddata: [
        [1, 2, 3],
        [1, 2, 3],
        [1, 4, 5]
      ],
      score: 0,
      serializedGameDuration: 0,
      totalMoves: 0,
      largestCluster: 0,
      blocksPopped: 0
    });

    dispatchPointerUp(canvas);
    runFrame(run);
    run.gameState.animating = false;
    runFrame(run);

    expect(cascadeState.read(run.gameState).cascadeCurrentChainDepth).toBe(1);
    expect(run.gameState.getBlocksPopped()).toBe(3);
  });

  it('records a precision strike on non-target pops', () => {
    const { run, canvas } = createGameRun({ modeId: 'precision' });

    run.gameState.deserialize({
      griddata: [
        [1, 1],
        [2, 2]
      ],
      score: 0,
      serializedGameDuration: 0,
      totalMoves: 0,
      largestCluster: 0,
      blocksPopped: 0
    });
    precisionState.update(run.gameState, { precisionTargetSize: 3 });

    dispatchPointerUp(canvas);
    runFrame(run);

    expect(precisionState.read(run.gameState).precisionStrikes).toBe(1);
    expect(run.gameState.getScore()).toBe(0);
    expect(run.gameState.getBlocksPopped()).toBe(0);
  });

  it('reselects precision target when current target is not available', () => {
    const { run } = createGameRun({ modeId: 'precision' });

    run.gameState.deserialize({
      griddata: [
        [1, 1],
        [2, 3]
      ],
      score: 0,
      serializedGameDuration: 0,
      totalMoves: 0,
      largestCluster: 0,
      blocksPopped: 0,
      precisionTargetSize: 9
    });

    runFrame(run);
    const availableSizes = run.gameState.getAvailableClusterSizes();

    expect(availableSizes).toContain(precisionState.read(run.gameState).precisionTargetSize);
  });

  it('renders HUD metrics before measuring canvas constraints on startup', () => {
    const order: string[] = [];

    createGameRun({
      modeId: 'sandbox',
      renderer: { adjustCanvasSize: () => { order.push('adjustCanvasSize'); } },
      page: {
        scoreDisplay: { render: () => { order.push('scoreRender'); } },
        getCanvasSizeConstraints: () => {
          order.push('measureConstraints');
          return { width: 400, height: 300 };
        }
      }
    });

    expect(order.indexOf('scoreRender')).toBeGreaterThanOrEqual(0);
    expect(order.indexOf('measureConstraints')).toBeGreaterThanOrEqual(0);
    expect(order.indexOf('scoreRender')).toBeLessThan(order.indexOf('measureConstraints'));
  });
});
