import type GameState from '@/core/gamestate';
import defineMode, { DefaultBehavior, elapsedTimeMetric } from '@/core/modes/definemode';
import defineModeState from '@/core/modes/modestate';

const MIN_FOLLOW_UP_CLUSTER_SIZE = 3;

interface CascadeState {
  cascadeCurrentChainDepth: number
  cascadeBestChainDepth: number
  cascadeComboBonus: number
  /** Smallest cluster the follow-up still to come may pop, or null when none is due */
  cascadeFollowUpMinSize: number | null
}

const cascadeState = defineModeState<CascadeState>({
  cascadeCurrentChainDepth: 0,
  cascadeBestChainDepth: 0,
  cascadeComboBonus: 0,
  cascadeFollowUpMinSize: null
});

/** Counts a pop towards the turn's chain, and what the multiplier added to its score. */
const recordWave = (gameState: GameState, clusterSize: number, scoreMultiplier: number): void => {
  const { cascadeCurrentChainDepth, cascadeBestChainDepth, cascadeComboBonus } = cascadeState.read(gameState);
  const depth = cascadeCurrentChainDepth + 1;
  cascadeState.update(gameState, {
    cascadeCurrentChainDepth: depth,
    cascadeBestChainDepth: Math.max(cascadeBestChainDepth, depth),
    cascadeComboBonus: cascadeComboBonus + Math.floor(gameState.computeScore(clusterSize) * (scoreMultiplier - 1))
  });
};

/** Each player pop earns one automatic follow-up, if a cluster at least as large as the opening remains. */
class CascadeBehavior extends DefaultBehavior {
  onPop (): number {
    const { gameState } = this;
    if (gameState.getNumBlocksToPop() === 0) {
      return 0; // not a move, so the last one plays on
    }
    cascadeState.update(gameState, { cascadeCurrentChainDepth: 0, cascadeComboBonus: 0, cascadeFollowUpMinSize: null });
    const popped = gameState.doPop();
    if (popped > 0) {
      recordWave(gameState, popped, 1);
      cascadeState.update(gameState, { cascadeFollowUpMinSize: Math.max(MIN_FOLLOW_UP_CLUSTER_SIZE, popped) });
    }
    return popped;
  }

  onTick (): void {
    const { gameState } = this;
    const { cascadeFollowUpMinSize, cascadeCurrentChainDepth } = cascadeState.read(gameState);
    if (cascadeFollowUpMinSize === null || gameState.animating) {
      return;
    }

    const scoreMultiplier = cascadeCurrentChainDepth + 1;
    const popped = gameState.popLargestCluster({
      countMove: false,
      scoreMultiplier,
      recordUndo: false,
      minClusterSize: cascadeFollowUpMinSize
    });
    cascadeState.update(gameState, { cascadeFollowUpMinSize: null });
    if (popped > 0) {
      recordWave(gameState, popped, scoreMultiplier);
      this.context.reportAutoPop();
    }
  }

  isMidTurn (): boolean {
    return cascadeState.read(this.gameState).cascadeFollowUpMinSize !== null;
  }
}

const cascade = defineMode({
  id: 'cascade',
  name: 'Cascade',
  description: 'Set up one tactical follow-up wave per move. Bigger openings unlock bigger chain bonuses.',
  hudMetrics: (gameState) => {
    const { cascadeCurrentChainDepth: depth, cascadeBestChainDepth: best, cascadeComboBonus: bonus } = cascadeState.read(gameState);
    return [
      elapsedTimeMetric(gameState),
      { key: 'cascade-chain', label: 'Chain Depth', value: `${depth}`, order: 8, visible: true },
      { key: 'cascade-bonus', label: 'Combo Bonus', value: `+${bonus}`, tone: bonus > 0 ? 'accent' : 'default', order: 9, visible: true },
      { key: 'cascade-best', label: 'Best Chain', value: `${best}`, order: 11, visible: true }
    ];
  },
  createBehavior: (context) => new CascadeBehavior(context)
});

export default cascade;
export { cascadeState };
