const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../game.js');

// Start a turn on a given card; dice() queues exact rolls.
function setup(type, value, scores = [0, 0, 0], options) {
  const s = K.newGame(['A', 'B', 'C'], options);
  s.players.forEach((p, i) => { p.score = scores[i]; });
  s.deck.push({ type, value });
  s.phase = 'draw'; // replace the random opening card
  K.draw(s);
  return s;
}
const dice = (s, ...v) => { const q = v.map((x) => x - 1); K.roll(s, () => q.shift()); };
const pick = (s, ...idx) => idx.forEach((i) => K.toggle(s, i));
const nextCard = (s, type, value) => { s.deck.push({ type, value }); K.draw(s); };

test('deck composition', () => {
  const n = {};
  const deck = K.newDeck((m) => m - 1);
  deck.forEach((c) => { n[c.type + (c.value || '')] = (n[c.type + (c.value || '')] || 0) + 1; });
  assert.equal(deck.length, 56);
  assert.deepEqual(n, { berries200: 5, berries300: 5, berries400: 5, berries500: 5, berries600: 5,
    echo: 5, snow: 10, lights: 5, tide: 5, trail: 5, midsummer: 1 });
});

test('a deck shuffles itself by default', () => {
  assert.equal(K.newDeck().length, 56);
});

test('dice scoring', () => {
  assert.equal(K.scoreDice([1, 5]), 150);
  assert.equal(K.scoreDice([1, 1, 1]), 1000);
  assert.equal(K.scoreDice([6, 6, 6, 5]), 650);
  assert.equal(K.scoreDice([1, 1, 1, 1]), 1100);
  assert.equal(K.scoreDice([2, 2, 2, 2, 2, 2]), 400);
  assert.equal(K.scoreDice([2, 2]), null);
});

test('worked example: bonus is added when all six are set aside', () => {
  const s = setup('berries', 600);
  dice(s, 1, 5, 2, 2, 2, 4); pick(s, 0, 1);
  dice(s, 6, 6, 6, 5); pick(s, 0, 3);
  assert.equal(s.selected.length, 4);
  K.clearSix(s);
  assert.equal(K.turnPoints(s), 1400);
  nextCard(s, 'trail');
  dice(s, 1, 2, 3, 3, 4, 4); pick(s, 0, 1, 2, 4);
  dice(s, 1, 2);
  assert.deepEqual(s.result, { type: 'bust', gained: 0, lost: 1400, hit: [] });
  assert.equal(s.players[0].score, 0);
});

test('stopping early gives dice points but no bonus', () => {
  const s = setup('berries', 600);
  dice(s, 1, 5, 2, 3, 4, 6); pick(s, 0);
  K.bank(s);
  assert.equal(s.players[0].score, 100);
});

test('triplets must come from one roll', () => {
  const s = setup('berries', 200);
  dice(s, 1, 1, 2, 3, 4, 6); pick(s, 0, 1);
  dice(s, 1, 2, 3, 4); pick(s, 0);
  assert.equal(K.turnPoints(s), 300);
});

test('spare die of four of a kind cannot be picked', () => {
  const s = setup('berries', 200);
  dice(s, 2, 2, 2, 2, 3, 4); pick(s, 3);
  assert.equal(s.selected.length, 3);
  assert.equal(K.canToggle(s, 2), false);
  pick(s, 0);
  assert.equal(s.selected.length, 0);
});

test('echo doubles everything held this turn', () => {
  const s = setup('berries', 200);
  dice(s, 1, 1, 1, 5, 5, 5); pick(s, 0, 1, 2, 3, 4, 5); K.clearSix(s);
  assert.equal(K.turnPoints(s), 1700);
  nextCard(s, 'echo');
  dice(s, 2, 2, 2, 3, 3, 3); pick(s, 0, 3); K.clearSix(s);
  assert.equal(K.turnPoints(s), 4400);
});

test('snowed in loses held points', () => {
  const s = setup('berries', 200);
  dice(s, 2, 2, 2, 3, 3, 3); pick(s, 0, 3); K.clearSix(s);
  nextCard(s, 'snow');
  assert.deepEqual(s.result, { type: 'snow', gained: 0, lost: 700, hit: [] });
});

test('northern lights keeps points on a null and cannot be stopped', () => {
  const s = setup('lights');
  dice(s, 1, 5, 2, 2, 2, 2);
  assert.equal(s.selected.length, 5);
  assert.equal(K.canBank(s), false);
  dice(s, 1);
  K.clearSix(s);
  assert.equal(s.phase, 'roll');
  assert.equal(s.kept.length, 0);
  dice(s, 2, 2, 3, 3, 4, 6);
  assert.equal(s.players[0].score, 450);
});

test('tide: fixed 1000, tied leaders lose 1000', () => {
  const s = setup('tide', undefined, [500, 3000, 3000]);
  dice(s, 1, 1, 1, 5, 5, 5); pick(s, 0, 1, 2, 3, 4, 5);
  assert.equal(K.canBank(s), false);
  K.clearSix(s); K.bank(s);
  assert.deepEqual(s.players.map((p) => p.score), [1500, 2000, 2000]);
});

test('tide: no score below zero, leader does not hit themselves', () => {
  let s = setup('tide', undefined, [0, 400, 0]);
  dice(s, 1, 1, 1, 5, 5, 5); pick(s, 0, 1, 2, 3, 4, 5); K.clearSix(s); K.bank(s);
  assert.equal(s.players[1].score, 0);
  s = setup('tide', undefined, [2000, 400, 0]);
  dice(s, 1, 1, 1, 5, 5, 5); pick(s, 0, 1, 2, 3, 4, 5); K.clearSix(s); K.bank(s);
  assert.deepEqual(s.players.map((p) => p.score), [3000, 400, 0]);
});

test('trail: one die per number, 2000 points', () => {
  const s = setup('trail');
  dice(s, 1, 2, 3, 4, 5, 5); pick(s, 0, 1, 2, 3, 4, 5);
  assert.deepEqual(s.selected, [0, 1, 2, 3, 4]);
  assert.equal(K.canToggle(s, 5), false);
  dice(s, 6); pick(s, 0); K.clearSix(s); K.bank(s);
  assert.equal(s.players[0].score, 2000);
});

test('midsummer: two in a row wins at any score', () => {
  const s = setup('midsummer', undefined, [0, 5000, 0]);
  for (let i = 0; i < 2; i++) { dice(s, 2, 2, 2, 3, 3, 3); pick(s, 0, 3); K.clearSix(s); }
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.winners, [0]);
});

test('tide: continuing and losing cancels the whole card', () => {
  const s = setup('tide', undefined, [500, 3000, 0]);
  dice(s, 1, 1, 1, 5, 5, 5); pick(s, 0, 1, 2, 3, 4, 5); K.clearSix(s);
  assert.equal(s.players[1].score, 3000);
  nextCard(s, 'snow');
  assert.deepEqual(s.players.map((p) => p.score), [500, 3000, 0]);
});

test('tide: applied when northern lights ends the turn', () => {
  const s = setup('tide', undefined, [500, 3000, 0]);
  dice(s, 1, 1, 1, 5, 5, 5); pick(s, 0, 1, 2, 3, 4, 5); K.clearSix(s);
  nextCard(s, 'lights');
  dice(s, 2, 2, 3, 3, 4, 6);
  assert.deepEqual(s.players.map((p) => p.score), [1500, 2000, 0]);
});

test('first to the chosen target wins at once', () => {
  const s = setup('berries', 200, [2900, 2950, 0], { target: 3000 });
  dice(s, 1, 2, 2, 3, 4, 6); pick(s, 0); K.bank(s);
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.winners, [0]);
});

test('six of a kind moves back three at a time', () => {
  const s = setup('berries', 200);
  dice(s, 4, 4, 4, 4, 4, 4); pick(s, 0, 5);
  assert.equal(s.selected.length, 6);
  pick(s, 0);
  assert.equal(s.selected.length, 3);
});

const OWN = { own: true };

test('own dice: points are banked together, impossible totals ignored', () => {
  const s = setup('berries', 300, undefined, OWN);
  K.collect(s, 350); K.collect(s, 30); K.collect(s, 150);
  assert.deepEqual([K.turnPoints(s), s.players[0].score], [500, 0]);
  K.bankOwn(s, 100);
  assert.equal(s.players[0].score, 600); // stopped early: no bonus
  K.next(s);
  assert.deepEqual([s.current, s.last.gained, s.dicePoints], [1, 600, 0]);
});

test('own dice: a Kaikki adds what the card is worth', () => {
  const s = setup('berries', 400, undefined, OWN);
  assert.equal(K.canKaikki(s), false); // dice points first
  K.collect(s, 350); K.kaikki(s, 400);
  assert.deepEqual([s.phase, K.turnPoints(s)], ['cleared', 1150]);
  assert.deepEqual(s.kaikki, { type: 'berries', value: 400, from: 750, to: 1150 });
  nextCard(s, 'echo'); K.kaikki(s, 500);
  assert.equal(K.turnPoints(s), 3300);
  nextCard(s, 'trail'); K.collect(s, 500); K.kaikki(s);
  assert.equal(K.turnPoints(s), 5300); // dice points do not count on Trail
  nextCard(s, 'berries', 200); K.collect(s, 100); K.fail(s);
  assert.deepEqual([s.players[0].score, s.result.lost], [0, 5400]);
});

test('own dice: tide needs a Kaikki and hits the leader on banking', () => {
  let s = setup('tide', undefined, [0, 3000, 0], OWN);
  assert.equal(K.canBankOwn(s, 500), false);
  K.kaikki(s);
  assert.equal(s.players[1].score, 3000);
  K.bankOwn(s);
  assert.deepEqual(s.players.map((p) => p.score), [1000, 2000, 0]);
  s = setup('tide', undefined, [0, 3000, 0], OWN);
  K.fail(s);
  assert.deepEqual(s.players.map((p) => p.score), [0, 3000, 0]);
});

test('own dice: northern lights cannot lose points, snow can', () => {
  let s = setup('berries', 200, undefined, OWN);
  K.kaikki(s, 300); nextCard(s, 'lights');
  assert.equal(K.canFail(s), false);
  K.collect(s, 250); K.bankOwn(s);
  assert.deepEqual([s.players[0].score, s.result.type], [750, 'lights']);
  s = setup('berries', 200, undefined, OWN);
  K.kaikki(s, 300); nextCard(s, 'snow');
  assert.deepEqual([s.players[0].score, s.result.lost], [0, 500]);
});

test('own dice: midsummer wins on the second Kaikki', () => {
  const s = setup('midsummer', undefined, undefined, OWN);
  assert.equal(K.canBankOwn(s, 500), false);
  K.kaikki(s);
  assert.deepEqual([s.phase, s.cleared], ['enter', 1]);
  K.kaikki(s);
  assert.deepEqual([s.phase, s.winners], ['over', [0]]);
});

test('cards on another device: no card here, tide noted by the writer', () => {
  const s = K.newGame(['A', 'B'], { own: true, cards: false });
  assert.deepEqual([s.card, s.phase], [null, 'enter']);
  s.players[1].score = 2500;
  K.cycleTides(s); K.cycleTides(s);
  K.bankOwn(s, 2000);
  assert.deepEqual(s.players.map((p) => p.score), [2000, 500]);
  K.next(s);
  assert.deepEqual([s.current, s.card, s.tides, s.phase], [1, null, 0, 'enter']);
});

test('every turn opens with its card drawn', () => {
  const s = K.newGame(['A', 'B']);
  assert.ok(s.card);
  assert.equal(s.deck.length, 55);
  s.phase = 'ended';
  s.deck.push({ type: 'echo' });
  K.next(s);
  assert.deepEqual([s.current, s.card.type, s.phase, s.carried], [1, 'echo', 'roll', 0]);
  s.phase = 'ended';
  s.deck.push({ type: 'snow' });
  K.next(s);
  assert.deepEqual([s.current, s.phase, s.result.type], [0, 'ended', 'snow']);
});

test('giving up the connected deck keeps scores and player', () => {
  const s = setup('tide', undefined, [500, 900, 0], OWN);
  K.detachCards(s);
  assert.deepEqual([s.cards, s.card, s.tides, s.phase, s.current], [false, null, 0, 'enter', 0]);
  assert.deepEqual(s.players.map((p) => p.score), [500, 900, 0]);
});
