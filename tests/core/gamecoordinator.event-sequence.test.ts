// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest';
import GameEventBus from '@/events/eventbus';
import { LocalSandboxBest } from '@/persistence/highscores';
import type { GameEvent, GameEventType } from '@/events/events';
import { createRunContext } from '../fixtures/runcontext';
import { createCoordinator, dispatchPointerUp, runFrame } from '../fixtures/coordinator';

const ALL_EVENT_TYPES: GameEventType[] = [
  'modeSelected',
  'gameStarted',
  'modeRulesApplied',
  'blocksPopped',
  'gameEnded'
];

const captureEvents = (bus: GameEventBus): { sequence: GameEventType[], events: GameEvent[] } => {
  const sequence: GameEventType[] = [];
  const events: GameEvent[] = [];

  for (const type of ALL_EVENT_TYPES) {
    bus.on(type, (event) => {
      sequence.push(type);
      events.push(event);
    });
  }

  return { sequence, events };
};

describe('GameCoordinator event sequencing', () => {
  it('captures event emissions in insertion order', () => {
    const bus = new GameEventBus();
    const capture = captureEvents(bus);

    bus.emit('modeSelected', { type: 'modeSelected', modeId: 'classic' });
    bus.emit('gameStarted', {
      type: 'gameStarted',
      rows: 10,
      columns: 20,
      blockTypes: 5,
      modeId: 'classic',
      runContext: createRunContext('classic')
    });

    expect(capture.sequence).toEqual(['modeSelected', 'gameStarted']);
    expect(capture.events).toHaveLength(2);
  });

  it('emits canonical select->start->rules->score->end ordering', () => {
    const bus = new GameEventBus();
    const capture = captureEvents(bus);

    const { coordinator, canvas } = createCoordinator({ modeId: 'timed', bus: bus });

    coordinator.gameState.deserialize({
      griddata: [
        [1, 1],
        [2, 3]
      ],
      score: 0,
      serializedGameDuration: 60000,
      totalMoves: 0,
      largestCluster: 0,
      blocksPopped: 0
    });

    dispatchPointerUp(canvas);
    runFrame(coordinator);

    expect(capture.sequence).toEqual(['modeSelected', 'gameStarted', 'modeRulesApplied', 'blocksPopped', 'gameEnded']);
  });

  it('keeps startup event ordering stable across classic and sandbox branches', () => {
    const classicBus = new GameEventBus();
    const classicCapture = captureEvents(classicBus);
    createCoordinator({ modeId: 'classic', bus: classicBus });

    const sandboxBus = new GameEventBus();
    const sandboxCapture = captureEvents(sandboxBus);
    createCoordinator({ modeId: 'sandbox', bus: sandboxBus });

    expect(classicCapture.sequence.slice(0, 3)).toEqual(['modeSelected', 'gameStarted', 'modeRulesApplied']);
    expect(sandboxCapture.sequence.slice(0, 3)).toEqual(['modeSelected', 'gameStarted', 'modeRulesApplied']);
  });

  it('emits payloads with expected contract fields', () => {
    const bus = new GameEventBus();
    const capture = captureEvents(bus);

    const { coordinator, canvas } = createCoordinator({ modeId: 'timed', bus: bus });

    coordinator.gameState.deserialize({
      griddata: [
        [1, 1],
        [2, 3]
      ],
      score: 0,
      serializedGameDuration: 60000,
      totalMoves: 0,
      largestCluster: 0,
      blocksPopped: 0
    });

    dispatchPointerUp(canvas);
    runFrame(coordinator);

    const modeSelected = capture.events.find((event) => event.type === 'modeSelected');
    const gameStarted = capture.events.find((event) => event.type === 'gameStarted');
    const modeRulesApplied = capture.events.find((event) => event.type === 'modeRulesApplied');
    const blocksPopped = capture.events.find((event) => event.type === 'blocksPopped');
    const gameEnded = capture.events.find((event) => event.type === 'gameEnded');

    expect(modeSelected).toMatchObject({ type: 'modeSelected', modeId: 'timed' });
    expect(gameStarted).toMatchObject({
      type: 'gameStarted',
      modeId: 'timed',
      rows: 10,
      columns: 20,
      blockTypes: 5,
      runContext: createRunContext('timed')
    });
    expect(modeRulesApplied).toMatchObject({
      type: 'modeRulesApplied',
      modeId: 'timed',
      runContext: createRunContext('timed')
    });
    expect(blocksPopped).toMatchObject({ type: 'blocksPopped', clusterSize: 2 });
    expect(gameEnded).toMatchObject({
      type: 'gameEnded',
      modeId: 'timed',
      runContext: createRunContext('timed')
    });

    expect((blocksPopped as { totalScore: number }).totalScore).toBeGreaterThan(0);
    expect((blocksPopped as { remainingBlocks: number }).remainingBlocks).toBeGreaterThanOrEqual(0);
    expect((gameEnded as { score: number }).score).toBeGreaterThanOrEqual(0);
    expect((gameEnded as { playedSeconds: number }).playedSeconds).toBeGreaterThanOrEqual(60);
  });

  it('ends sprint mode when move budget reaches 10 moves', () => {
    const bus = new GameEventBus();
    const capture = captureEvents(bus);
    const { coordinator } = createCoordinator({ modeId: 'sprint', bus: bus });

    coordinator.gameState.deserialize({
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

    runFrame(coordinator);

    const gameEnded = capture.events.find((event) => event.type === 'gameEnded');
    expect(gameEnded).toMatchObject({ type: 'gameEnded', modeId: 'sprint' });
  });

  it('does not record ranked highscores for sandbox runs', () => {
    const record = vi.fn(() => ({ rank: 1, topEntries: [{ score: 25, elapsedSeconds: 10, rows: 8, columns: 8, playedAt: 1 }] }));
    const setGameOverSummary = vi.fn();

    const { coordinator, canvas } = createCoordinator({
      modeId: 'sandbox',
      page: { setGameOverSummary },
      deps: { highScores: { record }, sandboxBest: new LocalSandboxBest() }
    });

    coordinator.gameState.deserialize({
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
    runFrame(coordinator);

    expect(record).not.toHaveBeenCalled();
    expect(setGameOverSummary).toHaveBeenCalledWith(
      'sandbox',
      expect.any(Number),
      expect.any(String),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      [],
      null,
      expect.objectContaining({ score: expect.any(Number), rows: expect.any(Number), columns: expect.any(Number) }),
      true
    );
  });

  it('routes the toolbar Home button back to mode select', () => {
    const setSessionUIState = vi.fn();
    const save = vi.fn();
    let onNewGameClick: null | (() => void) = null;

    createCoordinator({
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

  it('clears saved session when serialize is called after game over', () => {
    const save = vi.fn();
    const clear = vi.fn();

    const { coordinator } = createCoordinator({ deps: { sessionStorage: { save, load: () => null, clear } } });

    coordinator.gameState.deserialize({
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

    coordinator.serialize();

    expect(clear).toHaveBeenCalledOnce();
    expect(save).not.toHaveBeenCalled();
  });

  it('updates timed HUD to 00:00 when the run ends', () => {
    const render = vi.fn();

    const { coordinator } = createCoordinator({ modeId: 'timed', page: { scoreDisplay: { render } } });

    coordinator.gameState.deserialize({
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

    runFrame(coordinator);

    const lastMetrics = render.mock.calls[render.mock.calls.length - 1]?.[0] as Array<{ key: string, value: string, visible: boolean }>;
    const timeMetric = lastMetrics.find((m) => m.key === 'time');

    expect(timeMetric?.visible).toBe(true);
    expect(timeMetric?.value).toBe('00:00');
  });

  it('auto-triggers cascade follow-up waves with combo bonus', () => {
    const bus = new GameEventBus();
    const { coordinator, canvas } = createCoordinator({ modeId: 'cascade', bus: bus });

    coordinator.gameState.deserialize({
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
    runFrame(coordinator);
    coordinator.gameState.animating = false;
    runFrame(coordinator);

    expect(coordinator.gameState.getCascadeCurrentChainDepth()).toBeGreaterThanOrEqual(2);
    expect(coordinator.gameState.getCascadeBestChainDepth()).toBeGreaterThanOrEqual(2);
    expect(coordinator.gameState.getCascadeComboBonus()).toBeGreaterThan(0);
    expect(coordinator.gameState.getBlocksPopped()).toBe(5);
  });

  it('does not auto-pop size-2 follow-up clusters in cascade mode', () => {
    const bus = new GameEventBus();
    const { coordinator, canvas } = createCoordinator({ modeId: 'cascade', bus: bus });

    coordinator.gameState.deserialize({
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
    runFrame(coordinator);
    runFrame(coordinator);

    expect(coordinator.gameState.getCascadeCurrentChainDepth()).toBe(1);
    expect(coordinator.gameState.getBlocksPopped()).toBe(2);
  });

  it('requires follow-up wave to meet opening pop size threshold in cascade mode', () => {
    const bus = new GameEventBus();
    const { coordinator, canvas } = createCoordinator({ modeId: 'cascade', bus: bus });

    coordinator.gameState.deserialize({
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
    runFrame(coordinator);
    coordinator.gameState.animating = false;
    runFrame(coordinator);

    expect(coordinator.gameState.getCascadeCurrentChainDepth()).toBe(1);
    expect(coordinator.gameState.getBlocksPopped()).toBe(3);
  });

  it('records a precision strike on non-target pops', () => {
    const bus = new GameEventBus();
    const { coordinator, canvas } = createCoordinator({ modeId: 'precision', bus: bus });

    coordinator.gameState.deserialize({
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
    coordinator.gameState.setPrecisionTargetSize(3);

    dispatchPointerUp(canvas);
    runFrame(coordinator);

    expect(coordinator.gameState.getPrecisionStrikes()).toBe(1);
    expect(coordinator.gameState.getScore()).toBe(0);
    expect(coordinator.gameState.getBlocksPopped()).toBe(0);
  });

  it('reselects precision target when current target is not available', () => {
    const bus = new GameEventBus();
    const { coordinator } = createCoordinator({ modeId: 'precision', bus: bus });

    coordinator.gameState.deserialize({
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

    runFrame(coordinator);
    const availableSizes = coordinator.gameState.getAvailableClusterSizes();

    expect(availableSizes).toContain(coordinator.gameState.getPrecisionTargetSize());
  });

  it('renders HUD metrics before measuring canvas constraints on startup', () => {
    const order: string[] = [];

    createCoordinator({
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
