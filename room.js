/* Everyone on their own phone: what the host sends to the other phones, and how those check it.
   No DOM. The deck and the players' keys never leave the host. */
(function (root, factory) {
  const node = typeof module === 'object' && module.exports;
  const api = factory(node ? require('./game.js') : root.Kaikki);
  if (node) module.exports = api;
  else root.Room = api;
})(typeof self !== 'undefined' ? self : this, function (K) {
  'use strict';
  const MOVES = ['roll', 'rollAll', 'toggle', 'draw', 'bank', 'undo', 'next']; // what a phone may ask for
  const PHASES = ['roll', 'select', 'cleared', 'ended', 'over'];
  const ENDS = ['banked', 'lights', 'snow', 'bust', 'skip', 'midsummer'];
  const FIELDS = ['target', 'current', 'phase', 'card', 'roll', 'selected', 'kept', 'dicePoints', 'carried', 'tides', 'cleared', 'rolls', 'kaikki', 'result', 'last', 'winners'];

  const text = (v, n) => (typeof v === 'string' ? v : '').slice(0, n);
  const num = (v) => (Number.isFinite(v) ? v : 0);
  const list = (v) => (Array.isArray(v) ? v : []);
  const cleanName = (v) => text(v, 200).replace(/\s+/g, ' ').trim().slice(0, 16);
  const isId = (v) => typeof v === 'string' && /^[A-Z0-9]{20}$/.test(v);

  function pack(s, isAway = () => false) {
    const out = { players: s.players.map((p, i) => ({ name: p.name, score: p.score, away: isAway(i) })) };
    for (const key of FIELDS) out[key] = s[key] === undefined ? null : s[key];
    return out;
  }

  // Keep only well-formed values, since they come from another device. Null if it is no game.
  function unpack(m) {
    if (!m || typeof m !== 'object') return null;
    const players = list(m.players).slice(0, K.MAX_PLAYERS).map((p) => ({
      name: text(p && p.name, 16), score: num(p && p.score), away: Boolean(p && p.away),
    }));
    const isPlayer = (i) => Number.isInteger(i) && i >= 0 && i < players.length;
    const isCard = (c) => c && typeof c.type === 'string' && Object.hasOwn(K.CARDS, c.type);
    const dice = (v) => list(v).filter((d) => Number.isInteger(d) && d >= 1 && d <= 6).slice(0, K.DICE);
    const end = (r) => (r && ENDS.includes(r.type) ? {
      type: r.type, gained: num(r.gained), lost: num(r.lost),
      hit: list(r.hit).filter((h) => h && isPlayer(h.player)).map((h) => ({ player: h.player, lost: num(h.lost) })),
    } : null);
    if (!isPlayer(m.current) || !PHASES.includes(m.phase) || !isCard(m.card)) return null;
    const roll = dice(m.roll), result = end(m.result), winners = list(m.winners).filter(isPlayer);
    if ((m.phase === 'ended' || m.phase === 'over') && !result) return null;
    if (m.phase === 'over' && !winners.length) return null;
    const value = [200, 300, 400, 500, 600].includes(m.card.value) ? m.card.value : 200;
    return {
      own: false, cards: true, phones: true, players, current: m.current, phase: m.phase,
      target: num(m.target) || K.DEFAULT_TARGET,
      card: m.card.type === 'berries' ? { type: 'berries', value } : { type: m.card.type },
      roll, kept: dice(m.kept),
      selected: list(m.selected).filter((i) => Number.isInteger(i) && i >= 0 && i < roll.length),
      dicePoints: num(m.dicePoints), carried: num(m.carried), tides: num(m.tides), cleared: num(m.cleared), rolls: num(m.rolls),
      kaikki: isCard(m.kaikki) ? { type: m.kaikki.type, value: num(m.kaikki.value), from: num(m.kaikki.from), to: num(m.kaikki.to) } : null,
      result, last: end(m.last) && isPlayer(m.last.player) ? { ...end(m.last), player: m.last.player } : null,
      winners: winners.length ? winners : null,
    };
  }

  return { MOVES, pack, unpack, cleanName, isId };
});
