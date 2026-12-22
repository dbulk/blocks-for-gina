import type GameState from '@/core/gamestate';
import type { GameStateSnapshot } from '@/core/gamestate';
import type { HudMetric } from '@/core/hudmetric';
import type { RunSetup } from '@/core/runcontext';

/** What menus need to know about a mode. */
interface ModeInfo {
  id: string
  name: string
  description: string
  implemented: boolean
  /** Competitive modes keep a leaderboard; the others keep a personal best. */
  competitive: boolean
}

interface ModeSummary {
  title: string
  hideBlocksRemaining: boolean
  formatMoves: (totalMoves: number) => string
}

interface BehaviorContext {
  gameState: GameState
  setup: Readonly<RunSetup>
  /** Tells the run the mode popped blocks on its own, rather than in answer to a click. */
  reportAutoPop: () => void
}

/** Per-run mode logic. A new one is created for every run, so it can hold run state. */
interface ModeBehavior {
  /** The board is ready. */
  onStart: (resumed: boolean) => void
  /** The player clicked the current selection. Returns the number of blocks popped. */
  onPop: () => number
  /** Runs every frame while playing, before the end-of-run check. */
  onTick: () => void
  /** Runs every frame once the run is over. Returns true to hold back the summary. */
  onEnding: () => boolean
  /** The player is leaving a run that is over. Completes at once anything onEnding was still playing out. */
  finishEnding: () => void
  /** True while the last move is still playing out, which blocks undo. */
  isMidTurn: () => boolean
}

interface GameMode extends ModeInfo {
  gravity: 'down' | 'up'
  /** Custom modes ask the player for a board before starting. */
  setup: 'standard' | 'custom'
  isOver: (gameState: GameState, hasMoreMoves: boolean) => boolean
  /** Fields of the mode's state that undo and redo leave as they are. */
  keptOnUndo: readonly string[]
  isResumable: (saved: GameStateSnapshot) => boolean
  /** Metrics shown in addition to mode, blocks and score. */
  hudMetrics: (gameState: GameState) => HudMetric[]
  summary: ModeSummary
  createBehavior: (context: BehaviorContext) => ModeBehavior
}

export type { BehaviorContext, GameMode, ModeBehavior, ModeInfo, ModeSummary };
