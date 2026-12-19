import type AudioController from '@/audio/audiocontroller';
import formatDuration from '@/core/formatduration';
import GameState, { type GameStateSnapshot } from '@/core/gamestate';
import { getMode } from '@/core/modes';
import type { GameMode, ModeBehavior } from '@/core/modes/mode';
import type UserPreferences from '@/core/userpreferences';
import GameEventBus from '@/events/eventbus';
import type { RunContext } from '@/events/events';
import LocalHighScores, { LocalSandboxBest } from '@/persistence/highscores';
import SessionStorage from '@/persistence/sessionstorage';
import type HTMLInterface from '@/presentation/htmlinterface';
import ScoreBoard from '@/presentation/scoreboard';
import type Renderer from '@/rendering/renderer';
import EndOfRunFinalizer from '@/run/endofrunfinalizer';
import GameLoopManager from '@/run/gameloopmanager';
import attachRunInput from '@/run/runinput';
import RunPersistence from '@/run/runpersistence';
import attachToolbar, { applyAudioPreferences } from '@/run/toolbarbindings';

const OFFSET_STEPS_PER_MS = 0.15;
const OFFSET_STEP = 0.1;
const GAME_OVER_FADE_STEP = 3;
const GAME_OVER_FADE_MAX = 90;

/** ending: the run is over but its mode is holding back the summary. */
type RunPhase = 'playing' | 'ending' | 'ended';

interface GameRunDependencies {
  audioController: AudioController
  savedState?: GameStateSnapshot
  eventBus?: GameEventBus
  gameLoopManager?: GameLoopManager
  sessionStorage?: SessionStorage
  highScores?: LocalHighScores
  sandboxBest?: LocalSandboxBest
}

/** One play-through, from the first board to the summary. Starts on construction; call dispose() when done. */
class GameRun {
  readonly gameState = new GameState(() => {});
  private readonly renderer: Renderer;
  private readonly runContext: RunContext;
  private readonly prefs: UserPreferences;
  private readonly page: HTMLInterface;
  private readonly audioController: AudioController;
  private readonly eventBus: GameEventBus;
  private readonly gameLoopManager: GameLoopManager;
  private readonly persistence: RunPersistence;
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
    const { gameState } = this;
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
    this.persistence = new RunPersistence({
      sessionStorage,
      runContext,
      gameState,
      isOver: () => this.phase === 'ended' || this.isOver()
    });
    this.endOfRunFinalizer = new EndOfRunFinalizer({
      eventBus: this.eventBus,
      highScores: dependencies.highScores ?? new LocalHighScores(),
      sandboxBest: dependencies.sandboxBest ?? new LocalSandboxBest(),
      sessionStorage,
      page
    });
    this.eventBus.on('blocksPopped', () => { this.audioController.playSoundEffect(); });

    this.start(dependencies.savedState);

    const goHome = (): void => { this.returnToModeSelect(); };
    attachRunInput({ canvas: page.canvas, renderer, gameState, onPop: () => { this.pop(); }, signal });
    attachToolbar({ ui: page.ui, prefs, gameState, audioController: this.audioController, onHome: goHome, signal });
    page.addPlayAgainClickListener(goHome, signal);
    this.persistence.saveOnUnload(signal);
    applyAudioPreferences(this.audioController, prefs);
    this.gameLoopManager.start(() => { this.tick(); });
  }

  /** Detaches this run from the shared page. A disposed run never reacts to input, draws, or saves again. */
  dispose (): void {
    this.teardown.abort();
    this.gameLoopManager.stop();
    this.audioController.pauseMusic();
  }

  save (): void {
    this.persistence.save();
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
    this.resetGameState();
    if (savedState !== undefined) {
      gameState.deserialize(savedState);
    }
    if (!gameState.hasMoreMoves()) {
      this.resetGameState();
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

  private resetGameState (): void {
    const { setup } = this.runContext;
    this.gameState.initializeGrid(setup.numRows, setup.numColumns, setup.numBlockTypes, setup.clusterStrength);
    this.gameState.resetClock();
    this.gameState.resetScore();
    this.gameState.resetRoundStats();
    this.gameState.resetModeRuntimeStats();
    this.gameState.resetUndo();
  }

  private isOver (): boolean {
    return this.mode.isOver(this.gameState, this.gameState.hasMoreMoves());
  }

  private pop (): void {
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
    page.ui.setUndoEnabled(gameState.hasUndo());
    page.ui.setRedoEnabled(gameState.hasRedo());

    if (gameState.animating && !this.animationLoopRunning) {
      this.animationLoopRunning = true;
      requestAnimationFrame(() => { this.animate(performance.now()); });
    }

    if (gameState.blocksDirty) {
      this.renderer.renderBlocks();
      this.renderer.renderPreview(gameState.popList);
      gameState.blocksDirty = false;
    }

    this.behavior.onTick();
    if (this.isOver()) {
      this.tickEnding();
    } else {
      this.tickPlaying();
    }
  }

  private tickPlaying (): void {
    // undo can bring a finished run back
    if (this.phase === 'ended') {
      this.page.setSessionUIState('inGame');
    }
    this.phase = 'playing';
    this.scoreBoard.update(this.runContext.modeId);
  }

  private tickEnding (): void {
    const holdSummary = this.behavior.onEnding();
    if (this.phase !== 'ended') {
      // so the timed countdown lands on 00:00
      this.scoreBoard.update(this.runContext.modeId);
    }

    this.fadePercent = Math.min(this.fadePercent + GAME_OVER_FADE_STEP, GAME_OVER_FADE_MAX);
    this.renderer.showGameOver(this.fadePercent / 100);
    if (holdSummary) {
      this.phase = 'ending';
      return;
    }

    if (this.phase !== 'ended') {
      this.endOfRunFinalizer.finalize({
        modeId: this.runContext.modeId,
        runContext: this.runContext,
        gameState: this.gameState,
        clockText: formatDuration(this.gameState.getPlayedDurationSeconds())
      });
      this.phase = 'ended';
    }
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

    this.renderer.renderBlocks();
    this.scoreBoard.update(this.runContext.modeId);
    if (settled) {
      this.gameState.animating = false;
      this.gameState.blocksDirty = true;
      this.animationLoopRunning = false;
    } else {
      requestAnimationFrame(() => { this.animate(nextStartTime); });
    }
  }

  private returnToModeSelect (): void {
    if (this.phase !== 'ended') {
      this.save();
    }
    this.dispose();
    this.page.setSessionUIState('modeSelect');
  }
}

export default GameRun;
