import { PRECISION_MAX_STRIKES } from '@/core/gamemoderuntime';
import defineMode, { DefaultBehavior, elapsedTimeMetric } from '@/core/modes/definemode';

const FALLBACK_TARGET_SIZE = 2;

/** Keeps a target cluster size on offer that the board can satisfy. */
class PrecisionBehavior extends DefaultBehavior {
  private needsNewTarget: boolean = false;

  onStart (resumed: boolean): void {
    this.ensureTarget(!resumed);
  }

  onPop (): number {
    const { gameState } = this;
    const selectedSize = gameState.getNumBlocksToPop();
    if (selectedSize === 0) {
      return 0; // an empty cell or single block is not an attempt
    }

    this.needsNewTarget = true;
    if (selectedSize !== gameState.getPrecisionTargetSize()) {
      gameState.recordPrecisionMiss();
      gameState.updateSelection({ row: -1, col: -1 });
      gameState.clearSelectionTarget();
      gameState.blocksDirty = true;
      return 0;
    }

    const popped = gameState.doPop({ scoreMultiplier: gameState.getPrecisionHitMultiplier() });
    if (popped > 0) {
      gameState.recordPrecisionExactHit();
    }
    return popped;
  }

  onTick (): void {
    if (this.gameState.animating) {
      return;
    }
    this.ensureTarget(this.needsNewTarget);
    this.needsNewTarget = false;
  }

  private ensureTarget (forceReselect: boolean): void {
    const { gameState } = this;
    const sizes = gameState.getAvailableClusterSizes();
    if (sizes.length === 0) {
      gameState.setPrecisionTargetSize(FALLBACK_TARGET_SIZE);
      return;
    }

    if (!forceReselect && sizes.includes(gameState.getPrecisionTargetSize())) {
      return;
    }

    const turn = gameState.getTotalMoves() + gameState.getPrecisionStrikes() + gameState.getPrecisionStreak();
    gameState.setPrecisionTargetSize(sizes[turn % sizes.length]);
  }
}

const precision = defineMode({
  id: 'precision',
  name: 'Precision',
  description: 'Hit exact cluster-size targets. Misses add strikes; streaks boost points.',
  isOver: (gameState, hasMoreMoves) => gameState.getPrecisionStrikes() >= PRECISION_MAX_STRIKES || !hasMoreMoves,
  hudMetrics: (gameState) => {
    const strikes = gameState.getPrecisionStrikes();
    const streak = gameState.getPrecisionStreak();
    return [
      elapsedTimeMetric(gameState),
      { key: 'precision-target', label: 'Target Size', value: `${gameState.getPrecisionTargetSize()}`, order: 8, visible: true },
      { key: 'precision-strikes', label: 'Strikes', value: `${strikes}/${PRECISION_MAX_STRIKES}`, tone: strikes > 0 ? 'warning' : 'default', order: 9, visible: true },
      { key: 'precision-streak', label: 'Exact Streak', value: `${streak}`, tone: streak >= 2 ? 'accent' : 'default', order: 11, visible: true }
    ];
  },
  createBehavior: (context) => new PrecisionBehavior(context)
});

export default precision;
