const test = require('node:test');
const assert = require('node:assert');
const K = require('../game.js');
const Awards = require('../awards.js');

const won = (stats, { target = 6000, scores = [6200, 3000], type = 'banked', at = new Date(2026, 2, 3, 20, 0).getTime(), gained = 500 } = {}) => {
  const s = K.newGame(['Anna', 'Ben'], { target });
  s.players.forEach((p, i) => { p.score = scores[i]; });
  Object.assign(s.stats[0], { turns: 12, kaikkis: 2, lost: 900, busts: 3, best: 1500 }, stats);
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
  const s = K.newGame(['Anna', 'Ben']);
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
  assert.deepEqual(a, { id: 'bank', badges: ['kaikki'], rating: 0, name: '', golden: false, at: 0, numbers: [0, 5, 0, 0, 0, 0] });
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
  const s = K.newGame(['Anna', 'Ben', 'Clara']);
  s.stats[0].kaikkis = 2;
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
