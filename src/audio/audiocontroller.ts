type Channel = 'effects' | 'music';

/** What can only be made once the player has clicked something */
interface Output {
  context: AudioContext
  gains: Record<Channel, GainNode>
}

/**
 * Plays the pop and the music. The player's music and sound toggles decide, until the page around
 * the game sets a channel's volume, which then takes over for that channel.
 *
 * Both go through Web Audio, as iOS ignores the volume of an audio element. The music is still
 * streamed by an element, because it would take over 100 MB of memory decoded.
 */
class AudioController {
  private music: HTMLAudioElement;
  private output: Output | undefined;
  private popBuffer: AudioBuffer | undefined;
  private lastPop: AudioBufferSourceNode | undefined;
  private soundEnabled: boolean = true;
  private musicEnabled: boolean = true;
  private inRun: boolean = false;
  private readonly hostVolumes: Partial<Record<Channel, number>> = {};

  constructor (private readonly soundEffectSrc: string, private readonly musicSrc: string) {
    this.music = this.createMusic('auto');
  }

  /** From 0 to 1, or undefined to hand the channel back to the player's toggle */
  setHostVolume (channel: Channel, volume: number | undefined): void {
    this.hostVolumes[channel] = volume;
    this.update();
  }

  hasHostVolume (channel: Channel): boolean {
    return this.hostVolumes[channel] !== undefined;
  }

  pauseMusic (): void {
    this.inRun = false;
    this.update();
  }

  /** Stops everything and lets go of the browser's audio, for when the game leaves the page. The next run starts it again. */
  close (): void {
    if (this.output === undefined) {
      return;
    }
    this.pauseMusic();
    this.output.context.close().catch(() => { });
    this.output = undefined;
    this.music = this.createMusic('none'); // the old one can't be played through another context
  }

  /**
   * Called as a run starts and when a toggle changes, so the music plays while a run is on.
   * Browsers only allow sound after a click, so the first call must come from one.
   */
  applySettings (isMusicEnabled: boolean, isSoundEnabled: boolean): void {
    this.musicEnabled = isMusicEnabled;
    this.soundEnabled = isSoundEnabled;
    this.inRun = true;
    try {
      this.output ??= this.createOutput();
    } catch { /* No Web Audio here, so the game plays silently */ }
    this.update();
  }

  playSoundEffect (): void {
    this.update(); // a pop is usually a click, so a chance to start anything the browser held back
    if (this.output === undefined || this.popBuffer === undefined || this.volume('effects') === 0) {
      return;
    }

    // One at a time, so pops don't add up in volume or pile up while the browser holds sound back
    this.lastPop?.stop();
    this.lastPop = new AudioBufferSourceNode(this.output.context, { buffer: this.popBuffer });
    this.lastPop.connect(this.output.gains.effects);
    this.lastPop.start();
  }

  private createMusic (preload: 'auto' | 'none'): HTMLAudioElement {
    const music = new Audio();
    music.preload = preload;
    music.crossOrigin = 'anonymous'; // Web Audio silences files from another site without it
    music.src = this.musicSrc;
    music.loop = true;
    return music;
  }

  private createOutput (): Output {
    const context = new AudioContext();
    const createGain = (channel: Channel): GainNode => {
      const gain = new GainNode(context, { gain: this.volume(channel) });
      gain.connect(context.destination);
      return gain;
    };
    const gains = { effects: createGain('effects'), music: createGain('music') };
    new MediaElementAudioSourceNode(context, { mediaElement: this.music }).connect(gains.music);
    this.loadPop(context).catch(() => { }); // the game plays on without it
    return { context, gains };
  }

  private async loadPop (context: AudioContext): Promise<void> {
    const response = await fetch(this.soundEffectSrc);
    this.popBuffer = await context.decodeAudioData(await response.arrayBuffer());
  }

  private volume (channel: Channel): number {
    const enabled = channel === 'music' ? this.musicEnabled : this.soundEnabled;
    return this.hostVolumes[channel] ?? (enabled ? 1 : 0);
  }

  private update (): void {
    if (this.output === undefined) {
      return;
    }
    const { context, gains } = this.output;
    if (context.state !== 'running') {
      context.resume().catch(() => { }); // iOS also stops it for a call or another app
    }
    gains.effects.gain.value = this.volume('effects');
    gains.music.gain.value = this.volume('music');
    if (this.inRun && this.volume('music') > 0) {
      this.music.play().catch(() => { });
    } else {
      this.music.pause();
    }
  }
}

export default AudioController;
export type { Channel };
