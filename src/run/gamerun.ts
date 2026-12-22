import type AudioController from '@/audio/audiocontroller';
import formatDuration from '@/core/formatduration';
import GameState, { type GameStateSnapshot } from '@/core/gamestate';
import { getMode } from '@/core/modes';
import type { GameMode, ModeBehavior } from '@/core/modes/mode';
import type { Random } from '@/core/random';
import type UserPreferences from '@/core/userpreferences';
import GameEventBus from '@/events/eventbus';
import type { RunContext } from '@/events/events';
import LocalHighScores, { LocalSandboxBest } from '@/persistence/highscores';
import type { Scores } from '@/persistence/publicscores';
import SessionStorage from '@/persistence/sessionstorage';
import type HTMLInterface from '@/presentation/htmlinterface';
import ScoreBoard from '@/presentation/scoreboard';
import type Renderer from '@/rendering/renderer';
import EndOfRunFinalizer from '@/run/endofrunfinalizer';
import GameLoopManager from '@/run/gameloopmanager';
import attachRunInput from '@/run/runinput';
import watchPageVisibility from '@/run/pagevisibility';
import attachToolbar, { applyAudioPreferences } from '@/run/toolbarbindings';

const OFFSET_STEPS_PER_MS = 0.15;
const OFFSET_STEP = 0.1;
const GAME_OVER_FADE_STEP = 3;
const GAME_OVER_FADE_MAX = 90;

/** ending: the run is over but its summary is not shown yet. A run never goes back to playing. */
type RunPhase = 'playing' | 'ending' | 'ended';

interface GameRunDependencies {
  audioController: AudioController
  /** Deals the boards and refills. The same numbers and the same play give the same blocks. */
  random: Random
  savedState?: GameStateSnapshot
  /** Public scores, if the page around the game keeps them */
  scores?: Scores
  eventBus?: GameEventBus
  gameLoopManager?: GameLoopManager
  sessionStorage?: SessionStorage
  highScores?: LocalHighScores
  sandboxBest?: LocalSandboxBest
}

/** One play-through, from the first board to the summary. Starts on construction; call dispose() when done. */
class GameRun {
  readonly gameState: GameState;
  private readonly renderer: Renderer;
  private readonly runContext: RunContext;
  private readonly prefs: UserPreferences;
  private readonly page: HTMLInterface;
  private readonly audioController: AudioController;
  private readonly eventBus: GameEventBus;
  private readonly gameLoopManager: GameLoopManager;
  private readonly sessionStorage: SessionStorage;
  private readonly endOfRunFinalizer: EndOfRunFinalizer;
  private readonly scoreBoard: ScoreBoard;
  private readonly mode: GameMode;
  private readonly behavior: ModeBehavior;
  private readonly teardown = new AbortController();
  private phase: RunPhase = 'playing';
  private fadePercent: number = 0;
  private animationLoopRunning: boolean = false;

  constructor (
    renderer: Renderer,
    runContext: RunContext,
    prefs: UserPreferences,
    page: HTMLInterface,
    dependencies: GameRunDependencies
  ) {
    const gameState = new GameState(dependencies.random);
    this.gameState = gameState;
    const { signal } = this.teardown;
    const sessionStorage = dependencies.sessionStorage ?? new SessionStorage();
    this.renderer = renderer;
    this.runContext = runContext;
    this.prefs = prefs;
    this.page = page;
    this.audioController = dependencies.audioController;
    this.eventBus = dependencies.eventBus ?? new GameEventBus();
    this.gameLoopManager = dependencies.gameLoopManager ?? new GameLoopManager();
    this.scoreBoard = new ScoreBoard(gameState, page.scoreDisplay);
    this.mode = getMode(runContext.modeId);
    this.behavior = this.mode.createBehavior({
      gameState,
      setup: runContext.setup,
      reportAutoPop: (clusterSize) => { this.emitBlocksPopped(clusterSize); }
    });
    this.sessionStorage = sessionStorage;
    this.endOfRunFinalizer = new EndOfRunFinalizer({
      eventBus: this.eventBus,
      highScores: dependencies.highScores ?? new LocalHighScores(),
      sandboxBest: dependencies.sandboxBest ?? new LocalSandboxBest(),
      sessionStorage,
      page,
      scores: dependencies.scores
    });
    this.eventBus.on('blocksPopped', () => { this.audioController.playSoundEffect(); });

    this.start(dependencies.savedState);
    if (this.mode.competitive) {
      dependencies.scores?.start();
    }

    const goHome = (): void => { this.returnToModeSelect(); };
    attachRunInput({ canvas: page.canvas, renderer, gameState, onPop: () => { this.pop(); }, signal });
    attachToolbar({
      ui: page.ui,
      prefs,
      gameState,
      audioController: this.audioController,
      onHome: goHome,
      onUndo: () => { this.undo(); },
      onRedo: () => { this.redo(); },
      signal
    });
    page.addPlayAgainClickListener(goHome, signal);
    watchPageVisibility({
      onHide: () => {
        gameState.pauseClock();
        this.save();
      },
      onShow: () => { gameState.resumeClock(); },
      signal
    });
    applyAudioPreferences(this.audioController, prefs);
    this.gameLoopManager.start(() => { this.tick(); });
  }

  /** Detaches this run from the shared page. A disposed run never reacts to input, draws, or saves again. */
  dispose (): void {
    this.teardown.abort();
    this.gameLoopManager.stop();
    this.audioController.pauseMusic();
  }

  /** Saves or records the run, then disposes it. */
  leave (): void {
    this.save();
    this.dispose();
  }

  /** Stores an unfinished run. One that is already over is recorded instead, without waiting for its ending to play out. */
  save (): void {
    const { gameState, runContext } = this;
    gameState.updateBlocks();
    if (this.phase === 'playing' && !this.isOver()) {
      this.sessionStorage.save(gameState.serialize(), { ...runContext.setup, modeId: runContext.modeId });
    } else if (this.phase !== 'ended') {
      this.behavior.finishEnding();
      this.finalize();
    }
  }

  private start (savedState?: GameStateSnapshot): void {
    const { runContext, gameState, page } = this;
    const { setup, modeId } = runContext;
    this.prefs.ensureBlockColorCapacity(setup.numBlockTypes);
    page.ui.setColorInputCount(setup.numBlockTypes);
    page.ui.setInputColors(this.prefs.blockColors);
    this.eventBus.emit('modeSelected', { type: 'modeSelected', modeId });

    page.setSessionUIState('inGame');
    this.renderer.setRun(gameState, setup);
    gameState.setGravityDirection(this.mode.gravity);
    gameState.reset(setup);
    if (savedState !== undefined) {
      gameState.deserialize(savedState);
    }
    if (this.isOver()) {
      gameState.reset(setup);
    }
    this.behavior.onStart(savedState !== undefined);

    // the HUD affects layout, so fill it before measuring the canvas
    this.scoreBoard.update(modeId);
    this.renderer.adjustCanvasSize(page.getCanvasSizeConstraints());
    page.resize();

    this.eventBus.emit('gameStarted', {
      type: 'gameStarted',
      rows: setup.numRows,
      columns: setup.numColumns,
      blockTypes: setup.numBlockTypes,
      modeId,
      runContext
    });
    this.eventBus.emit('modeRulesApplied', { type: 'modeRulesApplied', modeId, runContext });
  }

  private isOver (): boolean {
    return this.mode.isOver(this.gameState, this.gameState.hasMoreMoves());
  }

  private canTimeTravel (): boolean {
    return this.phase === 'playing' && !this.behavior.isMidTurn() && !this.isOver();
  }

  private undo (): void {
    this.gameState.updateBlocks();
    if (this.canTimeTravel()) {
      this.gameState.undo();
    }
  }

  private redo (): void {
    this.gameState.updateBlocks();
    if (this.canTimeTravel()) {
      this.gameState.redo();
    }
  }

  private pop (): void {
    if (this.phase !== 'playing' || this.gameState.isPopPending()) {
      return;
    }
    const popped = this.behavior.onPop();
    if (popped > 0) {
      this.emitBlocksPopped(popped);
    }
  }

  private emitBlocksPopped (clusterSize: number): void {
    this.eventBus.emit('blocksPopped', {
      type: 'blocksPopped',
      clusterSize,
      totalScore: this.gameState.getScore(),
      remainingBlocks: this.gameState.getNumBlocksRemaining()
    });
  }

  private tick (): void {
    const { gameState, page } = this;
    gameState.updateBlocks();
    if (gameState.animating && !this.animationLoopRunning) {
      this.animationLoopRunning = true;
      requestAnimationFrame(() => { this.animate(performance.now()); });
    }

    if (this.phase === 'playing') {
      this.tickPlaying();
    }
    if (this.phase !== 'playing') {
      this.tickEnding();
    }

    const canTimeTravel = this.canTimeTravel();
    page.ui.setUndoEnabled(canTimeTravel && gameState.hasUndo());
    page.ui.setRedoEnabled(canTimeTravel && gameState.hasRedo());
  }

  private tickPlaying (): void {
    const { gameState } = this;
    if (gameState.blocksDirty) {
      this.renderer.renderBlocks();
      this.renderer.renderPreview(gameState.popList);
      gameState.blocksDirty = false;
    }

    this.behavior.onTick();
    if (this.isOver()) {
      this.phase = 'ending';
      gameState.blocksDirty = true;
      return;
    }
    this.scoreBoard.update(this.runContext.modeId);
  }

  private tickEnding (): void {
    const { gameState } = this;
    const { modeId } = this.runContext;
    const holdSummary = this.phase === 'ending' && this.behavior.onEnding();
    if (this.phase === 'ending') {
      // so the timed countdown lands on 00:00
      this.scoreBoard.update(modeId);
    }

    if (this.fadePercent < GAME_OVER_FADE_MAX || gameState.blocksDirty || gameState.animating) {
      this.fadePercent = Math.min(this.fadePercent + GAME_OVER_FADE_STEP, GAME_OVER_FADE_MAX);
      this.renderer.showGameOver(this.fadePercent / 100);
      gameState.blocksDirty = false;
    }

    if (this.phase === 'ending' && !holdSummary) {
      this.finalize();
    }
  }

  private finalize (): void {
    const { gameState, runContext } = this;
    this.phase = 'ended';
    this.endOfRunFinalizer.finalize({
      modeId: runContext.modeId,
      runContext,
      gameState,
      clockText: formatDuration(gameState.getPlayedDurationSeconds())
    });
  }

  private animate (startTime: number): void {
    if (this.teardown.signal.aborted || !this.gameState.animating) {
      this.animationLoopRunning = false;
      return;
    }

    const numSteps = Math.floor((performance.now() - startTime) * OFFSET_STEPS_PER_MS);
    // carry over the time that did not fill a whole step
    const nextStartTime = startTime + numSteps / OFFSET_STEPS_PER_MS;
    let settled = false;
    for (let step = 0; step < numSteps; step++) {
      settled = !this.gameState.decrementOffsets(OFFSET_STEP);
    }

    // once the run is over, tickEnding draws the faded board
    if (this.phase === 'playing') {
      this.renderer.renderBlocks();
      this.scoreBoard.update(this.runContext.modeId);
    }
    if (settled) {
      this.gameState.animating = false;
      this.gameState.blocksDirty = true;
      this.animationLoopRunning = false;
    } else {
      requestAnimationFrame(() => { this.animate(nextStartTime); });
    }
  }

  private returnToModeSelect (): void {
    this.leave();
    this.page.setSessionUIState('modeSelect');
  }
}

export default GameRun;
