/** Measures time played, starting from any amount already on the clock. */
class RunClock {
  private startedAt: number = performance.now();
  private pausedAt: number | null = null;
  private baseMs: number = 0;

  getElapsedMs (): number {
    return this.baseMs + (this.pausedAt ?? performance.now()) - this.startedAt;
  }

  getElapsedSeconds (): number {
    return Math.floor(this.getElapsedMs() / 1000);
  }

  /** Changes the time on the clock. A paused clock stays paused. */
  setElapsedMs (ms: number): void {
    this.baseMs = Math.max(0, ms);
    this.startedAt = performance.now();
    if (this.pausedAt !== null) {
      this.pausedAt = this.startedAt;
    }
  }

  pause (): void {
    this.pausedAt ??= performance.now();
  }

  resume (): void {
    const elapsedMs = this.getElapsedMs();
    this.pausedAt = null;
    this.setElapsedMs(elapsedMs);
  }
}

export default RunClock;
