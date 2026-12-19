class GameLoopManager {
  private rafId: number | null = null;
  private running: boolean = false;

  start (tick: () => void): void {
    if (this.running) {
      return;
    }

    this.running = true;
    const run = (): void => {
      tick();
      // tick may have called stop()
      if (this.running) {
        this.rafId = requestAnimationFrame(run);
      }
    };

    this.rafId = requestAnimationFrame(run);
  }

  stop (): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}

export default GameLoopManager;
