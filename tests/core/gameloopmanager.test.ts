// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import GameLoopManager from '@/core/gameloopmanager';

describe('GameLoopManager', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('ticks every frame until stopped', () => {
    const loop = new GameLoopManager();
    const tick = vi.fn();
    loop.start(tick);
    vi.advanceTimersToNextFrame();
    vi.advanceTimersToNextFrame();
    loop.stop();
    vi.advanceTimersToNextFrame();
    expect(tick).toHaveBeenCalledTimes(2);
  });

  it('stays stopped when stop is called from inside a tick', () => {
    const loop = new GameLoopManager();
    const tick = vi.fn(() => { loop.stop(); });
    loop.start(tick);
    vi.advanceTimersToNextFrame();
    vi.advanceTimersToNextFrame();
    expect(tick).toHaveBeenCalledOnce();
  });
});
