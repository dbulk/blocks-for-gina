import type GameState from '@/core/gamestate';
import type { RunContext } from '@/events/events';
import type SessionStorage from '@/persistence/sessionstorage';

interface RunPersistenceOptions {
  sessionStorage: SessionStorage
  runContext: RunContext
  gameState: GameState
  isOver: () => boolean
}

/** Keeps the stored session in step with this run: unfinished runs are saved, finished ones cleared. */
class RunPersistence {
  private readonly options: RunPersistenceOptions;

  constructor (options: RunPersistenceOptions) {
    this.options = options;
  }

  save (): void {
    const { sessionStorage, runContext, gameState, isOver } = this.options;
    if (isOver()) {
      sessionStorage.clear();
      return;
    }
    sessionStorage.save(gameState.serialize(), { ...runContext.setup, modeId: runContext.modeId });
  }

  saveOnUnload (signal: AbortSignal): void {
    window.addEventListener('beforeunload', () => { this.save(); }, { signal });
  }
}

export default RunPersistence;
