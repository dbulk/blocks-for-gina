import type { GameStateSnapshot } from '@/core/gamestate';

const createState = (griddata: Array<Array<number | null>>, overrides: Partial<GameStateSnapshot> = {}): GameStateSnapshot => ({
  griddata,
  score: 0,
  serializedGameDuration: 0,
  totalMoves: 0,
  largestCluster: 0,
  blocksPopped: 0,
  ...overrides
});

export { createState };
