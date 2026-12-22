type SessionUIState = 'modeSelect' | 'sandboxSetup' | 'highScores' | 'preGame' | 'inGame' | 'paused' | 'gameOverSummary';

type OverlayKey = 'modeSelect' | 'sandboxSetup' | 'highScores' | 'start' | 'gameOver';

interface OverlayView {
  container: HTMLDivElement
  setVisible: (visible: boolean) => void
}

class OverlayManager {
  private readonly layer: HTMLDivElement;
  private readonly overlays = new Map<OverlayKey, OverlayView>();

  constructor (layer: HTMLDivElement) {
    this.layer = layer;
  }

  register (key: OverlayKey, overlay: OverlayView): void {
    this.overlays.set(key, overlay);
    this.layer.appendChild(overlay.container);
  }

  setState (state: SessionUIState): void {
    switch (state) {
      case 'modeSelect':
        this.setLayerVisibility(true);
        this.setOverlayVisibility('modeSelect', true);
        this.setOverlayVisibility('sandboxSetup', false);
        this.setOverlayVisibility('highScores', false);
        this.setOverlayVisibility('start', false);
        this.setOverlayVisibility('gameOver', false);
        return;
      case 'sandboxSetup':
        this.setLayerVisibility(true);
        this.setOverlayVisibility('modeSelect', false);
        this.setOverlayVisibility('sandboxSetup', true);
        this.setOverlayVisibility('highScores', false);
        this.setOverlayVisibility('start', false);
        this.setOverlayVisibility('gameOver', false);
        return;
      case 'highScores':
        this.setLayerVisibility(true);
        this.setOverlayVisibility('modeSelect', false);
        this.setOverlayVisibility('sandboxSetup', false);
        this.setOverlayVisibility('highScores', true);
        this.setOverlayVisibility('start', false);
        this.setOverlayVisibility('gameOver', false);
        return;
      case 'preGame':
        this.setLayerVisibility(true);
        this.setOverlayVisibility('modeSelect', false);
        this.setOverlayVisibility('sandboxSetup', false);
        this.setOverlayVisibility('highScores', false);
        this.setOverlayVisibility('start', true);
        this.setOverlayVisibility('gameOver', false);
        return;
      case 'gameOverSummary':
        this.setLayerVisibility(true);
        this.setOverlayVisibility('modeSelect', false);
        this.setOverlayVisibility('sandboxSetup', false);
        this.setOverlayVisibility('highScores', false);
        this.setOverlayVisibility('start', false);
        this.setOverlayVisibility('gameOver', true);
        return;
      case 'inGame':
      case 'paused':
      default:
        this.setLayerVisibility(false);
        this.setOverlayVisibility('modeSelect', false);
        this.setOverlayVisibility('sandboxSetup', false);
        this.setOverlayVisibility('highScores', false);
        this.setOverlayVisibility('start', false);
        this.setOverlayVisibility('gameOver', false);
    }
  }

  private setLayerVisibility (visible: boolean): void {
    this.layer.style.display = visible ? 'block' : 'none';
  }

  private setOverlayVisibility (key: OverlayKey, visible: boolean): void {
    this.overlays.get(key)?.setVisible(visible);
  }
}

export default OverlayManager;
export type { SessionUIState };
