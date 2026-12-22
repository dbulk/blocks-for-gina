import formatDuration from '@/core/formatduration';
import type GameState from '@/core/gamestate';
import type { HudMetric } from '@/core/hudmetric';
import type { BehaviorContext, GameMode, ModeBehavior, ModeSummary } from '@/core/modes/mode';

type ModeDefinition =
  Pick<GameMode, 'id' | 'name' | 'description'> &
  Partial<Omit<GameMode, 'summary'>> &
  { summary?: Partial<ModeSummary> };

const elapsedTimeMetric = (gameState: GameState): HudMetric => ({
  key: 'time',
  label: 'Time',
  value: formatDuration(gameState.getPlayedDurationSeconds()),
  tone: 'default',
  order: 20,
  visible: true
});

/** Plain popping. Modes extend this and override what differs. */
class DefaultBehavior implements ModeBehavior {
  protected readonly context: BehaviorContext;
  protected readonly gameState: GameState;

  constructor (context: BehaviorContext) {
    this.context = context;
    this.gameState = context.gameState;
  }

  onStart (resumed: boolean): void {
    void resumed;
  }

  onPop (): number {
    return this.gameState.doPop();
  }

  onTick (): void {}

  onEnding (): boolean {
    return false;
  }

  finishEnding (): void {}

  isMidTurn (): boolean {
    return false;
  }
}

/** Fills in Classic rules for everything a mode does not specify. */
const defineMode = ({ summary, ...definition }: ModeDefinition): GameMode => ({
  implemented: true,
  competitive: true,
  gravity: 'down',
  setup: 'standard',
  isOver: (_gameState, hasMoreMoves) => !hasMoreMoves,
  keptOnUndo: [],
  isResumable: () => true,
  hudMetrics: (gameState) => [elapsedTimeMetric(gameState)],
  createBehavior: (context) => new DefaultBehavior(context),
  ...definition,
  summary: {
    title: 'Game Over',
    hideBlocksRemaining: false,
    formatMoves: (totalMoves) => `${totalMoves}`,
    ...summary
  }
});

export default defineMode;
export { DefaultBehavior, elapsedTimeMetric };
