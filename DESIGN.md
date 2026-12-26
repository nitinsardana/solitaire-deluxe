# Design

World: a 1930s Riviera travel poster. Flat layered shapes, bold light, lemons, a striped shirt.

Creative risk: the sky is the progress bar. `scene.js` sets the hour from how many of the 52 cards are home: dawn, morning, noon, sunset, dusk, then a starry night with fireworks at the win.

- Deep navy `#0b2a42` (panels), ink `#10283f`, lemon `#f5b82e` (main action, hint, drop target, the player's sign), teal `#0f6f7c` (card backs, switches), red `#cf2f2a`, paper `#fffdf8`. Scene colours for each hour are in `PAINT` in `scene.js`.
- Type: League Spartan 700 and 500, bundled in `font.js`.
- Text over the view always sits on a navy panel, so contrast holds at every hour. Cards are never tinted.
- Rank and suit sit side by side so stacked cards read at a glance. Small cards use one large suit.
- The player never covers a card or takes a click. The sign covers only their shirt.
- Motion: cards rise and lean as they travel, held runs trail behind the pointer, cards going home give sparks and a rising note. The deal and the win are the two big moments. Reduced motion turns all of it off.
- Phones: a four-button dock within thumb reach. Sideways: stock and foundations move to the sides.
