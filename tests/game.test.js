const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../game.js');

// Start a turn on a given card; dice() queues exact rolls.
function setup(type, value, scores = [0, 0, 0], options) {
  const s = K.newGame(['A', 'B', 'C'], options);
  s.players.forEach((p, i) => { p.score = scores[i]; });
  s.deck.push({ type, value });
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

test('own dice: log, put back, roll on, clear six', () => {
  const s = setup('berries', 300, undefined, { own: true });
  assert.equal(s.phase, 'select');
  K.log(s, 1); K.log(s, 2);
  assert.deepEqual(s.roll, [1, 2, 2, 2]);
  assert.equal(K.turnPoints(s), 300);
  assert.equal(K.canLog(s, 3), false);
  pick(s, 2);
  assert.deepEqual(s.roll, [1]);
  K.roll(s);
  assert.deepEqual([s.kept, s.roll, s.phase], [[1], [], 'select']);
  K.log(s, 3); K.log(s, 5); K.log(s, 5);
  K.clearSix(s); K.bank(s);
  assert.equal(s.players[0].score, 800);
});

test('own dice: nothing scores', () => {
  let s = setup('echo', undefined, undefined, { own: true });
  K.log(s, 1); K.logNothing(s);
  assert.equal(s.phase, 'select'); // not while dice are logged
  K.roll(s); K.logNothing(s);
  assert.equal(s.result.lost, 100);
  s = setup('lights', undefined, undefined, { own: true });
  K.log(s, 1); K.roll(s); K.logNothing(s);
  assert.equal(s.players[0].score, 100);
});

test('own dice: trail takes each number once', () => {
  const s = setup('trail', undefined, undefined, { own: true });
  K.log(s, 2); K.log(s, 2);
  assert.deepEqual(s.roll, [2]);
  K.roll(s);
  assert.equal(K.canLog(s, 2), false);
});
