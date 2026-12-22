import createStyleElement from '@/styling/gamestyle';
import UINodes from '@/presentation/uinodes';
import HudView from '@/presentation/scoredisplay';
import StartOverlayView from '@/presentation/startoverlayview';
import GameOverOverlayView from '@/presentation/gameoveroverlayview';
import ModeSelectView from '@/presentation/modeselectview';
import SandboxSetupView, { type SandboxConfig } from '@/presentation/sandboxsetupview';
import OverlayManager, { type SessionUIState } from '@/presentation/overlaymanager';
import HighScoresOverlayView from '@/presentation/highscoresoverlayview';
import HighScoreView from '@/presentation/highscoreview';
import type { HighScoreEntry } from '@/persistence/highscores';
import type { PublicBoard, Scores } from '@/persistence/publicscores';
import type { CanvasSizeConstraints } from '@/rendering/renderer';
import type { ModeInfo } from '@/core/modes/mode';

class HTMLInterface {
  canvas!: HTMLCanvasElement;
  ui: UINodes;
  scoreDisplay: HudView;
  isvalid = false;
  private readonly playfield: HTMLDivElement;
  private readonly overlayLayer: HTMLDivElement;
  private readonly overlayManager: OverlayManager;
  private readonly startOverlay: StartOverlayView;
  private readonly gameOverOverlay: GameOverOverlayView;
  private readonly modeSelectView: ModeSelectView;
  private readonly sandboxSetupView: SandboxSetupView;
  private readonly highScoresView: HighScoresOverlayView;
  private sessionUIState: SessionUIState = 'modeSelect';
  private readonly host: Element;

  constructor (root: ShadowRoot) {
    this.host = root.host;
    root.appendChild(createStyleElement());
    this.isvalid = true;
    const topDiv = document.createElement('div');
    root.appendChild(topDiv);

    topDiv.style.display = 'flex';
    topDiv.style.justifyContent = 'center';
    topDiv.style.alignItems = 'start';
    topDiv.style.height = '100%';

    const div = document.createElement('div');
    div.className = 'blocks4Gina';
    div.style.justifyContent = 'center';
    topDiv.appendChild(div);

    this.scoreDisplay = new HudView();

    this.playfield = document.createElement('div');
    this.playfield.style.position = 'relative';
    this.playfield.style.display = 'inline-block';

    this.canvas = document.createElement('canvas');
    this.canvas.style.border = '2px solid';
    this.canvas.style.display = 'block';

    this.overlayLayer = document.createElement('div');
    this.overlayLayer.style.position = 'absolute';
    this.overlayLayer.style.left = '0';
    this.overlayLayer.style.top = '0';
    this.overlayLayer.style.width = '100%';
    this.overlayLayer.style.height = '100%';
    this.overlayManager = new OverlayManager(this.overlayLayer);

    this.ui = new UINodes();
    this.ui.createUI();
    this.startOverlay = new StartOverlayView();
    this.gameOverOverlay = new GameOverOverlayView();
    this.modeSelectView = new ModeSelectView();
    this.sandboxSetupView = new SandboxSetupView();
    this.highScoresView = new HighScoresOverlayView();
    this.highScoresView.addBackListener(() => { this.setSessionUIState('modeSelect'); });

    div.appendChild(this.scoreDisplay.div);
    this.playfield.appendChild(this.canvas);
    this.overlayManager.register('modeSelect', this.modeSelectView);
    this.overlayManager.register('sandboxSetup', this.sandboxSetupView);
    this.overlayManager.register('highScores', this.highScoresView);
    this.overlayManager.register('start', this.startOverlay);
    this.overlayManager.register('gameOver', this.gameOverOverlay);
    this.playfield.appendChild(this.overlayLayer);
    div.appendChild(this.playfield);
    this.ui.setParent(div);
    this.setSessionUIState('modeSelect');
  }

  setAvailableModes (modes: readonly ModeInfo[]): void {
    this.modeSelectView.setModes(modes);
  }

  addModeSelectListener (callback: (modeId: string) => void): void {
    this.modeSelectView.addModeCardClickListener(callback);
  }

  addResumeClickListener (callback: () => void): void {
    this.modeSelectView.addResumeClickListener(callback);
  }

  setResumeVisible (visible: boolean, modeId?: string): void {
    this.modeSelectView.setResumeVisible(visible, modeId);
  }

  addStartClickListener (func: () => void): void {
    this.startOverlay.addStartClickListener(func);
  }

  addPlayAgainClickListener (func: () => void, signal?: AbortSignal): void {
    this.gameOverOverlay.addPlayAgainClickListener(func, signal);
  }

  setGameOverSummary (
    modeId: string,
    score: number,
    time: string,
    blocksPopped: number,
    blocksRemaining: number,
    largestCluster: number,
    totalMoves: number,
    highScores: HighScoreEntry[],
    rank: number | null,
    sandboxBest: HighScoreEntry | null,
    isNewSandboxBest: boolean,
    publicBoard?: PublicBoard
  ): void {
    this.gameOverOverlay.setSummary(modeId, score, time, blocksPopped, blocksRemaining, largestCluster, totalMoves, highScores, rank, sandboxBest, isNewSandboxBest, publicBoard);
  }

  addHighScoresListener (callback: (modeId: string) => void): void {
    this.modeSelectView.addHighScoresClickListener(callback);
  }

  showHighScores (mode: ModeInfo, mine: HighScoreEntry[], scores?: Scores): void {
    const view = new HighScoreView({ mine, place: -1, board: mode.id });
    this.highScoresView.show(mode.name, view);
    this.setSessionUIState('highScores');
    if (scores !== undefined) {
      void view.connect(scores);
    }
  }

  hideStartButton (): void {
    this.setSessionUIState('inGame');
  }

  private modeSelectShownListeners: Array<() => void> = [];

  addSandboxStartListener (callback: (config: SandboxConfig) => void): void {
    this.sandboxSetupView.addStartListener(callback);
  }

  addSandboxBackListener (callback: () => void): void {
    this.sandboxSetupView.addBackListener(callback);
  }

  addModeSelectShownListener (callback: () => void): void {
    this.modeSelectShownListeners.push(callback);
  }

  addLayoutChangeListener (callback: () => void): void {
    this.ui.addLayoutChangeListener(callback);
  }

  setSessionUIState (state: SessionUIState): void {
    this.sessionUIState = state;
    this.overlayManager.setState(state);
    const showSplash = state === 'modeSelect' || state === 'preGame' || state === 'sandboxSetup' || state === 'highScores';
    this.canvas.style.display = showSplash ? 'none' : 'block';

    const showHudAndControls = !showSplash;
    this.ui.setVisibility(showHudAndControls);
    this.scoreDisplay.setVisibility(showHudAndControls);
    if (state === 'modeSelect') {
      for (const cb of this.modeSelectShownListeners) cb();
    }
  }

  resize (): void {
    this.playfield.style.width = `${this.canvas.width}px`;
    this.playfield.style.height = `${this.canvas.height}px`;
  }

  /** As big as the game's own box allows, or the window where the box runs past it */
  getCanvasSizeConstraints (): CanvasSizeConstraints {
    const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
    const bottom = Math.min(this.host.getBoundingClientRect().bottom, viewportHeight);
    const playfieldTop = this.playfield.getBoundingClientRect().top;
    const toolbarHeight = this.ui.getLayoutHeight();
    const width = this.playfield.parentElement?.clientWidth ?? window.innerWidth;
    const height = bottom - playfieldTop - toolbarHeight - 8;

    return {
      width,
      height: Math.max(120, height)
    };
  }
}

export default HTMLInterface;
export type { SessionUIState };
