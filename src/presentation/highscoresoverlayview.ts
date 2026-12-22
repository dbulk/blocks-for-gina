import type HighScoreView from '@/presentation/highscoreview';

/** One mode's high scores, opened from the menu */
class HighScoresOverlayView {
  readonly container = document.createElement('div');
  private readonly title = document.createElement('h2');
  private readonly body = document.createElement('div');
  private readonly backButton = document.createElement('button');

  constructor () {
    this.container.className = 'mode-select-backdrop';
    this.container.style.display = 'none';
    const panel = document.createElement('div');
    panel.className = 'high-scores-panel';
    this.title.className = 'sandbox-setup-title';
    this.backButton.className = 'sandbox-back-btn';
    this.backButton.textContent = 'Back';
    panel.append(this.title, this.body, this.backButton);
    this.container.appendChild(panel);
  }

  show (modeName: string, view: HighScoreView): void {
    this.title.textContent = `${modeName} High Scores`;
    this.body.replaceChildren(view.element);
  }

  setVisible (onoff: boolean): void {
    this.container.style.display = onoff ? 'flex' : 'none';
  }

  addBackListener (callback: () => void): void {
    this.backButton.addEventListener('click', callback);
  }
}

export default HighScoresOverlayView;
