# Extending the Game

## Add a New Gameplay Feature

1. Add state and rules in src/core.
2. Add or update typed event contract in src/events/events.ts.
3. Update view behavior in src/presentation if user-facing.
4. Update renderer only if visuals need to change.
5. Add persistence updates only if data must survive sessions.
6. Add tests in tests/ matching affected layer(s).

## Add a New Game Mode

Use the canonical mode guide: `docs/MODE_EXTENSION_API.md`.

Quick flow:
1. Define the mode in `src/core/modes/` and list it in `index.ts`.
2. Keep mode-specific logic in core and avoid presentation-layer rule branching.
3. Add mode-focused unit and integration tests listed in the canonical guide.

## Add New Settings

1. Player preferences go in `UserPreferences`; board options go in `RunSetup`.
2. Add the control in `src/presentation/uinodes.ts` and connect it in `src/run/toolbarbindings.ts`, or in `sandboxsetupview.ts` for board options.
3. Show the saved value at startup in `src/presentation/preferencespresenter.ts`.
4. Validate with typecheck + tests + manual new game flow.

## Regression Checklist

- New game starts successfully.
- Undo/redo still works.
- HUD updates match gameplay.
- Game-over summary appears and high scores persist.
- Build and tests remain green.
