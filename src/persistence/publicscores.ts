const TABLE_SIZE = 10;

interface PublicEntry {
  readonly initials: string
  readonly score: number
}

/** The best scores of everyone, this week and ever, highest first and ten at most */
interface Tables {
  readonly week: readonly PublicEntry[]
  readonly all: readonly PublicEntry[]
}

/** What the page around the game provides if it keeps public scores. A board is one mode's tables. */
interface Scores {
  /** A game has begun, or a saved one was resumed */
  start: () => void
  top: (board: string) => Promise<Tables>
  /** Resolves to the tables with this score in them. Rejects with an error named InitialsError if it won't have those initials. */
  submit: (board: string, initials: string, score: number) => Promise<Tables>
}

/** The board a finished game can go on, and who keeps it */
interface PublicBoard {
  readonly scores: Scores
  readonly board: string
}

const makes = (table: readonly PublicEntry[], score: number): boolean =>
  score > 0 && (table.length < TABLE_SIZE || score > table[table.length - 1].score);

const makesTable = ({ week, all }: Tables, score: number): boolean => makes(week, score) || makes(all, score);

/** Where a score that was just added is, or -1. Of equal ones the latest is last. */
const placeOf = (table: readonly PublicEntry[], { initials, score }: PublicEntry): number =>
  table.map((entry) => entry.initials === initials && entry.score === score).lastIndexOf(true);

export { makesTable, placeOf };
export type { PublicBoard, PublicEntry, Scores, Tables };
