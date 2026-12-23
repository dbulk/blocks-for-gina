# Mode Extension Guide (Canonical)

This is the canonical guide for adding a new game mode.
Reference this document from other docs instead of duplicating mode-extension checklists.

## How Modes Work

Each mode is one `GameMode` object (`src/core/modes/mode.ts`), built with `defineMode` and listed in `src/core/modes/index.ts`.
`defineMode` fills in Classic rules, so a mode states only what differs.
Nothing outside `src/core/modes/` should compare mode ids. If other code needs to know something about a mode, add a field.

| Field | Default | Purpose |
|---|---|---|
| `id`, `name`, `description` | required | Identity and menu text |
| `implemented` | `true` | `false` shows the mode disabled in the menu |
| `competitive` | `true` | Leaderboard if true, personal best if false |
| `gravity` | `'down'` | Direction blocks settle |
| `setup` | `'standard'` | `'custom'` opens the board setup screen first |
| `isOver(state, hasMoreMoves)` | no moves left | End rule |
| `isResumable(saved)` | always | Whether a saved run can be offered for resume |
| `keptOnUndo` | none | Fields of the mode's saved state that undo leaves alone |
| `hudMetrics(state)` | elapsed time | Metrics besides mode, blocks and score |
| `summary` | "Game Over" | Title, move format, hidden cards |
| `createBehavior(context)` | plain popping | Per-run logic |

## Per-Run Behavior

Extend `DefaultBehavior` when a mode does more than pop blocks. A new instance is created for each run, so run state belongs in its fields.

- `onStart(resumed)`: the board is ready.
- `onPop()`: the player clicked the current selection. Return the number of blocks popped.
- `onTick()`: every frame while playing, before the end rule is checked.
- `onEnding()`: every frame once the run is over. Return `true` to hold back the summary.
- `finishEnding()`: the player is leaving a run that is over. Complete at once anything `onEnding()` was still playing out, such as a bonus.
- `isMidTurn()`: return `true` while the last move is still playing out. Undo waits until it is done.

Call `context.reportAutoPop()` when the mode pops blocks by itself, so the run plays the pop sound, and pass `recordUndo: false` so undo reverses the whole turn.
Undo never gives back time or the fields in `keptOnUndo`, and a finished run cannot be undone.

## Saved State

State that must survive save and undo belongs in `GameState`, not in the behavior.
Declare it in the mode's file with `defineModeState` and its initial values, then use `read(gameState)` and `update(gameState, changes)`. `cascade.ts` and `precision.ts` are examples.
The fields are stored beside the core ones, so start their names with the mode's id and never rename them. A field missing from an older save has its initial value.

## Adding a Mode

1. Create `src/core/modes/<id>.ts`, or define it inline in `index.ts` if it only changes a field or two.
2. Add it to `GAME_MODES` in menu order.
3. Add tests in `tests/core/modes/` for the end rule, HUD metrics and behavior.
4. When renaming a mode id, add the old id to `src/core/modes/modeid.ts` so saves and scores still load.

## Related Docs

- For high-level architecture boundaries, see `docs/ARCHITECTURE.md`.
- For general feature extension guidance (non-mode), see `docs/EXTENDING_GAME.md`.
