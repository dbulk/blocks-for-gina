import defineMode, { DefaultBehavior } from '@/core/modes/definemode';

class InfiniteBehavior extends DefaultBehavior {
  onTick (): void {
    this.gameState.refillNullBlocksFromTop(this.context.setup.numBlockTypes);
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
