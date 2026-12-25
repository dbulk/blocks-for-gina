import { Dialog, ownsKey, type Content } from '@dbulk/game-shell';
import createStyleElement from '@/styling/gamestyle';
import UINodes from '@/presentation/uinodes';
import HudView from '@/presentation/scoredisplay';
import GameOverOverlayView, { type RunSummary } from '@/presentation/gameoveroverlayview';
import ModeSelectView from '@/presentation/modeselectview';
import SandboxSetupView, { type SandboxConfig } from '@/presentation/sandboxsetupview';
import OverlayManager, { type SessionUIState } from '@/presentation/overlaymanager';
import HighScoreView from '@/presentation/highscoreview';
import type { HighScoreEntry } from '@/persistence/highscores';
import type { Scores } from '@/persistence/publicscores';
import type { CanvasSizeConstraints } from '@/rendering/renderer';
import type { ModeInfo } from '@/core/modes/mode';

interface PauseOptions {
  readonly help: string
  readonly onResume: () => void
  readonly onHome: () => void
}

const SHORT = 500; // pixels, at most, for a box that has the controls beside the board
const BESIDE = 142; // that they take there
const BORDERS = 4; // pixels, of the canvas's two sides together

class HTMLInterface {
  canvas!: HTMLCanvasElement;
  ui: UINodes;
  scoreDisplay: HudView;
  private readonly playfield: HTMLDivElement;
  private readonly overlayLayer: HTMLDivElement;
  private readonly overlayManager: OverlayManager;
  private readonly gameOverOverlay: GameOverOverlayView;
  private readonly modeSelectView: ModeSelectView;
  private readonly sandboxSetupView: SandboxSetupView;
  private readonly host: HTMLElement;
  private readonly pauseDialog = new Dialog();
  /** What can't be used while the pause screen is over it */
  private readonly behindPause: HTMLElement[];

  constructor (root: ShadowRoot) {
    this.host = root.host as HTMLElement;
    root.appendChild(createStyleElement());
    const topDiv = document.createElement('div');
    root.appendChild(topDiv);

    topDiv.className = 'box';

    const div = document.createElement('div');
    div.className = 'blocks4Gina';
    div.style.justifyContent = 'center';
    topDiv.appendChild(div);

    this.scoreDisplay = new HudView();

    this.playfield = document.createElement('div');
    this.playfield.style.position = 'relative';
    this.playfield.style.margin = '0 auto';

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
    this.gameOverOverlay = new GameOverOverlayView();
    this.modeSelectView = new ModeSelectView();
    this.sandboxSetupView = new SandboxSetupView();

    div.appendChild(this.scoreDisplay.div);
    this.playfield.appendChild(this.canvas);
    this.overlayManager.register('modeSelect', this.modeSelectView);
    this.overlayManager.register('sandboxSetup', this.sandboxSetupView);
    this.overlayManager.register('gameOver', this.gameOverOverlay);
    this.playfield.appendChild(this.overlayLayer);
    div.appendChild(this.playfield);
    this.ui.setParent(div);
    this.behindPause = Array.from(div.children) as HTMLElement[];
    div.appendChild(this.pauseDialog.element);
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

  setResumeVisible (visible: boolean): void {
    this.modeSelectView.setResumeVisible(visible);
  }

  /** Whose site it is, under the game's name on the start screen */
  setByline (byline: Content): void {
    this.modeSelectView.setByline(byline);
  }

  /** Stops what moves by itself, when the game leaves the page */
  stop (): void {
    this.modeSelectView.stop();
  }

  showPause ({ help, onResume, onHome }: PauseOptions): void {
    this.setBehindPauseInert(true);
    this.pauseDialog.show({
      title: 'Paused',
      content: [help],
      action: 'Resume',
      onClose: () => {
        this.setBehindPauseInert(false);
        onResume();
      },
      other: { label: 'Home', onClose: onHome }
    });
    window.addEventListener('keydown', this.onPauseKey);
  }

  /** Takes the pause screen away without resuming, if it's there */
  hidePause (): void {
    this.setBehindPauseInert(false);
    this.pauseDialog.element.close();
  }

  private setBehindPauseInert (inert: boolean): void {
    for (const element of this.behindPause) {
      element.inert = inert;
    }
    if (!inert) {
      window.removeEventListener('keydown', this.onPauseKey);
    }
  }

  private readonly onPauseKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && ownsKey(event, this.host)) {
      this.pauseDialog.escape();
    }
  };

  addPlayAgainClickListener (func: () => void, signal?: AbortSignal): void {
    this.gameOverOverlay.addPlayAgainClickListener(func, signal);
  }

  setGameOverSummary (summary: RunSummary): void {
    this.gameOverOverlay.setSummary(summary);
  }

  /** Where the start screen gets a mode's scores from */
  setHighScoresSource (source: (modeId: string) => { mine: HighScoreEntry[], scores?: Scores }): void {
    this.modeSelectView.setHighScoresSource((modeId) => {
      const { mine, scores } = source(modeId);
      const view = new HighScoreView({ mine, place: -1, board: modeId });
      if (scores !== undefined) {
        void view.connect(scores);
      }
      return view.element;
    });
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
    this.overlayManager.setState(state);
    const showSplash = state === 'modeSelect' || state === 'sandboxSetup';
    this.canvas.style.display = showSplash ? 'none' : 'block';

    this.host.style.overflow = showSplash ? 'hidden' : ''; // the menus fill the box, and scroll by themselves

    const showHudAndControls = !showSplash;
    this.ui.setVisibility(showHudAndControls);
    this.scoreDisplay.setVisibility(showHudAndControls);
    if (state === 'modeSelect') {
      for (const cb of this.modeSelectShownListeners) cb();
    }
  }

  resize (): void {
    const width = `${parseFloat(this.canvas.style.width) + BORDERS}px`;
    this.playfield.style.width = width;
    this.playfield.style.height = `${parseFloat(this.canvas.style.height) + BORDERS}px`;
    // As wide as the board, unless that would wrap them
    (this.playfield.parentElement as HTMLElement).style.setProperty('--board', width);
  }

  /** As big as the game's own box allows, or the window where the box runs past it */
  getCanvasSizeConstraints (): CanvasSizeConstraints {
    const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
    const bottom = Math.min(this.host.getBoundingClientRect().bottom, viewportHeight);
    const container = this.playfield.parentElement as HTMLElement;
    if (this.host.clientHeight <= SHORT && this.host.clientWidth > this.host.clientHeight) { // the controls are beside it, as in the styles
      return { width: container.clientWidth - 12 - BESIDE, height: this.host.clientHeight - 12 - BORDERS };
    }
    const toolbarHeight = this.ui.getLayoutHeight();
    // Where it would be at the top of the box, as it's in the middle when there's height to spare
    const playfieldTop = this.host.getBoundingClientRect().top + this.playfield.getBoundingClientRect().top - container.getBoundingClientRect().top;
    const { paddingLeft, paddingRight, paddingBottom } = getComputedStyle(container);
    const width = container.clientWidth - (parseFloat(paddingLeft) || 0) - (parseFloat(paddingRight) || 0);
    const height = bottom - playfieldTop - toolbarHeight - (parseFloat(paddingBottom) || 0) - BORDERS;

    return {
      width,
      height: Math.max(120, height)
    };
  }
}

export default HTMLInterface;
export type { SessionUIState };
