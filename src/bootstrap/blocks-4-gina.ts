import onHostVolume from '@/bootstrap/host';
import HTMLInterface from '@/presentation/htmlinterface';
import GameRun from '@/run/gamerun';
import { STANDARD_RUN_SETUP } from '@/core/standardboard';
import AudioController from '@/audio/audiocontroller';
import UserPreferences from '@/core/userpreferences';
import PreferencesPresenter from '@/presentation/preferencespresenter';
import { GAME_MODES, getMode } from '@/core/modes';
import Renderer from '@/rendering/renderer';
import SessionStorage from '@/persistence/sessionstorage';
import type { GameStateSnapshot } from '@/core/gamestate';
import type { RunContext } from '@/events/events';

const SOUND_EFFECT_SRC = new URL('../assets/audio/pop.wav', import.meta.url).href;
const MUSIC_SRC = new URL('../assets/audio/music.mp3', import.meta.url).href;

class Blocks4Gina extends HTMLElement {
  private readonly audioController = new AudioController(SOUND_EFFECT_SRC, MUSIC_SRC);

  /** Overall volume, from 0 to 1, for whatever is around the game to set. */
  setVolume (volume: number): void {
    this.audioController.setVolume(volume);
  }

  connectedCallback (): void {
    const shadow = this.attachShadow({ mode: 'open' });
    const page = new HTMLInterface(shadow);
    const canvas = page.canvas;
    const ui = page.ui;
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
      activeRun = new GameRun(renderer, runContext, prefs, page, { audioController, sessionStorage, savedState });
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

    page.addSandboxStartListener((config) => {
      startRun({ modeId: customModeId, source: 'sandboxSetup', setup: { ...config } });
    });

    page.addSandboxBackListener(() => {
      page.setSessionUIState('modeSelect');
    });
  }
}

customElements.define('blocks-4-gina', Blocks4Gina);

onHostVolume((volume) => {
  document.querySelectorAll<Blocks4Gina>('blocks-4-gina').forEach((game) => { game.setVolume(volume); });
});
