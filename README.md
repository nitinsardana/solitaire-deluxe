# Solitaire Riviera

Classic Klondike Solitaire on a seaside terrace. Dawn breaks when the cards are dealt, the sun crosses the sky as you fill the suits, and the stars and fireworks come out when you win.

**Play:** https://nitinsardana.github.io/solitaire-deluxe/

- Standard Klondike rules and scoring, draw one or draw three.
- Every deal can be won. If a wrong turn closes off the win, the player holds up a sign that takes you back.
- Hints follow a line that is known to win.
- No accounts, no tracking, no network requests. Your game and record stay in your own browser.

Plain HTML, CSS and JavaScript with nothing to install: open `index.html`, or run the tests with `node --test`.

| File | What it does |
|---|---|
| `game.js` | Rules and scoring |
| `solver.js` | Decides whether a position can still be won |
| `ui.js` | Table, controls, hints |
| `scene.js` | The view, sparks and fireworks |
| `cards.js`, `player.js` | Card art and the person at the table |
| `sound.js` | Sounds, made in the browser |
| `font.js` | League Spartan, SIL Open Font License (`FONT-LICENSE.txt`) |
