const css = `
/* Fills the box it's given, and measures itself by it */
:host {
  display: block;
  position: relative;
  height: 100%;
  min-height: 240px;
  overflow: auto;
  container-type: size;
  /* The menus' backdrops are fixed, and this keeps them to the game's box, not the whole page */
  contain: paint;
  background: #333;
}
.blocks4Gina { 
  box-sizing: border-box;
  width: min(100%, 960px);
  padding: 8px;
  font-family: Helvetica, Arial, Sans-Serif;
  canvas {
    border: 1px solid;
  }
  button {
    background-color: #555;
    border: none;
    color: #fff;
    padding: 15px 18px;
    text-align: center;
    display: inline-block;
    font-size: 16px;
    margin: 2px 2px;
    cursor: pointer;
    border-radius: 8px;
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
    line-height: 16px;
  }
  button:hover {
    background-color: #777;
    box-shadow: 0 6px 12px rgba(0, 0, 0, 0.3);
  }
    
  button:active {
    background-color: #444;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
  }
  
  button:disabled,
  button[disabled]{
    background-color: #888;
    color: #aaa;
    box-shadow: 0 0 0;
  }

  button.toggle:hover {
    background-color: #777;
    box-shadow: 0 6px 12px rgba(0, 0, 0, 0.3);
  }

  button.toggle:active {
    background-color: #444;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
  }

  button.toggle.active {
    background-color: #0089b3;
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
  }

  .ui-toolbar {
    display: flex;
    padding-top: 8px;
    flex-wrap: wrap;
    flex-shrink: 1;
    gap: 4px;
    align-items: center;
  }

  .toolbar-inline-select {
    height: 46px;
    min-width: 140px;
    padding: 10px 12px;
    margin: 4px 2px;
    background-color: #555;
    border: none;
    border-radius: 8px;
    color: #fff;
    font-size: 14px;
    box-sizing: border-box;
    box-shadow: 0 3px 6px rgba(0, 0, 0, 0.28);
  }

  .toolbar-inline-select:focus {
    outline: 2px solid #0089b3;
    background-color: #777;
  }

  .toolbar-inline-select:hover {
    background-color: #777;
    box-shadow: 0 5px 10px rgba(0, 0, 0, 0.3);
  }

  .toolbar-inline-colors {
    display: inline-flex;
    align-items: center;
    flex-wrap: nowrap;
    gap: 3px;
    height: 46px;
    padding: 3px 6px;
    border: 1px solid rgba(0, 137, 179, 0.55);
    border-radius: 10px;
    background-color: #555;
    box-shadow: 0 3px 6px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    box-sizing: border-box;
    flex: 0 0 auto;
    width: fit-content;
    max-width: max-content;
  }

  .toolbar-inline-colors:focus-within {
    box-shadow: 0 5px 10px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  }

  .toolbar-inline-colors input[type="color"] {
    background-color: rgba(0, 0, 0, 0.35);
    height: 20px;
    width: 20px;
    border-radius: 20px;
    box-sizing: border-box;
    padding: 0;
    margin: 0;
  }

  span {
    color: #fff;
    font-size: 22px;
    user-select: none;
  }

  p {
    color: #fff;
    margin: 2px 10px;
    font-size: 14px;
  }
  a {
    color: #dff;
  }

  input[type=number] {
    background-color: #555;
    border: none;
    color: #fff;
    padding: 10px 0px;
    text-align: center;
    display: inline-block;
    font-size: 16px;
    margin: 4px 2px;
    border-radius: 8px;
    line-height: 16px;
  }
  input[type=number]:hover {
    background-color: #777;
  }
  input[type=number]:focus {
    outline: 2px solid #0089b3;
    background-color: #777;
  }

  label {
    color: #fff;
    font-size: 16px;
    padding: 15px 2px 15px 18px;
  }

  input[type="color"] {
    background-color: #777;
    height: 24px;
    width: 24px;
    border-radius: 24px;
    border: 1px solid #0089b3;
    box-sizing: content-box;
    margin: 0px 1px;
  }

  .mode-select-backdrop {
    position: fixed;
    inset: 0;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: 10px;
    box-sizing: border-box;
    background-color: rgba(0, 0, 0, 0.2);
    overflow: auto;
    z-index: 10;
  }

  .mode-select-panel {
    position: relative;
    width: min(100%, 900px);
    display: flex;
    flex-direction: column;
    gap: clamp(12px, 2.8cqw, 18px);
    padding: 14px;
    border: 2px solid #0089b3;
    border-radius: 12px;
    background-color: rgba(0, 0, 0, 0.35);
    box-sizing: border-box;
    margin: auto;
  }

  .mode-select-title {
    margin: 0;
    text-align: center;
    color: #d5f4ff;
    font-size: clamp(28px, 4.8cqw, 46px);
    line-height: 1.1;
    text-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
  }

  .mode-select-section {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px 14px;
    border: 1px solid rgba(0, 137, 179, 0.3);
    border-radius: 8px;
    background-color: rgba(0, 0, 0, 0.18);
  }

  .mode-toggles {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
    width: 100%;
    margin: 0 auto;
  }

  @container (min-width: 560px) {
    .mode-toggles {
      grid-template-columns: repeat(4, 1fr);
      width: fit-content;
    }
  }

  button.mode-toggle {
    padding: 10px 12px;
    font-size: clamp(12px, 3.5cqw, 15px);
    font-weight: 600;
    border-radius: 6px;
    border: 2px solid #555;
    background-color: rgba(255, 255, 255, 0.07);
    color: #bbb;
    cursor: pointer;
    white-space: nowrap;
    transition: border-color 0.15s, background-color 0.15s, color 0.15s;
  }

  @container (min-width: 560px) {
    button.mode-toggle {
      padding: 10px 24px;
      font-size: clamp(13px, 1.8cqw, 15px);
    }
  }

  button.mode-toggle:disabled {
    opacity: 0.35;
    cursor: default;
    border-color: #444;
    color: #888;
  }

  button.mode-toggle:hover:not(.selected) {
    border-color: #888;
    color: #ddd;
    background-color: rgba(255, 255, 255, 0.12);
  }

  button.mode-toggle.selected {
    border-color: #0089b3;
    background-color: rgba(0, 137, 179, 0.25);
    color: #d5f4ff;
  }

  button.mode-play-btn {
    display: block;
    margin: 0 auto;
    padding: 14px 48px;
    font-size: clamp(15px, 2cqw, 18px);
    font-weight: 700;
    letter-spacing: 0.06em;
    background-color: #0089b3;
  }

  button.mode-play-btn:hover {
    background-color: #1aaad8;
  }

  button.mode-play-btn:active {
    background-color: #00779d;
  }

  button.mode-resume-btn {
    display: block;
    margin: 0 auto 10px;
    padding: 14px 48px;
    font-size: clamp(15px, 2cqw, 18px);
    font-weight: 700;
    letter-spacing: 0.06em;
    background-color: transparent;
    border: 2px solid #0089b3;
    color: #d5f4ff;
  }

  button.mode-resume-btn:hover {
    background-color: rgba(0, 137, 179, 0.2);
    border-color: #1aaad8;
  }

  button.mode-resume-btn:active {
    background-color: rgba(0, 137, 179, 0.35);
  }

  .sandbox-setup-title {
    margin: 0 0 4px;
    text-align: center;
    color: #d5f4ff;
    font-size: clamp(22px, 3.5cqw, 32px);
  }

  .sandbox-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px 20px;
    margin: 12px 0;
  }

  .sandbox-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .sandbox-field label {
    font-size: 13px;
    color: #aaa;
    letter-spacing: 0.04em;
  }

  .sandbox-number {
    width: 100%;
    padding: 6px 10px;
    background: #1a1a2e;
    border: 1px solid #444;
    border-radius: 6px;
    color: #e0e0e0;
    font-size: 15px;
    box-sizing: border-box;
  }

  .sandbox-number:focus {
    outline: none;
    border-color: #0089b3;
  }

  .sandbox-range {
    width: 100%;
    accent-color: #0089b3;
    cursor: pointer;
  }

  .sandbox-cluster-value {
    font-size: 13px;
    color: #8df;
    margin-left: 4px;
  }

  button.sandbox-back-btn {
    display: block;
    margin: 8px auto 0;
    padding: 8px 28px;
    font-size: 14px;
    background-color: transparent;
    border: 2px solid #555;
    color: #bbb;
    border-radius: 6px;
    cursor: pointer;
  }

  button.sandbox-back-btn:hover {
    border-color: #888;
    color: #ddd;
  }

  button.mode-scores-btn {
    display: block;
    margin: 0 auto;
    padding: 8px 28px;
    font-size: 14px;
    background-color: transparent;
    border: 2px solid #555;
    color: #bbb;
  }

  button.mode-scores-btn:hover {
    border-color: #888;
    background-color: transparent;
    color: #ddd;
  }

  .game-over-backdrop {
    position: fixed;
    inset: 0;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    padding: 10px;
    box-sizing: border-box;
    overflow: auto;
    z-index: 10;
  }

  .game-over-panel,
  .high-scores-panel {
    width: min(100%, 420px);
    margin: auto;
    padding: 10px 12px;
    box-sizing: border-box;
    border: 2px solid #0089b3;
    border-radius: 8px;
    color: #fff;
    text-align: center;
    user-select: none;
    background-color: rgba(0, 0, 0, 0.85);
  }

  .high-scores {
    font-size: 13px;
  }

  .high-scores .high-scores-note {
    margin: 0 0 6px;
  }

  .high-scores form {
    display: flex;
    justify-content: center;
    gap: 8px;
    margin-bottom: 8px;
  }

  .high-scores input {
    width: 6ch;
    padding: 6px 8px;
    background: #1a1a2e;
    border: 1px solid #0089b3;
    border-radius: 6px;
    color: #fff;
    font: 700 20px monospace;
    letter-spacing: 0.3ch;
    text-align: center;
    text-transform: uppercase;
  }

  .high-scores button {
    padding: 6px 12px;
    font-size: 13px;
  }

  .high-scores button.high-scores-enter,
  .high-scores button[aria-pressed="true"] {
    background-color: #0089b3;
  }

  .high-scores button.high-scores-enter:disabled {
    background-color: #888;
  }

  .high-scores-tabs {
    display: flex;
    justify-content: center;
    gap: 4px;
    margin-bottom: 6px;
  }

  .high-scores [hidden] {
    display: none;
  }

  .high-scores ol {
    display: grid;
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
    counter-reset: place;
    font-variant-numeric: tabular-nums;
  }

  .high-scores li {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 3px 6px;
    border-radius: 6px;
    background-color: rgba(0, 0, 0, 0.2);
    counter-increment: place;
  }

  .high-scores li::before {
    content: "#" counter(place);
    width: 3ch;
    text-align: left;
    color: #d5f4ff;
  }

  .high-scores li span {
    flex: 1;
    text-align: left;
    font-size: 13px;
  }

  .high-scores li small {
    color: #ccc;
  }

  .high-scores li.new {
    background-color: rgba(0, 137, 179, 0.45);
  }

  .high-scores li.none {
    justify-content: center;
    color: #ccc;
  }

  .high-scores li.none::before {
    content: none;
  }

  .game-over-action-row {
    display: flex;
    gap: 10px;
    justify-content: center;
    margin-top: 10px;
  }

  button.game-over-action-primary {
    flex: 1;
    max-width: 160px;
    padding: 10px 0;
    font-size: 15px;
    font-weight: 700;
    background-color: #0089b3;
  }

  button.game-over-action-primary:hover {
    background-color: #1aaad8;
  }

  .credits-grid {
    margin-top: 0;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
    user-select: none;
  }

  .credits-card {
    border: 1px solid #0089b3;
    border-radius: 8px;
    padding: 10px;
    background-color: rgba(0, 0, 0, 0.2);
    min-height: 120px;
  }

  .credits-card h2 {
    margin: 0 0 6px 0;
    color: #d5f4ff;
    font-size: 15px;
  }

  .credits-card p {
    margin: 2px 0;
    font-size: 13px;
    line-height: 1.3;
  }

  @container (max-width: 900px) {
    .credits-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @container (max-width: 640px) {
    .blocks4Gina {
      padding: 8px;
    }

    button {
      padding: 12px 16px;
      font-size: 14px;
      line-height: 14px;
    }

    .ui-toolbar {
      padding-top: 6px;
      gap: 6px;
    }

    .toolbar-inline-select {
      height: 38px;
      min-width: 0;
      padding: 8px 10px;
      margin: 0;
      font-size: 13px;
    }

    .toolbar-inline-colors {
      height: 38px;
      gap: 4px;
      padding: 3px 5px;
      width: fit-content;
      max-width: max-content;
    }

    .toolbar-inline-colors input[type="color"] {
      height: 18px;
      width: 18px;
      border-radius: 18px;
    }

    .credits-grid {
      grid-template-columns: 1fr;
      gap: 8px;
    }

    .credits-card {
      min-height: auto;
    }
  }
}
`;

/** Each game on the page needs an element of its own, as one can only be in one place */
const createStyleElement = (): HTMLStyleElement => {
  const element = document.createElement('style');
  element.textContent = css;
  return element;
};

export default createStyleElement;
