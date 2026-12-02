# Design rules

## Space budget

Owner's rule: *"normal text space is very important as this is chat room"*. Measured at 390×844:

| region | height |
| --- | --- |
| top bar | 54 |
| pitch card in match | 122 (collapses to 26) |
| thread | 470–717 |
| dock | 59–90 |

No game chrome before a match — the thread gets 717 of 844. Tapping the score strip collapses the pitch.

## Type scale

Three sizes: 15px title, 14px body, 12px system. Timestamps 10.5px. The score is the only display element, 21px
tabular. Anything under 12px is decoration and must not carry meaning.

## The pitch reads only as a close-up

A wide stadium strip at 92px is confetti — two independent reviewers scored it 3–4/10. What works: one big foreground
batter, one small bowler, one set of stumps; high-contrast silhouettes on mid-green; no ad micro-text; a ball big
enough to see (6 units ≈ 3px radius) with a trail.

## Feedback timing

Banner, sound and haptics fire on the contact frame (66%). Big banner only for FOUR (teal) / SIX (gold) / OUT (red);
0/1/2/3 ride the commentary and the score pill.

## Message grammar

- system line: centred, blue, 12px, no avatar
- player bubble: avatar, coloured handle, timestamp
- commentator bubble: mic avatar, no handle, tinted, ball-type tag
- score pill: centred mono chip
- reaction: emoji chip

A fifth style invented for one message is how a chat starts looking like a form.

## Touch and keyboard

42px minimum on every control. `visualViewport` resize sets the room height so the composer never hides under the
keyboard. Safe-area insets pad the bar and the dock.
