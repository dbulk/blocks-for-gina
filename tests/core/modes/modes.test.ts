import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAME_MODES, getMode } from '@/core/modes';
import canonicalModeId from '@/core/modes/modeid';
import { createState } from '../../fixtures/state';

const makeState = (seconds: number, moves: number, strikes: number = 0): never => ({
  getPlayedDurationSeconds: () => seconds,
  getTotalMoves: () => moves,
  modeState: { precisionStrikes: strikes }
}) as never;

describe('mode definitions', () => {
  it('lists unique, implemented modes in menu order', () => {
    const ids = GAME_MODES.map((mode) => mode.id);
    expect(ids).toEqual(['classic', 'timed', 'sprint', 'antigravity', 'cascade', 'precision', 'infinite', 'sandbox']);
    expect(GAME_MODES.every((mode) => mode.implemented && mode.name !== '' && mode.description !== '')).toBe(true);
  });

  it('marks only the differing modes as special', () => {
    const idsWhere = (test: (mode: typeof GAME_MODES[number]) => boolean): string[] => GAME_MODES.filter(test).map((mode) => mode.id);
    expect(idsWhere((mode) => !mode.competitive)).toEqual(['infinite', 'sandbox']);
    expect(idsWhere((mode) => mode.setup === 'custom')).toEqual(['sandbox']);
    expect(idsWhere((mode) => mode.gravity === 'up')).toEqual(['antigravity']);
  });

  it('has a public board for every competitive mode', () => {
    const { boards } = JSON.parse(readFileSync('public/scores.json', 'utf8')) as { boards: object };
    expect(Object.keys(boards)).toEqual(GAME_MODES.filter((mode) => mode.competitive).map((mode) => mode.id));
  });

  it('follows renamed ids and plays unknown ones as Classic', () => {
    expect(canonicalModeId(' arcade ')).toBe('classic');
    expect(getMode('zen').id).toBe('infinite');
    expect(getMode('no-such-mode').id).toBe('classic');
  });

  it('ends classic when no moves remain', () => {
    expect(getMode('classic').isOver(makeState(0, 0), false)).toBe(true);
    expect(getMode('classic').isOver(makeState(0, 0), true)).toBe(false);
  });

  it('ends timed at the time limit or without moves', () => {
    const { isOver } = getMode('timed');
    expect(isOver(makeState(59, 0), true)).toBe(false);
    expect(isOver(makeState(60, 0), true)).toBe(true);
    expect(isOver(makeState(5, 0), false)).toBe(true);
  });

  it('ends sprint when the move budget is used', () => {
    expect(getMode('sprint').isOver(makeState(0, 9), true)).toBe(false);
    expect(getMode('sprint').isOver(makeState(0, 10), true)).toBe(true);
  });

  it('ends precision at three strikes', () => {
    expect(getMode('precision').isOver(makeState(0, 0, 2), true)).toBe(false);
    expect(getMode('precision').isOver(makeState(0, 0, 3), true)).toBe(true);
  });

  it('never ends infinite', () => {
    expect(getMode('infinite').isOver(makeState(9999, 999), false)).toBe(false);
  });

  it('offers a timed save for resume only with time and moves left', () => {
    const { isResumable } = getMode('timed');
    expect(isResumable(createState([[1, 2], [1, 3]], { serializedGameDuration: 59999 }))).toBe(true);
    expect(isResumable(createState([[1, 2], [1, 3]], { serializedGameDuration: 60000 }))).toBe(false);
    expect(isResumable(createState([[1, 2], [3, 1]]))).toBe(false);
    expect(isResumable(createState([[null, null], [1, 2]]))).toBe(false);
  });

  it('describes summaries per mode', () => {
    expect(getMode('classic').summary).toMatchObject({ title: 'Game Over', hideBlocksRemaining: false });
    expect(getMode('classic').summary.formatMoves(7)).toBe('7');
    expect(getMode('timed').summary).toMatchObject({ title: 'Time\'s Up!', hideBlocksRemaining: true });
    expect(getMode('sprint').summary.title).toBe('Sprint Complete!');
    expect(getMode('sprint').summary.formatMoves(7)).toBe('7/10');
  });
});
