# Architecture

One HTML file. Four JS modules concatenated: `core` → `scene` → `game` → `ui`. No framework; the build tooling is a
120-line Python script.

## State (core.js)

```js
state = {
  phase,        // idle | play | break | done
  mode,         // '2p' | 'team' | 'bot'
  overs, maxWkts, diff,
  inn,          // current innings
  inningNo, target, first,
  names,        // id -> display name
  teams,        // { A:[ids], B:[ids] }
  players, pot, stake, sound
}
```

An innings:

```js
{ team, order:[ids], alive:[ids], runs, wkts, balls, bowler, batter }
```

`balls` is the only clock. Overs are `floor(balls/6) + "." + (balls%6)`.

## Fairness (core.js `MATRIX`)

Nine cells, each a weight distribution over wicket / 0 / 1 / 2 / 3 / 4 / 6. Two multipliers tilt it before
normalisation.

| matchup | wicket | boundary | shape |
| --- | --- | --- | --- |
| short + pull | 5% | 67% | the reward for reading the short ball |
| short + block | 2% | 2% | safe, but can still yield 2–3 |
| short + drive | 42% | 19% | punishment for the wrong shot |
| good + pull | 40% | 22% | top-edge territory |
| good + block | 2% | 4% | the percentage play |
| good + drive | 12% | 30% | half-chance, real reward |
| full + pull | 45% | 10% | through the gate |
| full + block | 3% | 4% | mostly a single |
| full + drive | 6% | 64% | reward for reading the full ball |

Aggregates per innings (400 matches each): Casual 10.1 runs / 0.65 wickets, Normal 6.2 / 1.64, Brutal 4.7 / 0.63.

## Turn loop (game.js)

```
nextBall()
  ├─ at an over boundary (balls % 6 === 0) → nominate bowler, 15s, previous bowler excluded
  ├─ ask bowler (15s → short ball)            [bot: weighted random, no three in a row]
  ├─ handoff curtain if batter is another human
  ├─ ask batter (15s → block)
  ├─ Scene.play(delivery, shot, outcome, 1650ms, onContact)
  │     onContact fires at 66% → sound + banner + haptics
  ├─ applyBall, commentary message, score pill
  └─ innings over ? endInnings : nextBall
```

`state.gen` invalidates in-flight promises: every await re-checks it, so a new match cannot be joined by an old loop.

## The pitch band (scene.js)

800×190 scene units in a 390×88 CSS box (`aspect-ratio: 800/190`). Camera behind the striker: batter at x 596 and
130 units tall with pads, helmet and bat; stumps at x 540; bowler at x 262 running in and releasing from the raised
arm; pitch trapezoid (352,78)-(476,78) to (196,190)-(672,190); ball r=6 with a five-frame fading trail and a contact
ring.

`ballAt(seq, u)` maps timeline to position: run-up 0–0.24, flight 0.24–0.48, bounce 0.48–0.60, contact 0.60–0.66,
outcome 0.66–1.0. Outcome paths differ: six arcs off the top, four skims right, caught loops to a fielder, bowled
runs into the stumps and breaks them.

## Interface (ui.js)

`addSys` (centred line), `addMsg` (avatar + bubble; `voice` variant gets a mic and no name), `addPill` (score chip),
`setQuick`, `curtain` (bottom sheet for handoff / order / bowler), `flash` (solid banner chip), `startTimer` (3px bar).
The setup sheet is a full-screen panel inside the room: opponent, format, overs, difficulty, players, summary, CTA.

## Coins

Wallet per name in `localStorage` (`so.wallet.v2`), created lazily at 50 on first read. Stake is deducted at `start`,
not at join. Pot = stake × players, paid once with `state.pot` zeroed in the same block. Ties refund.
