/* The person sitting at the table. Purely for company: they never cover a card or take a click. */
(function (root) {
  const INK = '#10283f', SKIN = '#b9764a', SHADE = '#9c5f39', HAIR = '#2b1a1c', TOP = '#fffaf0', STRIPE = '#17506b', LEMON = '#f5b82e', CARD = '#0f6f7c';
  const card = (x, y, turn, cls = '') => `<g${cls && ` class="${cls}"`}><g transform="translate(${x} ${y}) rotate(${turn})">
    <rect x="-13" y="-38" width="26" height="37" rx="4" fill="#fff" stroke="${INK}" stroke-opacity=".3"/><rect x="-10" y="-35" width="20" height="31" rx="2" fill="${CARD}"/>
    <ellipse cy="-19.5" rx="4.5" ry="6" fill="${LEMON}"/></g></g>`;
  const curls = [[122, 50, 12], [125, 35, 13], [137, 23, 14], [152, 19, 14], [166, 25, 13], [176, 37, 12], [178, 51, 11]];

  document.getElementById('player').innerHTML = `
  <svg viewBox="40 0 220 150" preserveAspectRatio="xMidYMax meet" role="img" aria-label="A person sitting at the table, playing cards">
    <g class="body">
      <clipPath id="shirt"><path d="M92 152Q90 108 128 99H172Q210 108 208 152Z"/></clipPath>
      <path d="M92 152Q90 108 128 99H172Q210 108 208 152Z" fill="${TOP}"/>
      <path clip-path="url(#shirt)" d="M85 114H215M85 123H215M85 132H215M85 141H215M85 150H215" stroke="${STRIPE}" stroke-width="3.6"/>
      <path d="M131 98Q150 119 169 98V104Q150 126 131 104Z" fill="${STRIPE}"/>
      <path d="M139 78H161V98Q150 111 139 98Z" fill="${SHADE}"/>
      <g class="head">
        ${curls.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${HAIR}"/>`).join('')}
        <circle cx="123" cy="62" r="6" fill="${SHADE}"/><circle cx="177" cy="62" r="6" fill="${SHADE}"/>
        <path d="M124 48Q124 30 150 30 176 30 176 48V62Q176 91 150 91 124 91 124 62Z" fill="${SKIN}"/>
        <path d="M122 52Q121 26 150 25 179 26 178 52 172 41 163 40 155 45 146 39 137 45 131 41 125 44 122 52Z" fill="${HAIR}"/>
        <g class="brows" stroke="${HAIR}" stroke-width="3" stroke-linecap="round"><path d="M132 47.5 143 46"/><path d="M157 46 168 47.5"/></g>
        <g class="eyes"><circle cx="138" cy="59" r="9.5" fill="#fff"/><circle cx="162" cy="59" r="9.5" fill="#fff"/>
          <g class="pupils" fill="${INK}"><circle cx="138" cy="59" r="4.2"/><circle cx="162" cy="59" r="4.2"/></g></g>
        <g fill="none" stroke="${INK}" stroke-width="2.6"><circle cx="138" cy="59" r="10"/><circle cx="162" cy="59" r="10"/><path d="M148 58Q150 56 152 58"/></g>
        <path d="M150 64V69" stroke="${SHADE}" stroke-width="3" stroke-linecap="round"/>
        <path class="calm" d="M142 77Q150 83 158 77" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
        <path class="happy" d="M139 75H161Q160 87 150 87 140 87 139 75Z" fill="#7d1f2b"/><path class="happy" d="M141 75H159V78H141Z" fill="#fff"/>
        <ellipse class="oops" cx="150" cy="79" rx="4" ry="4.5" fill="#7d1f2b"/>
      </g>
    </g>
    <g class="left">
      ${[-42, -16, 10, 36].map(t => card(72, 126, t)).join('')}
      <path d="M107 121Q95 146 77 135" fill="none" stroke="${TOP}" stroke-width="22" stroke-linecap="round"/><path d="M107 121Q95 146 77 135" fill="none" stroke="${STRIPE}" stroke-width="22" stroke-dasharray="3.6 5.4"/>
      <circle cx="71" cy="128" r="10.5" fill="${SKIN}"/>
    </g>
    <g class="right">
      ${card(230, 134, 10, 'held')}
      <path d="M194 121Q206 148 222 141" fill="none" stroke="${TOP}" stroke-width="22" stroke-linecap="round"/><path d="M194 121Q206 148 222 141" fill="none" stroke="${STRIPE}" stroke-width="22" stroke-dasharray="3.6 5.4"/>
      <circle cx="230" cy="138" r="10.5" fill="${SKIN}"/>
    </g>
    <g class="props">
      <path d="M268 112H288L285 150H271Z" fill="#fff" fill-opacity=".55"/><path d="M269.4 124H286.8L285 148H271.2Z" fill="${LEMON}"/><circle cx="288" cy="112" r="6.5" fill="${LEMON}"/><circle cx="288" cy="112" r="4.6" fill="#ffe08a"/><path d="M276 146 282 100" stroke="#cf2f2a" stroke-width="2.4"/>
      <circle class="flame" cx="16" cy="130" r="30" fill="#ffcf73" opacity=".35"/><path d="M6 116H26V146H6Z" fill="#ffe9b0"/><path d="M6 116H26M6 146H26M6 116V146M26 116V146M16 116V108" stroke="${INK}" stroke-width="2.6"/><path class="flame" d="M16 126Q22 134 16 141 10 134 16 126Z" fill="#ff8a3c"/>
    </g>
  </svg>`;

  const svg = document.querySelector('#player svg'), pupils = svg.querySelector('.pupils'), head = svg.querySelector('.head');
  const LENGTH = { place: 480, score: 900, draw: 480, undo: 700, no: 700, deal: 700 };
  let timer;

  function act(what) {
    clearTimeout(timer);
    svg.removeAttribute('class');
    svg.getBoundingClientRect(); // lets the same gesture play again straight away
    svg.setAttribute('class', what);
    if (LENGTH[what]) timer = setTimeout(() => svg.removeAttribute('class'), LENGTH[what]);
  }
  function look(dx, dy) {
    const far = Math.hypot(dx, dy) || 1, k = Math.min(1, far / 160);
    pupils.style.transform = `translate(${(dx / far * 4.5 * k).toFixed(1)}px, ${(dy / far * 4.5 * k).toFixed(1)}px)`;
    head.style.setProperty('--tilt', (dx / far * 5 * k).toFixed(1) + 'deg');
  }
  root.Player = { act, look };
})(self);
