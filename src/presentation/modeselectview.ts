import { StartScreen, choose, el, hostLogo, link, type Content } from '@dbulk/game-shell';
import type { ModeInfo } from '@/core/modes/mode';
import { loadStored, saveStored } from '@/core/storage';
import { makeBlocks } from '@/presentation/backdrop';
import { LOGO } from '@/presentation/logo';

type ModeSelectListener = (modeId: string) => void;
/** Makes the scores to show for a mode */
type HighScoresSource = (modeId: string) => HTMLElement;

const MODE_KEY = 'b4g_mode_v1';

const REPO = 'https://github.com/dbulk/blocks-for-gina';

/** The start screen, where a mode is chosen */
class ModeSelectView {
  readonly container: HTMLDivElement;
  private modes: readonly ModeInfo[] = [];
  private selectedModeId = 'classic';
  private readonly choices = el('div', { className: 'choices' });
  private readonly start: StartScreen;
  private listener: ModeSelectListener | null = null;
  private highScoresSource: HighScoresSource | null = null;
  private resumeListener: (() => void) | null = null;
  private resumable = false;

  constructor () {
    this.start = new StartScreen({
      name: 'Blocks4Gina',
      logo: LOGO,
      backdrop: makeBlocks(),
      choices: this.choices,
      best: 'sideways',
      onPlay: () => {
        saveStored(MODE_KEY, this.selectedModeId);
        this.listener?.(this.selectedModeId);
      },
      onResume: () => { this.resumeListener?.(); },
      pages: {
        'High Scores': () => this.highScores(),
        'How to Play': () => this.help(),
        Credits: () => this.credits()
      }
    });
    this.container = this.start.element;
    this.container.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        this.start.back();
      }
    });
  }

  setModes (modes: readonly ModeInfo[]): void {
    this.modes = modes.filter(({ implemented }) => implemented);
    const saved = loadStored(MODE_KEY);
    this.selectedModeId = (this.modes.find(({ id }) => id === saved) ?? this.modes[0]).id;
    this.choices.replaceChildren(choose('Mode', this.modes.map(({ id, name }) => [id, name] as const), this.selectedModeId, (id) => {
      this.selectedModeId = id;
    }));
  }

  setVisible (onoff: boolean): void {
    if (onoff) {
      this.start.show(this.resumable);
      this.start.focus();
    } else {
      this.start.hide();
    }
  }

  /** Replaces what's under the game's name */
  setByline (byline: Content): void {
    this.start.setByline(byline);
  }

  /** Stops what moves, when the game leaves the page */
  stop (): void {
    this.start.stop();
  }

  addModeCardClickListener (callback: ModeSelectListener): void {
    this.listener = callback;
  }

  setHighScoresSource (source: HighScoresSource): void {
    this.highScoresSource = source;
  }

  addResumeClickListener (callback: () => void): void {
    this.resumeListener = callback;
  }

  setResumeVisible (visible: boolean): void {
    this.resumable = visible;
    if (this.start.shown) {
      this.setVisible(true);
    }
  }

  private highScores (): Content {
    const mode = this.modes.find(({ id }) => id === this.selectedModeId);
    if (mode === undefined || !mode.competitive || this.highScoresSource === null) {
      return [`${mode?.name ?? 'This mode'} doesn’t keep high scores.`];
    }
    return [mode.name, this.highScoresSource(mode.id)];
  }

  private help (): Content {
    return [
      'Click a group of blocks of the same color to pop it. The bigger the group, the more it scores.',
      ...this.modes.map(({ name, description }) => el('p', { className: 'mode' }, el('b', {}, name), ` ${description}`))
    ];
  }

  private credits (): Content {
    const page = this.container.getRootNode();
    return [
      ...page instanceof ShadowRoot ? hostLogo(page.host as HTMLElement) : [],
      el('p', {}, 'Made by ', link('Dave Bulkin', 'https://dave.bulkin.net'),
        '\nCode on ', link('GitHub', REPO), ', under the ', link('MIT license', `${REPO}/blob/main/LICENSE`),
        '\nLogo lettering from ', link('Rubik Mono One', 'https://fonts.google.com/specimen/Rubik+Mono+One'), ' by Hubert and Fischer'),
      el('p', {}, 'Music: ', link('Permafrost', 'https://www.scottbuckley.com.au/library/permafrost/'), ' by ', link('Scott Buckley', 'https://www.scottbuckley.com.au'),
        ', released under ', link('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/')),
      el('p', {}, 'Inspired by ', link('Gina Mason', 'https://ginamason.net'))
    ];
  }
}

export default ModeSelectView;
