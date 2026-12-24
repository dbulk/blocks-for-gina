import type { Entry, Scores, Tables } from '@dbulk/game-shell';

const TABLE_SIZE = 10;

/** The board a finished game can go on, and who keeps it */
interface PublicBoard {
  readonly scores: Scores
  readonly board: string
}

const makes = (table: readonly Entry[], score: number): boolean =>
  score > 0 && (table.length < TABLE_SIZE || score > table[table.length - 1].score);

const makesTable = ({ week, all }: Tables, score: number): boolean => makes(week, score) || makes(all, score);

/** Where a score that was just added is, or -1. Of equal ones the latest is last. */
const placeOf = (table: readonly Entry[], { initials, score }: Entry): number =>
  table.map((entry) => entry.initials === initials && entry.score === score).lastIndexOf(true);

export { makesTable, placeOf };
export type { PublicBoard, Entry as PublicEntry, Scores, Tables };
