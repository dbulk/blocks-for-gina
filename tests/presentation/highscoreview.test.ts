// @vitest-environment jsdom

import { beforeAll, describe, expect, it, vi } from 'vitest';
import HighScoreView from '@/presentation/highscoreview';
import type { Scores, Tables } from '@/persistence/publicscores';

const EMPTY: Tables = { week: [], all: [] };
const MINE = [{ score: 900, elapsedSeconds: 65, rows: 10, columns: 20, playedAt: 0 }];

const service = (overrides: Partial<Scores> = {}): Scores => ({
  start: vi.fn(),
  top: vi.fn(async () => EMPTY),
  submit: vi.fn(async (_board: string, initials: string, score: number) => ({ week: [{ initials, score }], all: [{ initials, score }] })),
  ...overrides
});

const make = (): HighScoreView => new HighScoreView({ mine: MINE, place: 0, board: 'sprint' });

const enter = (view: HighScoreView, initials: string): void => {
  const input = view.element.querySelector('input') as HTMLInputElement;
  input.value = initials;
  input.dispatchEvent(new Event('input'));
  view.element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
};

const settle = (): Promise<void> => new Promise((resolve) => { setTimeout(resolve, 0); });

describe('HighScoreView', () => {
  beforeAll(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
  });

  it('shows only the player\'s own without a service', () => {
    const view = make();

    expect(view.element.textContent).toContain('900');
    expect((view.element.querySelector('.high-scores-tabs') as HTMLElement).hidden).toBe(true);
  });

  it('asks for initials and adds a score that makes a table', async () => {
    const scores = service();
    const view = make();
    await view.connect(scores, 900);
    enter(view, 'ab1c');
    await settle();

    expect(scores.top).toHaveBeenCalledWith('sprint');
    expect(scores.submit).toHaveBeenCalledWith('sprint', 'ABC', 900);
    expect(view.element.querySelector('form')).toBeNull();
    expect(view.element.querySelector('li.new')?.textContent).toBe('ABC900');
  });

  it('does not ask when the score makes neither table', async () => {
    const full = Array.from({ length: 10 }, () => ({ initials: 'ZZZ', score: 5000 }));
    const view = make();
    await view.connect(service({ top: async () => ({ week: full, all: full }) }), 900);

    expect(view.element.querySelector('form')).toBeNull();
  });

  it('asks again for initials the service turns down', async () => {
    const refusal = Object.assign(new Error('no'), { name: 'InitialsError' });
    const view = make();
    await view.connect(service({ submit: async () => { throw refusal; } }), 900);
    enter(view, 'BAD');
    await settle();

    expect(view.element.querySelector('form')).not.toBeNull();
    expect(view.element.textContent).toContain('Try others');
  });

  it('keeps to the player\'s own when the service fails', async () => {
    const view = make();
    await view.connect(service({ top: async () => { throw new Error('down'); } }), 900);

    expect(view.element.textContent).toContain('can’t be reached');
    expect(view.element.textContent).toContain('900');
  });
});
