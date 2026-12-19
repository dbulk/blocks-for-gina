# Architecture

This project is organized around clear module boundaries so gameplay changes do not require wide cross-file edits.

## Layers

- core: Game rules, modes, board, scoring, clock, undo/redo, and player preferences.
- run: One play-through: lifecycle, frame loop, input, toolbar, saving, and end of run.
- presentation: DOM views, overlays, HUD, and input controls.
- rendering: Canvas drawing and visual block styles.
- persistence: Local high-score storage plus versioned session snapshot translation.
- bootstrap: Composition root that wires all subsystems together.
- audio: Music and sound effect lifecycle control.
- events: Typed event contracts and the runtime event bus used during a run.

## Dependency Rules

- core must not import any other layer except event types.
- presentation can read core state and call public APIs.
- rendering can read core state and run setup, but no DOM composition.
- persistence can depend on core, never on presentation.
- run connects the layers for one play-through and is used only by bootstrap.
- bootstrap is the only place that should instantiate app-wide objects.
- `tests/architecture/boundaries.test.ts` enforces these rules, with no per-file exceptions.

## Current Composition Flow

1. bootstrap creates the HTML interface, prefs presenter, renderer, audio controller, and session storage once.
2. bootstrap builds an immutable `RunContext` for each new, sandbox, or resumed run, and disposes the previous run first. Only Sandbox uses a custom board; other modes use `STANDARD_RUN_SETUP`.
3. `GameRun` starts on construction and gets frame timing from `GameLoopManager`. Its `dispose()` detaches everything it attached.
4. `GameRun` owns the lifecycle, asks the run's mode definition (`src/core/modes/`) for everything mode-specific, and hands game-over summary/persistence/event emission to `EndOfRunFinalizer`.
5. `GameState` holds score and stats, and delegates to `Board` (grid, clusters, settling), `RunClock`, `UndoHistory`, and the mode-runtime helper.
6. persistence translates saved snapshots through an explicit versioned session boundary before resume eligibility is evaluated.

For files, common pitfalls and test fixtures, see `docs/CODE_MAP.md`.

## Validation Guardrails

- `npm run typecheck`
- `npm run lint`
- `npm run test`
- `npm run build`
- event-sequence and resume-path tests stay active as seams move

## Roadmap Link

See roadmap.md for delivery phases and feature direction.

For implementation details when adding new game modes, use `docs/MODE_EXTENSION_API.md`.
