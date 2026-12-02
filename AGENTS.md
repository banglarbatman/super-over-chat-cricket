# AGENTS.md — read before touching the code

This is a live game at https://banglarbatman.com/cricket/ (WordPress page 568). Nine things will save you an afternoon.

## 1. Build, never hand-write the page
`src/build.py` assembles four JS modules into `shell.html`, runs `node --check`, scopes the CSS under `#cricketduel`,
base64-encodes the JS and POSTs it. Hand-editing the WordPress page corrupts the script (`docs/publishing.md`).

## 2. Verify with a real browser, not an HTTP 200
CDP at 390×844, dpr 3. Assert `typeof window.__cricket === "object"`, then drive the loop to a terminal state.
Click with coordinates (`click_at_xy`) and confirm with `document.elementFromPoint`: a theme overlay can swallow every
tap on a button that `.click()` presses happily.

## 3. The test hook is part of the product
`window.__cricket` exposes `state`, `resolve`, `outcomeKind`, `beginMatch`, `runCommand`, `openSetup`, `bal`, `roster`
and `_t` (innings primitives). It is how you sample 9 matchups × 4000 without 36,000 clicks. Keep it.

## 4. Fairness lives in one table
`MATRIX` in `core.js`: every delivery × shot is a weight distribution over `{W,0,1,2,3,4,6}`. Difficulty is two
multipliers (`wMul`, `bMul`), applied then normalised. Change balance there and re-measure aggregate runs and wickets,
never a single ball.

## 5. Timeouts must be deterministic
Batter times out → block. Bowler times out → short ball (highest expected runs against it). Random auto-picks destroy
trust. Both are announced in the thread.

## 6. Every cap must be reachable
`maxWkts = 3` on a one-batter roster ended the innings on the first wicket. Wickets = size of the bigger side, at
least 3 for a solo innings; the roster only shrinks while `alive.length > 1`.

## 7. Escape names at the boundary
`addSys` uses `innerHTML`. `cleanName()` strips `<>"'&` and backtick and caps at 16 characters on every entry point.

## 8. Mobile owns the viewport
`#cricketduel` is `position:fixed; inset:0; z-index:2147483000; margin:0!important; max-width:none!important`.
The margin is not paranoia: the theme applies `margin:0 280px; max-width:720px` to content blocks, which drags the
overlay off-centre and lets the sidebar eat taps.

## 9. Claude review via the opencode gateway
See `docs/environment.md` §6: it needs an `x-opencode-session` header and a large `max_tokens`, because reasoning
tokens come out of the same budget (3000 → `content: null`, `finish_reason: "length"`).
