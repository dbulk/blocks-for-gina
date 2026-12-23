import type { RunSetup } from '@/core/runcontext';

// Every mode except Sandbox plays on this board, so scores stay comparable.
export const STANDARD_RUN_SETUP: Readonly<RunSetup> = Object.freeze({
  numRows: 10,
  numColumns: 20,
  numBlockTypes: 5,
  clusterStrength: 0.2
});
