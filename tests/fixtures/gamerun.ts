import GameRun from '@/run/gamerun';
import GameEventBus from '@/events/eventbus';
import { createRunContext } from './runcontext';
import { createState } from './state';
import type { GameStateSnapshot } from '@/core/gamestate';
import type { RunSetup } from '@/events/events';
import { seeded } from '@/core/random';

interface GameRunOptions {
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

// frames run only when a test asks for one
const ticks = new WeakMap<GameRun, () => void>();

const createGameRun = (options: GameRunOptions = {}): { run: GameRun, canvas: HTMLCanvasElement } => {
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
  let tick = noop;
  const deps = {
    eventBus: options.bus ?? new GameEventBus(),
    gameLoopManager: { start: (callback: () => void) => { tick = callback; }, stop: noop },
    sessionStorage: { save: noop, load: () => null, clear: noop },
    audioController: { applySettings: noop, playSoundEffect: noop, pauseMusic: noop },
    highScores: { record: () => ({ rank: null, topEntries: [] }) },
    sandboxBest: { record: () => ({ bestEntry: null, isNewBest: false }) },
    random: seeded(1),
    savedState: options.savedState,
    ...options.deps
  };

  const runContext = createRunContext(options.modeId ?? 'classic', 'modeSelect', options.setup);
  const run = new GameRun(renderer as never, runContext, prefs as never, page as never, deps as never);
  ticks.set(run, () => { tick(); });
  return { run, canvas };
};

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

const runFrame = (run: GameRun): void => {
  ticks.get(run)?.();
};

export { createGameRun, createState, dispatchPointerUp, runFrame };
