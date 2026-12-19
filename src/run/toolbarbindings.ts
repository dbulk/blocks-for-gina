import type AudioController from '@/audio/audiocontroller';
import type GameState from '@/core/gamestate';
import type UserPreferences from '@/core/userpreferences';
import type UINodes from '@/presentation/uinodes';

interface ToolbarOptions {
  ui: UINodes
  prefs: UserPreferences
  gameState: GameState
  audioController: AudioController
  onHome: () => void
  onUndo: () => void
  onRedo: () => void
  signal: AbortSignal
}

const applyAudioPreferences = (audioController: AudioController, prefs: UserPreferences): void => {
  audioController.applySettings(prefs.isMusicEnabled, prefs.isSoundEnabled);
};

/** Connects the in-game toolbar to the run and the player's preferences. */
const attachToolbar = ({ ui, prefs, gameState, audioController, onHome, onUndo, onRedo, signal }: ToolbarOptions): void => {
  ui.addNewGameClickListener(onHome, signal);
  ui.addUndoListener(onUndo, signal);
  ui.addRedoListener(onRedo, signal);

  ui.addTogMusicClickListener(() => {
    prefs.isMusicEnabled = ui.getTogMusic();
    prefs.save();
    applyAudioPreferences(audioController, prefs);
  }, signal);
  ui.addTogSoundClickListener(() => {
    prefs.isSoundEnabled = ui.getTogSound();
    prefs.save();
    applyAudioPreferences(audioController, prefs);
  }, signal);

  ui.addInputColorsInputListener(() => {
    const colors: string[] = [];
    ui.getInputColors(colors);
    // only the swatches in use are visible; keep the rest of the palette
    prefs.blockColors = [...colors, ...prefs.blockColors.slice(colors.length)];
    prefs.save();
    gameState.blocksDirty = true;
  }, signal);
  ui.addInputBlockStyleListener(() => {
    prefs.blockStyle = ui.getInputBlockStyle();
    prefs.save();
    gameState.blocksDirty = true;
  }, signal);
};

export default attachToolbar;
export { applyAudioPreferences };
