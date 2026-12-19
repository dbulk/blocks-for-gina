import { getMode } from '@/core/modes';
import type { GameStateSnapshot } from '@/core/gamestate';
import { createSessionSnapshot, translateStoredSessionSnapshot, type GameSettingsSnapshot, type SessionSnapshot } from '@/persistence/sessionsnapshot';

class SessionStorage {
  private readonly storageKey: string;

  constructor (storageKey: string = 'b4g') {
    this.storageKey = storageKey;
  }

  save (state: GameStateSnapshot, settings: GameSettingsSnapshot): void {
    const snapshot = createSessionSnapshot(state, settings);
    localStorage.setItem(this.storageKey, JSON.stringify(snapshot));
  }

  load (): SessionSnapshot | null {
    const raw = localStorage.getItem(this.storageKey);
    if (raw === null) {
      return null;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }

    return translateStoredSessionSnapshot(parsed);
  }

  clear (): void {
    localStorage.removeItem(this.storageKey);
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
