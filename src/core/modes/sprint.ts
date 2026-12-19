import defineMode from '@/core/modes/definemode';

const SPRINT_MODE_MAX_MOVES = 10;
const WARNING_MOVES = 5;

const sprint = defineMode({
  id: 'sprint',
  name: 'Sprint',
  description: 'Maximize score within a fixed move budget.',
  isOver: (gameState, hasMoreMoves) => gameState.getTotalMoves() >= SPRINT_MODE_MAX_MOVES || !hasMoreMoves,
  hudMetrics: (gameState) => {
    const movesLeft = Math.max(0, SPRINT_MODE_MAX_MOVES - gameState.getTotalMoves());
    return [{
      key: 'moves',
      label: 'Moves Left',
      value: `${movesLeft}`,
      tone: movesLeft <= WARNING_MOVES ? 'warning' : 'default',
      order: 8,
      visible: true
    }];
  },
  summary: { title: 'Sprint Complete!', formatMoves: (totalMoves) => `${totalMoves}/${SPRINT_MODE_MAX_MOVES}` }
});

export default sprint;
