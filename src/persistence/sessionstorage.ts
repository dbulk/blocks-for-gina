import { getMode } from '@/core/modes';
import { loadStored, removeStored, saveStored } from '@/core/storage';
import type { GameStateSnapshot } from '@/core/gamestate';
import { createSessionSnapshot, translateStoredSessionSnapshot, type GameSettingsSnapshot, type SessionSnapshot } from '@/persistence/sessionsnapshot';

class SessionStorage {
  private readonly storageKey: string;

  constructor (storageKey: string = 'b4g') {
    this.storageKey = storageKey;
  }

  save (state: GameStateSnapshot, settings: GameSettingsSnapshot): void {
    saveStored(this.storageKey, createSessionSnapshot(state, settings));
  }

  load (): SessionSnapshot | null {
    return translateStoredSessionSnapshot(loadStored(this.storageKey));
  }

  clear (): void {
    removeStored(this.storageKey);
  }

  hasSavedGame (): boolean {
    const snapshot = this.load();
    if (snapshot === null) {
      return false;
    }

    return this.getEligibleModeId(snapshot) !== null;
  }

  getSavedModeId (): string | null {
    const snapshot = this.load();
    if (snapshot === null) return null;

    return this.getEligibleModeId(snapshot);
  }

  private getEligibleModeId (snapshot: SessionSnapshot): string | null {
    // load() has already mapped renamed mode ids
    const { modeId } = snapshot.settings;
    if (typeof modeId !== 'string' || !getMode(modeId).isResumable(snapshot.state)) {
      return null;
    }
    return modeId;
  }
}

export default SessionStorage;
export type { SessionSnapshot };
