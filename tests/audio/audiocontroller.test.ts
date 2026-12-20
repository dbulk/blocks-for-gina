import { beforeEach, describe, expect, it, vi } from 'vitest';
import AudioController from '@/audio/audiocontroller';

const players: Array<{ volume: number, muted: boolean }> = [];

describe('AudioController', () => {
  beforeEach(() => {
    players.length = 0;
    vi.stubGlobal('Audio', class {
      volume = 1;
      muted = false;
      constructor () { players.push(this); }
    });
  });

  it('sets the volume of music and effects together', () => {
    const audio = new AudioController('pop', 'music');
    audio.setVolume(0.25);
    expect(players).toMatchObject([{ volume: 0.25, muted: false }, { volume: 0.25, muted: false }]);
    audio.setVolume(0);
    expect(players).toMatchObject([{ muted: true }, { muted: true }]);
  });
});
