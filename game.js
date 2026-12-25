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

  function newDeck(rng) {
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

  // own: players roll real dice and log them here
  function newGame(names, { target = DEFAULT_TARGET, own = false } = {}, rng = randomInt) {
    if (names.length < 2 || names.length > MAX_PLAYERS) throw new Error('Kaikki needs 2 to 10 players');
    const s = {
      version: 2,
      target,
      own,
      players: names.map((name) => ({ name, score: 0 })),
      current: 0,
      deck: newDeck(rng),
      winners: null,
    };
    startTurn(s);
    return s;
  }

  function startTurn(s) {
    s.phase = 'draw'; // draw | roll | select | cleared | ended | over (own dice skip 'roll')
    s.card = null;
    s.carried = 0; // points from cards already completed this turn
    s.tides = 0; // Tide cards completed this turn, applied to the leader on banking
    s.result = null;
    resetDice(s);
    s.cleared = 0;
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
    if (s.own) return s.selected.includes(i);
    if (s.card.type === 'lights' || !dieScores(s, i)) return false;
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
    if (s.own) {
      s.roll = s.roll.filter((_, j) => !group.includes(j));
      s.selected = s.roll.map((_, j) => j);
    } else {
      s.selected = on ? s.selected.filter((j) => !group.includes(j)) : [...s.selected, ...group];
    }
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
    if (!s.deck.length) s.deck = newDeck(rng);
    s.card = s.deck.pop();
    resetDice(s);
    s.cleared = 0;
    if (s.card.type === 'snow') end(s, 'snow', 0, s.carried);
    else ready(s);
  }

  function ready(s) {
    s.phase = s.own ? 'select' : 'roll';
  }

  function canRoll(s) {
    return s.phase === 'roll' || (s.phase === 'select' && s.selected.length > 0 && !completesSix(s));
  }

  function roll(s, rng = randomInt) {
    if (!canRoll(s)) return;
    if (s.phase === 'select') keepSelected(s);
    if (s.own) return;
    s.roll = Array.from({ length: DICE - s.kept.length }, () => rng(6) + 1);
    s.selected = [];
    s.phase = 'select';
    if (!s.roll.some((_, i) => dieScores(s, i))) {
      nothingScores(s);
    } else if (s.card.type === 'lights') {
      s.selected = everyScoringDie(s);
    }
  }

  function nothingScores(s) {
    const held = turnPoints(s);
    if (s.card.type === 'lights') end(s, 'lights', held, 0);
    else end(s, 'bust', 0, held);
  }

  // Own dice: log one die, or a whole triplet for numbers that only score in threes.
  const logSize = (s, v) => (s.card.type === 'trail' || v === 1 || v === 5 ? 1 : 3);

  function canLog(s, v) {
    if (!s.own || s.phase !== 'select') return false;
    if (s.card.type === 'trail' && (s.kept.includes(v) || s.roll.includes(v))) return false;
    return s.kept.length + s.roll.length + logSize(s, v) <= DICE;
  }

  function log(s, v) {
    if (!canLog(s, v)) return;
    for (let n = logSize(s, v); n > 0; n--) s.roll.push(v);
    s.selected = s.roll.map((_, i) => i);
  }

  const canLogNothing = (s) => s.own && s.phase === 'select' && !s.selected.length;
  function logNothing(s) {
    if (canLogNothing(s)) nothingScores(s);
  }

  function keepSelected(s) {
    s.dicePoints += selectionPoints(s);
    s.kept.push(...selectedValues(s));
    s.roll = [];
    s.selected = [];
  }

  // All six dice are set aside: a "Kaikki".
  function clearSix(s) {
    if (!completesSix(s)) return;
    keepSelected(s);
    s.cleared++;
    const type = s.card.type;
    if (type === 'midsummer') {
      if (s.cleared === 2) {
        s.winners = [s.current];
        s.result = { type: 'midsummer', gained: 0, lost: 0, hit: [] };
        s.phase = 'over';
      } else {
        resetDice(s);
        ready(s);
      }
      return;
    }
    if (type === 'tide') {
      s.carried += 1000;
      s.tides++;
    } else if (type === 'trail') {
      s.carried += 2000;
    } else {
      s.carried += s.dicePoints;
      if (type === 'berries') s.carried += s.card.value;
      if (type === 'echo') s.carried *= 2;
    }
    s.dicePoints = 0;
    if (type === 'lights') {
      resetDice(s);
      ready(s);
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
      const seen = hit.find((h) => h.player === i);
      if (seen) seen.lost += lost;
      else hit.push({ player: i, lost });
    }
  }

  function canBank(s) {
    if (s.phase === 'cleared') return true;
    return s.phase === 'select' && CARDS[s.card.type].canStop && s.selected.length > 0 && !completesSix(s);
  }

  function bank(s) {
    if (!canBank(s)) return;
    if (s.phase === 'select') keepSelected(s);
    end(s, 'banked', turnPoints(s), 0);
  }

  function end(s, type, gained, lost) {
    const hit = [];
    if (!lost && type !== 'snow') for (let n = s.tides; n > 0; n--) hitLeaders(s, hit);
    const p = s.players[s.current];
    p.score += gained;
    s.result = { type, gained, lost, hit };
    s.phase = 'ended';
    if (p.score >= s.target) { // first to the target wins at once
      s.winners = [s.current];
      s.phase = 'over';
    }
  }

  function next(s) {
    if (s.phase !== 'ended') return;
    s.current = (s.current + 1) % s.players.length;
    startTurn(s);
  }

  return {
    DEFAULT_TARGET, DICE, MAX_PLAYERS, CARDS, newDeck, newGame, scoreDice, dieScores, canToggle, toggle,
    canLog, log, canLogNothing, logNothing, completesSix, turnPoints, leaders, draw, canRoll, roll, clearSix, canBank, bank, next,
  };
});
