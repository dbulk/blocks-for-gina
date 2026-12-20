import { beforeEach, describe, expect, it, vi } from 'vitest';
import AudioController from '@/audio/audiocontroller';

interface Player { volume: number, muted: boolean, playing: boolean, play: () => Promise<void>, pause: () => void }
const players: Player[] = [];

describe('AudioController', () => {
  beforeEach(() => {
    players.length = 0;
    vi.stubGlobal('Audio', class {
      volume = 1;
      muted = false;
      playing = false;
      constructor () { players.push(this); }
      async play (): Promise<void> { this.playing = true; }
      pause (): void { this.playing = false; }
    });
  });

  it('follows the player toggles until the page sets a volume', () => {
    const audio = new AudioController('pop', 'music');
    const [effects, music] = players;
    audio.applySettings(true, false);
    expect(effects).toMatchObject({ muted: true });
    expect(music).toMatchObject({ volume: 1, playing: true });

    audio.setHostVolume('effects', 0.25);
    expect(effects).toMatchObject({ volume: 0.25, muted: false });
  });

  it('sets music and effects apart, and stops the music at 0', () => {
    const audio = new AudioController('pop', 'music');
    const [effects, music] = players;
    audio.applySettings(true, true);
    audio.setHostVolume('music', 0);
    expect(music).toMatchObject({ muted: true, playing: false });
    expect(effects).toMatchObject({ volume: 1, muted: false });

    audio.setHostVolume('music', 0.5);
    expect(music).toMatchObject({ volume: 0.5, playing: true });
  });

  it('hands a channel back to the toggle', () => {
    const audio = new AudioController('pop', 'music');
    audio.applySettings(false, true);
    audio.setHostVolume('music', 1);
    expect(players[1].playing).toBe(true);
    audio.setHostVolume('music', undefined);
    expect(players[1].playing).toBe(false);
    expect(audio.hasHostVolume('music')).toBe(false);
  });

  it('plays no music outside a run', () => {
    const audio = new AudioController('pop', 'music');
    audio.setHostVolume('music', 1);
    expect(players[1].playing).toBe(false);
    audio.applySettings(true, true);
    audio.pauseMusic();
    expect(players[1].playing).toBe(false);
  });
});
