# Super Over — chat cricket

A one-file browser game that lives inside a chat thread. Two to twelve people at a table, fifty coins each, one to
five overs a side, hidden simultaneous picks, a probability outcome matrix, a canvas pitch band, synthesised sound —
and a WordPress deployment that survives the site's text filters.

Live: https://banglarbatman.com/cricket/

This repo exists so a second agent (or a human) can rebuild and redeploy the whole thing.
Start with `AGENTS.md` if you are an agent, then `docs/environment.md` (the machine), `docs/architecture.md`
(the code), `docs/publishing.md` (the deploy) and `docs/lessons.md` (the traps).

## What is in the box

| Path | What it is |
| --- | --- |
| `dist/game.html` | the shipped single file — HTML + CSS + JS, no dependencies |
| `src/shell.html` | markup + CSS with a `/*__JS__*/` placeholder |
| `src/core.js` | state, fairness matrix, coins, commentary, sound |
| `src/scene.js` | the canvas pitch band and its animation |
| `src/game.js` | innings lifecycle, turn loop, settlement |
| `src/ui.js` | thread rendering, setup sheet, timers, commands, boot |
| `src/build.py` | assemble → syntax gate → scope CSS → base64 JS → publish |

## Build and run locally

```bash
cd src
python3 build.py                 # writes ../dist/game.html
cd .. && python3 -m http.server 8899
# open http://127.0.0.1:8899/dist/game.html
```

`python3 build.py --publish` does the same and POSTs to WordPress (needs `WP_USERNAME` and `WP_APP_PASSWORD` in
`~/.hermes/.env`, and `WP_PAGE_ID` if it is not 568).

## The game in one paragraph

The room opens as a plain chat. A bot message carries one button; the setup sheet asks opponent (players or bot),
format (1v1 → 6v6), overs (1–5), difficulty, and who is playing. Coins are staked at `start`, the pot goes to the
winning side. Batting order and the bowler for each over are chosen on a 15-second clock with safe defaults. Every
ball both sides pick in secret; the referee resolves it against a 3×3 weight matrix, so any delivery can produce
anything — a good-length ball can still go for six, a short ball can still be a wicket.

## Non-negotiables

1. The chat is the product: no game chrome until a table starts, the pitch never exceeds ~20% of the screen.
2. Fairness is provable: both picks hidden until both are locked, revealed in one message.
3. Feedback fires at contact, not at kickoff.
4. Ship through the build script. Never hand-edit the WordPress page.
