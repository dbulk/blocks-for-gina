// @vitest-environment jsdom

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { STANDARD_RUN_SETUP } from '@/core/standardboard';
import { createSessionSnapshot } from '@/persistence/sessionsnapshot';

type SandboxConfig = {
  numRows: number
  numColumns: number
  numBlockTypes: number
  clusterStrength: number
};

const state = vi.hoisted(() => ({
  modeSelectListener: null as ((modeId: string) => void) | null,
  sandboxStartListener: null as ((config: SandboxConfig) => void) | null,
  sandboxBackListener: null as (() => void) | null,
  resumeClickListener: null as (() => void) | null,
  modeSelectShownListener: null as (() => void) | null,
  setSessionUIState: vi.fn<(value: string) => void>(),
  setResumeVisible: vi.fn<(visible: boolean, modeId?: string) => void>(),
  gameRunCtor: vi.fn<(...args: unknown[]) => void>()
}));

class LocalStorageMock implements Storage {
  private store = new Map<string, string>();

  get length (): number {
    return this.store.size;
  }

  clear (): void {
    this.store.clear();
  }

  getItem (key: string): string | null {
    return this.store.get(key) ?? null;
  }

  key (index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem (key: string): void {
    this.store.delete(key);
  }

  setItem (key: string, value: string): void {
    this.store.set(key, value);
  }
}

const storeSnapshot = (modeId: string): void => {
  localStorage.setItem('b4g', JSON.stringify(createSessionSnapshot(
    {
      griddata: [[1, 1], [2, 3]],
      score: 10,
      serializedGameDuration: 1000
    },
    {
      numColumns: 20,
      numRows: 10,
      numBlockTypes: 5,
      clusterStrength: 0.2,
      modeId
    }
  )));
};

vi.mock('@/run/gamerun', () => ({
  default: class MockGameRun {
    constructor (...args: unknown[]) {
      state.gameRunCtor(...args);
    }

    dispose (): void {}
    leave (): void {}
  }
}));

vi.mock('@/presentation/preferencespresenter', () => ({
  default: class MockPreferencesPresenter {
    constructor () {}
    prefsToUI (): void {}
  }
}));

vi.mock('@/rendering/renderer', () => ({
  default: class MockRenderer {
    constructor () {}
    setRun (): void {}
    adjustCanvasSize (): void {}
  }
}));

vi.mock('@/presentation/htmlinterface', () => ({
  default: class MockHTMLInterface {
    canvas = document.createElement('canvas');
    ui = {
      setColorInputCount: () => {},
      setInputColors: () => {},
      addLayoutChangeListener: () => {},
      setAudioTogglesHidden: () => {}
    };
    scoreDisplay = { render: () => {} };

    constructor () {}

    setAvailableModes (): void {}

    getCanvasSizeConstraints (): { width: number, height: number } {
      return { width: 400, height: 300 };
    }

    resize (): void {}

    addLayoutChangeListener (): void {}

    setResumeVisible (visible: boolean, modeId?: string): void {
      state.setResumeVisible(visible, modeId);
    }

    addModeSelectShownListener (callback: () => void): void {
      state.modeSelectShownListener = callback;
    }

    addModeSelectListener (callback: (modeId: string) => void): void {
      state.modeSelectListener = callback;
    }

    addHighScoresListener (): void {}

    addSandboxStartListener (callback: (config: SandboxConfig) => void): void {
      state.sandboxStartListener = callback;
    }

    addSandboxBackListener (callback: () => void): void {
      state.sandboxBackListener = callback;
    }

    addResumeClickListener (callback: () => void): void {
      state.resumeClickListener = callback;
    }

    setSessionUIState (value: string): void {
      state.setSessionUIState(value);
    }
  }
}));

describe('Blocks4Gina mode flow integration', () => {
  beforeAll(async () => {
    await import('@/bootstrap/blocks-4-gina');
  });

  beforeEach(() => {
    document.body.innerHTML = '';
    state.modeSelectListener = null;
    state.sandboxStartListener = null;
    state.sandboxBackListener = null;
    state.resumeClickListener = null;
    state.modeSelectShownListener = null;
    state.setSessionUIState.mockReset();
    state.setResumeVisible.mockReset();
    state.gameRunCtor.mockReset();
    Object.defineProperty(globalThis, 'localStorage', {
      value: new LocalStorageMock(),
      configurable: true,
      writable: true
    });
  });

  it('starts selected non-sandbox mode from mode select', () => {
    const element = document.createElement('blocks-4-gina');
    document.body.appendChild(element);

    expect(state.modeSelectListener).not.toBeNull();
    state.modeSelectListener?.('timed');

    expect(state.setSessionUIState).toHaveBeenCalledWith('inGame');
    expect(state.gameRunCtor).toHaveBeenCalledOnce();

    const [, runContext, , , dependencies] = state.gameRunCtor.mock.calls[0];
    expect(runContext).toEqual({ modeId: 'timed', source: 'modeSelect', setup: STANDARD_RUN_SETUP });
    expect((dependencies as { savedState?: unknown }).savedState).toBeUndefined();
  });

  it('routes sandbox mode through setup and starts sandbox run with setup source', () => {
    const element = document.createElement('blocks-4-gina');
    document.body.appendChild(element);

    state.modeSelectListener?.('sandbox');
    expect(state.setSessionUIState).toHaveBeenCalledWith('sandboxSetup');

    state.sandboxStartListener?.({ numRows: 8, numColumns: 12, numBlockTypes: 6, clusterStrength: 0.3 });

    expect(state.setSessionUIState).toHaveBeenCalledWith('inGame');
    expect(state.gameRunCtor).toHaveBeenCalledOnce();

    const [, runContext, , , dependencies] = state.gameRunCtor.mock.calls[0];
    expect(runContext).toEqual({
      modeId: 'sandbox',
      source: 'sandboxSetup',
      setup: { numRows: 8, numColumns: 12, numBlockTypes: 6, clusterStrength: 0.3 }
    });
    expect((dependencies as { savedState?: unknown }).savedState).toBeUndefined();
  });

  it('resumes saved run using saved mode and resume source', () => {
    storeSnapshot('sprint');

    const element = document.createElement('blocks-4-gina');
    document.body.appendChild(element);

    expect(state.setResumeVisible).toHaveBeenCalledWith(true, 'sprint');

    state.resumeClickListener?.();

    expect(state.setSessionUIState).toHaveBeenCalledWith('inGame');
    expect(state.gameRunCtor).toHaveBeenCalledOnce();

    const [, runContext, , , dependencies] = state.gameRunCtor.mock.calls[0];
    expect(runContext).toMatchObject({ modeId: 'sprint', source: 'resume', setup: { numRows: 2, numColumns: 2, numBlockTypes: 5 } });
    expect(dependencies).toMatchObject({ savedState: { griddata: [[1, 1], [2, 3]], score: 10 } });
  });

  it('refreshes resume visibility when mode select is shown again', () => {
    const element = document.createElement('blocks-4-gina');
    document.body.appendChild(element);

    expect(state.setResumeVisible).toHaveBeenCalledWith(false, undefined);

    storeSnapshot('timed');
    state.modeSelectShownListener?.();

    expect(state.setResumeVisible).toHaveBeenLastCalledWith(true, 'timed');
  });

  it('shows resume for legacy mode ids using the real session snapshot shape', () => {
    storeSnapshot('zen');

    const element = document.createElement('blocks-4-gina');
    document.body.appendChild(element);

    expect(state.setResumeVisible).toHaveBeenCalledWith(true, 'infinite');
  });
});
