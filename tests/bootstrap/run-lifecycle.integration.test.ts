// @vitest-environment jsdom

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { dispatchPointerUp } from '../fixtures/gamerun';
import * as randomness from '@/core/random';

// Uses the real page and game run; only canvas drawing and audio are faked.
const spies = vi.hoisted(() => ({ audioCreated: 0, sound: vi.fn(), pauseMusic: vi.fn() }));

vi.mock('@/audio/audiocontroller', () => ({
  default: class {
    constructor () { spies.audioCreated++; }
    applySettings (): void {}
    setHostVolume (): void {}
    hasHostVolume (): boolean { return false; }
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

  const button = (text: string): HTMLButtonElement => {
    const match = Array.from(root.querySelectorAll('button')).find((el) => el.textContent === text);
    if (match === undefined) throw new Error(`no button: ${text}`);
    return match;
  };
  const start = (mode: string): void => {
    button(mode).click();
    button('New Game').click();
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
    localStorage.clear();
    spies.audioCreated = 0;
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

  it('resumes an existing version 2 save with its own setup', () => {
    localStorage.setItem('b4g', JSON.stringify(V2_SANDBOX_SAVE));
    const element = document.createElement('blocks-4-gina');
    document.body.replaceChildren(element);
    root = element.shadowRoot as ShadowRoot;

    button('Resume Sandbox').click();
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
    expect(root.querySelectorAll('canvas')).toHaveLength(1);
    button('Resume Classic').click();
    button('Home').click();
    expect(readSave()?.settings.modeId).toBe('classic');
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
