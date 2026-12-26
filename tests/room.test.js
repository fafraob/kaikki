const test = require('node:test');
const assert = require('node:assert');
const K = require('../game.js');
const Room = require('../room.js');

const copy = (v) => JSON.parse(JSON.stringify(v)); // as sent over the connection

test('phones: every moment of a game looks the same on the other phones', () => {
  for (let g = 0; g < 200; g++) {
    const s = K.newGame(['Anna', 'Ben', 'Clara'], { target: 3000 });
    s.players[1].id = 'SECRET';
    for (let n = 0; n < 3000 && s.phase !== 'over'; n++) {
      const sent = copy(Room.pack(s, (i) => i === 1)), seen = Room.unpack(sent);
      assert.ok(!JSON.stringify(sent).includes('SECRET') && !('deck' in sent));
      assert.ok(seen, `${s.phase} was refused`);
      assert.deepEqual(seen.players.map((p) => p.away), [false, true, false]);
      assert.deepEqual([K.turnPoints(seen), K.canBank(seen), K.canRoll(seen), K.completesSix(seen)], [K.turnPoints(s), K.canBank(s), K.canRoll(s), K.completesSix(s)]);
      assert.deepEqual(s.roll.map((_, i) => K.canToggle(seen, i)), s.roll.map((_, i) => K.canToggle(s, i)));
      assert.deepEqual([seen.card, seen.kaikki && seen.kaikki.to, seen.result], [s.card, s.kaikki && s.kaikki.to, s.result]);
      if (s.phase === 'ended') K.next(s);
      else if (s.phase === 'cleared') { if (Math.random() < 0.5) K.bank(s); else K.draw(s); }
      else if (s.phase === 'roll') K.roll(s);
      else if (K.completesSix(s)) K.clearSix(s);
      else {
        if (s.card.type !== 'lights') s.roll.forEach((_, i) => { if (!s.selected.includes(i)) K.toggle(s, i); });
        if (K.canBank(s) && Math.random() < 0.4) K.bank(s); else if (!K.completesSix(s)) K.roll(s);
      }
    }
  }
});

test('phones: malformed games are refused or cleaned', () => {
  const s = K.newGame(['A', 'B']);
  s.phase = 'roll'; s.card = { type: 'berries', value: 300 }; s.result = null;
  const good = copy(Room.pack(s));
  for (const bad of [null, 5, {}, { ...good, current: 7 }, { ...good, phase: 'x' }, { ...good, card: { type: 'constructor' } }, { ...good, phase: 'ended' }]) {
    assert.equal(Room.unpack(bad), null);
  }
  const html = '<img src=x>';
  const seen = Room.unpack({ ...good, target: html, carried: html, roll: [html, 3], kept: [9], card: { type: 'berries', value: html }, players: [{ name: 'A', score: html }, { name: 5 }], kaikki: { type: 'echo', to: html } });
  assert.ok(!JSON.stringify(seen).includes('<'));
  assert.equal(Room.cleanName('  Anna \n Maria  and many more '), 'Anna Maria and m');
  assert.deepEqual([undefined, {}, 'short', 'A'.repeat(20)].map(Room.isId), [false, false, false, true]);
});

test('skipping a turn loses its points and changes no score', () => {
  const s = K.newGame(['A', 'B']);
  Object.assign(s, { phase: 'cleared', card: { type: 'tide' }, carried: 1000, tides: 1, result: null });
  s.players[1].score = 2000;
  K.skip(s);
  assert.deepEqual([s.phase, s.result.type, s.result.lost, s.players.map((p) => p.score)], ['ended', 'skip', 1000, [0, 2000]]);
});
