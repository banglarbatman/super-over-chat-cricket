# Publishing to WordPress

`src/build.py` is the only supported path.

## What it does

1. Reads `shell.html` and `core/scene/game/ui.js`.
2. Runs `node --check` on the concatenated JS and aborts on a syntax error.
3. Scopes every CSS rule under `#cricketduel` (keyframes untouched; `body`/`:root`/`html` map to the wrapper).
4. Writes `dist/game.html` (plain, unscoped, for local play).
5. Base64-encodes the JS and appends the boot loader.
6. Asserts the markup/CSS half contains no `&`.
7. `--publish` POSTs to `wp-json/wp/v2/pages/568` and prints the link.

```bash
cd src
python3 build.py              # build only
python3 build.py --publish    # build + POST
```

## Verifying a publish

```js
typeof window.__cricket === 'object'           // the script actually ran
document.querySelectorAll('.qb').length === 3  // the dock rendered
// then: play one ball end to end, check thread + pill + pitch
```

Always cache-bust: `?nc=` + timestamp.

## Do not

- Paste HTML into the WordPress editor by hand.
- Publish with `&` anywhere in the markup/CSS.
- Upload the JS as a media file — WP rejects `.js`.
- Assume a 200 means it works: check `window.__cricket` and a real tap.
