const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const K = require('../game.js');
const Awards = require('../awards.js');
const Lang = require('../lang.js');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const used = new Set();
for (const f of ['app.js', 'cards.js', 'awards.js']) for (const m of read(f).matchAll(/\b[TN]\('([^']*)'/g)) used.add(m[1]);
for (const m of read('index.html').matchAll(/data-t="([^"]*)"/g)) used.add(m[1]);
for (const a of Awards.LIST) { used.add(a.title); used.add(a.how); }
for (const t of Awards.TIERS) used.add(t.name);
for (const c of Object.values(K.CARDS)) used.add(c.name);
used.delete('');

test('every text has a German version, and none is left over', () => {
  assert.deepEqual([...used].filter((t) => !Lang.DE[t]), []);
  assert.deepEqual(Object.keys(Lang.DE).filter((t) => !used.has(t)), []);
});

test('both versions fill in the same values', () => {
  const holes = (t) => [...new Set(t.match(/\{\d\}/g))].sort().join();
  for (const [en, de] of Object.entries(Lang.DE)) assert.equal(holes(en), holes(de), en);
});

test('a text can be made in all languages at once', () => {
  Lang.set('en');
  assert.deepEqual(Lang.all(() => Lang.T('{0} banks {1}.', 'Anna', Lang.number(1500))), { en: 'Anna banks 1,500.', de: 'Anna sichert 1.500.' });
  assert.equal(Lang.code(), 'en');
});
