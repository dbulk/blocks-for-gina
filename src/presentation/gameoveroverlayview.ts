import type { HighScoreEntry } from '@/persistence/highscores';
import type { PublicBoard } from '@/persistence/publicscores';
import HighScoreView from '@/presentation/highscoreview';
import formatDuration from '@/core/formatduration';
import { getMode } from '@/core/modes';

/** How a finished run went, for the summary screen */
interface RunSummary {
  modeId: string
  score: number
  time: string
  blocksPopped: number
  blocksRemaining: number
  largestCluster: number
  totalMoves: number
  /** The player's own best in this mode, and this run's place among them from 1. Empty for modes that aren't competitive. */
  highScores: HighScoreEntry[]
  rank: number | null
  /** The best run in modes that aren't competitive */
  sandboxBest: HighScoreEntry | null
  isNewSandboxBest: boolean
  publicBoard?: PublicBoard
}

class GameOverOverlayView {
  private readonly fadeDurationMs = 180;
  readonly container: HTMLDivElement;
  private readonly title: HTMLDivElement;
  private readonly metricsGrid: HTMLDivElement;
  private readonly scoreValue: HTMLSpanElement;
  private readonly timeValue: HTMLSpanElement;
  private readonly blocksPoppedValue: HTMLSpanElement;
  private readonly blocksRemainingValue: HTMLSpanElement;
  private readonly largestClusterValue: HTMLSpanElement;
  private readonly movesValue: HTMLSpanElement;
  private readonly leaderboardTitle: HTMLDivElement;
  private readonly leaderboardList: HTMLDivElement;
  private readonly playAgainButton: HTMLButtonElement;

  private readonly blocksRemainingCard: HTMLDivElement;

  constructor () {
    this.container = document.createElement('div');
    this.container.className = 'game-over-backdrop';
    this.container.style.display = 'none';
    this.container.style.opacity = '0';
    this.container.style.transition = `opacity ${this.fadeDurationMs}ms ease`;

    const panel = document.createElement('div');
    panel.className = 'game-over-panel';

    this.title = document.createElement('div');
    this.title.textContent = 'Game Over';
    this.title.style.fontSize = 'calc(24 * var(--px))';
    this.title.style.fontWeight = '700';

    this.metricsGrid = document.createElement('div');
    this.metricsGrid.style.marginTop = 'calc(10 * var(--px))';
    this.metricsGrid.style.display = 'grid';
    this.metricsGrid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(calc(110 * var(--px)), 1fr))';
    this.metricsGrid.style.gap = 'calc(8 * var(--px))';

    this.scoreValue = this.createMetricCell('Score');
    this.timeValue = this.createMetricCell('Time');
    this.blocksPoppedValue = this.createMetricCell('Blocks Popped');
    const { value: blocksRemainingValue, card: blocksRemainingCard } = this.createMetricCell2('Blocks Remaining');
    this.blocksRemainingValue = blocksRemainingValue;
    this.blocksRemainingCard = blocksRemainingCard;
    this.largestClusterValue = this.createMetricCell('Largest Cluster');
    this.movesValue = this.createMetricCell('Moves');

    this.leaderboardTitle = document.createElement('div');
    this.leaderboardTitle.style.marginTop = 'calc(10 * var(--px))';
    this.leaderboardTitle.style.fontSize = 'calc(14 * var(--px))';
    this.leaderboardTitle.style.fontWeight = '700';
    this.leaderboardTitle.style.color = '#d5f4ff';
    this.leaderboardTitle.textContent = 'High Scores';

    this.leaderboardList = document.createElement('div');
    this.leaderboardList.style.marginTop = 'calc(6 * var(--px))';
    this.leaderboardList.style.display = 'grid';
    this.leaderboardList.style.gap = 'calc(4 * var(--px))';

    this.playAgainButton = document.createElement('button');
    this.playAgainButton.textContent = 'New Game';
    this.playAgainButton.className = 'game-over-action-primary';

    const actionRow = document.createElement('div');
    actionRow.className = 'game-over-action-row';
    actionRow.appendChild(this.playAgainButton);

    panel.append(this.title, this.metricsGrid, this.leaderboardTitle, this.leaderboardList, actionRow);
    this.container.appendChild(panel);
  }

  setVisible (onoff: boolean): void {
    this.container.style.opacity = '0';
    if (!onoff) {
      this.container.style.display = 'none';
      return;
    }
    this.container.style.display = 'flex';
    this.container.scrollTop = 0;
    this.container.getBoundingClientRect();
    this.container.style.opacity = '1';
  }

  setSummary (run: RunSummary): void {
    const { name, competitive, summary } = getMode(run.modeId);
    this.title.textContent = summary.title;
    this.scoreValue.textContent = `${run.score}`;
    this.timeValue.textContent = run.time;
    this.blocksPoppedValue.textContent = `${run.blocksPopped}`;
    this.blocksRemainingValue.textContent = `${run.blocksRemaining}`;
    this.blocksRemainingCard.style.display = summary.hideBlocksRemaining ? 'none' : '';
    this.largestClusterValue.textContent = `${run.largestCluster}`;
    this.movesValue.textContent = summary.formatMoves(run.totalMoves);
    if (!competitive) {
      this.renderPersonalBest(name, run);
      return;
    }
    this.renderLeaderboard(run);
  }

  addPlayAgainClickListener (func: () => void, signal?: AbortSignal): void {
    this.playAgainButton.addEventListener('click', func, { signal });
  }

  private createMetricCell (labelText: string): HTMLSpanElement {
    return this.createMetricCell2(labelText).value;
  }

  private createMetricCell2 (labelText: string): { value: HTMLSpanElement, card: HTMLDivElement } {
    const card = document.createElement('div');
    card.style.border = '1px solid #0089b3';
    card.style.borderRadius = 'calc(8 * var(--px))';
    card.style.backgroundColor = 'rgba(0, 0, 0, 0.2)';
    card.style.padding = 'calc(8 * var(--px))';
    card.style.textAlign = 'left';

    const label = document.createElement('div');
    label.textContent = labelText;
    label.style.fontSize = 'calc(12 * var(--px))';
    label.style.color = '#d5f4ff';
    label.style.lineHeight = '1.1';

    const value = document.createElement('span');
    value.textContent = '--';
    value.style.display = 'block';
    value.style.marginTop = 'calc(4 * var(--px))';
    value.style.fontSize = 'calc(18 * var(--px))';
    value.style.fontWeight = '700';
    value.style.lineHeight = '1.1';
    value.style.whiteSpace = 'nowrap';

    card.appendChild(label);
    card.appendChild(value);
    this.metricsGrid.appendChild(card);
    return { value, card };
  }

  private renderLeaderboard ({ modeId, score, highScores, rank, publicBoard }: RunSummary): void {
    this.leaderboardTitle.textContent = 'High Scores';
    const view = new HighScoreView({ mine: highScores, place: rank === null ? -1 : rank - 1, board: publicBoard?.board ?? modeId });
    this.leaderboardList.replaceChildren(view.element);
    if (publicBoard !== undefined) {
      void view.connect(publicBoard.scores, score);
    }
  }

  private renderPersonalBest (modeName: string, { sandboxBest, isNewSandboxBest }: RunSummary): void {
    this.leaderboardTitle.textContent = `${modeName} Personal Best`;
    this.leaderboardList.textContent = '';

    const summary = document.createElement('div');
    summary.style.display = 'grid';
    summary.style.gap = 'calc(4 * var(--px))';
    summary.style.padding = 'calc(6 * var(--px)) calc(8 * var(--px))';
    summary.style.borderRadius = 'calc(6 * var(--px))';
    summary.style.backgroundColor = 'rgba(0, 0, 0, 0.2)';
    summary.style.fontSize = 'calc(13 * var(--px))';

    const heading = document.createElement('div');
    heading.textContent = isNewSandboxBest ? 'New personal best' : 'Best sandbox run';
    heading.style.color = '#d5f4ff';
    heading.style.fontWeight = '700';
    summary.appendChild(heading);

    const detail = document.createElement('div');
    if (sandboxBest === null) {
      detail.textContent = 'No sandbox best recorded yet.';
      detail.style.color = '#ccc';
    } else {
      detail.textContent = `${sandboxBest.score} pts • ${sandboxBest.rows}x${sandboxBest.columns} • ${formatDuration(sandboxBest.elapsedSeconds)}`;
      detail.style.color = '#fff';
    }
    summary.appendChild(detail);
    this.leaderboardList.appendChild(summary);
  }
}

export default GameOverOverlayView;
export type { RunSummary };
