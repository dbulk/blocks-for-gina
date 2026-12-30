# Blocks4Gina

Gina was playing blocks at 1001games, I thought the game was ugly and it would be fun to make my own. Mostly I'm just playing around with making a game using canvas api.

![Blocks4Gina](screenshot.webp)

## Put it on your site

Unzip the [latest release](https://github.com/dbulk/blocks-for-gina/releases/latest) into a folder on your site, load its script, and put the game where you want it:

```html
<script type="module" src="/blocks4gina/blocks4gina.js"></script>
<blocks-4-gina style="height: 700px"></blocks-4-gina>
```

It fills the box it's given, so give it a height. The `index.html` in the folder plays it on a page of its own. `icon.svg` and `apple-touch-icon.png` are the game's icons, for your pages to use. Saved games, the player's ten best in each mode, their initials and settings are kept in `localStorage`, under keys starting with `b4g`.

### Your name or logo

Set `byline` for a text under the game's name, and `credits-logo` for a logo on the credits page. With `credits-logo-dark` too, it shows whichever logo suits its background:

```html
<blocks-4-gina byline="by Us" credits-logo="/logo.svg"></blocks-4-gina>
```

### Sound

By itself the game has its own music and sound toggles. Set `music-volume` or `effects-volume`, from 0 to 1, and it uses that and hides the toggle for it. The element's `channels` property lists the sounds it has, `['effects', 'music']` here.

```js
const game = document.querySelector('blocks-4-gina');
game.setAttribute('effects-volume', '0.5');
game.setAttribute('music-volume', '0.3');
```

### High scores

By itself the game shows only the player's own ten best. To have public scores, set the element's `scores` property to an object that keeps them:

```js
await customElements.whenDefined('blocks-4-gina');
document.querySelector('blocks-4-gina').scores = {
  start () {}, // a game has begun, or a saved one was resumed
  async top (board) { return { week: [], all: [{ initials: 'ABC', score: 500 }] }; },
  async submit (board, initials, score) { /* store it, and return the same as top() */ }
};
```

- `board` is `classic`, `timed`, `sprint`, `antigravity`, `cascade` or `precision`. Sandbox and Infinite have no public scores.
- Each table has up to ten scores, highest first.
- The game asks for three initials, A to Z, when a score makes either table, and then calls `submit`.
- To turn down some initials, throw an error whose `name` is `InitialsError`, and the game asks for others. After any other error it shows the player's own scores.
- Scores come from the browser, so anyone can make one up. `scores.json`, beside the script, helps you turn down the unbelievable ones: it has the `most` for each board, about three times a near-perfect game. Games can be closed and resumed, so it sets no rate.

## Development

- Install dependencies: `npm install`
- Run dev server: `npm run dev`
- Typecheck: `npm run typecheck`
- Test: `npm run test`
- Build: `npm run build`

## Docs

- docs/CODE_MAP.md (start here)
- docs/ARCHITECTURE.md
- docs/REFACTOR_GUARD_CHECKLIST.md
- docs/EXTENDING_GAME.md
- docs/MODE_EXTENSION_API.md
- roadmap.md

## License

[MIT](LICENSE), except the music, which isn't ours: [Permafrost](https://www.scottbuckley.com.au/library/permafrost/) by [Scott Buckley](https://www.scottbuckley.com.au), released under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). If you use the game with its music, keep that credit. It's also in [CREDITS.md](CREDITS.md), which comes with the release.

The logo's lettering is from Rubik Mono One by Hubert and Fischer, under the SIL Open Font License.
