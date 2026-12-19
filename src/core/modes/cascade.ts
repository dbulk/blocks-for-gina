import defineMode, { DefaultBehavior, elapsedTimeMetric } from '@/core/modes/definemode';

const MIN_FOLLOW_UP_CLUSTER_SIZE = 3;

/** Each player pop earns one automatic follow-up, if a cluster at least as large as the opening remains. */
class CascadeBehavior extends DefaultBehavior {
  private pendingMinClusterSize: number | null = null;

  onPop (): number {
    this.gameState.startCascadeTurn();
    const popped = this.gameState.doPop();
    if (popped > 0) {
      this.gameState.recordCascadeWave(popped, 1);
      this.pendingMinClusterSize = Math.max(MIN_FOLLOW_UP_CLUSTER_SIZE, popped);
    } else {
      this.pendingMinClusterSize = null;
    }
    return popped;
  }

  onTick (): void {
    if (this.pendingMinClusterSize === null || this.gameState.animating) {
      return;
    }

    const scoreMultiplier = this.gameState.getCascadeCurrentChainDepth() + 1;
    const popped = this.gameState.popLargestCluster({
      countMove: false,
      scoreMultiplier,
      recordUndo: false,
      minClusterSize: this.pendingMinClusterSize
    });
    this.pendingMinClusterSize = null;
    if (popped > 0) {
      this.gameState.recordCascadeWave(popped, scoreMultiplier);
      this.context.reportAutoPop(popped);
    }
  }

  isMidTurn (): boolean {
    return this.pendingMinClusterSize !== null;
  }
}

const cascade = defineMode({
  id: 'cascade',
  name: 'Cascade',
  description: 'Set up one tactical follow-up wave per move. Bigger openings unlock bigger chain bonuses.',
  hudMetrics: (gameState) => {
    const bonus = gameState.getCascadeComboBonus();
    return [
      elapsedTimeMetric(gameState),
      { key: 'cascade-chain', label: 'Chain Depth', value: `${gameState.getCascadeCurrentChainDepth()}`, order: 8, visible: true },
      { key: 'cascade-bonus', label: 'Combo Bonus', value: `+${bonus}`, tone: bonus > 0 ? 'accent' : 'default', order: 9, visible: true },
      { key: 'cascade-best', label: 'Best Chain', value: `${gameState.getCascadeBestChainDepth()}`, order: 11, visible: true }
    ];
  },
  createBehavior: (context) => new CascadeBehavior(context)
});

export default cascade;
