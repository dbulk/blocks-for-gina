import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AudioController from '@/audio/audiocontroller';

class FakeNode {
  target: unknown;
  connect (target: unknown): unknown {
    this.target = target;
    return target;
  }
}

class FakeGain extends FakeNode {
  gain: { value: number };
  constructor (_context: unknown, options: { gain: number }) {
    super();
    this.gain = { value: options.gain };
  }
}

class FakePop extends FakeNode {
  start = vi.fn();
  stop = vi.fn();
  constructor () {
    super();
    pops.push(this);
  }
}

class FakeMusicSource extends FakeNode {
  constructor () {
    super();
    musicSources.push(this);
  }
}

class FakeContext {
  state = 'suspended';
  destination = {};
  decodeAudioData = async (): Promise<object> => ({});
  constructor () { contexts.push(this); }
  async resume (): Promise<void> { this.state = 'running'; }
  async close (): Promise<void> { this.state = 'closed'; }
}

class FakeAudio {
  playing = false;
  constructor () { players.push(this); }
  async play (): Promise<void> { this.playing = true; }
  pause (): void { this.playing = false; }
}

let contexts: FakeContext[];
let pops: FakePop[];
let players: FakeAudio[];
let musicSources: FakeMusicSource[];

const musicVolume = (): number => (musicSources[0].target as FakeGain).gain.value;
const popVolume = (): number => (pops[pops.length - 1].target as FakeGain).gain.value;

/** Waits for the pop to load */
const loaded = async (): Promise<void> => { await new Promise((resolve) => { setTimeout(resolve); }); };

describe('AudioController', () => {
  beforeEach(() => {
    contexts = [];
    pops = [];
    players = [];
    musicSources = [];
    vi.stubGlobal('Audio', FakeAudio);
    vi.stubGlobal('AudioContext', FakeContext);
    vi.stubGlobal('GainNode', FakeGain);
    vi.stubGlobal('AudioBufferSourceNode', FakePop);
    vi.stubGlobal('MediaElementAudioSourceNode', FakeMusicSource);
    vi.stubGlobal('fetch', async () => ({ arrayBuffer: async () => new ArrayBuffer(0) }));
  });

  afterEach(() => { vi.unstubAllGlobals(); });

  it('follows the player toggles until the page sets a volume', async () => {
    const audio = new AudioController('pop', 'music');
    audio.applySettings(true, false);
    await loaded();
    audio.playSoundEffect();
    expect(pops).toHaveLength(0);
    expect(players[0].playing).toBe(true);
    expect(musicVolume()).toBe(1);

    audio.setHostVolume('effects', 0.25);
    audio.playSoundEffect();
    expect(pops[0].start).toHaveBeenCalledOnce();
    expect(popVolume()).toBe(0.25);
  });

  it('sets music and effects apart, and stops the music at 0', async () => {
    const audio = new AudioController('pop', 'music');
    audio.applySettings(true, true);
    await loaded();
    audio.setHostVolume('music', 0);
    expect(players[0].playing).toBe(false);
    audio.playSoundEffect();
    expect(popVolume()).toBe(1);

    audio.setHostVolume('music', 0.5);
    expect(players[0].playing).toBe(true);
    expect(musicVolume()).toBe(0.5);
  });

  it('hands a channel back to the toggle', () => {
    const audio = new AudioController('pop', 'music');
    audio.applySettings(false, true);
    audio.setHostVolume('music', 1);
    expect(players[0].playing).toBe(true);
    audio.setHostVolume('music', undefined);
    expect(players[0].playing).toBe(false);
    expect(audio.hasHostVolume('music')).toBe(false);
  });

  it('plays no music outside a run', () => {
    const audio = new AudioController('pop', 'music');
    audio.setHostVolume('music', 1);
    expect(players[0].playing).toBe(false);
    audio.applySettings(true, true);
    audio.pauseMusic();
    expect(players[0].playing).toBe(false);
  });

  it('waits for a run to open the sound, then keeps it for later runs', () => {
    const audio = new AudioController('pop', 'music');
    audio.setHostVolume('effects', 0.5);
    expect(contexts).toHaveLength(0);
    audio.applySettings(true, true);
    audio.pauseMusic();
    audio.applySettings(true, true);
    expect(contexts).toHaveLength(1);
  });

  it('closes when the game leaves the page, and stays closed until another run', async () => {
    const audio = new AudioController('pop', 'music');
    audio.applySettings(true, true);
    await loaded();
    audio.close();
    expect(contexts[0].state).toBe('closed');
    expect(players[0].playing).toBe(false);

    audio.playSoundEffect();
    audio.setHostVolume('music', 1);
    expect(contexts).toHaveLength(1);
    expect(pops).toHaveLength(0);

    audio.applySettings(true, true);
    expect(contexts[1].state).toBe('running');
    expect(players.map(({ playing }) => playing)).toEqual([false, true]);
  });

  it('starts again on a pop after the browser stops the sound', async () => {
    const audio = new AudioController('pop', 'music');
    audio.applySettings(true, true);
    await loaded();
    contexts[0].state = 'interrupted';
    players[0].playing = false;
    audio.playSoundEffect();
    expect(contexts[0].state).toBe('running');
    expect(players[0].playing).toBe(true);
  });

  it('plays one pop at a time', async () => {
    const audio = new AudioController('pop', 'music');
    audio.applySettings(true, true);
    await loaded();
    audio.playSoundEffect();
    audio.playSoundEffect();
    expect(pops[0].stop).toHaveBeenCalledOnce();
    expect(pops[1].stop).not.toHaveBeenCalled();
  });

  it('stays quiet when the pop fails to load', async () => {
    vi.stubGlobal('fetch', async () => { throw new Error('offline'); });
    const audio = new AudioController('pop', 'music');
    audio.applySettings(true, true);
    await loaded();
    expect(() => { audio.playSoundEffect(); }).not.toThrow();
    expect(pops).toHaveLength(0);
  });

  it('lets the game start without Web Audio', () => {
    vi.stubGlobal('AudioContext', undefined);
    const audio = new AudioController('pop', 'music');
    expect(() => {
      audio.applySettings(true, true);
      audio.playSoundEffect();
      audio.pauseMusic();
    }).not.toThrow();
  });
});
