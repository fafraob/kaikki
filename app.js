/* Kaikki: screen and input. Rules live in game.js. */
(() => {
  'use strict';
  const K = Kaikki;
  const app = document.getElementById('app');
  const live = document.getElementById('live');
  const SAVE = 'kaikki.game';
  const SETUP = 'kaikki.setup';
  const HISTORY = 'kaikki.history';
  const VERSION = 5; // raise together with ?v= in index.html, so that no device mixes old and new files
  const DECK = 'kaikki.deck';
  const STAY = ['snow', 'bust', 'lights']; // results that stay on screen until someone taps Next; with own dice only snow does

  const CARD_TEXT = {
    berries: { big: (c) => `+${c.value}`, rule: (c) => `Set aside all six dice to add ${c.value} points.` },
    echo: { big: () => '×2', rule: () => 'Set aside all six dice to double this turn’s points.' },
    snow: { big: () => 'Turn over', rule: () => 'Your turn ends here and its points are lost.' },
    lights: { big: () => 'Keep it all', rule: () => 'Keep rolling until nothing scores. You keep every point!' },
    tide: { big: () => '+/− 1,000', rule: () => 'Set aside all six: +1,000 for you, −1,000 for the leader. No stopping.' },
    trail: { big: () => '2,000', rule: () => 'Collect 1, 2, 3, 4, 5 and 6 for 2,000 points. No stopping.' },
    midsummer: { big: () => 'Win it all', rule: () => 'Set aside all six dice twice in a row to win the game. No stopping.' },
  };
  const CARD_LIST = [
    [{ type: 'berries', value: 300 }, '25, five each of 200 to 600', 'Adds the points shown if you set aside all six dice.'],
    [{ type: 'echo' }, '5'], [{ type: 'snow' }, '10'], [{ type: 'lights' }, '5'],
    [{ type: 'tide' }, '5'], [{ type: 'trail' }, '5'], [{ type: 'midsummer' }, '1'],
  ];

  const fmt = (n) => n.toLocaleString('en-US');
  const esc = (t) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
    set(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode: play on without saving */ } },
    del(key) { try { localStorage.removeItem(key); } catch { /* same */ } },
  };

  const saved = store.get(SAVE);
  let game = saved && saved.version >= 2 ? upgrade(saved) : null;
  const setup = { names: ['', ''], target: K.DEFAULT_TARGET, own: false, cards: true, ...store.get(SETUP) };
  // Steps that can be undone. On-screen games forget them at each roll, so nobody can take back a roll.
  let history = ((game && store.get(HISTORY)) || []).filter((h) => h.game).map((h) => ({ ...h, game: upgrade(h.game) }));
  let entry = ''; // own dice: the total being typed
  let deck = store.get(DECK); // this device as the card deck: { left, drawn }
  let link = null; // connection between score keeper and deck screens
  let linkStatus = '';
  let remote = null; // on a connected deck screen: what the score keeper last sent
  let turnChanged = -1000; // when the screen last changed under the player's finger
  let animate = ''; // 'roll' or 'card', for one render only

  // Games saved by an earlier version
  function upgrade(s) {
    if (s.version === 5) return s;
    if (s.version === 4) {
      s.version = 5;
      if (s.own) { s.carried += s.dicePoints; s.dicePoints = 0; } // points were collected bit by bit
      return s;
    }
    if (s.version === 3) {
      s.version = 5;
      if (s.own) s.carried += s.run || 0;
      if (s.own && s.card && s.card.type === 'tide' && s.phase === 'enter') s.tides--; // now counted when completed
      return s;
    }
    s.version = 5;
    s.cards = true;
    if (s.phase === 'draw') K.draw(s);
    else if (s.own && (s.phase === 'select' || s.phase === 'cleared')) {
      if (s.phase === 'select') s.phase = 'enter';
    } else if (K.completesSix(s) && s.card.type !== 'lights') K.clearSix(s);
    return s;
  }

  const STATUS = {
    connecting: 'Connecting…', waiting: 'Waiting for the deck', missing: 'Looking for the score keeper…',
    offline: 'No connection. Trying again…', on: 'Connected',
    version: 'Different versions. Reload this page on both devices.',
  };
  // The score keeper's game is linked to a deck screen, and that screen is there right now
  const linked = () => Boolean(game && game.remote && linkStatus === 'on');

  const topbar = () => `<header class="top"><h1>Kaikki</h1><nav>
    ${game && game.remote ? `<button class="link ${linked() ? 'on' : 'off'}" data-act="showLink" aria-label="Card deck: ${STATUS[linkStatus] || ''}">Deck</button>` : ''}
    <button class="link" data-act="rules">Rules</button>
    ${game ? '<button class="link" data-act="leave">New game</button>' : ''}</nav></header>`;

  const GRIP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14M5 15h14"/></svg>';
  const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';

  function setupView() {
    const { names, target, own, cards } = setup;
    const choice = (name, value, on, title, text) => `<label class="choice"><input type="radio" name="${name}" value="${value}" data-key="${name}-${value}" ${on ? 'checked' : ''}><span><b>${title}</b>${text}</span></label>`;
    return `${topbar()}<main class="setup">
      <div class="setup-art">${Art.card({ type: 'midsummer' })}</div>
      <form id="players">
        <h2>Who’s playing?</h2>
        <p>Add 2 to 10 players. Drag the handles to change the turn order.</p>
        <ul>${names.map((n, i) => `<li class="player">
          <button type="button" class="icon grip" data-i="${i}" data-key="grip-${i}" aria-label="Move player ${i + 1}, use the up and down arrow keys">${GRIP}</button>
          <input data-key="name-${i}" data-i="${i}" value="${esc(n)}" maxlength="16" aria-label="Player ${i + 1}" placeholder="Player ${i + 1}" autocomplete="off" enterkeyhint="next">
          ${names.length > 2 ? `<button type="button" class="icon" data-act="remove" data-i="${i}" aria-label="Remove player ${i + 1}">${CROSS}</button>` : ''}
        </li>`).join('')}</ul>
        <button type="button" class="link" data-act="addPlayer" data-key="add" ${names.length >= K.MAX_PLAYERS ? 'disabled' : ''}>Add player</button>
        <fieldset><legend>Dice</legend><div class="choices">
          ${choice('dice', 'screen', !own, 'On screen', 'Kaikki rolls for you')}
          ${choice('dice', 'own', own, 'Your own', 'Roll real dice, type in the points')}
        </div></fieldset>
        ${own ? `<fieldset><legend>Cards</legend><div class="choices">
          ${choice('cards', 'here', cards, 'This device', 'Cards and scores together')}
          ${choice('cards', 'away', !cards, 'Second device', 'This one only keeps score')}
        </div>${cards ? '' : '<p class="hint">You’ll get a code to connect the second device when you start.</p>'}</fieldset>` : ''}
        <div class="goal"><label for="target">Points to win</label><div class="stepper">
          <button type="button" class="icon" data-act="less" aria-label="500 fewer points"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg></button>
          <input id="target" name="target" type="number" inputmode="numeric" min="500" max="50000" step="50" required value="${target}">
          <button type="button" class="icon" data-act="more" aria-label="500 more points"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg></button>
        </div></div>
        <button class="btn primary wide">Start game</button>
        <p class="hint">Keeping score on another device? <button type="button" class="link" data-act="join">Use as card deck</button></p>
      </form></main>`;
  }

  // Points of the running turn: collected, but not banked yet
  const typed = () => {
    const points = Number(entry);
    return K.canBankOwn(game, points) || K.canKaikki(game, points) ? points : 0;
  };
  function pending() {
    if (game.phase === 'ended' || game.phase === 'over') return 0;
    return K.turnPoints(game) + (game.own ? typed() : 0);
  }

  function scoresView(s, extra) {
    return `<ol class="scores" aria-label="Scores">${s.players.map((p, i) => `
      <li class="${i === s.current ? 'now' : ''}" ${i === s.current ? 'aria-current="true"' : ''}>
        <span class="name">${esc(p.name)}</span><em>${i === s.current && extra ? `+${fmt(extra)}` : ''}</em><span class="pts">${fmt(p.score)}</span>
        <span class="bar"><i style="width:${Math.min(100, (p.score / s.target) * 100)}%"></i>${i === s.current && extra ? `<u style="width:${Math.min(100, (extra / s.target) * 100)}%"></u>` : ''}</span>
      </li>`).join('')}</ol>`;
  }

  const SPECIAL = Object.keys(K.CARDS).filter((type) => type !== 'berries');
  function cardView(card, stamp) {
    const t = CARD_TEXT[card.type];
    const special = SPECIAL.includes(card.type) ? `special ${card.type}` : '';
    // --t keeps moving pictures in step when the screen is redrawn
    return `<article class="card face ${special} ${animate === 'card' ? 'flip' : ''}">
      <div class="art" style="--t:-${Math.round(performance.now())}ms">${Art.card(card)}${stamp ? `<b class="stamp">${esc(stamp)}</b>` : ''}</div>
      <div class="text"><h2>${K.CARDS[card.type].name}</h2><strong>${t.big(card)}</strong><p>${t.rule(card)}</p></div>
    </article>`;
  }

  // What a Kaikki was worth, for example "750 + 400 = 1,150"
  function kaikkiSum(k) {
    if (k.type === 'echo') return `${fmt(k.from)} × 2 = ${fmt(k.to)}`;
    return k.from ? `${fmt(k.from)} + ${fmt(k.to - k.from)} = ${fmt(k.to)}` : `+${fmt(k.to)}`;
  }
  const bonusText = (card) => ({ berries: `+${card.value}`, echo: '×2', tide: '+1,000', trail: '+2,000' }[card.type] || '');
  // Sticker on the card once it is completed
  function stampText() {
    const s = game;
    if (s.phase === 'cleared') return `Kaikki! ${bonusText(s.card)}`;
    return s.card && s.card.type === 'midsummer' && s.cleared === 1 ? 'Kaikki! 1 of 2' : '';
  }
  const needsKeys = () => game.phase !== 'cleared' && (!game.card || ['berries', 'echo', 'lights'].includes(game.card.type));

  // One line on how a turn ended
  function outcome(r, who) {
    const hit = r.hit.map((h) => ` ${game.players[h.player].name} loses ${fmt(h.lost)}.`).join('');
    const lost = r.lost ? ` ${fmt(r.lost)} points lost.` : '';
    switch (r.type) {
      case 'banked': return `${who} banks ${fmt(r.gained)}.${hit}`;
      case 'lights': return `The lights fade. ${who} keeps ${fmt(r.gained)}.${hit}`;
      case 'snow': return `${who} is snowed in.${lost}`;
      case 'bust': return `Nothing scores for ${who}.${lost}`;
      default: return r.lost ? `${who} loses the ${fmt(r.lost)} from this turn.` : `${who} gets no points.`;
    }
  }

  // The previous player's result, until the current player has done something
  function lastTurn() {
    const s = game;
    if (!s.last || s.carried || s.cleared || s.kept.length || (s.roll.length && s.phase !== 'ended')) return '';
    return outcome(s.last, s.players[s.last.player].name);
  }

  function message() {
    const s = game, who = s.players[s.current].name;
    switch (s.phase) {
      case 'enter': {
        const lead = s.tides ? K.leaders(s).map((i) => s.players[i].name) : [];
        const card = s.card && s.card.type;
        if (Number(entry) % 50) return 'Points go in steps of 50.';
        if (card === 'midsummer') return s.cleared ? 'One down! One more Kaikki wins the game.' : `${who}, two Kaikkis in a row win the game.`;
        if (card === 'tide' || card === 'trail') return `${who}, get a Kaikki or lose it all.`;
        if (card === 'lights') return `${who}, roll until nothing scores, then bank it all.`;
        if (lead.length) return `${lead.join(' and ')} will lose ${fmt(s.tides * 1000)}.`;
        if (!card) return `${who}, type in the points of your turn.`;
        const points = Number(entry);
        if (!points) return `${who}, type in what your dice score on this card.`;
        if (K.canKaikki(s, points)) {
          const held = K.turnPoints(s) + points;
          const total = card === 'echo' ? held * 2 : held + s.card.value;
          return `With a Kaikki: ${fmt(total)}.${K.canStopWith(points) ? '' : ' Only six dice can score that.'}`;
        }
        return K.canStopWith(points) ? (points < 300 ? 'Too low for a Kaikki, which scores at least 300.' : 'Six dice can’t score exactly that.') : 'Your dice can’t score that on one card.';
      }
      case 'roll':
        if (s.cleared) return s.card.type === 'midsummer' ? 'Kaikki! Once more to win the game.' : 'Kaikki! Roll all six again.';
        return `${who}, roll the dice.`;
      case 'select':
        if (K.completesSix(s)) return 'Kaikki! Roll all six again.';
        if (s.card.type === 'lights') return 'Every scoring die is set aside for you.';
        if (s.selected.length) return K.canBank(s) ? 'Bank your points or roll on.' : 'Roll on. You can’t stop yet.';
        return s.card.type === 'trail' ? 'Tap the new numbers to set them aside.' : 'Tap the dice you want to set aside.';
      case 'cleared': {
        const lead = s.tides ? K.leaders(s).map((i) => s.players[i].name) : [];
        return `Kaikki! ${s.kaikki ? kaikkiSum(s.kaikki) : ''}${lead.length ? `. ${lead.join(' and ')} will lose ${fmt(s.tides * 1000)}.` : ''}`;
      }
      case 'ended': return outcome(s.result, who);
      default: return '';
    }
  }

  function diceView() {
    const s = game;
    if (!s.roll.length) {
      const n = s.phase === 'cleared' || s.phase === 'ended' ? 0 : K.DICE - s.kept.length;
      return `<div class="dice" aria-hidden="true">${'<span class="die blank"></span>'.repeat(n)}</div>`;
    }
    return `<div class="dice ${animate === 'roll' ? 'rolling' : ''}" role="group" aria-label="Rolled dice">${s.roll.map((v, i) =>
      s.selected.includes(i) ? '<span class="die blank"></span>'
        : `<button class="die" data-act="toggle" data-i="${i}" data-key="die-${i}" style="--i:${i}"
        aria-label="Set aside ${v}" ${K.canToggle(s, i) ? '' : 'disabled'}>${Art.die(v)}</button>`).join('')}</div>`;
  }

  const undoButton = () => (history.length ? '<button type="button" class="link" data-act="undo" data-key="undo">Undo</button>' : '');

  // Own dice: number keys for the turn's total
  function keypadView() {
    const off = game.phase === 'enter' ? '' : 'disabled';
    return `<div class="keys" role="group" aria-label="Points this turn">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'back'].map((k) =>
      `<button class="key" data-act="key" data-i="${k}" data-key="key-${k}" ${off} ${k === 'back' ? 'aria-label="Delete last digit"' : ''}>${
        k === 'back' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11v12H9l-6-6zM12.500 9.500l5 5M17.500 9.500l-5 5"/></svg>' : k}</button>`).join('')}</div>`;
  }

  function ownTools() {
    const s = game;
    const tides = ['+/− Tide', '+/− Tide ✓', '+/− Tide ✓✓'][s.tides] || '';
    return `<div class="tools">${s.cards
      ? ''
      : `<button class="link" data-act="tide" data-key="tide" aria-label="Tides completed this turn: ${s.tides}">${tides}</button>
         <button class="link" data-act="win" data-key="win">Midsummer win</button>`}${undoButton()}</div>`;
  }

  // The turn so far, and the number being typed
  function turnFigure() {
    const held = K.turnPoints(game);
    if (!entry) return fmt(held);
    return held ? `${fmt(held)} <span>+ ${fmt(Number(entry))}</span>` : fmt(Number(entry));
  }

  // Cards on another device: who is playing and what they have typed takes the card's place
  function sheetView() {
    const s = game;
    return `<div class="card sheet"><p>${esc(lastTurn())}</p><h2>${esc(s.players[s.current].name)}</h2><strong>${s.phase === 'ended' ? 0 : turnFigure()}</strong><p>${esc(message())}</p>${
      s.card ? `<p class="mini">${K.CARDS[s.card.type].name} <b>${CARD_TEXT[s.card.type].big(s.card)}</b></p>` : ''}</div>`;
  }

  // Dice from earlier rolls are locked; dice from this roll can be tapped to go back.
  function trayView() {
    const s = game;
    const slots = [
      ...s.kept.map((v) => `<span class="die kept" role="img" aria-label="${v}, locked">${Art.die(v)}</span>`),
      ...s.selected.map((i) => `<button class="die on" data-act="toggle" data-i="${i}" data-key="die-${i}"
        aria-label="Put back ${s.roll[i]}" ${K.canToggle(s, i) ? '' : 'disabled'}>${Art.die(s.roll[i])}</button>`),
    ];
    while (slots.length < K.DICE) slots.push('<span class="die blank"></span>');
    return `<div class="tray" role="group" aria-label="Set aside"><div class="tray-top"><span>Set aside</span>${undoButton()}</div><div class="dice">${slots.join('')}</div></div>`;
  }

  const canBankNow = () => K.canBankOwn(game, Number(entry));

  function actionsView() {
    const s = game;
    const btn = (act, label, primary, off) =>
      `<button class="btn ${primary ? 'primary' : ''}" data-act="${act}" data-key="${primary ? 'main' : act}" ${off ? 'disabled' : ''}>${label}</button>`;
    const pts = fmt(K.turnPoints(s));
    if (s.phase === 'enter') {
      const card = s.card && s.card.type;
      const bank = btn('enter', canBankNow() && pending() ? `Bank ${fmt(pending())}` : card === 'lights' && !entry ? 'No points' : 'Bank', true, !canBankNow());
      if (card === 'lights') return bank;
      const none = btn('none', 'No points');
      if (!card) return none + bank;
      const label = card !== 'midsummer' ? `Kaikki! ${bonusText(s.card)}` : s.cleared ? 'Second Kaikki: win!' : 'First Kaikki';
      const kaikki = `<button class="btn kaikki" data-act="kaikki" data-key="kaikki" ${K.canKaikki(s, Number(entry)) ? '' : 'disabled'}>${label}</button>`;
      return none + kaikki + (needsKeys() ? bank : '');
    }
    if (s.phase === 'roll') return btn('roll', 'Roll six dice', true);
    if (s.phase === 'cleared') return btn('draw', 'Risk a new card') + btn('bank', `Bank ${pts}`, true);
    if (s.phase === 'ended') {
      const next = s.players[(s.current + 1) % s.players.length].name;
      return btn('next', `Next: ${esc(next)}`, true);
    }
    if (K.completesSix(s)) return btn('rollAll', 'Roll all six again', true); // Northern Lights
    const left = K.DICE - s.kept.length - s.selected.length;
    return (K.CARDS[s.card.type].canStop ? btn('bank', K.canBank(s) ? `Bank ${pts}` : 'Bank', false, !K.canBank(s)) : '') +
      btn('roll', s.selected.length ? `Roll ${left} ${left === 1 ? 'die' : 'dice'}` : 'Roll again', true, !K.canRoll(s));
  }

  function gameView() {
    const s = game, last = lastTurn();
    const sheet = !s.cards || linked(); // the card is showing on another device
    const points = s.phase === 'ended' ? fmt(s.result.gained) : s.own ? turnFigure() : fmt(K.turnPoints(s));
    return `${topbar()}<main class="table ${sheet ? 'writer' : ''}">
      ${scoresView(s, pending())}
      <section class="stage" aria-label="${sheet ? 'Current player' : 'Current card'}">${sheet ? sheetView() : cardView(s.card, stampText())}</section>
      <section class="play" aria-label="Your turn">
        ${!sheet ? `<div class="status"><p>${last ? `<small>${esc(last)}</small>` : ''}${esc(message())}</p><div class="turn"><span>This turn</span><b>${points}</b></div></div>` : ''}
        ${s.own ? ownTools() + (needsKeys() ? keypadView() : '') : diceView() + trayView()}
        <div class="actions">${actionsView()}</div>
      </section></main>`;
  }

  function overView() {
    const s = game;
    const title = `${s.players[s.winners[0]].name} wins`;
    const order = s.players.map((p, i) => ({ ...p, win: s.winners.includes(i) })).sort((a, b) => b.win - a.win || b.score - a.score);
    return `${topbar()}<main class="setup">
      <div class="setup-art">${Art.card({ type: s.result.type === 'midsummer' ? 'midsummer' : 'lights' })}</div>
      <div><h2>${esc(title)}</h2>
        ${s.result.type === 'midsummer' ? '<p>Two Kaikkis in a row on the Midsummer card.</p>' : `<p>First to ${fmt(s.target)}, with ${fmt(s.result.gained)} points in the last turn.</p>`}
        <ol class="ranking">${order.map((p) => `<li class="${p.win ? 'win' : ''}"><span>${esc(p.name)}</span><b>${fmt(p.score)}</b></li>`).join('')}</ol>
        ${history.length ? `<p>${undoButton()}</p>` : ''}
        <div class="row"><button class="btn" data-act="setup">Change players</button><button class="btn primary" data-act="again">Play again</button></div>
      </div></main>`;
  }

  // This device lies on the table and shows the cards. It needs no link to the writer's device.
  const isDeck = () => /^#deck\b/i.test(location.hash);
  // The whole screen takes on the colours of a special card
  function setTheme() {
    const card = isDeck() ? (deckCode() ? remote && !remote.winner && remote.card : deck && deck.drawn[deck.drawn.length - 1])
      : game && game.phase !== 'over' && game.card;
    document.body.dataset.card = card && SPECIAL.includes(card.type) ? card.type : '';
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.body).backgroundColor;
  }
  const deckCode = () => (/^#deck=([a-z0-9]{6})$/i.exec(location.hash) || ['', ''])[1].toUpperCase();
  function deckView() {
    if (deckCode()) return linkedDeckView();
    return `<header class="top"><h1>Kaikki</h1><nav>
      <button class="link" data-act="rules">Rules</button><button class="link" data-act="shuffle">Shuffle</button><a class="link" href="#">Close</a></nav></header>
      <main class="table deck"><section class="stage" aria-label="Current card" data-act="deckNext">${cardView(deck.drawn[deck.drawn.length - 1])}</section>
      <div class="actions"><button class="btn" data-act="deckBack" data-key="alt" ${deck.drawn.length > 1 ? '' : 'disabled'}>Previous</button>
      <button class="btn primary" data-act="deckNext" data-key="main">Next card</button></div></main>`;
  }
  // Connected: a pure display of the score keeper's game
  function linkedDeckView() {
    const s = remote, on = linkStatus === 'on';
    const top = `<header class="top"><h1>Kaikki</h1><nav><button class="link" data-act="rules">Rules</button><a class="link" href="#">Close</a></nav></header>`;
    if (!s) {
      return `${top}<main class="table deck"><section class="stage"><div class="card sheet"><h2>${STATUS[linkStatus] || ''}</h2>
        <p>Code ${deckCode()}. Keep the game open on the score keeper’s device.</p></div></section>
        <div class="actions"><button class="btn" data-act="join">Change code</button></div></main>`;
    }
    const status = on ? s.text : 'Connection lost. Trying again…';
    return `${top}<main class="table deck linked">${scoresView(s, s.pending)}
      <section class="stage" aria-label="Current card">${s.winner ? `<div class="card face"><div class="art">${Art.card({ type: 'midsummer' })}</div><div class="text"><h2>${esc(s.winner)} wins</h2></div></div>` : cardView(s.card, on ? s.stamp : '')}</section>
      <div class="status"><p>${on && s.last ? `<small>${esc(s.last)}</small>` : ''}${esc(status)}</p>${s.winner ? '' : `<div class="turn"><span>This turn</span><b>${fmt(s.pending)}</b></div>`}</div></main>`;
  }

  // Score keeper: what the deck screens need to know. id names this moment of the game,
  // so that the deck knows when a new card is up.
  let sent = '';
  function share(force) {
    if (!link || !game || !game.remote || isDeck()) return;
    const s = game, over = s.phase === 'over', who = s.players[s.current].name;
    const state = {
      type: 'state', v: VERSION, id: `${s.current}/${s.deck.length}`,
      players: s.players, current: s.current, target: s.target, card: s.card,
      last: over ? '' : lastTurn(),
      text: over ? '' : s.phase === 'ended' ? message() : s.kaikki && s.phase === 'cleared' ? message()
        : `${who}, ${s.cleared ? 'one more Kaikki wins the game!' : 'roll the dice.'}`,
      stamp: stampText(),
      pending: pending(), winner: over ? s.players[s.winners[0]].name : '',
    };
    const text = JSON.stringify(state);
    if (text === sent && !force) return;
    sent = text;
    link.send(state);
  }

  // Deck screen: keep only well-formed values, since they come from another device
  function readState(m) {
    const text = (v, n = 200) => String(v || '').slice(0, n);
    const num = (v) => (Number.isFinite(v) ? v : 0);
    if (!Array.isArray(m.players) || !m.players.length || !m.card || !Object.hasOwn(K.CARDS, m.card.type)) return null;
    const value = [200, 300, 400, 500, 600].includes(m.card.value) ? m.card.value : 200;
    return {
      id: text(m.id), current: num(m.current), target: num(m.target) || K.DEFAULT_TARGET, card: { type: m.card.type, value },
      players: m.players.slice(0, K.MAX_PLAYERS).map((p) => ({ name: text(p && p.name, 16), score: num(p && p.score) })),
      last: text(m.last), text: text(m.text), stamp: text(m.stamp, 40), pending: num(m.pending), winner: text(m.winner, 16),
    };
  }

  // Open, keep or close the connection to match what this device is doing
  let linkKey = '';
  function updateLink() {
    const code = isDeck() ? deckCode() : game && game.remote ? setup.code : '';
    const key = code && `${isDeck() ? 'deck' : 'host'} ${code}`;
    if (key === linkKey) return;
    if (link) link.stop();
    linkKey = key;
    link = remote = null;
    linkStatus = '';
    if (!key) return;
    const host = !isDeck();
    link = Link.open({
      host, code,
      onJoin: () => { if (host) share(true); },
      onStatus: (status) => {
        linkStatus = status;
        if (status === 'on' && linkDialog.open) linkDialog.close();
        showStatus();
        render();
      },
      onMessage: (m) => {
        const state = !host && m.type === 'state' && readState(m);
        if (!host && m.type === 'state' && m.v !== VERSION) { remote = null; linkStatus = 'version'; render(); return; }
        if (!state) return;
        linkStatus = 'on';
        if (!remote || remote.id !== state.id) animate = 'card';
        remote = state;
        render();
      },
    });
  }

  const linkDialog = document.getElementById('link');
  const joinDialog = document.getElementById('join');
  const showStatus = () => { document.getElementById('link-status').textContent = STATUS[linkStatus] || ''; };
  function showLink() {
    const url = `${location.href.split('#')[0]}#deck=${setup.code}`;
    const local = location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);
    document.getElementById('link-code').textContent = `${setup.code.slice(0, 3)} ${setup.code.slice(3)}`;
    document.getElementById('link-local').hidden = !local;
    const box = document.getElementById('link-qr');
    box.hidden = local; // another device could not open this address
    Link.qr(url).then((svg) => { box.innerHTML = svg; }, () => { box.hidden = true; });
    showStatus();
    linkDialog.showModal();
  }
  function newCode() {
    const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // none that look alike
    return Array.from({ length: 6 }, () => letters[K.randomInt(letters.length)]).join('');
  }

  function shuffleDeck() {
    deck = { left: K.newDeck(), drawn: [] };
    turnDeck();
  }
  function turnDeck() {
    if (!deck.left.length) deck = { left: K.newDeck(), drawn: [] };
    deck.drawn.push(deck.left.pop());
    showDeck();
  }
  function showDeck() {
    store.set(DECK, deck);
    animate = 'card';
    render();
  }

  // Keep the screen on while playing, where the browser allows it
  let awake = null;
  async function stayAwake() {
    if (awake || document.hidden || !navigator.wakeLock || !(game || isDeck())) return;
    try {
      awake = await navigator.wakeLock.request('screen');
      awake.addEventListener('release', () => { awake = null; });
    } catch { /* not allowed, for example on low battery */ }
  }

  function render() {
    updateLink();
    const key = document.activeElement && document.activeElement.dataset.key;
    const strip = app.querySelector('.scores');
    const scroll = strip ? strip.scrollLeft : 0;
    setTheme();
    app.innerHTML = isDeck() ? deckView() : !game ? setupView() : game.phase === 'over' ? overView() : gameView();
    animate = '';
    if (key) {
      const el = app.querySelector(`[data-key="${key}"]:not(:disabled)`);
      if (el) el.focus({ preventScroll: true });
    }
    const now = app.querySelector('.scores .now');
    if (now) { // keep the current player visible when many scores scroll sideways
      const list = now.parentElement;
      list.scrollLeft = scroll;
      const a = now.getBoundingClientRect(), b = list.getBoundingClientRect();
      if (a.left < b.left || a.right > b.right) list.scrollLeft += a.left - b.left;
    }
    share();
    if (isDeck() && deckCode()) {
      const text = remote ? `${remote.last} ${K.CARDS[remote.card.type].name}. ${remote.text}` : STATUS[linkStatus] || '';
      if (live.textContent !== text) live.textContent = text;
    } else if (isDeck()) {
      const card = deck.drawn[deck.drawn.length - 1];
      live.textContent = `${K.CARDS[card.type].name}. ${CARD_TEXT[card.type].rule(card)}`;
    } else if (game) {
      const text = game.phase === 'over' ? app.querySelector('main h2').textContent
        : `${lastTurn()} ${game.card ? K.CARDS[game.card.type].name + '. ' : ''}${message()}`;
      if (live.textContent !== text) live.textContent = text;
    }
  }

  function nextTurn() {
    K.next(game);
    entry = '';
    animate = 'card';
    turnChanged = performance.now();
    store.set(SAVE, game);
    render();
  }

  function start(list) {
    game = K.newGame(list, { target: setup.target, own: setup.own });
    game.remote = setup.own && !setup.cards; // cards show on a second device while it is connected
    if (game.remote && !setup.code) setup.code = newCode();
    clearHistory();
    setup.names = list;
    store.set(SETUP, setup);
    store.set(SAVE, game);
    animate = 'card';
    render();
    scrollTo(0, 0);
    if (game.remote && !linked()) showLink();
  }
  function leave() {
    setup.names = game.players.map((p) => p.name);
    game = null;
    clearHistory();
    store.del(SAVE);
    render();
  }

  function clearHistory() {
    history = [];
    entry = '';
    store.del(HISTORY);
  }
  function move(from, to) {
    setup.names.splice(to, 0, ...setup.names.splice(from, 1));
    render();
  }
  function stepTarget(by) {
    setup.target = Math.max(500, Math.min(50000, (Math.round(setup.target / 500) || 0) * 500 + by));
    app.querySelector('[name=target]').value = setup.target;
  }

  const act = {
    rules: () => document.getElementById('rules').showModal(),
    leave: () => (game.phase === 'over' ? leave() : document.getElementById('confirm-new').showModal()),
    setup: leave,
    again: () => start(game.players.map((p) => p.name)),
    addPlayer: () => { setup.names.push(''); render(); app.querySelector(`[data-key="name-${setup.names.length - 1}"]`).focus(); },
    remove: (i) => { setup.names.splice(i, 1); render(); },
    less: () => stepTarget(-500),
    more: () => stepTarget(500),
    shuffle: shuffleDeck,
    showLink,
    join: () => joinDialog.showModal(),
    deckNext: turnDeck,
    deckBack: () => { deck.left.push(deck.drawn.pop()); showDeck(); },
  };
  const play = {
    undo: () => { ({ game, entry } = history.pop()); },
    key: (k) => { typeKey(k); },
    tide: () => K.cycleTides(game),
    win: () => K.winWithMidsummer(game),
    enter: () => K.bankOwn(game, Number(entry)),
    none: () => K.fail(game),
    draw: () => { K.draw(game); animate = 'card'; },
    kaikki: () => { K.kaikki(game, Number(entry)); entry = ''; },
    roll: () => { K.roll(game); animate = 'roll'; },
    rollAll: () => { K.clearSix(game); K.roll(game); animate = 'roll'; },
    toggle: (i) => { K.toggle(game, Number(i)); K.clearSix(game); }, // the sixth die completes a Kaikki at once
    bank: () => (game.own ? K.bankOwn(game) : K.bank(game)),
  };

  function typeKey(k) {
    entry = k === 'back' ? entry.slice(0, -1) : (entry + k).replace(/^0+/, '').slice(0, 5);
  }

  function makeMove(name, i) {
    const before = { game: JSON.parse(JSON.stringify(game)), entry };
    play[name](i);
    const undoable = game.own ? ['draw', 'win', 'kaikki', 'enter', 'bank', 'none'].includes(name)
      : name === 'bank' || (name === 'toggle' && game.phase !== 'select');
    if (undoable) history = [...history, before].slice(-30);
    else if (!game.own && ['roll', 'rollAll', 'draw'].includes(name)) history = [];
    store.set(HISTORY, history);
    const stay = game.own ? game.result && game.result.type === 'snow' : game.result && STAY.includes(game.result.type);
    if (game.phase === 'ended' && !stay) return nextTurn();
    store.set(SAVE, game); // saved at once, so a reload cannot undo a roll
    render();
  }

  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const name = b.dataset.act, i = b.dataset.i;
    stayAwake();
    // A quick second tap must not act for the next player or turn two cards
    if ((play[name] || name === 'next' || name === 'deckNext') && performance.now() - turnChanged < 450) return;
    if (name === 'deckNext') turnChanged = performance.now();
    if (act[name]) act[name](Number(i));
    else if (name === 'next') nextTurn();
    else makeMove(name, i);
  });
  app.addEventListener('input', (e) => {
    const t = e.target;
    if (t.name === 'target') setup.target = Number(t.value);
    else if (t.name === 'dice') { setup.own = t.value === 'own'; render(); }
    else if (t.name === 'cards') { setup.cards = t.value === 'here'; render(); }
    else setup.names[Number(t.dataset.i)] = t.value;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    stayAwake();
    if (game || isDeck()) render(); // catch up after the page was in the background
    share(true);
  });
  addEventListener('hashchange', () => {
    if (isDeck() && !deckCode() && !deck) shuffleDeck(); else render();
    scrollTo(0, 0);
  });
  // Totals can also be typed on a keyboard
  document.addEventListener('keydown', (e) => {
    if (isDeck() || !game || game.phase !== 'enter' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    if (/^[0-9]$/.test(e.key)) makeMove('key', e.key);
    else if (e.key === 'Backspace') makeMove('key', 'back');
  });
  // Enter moves to the next name instead of starting the game
  app.addEventListener('keydown', (e) => {
    const t = e.target;
    if (t.matches('.player input') && e.key === 'Enter') {
      e.preventDefault();
      const next = app.querySelector(`[data-key="name-${Number(t.dataset.i) + 1}"]`);
      if (next) next.focus(); else t.blur();
    }
    if (t.matches('.grip') && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      const from = Number(t.dataset.i), to = from + (e.key === 'ArrowUp' ? -1 : 1);
      if (to < 0 || to >= setup.names.length) return;
      move(from, to);
      app.querySelector(`[data-key="grip-${to}"]`).focus();
      live.textContent = `${setup.names[to] || 'Player'} is now number ${to + 1}`;
    }
  });
  // Drag a player by the grip; the other rows slide out of the way
  app.addEventListener('pointerdown', (e) => {
    const grip = e.target.closest('.grip');
    if (!grip || e.button) return;
    const row = grip.closest('li'), rows = [...row.parentElement.children];
    const from = rows.indexOf(row), startY = e.clientY + scrollY;
    const size = rows[1].offsetTop - rows[0].offsetTop;
    let to = from;
    const stop = new AbortController(), on = { signal: stop.signal };
    grip.setPointerCapture(e.pointerId);
    row.classList.add('dragging');
    grip.addEventListener('pointermove', (m) => {
      const dy = Math.max(-from * size, Math.min((rows.length - 1 - from) * size, m.clientY + scrollY - startY));
      to = from + Math.round(dy / size);
      rows.forEach((r, i) => {
        const shift = i > from && i <= to ? -size : i < from && i >= to ? size : 0;
        r.style.transform = `translateY(${r === row ? dy : shift}px)`;
      });
    }, on);
    const finish = (commit) => { stop.abort(); if (commit) move(from, to); else render(); };
    grip.addEventListener('pointerup', () => finish(true), on);
    grip.addEventListener('pointercancel', () => finish(false), on);
  });
  app.addEventListener('submit', (e) => {
    e.preventDefault();
    start(setup.names.map((n, i) => n.trim() || `Player ${i + 1}`));
  });
  document.getElementById('confirm-new').addEventListener('close', (e) => {
    if (e.target.returnValue === 'leave' && game) leave();
    e.target.returnValue = '';
  });

  // Second device not available: go on with cards that are drawn elsewhere
  document.getElementById('unlink').addEventListener('click', () => {
    linkDialog.close();
    game.remote = false;
    K.detachCards(game);
    clearHistory();
    store.set(SAVE, game);
    render();
  });
  document.getElementById('join-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = e.target.code.value.replace(/[^a-z0-9]/gi, '').toUpperCase();
    e.target.code.setCustomValidity(code.length === 6 ? '' : 'The code has 6 letters and numbers.');
    if (!e.target.reportValidity()) return;
    joinDialog.close();
    location.hash = `deck=${code}`;
  });
  document.getElementById('join-code').addEventListener('input', (e) => e.target.setCustomValidity(''));
  document.getElementById('join-alone').addEventListener('click', () => { joinDialog.close(); location.hash = 'deck'; });

  document.getElementById('card-list').innerHTML = CARD_LIST.map(([c, count, text]) =>
    `<tr><th scope="row">${K.CARDS[c.type].name}<small>${count}</small></th><td>${text || CARD_TEXT[c.type].rule(c)}</td></tr>`).join('');
  if (isDeck() && !deckCode() && !deck) shuffleDeck(); else render();
})();
