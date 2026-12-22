import { getMode } from '@/core/modes';
import { STANDARD_RUN_SETUP } from '@/core/standardboard';
import GameEventBus from '@/events/eventbus';
import SessionStorage from '@/persistence/sessionstorage';
import LocalHighScores, { LocalSandboxBest, type HighScoreEntry } from '@/persistence/highscores';
import type { PublicBoard, Scores } from '@/persistence/publicscores';
import type GameState from '@/core/gamestate';
import type { GameEndedEvent, RunContext } from '@/events/events';

interface EndOfRunView {
  setSessionUIState: (state: 'gameOverSummary') => void
  setGameOverSummary: (
    modeId: string,
    score: number,
    time: string,
    blocksPopped: number,
    blocksRemaining: number,
    largestCluster: number,
    totalMoves: number,
    highScores: HighScoreEntry[],
    rank: number | null,
    sandboxBest: HighScoreEntry | null,
    isNewSandboxBest: boolean,
    publicBoard?: PublicBoard
  ) => void
}

interface EndOfRunFinalizerDependencies {
  eventBus: GameEventBus
  highScores: LocalHighScores
  sandboxBest: LocalSandboxBest
  sessionStorage: SessionStorage
  page: EndOfRunView
  scores?: Scores
  now?: () => number
}

interface FinalizeRunInput {
  modeId: string
  runContext: RunContext
  gameState: GameState
  clockText: string
}

// Saves from early versions can be on other boards, whose scores don't compare
const isStandardBoard = ({ numRows, numColumns, numBlockTypes }: RunContext['setup']): boolean =>
  numRows === STANDARD_RUN_SETUP.numRows &&
  numColumns === STANDARD_RUN_SETUP.numColumns &&
  numBlockTypes === STANDARD_RUN_SETUP.numBlockTypes;

class EndOfRunFinalizer {
  private readonly eventBus: GameEventBus;
  private readonly highScores: LocalHighScores;
  private readonly sandboxBest: LocalSandboxBest;
  private readonly sessionStorage: SessionStorage;
  private readonly page: EndOfRunView;
  private readonly scores: Scores | undefined;
  private readonly now: () => number;

  constructor (dependencies: EndOfRunFinalizerDependencies) {
    this.eventBus = dependencies.eventBus;
    this.highScores = dependencies.highScores;
    this.sandboxBest = dependencies.sandboxBest;
    this.sessionStorage = dependencies.sessionStorage;
    this.page = dependencies.page;
    this.scores = dependencies.scores;
    this.now = dependencies.now ?? Date.now;
  }

  finalize (input: FinalizeRunInput): void {
    const { modeId, runContext, gameState, clockText } = input;
    const elapsedSeconds = gameState.getPlayedDurationSeconds();
    const entry: HighScoreEntry = {
      score: gameState.getScore(),
      elapsedSeconds,
      rows: runContext.setup.numRows,
      columns: runContext.setup.numColumns,
      playedAt: this.now()
    };
    const { id, competitive } = getMode(modeId);
    const publicBoard = competitive && this.scores !== undefined && isStandardBoard(runContext.setup)
      ? { scores: this.scores, board: id }
      : undefined;
    const recordResult = competitive
      ? this.highScores.record(entry, modeId)
      : { rank: null, topEntries: [] };
    const sandboxBestResult = competitive
      ? null
      : this.sandboxBest.record(entry);

    this.sessionStorage.clear();
    this.page.setSessionUIState('gameOverSummary');
    this.page.setGameOverSummary(
      modeId,
      gameState.getScore(),
      clockText,
      gameState.getBlocksPopped(),
      gameState.getNumBlocksRemaining(),
      gameState.getLargestCluster(),
      gameState.getTotalMoves(),
      recordResult.topEntries,
      recordResult.rank,
      sandboxBestResult?.bestEntry ?? null,
      sandboxBestResult?.isNewBest ?? false,
      publicBoard
    );

    const gameEndedEvent: GameEndedEvent = {
      type: 'gameEnded',
      modeId,
      score: gameState.getScore(),
      playedSeconds: elapsedSeconds,
      blocksPopped: gameState.getBlocksPopped(),
      largestCluster: gameState.getLargestCluster(),
      runContext
    };
    this.eventBus.emit('gameEnded', gameEndedEvent);
  }
}

export default EndOfRunFinalizer;