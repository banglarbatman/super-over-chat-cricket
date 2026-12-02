1. **PROBLEM:** At 390px wide the canvas is about 73px tall. Stumps are roughly 15px, figures are about 15px, and the 3.4-unit ball is under 2px, so the delivery is unreadable. / **FIX:** On phones, crop the camera to the pitch (about x 220–640) and scale figures and ball up so the ball radius is at least 6px on screen.

2. **PROBLEM:** The top 30% is crowd and ad board, and the pitch is a flat trapezoid along the bottom edge, so it reads as a generic green strip. / **FIX:** Cut the stand to about 18% of the height and draw a narrow strip receding from bowler to stumps, with a visible bowling crease and a ball-path shadow on the pitch.

3. **PROBLEM:** Feedback is out of sync. The banner fires at t=0, the bat sound at 780ms, and the ball's contact is at about u=0.70 (roughly 1190ms of a 1700ms animation). The result is revealed before the ball is bowled. / **FIX:** Drive the banner, SFX, and commentary from one contact callback fired at u=0.70 inside `Scene.play`.

4. **PROBLEM:** OUT, FOUR, SIX, THREE, TWO, SINGLE, and DOT BALL all get the same 26px banner for 950ms, with no colour coding and no haptics. Dots and singles dilute the big moments. / **FIX:** Reserve the banner for FOUR, SIX, and OUT with distinct colours (teal, gold, red), show smaller inline pills for other outcomes, add `navigator.vibrate` on wickets and boundaries, and hold the banner about 1.2s.

5. **PROBLEM:** The chat uses about ten font sizes (9.5 to 15px) across bubbles, system lines, timestamps, mono pills, and strip labels, so nothing ranks. / **FIX:** Collapse to three sizes: 15px for names and titles, 14px for body, and 12px for system and meta, with timestamps as the only 11px element.

6. **PROBLEM:** In the score strip, the 10px uppercase "BATTING" label and the 13px score carry about equal weight, and the overs figure is tiny grey mono. / **FIX:** Make the score the dominant element at about 22px tabular bold, with the label at 11px and overs at 12px beside it.

7. **PROBLEM:** Touch targets are 32–36px (☰, send, composer icon, ✕, the remove button), below the 44px minimum. The menu sits top-left, out of thumb reach. / **FIX:** Use 44px targets and move the menu and "Open a table" actions into the bottom dock, keeping the top bar for read-only status.

8. **PROBLEM:** The mobile room is `position:fixed; inset:0` with no keyboard handling. On iOS, a focused input can sit under the keyboard, and the card pushes the thread. / **FIX:** Track `visualViewport` resize and scroll to set a `--kb` CSS variable that pads the dock, scroll the composer into view on focus, and apply safe-area insets on both sides.

9. **PROBLEM:** `addSys` inserts raw strings via `innerHTML`, and several calls pass unescaped player names (the "batting" line, "ran out of time", the "can't start" list). This is an XSS path through the name field. / **FIX:** Make `addSys` use `textContent` by default, use a separate helper for trusted markup, and escape every name at the input boundary.

10. **PROBLEM:** Everything is a global. One `startTimer`/`stopTimer` pair serves innings, batting order, and bowler nomination, so one flow can clear another's timer. The `Scene` loop also redraws the full static scene every frame even when idle. / **FIX:** Wrap match state in one controller with a single cancellable timer per phase and a `pick()` promise invalidated by `gen`, separate rules (`resolveBall`, `applyBall`) from rendering, pre-render the static stand and pitch to an offscreen canvas, and run the rAF loop only while the card is visible or animating.