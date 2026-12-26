/* Which card the winner gets. No DOM.
   chance: how many of 100 wins earned it in 24,000 simulated games to 6,000 points. The rarer, the more precious. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Awards = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TIERS = [
    { name: 'Common', from: 60, to: 74 },
    { name: 'Rare', from: 75, to: 84 },
    { name: 'Epic', from: 85, to: 92 },
    { name: 'Legendary', from: 93, to: 99 },
  ];
  // x: the winner's stats, plus lead (over the second), over (points beyond the target), midsummer
  const LIST = [
    { id: 'winner', tier: 0, title: 'Winner', how: 'Win a game', chance: 100, test: () => true },
    { id: 'onethrow', tier: 1, title: 'One Throw', how: 'Set aside all six dice from a single roll', chance: 31, test: (x) => x.oneThrow >= 1 },
    { id: 'kaikki', tier: 1, title: 'Kaikki Master', how: '5 or more Kaikkis in one game', chance: 26, test: (x) => x.kaikkis >= 5 },
    { id: 'lights', tier: 1, title: 'Night Collector', how: '1,500 or more in a turn with Northern Lights', chance: 26, test: (x) => x.lights >= 1500 },
    { id: 'basket', tier: 1, title: 'Berry Basket', how: 'Bank 2,500 or more in one turn', chance: 16, test: (x) => x.best >= 2500 },
    { id: 'landslide', tier: 1, title: 'Landslide', how: 'Win by 4,000 or more', chance: 11, test: (x) => !x.midsummer && x.lead >= 4000 },
    { id: 'collector', tier: 1, title: 'Collector', how: 'A Kaikki on four different kinds of cards', chance: 10, test: (x) => Object.keys(x.done).length >= 4 },
    { id: 'steady', tier: 1, title: 'Slow and Steady', how: 'Win without ever banking more than 1,200', chance: 10, test: (x) => !x.midsummer && x.turns > 0 && x.best <= 1200 },
    { id: 'comeback', tier: 1, title: 'Comeback', how: 'Win after being 3,000 or more behind', chance: 9, test: (x) => x.behind >= 3000 },
    { id: 'flawless', tier: 1, title: 'Flawless', how: 'Win without losing a single point in a turn', chance: 7, test: (x) => x.turns >= 4 && x.lost === 0 },
    { id: 'streak', tier: 1, title: 'Hot Streak', how: '3 Kaikkis in one turn', chance: 8, test: (x) => x.chain >= 3 },
    { id: 'bank', tier: 1, title: 'Big Banker', how: 'Bank 3,000 or more in one turn', chance: 7, test: (x) => x.best >= 3000 },
    { id: 'snowman', tier: 1, title: 'Snowman', how: 'Get Snowed In 5 times and still win', chance: 10, test: (x) => x.snows >= 5 },
    { id: 'nick', tier: 1, title: 'Nick of Time', how: 'Win when someone else needed 300 points or less', chance: 5, test: (x) => !x.midsummer && x.lead >= x.over && x.lead <= x.over + 300 },
    { id: 'midsummer', tier: 2, title: 'Midsummer Legend', how: 'Win with two Kaikkis on the only Midsummer card', chance: 7, test: (x) => x.midsummer },
    { id: 'trailblazer', tier: 2, title: 'Trailblazer', how: 'Complete two Trail cards', chance: 4, test: (x) => (x.done.trail || 0) >= 2 },
    { id: 'lightning', tier: 2, title: 'Lightning Win', how: 'Win in 5 turns or fewer', chance: 3, test: (x) => x.turns > 0 && x.turns <= 5 },
    { id: 'phoenix', tier: 2, title: 'Phoenix', how: 'Lose 4,000 points along the way and still win', chance: 3, test: (x) => x.lost >= 4000 },
    { id: 'double', tier: 2, title: 'Double Trouble', how: 'Complete two Echo cards', chance: 3, test: (x) => (x.done.echo || 0) >= 2 },
    { id: 'tide', tier: 2, title: 'Tide Turner', how: 'Take 2,000 or more from the leaders', chance: 2, test: (x) => x.taken >= 2000 },
    { id: 'treasure', tier: 2, title: 'Treasure Chest', how: 'Bank 4,000 or more in one turn', chance: 0.86, test: (x) => x.best >= 4000 },
    { id: 'finale', tier: 2, title: 'Grand Finale', how: 'Win with 2,500 or more in the last turn', chance: 5, test: (x) => x.last >= 2500 },
    { id: 'lucky', tier: 2, title: 'Lucky Hand', how: 'Set aside all six dice from a single roll, twice in a game', chance: 4.6, test: (x) => x.oneThrow >= 2 },
    { id: 'fullhouse', tier: 2, title: 'Full House', how: 'A Kaikki on five different kinds of cards', chance: 0.9, test: (x) => Object.keys(x.done).length >= 5 },
    { id: 'quiet', tier: 3, title: 'Quiet Winner', how: 'Win without a single Kaikki', chance: 0.6, test: (x) => x.cards && x.turns > 0 && x.kaikkis === 0 },
    { id: 'untouchable', tier: 3, title: 'Untouchable', how: 'Win without a single failed turn', chance: 0.5, test: (x) => x.turns >= 4 && !x.busts && !x.snows },
    { id: 'unstoppable', tier: 3, title: 'Unstoppable', how: '5 Kaikkis in one turn', chance: 0.5, test: (x) => x.chain >= 5 },
    { id: 'photofinish', tier: 3, title: 'Photo Finish', how: 'Win by 100 points or less', chance: 0.4, test: (x) => !x.midsummer && x.lead <= 100 },
    { id: 'skyhigh', tier: 3, title: 'Sky High', how: 'Finish 2,000 or more above the target', chance: 0.4, test: (x) => !x.midsummer && x.over >= 2000 },
    { id: 'mountain', tier: 3, title: 'Berry Mountain', how: 'Bank 5,000 or more in one turn', chance: 0.1, test: (x) => x.best >= 5000 },
  ];
  // Not listed in the rules, so that they come as a surprise
  LIST.push(...[
    { id: 'bullseye', tier: 1, title: 'Bullseye', how: 'Finish with exactly the target score', chance: 13, test: (x) => !x.midsummer && x.over === 0 },
    { id: 'owl', tier: 1, title: 'Night Owl', how: 'Win between midnight and 4 in the morning', chance: 5, clock: true, test: (x) => Boolean(x.date) && x.date.getHours() < 4 },
    { id: 'winter', tier: 2, title: 'Long Winter', how: 'Win after 25 turns or more', chance: 3, test: (x) => x.turns >= 25 },
    { id: 'darkhorse', tier: 2, title: 'Dark Horse', how: 'Go from last place to first in the final turn, with 3 or more players', chance: 0.8, test: (x) => x.fromLast },
    { id: 'blackcat', tier: 2, title: 'Black Cat', how: 'Win on a Friday the 13th', chance: 0.5, clock: true, test: (x) => Boolean(x.date) && x.date.getDay() === 5 && x.date.getDate() === 13 },
  ].map((a) => ({ ...a, secret: true })));

  // "without" achievements need the whole game to have been counted
  const WHOLE = ['steady', 'flawless', 'lightning', 'untouchable', 'quiet'];
  const byId = (id) => LIST.find((a) => a.id === id);
  const EMPTY = { turns: 0, kaikkis: 0, best: 0, lost: 0, busts: 0, snows: 0, chain: 0, oneThrow: 0, taken: 0, lights: 0, behind: 0 };

  // A plain win has no badges, so its rating also looks at the lead and at how few turns failed
  const plainExtra = (x) => Math.floor(Math.max(0, x.lead) / 500) + (!x.late ? Math.max(0, 5 - Math.floor((x.busts + x.snows) / 2)) : 0);

  // Cards only for games to 6,000: a shorter or longer game would make some of them too easy
  const TARGET = 6000;

  function of(s) {
    if (s.phase !== 'over' || !s.winners || s.target !== TARGET) return null;
    const w = s.winners[0], stats = { ...EMPTY, done: {}, ...((s.stats || [])[w] || { late: true }) };
    const score = s.players[w].score, rest = Math.max(...s.players.filter((_, i) => i !== w).map((p) => p.score));
    const x = { ...stats, lead: score - rest, over: score - s.target, midsummer: s.result.type === 'midsummer', date: s.endedAt ? new Date(s.endedAt) : null };
    x.last = s.result.gained;
    x.cards = s.cards !== false; // without cards nobody tells the game about Kaikkis
    x.fromLast = !x.midsummer && s.players.length >= 3 && s.players.every((p, i) => i === w || score - s.result.gained < p.score);
    const earned = LIST.filter((a) => a.test(x) && !(x.late && WHOLE.includes(a.id))).sort((a, b) => b.tier - a.tier || a.chance - b.chance);
    const [main, ...others] = earned, badges = others.filter((a) => a.id !== 'winner');
    const tier = TIERS[main.tier];
    const extra = badges.reduce((sum, a) => sum + a.tier + 1, 0) + Math.floor(x.kaikkis / 2) + Math.floor(x.best / 1000) + (main.id === 'winner' ? plainExtra(x) : 0);
    return {
      id: main.id, badges: badges.map((a) => a.id), rating: Math.min(tier.to, tier.from + extra), name: s.players[w].name, golden: s.golden === true, at: s.endedAt || 0,
      numbers: [x.kaikkis, x.best, score, x.turns, x.lost, x.busts + x.snows],
    };
  }

  // Keep only well-formed values, since they come from another device
  function clean(a) {
    if (!a || typeof a !== 'object' || !byId(a.id)) return null;
    const num = (v, max) => (Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
    return {
      id: byId(a.id).id, badges: (Array.isArray(a.badges) ? a.badges : []).filter((b) => typeof b === 'string' && byId(b)).slice(0, LIST.length),
      rating: num(a.rating, 99), name: typeof a.name === 'string' ? a.name.slice(0, 16) : '', golden: a.golden === true, at: num(a.at, 8e15),
      numbers: Array.from({ length: 6 }, (_, i) => num((a.numbers || [])[i], 1e6)),
    };
  }
  const chanceText = (a) => {
    const often = a.chance >= 100 ? 'Every win' : `About 1 in ${Math.round(100 / a.chance).toLocaleString('en-US')} wins`;
    return a.secret ? `A secret card${a.clock ? '' : `. ${often}`}` : often;
  };
  const fullTitle = (a) => `${a.golden ? 'Golden ' : ''}${byId(a.id).title}`;
  return { TARGET, TIERS, LIST, byId, of, clean, chanceText, fullTitle };
});
