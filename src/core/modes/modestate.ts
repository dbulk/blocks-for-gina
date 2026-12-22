import type GameState from '@/core/gamestate';

interface ModeStateAccess<T> {
  read: (gameState: GameState) => T
  /** Changes the given fields and keeps the rest */
  update: (gameState: GameState, changes: Partial<T>) => void
}

/**
 * Lets a mode keep fields of its own in GameState, where they are saved and undone along with the board.
 * Field names are part of the saved session format, so start them with the mode's name and don't rename them.
 * A field missing from a save has its initial value.
 */
const defineModeState = <T extends object>(initial: Readonly<T>): ModeStateAccess<T> => ({
  read: (gameState) => ({ ...initial, ...gameState.modeState }),
  update: (gameState, changes) => {
    gameState.modeState = { ...gameState.modeState, ...changes };
  }
});

export default defineModeState;
