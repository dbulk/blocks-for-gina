import defineMode, { DefaultBehavior } from '@/core/modes/definemode';

/** Refills after every pop, and deals a new board when no move is left. */
class InfiniteBehavior extends DefaultBehavior {
  onTick (): void {
    const { gameState, context } = this;
    gameState.refillNullBlocksFromTop(context.setup.numBlockTypes);
    // let the player see the stuck board land before replacing it
    if (!gameState.animating && !gameState.isPopPending() && !gameState.hasMoreMoves()) {
      gameState.reshuffle(context.setup);
    }
  }
}

const infinite = defineMode({
  id: 'infinite',
  name: 'Infinite',
  description: 'No timer or move cap. Keep playing as new blocks fall in.',
  competitive: false,
  isOver: () => false,
  hudMetrics: () => [],
  createBehavior: (context) => new InfiniteBehavior(context)
});

export default infinite;
