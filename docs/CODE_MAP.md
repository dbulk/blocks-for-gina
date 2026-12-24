# Code Map

Read this first. It should be enough to find the right file without reading the rest.

Blocks4Gina is a canvas block-popping game in TypeScript, mounted as the `<blocks-4-gina>` custom element. Vite builds it; there is no UI framework.

Check every change with `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. `npm run dev` runs the game.

## Where to Look

| To change | Go to |
|---|---|
| A mode's rules, HUD metrics, summary text or special behavior | `src/core/modes/<mode>.ts`; Classic, Antigravity and Sandbox are in `index.ts` |
| Scoring, pops, selection, what undo restores | `src/core/gamestate.ts` |
| Grid, clusters, gravity, board generation | `src/core/board.ts` |
| Randomness, passed in from bootstrap as a seeded generator | `src/core/random.ts` |
| Standard board size | `src/core/standardboard.ts` |
| State a mode saves, such as Cascade's chain or Precision's strikes | the mode's file, through `src/core/modes/modestate.ts` |
| Frame loop, game over, when undo is allowed | `src/run/gamerun.ts` |
| Canvas mouse and touch input | `src/run/runinput.ts` |
| Toolbar actions / toolbar elements | `src/run/toolbarbindings.ts` / `src/presentation/uinodes.ts` |
| When a run is saved | `save()` in `src/run/gamerun.ts`; hiding the page is in `src/run/pagevisibility.ts` |
| Save format and old saves | `src/persistence/sessionsnapshot.ts`, `src/core/modes/modeid.ts` |
| Reading and writing storage, which may be blocked | `src/core/storage.ts` |
| The player's own high scores | `src/persistence/highscores.ts`, recorded by `src/run/endofrunfinalizer.ts` |
| Public high scores | `src/persistence/publicscores.ts` (what the host provides), `src/presentation/highscoreview.ts`; limits in `public/scores.json` |
| Starting, resuming and switching runs | `src/bootstrap/blocks-4-gina.ts` |
| Screens | `modeselectview.ts`, `sandboxsetupview.ts`, `gameoveroverlayview.ts` in `src/presentation/`, switched by `overlaymanager.ts` |
| HUD metrics shown in every mode / HUD drawing | `src/presentation/hudpresenter.ts` / `scoredisplay.ts` |
| Start screen, its backdrop's `Scene`, the pause screen and their styles | the `@dbulk/game-shell` package, used by `modeselectview.ts` and `htmlinterface.ts` |
| Block drawing and canvas size | `src/rendering/renderer.ts` |
| Colors, block style and audio preferences | `src/core/userpreferences.ts` |
| Volumes set by the page around the game (`effects-volume`, `music-volume`) | `attributeChangedCallback` in `src/bootstrap/blocks-4-gina.ts`, `src/audio/audiocontroller.ts` |
| CSS | `src/styling/gamestyle.ts`; many views also set inline styles |

## Life of a Run

1. Bootstrap builds a `RunContext` (mode and board setup) from the menu, the Sandbox form or a save, disposes the previous run, and creates a `GameRun`.
2. `GameRun` starts in its constructor: it creates or restores the board, then attaches input, toolbar and save listeners.
3. A click selects a cluster and calls the mode's `onPop()`, which calls `GameState.doPop()`. Score changes at once; the blocks leave the board on the next tick, in `updateBlocks()`.
4. Each tick applies a pending pop, draws if `blocksDirty`, calls the mode's `onTick()`, then checks its `isOver()`. Sliding blocks run in a separate `animate()` loop.
5. The phase goes `playing`, `ending`, `ended` and never back. On `ended`, `EndOfRunFinalizer` records the score, clears the save and shows the summary.
6. Going home saves an unfinished run, or records one that is already over, then calls `dispose()`. Removing the element from the page does the same through `disconnectedCallback`, and putting it back builds a new page with the menu. Hiding the page saves or records it too, but without disposing, and pauses the run behind a pause screen until the player resumes it or goes home.

## Easy to Break

- **Saves:** `GameStateSnapshot`, `GameSettingsSnapshot` and `defineModeState` field names are the stored format. Renaming one breaks players' saves. `tests/bootstrap/run-lifecycle.integration.test.ts` loads a version 2 save.
- **Storage keys:** `b4g` (saved run), `b4g_highscores_v1`, `b4g_sandbox_best_v1`, `b4g_prefs_v1`, `b4g_initials_v1`. Use `src/core/storage.ts`, never `localStorage` directly: it throws when storage is blocked.
- **Listeners:** the page outlives each run. Anything a run attaches must take its abort `signal`, or it leaks into the next run.
- **Mode ids:** never compare them outside `src/core/modes/`. Add a field to `GameMode` instead. When renaming an id, add the old one to `modeid.ts`.
- **Mode state:** fields on a mode's behavior last for one run and are not saved or undone. State that must be goes in `GameState.modeState`, through `defineModeState`.
- **Randomness:** nothing in `core/` or `run/` calls `Math.random`. Use the `random` passed in, so a board can be dealt again from its seed.
- **Undo:** never gives back time or the fields in a mode's `keptOnUndo`, such as Precision strikes, and reverses a whole turn. Automatic pops pass `recordUndo: false`.
- **Redrawing:** set `gameState.blocksDirty = true` after changing anything visible on the canvas.
- **Layers:** `tests/architecture/boundaries.test.ts` fails on a forbidden import. `core/` imports from no other layer.
- **Board checks:** in development and tests, `Board` throws on impossible boards such as floating blocks, so test grids must be valid for their gravity.

## Tests

`tests/` mirrors `src/`. Useful starting points:

- `tests/fixtures/gamerun.ts`: `createGameRun()` with a fake page; `runFrame(run)` advances one tick.
- `tests/fixtures/state.ts`: `createState(grid)` builds a saved state.
- `tests/fixtures/storage.ts`: `stubLocalStorage()` gives a test an empty `localStorage`.
- `tests/core/modes/behavior.test.ts`: a mode's own rules, without a page or frames. Start here for a new mode.
- `tests/run/gamerun.rules.test.ts`: gameplay rules through clicks and frames.
- `tests/bootstrap/run-lifecycle.integration.test.ts`: the real page across several runs, with only drawing and audio faked. Prefer it to mocking the page.

## Conventions

- Imports use `@/` for `src/`. Tests use relative imports for fixtures.

## More Detail

- `docs/ARCHITECTURE.md`: layers and dependency rules.
- `docs/MODE_EXTENSION_API.md`: adding a mode.
- `docs/EXTENDING_GAME.md`: adding features and settings.
- `docs/REFACTOR_GUARD_CHECKLIST.md`: checks for structural changes.
- `roadmap.md`, `backlog.md`, `ai-workflow.md`: direction and process.
