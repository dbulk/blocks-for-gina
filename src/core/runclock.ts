/** Measures time played, starting from any amount already on the clock. */
class RunClock {
  private startedAt: number = performance.now();
  private baseMs: number = 0;

  getElapsedMs (): number {
    return this.baseMs + performance.now() - this.startedAt;
  }

  getElapsedSeconds (): number {
    return Math.floor(this.getElapsedMs() / 1000);
  }

  setElapsedMs (ms: number): void {
    this.baseMs = Math.max(0, ms);
    this.startedAt = performance.now();
  }
}

export default RunClock;
