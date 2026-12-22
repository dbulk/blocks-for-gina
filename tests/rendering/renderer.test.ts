// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import GameState from '@/core/gamestate';
import Renderer from '@/rendering/renderer';
import { createState } from '../fixtures/state';
import { seeded } from '@/core/random';

afterEach(() => { vi.restoreAllMocks(); });

describe('Renderer tiles', () => {
  it('draws each block type once until the style or colors change', () => {
    const createLinearGradient = vi.fn(() => ({ addColorStop: () => {} }));
    const drawImage = vi.fn();
    const ctx = { createLinearGradient, drawImage, clearRect: () => {}, fillRect: () => {} };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never);
    const prefs = { blockStyle: 'Classic', blockColors: ['#111111', '#222222', '#333333'] };
    const state = new GameState(seeded(1));
    state.deserialize(createState([[0, 1], [0, 2]]));
    const renderer = new Renderer(document.createElement('canvas'), prefs as never);
    renderer.setRun(state, { numRows: 2, numColumns: 2, numBlockTypes: 3, clusterStrength: 0 });

    renderer.renderBlocks();
    renderer.renderBlocks();
    expect(createLinearGradient).toHaveBeenCalledTimes(3);
    expect(drawImage).toHaveBeenCalledTimes(8);

    renderer.renderPreview([{ row: 0, col: 0 }, { row: 1, col: 0 }]);
    expect(createLinearGradient).toHaveBeenCalledTimes(4);

    prefs.blockColors = ['#444444', '#222222', '#333333'];
    renderer.renderBlocks();
    expect(createLinearGradient).toHaveBeenCalledTimes(7);
  });
});
