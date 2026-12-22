import defineMode, { DefaultBehavior, elapsedTimeMetric } from '@/core/modes/definemode';
import defineModeState from '@/core/modes/modestate';

const FALLBACK_TARGET_SIZE = 2;
const MAX_STRIKES = 3;
const STREAK_BONUS = 0.25;
const MAX_STREAK_FOR_BONUS = 4;

interface PrecisionState {
  precisionTargetSize: number
  precisionStrikes: number
  precisionStreak: number
}

const precisionState = defineModeState<PrecisionState>({
  precisionTargetSize: FALLBACK_TARGET_SIZE,
  precisionStrikes: 0,
  precisionStreak: 0
});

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
    const { precisionTargetSize, precisionStrikes, precisionStreak } = precisionState.read(gameState);
    if (selectedSize !== precisionTargetSize) {
      precisionState.update(gameState, { precisionStrikes: precisionStrikes + 1, precisionStreak: 0 });
      gameState.updateSelection({ row: -1, col: -1 });
      gameState.clearSelectionTarget();
      gameState.blocksDirty = true;
      return 0;
    }

    const popped = gameState.doPop({ scoreMultiplier: 1 + Math.min(MAX_STREAK_FOR_BONUS, precisionStreak) * STREAK_BONUS });
    if (popped > 0) {
      precisionState.update(gameState, { precisionStreak: precisionStreak + 1 });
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
    const { precisionTargetSize, precisionStrikes, precisionStreak } = precisionState.read(gameState);
    const sizes = gameState.getAvailableClusterSizes();
    if (sizes.length === 0) {
      precisionState.update(gameState, { precisionTargetSize: FALLBACK_TARGET_SIZE });
      return;
    }

    if (!forceReselect && sizes.includes(precisionTargetSize)) {
      return;
    }

    const turn = gameState.getTotalMoves() + precisionStrikes + precisionStreak;
    precisionState.update(gameState, { precisionTargetSize: sizes[turn % sizes.length] });
  }
}

const precision = defineMode({
  id: 'precision',
  name: 'Precision',
  description: 'Hit exact cluster-size targets. Misses add strikes; streaks boost points.',
  isOver: (gameState, hasMoreMoves) => precisionState.read(gameState).precisionStrikes >= MAX_STRIKES || !hasMoreMoves,
  keptOnUndo: ['precisionStrikes'],
  hudMetrics: (gameState) => {
    const { precisionTargetSize: target, precisionStrikes: strikes, precisionStreak: streak } = precisionState.read(gameState);
    return [
      elapsedTimeMetric(gameState),
      { key: 'precision-target', label: 'Target Size', value: `${target}`, order: 8, visible: true },
      { key: 'precision-strikes', label: 'Strikes', value: `${strikes}/${MAX_STRIKES}`, tone: strikes > 0 ? 'warning' : 'default', order: 9, visible: true },
      { key: 'precision-streak', label: 'Exact Streak', value: `${streak}`, tone: streak >= 2 ? 'accent' : 'default', order: 11, visible: true }
    ];
  },
  createBehavior: (context) => new PrecisionBehavior(context)
});

export default precision;
export { precisionState };
