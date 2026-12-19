# Modules

## Folder Map

- src/bootstrap: Entrypoint and app composition.
- src/core: Stateful game domain logic, free of UI and storage.
- src/run: Orchestration of one play-through.
- src/presentation: UI and view-layer modules.
- src/rendering: Canvas rendering.
- src/persistence: High scores and saved sessions.
- src/audio: Sound/music controller(s).
- src/events: Typed event definitions.
- src/styling: Global and component style sources.
- tests: Centralized test tree mirroring src responsibilities.

## Ownership Guide

- Add new game rules or state metrics in src/core.
- Add new overlays, HUD widgets, or settings controls in src/presentation.
- Add new block visuals or draw optimizations in src/rendering.
- Add storage schema/version changes and compatibility translators in src/persistence.
- Add event contracts first in src/events before expanding pub/sub flows.

## Notable Seams

- `src/core/modes/`: one definition per mode (metadata, end rule, HUD metrics, summary, per-run behavior), listed in `index.ts`.
- `src/core/gamestate.ts`: facade over `board.ts`, `runclock.ts` and `undohistory.ts`, plus score and stats.
- `src/run/gamerun.ts`: run lifecycle, frame tick, and the playing/ending/ended phase.
- `src/run/runinput.ts`, `toolbarbindings.ts`, `runpersistence.ts`: canvas pointer input, toolbar listeners, and saving.
- `src/run/endofrunfinalizer.ts`: game-over summary payload creation, score persistence, and `gameEnded` emission.
- `src/core/gamemoderuntime.ts`: cascade and precision runtime counters owned by `GameState`.
- `src/persistence/sessionsnapshot.ts`: versioned session snapshot translation and compatibility mapping.
- `src/presentation/uinodes.ts`: in-game toolbar.

## Import Convention

Use alias imports rooted at @/:

- @/core/...
- @/run/...
- @/presentation/...
- @/rendering/...
- @/persistence/...
- @/audio/...
- @/events/...
- @/styling/...

Tests use relative imports inside `tests/` for shared fixtures such as `tests/fixtures/runcontext.ts`.
