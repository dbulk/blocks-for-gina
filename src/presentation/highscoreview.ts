import formatDuration from '@/core/formatduration';
import { loadStored, saveStored } from '@/core/storage';
import type { HighScoreEntry } from '@/persistence/highscores';
import { makesTable, placeOf, type PublicEntry, type Scores, type Tables } from '@/persistence/publicscores';

const INITIALS_KEY = 'b4g_initials_v1';
const TABS = { all: 'All time', week: 'This week', mine: 'Mine' } as const;
type Tab = keyof typeof TABS;

interface Options {
  /** The player's own best, highest first */
  readonly mine: readonly HighScoreEntry[]
  /** The place in mine of the game that just ended, or -1 */
  readonly place: number
  /** Which of the service's boards */
  readonly board: string
}

const create = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
};

const formatDate = (at: number): string =>
  new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

/** Shows the player's own scores, everyone's if there's a service for them, and asks for initials */
class HighScoreView {
  readonly element = create('div', 'high-scores');
  private readonly options: Options;
  private readonly note = create('p', 'high-scores-note');
  private readonly tabs = create('div', 'high-scores-tabs');
  private readonly list = create('ol');
  private readonly places: Record<Tab, number>;
  private tables: Tables = { week: [], all: [] };

  constructor (options: Options) {
    this.options = options;
    this.places = { all: -1, week: -1, mine: options.place };
    this.note.setAttribute('role', 'status');
    this.note.hidden = true;
    this.tabs.hidden = true;
    for (const key of Object.keys(TABS) as Tab[]) {
      const button = create('button', '', TABS[key]);
      button.type = 'button';
      button.dataset.tab = key;
      button.addEventListener('click', () => { this.show(key); });
      this.tabs.appendChild(button);
    }
    this.element.append(this.note, this.tabs, this.list);
    this.show('mine');
  }

  /** Gets everyone's scores. With a score of its own to add, asks for initials if it makes a table. */
  async connect (scores: Scores, score = 0): Promise<void> {
    try {
      this.tables = await scores.top(this.options.board);
    } catch {
      this.say('Public scores can’t be reached right now.');
      return;
    }
    this.tabs.hidden = false;
    if (makesTable(this.tables, score)) {
      this.ask(scores, score);
    } else {
      this.show(score > 0 ? 'mine' : 'all');
    }
  }

  private ask (scores: Scores, score: number): void {
    const saved = loadStored(INITIALS_KEY);
    const input = create('input');
    input.value = typeof saved === 'string' ? saved : '';
    input.maxLength = 3;
    input.autocomplete = 'off';
    input.setAttribute('autocapitalize', 'characters');
    input.spellcheck = false;
    input.setAttribute('aria-label', 'Your three initials');
    const enter = create('button', 'high-scores-enter', 'Enter');
    const form = create('form');
    form.append(input, enter);
    const check = (): void => {
      input.value = input.value.toUpperCase().replace(/[^A-Z]/g, '');
      enter.disabled = input.value.length !== 3;
    };
    input.addEventListener('input', check);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const entry = { initials: input.value, score };
      enter.disabled = true;
      input.readOnly = true;
      scores.submit(this.options.board, entry.initials, score).then((tables) => {
        saveStored(INITIALS_KEY, entry.initials);
        form.remove();
        this.note.hidden = true;
        this.showAdded(tables, entry);
      }, (error: unknown) => {
        if (error instanceof Error && error.name === 'InitialsError') {
          this.say('Not those ones. Try others.');
          input.readOnly = false;
          input.select();
        } else {
          form.remove();
          this.say('That couldn’t be added to the public scores. It’s still in yours.');
          this.show('mine');
        }
      });
    });
    check();
    this.say('You made the high scores! Enter your initials.');
    this.note.after(form);
    // Focus would bring up the keyboard on a phone, over the rest
    if (window.matchMedia('(pointer: fine)').matches) {
      input.focus({ preventScroll: true });
      input.select();
    }
  }

  private showAdded (tables: Tables, entry: PublicEntry): void {
    this.tables = tables;
    this.places.all = placeOf(tables.all, entry);
    this.places.week = placeOf(tables.week, entry);
    this.show(this.places.all >= 0 ? 'all' : this.places.week >= 0 ? 'week' : 'mine');
  }

  private say (text: string): void {
    this.note.textContent = text;
    this.note.hidden = false;
  }

  private show (tab: Tab): void {
    for (const button of this.tabs.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.tab === tab));
    }
    const rows = tab === 'mine'
      ? this.options.mine.map((entry) => [formatDate(entry.playedAt), formatDuration(entry.elapsedSeconds), `${entry.score}`])
      : this.tables[tab].map((entry) => [entry.initials, '', `${entry.score}`]);
    this.list.setAttribute('aria-label', TABS[tab]);
    this.list.replaceChildren(...rows.map(([who, time, score], i) => {
      const row = create('li', i === this.places[tab] ? 'new' : '');
      row.append(create('span', '', who), create('small', '', time), create('b', '', score));
      return row;
    }));
    if (rows.length === 0) {
      this.list.appendChild(create('li', 'none', 'No scores yet.'));
    }
  }
}

export default HighScoreView;
