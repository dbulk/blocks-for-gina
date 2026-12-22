// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import UserPreferences from '@/core/userpreferences';
import LocalHighScores, { LocalSandboxBest } from '@/persistence/highscores';
import SessionStorage from '@/persistence/sessionstorage';
import { createState } from '../fixtures/state';

const SETTINGS = { numColumns: 2, numRows: 2, numBlockTypes: 2, clusterStrength: 0, modeId: 'classic' };
const ENTRY = { score: 50, elapsedSeconds: 10, rows: 10, columns: 20, playedAt: 1 };

const refuse = (): never => { throw new DOMException('refused', 'SecurityError'); };

// A browser either throws on reading window.localStorage itself or, when it's full, on writing to it
const BLOCKED: Array<[string, PropertyDescriptor]> = [
  ['blocked', { get: refuse }],
  ['full', { value: { getItem: () => null, setItem: refuse, removeItem: refuse } }]
];

describe.each(BLOCKED)('when storage is %s', (_name, descriptor) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const block = (): void => { Object.defineProperty(globalThis, 'localStorage', { ...descriptor, configurable: true }); };

  afterEach(() => {
    if (original === undefined) Reflect.deleteProperty(globalThis, 'localStorage');
    else Object.defineProperty(globalThis, 'localStorage', original);
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it('uses the default settings and still changes them', () => {
    block();
    const prefs = new UserPreferences();
    expect(prefs.isMusicEnabled).toBe(true);
    prefs.isMusicEnabled = false;
    expect(() => prefs.save()).not.toThrow();
    expect(prefs.isMusicEnabled).toBe(false);
  });

  it('has no saved game', () => {
    block();
    const session = new SessionStorage();
    expect(() => session.save(createState([[1, 1], [1, 1]]), SETTINGS)).not.toThrow();
    expect(session.hasSavedGame()).toBe(false);
    expect(() => session.clear()).not.toThrow();
  });

  it('still ranks the game just played', () => {
    block();
    expect(new LocalHighScores().record(ENTRY)).toEqual({ rank: 1, topEntries: [ENTRY] });
    expect(new LocalSandboxBest().record(ENTRY)).toEqual({ bestEntry: ENTRY, isNewBest: true });
  });

  it('starts the game, leaves it and starts another', async () => {
    block();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      new Proxy({}, { get: () => () => ({ addColorStop: () => {} }), set: () => true }) as never
    );
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue();
    const uncaught = vi.fn((event: ErrorEvent) => { event.preventDefault(); });
    window.addEventListener('error', uncaught);

    await import('@/bootstrap/blocks-4-gina');
    const element = document.createElement('blocks-4-gina');
    document.body.replaceChildren(element);
    const click = (text: string): void => {
      const button = Array.from(element.shadowRoot?.querySelectorAll('button') ?? []).find((el) => el.textContent === text);
      if (button === undefined) throw new Error(`no button: ${text}`);
      button.click();
    };
    for (const mode of ['Classic', 'Timed']) {
      click(mode);
      click('New Game');
      click('Home');
    }

    window.removeEventListener('error', uncaught);
    expect(uncaught).not.toHaveBeenCalled();
  });
});
