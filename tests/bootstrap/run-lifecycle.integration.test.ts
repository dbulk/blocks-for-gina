// @vitest-environment jsdom

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { dispatchPointerUp } from '../fixtures/gamerun';
import * as randomness from '@/core/random';

// Uses the real page and game run; only canvas drawing and audio are faked.
const spies = vi.hoisted(() => ({ audioCreated: 0, sound: vi.fn(), pauseMusic: vi.fn(), applySettings: vi.fn(), hostVolume: new Map<string, number | undefined>() }));

vi.mock('@/audio/audiocontroller', () => ({
  default: class {
    constructor () { spies.audioCreated++; }
    applySettings (music: boolean, sound: boolean): void { spies.applySettings(music, sound); }
    setHostVolume (channel: string, volume: number | undefined): void { spies.hostVolume.set(channel, volume); }
    hasHostVolume (channel: string): boolean { return spies.hostVolume.get(channel) !== undefined; }
    playSoundEffect (): void { spies.sound(); }
    pauseMusic (): void { spies.pauseMusic(); }
    close (): void {}
  }
}));

vi.mock('@/rendering/renderer', () => ({
  default: class {
    setRun (): void {}
    adjustCanvasSize (): void {}
    renderBlocks (): void {}
    renderPreview (): void {}
    showGameOver (): void {}
    getGridIndicesFromClientPosition (): { row: number, col: number } { return { row: 0, col: 0 }; }
  }
}));

// A version 2 save as written before run setup became immutable. Must keep loading.
const V2_SANDBOX_SAVE = {
  version: 2,
  state: {
    griddata: [[1, 1, 0], [2, 3, 2], [0, 1, 0]],
    score: 70,
    serializedGameDuration: 5000,
    totalMoves: 3,
    largestCluster: 3,
    blocksPopped: 7,
    cascadeCurrentChainDepth: 0,
    cascadeBestChainDepth: 0,
    cascadeComboBonus: 0,
    precisionTargetSize: 2,
    precisionStrikes: 0,
    precisionStreak: 0
  },
  settings: { numColumns: 3, numRows: 3, numBlockTypes: 4, clusterStrength: 0.2, modeId: 'sandbox' }
};

const readSave = (): typeof V2_SANDBOX_SAVE | null => JSON.parse(localStorage.getItem('b4g') ?? 'null');

describe('run lifecycle', () => {
  let root: ShadowRoot;

  const button = (...texts: string[]): HTMLButtonElement => {
    const match = Array.from(root.querySelectorAll('button')).find((el) => texts.includes(el.textContent));
    if (match === undefined) throw new Error(`no button: ${texts.join()}`);
    return match;
  };
  // The end of a game has a New Game as well
  const menuButton = (text: string): HTMLButtonElement => {
    const match = Array.from(root.querySelectorAll<HTMLButtonElement>('.start button')).find((el) => el.textContent === text);
    if (match === undefined) throw new Error(`no button on the start screen: ${text}`);
    return match;
  };
  const start = (mode: string): void => {
    if (button('Play', 'Resume').textContent === 'Resume') {
      menuButton('New Game').click();
    }
    button(mode).click();
    button('Play').click();
  };
  const canvas = (): HTMLCanvasElement => root.querySelector('canvas') as HTMLCanvasElement;

  beforeAll(async () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => { store.set(key, value); },
      removeItem: (key: string) => { store.delete(key); },
      clear: () => { store.clear(); }
    });
    vi.useFakeTimers();
    await import('@/bootstrap/blocks-4-gina');
  });

  afterAll(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    document.body.replaceChildren(); // the last game saves as it leaves
    localStorage.clear();
    spies.audioCreated = 0;
    spies.hostVolume.clear();
    const element = document.createElement('blocks-4-gina');
    document.body.replaceChildren(element);
    root = element.shadowRoot as ShadowRoot;
    vi.clearAllMocks();
  });

  it('reacts once per click and saves once after several runs', () => {
    // all blocks one colour, so any click pops
    vi.spyOn(randomness, 'seeded').mockReturnValue(() => 0);
    start('Classic');
    button('Home').click();
    start('Timed');
    button('Home').click();
    start('Classic');

    dispatchPointerUp(canvas());
    expect(spies.sound).toHaveBeenCalledOnce();
    vi.restoreAllMocks();

    button('Home').click();
    start('Sprint');
    const setItem = vi.spyOn(localStorage, 'setItem');
    window.dispatchEvent(new Event('pagehide'));
    expect(setItem).toHaveBeenCalledOnce();
    setItem.mockRestore();
    expect(readSave()?.settings.modeId).toBe('sprint');
    button('Home').click();
  });

  it('is inert on the menu and pauses the one shared music track', () => {
    start('Classic');
    button('Home').click();
    const before = localStorage.getItem('b4g');
    spies.sound.mockClear();

    dispatchPointerUp(canvas());
    vi.advanceTimersByTime(100);
    window.dispatchEvent(new Event('pagehide'));

    expect(spies.sound).not.toHaveBeenCalled();
    expect(localStorage.getItem('b4g')).toBe(before);
    expect(spies.pauseMusic).toHaveBeenCalledOnce();
    expect(spies.audioCreated).toBe(1);
  });

  it('does not carry a Sandbox board into the next mode', () => {
    start('Sandbox');
    (root.querySelector('#sandbox-rows') as HTMLInputElement).value = '40';
    (root.querySelector('#sandbox-columns') as HTMLInputElement).value = '60';
    button('Start Game').click();
    button('Home').click();
    expect(readSave()?.state.griddata).toHaveLength(40);

    start('Timed');
    button('Home').click();
    expect(readSave()?.state.griddata).toHaveLength(10);
    expect(readSave()?.settings).toMatchObject({ numRows: 10, numColumns: 20, numBlockTypes: 5, modeId: 'timed' });
  });

  it('gives Sandbox the board chosen, and goes back to the menu without one', () => {
    start('Sandbox');
    button('← Back').click();
    expect(root.querySelector<HTMLElement>('.start')?.hidden).toBe(false);

    start('Sandbox');
    const choose = (id: string, value: string): void => { (root.querySelector(id) as HTMLInputElement).value = value; };
    choose('#sandbox-rows', '8');
    choose('#sandbox-columns', '12');
    choose('#sandbox-block-types', '6');
    button('Start Game').click();
    button('Home').click();
    expect(readSave()?.settings).toMatchObject({ numRows: 8, numColumns: 12, numBlockTypes: 6, modeId: 'sandbox' });
    expect(menuButton('Resume').closest<HTMLElement>('.start')?.hidden).toBe(false);
  });

  it('shows a mode\'s high scores from the menu, with the public ones if the page has them', async () => {
    localStorage.setItem('b4g_highscores_v1', JSON.stringify({ timed: [{ score: 4321, elapsedSeconds: 60, rows: 10, columns: 20, playedAt: 1 }] }));
    const top = vi.fn(async () => ({ week: [], all: [{ initials: 'GMA', score: 9876 }] }));
    Object.assign(root.host, { scores: { start: vi.fn(), top, submit: vi.fn() } });

    button('Timed').click();
    button('High Scores').click();
    await vi.waitFor(() => { expect(root.querySelector('.sub')?.textContent).toContain('GMA'); });
    expect(top).toHaveBeenCalledWith('timed');
    const panel = root.querySelector('.sub') as HTMLElement;
    expect(panel.textContent).toContain('Timed');
    button('Mine').click();
    expect(panel.textContent).toContain('4321');

    button('Back').click();
    expect(panel.isConnected).toBe(false);
  });

  it('applies the toolbar\'s settings at once and remembers them', () => {
    start('Classic');
    expect(spies.applySettings).toHaveBeenLastCalledWith(true, true);
    button('🎵').click();
    expect(spies.applySettings).toHaveBeenLastCalledWith(false, true);
    button('🔊').click();
    expect(spies.applySettings).toHaveBeenLastCalledWith(false, false);
    const style = root.querySelector('#block-style') as HTMLSelectElement;
    style.value = 'Neon';
    style.dispatchEvent(new Event('input'));
    button('Home').click();

    const element = document.createElement('blocks-4-gina');
    document.body.replaceChildren(element);
    root = element.shadowRoot as ShadowRoot;
    expect(button('🎵').classList.contains('active')).toBe(false);
    expect(button('🔊').classList.contains('active')).toBe(false);
    expect((root.querySelector('#block-style') as HTMLSelectElement).value).toBe('Neon');
  });

  it('hides its own toggle for a volume the page sets, until the page stops setting it', () => {
    root.host.setAttribute('music-volume', '3');
    expect(spies.hostVolume.get('music')).toBe(1);
    expect(button('🎵').style.display).toBe('none');
    expect(button('🔊').style.display).toBe('');

    root.host.setAttribute('effects-volume', '0');
    expect(spies.hostVolume.get('effects')).toBe(0);
    expect(button('🔊').style.display).toBe('none');

    root.host.setAttribute('music-volume', 'loud');
    root.host.removeAttribute('effects-volume');
    expect(button('🎵').style.display).toBe('');
    expect(button('🔊').style.display).toBe('');
  });

  it('shows the byline the page sets, also when put back', () => {
    const byline = (): string | null | undefined => root.querySelector('.byline')?.textContent;
    expect(byline()).toBe('');
    root.host.setAttribute('byline', 'by Us');
    expect(byline()).toBe('by Us');

    const element = root.host;
    element.remove();
    document.body.appendChild(element);
    expect(byline()).toBe('by Us');
  });

  it('resumes an existing version 2 save with its own setup', () => {
    localStorage.setItem('b4g', JSON.stringify(V2_SANDBOX_SAVE));
    const element = document.createElement('blocks-4-gina');
    document.body.replaceChildren(element);
    root = element.shadowRoot as ShadowRoot;

    button('Resume').click();
    button('Home').click();

    const save = readSave();
    expect(save?.settings).toEqual(V2_SANDBOX_SAVE.settings);
    expect(save?.state).toMatchObject({ ...V2_SANDBOX_SAVE.state, serializedGameDuration: expect.any(Number) });
  });

  it('saves and stops when removed from the page, and offers to resume when put back', () => {
    const element = root.host;
    start('Classic');
    element.remove();
    expect(readSave()?.settings.modeId).toBe('classic');

    const setItem = vi.spyOn(localStorage, 'setItem');
    window.dispatchEvent(new Event('pagehide'));
    expect(setItem).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    setItem.mockRestore();

    document.body.appendChild(element);
    expect(root.querySelectorAll('canvas')).toHaveLength(2); // the game, and what moves behind the start screen
    button('Resume').click();
    button('Home').click();
    expect(readSave()?.settings.modeId).toBe('classic');
  });

  it('waits on a pause screen after the page was hidden, for Resume, Escape or Home', () => {
    const dialog = root.querySelector('dialog') as HTMLDialogElement;
    const hide = (): void => {
      window.dispatchEvent(new Event('pagehide'));
      vi.advanceTimersByTime(500); // until a click is meant for it
    };
    start('Classic');
    hide();
    expect(dialog.open).toBe(true);
    expect((canvas().parentElement as HTMLElement).inert).toBe(true);
    button('Resume').click();
    expect(dialog.open).toBe(false);
    expect((canvas().parentElement as HTMLElement).inert).toBe(false);

    hide();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(dialog.open).toBe(false);

    hide();
    Array.from(dialog.querySelectorAll('button')).find((el) => el.textContent === 'Home')?.click();
    expect(dialog.open).toBe(false);
    expect(root.querySelector<HTMLElement>('.start')?.hidden).toBe(false);
    window.dispatchEvent(new Event('pagehide'));
    expect(dialog.open).toBe(false);
  });

  it('stops following the window when removed from the page', () => {
    const added = vi.spyOn(window, 'addEventListener');
    const element = document.createElement('blocks-4-gina');
    document.body.appendChild(element);
    const signals = added.mock.calls.map(([, , options]) => (options as AddEventListenerOptions).signal);
    added.mockRestore();
    expect(signals).toHaveLength(1);

    element.remove();
    expect(signals[0]?.aborted).toBe(true);
  });

  it('keeps its styles when another game is added to the page', () => {
    const other = document.createElement('blocks-4-gina');
    document.body.appendChild(other);

    expect(root.querySelectorAll('style')).toHaveLength(1);
    expect(other.shadowRoot?.querySelectorAll('style')).toHaveLength(1);
  });

  it('keeps hidden palette colours when a visible one changes', () => {
    start('Classic');
    const input = root.querySelector('input[type=color]') as HTMLInputElement;
    input.value = '#123456';
    input.dispatchEvent(new Event('input'));

    const colors = JSON.parse(localStorage.getItem('b4g_prefs_v1') ?? '{}').blockColors;
    expect(colors).toHaveLength(10);
    expect(colors[0]).toBe('#123456');
    button('Home').click();
  });
});
