type Channel = 'effects' | 'music';

/**
 * Plays the pop and the music. The player's music and sound toggles decide, until the page around
 * the game sets a channel's volume, which then takes over for that channel.
 */
class AudioController {
  private readonly soundEffect: HTMLAudioElement;
  private readonly music: HTMLAudioElement;
  private soundEnabled: boolean = true;
  private musicEnabled: boolean = true;
  private inRun: boolean = false;
  private readonly hostVolumes: Partial<Record<Channel, number>> = {};

  constructor (soundEffectSrc: string, musicSrc: string) {
    this.soundEffect = new Audio(soundEffectSrc);
    this.music = new Audio(musicSrc);
    this.music.loop = true;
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

  /** Called as a run starts and when a toggle changes, so the music plays while a run is on */
  applySettings (isMusicEnabled: boolean, isSoundEnabled: boolean): void {
    this.musicEnabled = isMusicEnabled;
    this.soundEnabled = isSoundEnabled;
    this.inRun = true;
    this.update();
  }

  playSoundEffect (): void {
    if (this.volume('effects') === 0) {
      return;
    }

    this.soundEffect.currentTime = 0;
    this.soundEffect.play().catch(() => { });
  }

  private volume (channel: Channel): number {
    const enabled = channel === 'music' ? this.musicEnabled : this.soundEnabled;
    return this.hostVolumes[channel] ?? (enabled ? 1 : 0);
  }

  private update (): void {
    for (const [audio, channel] of [[this.soundEffect, 'effects'], [this.music, 'music']] as const) {
      const volume = this.volume(channel);
      audio.volume = volume;
      audio.muted = volume === 0; // iOS ignores volume but not muted
    }
    if (this.inRun && this.volume('music') > 0) {
      this.music.play().catch(() => { });
    } else {
      this.music.pause();
    }
  }
}

export default AudioController;
export type { Channel };
