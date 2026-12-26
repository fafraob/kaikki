/* Original card illustrations, drawn as flat SVG shapes. */
const Art = (() => {
  const C = { spruce: '#24505a', ink: '#1d2f36', snow: '#f7f8f5', mist: '#cfdcdc', sky: '#8fb3bd',
    berry: '#b93a45', leaf: '#5f8a72', sun: '#e5b13f' };
  const svg = (bg, body, fit = 'meet') =>
    `<svg viewBox="0 0 320 240" preserveAspectRatio="xMidYMid ${fit}" aria-hidden="true"><rect x="-2000" y="-400" width="4400" height="1040" fill="${bg}"/>${body}</svg>`;
  const leaf = (x, y, r, fill) =>
    `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0C14-16 14-42 0-58C-14-42-14-16 0 0Z" fill="${fill}"/>`;

  // One berry per hundred points
  function berries(value) {
    const spots = [[126, 104], [194, 104], [138, 150], [182, 150], [160, 188], [160, 122]].slice(0, value / 100);
    return svg('#eed9d6',
      `<g transform="translate(0 20)"><path d="M160 34V120" stroke="${C.spruce}" stroke-width="5" stroke-linecap="round"/>` +
      leaf(160, 70, -62, C.leaf) + leaf(160, 70, 62, C.spruce) + leaf(160, 48, -20, C.spruce) + leaf(160, 48, 24, C.leaf) +
      spots.map(([x, y]) => `<path d="M160 70Q${x} ${y - 40} ${x} ${y}" fill="none" stroke="${C.spruce}" stroke-width="3"/>`).join('') +
      spots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="21" fill="${C.berry}"/><circle cx="${x - 7}" cy="${y - 7}" r="4" fill="#eed9d6"/>`).join('') + '</g>');
  }

  const hill = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
  const tree = (x, y, h, fill) => `<path d="M${x} ${y - h}L${x + h * 0.28} ${y}H${x - h * 0.28}Z" fill="${fill}"/>`;

  const art = {
    berries: (card) => berries(card.value),
    echo: () => {
      const bird = (body, wing, eye) => `<path d="M44 128C44 88 74 66 106 72C118 52 146 58 146 80L158 88L145 94C142 138 104 156 74 146L30 160Z" fill="${body}"/><path d="M74 118C84 98 104 98 116 104C112 126 92 132 74 118Z" fill="${wing}"/><circle cx="130" cy="79" r="4" fill="${eye}"/>`;
      return svg('#cdbde2',
        [0, 1, 2, 3].map((i) => `<circle class="ring" cx="160" cy="88" r="110" fill="none" stroke="${C.snow}" stroke-width="7" opacity=".55" style="--i:${i}"/>`).join('') +
        `<g class="bird">${bird(C.spruce, '#7fb0b5', C.snow)}</g>` +
        `<g transform="translate(320 0) scale(-1 1)"><g class="bird late">${bird(C.sun, '#fbe3a1', C.ink)}</g></g>` +
        `<path d="M-2000 172H2400" stroke="#4a3766" stroke-width="6"/>`);
    },
    snow: () => svg('#8db4c4',
      Array.from({ length: 46 }, (_, i) =>
        `<circle class="flake" cx="${((i * 137) % 1000) - 340}" cy="${((i * 71) % 190) - 10}" r="${3 + (i % 4) * 1.5}" fill="${C.snow}" style="--i:${i};--d:${5 + (i % 5)}s"/>`).join('') +
      tree(62, 190, 100, C.spruce) + tree(268, 190, 78, C.spruce) + tree(20, 192, 60, '#3a6c76') + tree(304, 192, 52, '#3a6c76') +
      `<rect x="112" y="112" width="96" height="88" fill="${C.berry}"/><rect class="window" x="144" y="132" width="32" height="32" fill="#ffd76a"/><path d="M160 132V164M144 148H176" stroke="${C.snow}" stroke-width="4"/>` +
      `<path d="M92 120L160 62L228 120Z" fill="${C.snow}"/>` +
      hill('M-2000 184H-400Q-40 160 80 182T320 176T720 180H2400V700H-2000Z', C.snow)),
    lights: () => svg('#0b1f2b',
      [[20, 24], [70, 58], [118, 16], [204, 34], [262, 14], [300, 70], [40, 104], [282, 118], [-60, 40], [-120, 90], [390, 36], [450, 100], [150, 60]]
        .map(([x, y], i) => `<circle class="star" cx="${x}" cy="${y}" r="${1.6 + (i % 3) * 0.7}" fill="#f7f8f5" style="--i:${i}"/>`).join('') +
      `<g fill="none" stroke-linecap="round">${[
        ['a', 58, '#e06a9a', 14, 0.9], ['b', 84, '#4fe0a0', 34, 0.95], ['c', 118, '#a5f2c4', 16, 0.9], ['d', 142, '#3fb7c9', 10, 0.85]]
        .map(([c, y, color, w, o]) => `<path class="band ${c}" opacity="${o}" stroke="${color}" stroke-width="${w}" d="M-1640 ${y}${'q50 -64 100 0t100 0'.repeat(20)}"/>`).join('')}</g>` +
      hill('M-2000 214H-400L20 172L84 206L160 164L238 208L300 178L720 214H2400V700H-2000Z', '#061219') +
      tree(52, 222, 50, '#143a42') + tree(272, 224, 58, '#143a42') + tree(238, 226, 38, '#143a42') + tree(86, 226, 34, '#143a42')),
    tide: () => svg('#123c4a',
      `<circle cx="160" cy="70" r="52" fill="#f3e6b8"/><circle cx="142" cy="58" r="8" fill="#e2d096"/><circle cx="176" cy="84" r="11" fill="#e2d096"/>` +
      `<g class="boat"><path d="M118 122H202L186 148H134Z" fill="${C.berry}"/><path d="M158 60V118H116Z" fill="${C.snow}"/><path d="M165 74V118H196Z" fill="${C.sun}"/></g>` +
      [[146, '#7fc4cf', 'a'], [174, '#3d93a5', 'b'], [206, '#1f6476', 'c']].map(([y, f, c]) =>
        `<path class="wave ${c}" d="M-1640 ${y}${'q30 -44 60 0t60 0'.repeat(32)}V700H-1640Z" fill="${f}"/>`).join('')),
    trail: () => svg('#f3d9a4',
      `<circle class="goal-sun" cx="268" cy="44" r="30" fill="${C.berry}"/>` +
      hill('M-2000 190H-400Q-100 120 60 170T400 130T760 170H2400V700H-2000Z', '#a8c48f') +
      [1, 2, 3, 4, 5, 6].map((n, i) => {
        const x = 34 + i * 43, top = 184 - i * 22;
        const dots = Array.from({ length: n }, (_, k) =>
          `<circle cx="${x + (n < 4 ? 19 : 12 + (k % 2) * 14)}" cy="${top + 13 + (n < 4 ? k : Math.floor(k / 2)) * 13}" r="4.500" fill="${C.snow}"/>`).join('');
        return `<g class="step" style="--i:${i}"><rect x="${x}" y="${top}" width="38" height="700" rx="6" fill="${i % 2 ? '#4d8a68' : C.spruce}"/>${dots}</g>`;
      }).join('')),
    midsummer: () => svg('#f4c33f',
      [[24, 40], [58, 196], [292, 34], [300, 190], [-40, 120], [360, 112], [-110, 40], [430, 200], [-130, 200], [440, 40]].map(([x, y], i) =>
        `<g transform="translate(${x} ${y})">${Array.from({ length: 5 }, (_, k) => `<circle cx="${(Math.cos(k * 1.2566) * 9).toFixed(1)}" cy="${(Math.sin(k * 1.2566) * 9).toFixed(1)}" r="6.500" fill="${i % 2 ? C.snow : C.berry}"/>`).join('')}<circle r="5" fill="${i % 2 ? C.sun : C.snow}"/></g>`).join('') +
      `<g transform="translate(160 120)"><g class="petals">${Array.from({ length: 24 }, (_, i) => {
        const long = i % 2 === 0;
        return `<path transform="rotate(${i * 15})" d="${long ? 'M0-48C18-68 15-98 0-114C-15-98-18-68 0-48Z' : 'M0-46C11-60 9-78 0-88C-9-78-11-60 0-46Z'}" fill="${long ? C.berry : C.snow}"/>`;
      }).join('')}</g><circle r="46" fill="#ffdf74" stroke="${C.spruce}" stroke-width="6"/>` +
      `<path d="M-16-6v3M16-6v3" stroke="${C.spruce}" stroke-width="8" stroke-linecap="round"/><path d="M-17 12Q0 28 17 12" fill="none" stroke="${C.spruce}" stroke-width="5" stroke-linecap="round"/></g>`),
  };

  const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const die = (v) => `<svg viewBox="0 0 60 60" aria-hidden="true">${(PIPS[v] || []).map((p) =>
    `<circle cx="${15 + (p % 3) * 15}" cy="${15 + Math.floor(p / 3) * 15}" r="5.4"/>`).join('')}</svg>`;

  // Small pieces of a card that fly over the screen after a Kaikki
  const star = (fill) => `<path d="M20 2L25 15L38 20L25 25L20 38L15 25L2 20L15 15Z" fill="${fill}"/>`;
  const flower = (petal, middle) => [0, 72, 144, 216, 288].map((a) => `<circle cx="20" cy="9" r="8" fill="${petal}" transform="rotate(${a} 20 20)"/>`).join('') + `<circle cx="20" cy="20" r="6" fill="${middle}"/>`;
  const note = (fill) => `<path d="M14 30V8L32 4V26" fill="none" stroke="${fill}" stroke-width="4"/><circle cx="10" cy="31" r="6" fill="${fill}"/><circle cx="28" cy="27" r="6" fill="${fill}"/>`;
  const PIECES = {
    berries: [`<circle cx="20" cy="24" r="13" fill="${C.berry}"/><circle cx="15" cy="19" r="3" fill="${C.snow}"/><path d="M20 12Q22 4 30 2" fill="none" stroke="${C.spruce}" stroke-width="3"/>`,
      `<path d="M20 38C36 26 34 10 20 2C6 10 4 26 20 38Z" fill="${C.leaf}"/>`],
    echo: [note('#4a3766'), note(C.sun), `<circle cx="20" cy="20" r="14" fill="none" stroke="${C.snow}" stroke-width="5"/>`],
    tide: [`<path d="M20 2C30 17 34 22 34 27A14 12 0 0 1 6 27C6 22 10 17 20 2Z" fill="#7fc4d0"/>`,
      `<path d="M2 24Q11 8 20 24T38 24" fill="none" stroke="${C.snow}" stroke-width="6" stroke-linecap="round"/>`,
      `<path d="M4 26H36L30 36H10Z" fill="${C.berry}"/><path d="M19 23V3L34 23Z" fill="${C.snow}"/>`],
    trail: [1, 2, 3, 4, 5, 6].map((n) => `<rect x="3" y="3" width="34" height="34" rx="8" fill="${n % 2 ? C.spruce : '#4d8a68'}"/><g fill="${C.snow}">${PIPS[n].map((p) => `<circle cx="${11 + (p % 3) * 9}" cy="${11 + Math.floor(p / 3) * 9}" r="3.300"/>`).join('')}</g>`),
    lights: [star('#6ff0b4'), star('#f07ab0'), star('#ffffff'), star('#55c3e0')],
    midsummer: [flower(C.berry, C.sun), flower(C.snow, C.sun), flower('#4d8a68', C.snow)],
  };
  const piece = (type, i) => {
    const all = PIECES[type] || PIECES.midsummer;
    return `<svg viewBox="0 0 40 40" aria-hidden="true">${all[i % all.length]}</svg>`;
  };

  const trophy = () => svg('#24505a',
    Array.from({ length: 14 }, (_, i) => `<path d="M160 100L50 -900H270Z" transform="rotate(${i * 360 / 14} 160 100)" fill="#2f6470"/>`).join('') +
    `<g class="cup"><path d="M112 52H84C80 92 96 112 128 114M208 52H236C240 92 224 112 192 114" fill="none" stroke="#c8922a" stroke-width="10" stroke-linecap="round"/>` +
    `<path d="M108 36H212C212 104 196 136 160 140C124 136 108 104 108 36Z" fill="${C.sun}"/><path d="M122 48C123 88 130 112 144 124" fill="none" stroke="#f8dd95" stroke-width="8" stroke-linecap="round"/>` +
    `<rect x="102" y="28" width="116" height="14" rx="7" fill="#f3c95f"/><path d="M152 138H168V166H152Z" fill="#c8922a"/><path d="M132 166H188L194 182H126Z" fill="${C.sun}"/>` +
    `<rect x="112" y="182" width="96" height="30" rx="5" fill="${C.berry}"/><path d="M160 60L168 79L189 81L173 94L178 115L160 104L142 115L147 94L131 81L152 79Z" fill="${C.snow}"/></g>` +
    [[60, 60], [264, 70], [40, 160], [280, 170], [84, 24], [240, 20]].map(([x, y], i) => `<g class="star" style="--i:${i * 2}" transform="translate(${x} ${y}) scale(.6)">${star('#f8dd95')}</g>`).join(''));

  return { trophy, card: (c) => art[c.type](c), die, piece };
})();
