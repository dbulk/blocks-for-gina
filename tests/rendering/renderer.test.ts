// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import GameState from '@/core/gamestate';
import Renderer from '@/rendering/renderer';
import { createState } from '../fixtures/state';
import { seeded } from '@/core/random';
import { BLOCK_STYLES } from '@/core/blockstyle';
import { STANDARD_RUN_SETUP } from '@/core/standardboard';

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

  it.each(BLOCK_STYLES)('draws %s blocks', (blockStyle) => {
    const drawImage = vi.fn();
    const gradient = { addColorStop: (_at: number, color: string) => { expect(color).toMatch(/^(#[0-9a-f]{6}|rgba\(.*\))$/i); } };
    const fillRect = vi.fn();
    const ctx = { createLinearGradient: () => gradient, createRadialGradient: () => gradient, drawImage, clearRect: () => {}, fillRect };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never);
    const state = new GameState(seeded(1));
    state.deserialize(createState([[0, 1]]));
    // the lightest and darkest colors, where shading could run out of range
    const renderer = new Renderer(document.createElement('canvas'), { blockStyle, blockColors: ['#ffffff', '#000000'] } as never);
    renderer.setRun(state, { numRows: 1, numColumns: 2, numBlockTypes: 2, clusterStrength: 0 });

    renderer.renderBlocks();
    expect(drawImage).toHaveBeenCalledTimes(2);
    expect(fillRect).toHaveBeenCalled();
  });
});

describe('Renderer layout', () => {
  const layOut = (width: number, height: number): { renderer: Renderer, canvas: HTMLCanvasElement } => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const canvas = document.createElement('canvas');
    const renderer = new Renderer(canvas, {} as never);
    renderer.setRun(new GameState(seeded(1)), STANDARD_RUN_SETUP);
    renderer.adjustCanvasSize({ width, height });
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({ left: 10, top: 20 } as DOMRect);
    return { renderer, canvas };
  };

  // 4 pixels of the width are the border
  it.each([
    ['width', 1004, 900, 1000, 500],
    ['height', 1004, 300, 600, 300]
  ])('fills the %s and keeps blocks square', (_side, width, height, canvasWidth, canvasHeight) => {
    const { canvas } = layOut(width, height);
    expect([canvas.width, canvas.height]).toEqual([canvasWidth, canvasHeight]);
  });

  it('finds the block at a point on the page', () => {
    const { renderer } = layOut(1004, 900); // blocks of 50
    expect(renderer.getGridIndicesFromClientPosition(10, 20)).toEqual({ row: 0, col: 0 });
    expect(renderer.getGridIndicesFromClientPosition(10 + 149, 20 + 151)).toEqual({ row: 3, col: 2 });
    expect(renderer.getGridIndicesFromClientPosition(5, 20)).toEqual({ row: 0, col: -1 });
  });
});
