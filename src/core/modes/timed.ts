import formatDuration from '@/core/formatduration';
import defineMode, { DefaultBehavior } from '@/core/modes/definemode';

const TIMED_MODE_DURATION_SECONDS = 60;
const NO_MOVES_BONUS_POINTS_PER_SECOND = 100;
const NO_MOVES_FAST_FORWARD_DURATION_MS = 650;
const WARNING_SECONDS = 30;

const gridHasMoves = (grid: Array<Array<number | null>>): boolean =>
  grid.some((row, r) => row.some((id, c) => id !== null && (id === row[c + 1] || id === grid[r + 1]?.[c])));

/** When the board is cleared of moves early, awards the unused time and runs the clock out. */
class TimedBehavior extends DefaultBehavior {
  private fastForward: { startedAt: number, fromSeconds: number } | null = null;

  onTick (): void {
    if (this.gameState.hasMoreMoves()) {
      this.fastForward = null;
    }
  }

  onEnding (): boolean {
    const { gameState } = this;
    const elapsedSeconds = gameState.getPlayedDurationSeconds();
    if (gameState.hasMoreMoves() || elapsedSeconds >= TIMED_MODE_DURATION_SECONDS) {
      return false;
    }

    if (this.fastForward === null) {
      this.fastForward = { startedAt: performance.now(), fromSeconds: elapsedSeconds };
      gameState.addScore((TIMED_MODE_DURATION_SECONDS - elapsedSeconds) * NO_MOVES_BONUS_POINTS_PER_SECOND);
    }

    const { startedAt, fromSeconds } = this.fastForward;
    const progress = Math.min(1, (performance.now() - startedAt) / NO_MOVES_FAST_FORWARD_DURATION_MS);
    gameState.setPlayedDurationSeconds(fromSeconds + Math.ceil((TIMED_MODE_DURATION_SECONDS - fromSeconds) * progress));
    return progress < 1;
  }
}

const timed = defineMode({
  id: 'timed',
  name: 'Timed',
  description: 'Score as much as possible before time runs out.',
  isOver: (gameState, hasMoreMoves) => gameState.getPlayedDurationSeconds() >= TIMED_MODE_DURATION_SECONDS || !hasMoreMoves,
  isResumable: (saved) => saved.serializedGameDuration < TIMED_MODE_DURATION_SECONDS * 1000 && gridHasMoves(saved.griddata),
  hudMetrics: (gameState) => {
    const secondsLeft = TIMED_MODE_DURATION_SECONDS - gameState.getPlayedDurationSeconds();
    return [{
      key: 'time',
      label: 'Time Left',
      value: formatDuration(secondsLeft),
      tone: secondsLeft <= WARNING_SECONDS ? 'warning' : 'default',
      order: 8,
      visible: true
    }];
  },
  summary: { title: "Time's Up!", hideBlocksRemaining: true },
  createBehavior: (context) => new TimedBehavior(context)
});

export default timed;
export { TIMED_MODE_DURATION_SECONDS };
