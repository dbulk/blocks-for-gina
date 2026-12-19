import { getMode } from '@/core/modes';
import type GameState from '@/core/gamestate';
import type { HudMetric } from '@/core/hudmetric';

class HudPresenter {
  getMetrics (gameState: GameState, modeId: string = 'classic'): HudMetric[] {
    const mode = getMode(modeId);
    const blocksSelected = gameState.getNumBlocksToPop();
    const hasSelection = blocksSelected > 0;

    return [
      {
        key: 'mode',
        label: 'Mode',
        value: mode.name,
        order: 5,
        visible: true
      },
      {
        key: 'blocks',
        label: 'Blocks',
        value: gameState.getNumBlocksRemaining().toString(),
        delta: hasSelection ? `${blocksSelected} selected` : undefined,
        tone: hasSelection ? 'accent' : 'default',
        order: 10,
        visible: true
      },
      ...mode.hudMetrics(gameState),
      {
        key: 'score',
        label: 'Score',
        value: gameState.getScore().toString(),
        delta: hasSelection ? `+${gameState.getPopListScore()}` : undefined,
        tone: hasSelection ? 'accent' : 'default',
        order: 30,
        visible: true
      }
    ];
  }
}

export default HudPresenter;
