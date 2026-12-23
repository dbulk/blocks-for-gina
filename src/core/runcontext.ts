/** The board a run is dealt */
interface RunSetup {
  numRows: number
  numColumns: number
  numBlockTypes: number
  clusterStrength: number
}

/** What a run is played with, fixed when it starts */
interface RunContext {
  modeId: string
  setup: RunSetup
}

export type { RunContext, RunSetup };
