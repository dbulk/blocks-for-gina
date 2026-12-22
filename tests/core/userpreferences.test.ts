import { beforeEach, describe, expect, it } from 'vitest';
import UserPreferences from '@/core/userpreferences';
import { stubLocalStorage } from '../fixtures/storage';

const KEY = 'b4g_prefs_v1';

describe('UserPreferences', () => {
  beforeEach(stubLocalStorage);

  it('remembers what was saved', () => {
    const prefs = new UserPreferences();
    prefs.isMusicEnabled = false;
    prefs.blockStyle = 'Neon';
    prefs.blockColors[0] = '#123456';
    prefs.save();

    expect(new UserPreferences()).toEqual(prefs);
  });

  it('fills in the colors missing from an older, shorter palette', () => {
    const stored = { isMusicEnabled: true, isSoundEnabled: true, blockStyle: 'Flat', blockColors: ['#111111', '#222222'] };
    localStorage.setItem(KEY, JSON.stringify(stored));

    const { blockColors } = new UserPreferences();
    expect(blockColors).toHaveLength(10);
    expect(blockColors.slice(0, 2)).toEqual(stored.blockColors);
    expect(blockColors.every((color) => /^#[0-9a-f]{6}$/i.test(color))).toBe(true);
  });

  it.each([
    ['not JSON', '{'],
    ['an unknown block style', JSON.stringify({ isMusicEnabled: false, isSoundEnabled: true, blockStyle: 'Plaid', blockColors: [] })],
    ['missing fields', JSON.stringify({ isMusicEnabled: false })]
  ])('uses the defaults when what is stored has %s', (_what, stored) => {
    localStorage.setItem(KEY, stored);
    const prefs = new UserPreferences();
    expect(prefs.isMusicEnabled).toBe(true);
    expect(prefs.blockStyle).toBe('Classic');
    expect(prefs.blockColors).toHaveLength(10);
  });
});
