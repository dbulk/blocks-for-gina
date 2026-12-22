import type { ModeInfo } from '@/core/modes/mode';

type ModeSelectListener = (modeId: string) => void;

class ModeSelectView {
  readonly container: HTMLDivElement;
  private selectedModeId: string = 'classic';
  private readonly toggleButtons: HTMLButtonElement[] = [];
  private readonly toggleRow: HTMLDivElement;
  private listener: ModeSelectListener | null = null;
  private highScoresListener: ModeSelectListener | null = null;
  private readonly highScoresBtn: HTMLButtonElement;
  private readonly competitiveModeIds = new Set<string>();
  private resumeListener: (() => void) | null = null;
  private readonly resumeBtn: HTMLButtonElement;

  constructor () {
    this.container = document.createElement('div');
    this.container.className = 'mode-select-backdrop';

    const panel = document.createElement('div');
    panel.className = 'mode-select-panel';

    const title = document.createElement('h1');
    title.className = 'mode-select-title';
    title.textContent = 'Blocks4Gina';

    this.toggleRow = document.createElement('div');
    this.toggleRow.className = 'mode-toggles';

    const playBtn = document.createElement('button');
    playBtn.className = 'mode-play-btn';
    playBtn.textContent = 'New Game';
    playBtn.addEventListener('click', () => {
      if (this.listener) {
        this.listener(this.selectedModeId);
      }
    });

    this.resumeBtn = document.createElement('button');
    this.resumeBtn.className = 'mode-resume-btn';
    this.resumeBtn.textContent = 'Resume';
    this.resumeBtn.style.display = 'none';
    this.resumeBtn.addEventListener('click', () => {
      if (this.resumeListener) {
        this.resumeListener();
      }
    });

    this.highScoresBtn = document.createElement('button');
    this.highScoresBtn.className = 'mode-scores-btn';
    this.highScoresBtn.textContent = 'High Scores';
    this.highScoresBtn.addEventListener('click', () => {
      this.highScoresListener?.(this.selectedModeId);
    });

    const credits = this.createCredits();

    const playSection = document.createElement('div');
    playSection.className = 'mode-select-section';
    playSection.appendChild(this.resumeBtn);
    playSection.appendChild(playBtn);
    playSection.appendChild(this.highScoresBtn);

    const modeSection = document.createElement('div');
    modeSection.className = 'mode-select-section';
    modeSection.appendChild(this.toggleRow);

    const creditsSection = document.createElement('div');
    creditsSection.className = 'mode-select-section';
    creditsSection.appendChild(credits);

    panel.appendChild(title);
    panel.appendChild(playSection);
    panel.appendChild(modeSection);
    panel.appendChild(creditsSection);
    this.container.appendChild(panel);
  }

  setModes (modes: readonly ModeInfo[]): void {
    this.toggleRow.innerHTML = '';
    this.toggleButtons.length = 0;
    this.competitiveModeIds.clear();
    for (const mode of modes) {
      const btn = this.createModeToggle(mode);
      if (mode.competitive) {
        this.competitiveModeIds.add(mode.id);
      }
      if (mode.implemented) {
        this.toggleButtons.push(btn);
      } else {
        btn.disabled = true;
      }
      this.toggleRow.appendChild(btn);
    }
    if (!this.toggleButtons.some(b => b.dataset.modeId === this.selectedModeId)) {
      this.selectedModeId = this.toggleButtons[0]?.dataset.modeId ?? 'classic';
    }
    this.updateSelection();
  }

  setVisible (onoff: boolean): void {
    this.container.style.display = onoff ? 'flex' : 'none';
  }

  addModeCardClickListener (callback: ModeSelectListener): void {
    this.listener = callback;
  }

  addHighScoresClickListener (callback: ModeSelectListener): void {
    this.highScoresListener = callback;
  }

  addResumeClickListener (callback: () => void): void {
    this.resumeListener = callback;
  }

  setResumeVisible (visible: boolean, modeId?: string): void {
    this.resumeBtn.style.display = visible ? 'block' : 'none';
    if (modeId) {
      this.resumeBtn.textContent = `Resume ${modeId.charAt(0).toUpperCase() + modeId.slice(1)}`;
    } else {
      this.resumeBtn.textContent = 'Resume';
    }
  }

  private createModeToggle (mode: ModeInfo): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.className = 'mode-toggle';
    btn.textContent = mode.name;
    btn.title = mode.description;
    btn.dataset.modeId = mode.id;
    btn.addEventListener('click', () => {
      this.selectedModeId = mode.id;
      this.updateSelection();
    });
    return btn;
  }

  private updateSelection (): void {
    // hidden rather than removed, so the buttons below don't move
    this.highScoresBtn.style.visibility = this.competitiveModeIds.has(this.selectedModeId) ? '' : 'hidden';
    for (const btn of this.toggleButtons) {
      btn.classList.toggle('selected', btn.dataset.modeId === this.selectedModeId);
    }
  }

  private createCredits (): HTMLDivElement {
    const credits = document.createElement('div');
    credits.className = 'start-overlay-meta-grid';
    credits.innerHTML = `
    <section class="start-overlay-meta-card">
      <h2>Source</h2>
      <p>Blocks4Gina by Dave Bulkin</p>
      <p>Released under <a href="https://github.com/dbulk/blocks-for-gina/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT License</a></p>
      <p><a href="https://dave.bulkin.net" target="_blank" rel="noopener noreferrer">dave.bulkin.net</a></p>
      <p><a href="https://github.com/dbulk/blocks-for-gina" target="_blank" rel="noopener noreferrer">github.com/dbulk/blocks-for-gina</a></p>
    </section>
    <section class="start-overlay-meta-card">
      <h2>Music</h2>
      <p>Permafrost by Scott Buckley</p>
      <p>Released under CC-BY 4.0</p>
      <p><a href="https://www.scottbuckley.com.au" target="_blank" rel="noopener noreferrer">www.scottbuckley.com.au</a></p>
    </section>
    <section class="start-overlay-meta-card">
      <h2>Inspiration</h2>
      <p>Gina Mason</p>
      <p><a href="https://ginamason.net" target="_blank" rel="noopener noreferrer">ginamason.net</a></p>
    </section>
    `;
    return credits;
  }
}

export default ModeSelectView;
