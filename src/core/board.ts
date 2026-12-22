import type { Random } from '@/core/random';
import type { RunSetup } from '@/core/runcontext';

interface Coordinate {
  row: number
  col: number
}

interface Offset {
  x: number
  y: number
}

interface Block {
  id: number | null
  xoffset: number
  yoffset: number
}

type GridData = Array<Array<number | null>>;
type GravityDirection = 'down' | 'up';

const isInGrid = (grid: GridData, { row, col }: Coordinate): boolean =>
  row >= 0 && row < grid.length && col >= 0 && col < grid[row].length;

const MAX_GENERATE_ATTEMPTS = 100;

/** Collects the same-coloured blocks connected to start, marking them in visited. Empty cells have no cluster. */
const findClusterAt = (grid: GridData, start: Coordinate, visited: boolean[][] = grid.map(() => [])): Coordinate[] => {
  const id = grid[start.row][start.col];
  if (id === null) {
    return [];
  }

  const cluster: Coordinate[] = [];
  const stack = [start];
  visited[start.row][start.col] = true;
  for (let current = stack.pop(); current !== undefined; current = stack.pop()) {
    cluster.push(current);
    const { row, col } = current;
    for (const next of [{ row: row - 1, col }, { row: row + 1, col }, { row, col: col - 1 }, { row, col: col + 1 }]) {
      if (isInGrid(grid, next) && !visited[next.row][next.col] && grid[next.row][next.col] === id) {
        visited[next.row][next.col] = true;
        stack.push(next);
      }
    }
  }
  return cluster;
};

/** Finds every cluster that can be popped, meaning two blocks or more. */
const findClusters = (grid: GridData): Coordinate[][] => {
  const visited: boolean[][] = grid.map(() => []);
  const clusters: Coordinate[][] = [];
  for (let row = 0; row < grid.length; row++) {
    for (let col = 0; col < grid[row].length; col++) {
      if (!visited[row][col]) {
        const cluster = findClusterAt(grid, { row, col }, visited);
        if (cluster.length > 1) {
          clusters.push(cluster);
        }
      }
    }
  }
  return clusters;
};

/** Higher cluster strength makes a block more likely to copy a neighbor. */
const randomGrid = ({ numRows, numColumns, numBlockTypes, clusterStrength }: Readonly<RunSetup>, random: Random): GridData => {
  const grid: GridData = [];
  for (let row = 0; row < numRows; row++) {
    grid[row] = [];
    for (let col = 0; col < numColumns; col++) {
      grid[row][col] = Math.floor(random() * numBlockTypes);
      if ((row > 0 || col > 0) && random() < clusterStrength) {
        const neighbors: Coordinate[] = [];
        if (row > 0) neighbors.push({ row: row - 1, col });
        if (col > 0) neighbors.push({ row, col: col - 1 });
        if (row > 0 && col > 0) neighbors.push({ row: row - 1, col: col - 1 });
        const source = neighbors[Math.floor(random() * neighbors.length)];
        grid[row][col] = grid[source.row][source.col];
      }
    }
  }
  return grid;
};

/** The grid of blocks: where they are, how they settle, and how far each still has to slide. */
class Board {
  /** True while blocks are sliding to their new cells. */
  animating: boolean = false;
  private blocks: Block[][] = [];
  private gravityDirection: GravityDirection = 'down';
  private readonly random: Random;

  constructor (random: Random) {
    this.random = random;
  }

  private get numRows (): number {
    return this.blocks.length;
  }

  private get numColumns (): number {
    return this.blocks[0]?.length ?? 0;
  }

  setGravityDirection (direction: GravityDirection): void {
    this.gravityDirection = direction;
  }

  /** Fills the board at random, always with at least one move. */
  generate (setup: Readonly<RunSetup>): void {
    let grid = randomGrid(setup, this.random);
    for (let attempt = 1; attempt < MAX_GENERATE_ATTEMPTS && findClusters(grid).length === 0; attempt++) {
      grid = randomGrid(setup, this.random);
    }
    if (findClusters(grid).length === 0 && grid.length > 1) {
      grid[1][0] = grid[0][0];
    }
    this.load(grid);
  }

  load (grid: GridData): void {
    this.blocks = grid.map((row) => row.map((id) => ({ id, xoffset: 0, yoffset: 0 })));
    this.animating = false;
    this.assertInvariants('load');
  }

  toGrid (): GridData {
    return this.blocks.map((row) => row.map((block) => block.id));
  }

  contains ({ row, col }: Coordinate): boolean {
    return row >= 0 && row < this.numRows && col >= 0 && col < this.numColumns;
  }

  getBlockID ({ row, col }: Coordinate): number | null {
    return this.blocks[row][col].id;
  }

  getBlockOffset ({ row, col }: Coordinate): Offset {
    const block = this.blocks[row][col];
    return { x: block.xoffset, y: block.yoffset };
  }

  countBlocks (): number {
    let count = 0;
    for (const row of this.blocks) {
      for (const block of row) {
        if (block.id !== null) count++;
      }
    }
    return count;
  }

  /** Removes blocks, then settles the rest along gravity and closes emptied columns. */
  remove (coords: Coordinate[]): void {
    for (const { row, col } of coords) {
      this.blocks[row][col].id = null;
    }
    for (const row of this.blocks) {
      for (const block of row) {
        block.xoffset = 0;
        block.yoffset = 0;
      }
    }
    this.settleColumns();
    this.closeEmptyColumns();
    this.assertInvariants('remove');
  }

  /** Drops new random blocks into every empty cell. Returns false if there were none. */
  refillFromTop (numBlockTypes: number): boolean {
    let addedAny = false;
    if (numBlockTypes <= 0) {
      return addedAny;
    }

    this.blocks.forEach((row, rowIndex) => {
      for (const block of row) {
        if (block.id === null) {
          block.id = Math.floor(this.random() * numBlockTypes);
          block.xoffset = 0;
          block.yoffset = rowIndex + 1;
          addedAny = true;
        }
      }
    });
    if (addedAny) {
      this.animating = true;
      this.assertInvariants('refillFromTop');
    }
    return addedAny;
  }

  /** Replaces every block with a new playable board that falls in from above. */
  reshuffle (setup: Readonly<RunSetup>): void {
    this.generate(setup);
    for (const row of this.blocks) {
      for (const block of row) {
        block.yoffset = this.numRows;
      }
    }
    this.animating = true;
  }

  /** Slides every block closer to its cell. Returns false once all have arrived. */
  decrementOffsets (amount: number): boolean {
    let hasOffset = false;
    for (const row of this.blocks) {
      for (const block of row) {
        block.xoffset = Math.max(block.xoffset - amount, 0);
        block.yoffset = block.yoffset > 0
          ? Math.max(block.yoffset - amount, 0)
          : Math.min(block.yoffset + amount, 0);
        if (block.xoffset !== 0 || block.yoffset !== 0) {
          hasOffset = true;
        }
      }
    }
    return hasOffset;
  }

  private settleColumns (): void {
    const down = this.gravityDirection === 'down';
    const floor = down ? this.numRows - 1 : 0;
    const awayFromFloor = down ? -1 : 1;
    for (let col = 0; col < this.numColumns; col++) {
      let target = floor;
      for (let row = floor; row >= 0 && row < this.numRows; row += awayFromFloor) {
        const block = this.blocks[row][col];
        if (block.id === null) {
          continue;
        }
        if (row !== target) {
          this.blocks[target][col] = { id: block.id, xoffset: 0, yoffset: target - row };
          this.blocks[row][col] = { id: null, xoffset: 0, yoffset: 0 };
          this.animating = true;
        }
        target += awayFromFloor;
      }
    }
  }

  private closeEmptyColumns (): void {
    let target = 0;
    for (let col = 0; col < this.numColumns; col++) {
      if (this.blocks.every((row) => row[col].id === null)) {
        continue;
      }
      if (col !== target) {
        for (const row of this.blocks) {
          const { id, yoffset } = row[col];
          row[target] = { id, yoffset, xoffset: id === null ? 0 : col - target };
          row[col] = { id: null, xoffset: 0, yoffset: 0 };
        }
        this.animating = true;
      }
      target++;
    }
  }

  /** Fails fast in development. Production builds skip this. */
  private assertInvariants (context: string): void {
    if (!import.meta.env.DEV) {
      return;
    }

    const down = this.gravityDirection === 'down';
    let seenEmptyColumn = false;
    for (let col = 0; col < this.numColumns; col++) {
      let blockCount = 0;
      let seenGap = false;
      for (let step = 0; step < this.numRows; step++) {
        const row = down ? this.numRows - 1 - step : step;
        const block = this.blocks[row][col];
        if (block.id === null) {
          seenGap = true;
        } else if (seenGap) {
          throw new Error(`Invariant failed (${context}): floating block at row ${row}, col ${col}`);
        } else {
          blockCount++;
        }
        if (block.xoffset < 0) {
          throw new Error(`Invariant failed (${context}): negative x-offset at row ${row}, col ${col}`);
        }
      }

      if (blockCount === 0) {
        seenEmptyColumn = true;
      } else if (seenEmptyColumn) {
        throw new Error(`Invariant failed (${context}): non-empty column appears right of empty column at col ${col}`);
      }
    }
  }
}

export default Board;
export { findClusterAt, findClusters };
export type { Coordinate, GravityDirection, GridData, Offset };
