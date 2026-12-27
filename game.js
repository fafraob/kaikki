/* Kaikki: game rules only, no DOM. State is plain JSON so it can be saved. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Kaikki = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEFAULT_TARGET = 6000;
  const DICE = 6;
  const MAX_PLAYERS = 10;

  // canStop: may the player bank before setting aside all six dice?
  const CARDS = {
    berries: { name: 'Berries', canStop: true },
    echo: { name: 'Echo', canStop: true },
    snow: { name: 'Snowed In', canStop: false },
    lights: { name: 'Northern Lights', canStop: false },
    tide: { name: 'Tide', canStop: false },
    trail: { name: 'Trail', canStop: false },
    midsummer: { name: 'Midsummer', canStop: false },
  };

  // Unbiased integer in [0, n)
  function randomInt(n) {
    const limit = Math.floor(0x100000000 / n) * n;
    const buf = new Uint32Array(1);
    do { globalThis.crypto.getRandomValues(buf); } while (buf[0] >= limit);
    return buf[0] % n;
  }

  function newDeck(rng = randomInt) {
    const deck = [];
    const add = (count, card) => { for (let i = 0; i < count; i++) deck.push({ ...card }); };
    for (const value of [200, 300, 400, 500, 600]) add(5, { type: 'berries', value });
    add(5, { type: 'echo' });
    add(10, { type: 'snow' });
    add(5, { type: 'lights' });
    add(5, { type: 'tide' });
    add(5, { type: 'trail' });
    add(1, { type: 'midsummer' });
    for (let i = deck.length - 1; i > 0; i--) {
      const j = rng(i + 1);
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  // own: players roll real dice and enter one total per turn.
  // cards: with own dice, whether this device also shows the cards.
  function newGame(names, { target = DEFAULT_TARGET, own = false, cards = true } = {}, rng = randomInt) {
    if (names.length < 2 || names.length > MAX_PLAYERS) throw new Error('Kaikki needs 2 to 10 players');
    const s = {
      version: 5,
      target,
      own,
      cards: cards || !own,
      players: names.map((name) => ({ name, score: 0 })),
      current: 0,
      deck: newDeck(rng),
      winners: null,
      stats: names.map(() => newStats()),
    };
    startTurn(s, rng);
    s.golden = rng(20) === 0; // the winner's card will be a golden one; settled now, so that Undo can't try again
    s.foil = rng(5); // and so is the pattern in its reflection
    return s;
  }

  // What each player achieved in this game, for the winner's card (awards.js)
  const newStats = () => ({
    turns: 0, kaikkis: 0, best: 0, lost: 0, busts: 0, snows: 0, chain: 0, oneThrow: 0, taken: 0, lights: 0, behind: 0, nerves: 0, dares: 0,
    aces: 0, echo: 0, run: 0, safe: 0, hot: 0, hottest: 0, cold: 0, banks: 0, leads: 0, worst: 0, done: {},
  });
  // Games saved before achievements were counted start counting late
  function statsOf(s, i = s.current) {
    if (!s.stats) s.stats = s.players.map(() => ({ ...newStats(), late: true }));
    return s.stats[i];
  }

  // Every turn opens with its card already drawn.
  function startTurn(s, rng) {
    s.phase = 'draw'; // on screen: roll | select | cleared, own dice: enter, both: ended | over
    s.card = null;
    s.carried = 0; // points from cards already completed this turn
    s.tides = 0; // Tide cards completed this turn, applied to the leader on banking
    s.chain = 0; // Kaikkis in this turn
    s.dared = false; // went on with 2,000 or more at risk
    s.kaikki = null; // the last completed card: { type, value, from, to }
    s.result = null;
    if (s.cards) return draw(s, rng);
    resetDice(s);
    s.phase = 'enter';
  }

  function resetDice(s) {
    s.roll = [];
    s.selected = [];
    s.kept = [];
    s.dicePoints = 0;
  }

  const countOf = (values, v) => values.filter((x) => x === v).length;

  // Points for dice set aside from one roll, or null if any die does not score.
  function scoreDice(values) {
    let points = 0;
    for (let v = 1; v <= 6; v++) {
      const n = countOf(values, v);
      const triplets = Math.floor(n / 3);
      const rest = n % 3;
      points += triplets * (v === 1 ? 1000 : v * 100);
      if (rest) {
        if (v === 1) points += rest * 100;
        else if (v === 5) points += rest * 50;
        else return null;
      }
    }
    return points;
  }

  function dieScores(s, i) {
    const v = s.roll[i];
    if (s.card.type === 'trail') return !s.kept.includes(v);
    return v === 1 || v === 5 || countOf(s.roll, v) >= 3;
  }

  function canToggle(s, i) {
    if (s.phase !== 'select') return false;
    if (s.card.type === 'lights' || !dieScores(s, i)) return false; // Northern Lights takes every scoring die itself
    const v = s.roll[i];
    if (s.selected.includes(i)) return true;
    if (s.card.type === 'trail') return !selectedValues(s).includes(v); // one die per number
    if (v === 1 || v === 5) return true;
    const free = s.roll.filter((x, j) => x === v && !s.selected.includes(j)).length;
    return free >= 3; // the spare die of a four or five of a kind is worth nothing
  }

  // Move a rolled die (or its triplet) to the set-aside row, or back again.
  function toggle(s, i) {
    if (!canToggle(s, i)) return;
    const on = s.selected.includes(i);
    let group = [i];
    if (s.card.type !== 'trail' && s.roll[i] !== 1 && s.roll[i] !== 5) {
      const others = s.roll.map((_, j) => j)
        .filter((j) => j !== i && s.roll[j] === s.roll[i] && s.selected.includes(j) === on);
      group = [i, others[0], others[1]];
    }
    s.selected = on ? s.selected.filter((j) => !group.includes(j)) : [...s.selected, ...group];
  }

  function everyScoringDie(s) {
    const picked = [];
    for (let v = 1; v <= 6; v++) {
      const idx = s.roll.map((_, j) => j).filter((j) => s.roll[j] === v);
      const n = v === 1 || v === 5 ? idx.length : Math.floor(idx.length / 3) * 3;
      picked.push(...idx.slice(0, n));
    }
    return picked;
  }

  const selectedValues = (s) => s.selected.map((i) => s.roll[i]);
  const selectionPoints = (s) => (s.card && s.card.type === 'trail' ? 0 : scoreDice(selectedValues(s)) || 0);
  const completesSix = (s) => s.phase === 'select' && s.kept.length + s.selected.length === DICE;

  // What the player holds right now. Tide, Trail and Midsummer ignore dice values.
  function turnPoints(s) {
    const fixed = s.card && ['tide', 'trail', 'midsummer'].includes(s.card.type);
    return s.carried + (fixed ? 0 : s.dicePoints + (s.phase === 'select' ? selectionPoints(s) : 0));
  }

  function draw(s, rng = randomInt) {
    if (s.phase !== 'draw' && s.phase !== 'cleared') return;
    if (s.phase === 'cleared' && s.carried >= 2000) s.dared = true;
    if (!s.deck.length) s.deck = newDeck(rng);
    s.card = s.deck.pop();
    resetDice(s);
    s.cleared = 0;
    s.rolls = 0; // with this card
    if (s.card.type === 'snow') end(s, 'snow', 0, s.carried);
    else s.phase = s.own ? 'enter' : 'roll';
  }

  // Every score that exactly n dice can make, from single 1s and 5s and triplets
  const SCORES = [new Set([0])];
  for (let n = 1; n <= DICE; n++) {
    SCORES[n] = new Set();
    for (const p of SCORES[n - 1]) SCORES[n].add(p + 50).add(p + 100);
    if (n >= 3) for (const p of SCORES[n - 3]) for (const t of [200, 300, 400, 500, 600, 1000]) SCORES[n].add(p + t);
  }
  const canStopWith = (points) => SCORES.slice(1, DICE).some((set) => set.has(points)); // one to five dice
  const canClearWith = (points) => SCORES[DICE].has(points); // all six

  // Own dice: the players type one dice total per card, the app adds what the card is worth.
  // Without a card on this device (card is null) they type one total for the whole turn.
  const countsDice = (s) => !s.card || ['berries', 'echo', 'lights'].includes(s.card.type);

  function canKaikki(s, points = 0) {
    if (s.phase !== 'enter' || !s.card || s.card.type === 'lights') return false;
    return countsDice(s) ? canClearWith(points) : points === 0;
  }
  function kaikki(s, points = 0) {
    if (!canKaikki(s, points)) return;
    s.dicePoints = points;
    completeCard(s);
  }

  function canBankOwn(s, points = 0) {
    if (s.phase === 'cleared') return points === 0;
    if (s.phase !== 'enter' || !countsDice(s) || points < 0 || points % 50) return false;
    if (!s.card) return points > 0;
    if (s.card.type === 'lights') return true; // any number of rolls, and nothing is ever lost
    return canStopWith(points);
  }
  function bankOwn(s, points = 0) {
    if (!canBankOwn(s, points)) return;
    s.dicePoints = points;
    end(s, s.card && s.card.type === 'lights' ? 'lights' : 'banked', turnPoints(s), 0);
  }

  const canFail = (s) => s.phase === 'enter' && !(s.card && s.card.type === 'lights');
  function fail(s) {
    if (canFail(s)) end(s, 'none', 0, turnPoints(s));
  }

  // The player is not there: the turn ends without points.
  function skip(s) {
    if (s.phase !== 'ended' && s.phase !== 'over') end(s, 'skip', 0, turnPoints(s));
  }

  const canWin = (s) => s.phase === 'enter' && !s.cards;

  // Cards on another device: the writer notes completed Tides, 0 to 2.
  function cycleTides(s) {
    if (s.phase === 'enter' && !s.cards) s.tides = (s.tides + 1) % 3;
  }

  function winWithMidsummer(s) {
    if (canWin(s)) midsummerWin(s);
  }

  function midsummerWin(s) {
    statsOf(s).turns++;
    s.winners = [s.current];
    s.result = { type: 'midsummer', gained: 0, lost: 0, hit: [] };
    s.phase = 'over';
  }

  function canRoll(s) {
    return s.phase === 'roll' || (s.phase === 'select' && s.selected.length > 0 && !completesSix(s));
  }

  function roll(s, rng = randomInt) {
    if (!canRoll(s)) return;
    if (s.phase === 'select') keepSelected(s);
    s.roll = Array.from({ length: DICE - s.kept.length }, () => rng(6) + 1);
    s.selected = [];
    s.phase = 'select';
    s.rolls = (s.rolls || 0) + 1;
    if (s.card.type === 'lights') s.selected = everyScoringDie(s);
    if (!s.roll.some((_, i) => dieScores(s, i))) nothingScores(s);
    else if (s.roll.length === 1 && s.card.type !== 'lights' && s.carried + s.dicePoints >= 1000) statsOf(s).nerves = (statsOf(s).nerves || 0) + 1;
  }

  function nothingScores(s) {
    const held = turnPoints(s);
    if (s.card.type === 'lights') end(s, 'lights', held, 0);
    else end(s, 'bust', 0, held);
  }

  function keepSelected(s) {
    if (s.card.type !== 'trail' && countOf(selectedValues(s), 1) >= 3) statsOf(s).aces = (statsOf(s).aces || 0) + 1;
    s.dicePoints += selectionPoints(s);
    s.kept.push(...selectedValues(s));
    s.roll = [];
    s.selected = [];
  }

  // All six dice are set aside: a "Kaikki".
  function clearSix(s) {
    if (!completesSix(s)) return;
    if (!s.kept.length) statsOf(s).oneThrow++;
    keepSelected(s);
    completeCard(s);
  }

  // Apply the card's effect to the points of this turn.
  function completeCard(s) {
    s.cleared++;
    const type = s.card.type, mine = statsOf(s);
    s.chain = (s.chain || 0) + 1;
    mine.kaikkis++;
    mine.chain = Math.max(mine.chain, s.chain);
    mine.done[type] = (mine.done[type] || 0) + 1;
    if (type === 'midsummer') {
      if (s.cleared === 2) {
        midsummerWin(s);
      } else {
        resetDice(s);
        s.phase = s.own ? 'enter' : 'roll';
      }
      return;
    }
    const from = turnPoints(s);
    if (type === 'tide') {
      s.carried += 1000;
      s.tides++;
    } else if (type === 'trail') {
      s.carried += 2000;
    } else {
      s.carried += s.dicePoints;
      if (type === 'berries') s.carried += s.card.value;
      if (type === 'echo') { mine.echo = Math.max(mine.echo || 0, s.carried); s.carried *= 2; }
    }
    s.dicePoints = 0;
    s.kaikki = { type, value: s.card.value, from, to: s.carried };
    if (type === 'lights') {
      resetDice(s);
      s.phase = 'roll';
    } else {
      s.phase = 'cleared';
    }
  }

  // Everyone sharing the lead loses 1,000, except the player whose turn it is.
  function leaders(s) {
    const top = Math.max(...s.players.map((p) => p.score));
    return s.players.map((_, i) => i).filter((i) => i !== s.current && top > 0 && s.players[i].score === top);
  }

  function hitLeaders(s, hit) {
    for (const i of leaders(s)) {
      const p = s.players[i];
      const lost = Math.min(1000, p.score);
      p.score -= lost;
      statsOf(s).taken += lost;
      const seen = hit.find((h) => h.player === i);
      if (seen) seen.lost += lost;
      else hit.push({ player: i, lost });
    }
  }

  function canBank(s) {
    if (s.phase === 'cleared') return true;
    if (s.own) return canBankOwn(s);
    return s.phase === 'select' && CARDS[s.card.type].canStop && s.selected.length > 0 && !completesSix(s);
  }

  function bank(s) {
    if (!canBank(s)) return;
    if (s.phase === 'select') keepSelected(s);
    end(s, 'banked', turnPoints(s), 0);
  }

  // Good and bad turns in a row. Older saves lack some of these numbers.
  function countRuns(mine, type, gained, lost) {
    const add = (key, n = 1) => { mine[key] = (mine[key] || 0) + n; };
    if (gained > 0) {
      add('banks');
      add('run');
      if (gained >= 1000) add('hot'); else mine.hot = 0;
    } else {
      mine.run = mine.hot = 0;
      if (!mine.banks && type !== 'skip') add('cold'); // failed turns before the first points
    }
    mine.safe = Math.max(mine.safe || 0, mine.run);
    mine.hottest = Math.max(mine.hottest || 0, mine.hot);
    mine.worst = Math.max(mine.worst || 0, lost);
  }

  function end(s, type, gained, lost) {
    const hit = [];
    if (type === 'banked' || type === 'lights') for (let n = s.tides; n > 0; n--) hitLeaders(s, hit);
    const p = s.players[s.current];
    p.score += gained;
    const mine = statsOf(s);
    const rest = Math.max(...s.players.filter((x) => x !== p).map((x) => x.score));
    if (p.score > rest && p.score - gained < rest) mine.leads = (mine.leads || 0) + 1; // overtook everyone
    mine.turns++;
    mine.best = Math.max(mine.best, gained);
    mine.lost += lost;
    if (type === 'bust' || type === 'none') mine.busts++;
    if (type === 'snow') mine.snows++;
    countRuns(mine, type, gained, lost);
    if (s.dared && (type === 'banked' || type === 'lights')) mine.dares = (mine.dares || 0) + 1;
    if (type === 'lights') mine.lights = Math.max(mine.lights, gained);
    const top = Math.max(...s.players.map((x) => x.score));
    s.players.forEach((x, i) => { statsOf(s, i).behind = Math.max(statsOf(s, i).behind, top - x.score); });
    s.result = { type, gained, lost, hit };
    s.phase = 'ended';
    if (p.score >= s.target) { // first to the target wins at once
      s.winners = [s.current];
      s.phase = 'over';
    }
  }

  // Give up on showing cards here: from now on they are drawn elsewhere.
  function detachCards(s) {
    if (s.phase === 'over') return;
    s.cards = false;
    startTurn(s);
  }

  function next(s, rng = randomInt) {
    if (s.phase !== 'ended') return;
    s.last = { ...s.result, player: s.current };
    s.current = (s.current + 1) % s.players.length;
    startTurn(s, rng);
  }

  return {
    statsOf, randomInt, everyScoringDie, detachCards, DEFAULT_TARGET, DICE, MAX_PLAYERS, CARDS, newDeck, newGame, scoreDice, dieScores, canToggle, toggle,
    canStopWith, canClearWith, canKaikki, kaikki, canBankOwn, bankOwn, canFail, fail, skip, canWin, cycleTides, winWithMidsummer, completesSix, turnPoints, leaders, draw, canRoll, roll, clearSix, canBank, bank, next,
  };
});
