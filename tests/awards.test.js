const test = require('node:test');
const assert = require('node:assert');
const K = require('../game.js');
const Awards = require('../awards.js');

// A new game whose first card is not Snowed In, which would already count as a failed turn
const fresh = (names, options) => { for (;;) { const s = K.newGame(names, options); if (s.phase === 'roll') return s; } };

const won = (stats, { target = 6000, scores = [6200, 3000], type = 'banked', at = new Date(2026, 2, 3, 20, 0).getTime(), gained = 500 } = {}) => {
  const s = fresh(['Anna', 'Ben'], { target });
  s.players.forEach((p, i) => { p.score = scores[i]; });
  Object.assign(s.stats[0], { turns: 12, behind: 400, kaikkis: 2, lost: 900, busts: 3, best: 1500 }, stats);
  return Object.assign(s, { phase: 'over', winners: [0], result: { type, gained, lost: 0, hit: [] }, golden: false, endedAt: at });
};

test('awards: the rarest achievement gives the card, the others become badges', () => {
  assert.equal(Awards.of(won({})).id, 'winner');
  const a = Awards.of(won({ kaikkis: 6, best: 3500, behind: 3200, taken: 2500 }));
  assert.equal(a.id, 'tide');
  assert.deepEqual(a.badges, ['bank', 'comeback', 'basket', 'kaikki']);
  assert.equal(Awards.of(won({ best: 5200 })).id, 'mountain');
  assert.equal(Awards.of(won({}, { type: 'midsummer', scores: [500, 3000] })).id, 'midsummer');
  assert.equal(Awards.of(won({}, { scores: [6000, 5950] })).id, 'photofinish');
});

test('awards: ratings stay within their level', () => {
  for (const award of Awards.LIST) {
    const all = Awards.of(won({ kaikkis: 40, best: 3500, behind: 5000, taken: 9000, lights: 3000, chain: 4, oneThrow: 3, lost: 9000, done: { echo: 3, trail: 3, tide: 1, berries: 5 } }));
    assert.ok(all.rating <= Awards.TIERS[Awards.byId(all.id).tier].to && all.rating >= Awards.TIERS[Awards.byId(all.id).tier].from, award.id);
  }
});

test('awards: cards only for 6,000 points, and late counting does not earn "without" cards', () => {
  for (const target of [1000, 5500, 6500, 10000]) assert.equal(Awards.of(won({ best: 5200 }, { target, scores: [target + 50, 500] })), null);
  assert.equal(Awards.of(won({ turns: 5, lost: 0, busts: 0, late: true })).id, 'winner');
  const old = won({}); delete old.stats;
  assert.equal(Awards.of(old).id, 'winner');
});

test('awards: the game counts what really happened, and undo-copies stay equal', () => {
  const s = fresh(['Anna', 'Ben']);
  Object.assign(s, { phase: 'select', card: { type: 'berries', value: 300 }, roll: [1, 1, 1, 5, 5, 1], selected: [0, 1, 2, 3, 4, 5], kept: [], dicePoints: 0, carried: 0, cleared: 0, tides: 0, chain: 0 });
  K.clearSix(s);
  assert.deepEqual([s.stats[0].kaikkis, s.stats[0].oneThrow, s.stats[0].chain, s.stats[0].done], [1, 1, 1, { berries: 1 }]);
  K.bank(s);
  assert.deepEqual([s.stats[0].best, s.stats[0].turns, s.stats[1].behind, s.stats[1].turns], [1500, 1, 1500, 0]);
});

test('awards: values from another device are checked', () => {
  const html = '<img src=x>';
  assert.equal(Awards.clean(null), null);
  assert.equal(Awards.clean({ id: 'constructor' }), null);
  const a = Awards.clean({ id: 'bank', badges: [html, 'kaikki', 5], rating: html, name: 7, at: html, numbers: [html, 5] });
  assert.deepEqual(a, { id: 'bank', badges: ['kaikki'], rating: 0, name: '', golden: false, foil: 0, at: 0, numbers: [0, 5, 0, 0, 0, 0] });
});

const on = (y, m, d, h = 20) => ({ at: new Date(y, m - 1, d, h).getTime() });
test('awards: a holiday changes nothing', () => {
  for (const day of [[2026, 12, 25], [2027, 1, 1], [2026, 4, 5], [2026, 10, 31]]) assert.equal(Awards.of(won({}, on(...day))).id, 'winner');
});

test('awards: secret cards', () => {
  assert.equal(Awards.of(won({}, { scores: [6000, 3000] })).id, 'bullseye');
  assert.equal(Awards.of(won({}, on(2026, 3, 3, 0))).id, 'owl');
  assert.equal(Awards.of(won({}, on(2026, 3, 3, 4))).id, 'winner');
  assert.equal(Awards.of(won({ turns: 25 })).id, 'winter');
  assert.equal(Awards.of(won({}, on(2026, 11, 13))).id, 'blackcat');
  const s = fresh(['Anna', 'Ben', 'Clara']);
  Object.assign(s.stats[0], { kaikkis: 2, behind: 400 });
  s.players.forEach((p, i) => { p.score = [6100, 5000, 4900][i]; });
  Object.assign(s, { phase: 'over', winners: [0], result: { type: 'banked', gained: 1300, lost: 0, hit: [] } });
  assert.equal(Awards.of(s).id, 'darkhorse');
  s.result.gained = 1200; // level with Clara, so not last
  assert.notEqual(Awards.of(s).id, 'darkhorse');
});

test('awards: a golden card is settled at the start, and plain wins differ in rating', () => {
  const golds = Array.from({ length: 4000 }, () => K.newGame(['Anna', 'Ben']).golden).filter(Boolean).length;
  assert.ok(golds > 120 && golds < 290, `${golds} of 4000`);
  assert.equal(Awards.of({ ...won({}), golden: true }).golden, true);
  assert.equal(Awards.clean({ id: 'bank', golden: 'yes' }).golden, false);
  const close = Awards.of(won({ busts: 12 }, { scores: [6200, 6050] })), clear = Awards.of(won({ busts: 1, best: 2400, kaikkis: 4 }, { scores: [6200, 2300] }));
  assert.deepEqual([close.id, close.rating, clear.id, clear.rating], ['winner', 62, 'winner', 74]);
});

test('awards: six more ways to win', () => {
  const id = (...a) => Awards.of(won(...a)).id;
  assert.equal(id({ snows: 5 }), 'snowman');
  assert.equal(id({}, { scores: [6300, 5700] }), 'nick');
  assert.equal(id({}, { scores: [6300, 5650] }), 'winner');
  assert.equal(id({}, { gained: 2500 }), 'finale');
  assert.equal(id({ oneThrow: 2 }), 'lucky');
  assert.equal(id({ done: { berries: 1, echo: 1, tide: 1, trail: 1, lights: 1 } }), 'fullhouse');
  assert.equal(id({ kaikkis: 0 }), 'quiet');
  const alone = won({ kaikkis: 0 });
  alone.cards = false;
  assert.equal(Awards.of(alone).id, 'winner', 'Kaikkis are unknown without cards');
  assert.equal(id({ kaikkis: 0, late: true }), 'winner');
});

test('awards: four steps for a big turn', () => {
  const at = (best) => { const a = Awards.of(won({ best })); return [a.id, ...a.badges]; };
  assert.deepEqual([2499, 2500, 3000, 4000, 5000].map(at), [['winner'], ['basket'], ['bank', 'basket'], ['treasure', 'bank', 'basket'], ['mountain', 'treasure', 'bank', 'basket']]);
});

test('awards: courage, leading and long chains', () => {
  const id = (...a) => Awards.of(won(...a)).id;
  assert.deepEqual([{ nerves: 1 }, { dares: 1 }, { behind: 0 }, { kaikkis: 7 }, { chain: 4 }, { behind: 4000 }].map((x) => id(x)), ['nerves', 'daredevil', 'pack', 'legend', 'wildfire', 'escape']);
  assert.equal(id({ behind: 0, late: true }), 'winner');
  const s = fresh(['Anna', 'Ben']);
  const card = (type, value) => Object.assign(s, { phase: 'roll', card: { type, value }, roll: [], selected: [], kept: [1, 1, 1, 5, 5], dicePoints: 1100, carried: 0 });
  card('berries', 200); K.roll(s, () => 1);
  assert.equal(s.stats[0].nerves, 0, 'a 2 does not score');
  Object.assign(s, { current: 0, result: null }); card('lights'); K.roll(s, () => 0);
  assert.equal(s.stats[0].nerves, 0, 'nothing is at risk with Northern Lights');
  card('berries', 200); K.roll(s, () => 0);
  assert.equal(s.stats[0].nerves, 1);
  Object.assign(s, { phase: 'cleared', carried: 2000, roll: [], selected: [] }); s.deck.push({ type: 'berries', value: 200 });
  K.draw(s); K.roll(s, () => 0); K.toggle(s, 0); K.bank(s);
  assert.deepEqual([s.stats[0].dares, s.players[0].score], [1, 2100]);
});

test('awards: streaks, setbacks and very fast wins', () => {
  const id = (...a) => Awards.of(won(...a)).id;
  assert.deepEqual([{ aces: 3 }, { safe: 5 }, { cold: 4 }, { banks: 10 }, { hottest: 3 }, { leads: 4 }, { worst: 2000 }, { turns: 1 }, { echo: 2000 }].map((x) => id(x)),
    ['hattrick', 'cairn', 'icebreaker', 'squirrel', 'snowball', 'coaster', 'bottle', 'supernova', 'valley']);
  // One player fails twice, then scores three times; the other leads in between
  const s = fresh(['Anna', 'Ben']);
  const turn = (who, points) => { Object.assign(s, { current: who, phase: 'cleared', card: { type: 'berries', value: 200 }, carried: points || 700, tides: 0, dared: false }); if (points) K.bank(s); else { s.deck.push({ type: 'snow' }); K.draw(s); } };
  turn(0); turn(0); turn(1, 500); turn(0, 1000); turn(1, 700); turn(0, 1100); turn(0, 300);
  const a = s.stats[0];
  assert.deepEqual([a.cold, a.banks, a.safe, a.hottest, a.hot, a.leads, a.worst], [2, 3, 3, 2, 0, 2, 700]);
  Object.assign(s, { phase: 'roll', card: { type: 'echo' }, roll: [], selected: [], kept: [], dicePoints: 0, carried: 900 });
  K.roll(s, () => 0); s.roll.forEach((_, i) => { if (!s.selected.includes(i)) K.toggle(s, i); }); K.clearSix(s);
  assert.deepEqual([a.aces, a.echo, s.carried], [1, 2900, 5800]);
});

test('awards: every card has its own picture and text', () => {
  assert.equal(Awards.LIST.length, 56);
  for (const key of ['id', 'title', 'how']) assert.equal(new Set(Awards.LIST.map((a) => a[key])).size, 56, key);
});

test('awards: the hardest steps, and the Grand Slam for many badges', () => {
  const id = (...a) => Awards.of(won(...a)).id;
  assert.deepEqual([{ banks: 12 }, { aces: 4 }, { safe: 7 }, { leads: 5 }, { hottest: 4 }].map((x) => id(x)), ['stock', 'magician', 'iron', 'tug', 'avalanche']);
  const many = { kaikkis: 5, chain: 3, best: 3000, oneThrow: 1, safe: 5, hottest: 3, nerves: 1, dares: 1, aces: 3 }; // ten, with the Berry Basket
  const slam = Awards.of(won(many)), almost = Awards.of(won({ ...many, dares: 0 }));
  assert.deepEqual([slam.id, slam.badges.length, almost.id === 'slam', almost.badges.length], ['slam', 10, false, 8]);
});
