/* Card artwork, drawn as SVG text so the same art serves the table and the winning cascade. */
(function (root) {
  const { suit, rank, isRed } = root.Klondike;
  const RED = '#cf2f2a', INK = '#10283f', GOLD = '#f5b82e', PAPER = '#fffdf8', SKIN = '#fbd3ae', TEAL = '#0f6f7c', DEEP = '#0b4657', LEAF = '#2f8a5c';
  const FONT = "'League Spartan', 'Futura', 'Century Gothic', sans-serif";
  const LABEL = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const PATH = [
    'M12 1.5C14 6 21.5 10 21.5 15c0 2.7-2 4.5-4.4 4.5-1.5 0-2.8-.6-3.6-1.8.2 2.1 1 3.7 2.5 4.8H8c1.5-1.1 2.3-2.7 2.5-4.8-.8 1.2-2.1 1.8-3.6 1.8C4.5 19.5 2.5 17.7 2.5 15 2.5 10 10 6 12 1.5Z',
    'M12 22C5 16 1.5 12 1.5 7.8 1.5 4.7 3.9 2.5 6.7 2.5 9 2.5 11 3.8 12 6c1-2.2 3-3.5 5.3-3.5 2.8 0 5.2 2.2 5.2 5.3C22.5 12 19 16 12 22Z',
    'M12 1.5a5 5 0 0 1 4.2 7.7 5 5 0 1 1-2.7 8.4c.2 2.2 1 3.8 2.5 4.9H8c1.5-1.1 2.3-2.7 2.5-4.9a5 5 0 1 1-2.7-8.4A5 5 0 0 1 12 1.5Z',
    'M12 1 20.5 12 12 23 3.5 12Z',
  ];
  const pip = (s, x, y, size, fill, flip) =>
    `<path d="${PATH[s]}" fill="${fill}" transform="translate(${x} ${y})${flip ? ' rotate(180)' : ''} scale(${size / 24}) translate(-12 -12)"/>`;

  const L = 31, C = 50, R = 69;
  const four = [[L, 42], [R, 42], [L, 98], [R, 98]];
  const eight = [...four, [L, 60.7], [R, 60.7], [L, 79.3], [R, 79.3]];
  const SPOTS = {
    2: [[C, 42], [C, 98]], 3: [[C, 42], [C, 70], [C, 98]], 4: four, 5: [...four, [C, 70]],
    6: [...four, [L, 70], [R, 70]], 7: [...four, [L, 70], [R, 70], [C, 56]],
    8: [...four, [L, 70], [R, 70], [C, 56], [C, 84]], 9: [...eight, [C, 70]], 10: [...eight, [C, 51], [C, 89]],
  };

  // Half a court figure, standing on the card's middle line (y = 70). The other half is this one turned over.
  function courtHalf(r, s, main) {
    const red = main === RED, other = red ? INK : RED, trim = red ? TEAL : '#5fb7bd';
    const stripes = [20, 27, 34, 66, 73, 80].map(x => `<path d="M${x} 71V${x > 50 ? 71 - (88 - x) * .42 : 71 - (x - 12) * .42}" stroke="${trim}" stroke-width="2.2"/>`).join('');
    const robe = `<path d="M12 70V66Q18 56 36 54H64Q82 56 88 66V70Z" fill="${main}"/>${stripes}
      <path d="M31 55 50 71 40 54Z" fill="${GOLD}"/><path d="M69 55 50 71 60 54Z" fill="${GOLD}"/>
      <path d="M41 54 50 66 59 54Z" fill="${PAPER}"/><path d="M28 57.5Q22 60 20 70M72 57.5Q78 60 80 70" fill="none" stroke="${GOLD}" stroke-width="1.6"/>`;
    const eyes = `<path d="M43.5 47.8Q45.5 46.2 47.5 47.8M52.5 47.8Q54.5 46.2 56.5 47.8" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/><circle cx="45.6" cy="49" r="1.1" fill="${INK}"/><circle cx="54.4" cy="49" r="1.1" fill="${INK}"/><path d="M50 48.5 49 52.3H50.6" fill="none" stroke="#c98d62" stroke-width=".9"/>`;
    const face = `<path d="M41.5 43H58.5V51Q58.5 59.5 50 59.5 41.5 59.5 41.5 51Z" fill="${SKIN}"/>${eyes}<circle cx="43.6" cy="52.6" r="1.7" fill="#f0a184" opacity=".7"/><circle cx="56.4" cy="52.6" r="1.7" fill="#f0a184" opacity=".7"/>`;
    if (r === 11) return `${robe}<path d="M37 42H63Q65 50 62 56 58 55 57 47H43Q42 55 38 56 35 50 37 42Z" fill="${GOLD}"/>${face}
      <path d="M47.5 55.4Q50 57 52.5 55.4" fill="none" stroke="${RED}" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M35 44Q36 34 50 34.5 64 34 65 44Z" fill="${other}"/><path d="M35 44.5Q50 40 65 44.5V41.5Q50 37 35 41.5Z" fill="${GOLD}"/>
      <path d="M61 41Q77 33 78 47 68 50 61 41Z" fill="${trim}"/><path d="M62 41.5Q71 41 77 46" fill="none" stroke="${PAPER}" stroke-width=".9"/>
      <path d="M24 70V40" stroke="${INK}" stroke-width="1.8"/><path d="M24 34 27.5 41 24 45 20.5 41Z" fill="${GOLD}"/>`;
    if (r === 12) return `${robe}<path d="M35 61Q32 40 50 40 68 40 65 61L58 57.5V46H42V57.5Z" fill="${other}"/>${face}
      <path d="M47.6 55.5 49 54.6 50 55.1 51 54.6 52.4 55.5 50 57.3Z" fill="${RED}"/>
      <path d="M37 43 34.5 34.5 42 38.5 50 33.6 58 38.5 65.5 34.5 63 43Q50 39.5 37 43Z" fill="${GOLD}"/>
      <circle cx="50" cy="38.5" r="1.7" fill="${main}"/><circle cx="42.5" cy="40.4" r="1.2" fill="${trim}"/><circle cx="57.5" cy="40.4" r="1.2" fill="${trim}"/>
      <path d="M42 62Q50 67 58 62" fill="none" stroke="${GOLD}" stroke-width="1.3" stroke-dasharray="1.6 1.2"/>
      <path d="M76 70Q77 58 75 50" fill="none" stroke="${LEAF}" stroke-width="1.6"/><path d="M76 60Q82 57 83 52 77 53 76 60Z" fill="${LEAF}"/>
      ${[0, 72, 144, 216, 288].map(a => `<ellipse cx="75" cy="43.4" rx="2.5" ry="3.8" fill="${main}" transform="rotate(${a} 75 47)"/>`).join('')}<circle cx="75" cy="47" r="1.9" fill="${GOLD}"/>`;
    return `${robe}${face}<path d="M38.5 45H43L45.5 53.5Q50 51.5 54.5 53.5L57 45H61.5V56Q57 66 50 68 43 66 38.5 56Z" fill="${other}"/>
      <path d="M47.5 56Q50 57.6 52.5 56" fill="none" stroke="${PAPER}" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M36.5 44V34L42.5 38.6 46 33.6H54L57.5 38.6 63.5 34V44Q50 40.5 36.5 44Z" fill="${GOLD}"/><path d="M36.5 44.5Q50 41 63.5 44.5V42Q50 38.5 36.5 42Z" fill="${main}"/>
      <path d="M50 34.2V39.6M47.6 36.6H52.4" stroke="${main}" stroke-width="1.6"/>
      <path d="M24 70V46" stroke="${GOLD}" stroke-width="2.4"/><circle cx="24" cy="42" r="4.2" fill="${main}"/><path d="M19.8 42H28.2M24 37.8V33.5M22 35.4H26" stroke="${GOLD}" stroke-width="1.5"/>`;
  }

  const main = col => (col === RED ? '#ffe6ad' : '#cfeaec');

  const wrap = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140" width="100" height="140">
    <rect x=".5" y=".5" width="99" height="139" rx="10" fill="${PAPER}" stroke="#c4c9cc"/>${body}</svg>`;

  // small = phone-sized cards: bigger corner, one large suit instead of many tiny ones.
  function face(c, small) {
    const s = suit(c), r = rank(c), col = isRed(c) ? RED : INK;
    const size = small ? 37 : 27, base = small ? 32 : 26;
    const corner = `<text x="${small ? 5 : 7}" y="${base}" font-family="${FONT}" font-weight="700" font-size="${size}" fill="${col}"${r === 10 ? ` textLength="${small ? 39 : 28}" lengthAdjust="spacingAndGlyphs"` : ''}>${LABEL[r]}</text>`
      + pip(s, small ? (r === 10 ? 72 : 64) : (r === 10 ? 47 : 43), small ? 20 : 17, small ? 28 : 18, col);
    let art;
    if (r > 10) {
      const half = courtHalf(r, s, col);
      art = `<g transform="${small ? 'translate(0 16)' : ''}"><rect x="12" y="32" width="76" height="76" rx="5" fill="${main(col)}"/>
        ${half}<g transform="rotate(180 50 70)">${half}</g></g>`;
    } else if (small) art = pip(s, 50, 90, 62, col);
    else if (r === 1) art = pip(s, 50, 70, 54, col);
    else art = SPOTS[r].map(([x, y]) => pip(s, x, y, 17, col, y > 70)).join('');
    return wrap(art + corner + (small ? '' : `<g transform="rotate(180 50 70)">${corner}</g>`));
  }

  // Lemons over a wave border. The border is what shows when cards are stacked, so it carries the pattern.
  function back() {
    const lemon = (x, y, turn) => `<g transform="translate(${x} ${y}) rotate(${turn})">
      <path d="M0 -9Q12 -22 25 -15 17 -3 0 -9Z" fill="${LEAF}"/><path d="M0 -9Q-11 -21 -22 -13 -13 -3 0 -9Z" fill="#48a873"/>
      <path d="M0 -10Q11 -9 11 3 10 13 3 15L0 19 -3 15Q-10 13 -11 3 -11 -9 0 -10Z" fill="${GOLD}"/><path d="M-6 -3Q-8 3 -5 8" fill="none" stroke="#ffe08a" stroke-width="2.4" stroke-linecap="round"/></g>`;
    let waves = '';
    for (let i = 0; i < 8; i++) waves += `<circle cx="${10.3 + i * 11.35}" cy="11" r="4.6" fill="none" stroke="${GOLD}" stroke-width="1.5"/><circle cx="${10.3 + i * 11.35}" cy="129" r="4.6" fill="none" stroke="${GOLD}" stroke-width="1.5"/>`;
    return wrap(`<rect x="4.5" y="4.5" width="91" height="131" rx="6.5" fill="${DEEP}"/>${waves}
      <rect x="10" y="20" width="80" height="100" rx="4" fill="${TEAL}" stroke="${GOLD}" stroke-width="1.3"/>
      ${lemon(35, 47, -18)}${lemon(66, 70, 14)}${lemon(35, 97, -14)}
      <circle cx="68" cy="36" r="2.2" fill="${GOLD}"/><circle cx="34" cy="71" r="2.2" fill="${GOLD}"/><circle cx="67" cy="104" r="2.2" fill="${GOLD}"/>`);
  }

  root.CardArt = { face, back, pip, LABEL };
})(self);
