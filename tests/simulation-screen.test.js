const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../game.js');

test('500 random games with on-screen dice all finish and survive saving', () => {
  for (let g = 0; g < 500; g++) {
    let s = K.newGame(Array.from({ length: 2 + (g % 9) }, (_, i) => 'P' + i), { own: false, target: 2000 + (g % 5) * 1000 });
    let steps = 0;
    while (s.phase !== 'over') {
      assert.ok(++steps < 100000);
      s = JSON.parse(JSON.stringify(s));
      if (s.phase === 'draw') K.draw(s);
      else if (s.phase === 'roll') K.roll(s);
      else if (s.phase === 'ended') K.next(s);
      else if (s.phase === 'cleared') Math.random() < 0.5 ? K.bank(s) : K.draw(s);
      else {
        if (s.own) {
          if (Math.random() < 0.25) { K.logNothing(s); continue; }
          for (let n = 0; n < 3; n++) K.log(s, 1 + Math.floor(Math.random() * 6));
          if (!s.selected.length) continue;
        } else {
          s.roll.forEach((_, i) => { if (!s.selected.includes(i)) K.toggle(s, i); });
        }
        assert.ok(s.selected.length > 0);
        if (K.completesSix(s)) K.clearSix(s);
        else if (K.canBank(s) && Math.random() < 0.5) K.bank(s);
        else K.roll(s);
      }
      assert.ok(s.kept.length + s.selected.length <= 6);
      assert.ok(s.players.every((p) => p.score >= 0 && p.score % 50 === 0));
    }
  }
});
