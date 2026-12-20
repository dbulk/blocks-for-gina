class AudioController {
  private readonly soundEffect: HTMLAudioElement;
  private readonly music: HTMLAudioElement;
  private soundEnabled: boolean = true;

  constructor (soundEffectSrc: string, musicSrc: string) {
    this.soundEffect = new Audio(soundEffectSrc);
    this.music = new Audio(musicSrc);
    this.music.loop = true;
  }

  /** Sets the overall volume, from 0 to 1. The music and sound toggles still apply. */
  setVolume (volume: number): void {
    for (const audio of [this.soundEffect, this.music]) {
      audio.volume = volume;
      audio.muted = volume === 0; // iOS ignores volume but not muted
    }
  }

  pauseMusic (): void {
    this.music.pause();
  }

  setMusicEnabled (enabled: boolean): void {
    if (enabled) {
      this.music.play().catch(() => { });
      return;
    }

    this.music.pause();
  }

  setSoundEnabled (enabled: boolean): void {
    this.soundEnabled = enabled;
  }

  applySettings (isMusicEnabled: boolean, isSoundEnabled: boolean): void {
    this.setMusicEnabled(isMusicEnabled);
    this.setSoundEnabled(isSoundEnabled);
  }

  playSoundEffect (): void {
    if (!this.soundEnabled) {
      return;
    }

    this.soundEffect.currentTime = 0;
    this.soundEffect.play().catch(() => { });
  }
}

export default AudioController;
