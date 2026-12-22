import type { RunContext, RunSetup } from '@/core/runcontext';

const DEFAULT_RUN_SETUP: RunSetup = {
  numRows: 10,
  numColumns: 20,
  numBlockTypes: 5,
  clusterStrength: 0.2
};

const createRunSetup = (overrides: Partial<RunSetup> = {}): RunSetup => ({
  ...DEFAULT_RUN_SETUP,
  ...overrides
});

const createRunContext = (
  modeId: string,
  setupOverrides: Partial<RunSetup> = {}
): RunContext => ({
  modeId,
  setup: createRunSetup(setupOverrides)
});

export { DEFAULT_RUN_SETUP, createRunSetup, createRunContext };