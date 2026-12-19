import cascade from '@/core/modes/cascade';
import defineMode from '@/core/modes/definemode';
import infinite from '@/core/modes/infinite';
import canonicalModeId from '@/core/modes/modeid';
import precision from '@/core/modes/precision';
import sprint from '@/core/modes/sprint';
import timed from '@/core/modes/timed';
import type { GameMode } from '@/core/modes/mode';

const classic = defineMode({
  id: 'classic',
  name: 'Classic',
  description: 'Play until there are no valid moves. Compare your best runs.'
});

const antigravity = defineMode({
  id: 'antigravity',
  name: 'Antigravity',
  description: 'Blocks float upward instead of falling. Clear from the top down.',
  gravity: 'up'
});

const sandbox = defineMode({
  id: 'sandbox',
  name: 'Sandbox',
  description: 'Custom board size and generation. Explore freely.',
  competitive: false,
  setup: 'custom'
});

/** Every mode, in menu order. */
const GAME_MODES: readonly GameMode[] = [classic, timed, sprint, antigravity, cascade, precision, infinite, sandbox];

/** Looks up a mode, following renamed ids. Unknown ids play by Classic rules. */
const getMode = (modeId: string): GameMode => {
  const id = canonicalModeId(modeId);
  return GAME_MODES.find((mode) => mode.id === id) ?? classic;
};

export { GAME_MODES, getMode };
