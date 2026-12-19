import GameCoordinator from '@/core/gamecoordinator';
import GameEventBus from '@/events/eventbus';
import { createRunContext } from './runcontext';
import type { GameStateSnapshot } from '@/core/gamestate';
import type { RunSetup } from '@/events/events';

interface CoordinatorOptions {
  modeId?: string
  setup?: Partial<RunSetup>
  savedState?: GameStateSnapshot
  bus?: GameEventBus
  renderer?: object
  ui?: object
  page?: object
  prefs?: object
  deps?: object
}

const noop = (): void => {};

const createCoordinator = (options: CoordinatorOptions = {}): { coordinator: GameCoordinator, canvas: HTMLCanvasElement } => {
  const canvas = document.createElement('canvas');
  const renderer = {
    setRun: noop,
    adjustCanvasSize: noop,
    renderBlocks: noop,
    renderPreview: noop,
    showGameOver: noop,
    getGridIndicesFromClientPosition: () => ({ row: 0, col: 0 }),
    ...options.renderer
  };
  const ui = {
    setColorInputCount: noop,
    setInputColors: noop,
    setUndoEnabled: noop,
    setRedoEnabled: noop,
    addNewGameClickListener: noop,
    addUndoListener: noop,
    addRedoListener: noop,
    addTogMusicClickListener: noop,
    addTogSoundClickListener: noop,
    addInputColorsInputListener: noop,
    addInputBlockStyleListener: noop,
    ...options.ui
  };
  const page = {
    canvas,
    ui,
    scoreDisplay: { render: noop },
    setSessionUIState: noop,
    setGameOverSummary: noop,
    getCanvasSizeConstraints: () => ({ width: 400, height: 300 }),
    resize: noop,
    addPlayAgainClickListener: noop,
    ...options.page
  };
  const prefs = {
    isMusicEnabled: true,
    isSoundEnabled: true,
    blockStyle: 'Classic',
    blockColors: ['#007B7F', '#FF6F61', '#4F86F7', '#B6D94C', '#8368F2'],
    ensureBlockColorCapacity: noop,
    save: noop,
    ...options.prefs
  };
  const deps = {
    eventBus: options.bus ?? new GameEventBus(),
    gameLoopManager: { start: noop, stop: noop },
    sessionStorage: { save: noop, load: () => null, clear: noop },
    audioController: { applySettings: noop, playSoundEffect: noop, pauseMusic: noop },
    highScores: { record: () => ({ rank: null, topEntries: [] }) },
    sandboxBest: { record: () => ({ bestEntry: null, isNewBest: false }) },
    savedState: options.savedState,
    autoStartLoop: false,
    attachBeforeUnloadListener: false,
    ...options.deps
  };

  const runContext = createRunContext(options.modeId ?? 'classic', 'modeSelect', options.setup);
  const coordinator = new GameCoordinator(renderer as never, runContext, prefs as never, page as never, deps as never);
  return { coordinator, canvas };
};

const createState = (griddata: Array<Array<number | null>>, overrides: Partial<GameStateSnapshot> = {}): GameStateSnapshot => ({
  griddata,
  score: 0,
  serializedGameDuration: 0,
  totalMoves: 0,
  largestCluster: 0,
  blocksPopped: 0,
  ...overrides
});

const dispatchPointerUp = (canvas: HTMLCanvasElement): void => {
  const event = new Event('pointerup') as PointerEvent;
  Object.defineProperties(event, {
    clientX: { value: 4 },
    clientY: { value: 4 },
    button: { value: 0 },
    pointerType: { value: 'mouse' }
  });
  canvas.dispatchEvent(event);
};

const runFrame = (coordinator: GameCoordinator): void => {
  (coordinator as unknown as { gameLoop: () => void }).gameLoop();
};

export { createCoordinator, createState, dispatchPointerUp, runFrame };
