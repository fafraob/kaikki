/* Original card illustrations, drawn as flat SVG shapes. */
const Art = (() => {
  const C = { spruce: '#24505a', ink: '#1d2f36', snow: '#f7f8f5', mist: '#cfdcdc', sky: '#8fb3bd',
    berry: '#b93a45', leaf: '#5f8a72', sun: '#e5b13f', dusk: '#17343d' };
  const svg = (bg, body, fit = 'meet') =>
    `<svg viewBox="0 0 320 240" preserveAspectRatio="xMidYMid ${fit}" aria-hidden="true"><rect x="-400" y="-400" width="1120" height="1040" fill="${bg}"/>${body}</svg>`;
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
      const bird = `<path d="M44 128C44 88 74 66 106 72C118 52 146 58 146 80L158 88L145 94C142 138 104 156 74 146L30 160Z"/>`;
      return svg('#d5e1df',
        `<g fill="${C.spruce}">${bird}<path d="M74 118C84 98 104 98 116 104C112 126 92 132 74 118Z" fill="#d5e1df"/><circle cx="130" cy="79" r="4" fill="#d5e1df"/></g>` +
        `<g transform="translate(320 0) scale(-1 1)" fill="${C.sun}">${bird}<path d="M74 118C84 98 104 98 116 104C112 126 92 132 74 118Z" fill="#d5e1df"/><circle cx="130" cy="79" r="4" fill="${C.ink}"/></g>` +
        `<path d="M-200 172H520" stroke="${C.ink}" stroke-width="5"/>`);
    },
    snow: () => svg('#b9cdd3',
      [[40, 40], [92, 74], [250, 36], [284, 92], [206, 62], [138, 28], [30, 116], [-40, 70], [360, 60]]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${C.snow}"/>`).join('') +
      tree(62, 190, 92, C.spruce) + tree(268, 190, 72, C.spruce) +
      `<rect x="112" y="112" width="96" height="88" fill="${C.berry}"/><rect x="146" y="134" width="28" height="28" fill="${C.sun}"/><path d="M160 134V162M146 148H174" stroke="${C.snow}" stroke-width="4"/>` +
      `<path d="M96 118L160 66L224 118Z" fill="${C.snow}"/>` +
      hill('M-400 184Q-40 160 80 182T320 176T720 180V700H-400Z', C.snow)),
    lights: () => svg(C.dusk,
      `<g fill="none" stroke-linecap="round"><path d="M-60 92C40 20 90 130 180 66S300 40 400 78" stroke="#6fb79b" stroke-width="26"/><path d="M-60 126C50 60 100 160 190 102S310 78 400 112" stroke="#a9d8b8" stroke-width="13"/><path d="M-60 54C40-10 100 84 180 28S300 6 400 40" stroke="#d58f9b" stroke-width="9"/></g>` +
      hill('M-400 214L20 160L84 200L160 150L238 204L300 168L720 214V700H-400Z', '#0e242b') +
      tree(52, 214, 46, C.spruce) + tree(272, 216, 54, C.spruce) + tree(240, 218, 36, C.spruce), 'slice'),
    tide: () => svg('#dbe4e2',
      `<circle cx="160" cy="84" r="44" fill="${C.snow}"/>` +
      [[128, C.sky], [156, '#4f8391'], [186, C.spruce]].map(([y, f], i) =>
        `<path transform="translate(${i * 20 - 40} 0)" d="M-440 ${y}${'q20 -24 40 0t40 0'.repeat(16)}V700H-440Z" fill="${f}"/>`).join('')),
    trail: () => svg('#ecdfbd',
      `<circle cx="262" cy="54" r="22" fill="${C.berry}"/>` +
      [1, 2, 3, 4, 5, 6].map((n, i) => {
        const x = 34 + i * 43, top = 184 - i * 22;
        const dots = Array.from({ length: n }, (_, k) =>
          `<circle cx="${x + (n < 4 ? 19 : 12 + (k % 2) * 14)}" cy="${top + 13 + (n < 4 ? k : Math.floor(k / 2)) * 13}" r="4" fill="${C.snow}"/>`).join('');
        return `<rect x="${x}" y="${top}" width="38" height="700" rx="5" fill="${i % 2 ? C.leaf : C.spruce}"/>${dots}`;
      }).join('')),
    midsummer: () => svg('#f1e3b4',
      `<g transform="translate(160 118)">${Array.from({ length: 12 }, (_, i) =>
        `<path transform="rotate(${i * 30})" d="M0-44C15-60 13-86 0-98C-13-86-15-60 0-44Z" fill="${i % 2 ? C.berry : C.sun}"/>`).join('')}` +
      `<circle r="36" fill="${C.sun}"/><circle r="36" fill="none" stroke="${C.spruce}" stroke-width="5"/>` +
      `<path d="M-13-3v2M13-3v2" stroke="${C.spruce}" stroke-width="6" stroke-linecap="round"/><path d="M-13 11Q0 22 13 11" fill="none" stroke="${C.spruce}" stroke-width="4" stroke-linecap="round"/></g>`),
  };

  const back = () => svg(C.spruce,
    Array.from({ length: 9 * 9 }, (_, k) => {
      const x = (k % 9) * 64 - 96, y = Math.floor(k / 9) * 64 - 136;
      return `<path d="M${x} ${y - 20}L${x + 20} ${y}L${x} ${y + 20}L${x - 20} ${y}Z" fill="${(k % 9 + Math.floor(k / 9)) % 2 ? '#3a6c76' : '#2f606a'}"/>`;
    }).join(''), 'slice');

  const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const die = (v) => `<svg viewBox="0 0 60 60" aria-hidden="true">${(PIPS[v] || []).map((p) =>
    `<circle cx="${15 + (p % 3) * 15}" cy="${15 + Math.floor(p / 3) * 15}" r="5.4"/>`).join('')}</svg>`;

  return { card: (c) => art[c.type](c), back, die };
})();
