import type GameState from '@/core/gamestate';
import type Renderer from '@/rendering/renderer';

interface RunInputOptions {
  canvas: HTMLCanvasElement
  renderer: Renderer
  gameState: GameState
  onPop: () => void
  signal: AbortSignal
}

const PRIMARY_BUTTON = 0;
const NOWHERE = { row: -1, col: -1 };

/** Turns pointer events on the canvas into selection changes and pops. */
const attachRunInput = ({ canvas, renderer, gameState, onPop, signal }: RunInputOptions): void => {
  const selectAt = (event: PointerEvent): void => {
    gameState.updateSelection(renderer.getGridIndicesFromClientPosition(event.clientX, event.clientY));
  };
  const clearSelection = (): void => {
    gameState.updateSelection(NOWHERE);
  };

  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse') {
      selectAt(event);
    }
  }, { signal });
  canvas.addEventListener('pointerup', (event) => {
    if (event.button !== PRIMARY_BUTTON) {
      return;
    }
    selectAt(event);
    onPop();
    // touch has no hover, so don't keep a selection under the lifted finger
    if (event.pointerType !== 'mouse') {
      gameState.clearSelectionTarget();
    }
  }, { signal });
  canvas.addEventListener('pointerleave', clearSelection, { signal });
  canvas.addEventListener('pointercancel', clearSelection, { signal });
};

export default attachRunInput;
