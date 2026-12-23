import formatDuration from '@/core/formatduration';
import { getMode } from '@/core/modes';
import { STANDARD_RUN_SETUP } from '@/core/standardboard';
import SessionStorage from '@/persistence/sessionstorage';
import LocalHighScores, { LocalSandboxBest, type HighScoreEntry } from '@/persistence/highscores';
import type { Scores } from '@/persistence/publicscores';
import type GameState from '@/core/gamestate';
import type { RunContext } from '@/core/runcontext';
import type { RunSummary } from '@/presentation/gameoveroverlayview';

interface EndOfRunView {
  setSessionUIState: (state: 'gameOverSummary') => void
  setGameOverSummary: (summary: RunSummary) => void
}

interface EndOfRunFinalizerDependencies {
  highScores: LocalHighScores
  sandboxBest: LocalSandboxBest
  sessionStorage: SessionStorage
  page: EndOfRunView
  scores?: Scores
  now?: () => number
}

// Saves from early versions can be on other boards, whose scores don't compare
const isStandardBoard = ({ numRows, numColumns, numBlockTypes }: RunContext['setup']): boolean =>
  numRows === STANDARD_RUN_SETUP.numRows &&
  numColumns === STANDARD_RUN_SETUP.numColumns &&
  numBlockTypes === STANDARD_RUN_SETUP.numBlockTypes;

class EndOfRunFinalizer {
  private readonly highScores: LocalHighScores;
  private readonly sandboxBest: LocalSandboxBest;
  private readonly sessionStorage: SessionStorage;
  private readonly page: EndOfRunView;
  private readonly scores: Scores | undefined;
  private readonly now: () => number;

  constructor (dependencies: EndOfRunFinalizerDependencies) {
    this.highScores = dependencies.highScores;
    this.sandboxBest = dependencies.sandboxBest;
    this.sessionStorage = dependencies.sessionStorage;
    this.page = dependencies.page;
    this.scores = dependencies.scores;
    this.now = dependencies.now ?? Date.now;
  }

  finalize (runContext: RunContext, gameState: GameState): void {
    const { modeId, setup } = runContext;
    const entry: HighScoreEntry = {
      score: gameState.getScore(),
      elapsedSeconds: gameState.getPlayedDurationSeconds(),
      rows: setup.numRows,
      columns: setup.numColumns,
      playedAt: this.now()
    };
    const { id, competitive } = getMode(modeId);
    const { rank, topEntries } = competitive
      ? this.highScores.record(entry, modeId)
      : { rank: null, topEntries: [] };
    const sandboxBest = competitive ? null : this.sandboxBest.record(entry);

    this.sessionStorage.clear();
    this.page.setSessionUIState('gameOverSummary');
    this.page.setGameOverSummary({
      modeId,
      score: entry.score,
      time: formatDuration(entry.elapsedSeconds),
      blocksPopped: gameState.getBlocksPopped(),
      blocksRemaining: gameState.getNumBlocksRemaining(),
      largestCluster: gameState.getLargestCluster(),
      totalMoves: gameState.getTotalMoves(),
      highScores: topEntries,
      rank,
      sandboxBest: sandboxBest?.bestEntry ?? null,
      isNewSandboxBest: sandboxBest?.isNewBest ?? false,
      publicBoard: competitive && this.scores !== undefined && isStandardBoard(setup)
        ? { scores: this.scores, board: id }
        : undefined
    });
  }
}

export default EndOfRunFinalizer;
