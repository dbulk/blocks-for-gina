# Blocks4Gina

Gina was playing blocks at 1001games, I thought the game was ugly and it would be fun to make my own. Mostly I'm just playing around with making a game using canvas api.

![Blocks4Gina](screenshot.webp)

## Put it on your site

Unzip the [latest release](https://github.com/dbulk/blocks-for-gina/releases/latest) into a folder on your site and frame it:

```html
<iframe src="/blocks4gina/" title="Blocks4Gina" width="100%" height="700"></iframe>
```

It fits whatever size the frame is. Saved games, high scores and settings are kept in `localStorage` under `b4g`.

### Volume

By itself the game has its own sound controls. A page that frames it can set the volume instead: the game says so when it starts, and takes a volume from 0 to 1 whenever the page sends one.

```js
const frame = document.querySelector('iframe');
addEventListener('message', ({ source, data }) => {
  if (source === frame.contentWindow && data?.type === 'game:uses' && data.services.includes('volume')) {
    source.postMessage({ type: 'host:volume', volume: 0.5 }, '*');
  }
});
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
