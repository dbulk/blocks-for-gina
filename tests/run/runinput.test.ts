// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest';
import GameState from '@/core/gamestate';
import { seeded } from '@/core/random';
import attachRunInput from '@/run/runinput';
import { createState } from '../fixtures/state';

const setup = () => {
  const canvas = document.createElement('canvas');
  const gameState = new GameState(seeded(1));
  gameState.deserialize(createState([[1, 2], [1, 2]]));
  const selectedOnPop: number[] = [];
  const onPop = vi.fn(() => { selectedOnPop.push(gameState.getNumBlocksToPop()); });
  const teardown = new AbortController();
  const renderer = { getGridIndicesFromClientPosition: (x: number, y: number) => ({ row: y, col: x }) };
  attachRunInput({ canvas, renderer: renderer as never, gameState, onPop, signal: teardown.signal });
  const send = (type: string, pointerType: string, col = 0, row = 0): void => {
    canvas.dispatchEvent(Object.assign(new Event(type), { pointerType, button: 0, clientX: col, clientY: row }));
  };
  return { gameState, onPop, selectedOnPop, send, teardown };
};

describe('run input', () => {
  it('previews the cluster under the mouse until it leaves', () => {
    const { gameState, send, onPop } = setup();
    send('pointermove', 'mouse', 1, 1);
    expect(gameState.popList).toHaveLength(2);
    expect(gameState.popList[0].col).toBe(1);

    send('pointerleave', 'mouse');
    expect(gameState.popList).toEqual([]);
    expect(onPop).not.toHaveBeenCalled();
  });

  it('ignores a finger moving, and pops the cluster where it lifts', () => {
    const { gameState, send, selectedOnPop } = setup();
    send('pointermove', 'touch');
    expect(gameState.popList).toEqual([]);

    send('pointerup', 'touch');
    expect(selectedOnPop).toEqual([2]);
  });

  it('keeps no selection under a lifted finger once the blocks fall', () => {
    const popAndFall = (pointerType: string): number => {
      const { gameState, send, onPop } = setup();
      onPop.mockImplementation(() => { gameState.doPop(); });
      send('pointerup', pointerType);
      gameState.updateBlocks();
      return gameState.getNumBlocksToPop();
    };
    expect(popAndFall('mouse')).toBe(2);
    expect(popAndFall('touch')).toBe(0);
  });

  it('stops with its run', () => {
    const { send, onPop, teardown } = setup();
    teardown.abort();
    send('pointerup', 'mouse');
    expect(onPop).not.toHaveBeenCalled();
  });
});
