# Blocks4Gina

Gina was playing blocks at 1001games, I thought the game was ugly and it would be fun to make my own. Mostly I'm just playing around with making a game using canvas api.

![Blocks4Gina](screenshot.webp)

## Put it on your site

Unzip the [latest release](https://github.com/dbulk/blocks-for-gina/releases/latest) into a folder on your site, load its script, and put the game where you want it:

```html
<script type="module" src="/blocks4gina/blocks4gina.js"></script>
<blocks-4-gina style="height: 700px"></blocks-4-gina>
```

It fills the box it's given, so give it a height. The `index.html` in the folder plays it on a page of its own. Saved games, high scores and settings are kept in `localStorage` under `b4g`.

### Sound

By itself the game has its own music and sound toggles. Set `music-volume` or `effects-volume`, from 0 to 1, and it uses that and hides the toggle for it. The element's `channels` property lists the sounds it has, `['effects', 'music']` here.

```js
const game = document.querySelector('blocks-4-gina');
game.setAttribute('effects-volume', '0.5');
game.setAttribute('music-volume', '0.3');
```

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

[MIT](LICENSE), except the music: Permafrost by [Scott Buckley](https://www.scottbuckley.com.au), CC-BY 4.0.
