import GameState from '@/core/gamestate';
import formatDuration from '@/core/formatduration';
import { getMode } from '@/core/modes';
import GameLoopManager from '@/core/gameloopmanager';
import EndOfRunFinalizer from '@/core/endofrunfinalizer';
import type AudioController from '@/audio/audiocontroller';
import GameEventBus from '@/events/eventbus';
import ScoreBoard from '@/persistence/scoreboard';
import SessionStorage from '@/persistence/sessionstorage';
import LocalHighScores, { LocalSandboxBest } from '@/persistence/highscores';
import type { BlocksPoppedEvent, GameStartedEvent, ModeRulesAppliedEvent, ModeSelectedEvent, RunContext } from '@/events/events';
import type { GameStateSnapshot } from '@/core/gamestate';
import type { GameMode, ModeBehavior } from '@/core/modes/mode';
import type UserPreferences from '@/core/userpreferences';
import type HTMLInterface from '@/presentation/htmlinterface';
import type Renderer from '@/rendering/renderer';

const MOVERATE = 0.15;
const GAME_OVER_FADE_STEP = 3;

interface GameCoordinatorDependencies {
  audioController: AudioController
  savedState?: GameStateSnapshot
  eventBus?: GameEventBus
  gameLoopManager?: GameLoopManager
  sessionStorage?: SessionStorage
  highScores?: LocalHighScores
  sandboxBest?: LocalSandboxBest
  autoStartLoop?: boolean
  attachBeforeUnloadListener?: boolean
}

class GameCoordinator {
  renderer: Renderer;
  private readonly prefs: UserPreferences;
  gameState: GameState;
  canvas: HTMLCanvasElement;
  private readonly page: HTMLInterface;
  scoreBoard: ScoreBoard;
  private readonly audioController: AudioController;
  gameOverAnimationState = 0;
  private animationLoopRunning: boolean = false;
  private hasShownGameOverSummary: boolean = false;
  private readonly runContext: RunContext;
  private readonly teardown = new AbortController();
  private readonly mode: GameMode;
  private readonly behavior: ModeBehavior;
  private readonly highScores: LocalHighScores;
  private readonly sandboxBest: LocalSandboxBest;
  private readonly eventBus: GameEventBus;
  private readonly gameLoopManager: GameLoopManager;
  private readonly sessionStorage: SessionStorage;
  private readonly endOfRunFinalizer: EndOfRunFinalizer;

  constructor (
    renderer: Renderer,
    runContext: RunContext,
    userPreferences: UserPreferences,
    page: HTMLInterface,
    dependencies: GameCoordinatorDependencies
  ) {
    this.renderer = renderer;
    this.runContext = runContext;
    this.prefs = userPreferences;
    this.eventBus = dependencies.eventBus ?? new GameEventBus();
    this.gameLoopManager = dependencies.gameLoopManager ?? new GameLoopManager();
    this.sessionStorage = dependencies.sessionStorage ?? new SessionStorage();
    this.audioController = dependencies.audioController;
    this.gameState = new GameState(() => {});
    this.scoreBoard = new ScoreBoard(this.gameState, page.scoreDisplay);
    this.mode = getMode(runContext.modeId);
    this.behavior = this.mode.createBehavior({
      gameState: this.gameState,
      setup: runContext.setup,
      reportAutoPop: (clusterSize) => { this.emitBlocksPopped(clusterSize); }
    });
    this.highScores = dependencies.highScores ?? new LocalHighScores();
    this.sandboxBest = dependencies.sandboxBest ?? new LocalSandboxBest();
    this.endOfRunFinalizer = new EndOfRunFinalizer({
      eventBus: this.eventBus,
      highScores: this.highScores,
      sandboxBest: this.sandboxBest,
      sessionStorage: this.sessionStorage,
      page
    });
    this.registerEventListeners();

    this.page = page;
    this.canvas = page.canvas;
    this.page.setSessionUIState('inGame');

    this.startRun(dependencies.savedState);
    this.attachListeners();
    this.setAudioState();
    if (dependencies.autoStartLoop ?? true) {
      this.gameLoopManager.start(this.gameLoop.bind(this));
    }
    if (dependencies.attachBeforeUnloadListener ?? true) {
      window.addEventListener('beforeunload', () => { this.serialize(); }, { signal: this.teardown.signal });
    }
  }

  /** Detaches this run from the shared page. A disposed run never reacts to input, draws, or saves again. */
  dispose (): void {
    this.teardown.abort();
    this.gameLoopManager.stop();
    this.audioController.pauseMusic();
  }

  private registerEventListeners (): void {
    this.eventBus.on('blocksPopped', () => {
      this.audioController.playSoundEffect();
    });
  }

  private startRun (savedState?: GameStateSnapshot): void {
    const { runContext } = this;
    const { setup, modeId } = runContext;
    this.prefs.ensureBlockColorCapacity(setup.numBlockTypes);
    this.page.ui.setColorInputCount(setup.numBlockTypes);
    this.page.ui.setInputColors(this.prefs.blockColors);

    const modeSelectedEvent: ModeSelectedEvent = {
      type: 'modeSelected',
      modeId
    };
    this.eventBus.emit('modeSelected', modeSelectedEvent);

    this.page.setSessionUIState('inGame');
    this.renderer.setRun(this.gameState, setup);
    this.gameState.setGravityDirection(this.mode.gravity);
    this.resetGameState();
    if (savedState !== undefined) {
      this.gameState.deserialize(savedState);
    }
    if (!this.gameState.hasMoreMoves()) {
      this.resetGameState();
    }
    this.behavior.onStart(savedState !== undefined);
    this.scoreBoard.update(modeId);
    this.renderer.adjustCanvasSize(this.page.getCanvasSizeConstraints());
    this.page.resize();
    this.gameOverAnimationState = 0;
    this.animationLoopRunning = false;
    this.hasShownGameOverSummary = false;

    const event: GameStartedEvent = {
      type: 'gameStarted',
      rows: setup.numRows,
      columns: setup.numColumns,
      blockTypes: setup.numBlockTypes,
      modeId,
      runContext
    };
    this.eventBus.emit('gameStarted', event);

    const modeRulesAppliedEvent: ModeRulesAppliedEvent = {
      type: 'modeRulesApplied',
      modeId,
      runContext
    };
    this.eventBus.emit('modeRulesApplied', modeRulesAppliedEvent);
  }

  private resetGameState (): void {
    const { setup } = this.runContext;
    this.gameState.initializeGrid(setup.numRows, setup.numColumns, setup.numBlockTypes, setup.clusterStrength);
    this.gameState.resetClock();
    this.gameState.resetScore();
    this.gameState.resetRoundStats();
    this.gameState.resetModeRuntimeStats();
    this.gameState.resetUndo();
  }

  private emitBlocksPopped (clusterSize: number): void {
    const event: BlocksPoppedEvent = {
      type: 'blocksPopped',
      clusterSize,
      totalScore: this.gameState.getScore(),
      remainingBlocks: this.gameState.getNumBlocksRemaining()
    };
    this.eventBus.emit('blocksPopped', event);
  }

  private gameLoop (): void {
    this.gameState.updateBlocks();
    this.page.ui.setUndoEnabled(this.gameState.hasUndo());
    this.page.ui.setRedoEnabled(this.gameState.hasRedo());

    if (this.gameState.animating && !this.animationLoopRunning) {
      this.animationLoopRunning = true;
      requestAnimationFrame(() => { this.animationLoop(performance.now()); });
    }

    if (this.gameState.blocksDirty) {
      this.renderer.renderBlocks();
      this.renderer.renderPreview(this.gameState.popList);
      this.gameState.blocksDirty = false;
    }

    const { modeId } = this.runContext;

    this.behavior.onTick();
    const isGameOver = this.mode.isOver(this.gameState, this.gameState.hasMoreMoves());
    const holdSummary = isGameOver && this.behavior.onEnding();

    if (!isGameOver) {
      this.scoreBoard.update(modeId);
      if (this.hasShownGameOverSummary) {
        this.page.setSessionUIState('inGame');
        this.hasShownGameOverSummary = false;
      }
    } else {
      if (!this.hasShownGameOverSummary) {
        // Refresh HUD once at game end so timed countdown lands on 00:00.
        this.scoreBoard.update(modeId);
      }
      // show game over screen (todo: break out of the loop, but need a way to know whether it's running and start it again)
      this.gameOverAnimationState = Math.min(this.gameOverAnimationState + GAME_OVER_FADE_STEP, 90);
      this.renderer.showGameOver(this.gameOverAnimationState / 100);
      if (holdSummary) {
        return;
      }
      if (!this.hasShownGameOverSummary) {
        this.endOfRunFinalizer.finalize({
          modeId,
          runContext: this.runContext,
          gameState: this.gameState,
          clockText: formatDuration(this.gameState.getPlayedDurationSeconds())
        });
        this.hasShownGameOverSummary = true;
      }
    }

  }

  private animationLoop (startTime: number): void {
    if (this.teardown.signal.aborted || !this.gameState.animating) {
      this.animationLoopRunning = false;
      return;
    }

    const elapsedTime = performance.now() - startTime;
    const numSteps = Math.floor(elapsedTime * MOVERATE);
    // increment startTime based on how much has been "used"
    startTime += numSteps / MOVERATE;
    let turnItOff = false;
    for (let step = 0; step < numSteps; step++) {
      turnItOff = !this.gameState.decrementOffsets(0.1);
    }

    this.renderer.renderBlocks();
    this.scoreBoard.update(this.runContext.modeId);
    if (turnItOff) {
      this.gameState.animating = false;
      this.gameState.blocksDirty = true;
      this.animationLoopRunning = false;
    } else {
      requestAnimationFrame(() => { this.animationLoop(startTime); });
    }
  }

  private attachListeners (): void {
    const { signal } = this.teardown;
    this.canvas.addEventListener('pointermove', (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') {
        return;
      }
      const coord = this.renderer.getGridIndicesFromClientPosition(event.clientX, event.clientY);
      this.gameState.updateSelection(coord);
    }, { signal });
    this.canvas.addEventListener('pointerup', (event: PointerEvent) => {
      const coord = this.renderer.getGridIndicesFromClientPosition(event.clientX, event.clientY);
      this.gameState.updateSelection(coord);

      const popped = this.behavior.onPop();
      if (popped > 0) {
        this.emitBlocksPopped(popped);
      }

      if (event.pointerType !== 'mouse') {
        this.gameState.clearSelectionTarget();
      }
    }, { signal });
    this.canvas.addEventListener('pointerleave', () => {
      this.gameState.updateSelection({ row: -1, col: -1 });
    }, { signal });
    this.canvas.addEventListener('pointercancel', () => {
      this.gameState.updateSelection({ row: -1, col: -1 });
    }, { signal });

    this.page.ui.addNewGameClickListener(
      () => {
        this.returnToModeSelect();
      },
      signal
    );

    this.page.addPlayAgainClickListener(() => {
      this.returnToModeSelect();
    }, signal);

    this.page.ui.addUndoListener(
      () => {
        this.gameState.undo();
      },
      signal
    );

    this.page.ui.addRedoListener(
      () => {
        this.gameState.redo();
      },
      signal
    );

    this.page.ui.addTogMusicClickListener(() => {
      this.prefs.isMusicEnabled = this.page.ui.getTogMusic();
      this.prefs.save();
      this.setAudioState();
    }, signal);

    this.page.ui.addTogSoundClickListener(() => {
      this.prefs.isSoundEnabled = this.page.ui.getTogSound();
      this.prefs.save();
      this.setAudioState();
    }, signal);

    this.page.ui.addInputColorsInputListener(() => {
      const colors: string[] = [];
      this.page.ui.getInputColors(colors);
      // only the swatches in use are visible; keep the rest of the palette
      this.prefs.blockColors = [...colors, ...this.prefs.blockColors.slice(colors.length)];
      this.prefs.save();
      this.gameState.blocksDirty = true;
    }, signal);

    this.page.ui.addInputBlockStyleListener(() => {
      this.prefs.blockStyle = this.page.ui.getInputBlockStyle();
      this.prefs.save();
      this.gameState.blocksDirty = true;
    }, signal);
  }

  private returnToModeSelect (): void {
    if (!this.hasShownGameOverSummary) {
      this.serialize();
    }
    this.dispose();
    this.page.setSessionUIState('modeSelect');
  }

  private setAudioState (): void {
    this.audioController.applySettings(this.prefs.isMusicEnabled, this.prefs.isSoundEnabled);
  }

  serialize (): void {
    const { modeId, setup } = this.runContext;
    const isRunOver = this.hasShownGameOverSummary || this.mode.isOver(this.gameState, this.gameState.hasMoreMoves());
    if (isRunOver) {
      this.sessionStorage.clear();
      return;
    }
    this.sessionStorage.save(this.gameState.serialize(), { ...setup, modeId });
  }
}

export default GameCoordinator;
