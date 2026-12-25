import { dialogStyles, startStyles } from '@dbulk/game-shell';

const css = `
/* Fills the box it's given, and measures itself by it */
:host {
  display: block;
  position: relative;
  height: 100%;
  min-height: calc(240 * var(--px));
  overflow: auto;
  container-type: size;
  /* What sizes are counted in, as in game-shell: a pixel, or more in a large box */
  --px: max(1px, min(100cqw / 1000, 100cqh / 800));
  /* The menus' backdrops are fixed, and this keeps them to the game's box, not the whole page */
  contain: paint;
  background: #333;
}
.box { display: flex; justify-content: center; align-items: start; height: 100%; }
/* On a phone held sideways, the board gets the whole height, with everything else beside it. HTMLInterface knows of this. */
@container (orientation: landscape) and (max-height: 500px) {
  .blocks4Gina.blocks4Gina { display: grid; grid-template: auto 1fr / minmax(0, 1fr) 132px; gap: 6px 10px; height: 100%; padding: 6px; }
  .blocks4Gina > div:not(.hud, .ui-toolbar) { grid-area: 1 / 1 / 3 / 2; align-self: center; }
  .blocks4Gina > .hud { grid-area: 1 / 2; grid-template-columns: 1fr 1fr !important; width: 100%; gap: 4px !important; margin: 0 !important; }
  .hud > div { min-width: 0; padding: 3px 4px !important; gap: 0 !important; }
  .blocks4Gina .hud span { overflow: hidden; }
  .hud > div > span:nth-child(2) { font-size: 16px !important; }
  .hud > div:first-child > span:nth-child(2) { font-size: 10px !important; line-height: 18px; } /* the longest mode's name fits */
  .blocks4Gina > .ui-toolbar { grid-area: 2 / 2; width: 100%; padding: 0; }
  .blocks4Gina > .ui-toolbar button { width: 62px; min-height: 36px; margin: 0 4px 4px 0; padding: 0; }
  .blocks4Gina > .ui-toolbar button:first-child { width: 128px; }
  .blocks4Gina > .ui-toolbar .toolbar-inline-select { width: 128px; min-width: 0; height: 34px; margin: 0 0 4px; padding: 0 8px; }
  .blocks4Gina > .ui-toolbar .toolbar-inline-colors { width: 128px; height: auto; min-height: 34px; flex-wrap: wrap; }
}
/* With height to spare, it's in the middle */
@container (min-width: 1000px) {
  .box { align-items: safe center; }
}
.blocks4Gina {
  box-sizing: border-box;
  width: 100%;
  padding: calc(8 * var(--px));
  font-family: Helvetica, Arial, Sans-Serif;
  canvas {
    border: 1px solid;
  }
  button {
    background-color: #555;
    border: none;
    color: #fff;
    padding: calc(15 * var(--px)) calc(18 * var(--px));
    text-align: center;
    display: inline-block;
    font-size: calc(16 * var(--px));
    margin: 2px 2px;
    cursor: pointer;
    border-radius: calc(8 * var(--px));
    box-shadow: 0 calc(4 * var(--px)) calc(8 * var(--px)) rgba(0, 0, 0, 0.3);
    line-height: calc(16 * var(--px));
  }
  button:hover {
    background-color: #777;
    box-shadow: 0 calc(6 * var(--px)) calc(12 * var(--px)) rgba(0, 0, 0, 0.3);
  }
    
  button:active {
    background-color: #444;
    box-shadow: 0 2px calc(4 * var(--px)) rgba(0, 0, 0, 0.3);
  }
  
  button:disabled,
  button[disabled]{
    background-color: #888;
    color: #aaa;
    box-shadow: 0 0 0;
  }

  button.toggle:hover {
    background-color: #777;
    box-shadow: 0 calc(6 * var(--px)) calc(12 * var(--px)) rgba(0, 0, 0, 0.3);
  }

  button.toggle:active {
    background-color: #444;
    box-shadow: 0 2px calc(4 * var(--px)) rgba(0, 0, 0, 0.3);
  }

  button.toggle.active {
    background-color: #0089b3;
    box-shadow: 0 calc(4 * var(--px)) calc(8 * var(--px)) rgba(0, 0, 0, 0.3);
  }

  .hud, .ui-toolbar {
    max-width: max(var(--board, 0px), calc(640 * var(--px)));
    margin: 0 auto;
  }

  .ui-toolbar {
    display: flex;
    padding-top: calc(8 * var(--px));
    flex-wrap: wrap;
    flex-shrink: 1;
    gap: calc(4 * var(--px));
    align-items: center;
  }

  .toolbar-inline-select {
    height: calc(46 * var(--px));
    min-width: calc(140 * var(--px));
    padding: calc(10 * var(--px)) calc(12 * var(--px));
    margin: calc(4 * var(--px)) 2px;
    background-color: #555;
    border: none;
    border-radius: calc(8 * var(--px));
    color: #fff;
    font-size: calc(14 * var(--px));
    box-sizing: border-box;
    box-shadow: 0 3px calc(6 * var(--px)) rgba(0, 0, 0, 0.28);
  }

  .toolbar-inline-select:focus {
    outline: 2px solid #0089b3;
    background-color: #777;
  }

  .toolbar-inline-select:hover {
    background-color: #777;
    box-shadow: 0 calc(5 * var(--px)) calc(10 * var(--px)) rgba(0, 0, 0, 0.3);
  }

  .toolbar-inline-colors {
    display: inline-flex;
    align-items: center;
    flex-wrap: nowrap;
    gap: 3px;
    height: calc(46 * var(--px));
    padding: 3px calc(6 * var(--px));
    border: 1px solid rgba(0, 137, 179, 0.55);
    border-radius: calc(10 * var(--px));
    background-color: #555;
    box-shadow: 0 3px calc(6 * var(--px)) rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    box-sizing: border-box;
    flex: 0 0 auto;
    width: fit-content;
    max-width: max-content;
  }

  .toolbar-inline-colors:focus-within {
    box-shadow: 0 calc(5 * var(--px)) calc(10 * var(--px)) rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  }

  .toolbar-inline-colors input[type="color"] {
    background-color: rgba(0, 0, 0, 0.35);
    height: calc(20 * var(--px));
    width: calc(20 * var(--px));
    border-radius: calc(20 * var(--px));
    box-sizing: border-box;
    padding: 0;
    margin: 0;
  }

  span {
    color: #fff;
    font-size: calc(22 * var(--px));
    user-select: none;
  }

  p {
    color: #fff;
    margin: 2px calc(10 * var(--px));
    font-size: calc(14 * var(--px));
  }
  a {
    color: #dff;
  }

  input[type=number] {
    background-color: #555;
    border: none;
    color: #fff;
    padding: calc(10 * var(--px)) 0px;
    text-align: center;
    display: inline-block;
    font-size: calc(16 * var(--px));
    margin: calc(4 * var(--px)) 2px;
    border-radius: calc(8 * var(--px));
    line-height: calc(16 * var(--px));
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
    font-size: calc(16 * var(--px));
    padding: calc(15 * var(--px)) 2px calc(15 * var(--px)) calc(18 * var(--px));
  }

  input[type="color"] {
    background-color: #777;
    height: calc(24 * var(--px));
    width: calc(24 * var(--px));
    border-radius: calc(24 * var(--px));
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
    padding: calc(10 * var(--px));
    box-sizing: border-box;
    background-color: rgba(0, 0, 0, 0.2);
    overflow: auto;
    z-index: 10;
  }

  .mode-select-panel {
    position: relative;
    width: min(100%, calc(900 * var(--px)));
    display: flex;
    flex-direction: column;
    gap: clamp(calc(12 * var(--px)), 2.8cqw, calc(18 * var(--px)));
    padding: calc(14 * var(--px));
    border: 2px solid #0089b3;
    border-radius: calc(12 * var(--px));
    background-color: rgba(0, 0, 0, 0.35);
    box-sizing: border-box;
    margin: auto;
  }

  button.mode-play-btn {
    display: block;
    margin: 0 auto;
    padding: calc(14 * var(--px)) calc(48 * var(--px));
    font-size: clamp(calc(15 * var(--px)), 2cqw, calc(18 * var(--px)));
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

  .sandbox-setup-title {
    margin: 0 0 calc(4 * var(--px));
    text-align: center;
    color: #d5f4ff;
    font-size: clamp(calc(22 * var(--px)), 3.5cqw, calc(32 * var(--px)));
  }

  .sandbox-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: calc(14 * var(--px)) calc(20 * var(--px));
    margin: calc(12 * var(--px)) 0;
  }

  .sandbox-field {
    display: flex;
    flex-direction: column;
    gap: calc(4 * var(--px));
  }

  .sandbox-field label {
    font-size: calc(13 * var(--px));
    color: #aaa;
    letter-spacing: 0.04em;
  }

  .sandbox-number {
    width: 100%;
    padding: calc(6 * var(--px)) calc(10 * var(--px));
    background: #1a1a2e;
    border: 1px solid #444;
    border-radius: calc(6 * var(--px));
    color: #e0e0e0;
    font-size: calc(15 * var(--px));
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
    font-size: calc(13 * var(--px));
    color: #8df;
    margin-left: calc(4 * var(--px));
  }

  button.sandbox-back-btn {
    display: block;
    margin: calc(8 * var(--px)) auto 0;
    padding: calc(8 * var(--px)) calc(28 * var(--px));
    font-size: calc(14 * var(--px));
    background-color: transparent;
    border: 2px solid #555;
    color: #bbb;
    border-radius: calc(6 * var(--px));
    cursor: pointer;
  }

  button.sandbox-back-btn:hover {
    border-color: #888;
    color: #ddd;
  }

  .game-over-backdrop {
    position: fixed;
    inset: 0;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    padding: calc(10 * var(--px));
    box-sizing: border-box;
    overflow: auto;
    z-index: 10;
  }

  .game-over-panel {
    width: min(100%, calc(420 * var(--px)));
    margin: auto;
    padding: calc(10 * var(--px)) calc(12 * var(--px));
    box-sizing: border-box;
    border: 2px solid #0089b3;
    border-radius: calc(8 * var(--px));
    color: #fff;
    text-align: center;
    user-select: none;
    background-color: rgba(0, 0, 0, 0.85);
  }

  .high-scores {
    font-size: calc(13 * var(--px));
  }

  .high-scores .high-scores-note {
    margin: 0 0 calc(6 * var(--px));
  }

  .high-scores form {
    display: flex;
    justify-content: center;
    gap: calc(8 * var(--px));
    margin-bottom: calc(8 * var(--px));
  }

  .high-scores input {
    width: 6ch;
    padding: calc(6 * var(--px)) calc(8 * var(--px));
    background: #1a1a2e;
    border: 1px solid #0089b3;
    border-radius: calc(6 * var(--px));
    color: #fff;
    font: 700 calc(20 * var(--px)) monospace;
    letter-spacing: 0.3ch;
    text-align: center;
    text-transform: uppercase;
  }

  .high-scores button {
    padding: calc(6 * var(--px)) calc(12 * var(--px));
    font-size: calc(13 * var(--px));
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
    gap: calc(4 * var(--px));
    margin-bottom: calc(6 * var(--px));
  }

  .high-scores [hidden] {
    display: none;
  }

  .high-scores ol {
    display: grid;
    gap: calc(4 * var(--px));
    margin: 0;
    padding: 0;
    list-style: none;
    counter-reset: place;
    font-variant-numeric: tabular-nums;
  }

  .high-scores li {
    display: flex;
    align-items: center;
    gap: calc(10 * var(--px));
    padding: 3px calc(6 * var(--px));
    border-radius: calc(6 * var(--px));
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
    font-size: calc(13 * var(--px));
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
    gap: calc(10 * var(--px));
    justify-content: center;
    margin-top: calc(10 * var(--px));
  }

  button.game-over-action-primary {
    flex: 1;
    max-width: calc(160 * var(--px));
    padding: calc(10 * var(--px)) 0;
    font-size: calc(15 * var(--px));
    font-weight: 700;
    background-color: #0089b3;
  }

  button.game-over-action-primary:hover {
    background-color: #1aaad8;
  }

  @container (max-width: 640px) {
    .blocks4Gina {
      padding: calc(8 * var(--px));
    }

    button {
      padding: calc(12 * var(--px)) calc(16 * var(--px));
      font-size: calc(14 * var(--px));
      line-height: calc(14 * var(--px));
    }

    .ui-toolbar {
      padding-top: calc(6 * var(--px));
      gap: calc(6 * var(--px));
    }

    .toolbar-inline-select {
      height: calc(38 * var(--px));
      min-width: 0;
      padding: calc(8 * var(--px)) calc(10 * var(--px));
      margin: 0;
      font-size: calc(13 * var(--px));
    }

    .toolbar-inline-colors {
      height: calc(38 * var(--px));
      gap: calc(4 * var(--px));
      padding: 3px calc(5 * var(--px));
      width: fit-content;
      max-width: max-content;
    }

    .toolbar-inline-colors input[type="color"] {
      height: calc(18 * var(--px));
      width: calc(18 * var(--px));
      border-radius: calc(18 * var(--px));
    }
  }

  ${dialogStyles}
  dialog { box-sizing: border-box; z-index: 10; }
  dialog p { font-size: calc(16 * var(--px)); }
  dialog button { margin: 0; }
  dialog .primary { background-color: #0089b3; }
  dialog button:focus-visible { outline: 3px solid #8fdcf5; outline-offset: 2px; }

  ${startStyles}
  .start {
    position: fixed; /* to the whole box, as the menus are */
    z-index: 10;
    --fg: #fff;
    --bg: #16202b;
    --key: #46525e;
    --go: #0089b3;
    --veil: rgba(16, 24, 33, 0.88);
  }
  .start, .start * { box-sizing: border-box; }
  .start canvas { border: 0; }
  .start button { margin: 0; background-color: var(--key); font-weight: 600; box-shadow: none; }
  .start .play { background-color: var(--go); }
  .start button:hover { filter: brightness(1.15); }
  .start button:focus-visible { outline: 3px solid #8fdcf5; outline-offset: 2px; }
  .start h1 { margin: 0; color: #fff; }
  .start h1 svg { width: min(72cqw, 84cqh); }
  .start h2 { margin-top: auto; }
  .sub .high-scores { width: min(calc(288 * var(--px)), 100%); }
  .sub .mode { width: 100%; margin-bottom: calc(6 * var(--px)); text-align: left; }
  /* Eight modes, in two rows, or one where there's no height for two */
  .under .choices { display: grid; grid-template-columns: repeat(4, auto); gap: calc(6 * var(--px)); }
  .under .choices .choices { display: contents; }
  .under .choices button { min-height: calc(40 * var(--px)); padding: 0 calc(12 * var(--px)); font-size: calc(14 * var(--px)); }
  @container (max-width: 420px) {
    .under .choices button { padding: 0 calc(6 * var(--px)); font-size: calc(13 * var(--px)); }
  }
  @container (max-height: 400px) and (min-width: 600px) {
    .under .choices { grid-template-columns: repeat(8, auto); gap: calc(4 * var(--px)); }
    .under .choices button { min-height: calc(36 * var(--px)); padding: 0 calc(7 * var(--px)); font-size: calc(13 * var(--px)); }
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
