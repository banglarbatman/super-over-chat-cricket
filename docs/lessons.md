# Lessons (each cost real time)

1. **A wicket cap the roster cannot reach is a lie.** `maxWkts = 3` with one batter ended the innings on the first
   wicket. Splice the roster only while `alive.length > 1`; give a solo innings at least 3 wickets.
2. **Cricket notation is not a ratio.** `(balls/6).toFixed(1)` prints `0.2` after one ball. Use
   `floor(b/6) + "." + (b%6)`.
3. **Templates render before the first ball.** `PLAYER NULL BATTING` came from a striker set only inside `nextBall`.
4. **`position:fixed` inside a transformed ancestor is not viewport-fixed.** The `left:50%;translateX(-50%)`
   centring made the fullscreen room smaller than the screen.
5. **A theme can out-stack your app.** `elementFromPoint` at the main button returned `UL.wp-block-social-links`: a
   sticky sidebar with `z-index:10` swallowed every tap while `.click()` still worked in automation.
6. **A layout rule can out-margin your overlay.** The same theme sets `margin:0 280px; max-width:720px` on content
   blocks, so `inset:0` rendered 720px wide. `!important` on margin/max-width/width.
7. **Quick replies vanish during animation.** Keep the dock height stable and the placeholder honest
   (`ball in progress…`), never "tap an option above" when there are none.
8. **Unescaped names are XSS.** `addSys` uses `innerHTML`; `cleanName()` at every boundary.
9. **A 406 from the REST route is the WAF, not your JSON.** `sleep(` was read as a SQL-injection signature.
10. **Reasoning tokens eat `max_tokens`.** Claude returned `content: null` at 3000 because it spent the budget
    thinking.
11. **The pitch reads only as a close-up.** A wide stadium at 92px scores 3–4/10.
12. **Feedback at kickoff looks decorative.** Put the banner and the sound on the contact frame.
