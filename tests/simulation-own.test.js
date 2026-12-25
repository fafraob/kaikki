const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../game.js');

test('500 random games with real dice all finish and survive saving', () => {
  for (let g = 0; g < 500; g++) {
    let s = K.newGame(Array.from({ length: 2 + (g % 9) }, (_, i) => 'P' + i), { own: true, cards: g % 2 === 0, target: 2000 + (g % 5) * 1000 });
    let steps = 0;
    while (s.phase !== 'over') {
      assert.ok(++steps < 100000);
      s = JSON.parse(JSON.stringify(s));
      if (s.phase === 'draw') K.draw(s);
      else if (s.phase === 'roll') K.roll(s);
      else if (s.phase === 'ended') K.next(s);
      else if (s.phase === 'cleared') Math.random() < 0.5 ? K.bank(s) : K.draw(s);
      else {
        assert.equal(s.phase, 'enter');
        const luck = Math.random();
        const before = K.turnPoints(s);
        if (luck < 0.4) K.fail(s);
        else if (luck < 0.75) {
          const dice = s.card && ['berries', 'echo'].includes(s.card.type);
          K.kaikki(s, dice ? 50 * Math.floor(Math.random() * 45) : 0);
          if (s.phase === 'cleared') assert.ok(K.turnPoints(s) > before);
        } else if (luck < 0.8) K.cycleTides(s);
        else if (luck < 0.82) K.winWithMidsummer(s);
        else K.bankOwn(s, 50 * Math.floor(Math.random() * 40));
      }
      assert.ok(s.kept.length + s.selected.length <= 6);
      assert.ok(s.players.every((p) => p.score >= 0 && p.score % 50 === 0));
    }
  }
});
