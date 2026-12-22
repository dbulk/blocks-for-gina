import {
  createModeRuntimeState,
  getPrecisionHitMultiplier,
  readModeRuntimeState,
  recordCascadeWave,
  recordPrecisionExactHit,
  recordPrecisionMiss,
  setCascadeFollowUp,
  setPrecisionTargetSize,
  startCascadeTurn,
  type ModeRuntimeState
} from '@/core/gamemoderuntime';

import Board, { findClusterAt, findClusters, type Coordinate, type GravityDirection, type GridData, type Offset } from '@/core/board';
import type { Random } from '@/core/random';
import RunClock from '@/core/runclock';
import UndoHistory from '@/core/undohistory';
import type { RunSetup } from '@/core/runcontext';

/** The stored form of a run in progress. Field names are part of the saved session format. */
interface GameStateSnapshot extends Partial<ModeRuntimeState> {
  griddata: GridData
  score: number
  serializedGameDuration: number
  totalMoves?: number
  largestCluster?: number
  blocksPopped?: number
}

interface PopOptions {
  countMove?: boolean
  scoreMultiplier?: number
  /** False makes this pop part of the previous undo step. */
  recordUndo?: boolean
}

const NOWHERE: Coordinate = { row: -1, col: -1 };

const isEqual = (a: Coordinate, b: Coordinate): boolean => a.row === b.row && a.col === b.col;

/** Everything about a run in progress: board, selection, score, stats, clock, undo and mode counters. */
class GameState {
  popList: Coordinate[] = [];
  blocksDirty = true;
  private readonly board: Board;
  private readonly clock = new RunClock();
  private readonly history = new UndoHistory<GameStateSnapshot>();
  private modeRuntime: ModeRuntimeState = createModeRuntimeState();
  private score: number = 0;
  private totalMoves: number = 0;
  private largestCluster: number = 0;
  private blocksPopped: number = 0;
  private selection: Coordinate = NOWHERE;
  private pendingPopList: Coordinate[] = [];
  private clustersCache: Coordinate[][] | null = null;

  constructor (random: Random) {
    this.board = new Board(random);
  }

  get animating (): boolean {
    return this.board.animating;
  }

  set animating (value: boolean) {
    this.board.animating = value;
  }

  /** Starts over on a fresh random board. */
  reset (setup: Readonly<RunSetup>): void {
    this.board.generate(setup);
    this.handleBoardReplaced();
    this.clock.setElapsedMs(0);
    this.history.clear();
    this.modeRuntime = createModeRuntimeState();
    this.score = 0;
    this.totalMoves = 0;
    this.largestCluster = 0;
    this.blocksPopped = 0;
  }

  setGravityDirection (direction: GravityDirection): void {
    this.board.setGravityDirection(direction);
  }

  getBlockID (coord: Coordinate): number | null {
    return this.board.getBlockID(coord);
  }

  getBlockOffset (coord: Coordinate): Offset {
    return this.board.getBlockOffset(coord);
  }

  getScore (): number {
    return this.score;
  }

  getPopListScore (): number {
    return this.computeScore(this.popList.length);
  }

  getNumBlocksRemaining (): number {
    return this.board.countBlocks();
  }

  getNumBlocksToPop (): number {
    return this.popList.length;
  }

  getTotalMoves (): number {
    return this.totalMoves;
  }

  getLargestCluster (): number {
    return this.largestCluster;
  }

  getBlocksPopped (): number {
    return this.blocksPopped;
  }

  getAvailableMoves (): number {
    return this.getClusters().length;
  }

  hasMoreMoves (): boolean {
    return this.getAvailableMoves() > 0;
  }

  getAvailableClusterSizes (): number[] {
    const sizes = new Set(this.getClusters().map((cluster) => cluster.length));
    return Array.from(sizes).sort((a, b) => a - b);
  }

  getCascadeCurrentChainDepth (): number {
    return this.modeRuntime.cascadeCurrentChainDepth;
  }

  getCascadeBestChainDepth (): number {
    return this.modeRuntime.cascadeBestChainDepth;
  }

  getCascadeComboBonus (): number {
    return this.modeRuntime.cascadeComboBonus;
  }

  getCascadeFollowUpMinSize (): number | null {
    return this.modeRuntime.cascadeFollowUpMinSize;
  }

  getPrecisionTargetSize (): number {
    return this.modeRuntime.precisionTargetSize;
  }

  getPrecisionStrikes (): number {
    return this.modeRuntime.precisionStrikes;
  }

  getPrecisionStreak (): number {
    return this.modeRuntime.precisionStreak;
  }

  startCascadeTurn (): void {
    this.modeRuntime = startCascadeTurn(this.modeRuntime);
  }

  recordCascadeWave (clusterSize: number, scoreMultiplier: number): void {
    this.modeRuntime = recordCascadeWave(this.modeRuntime, clusterSize, scoreMultiplier, this.computeScore.bind(this));
  }

  setCascadeFollowUp (minClusterSize: number | null): void {
    this.modeRuntime = setCascadeFollowUp(this.modeRuntime, minClusterSize);
  }

  setPrecisionTargetSize (size: number): void {
    this.modeRuntime = setPrecisionTargetSize(this.modeRuntime, size);
  }

  recordPrecisionMiss (): void {
    this.modeRuntime = recordPrecisionMiss(this.modeRuntime);
  }

  getPrecisionHitMultiplier (): number {
    return getPrecisionHitMultiplier(this.modeRuntime);
  }

  recordPrecisionExactHit (): void {
    this.modeRuntime = recordPrecisionExactHit(this.modeRuntime);
  }

  getPlayedDurationSeconds (): number {
    return this.clock.getElapsedSeconds();
  }

  setPlayedDurationSeconds (seconds: number): void {
    this.clock.setElapsedMs(Math.floor(seconds) * 1000);
  }

  pauseClock (): void {
    this.clock.pause();
  }

  resumeClock (): void {
    this.clock.resume();
  }

  addScore (points: number): void {
    this.score += Math.max(0, Math.floor(points));
  }

  updateSelection (target: Coordinate): void {
    const next = this.board.contains(target) ? target : NOWHERE;
    if (isEqual(next, NOWHERE)) {
      this.popList = [];
    } else if (!isEqual(next, this.selection)) {
      const cluster = findClusterAt(this.board.toGrid(), next);
      this.popList = cluster.length > 1 ? cluster : [];
    }
    if (!isEqual(next, this.selection)) {
      this.blocksDirty = true;
    }
    this.selection = next;
  }

  clearSelectionTarget (): void {
    this.selection = NOWHERE;
  }

  /** True between doPop() and updateBlocks(). */
  isPopPending (): boolean {
    return this.pendingPopList.length > 0;
  }

  /** Scores the selected cluster. The blocks leave the board on the next updateBlocks(). */
  doPop (options: PopOptions = {}): number {
    if (this.popList.length === 0 || this.isPopPending()) {
      return 0;
    }

    const size = this.popList.length;
    if (options.recordUndo ?? true) {
      this.history.record(this.serialize());
    }
    this.pendingPopList = [...this.popList];
    if (options.countMove ?? true) {
      this.totalMoves++;
    }
    this.largestCluster = Math.max(this.largestCluster, size);
    this.blocksPopped += size;
    this.score += Math.floor(this.computeScore(size) * (options.scoreMultiplier ?? 1));
    this.blocksDirty = true;
    return size;
  }

  popLargestCluster (options: PopOptions & { minClusterSize?: number } = {}): number {
    const minClusterSize = options.minClusterSize ?? 2;
    let largest: Coordinate[] = [];
    for (const cluster of this.getClusters()) {
      if (cluster.length >= minClusterSize && cluster.length > largest.length) {
        largest = cluster;
      }
    }
    if (largest.length === 0 || this.isPopPending()) {
      return 0;
    }

    this.popList = [...largest];
    return this.doPop(options);
  }

  /** Applies a pending pop to the board. */
  updateBlocks (): void {
    if (!this.isPopPending()) {
      return;
    }

    this.board.remove(this.pendingPopList);
    this.pendingPopList = [];
    this.popList = [];
    this.clustersCache = null;
    // different blocks are under the cursor now, so select again
    const cursor = this.selection;
    this.selection = NOWHERE;
    this.updateSelection(cursor);
  }

  refillNullBlocksFromTop (numBlockTypes: number): void {
    if (this.board.refillFromTop(numBlockTypes)) {
      this.clustersCache = null;
      this.blocksDirty = true;
    }
  }

  /** Deals a new playable board, keeping score, stats, clock and undo history. */
  reshuffle (setup: Readonly<RunSetup>): void {
    this.board.reshuffle(setup);
    this.handleBoardReplaced();
  }

  decrementOffsets (amount: number): boolean {
    return this.board.decrementOffsets(amount);
  }

  hasUndo (): boolean {
    return this.history.canUndo;
  }

  hasRedo (): boolean {
    return this.history.canRedo;
  }

  undo (): void {
    this.updateBlocks();
    const state = this.history.undo(this.serialize());
    if (state !== undefined) {
      this.travelTo(state);
    }
  }

  redo (): void {
    this.updateBlocks();
    const state = this.history.redo(this.serialize());
    if (state !== undefined) {
      this.travelTo(state);
    }
  }

  computeScore (n: number): number {
    return 5 * (n ** 2 + (n > 15 ? 2 * n ** 2 : 0) + (n > 30 ? 2 * n ** 2 : 0));
  }

  serialize (): GameStateSnapshot {
    return {
      griddata: this.board.toGrid(),
      score: this.score,
      serializedGameDuration: this.clock.getElapsedMs(),
      totalMoves: this.totalMoves,
      largestCluster: this.largestCluster,
      blocksPopped: this.blocksPopped,
      ...this.modeRuntime
    };
  }

  deserialize (payload: GameStateSnapshot): void {
    this.board.load(payload.griddata);
    this.handleBoardReplaced();
    this.clock.setElapsedMs(payload.serializedGameDuration ?? 0);
    this.modeRuntime = readModeRuntimeState(payload);
    this.score = payload.score;
    this.totalMoves = payload.totalMoves ?? 0;
    this.largestCluster = payload.largestCluster ?? 0;
    this.blocksPopped = payload.blocksPopped ?? 0;
  }

  /** Goes to another point in the undo history. Time spent and strikes taken are never given back. */
  private travelTo (state: GameStateSnapshot): void {
    const elapsedMs = this.clock.getElapsedMs();
    const { precisionStrikes } = this.modeRuntime;
    this.deserialize({ ...state, serializedGameDuration: elapsedMs, precisionStrikes });
  }

  private handleBoardReplaced (): void {
    this.popList = [];
    this.pendingPopList = [];
    this.selection = NOWHERE;
    this.clustersCache = null;
    this.blocksDirty = true;
  }

  private getClusters (): Coordinate[][] {
    this.clustersCache ??= findClusters(this.board.toGrid());
    return this.clustersCache;
  }
}

export default GameState;
export type { GameStateSnapshot };
