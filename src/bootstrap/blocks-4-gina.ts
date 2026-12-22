import HTMLInterface from '@/presentation/htmlinterface';
import GameRun from '@/run/gamerun';
import { STANDARD_RUN_SETUP } from '@/core/standardboard';
import AudioController, { type Channel } from '@/audio/audiocontroller';
import UserPreferences from '@/core/userpreferences';
import PreferencesPresenter from '@/presentation/preferencespresenter';
import { GAME_MODES, getMode } from '@/core/modes';
import { seeded } from '@/core/random';
import Renderer from '@/rendering/renderer';
import LocalHighScores from '@/persistence/highscores';
import type { Scores } from '@/persistence/publicscores';
import SessionStorage from '@/persistence/sessionstorage';
import type { GameStateSnapshot } from '@/core/gamestate';
import type { RunContext } from '@/events/events';

const SOUND_EFFECT_SRC = new URL('../assets/audio/pop.wav', import.meta.url).href;
const MUSIC_SRC = new URL('../assets/audio/music.mp3', import.meta.url).href;

const CHANNELS: readonly Channel[] = ['effects', 'music'];

class Blocks4Gina extends HTMLElement {
  static readonly observedAttributes = CHANNELS.map((channel) => `${channel}-volume`);
  /** The sounds a page around the game can set the volume of, each with an attribute such as music-volume */
  readonly channels = CHANNELS;
  /** Set by a page that keeps public scores. Without it, there are only the player's own. */
  scores: Scores | undefined = undefined;

  private readonly audioController = new AudioController(SOUND_EFFECT_SRC, MUSIC_SRC);
  private ui: HTMLInterface['ui'] | undefined;

  /** A page that sets effects-volume or music-volume, from 0 to 1, takes over from the game's own toggle for it */
  attributeChangedCallback (name: string, _old: string | null, value: string | null): void {
    const volume = value === null ? NaN : Number(value);
    this.audioController.setHostVolume(
      name === 'music-volume' ? 'music' : 'effects',
      Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : undefined
    );
    this.showAudioToggles();
  }

  private showAudioToggles (): void {
    this.ui?.setAudioTogglesHidden(this.audioController.hasHostVolume('music'), this.audioController.hasHostVolume('effects'));
  }

  disconnectedCallback (): void {
    this.audioController.close();
  }

  connectedCallback (): void {
    const shadow = this.attachShadow({ mode: 'open' });
    const page = new HTMLInterface(shadow);
    const canvas = page.canvas;
    const ui = page.ui;
    this.ui = ui;
    this.showAudioToggles();
    page.setAvailableModes(GAME_MODES);
    const prefs = new UserPreferences();
    const prefsPresenter = new PreferencesPresenter(prefs, ui);
    prefsPresenter.prefsToUI();
    const renderer = new Renderer(canvas, prefs);
    const resizeLayout = (): void => {
      renderer.adjustCanvasSize(page.getCanvasSizeConstraints());
      page.resize();
    };
    window.addEventListener('resize', resizeLayout);
    window.visualViewport?.addEventListener('resize', resizeLayout);
    // The page around the game can change the size of its box without the window changing
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(resizeLayout).observe(this);
    }
    page.addLayoutChangeListener(resizeLayout);
    resizeLayout();
    page.resize();

    const sessionStorage = new SessionStorage();
    const audioController = this.audioController;
    let activeRun: GameRun | null = null;

    const refreshResumeButton = (): void => {
      const savedModeId = sessionStorage.getSavedModeId();
      const hasSave = sessionStorage.hasSavedGame();
      page.setResumeVisible(hasSave, savedModeId ?? undefined);
    };

    refreshResumeButton();

    page.addModeSelectShownListener(refreshResumeButton);

    const startRun = (runContext: RunContext, savedState?: GameStateSnapshot): void => {
      activeRun?.dispose();
      page.setSessionUIState('inGame');
      activeRun = new GameRun(renderer, runContext, prefs, page, {
        audioController,
        random: seeded(Date.now()),
        sessionStorage,
        savedState,
        scores: this.scores
      });
    };

    const resumeGame = (): void => {
      const snapshot = sessionStorage.load();
      if (snapshot === null) {
        refreshResumeButton();
        return;
      }

      const { state, settings } = snapshot;
      startRun({
        modeId: settings.modeId ?? 'classic',
        source: 'resume',
        setup: {
          numRows: state.griddata.length,
          numColumns: state.griddata[0].length,
          numBlockTypes: settings.numBlockTypes,
          clusterStrength: settings.clusterStrength
        }
      }, state);
    };

    page.addResumeClickListener(() => {
      resumeGame();
    });

    let customModeId = 'sandbox';

    page.addModeSelectListener((modeId: string) => {
      if (getMode(modeId).setup === 'custom') {
        customModeId = modeId;
        page.setSessionUIState('sandboxSetup');
      } else {
        startRun({ modeId, source: 'modeSelect', setup: STANDARD_RUN_SETUP });
      }
    });

    page.addHighScoresListener((modeId: string) => {
      page.showHighScores(getMode(modeId), new LocalHighScores().getTopEntries(modeId), this.scores);
    });

    page.addSandboxStartListener((config) => {
      startRun({ modeId: customModeId, source: 'sandboxSetup', setup: { ...config } });
    });

    page.addSandboxBackListener(() => {
      page.setSessionUIState('modeSelect');
    });
  }
}

customElements.define('blocks-4-gina', Blocks4Gina);
