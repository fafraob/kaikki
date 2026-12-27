/* Kaikki: screen and input. Rules live in game.js. */
(() => {
  'use strict';
  const K = Kaikki, { T, N } = Lang;
  const app = document.getElementById('app');
  const live = document.getElementById('live');
  const SAVE = 'kaikki.game';
  const SETUP = 'kaikki.setup';
  const HISTORY = 'kaikki.history';
  const VERSION = 16; // raise together with ?v= in index.html, so that no device mixes old and new files
  const DECK = 'kaikki.deck';
  const ME = 'kaikki.me';
  // Northern Lights: the more points, the wilder and faster. Level 0 to 5, and the time between two free rolls.
  const WILD = [300, 600, 1000, 1500, 2500], PACE = [1300, 1200, 1100, 1000, 950, 900];
  const CHEERS = [N(''), N('Nice!'), N('Great!'), N('Wow!'), N('Incredible!'), N('Unstoppable!')];
  const AUTO = 5000; // on-screen dice: a result moves on by itself after this time
  const STAY = ['snow', 'bust', 'lights']; // results that stay on screen for a moment, or until Next is tapped; with own dice only snow does

  const CARD_TEXT = {
    berries: { big: (c) => `+${c.value}`, rule: (c) => T('Set aside all six dice to add {0} points.', c.value) },
    echo: { big: () => '×2', rule: () => T('Set aside all six dice to double this turn’s points.') },
    snow: { big: () => T('Turn over'), rule: () => T('Your turn ends here and its points are lost.') },
    lights: { big: () => T('Keep it all'), rule: () => T('Keep rolling until nothing scores. You keep every point!') },
    tide: { big: () => `+/− ${fmt(1000)}`, rule: () => T('Set aside all six: +{0} for you, −{0} for the leader. No stopping.', fmt(1000)) },
    trail: { big: () => fmt(2000), rule: () => T('Collect 1, 2, 3, 4, 5 and 6 for {0} points. No stopping.', fmt(2000)) },
    midsummer: { big: () => T('Win it all'), rule: () => T('Set aside all six dice twice in a row to win the game. No stopping.') },
  };
  const CARD_LIST = [
    [{ type: 'berries', value: 300 }, N('25, five each of 200 to 600'), N('Adds the points shown if you set aside all six dice.')],
    [{ type: 'echo' }, '5'], [{ type: 'snow' }, '10'], [{ type: 'lights' }, '5'],
    [{ type: 'tide' }, '5'], [{ type: 'trail' }, '5'], [{ type: 'midsummer' }, '1'],
  ];

  const fmt = Lang.number;
  const cardName = (type) => T(K.CARDS[type].name);
  // Names that nobody typed in are shown in this device's language
  const nameFor = (n) => n.replace(/^(Player|Spieler) (\d+)$/, (_, word, i) => T('Player {0}', i));
  const esc = (t) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
    set(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode: play on without saving */ } },
    del(key) { try { localStorage.removeItem(key); } catch { /* same */ } },
  };

  // This phone has joined a game that runs on another one (#play=CODE). It never touches the games saved here.
  const guest = /^#play=[a-z0-9]{6}$/i.test(location.hash);
  const saved = guest ? null : store.get(SAVE);
  let game = saved && saved.version >= 2 ? upgrade(saved) : null;
  const setup = { names: [''], target: K.DEFAULT_TARGET, own: false, cards: true, phones: false, ...store.get(SETUP) }; // a name is text, or { name, id } for a joined phone
  // Start with one name. More names stay only if they were really typed in; a second one is added when the way to play needs it.
  if (!setup.phones || setup.own) {
    const typedNames = setup.names.filter((n) => typeof n === 'string' && n.trim() && !/^(Player|Spieler) \d+$/.test(n));
    setup.names = typedNames.length > 1 ? typedNames : [typedNames[0] || '', ...(setup.own ? [''] : [])];
  }
  // Steps that can be undone. On-screen games forget them at each roll, so nobody can take back a roll.
  let history = ((game && store.get(HISTORY)) || []).filter((h) => h.game).map((h) => ({ ...h, game: upgrade(h.game) }));
  let entry = ''; // own dice: the total being typed
  let deck = store.get(DECK); // this device as the card deck: { left, drawn }
  let link = null; // connection between score keeper and deck screens
  let linkStatus = '';
  let remote = null; // on a connected deck screen: what the score keeper last sent
  // Everyone on their own phone. On the host: which phone is at the end of each connection.
  const phones = new Map(); // connection -> the phone's secret id
  let helping = -1; // the player without a connection whom the host is playing for
  let rev = Date.now(); // names a moment of the game, so that a late tap cannot act on a later one
  let did = ''; // the last move
  // On a joined phone: who I am, and what the host last sent
  const me = guest ? { id: letters(20), name: '', ...store.get(ME) } : null;
  let room = null, renaming = false;
  let turnChanged = -1000; // when the screen last changed under the player's finger
  let animate = ''; // 'roll' or 'card', for one render only

  // Games saved by an earlier version
  function upgrade(s) {
    if (s.version === 5) {
      if (!s.own && s.card && s.card.type === 'lights' && s.phase === 'select') s.selected = K.everyScoringDie(s); // for a while these dice were chosen by hand
      return s;
    }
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
    connecting: N('Connecting…'), waiting: N('Waiting for the deck'), missing: N('Looking for the score keeper…'),
    offline: N('No connection. Trying again…'), on: N('Connected'),
    version: N('Different versions. Reload this page on all devices.'),
  };
  const statusText = () => T(STATUS[linkStatus] || '');
  // The score keeper's game is linked to a deck screen, and that screen is there right now
  const linked = () => Boolean(game && game.remote && linkStatus === 'on');

  const usesPhones = () => (guest ? true : game ? Boolean(game.phones) : setup.phones && !setup.own);
  const inLobby = () => !guest && !isDeck() && !game && usesPhones();
  const isAway = (i) => {
    const p = game.players[i];
    return guest ? p.away : Boolean(p.id) && ![...phones.values()].includes(p.id);
  };
  // May this device play the current turn?
  function mayAct() {
    if (!game.phones) return true;
    const i = game.current;
    if (guest) return i === room.you && linkStatus === 'on';
    return !game.players[i].id || (isAway(i) && (helping === i || game.phase === 'ended'));
  }
  // A step can be taken back by whoever made it, and by the host if that phone is gone
  const lastActor = () => (history.length ? history[history.length - 1].game.current : -1);
  function mayUndo() {
    if (guest) return room.undo && linkStatus === 'on';
    return history.length > 0 && (!game.phones || !game.players[lastActor()].id || isAway(lastActor()));
  }

  const speaker = () => `<button class="icon speaker" data-act="sound" data-key="sound" aria-pressed="${Sound.isOn()}" aria-label="${T('Sound')}" title="${Sound.isOn() ? T('Sound on') : T('Sound off')}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 9.500v5h4l5 4v-13l-5 4z"/><path d="${Sound.isOn() ? 'M15.500 9.500a3.800 3.800 0 0 1 0 5M18 7a7.300 7.300 0 0 1 0 10' : 'M16 9.500l5 5M21 9.500l-5 5'}"/></svg></button>`;
  // Before a game the other language is one tap away; during a game it is at the top of the rules
  const other = () => (Lang.code() === 'de' ? 'en' : 'de');
  const language = () => (game ? '' : `<button class="link" data-act="language" data-key="language" lang="${other()}">${other() === 'de' ? 'Deutsch' : 'English'}</button>`);
  const topbar = () => guest ? `<header class="top"><h1>Kaikki</h1><nav>${language()}
    <button class="link" data-act="rules">${T('Rules')}</button><button class="link" data-act="quit">${T('Leave')}</button>${speaker()}</nav></header>` : `<header class="top"><h1>Kaikki</h1><nav>${language()}
    ${game && game.remote ? `<button class="link ${linked() ? 'on' : 'off'}" data-act="showLink" aria-label="${T('Card deck: {0}', statusText())}">${T('Deck')}</button>` : ''}
    ${game && game.phones ? `<button class="link ${game.players.some((p, i) => isAway(i)) ? 'off' : 'on'}" data-act="showLink" aria-label="${T('Phones: show the code')}">${T('Phones')}</button>` : ''}
    <button class="link" data-act="rules">${T('Rules')}</button>
    ${game ? `<button class="link" data-act="leave" aria-label="${T('New game')}"><span class="more">${T('New game')}</span><span class="less">${T('New')}</span></button>` : ''}${speaker()}</nav></header>`;

  const GRIP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14M5 15h14"/></svg>';
  const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';

  function setupView() {
    const { names, target, own, cards } = setup, lobby = usesPhones(), open = !own && !lobby && names.length < 2; // open: one phone or one each is not chosen yet
    const removable = (n) => (n.id ? true : lobby ? names.filter((x) => !x.id).length > 1 : names.length > 2);
    const choice = (name, value, on, title, text) => `<label class="choice"><input type="radio" name="${name}" value="${value}" data-key="${name}-${value}" ${on ? 'checked' : ''}><span><b>${title}</b>${text}</span></label>`;
    return `${topbar()}<main class="setup">
      <div class="setup-art">${Art.card({ type: 'midsummer' })}</div>
      <form id="players">
        <h2>${T('Who’s playing?')}</h2>
        <p class="hint">${T('Has someone already started a game?')} <button type="button" class="link" data-act="joinGame">${T('Join with a code')}</button></p>
        <p>${lobby ? T('Type your own name. Players without a phone can play on this one.') : open ? T('Type your name, then choose below how the others play.') : T('Add 2 to 10 players.')} ${own ? T('Drag the handles to change the turn order.') : T('The turn order is shuffled when the game starts.')}</p>
        <ul>${names.map((n, i) => `<li class="player ${own ? '' : 'plain'}">
          ${own ? `<button type="button" class="icon grip" data-i="${i}" data-key="grip-${i}" aria-label="${T('Move player {0}, use the up and down arrow keys', i + 1)}">${GRIP}</button>` : ''}
          ${n.id ? `<span class="guest">${esc(n.name)}<small>${[...phones.values()].includes(n.id) ? T('On their phone') : T('Not connected')}</small></span>` : `<input data-key="name-${i}" data-i="${i}" value="${esc(n)}" maxlength="16" aria-label="${T('Player {0}', i + 1)}" placeholder="${T('Player {0}', i + 1)}" autocomplete="off" enterkeyhint="next">`}
          ${removable(n) ? `<button type="button" class="icon" data-act="remove" data-i="${i}" aria-label="${T('Remove player {0}', i + 1)}">${CROSS}</button>` : ''}
        </li>`).join('')}</ul>
        <button type="button" class="link" data-act="addPlayer" data-key="add" ${names.length >= K.MAX_PLAYERS ? 'disabled' : ''}>${lobby ? T('Add player without a phone') : T('Add player')}</button>
        <fieldset><legend>${T('Dice')}</legend><div class="choices">
          ${choice('dice', 'screen', !own, T('On screen'), T('Kaikki rolls for you'))}
          ${choice('dice', 'own', own, T('Your own'), T('Roll real dice, type in the points'))}
        </div></fieldset>
        ${own ? '' : `<fieldset><legend>${T('Phones')}</legend><div class="choices">
          ${choice('phones', 'one', !lobby && !open, T('Share this one'), T('Pass it around'))}
          ${choice('phones', 'each', lobby, T('One each'), T('The others join with a link or code'))}
        </div></fieldset>`}
        ${lobby ? inviteView() : ''}
        ${own ? `<fieldset><legend>${T('Cards')}</legend><div class="choices">
          ${choice('cards', 'here', cards, T('This device'), T('Cards and scores together'))}
          ${choice('cards', 'away', !cards, T('Second device'), T('This one only keeps score'))}
        </div>${cards ? '' : `<p class="hint">${T('You’ll get a code to connect the second device when you start.')}</p>`}</fieldset>` : ''}
        <div class="goal"><label for="target">${T('Points to win')}</label><div class="stepper">
          <button type="button" class="icon" data-act="less" aria-label="${T('500 fewer points')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg></button>
          <input id="target" name="target" type="number" inputmode="numeric" min="500" max="50000" step="50" required value="${target}">
          <button type="button" class="icon" data-act="more" aria-label="${T('500 more points')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg></button>
        </div></div>
        <p class="hint" id="target-hint" aria-live="polite">${cardHint()}</p>
        <button class="btn primary wide" data-key="start" ${names.length < 2 ? 'disabled' : ''}>${open ? T('Choose one phone or one each') : names.length < 2 ? T('Waiting for players') : T('Start game')}</button>
        <p class="hint">${T('Keeping score on another device?')} <button type="button" class="link" data-act="join">${T('Use as card deck')}</button></p>
      </form></main>`;
  }

  // Host, before the game: how the other phones get in
  function inviteView() {
    return `<section class="invite" aria-label="${T('Invite the other phones')}">
      ${isLocal() ? `<p class="hint">${T('This copy of Kaikki is open from this computer only. To let phones join, open the page through its web address.')}</p>` : `<div class="qr">${qrCode(joinUrl())}</div>`}
      <p>${T('Scan this with the other phones, or tap “Join with a code” there:')}</p>
      <p class="code">${spaced(setup.code)}</p>
      ${isLocal() ? '' : `<p>${T('Not in the same room? Send them the link.')}</p><button type="button" class="btn wide" data-act="sendLink" data-key="sendLink">${linkLabel()}</button>`}
      <p id="joined" role="status">${joinedText()}</p></section>`;
  }
  function joinedText() {
    const joined = setup.names.filter((n) => n.id).map((n) => esc(n.name));
    if (linkStatus !== 'on' && linkStatus !== 'waiting') return statusText();
    return joined.length ? T('Joined: {0}', joined.join(', ')) : T('Nobody has joined yet.');
  }

  // Joined phone, before the game
  function guestLobbyView() {
    const seated = room && room.you >= 0;
    const art = `<div class="setup-art">${Art.card({ type: 'midsummer' })}</div>`;
    if (!room || linkStatus !== 'on') {
      return `${topbar()}<main class="setup">${art}<div><h2>${statusText() || T('Connecting…')}</h2>
        <p>${T('Code {0}. Kaikki has to stay open on the phone that started the game.', spaced(playCode()))}</p>
        <button class="btn wide gap" data-act="joinGame">${T('Change code')}</button></div></main>`;
    }
    const players = `<ol class="ranking">${room.names.map((n, i) => `<li class="${i === room.you ? 'win' : ''}"><span>${esc(n)}</span>${i === room.you ? `<b>${T('You')}</b>` : ''}</li>`).join('')}</ol>`;
    if (seated && !renaming) {
      return `${topbar()}<main class="setup">${art}<div><h2>${T('You’re in, {0}!', esc(room.names[room.you]))}</h2>
        <p>${T('The game starts when the host taps “Start game”. First to {0} wins.', fmt(room.target))}</p>${players}
        <button class="link" data-act="rename">${T('Change name')}</button></div></main>`;
    }
    const full = !seated && room.names.length >= K.MAX_PLAYERS;
    return `${topbar()}<main class="setup">${art}<form id="seat"><h2>${T('What’s your name?')}</h2>
      <ul><li class="player"><input class="first" data-key="me" name="me" value="${esc(me.name)}" maxlength="16" required aria-label="${T('Your name')}" placeholder="${T('Your name')}" autocomplete="off" enterkeyhint="done"></li></ul>
      <button class="btn primary wide" ${full ? 'disabled' : ''}>${full ? T('This game is full') : T('Join the game')}</button>
      <h3>${T('Already in')}</h3>${players}</form></main>`;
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
    return `<ol class="scores" aria-label="${T('Scores')}">${s.players.map((p, i) => `
      <li class="${i === s.current ? 'now' : ''}" ${i === s.current ? 'aria-current="true"' : ''}>
        <span class="name ${game && game.phones && isAway(i) ? 'away' : ''}">${esc(p.name)}</span><em>${i === s.current && extra ? `+${fmt(extra)}` : ''}</em><span class="pts">${fmt(p.score)}</span>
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
      <div class="text"><h2>${cardName(card.type)}</h2><strong>${t.big(card)}</strong><p>${t.rule(card)}</p></div>
    </article>`;
  }

  // What a Kaikki was worth, for example "750 + 400 = 1,150"
  function kaikkiSum(k) {
    if (k.type === 'echo') return `${fmt(k.from)} × 2 = ${fmt(k.to)}`;
    return k.from ? `${fmt(k.from)} + ${fmt(k.to - k.from)} = ${fmt(k.to)}` : `+${fmt(k.to)}`;
  }
  const bonusText = (card) => ({ berries: `+${card.value}`, echo: '×2', tide: `+${fmt(1000)}`, trail: `+${fmt(2000)}` }[card.type] || '');
  // Sticker on the card once it is completed
  function stampText() {
    const s = game;
    if (s.phase === 'cleared') return `Kaikki! ${bonusText(s.card)}`;
    return s.card && s.card.type === 'midsummer' && s.cleared === 1 ? T('Kaikki! 1 of 2') : '';
  }
  const needsKeys = () => game.phase !== 'cleared' && (!game.card || ['berries', 'echo', 'lights'].includes(game.card.type));

  // One line on how a turn ended
  function outcome(r, who) {
    const hit = r.hit.map((h) => T(' {0} loses {1}.', game.players[h.player].name, fmt(h.lost))).join('');
    const lost = r.lost ? T(' {0} points lost.', fmt(r.lost)) : '';
    switch (r.type) {
      case 'banked': return T('{0} banks {1}.', who, fmt(r.gained)) + hit;
      case 'lights': return T('The lights fade. {0} keeps {1}.', who, fmt(r.gained)) + hit;
      case 'snow': return T('{0} is snowed in.', who) + lost;
      case 'skip': return T('{0} is skipped.', who) + lost;
      case 'bust': return T('Nothing scores for {0}.', who) + lost;
      default: return r.lost ? T('{0} loses the {1} from this turn.', who, fmt(r.lost)) : T('{0} gets no points.', who);
    }
  }

  // The previous player's result, until the current player has done something
  function lastTurn() {
    const s = game;
    if (!s.last && !s.own && s.phase === 'roll' && !s.cleared && !s.carried && !s.kept.length) return T('The order was shuffled.');
    if (!s.last || s.carried || s.cleared || s.kept.length || (s.roll.length && s.phase !== 'ended')) return '';
    return outcome(s.last, s.players[s.last.player].name);
  }

  // Northern Lights with dice on screen: after the first tap the dice roll by themselves until nothing scores
  const freeRolls = () => Boolean(game) && !game.own && game.card.type === 'lights' && (game.phase === 'select' || (game.phase === 'roll' && game.cleared > 0));

  // Tide: who will lose points once this turn is banked
  const losing = (lead, points) => (lead.length > 1 ? T('{0} will each lose {1}.', lead.join(T(' and ')), fmt(points)) : T('{0} will lose {1}.', lead[0], fmt(points)));
  const freeText = (n) => `${T(CHEERS[n])} ${T('{0}’s free rolls', game.players[game.current].name)}`.trim();
  function message() {
    const s = game, who = s.players[s.current].name;
    if (freeRolls() && !(guest && linkStatus !== 'on')) return K.completesSix(s) && !spinning() ? T('Kaikki! All six roll again.') : freeText(spinning() ? level(heldBefore()) : wild());
    if (spinning()) return freeText(wild());
    if (s.phones && (s.phase === 'roll' || s.phase === 'select')) {
      if (guest && linkStatus !== 'on') return T('Connection lost. Trying again…');
      if (!mayAct()) return isAway(s.current) ? T('{0}’s phone is not connected.', who) : s.phase === 'select' ? T('{0} is choosing dice.', who) : T('{0} is about to roll.', who);
      if (s.phase === 'roll' && !s.cleared) return s.card.type === 'lights' ? T('Your turn, {0}. Start your free rolls!', who) : T('Your turn, {0}. Roll the dice.', who);
    }
    switch (s.phase) {
      case 'enter': {
        const lead = s.tides ? K.leaders(s).map((i) => s.players[i].name) : [];
        const card = s.card && s.card.type;
        if (Number(entry) % 50) return T('Points go in steps of 50.');
        if (card === 'midsummer') return s.cleared ? T('One down! One more Kaikki wins the game.') : T('{0}, two Kaikkis in a row win the game.', who);
        if (card === 'tide' || card === 'trail') return T('{0}, get a Kaikki or lose it all.', who);
        if (card === 'lights') return T('{0}, roll until nothing scores, then bank it all.', who);
        if (lead.length) return losing(lead, s.tides * 1000);
        if (!card) return T('{0}, type in the points of your turn.', who);
        const points = Number(entry);
        if (!points) return T('{0}, type in what your dice score on this card.', who);
        if (K.canKaikki(s, points)) {
          const held = K.turnPoints(s) + points;
          const total = card === 'echo' ? held * 2 : held + s.card.value;
          return `${T('With a Kaikki: {0}.', fmt(total))}${K.canStopWith(points) ? '' : T(' Only six dice can score that.')}`;
        }
        return K.canStopWith(points) ? (points < 300 ? T('Too low for a Kaikki, which scores at least 300.') : T('Six dice can’t score exactly that.')) : T('Your dice can’t score that on one card.');
      }
      case 'roll':
        if (s.cleared) return s.card.type === 'midsummer' ? T('Kaikki! Once more to win the game.') : T('Kaikki! Roll all six again.');
        return s.card.type === 'lights' ? T('{0}, start your free rolls!', who) : T('{0}, roll the dice.', who);
      case 'select':
        if (K.completesSix(s)) return T('Kaikki! Roll all six again.');
        if (s.selected.length) return K.canBank(s) ? T('Bank your points or roll on.') : T('Roll on. You can’t stop yet.');
        return s.card.type === 'trail' ? T('Tap the new numbers to set them aside.') : T('Tap the dice you want to set aside.');
      case 'cleared': {
        const lead = s.tides ? K.leaders(s).map((i) => s.players[i].name) : [];
        return `Kaikki! ${s.kaikki ? kaikkiSum(s.kaikki) : ''}${lead.length ? `. ${losing(lead, s.tides * 1000)}` : ''}`;
      }
      case 'ended': return outcome(s.result, who);
      default: return '';
    }
  }

  // Northern Lights with dice on screen is a slot machine. Every die keeps its reel for the whole turn.
  const slots = () => Boolean(game) && !game.own && Boolean(game.card) && game.card.type === 'lights';
  const heldBefore = () => (game.phase === 'ended' ? K.turnPoints(game) || game.result.gained : K.turnPoints({ ...game, selected: [] }));
  const level = (points) => WILD.filter((n) => points >= n).length;
  const wild = () => level(game.phase === 'ended' ? game.result.gained : K.turnPoints(game));
  const spinning = () => slots() && animate === 'roll'; // nothing gives the result away before the reels have stopped
  const pace = () => PACE[level(heldBefore())];
  const partyBars = () => (pace() < 1150 ? 3 : 2); // bars of music while a Kaikki is celebrated
  let reels = [], reelsAt = '';
  function reelDice() {
    const s = game, at = `${s.current}/${guest ? room.rev : rev}`;
    if (at === reelsAt) return reels;
    reelsAt = at;
    let held = reels.map((d) => (d && s.kept.length && (d.kept || d.on) ? { v: d.v, kept: true } : null));
    const list = (a) => [...a].sort().join('');
    if (list(held.filter(Boolean).map((d) => d.v)) !== list(s.kept)) held = s.kept.map((v) => ({ v, kept: true })); // just opened this page
    let i = 0;
    reels = Array.from({ length: K.DICE }, (_, c) => held[c] || (i < s.roll.length ? { v: s.roll[i], on: s.selected.includes(i++) } : null));
    return reels;
  }
  function reelsView() {
    const face = (n) => `<span class="die">${Art.die(1 + (n % 6))}</span>`;
    return `<div class="slot"><div class="reels ${animate === 'roll' ? 'go' : ''}" role="group" aria-label="${T('Rolled dice')}">${reelDice().map((d, c) => (d && d.kept
      ? `<div class="reel held" role="img" aria-label="${T('{0}, set aside', d.v)}"><span class="die won">${Art.die(d.v)}</span></div>`
      : `<div class="reel ${d && d.on ? 'hit' : ''}" style="--i:${c}" ${d ? `role="img" aria-label="${d.on ? T('{0}, scores', d.v) : d.v}"` : 'aria-hidden="true"'}><div class="strip">${face(d ? d.v : c + 1)}<span class="die mid">${Art.die(d ? d.v : c + 1)}</span>${Array.from({ length: 11 }, (_, k) => face(c * 3 + k * 5 + (d ? d.v : c))).join('')}</div></div>`)).join('')}</div>${sparks()}</div>`;
  }
  // Stars jump out of the scoring reels, more with every level
  function sparks() {
    if (animate !== 'roll' || !game.selected.length) return '';
    const from = reelDice().map((d, c) => (d && d.on ? c : -1)).filter((c) => c >= 0), n = from.length * (1 + wild() * 2);
    return Array.from({ length: Math.min(40, n) }, (_, i) => `<i class="spark" style="--c:${from[i % from.length]};--x:${Math.round(Math.random() * 220 - 110)}px;--y:${-Math.round(60 + Math.random() * (90 + wild() * 60))}px;--r:${Math.round(Math.random() * 500 - 250)}deg;--s:${(0.5 + Math.random() * 0.7).toFixed(2)}">${Art.piece('lights', i)}</i>`).join('');
  }
  // The result and the new level show once the reels have stopped
  let wildTimer = 0;
  function updateWild() {
    clearTimeout(wildTimer);
    if (!spinning() || game.phase === 'over') return;
    const n = wild();
    wildTimer = setTimeout(() => { const table = app.querySelector('.slots'); if (!table) return;
      table.style.setProperty('--n', n);
      table.dataset.wild = n;
      const strip = table.querySelector('.scores'), scroll = strip.scrollLeft;
      strip.outerHTML = scoresView(game, pending());
      table.querySelector('.scores').scrollLeft = scroll;
      const text = table.querySelector('.status p'), last = lastTurn();
      text.innerHTML = `${last ? `<small>${esc(last)}</small>` : ''}${esc(message())}`;
      if (game.phase === 'ended') table.querySelector('.actions').innerHTML = actionsView();
    }, pace() * 0.7);
  }
  // Every roll plays one bar of music, so the tune and the reels stay together
  function playSlots() {
    const s = game, bar = pace() / 1000;
    if (s.phase === 'ended') return Sound.finale(wild(), bar * 0.7);
    if (s.phase !== 'select') return;
    const party = K.completesSix(s), hits = reelDice().map((d, c) => (d && d.on ? c : -1)).filter((c) => c >= 0);
    Sound.tune({ level: level(heldBefore()), next: wild(), roll: s.rolls || 1, bar, bars: party ? partyBars() : 1, hits });
  }

  function diceView() {
    const s = game;
    if (!s.roll.length) {
      const n = s.phase === 'cleared' || s.phase === 'ended' ? 0 : K.DICE - s.kept.length;
      return `<div class="dice" aria-hidden="true">${'<span class="die blank"></span>'.repeat(n)}</div>`;
    }
    return `<div class="dice ${animate === 'roll' ? 'rolling' : ''}" role="group" aria-label="${T('Rolled dice')}">${s.roll.map((v, i) =>
      s.selected.includes(i) ? '<span class="die blank"></span>'
        : `<button class="die" data-act="toggle" data-i="${i}" data-key="die-${i}" style="--i:${i}"
        aria-label="${T('Set aside {0}', v)}" ${K.canToggle(s, i) && mayAct() ? '' : 'disabled'}>${Art.die(v)}</button>`).join('')}</div>`;
  }

  const undoButton = () => (mayUndo() ? `<button type="button" class="link" data-act="undo" data-key="undo">${T('Undo')}</button>` : '');

  // Own dice: number keys for the turn's total
  function keypadView() {
    const off = game.phase === 'enter' ? '' : 'disabled';
    return `<div class="keys" role="group" aria-label="${T('Points this turn')}">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'back'].map((k) =>
      `<button class="key" data-act="key" data-i="${k}" data-key="key-${k}" ${off} ${k === 'back' ? `aria-label="${T('Delete last digit')}"` : ''}>${
        k === 'back' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11v12H9l-6-6zM12.500 9.500l5 5M17.500 9.500l-5 5"/></svg>' : k}</button>`).join('')}</div>`;
  }

  function ownTools() {
    const s = game;
    const tides = `+/− ${cardName('tide')}${['', ' ✓', ' ✓✓'][s.tides] || ''}`;
    return `<div class="tools">${s.cards
      ? ''
      : `<button class="link" data-act="tide" data-key="tide" aria-label="${T('Tides completed this turn: {0}', s.tides)}">${tides}</button>
         <button class="link" data-act="win" data-key="win">${T('Midsummer win')}</button>`}${undoButton()}</div>`;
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
      s.card ? `<p class="mini">${cardName(s.card.type)} <b>${CARD_TEXT[s.card.type].big(s.card)}</b></p>` : ''}</div>`;
  }

  // Dice from earlier rolls are locked; dice from this roll can be tapped to go back.
  function trayView() {
    const s = game;
    const slots = [
      ...s.kept.map((v) => `<span class="die kept" role="img" aria-label="${T('{0}, locked', v)}">${Art.die(v)}</span>`),
      ...s.selected.map((i) => `<button class="die on" data-act="toggle" data-i="${i}" data-key="die-${i}"
        aria-label="${T('Put back {0}', s.roll[i])}" ${K.canToggle(s, i) && mayAct() ? '' : 'disabled'}>${Art.die(s.roll[i])}</button>`),
    ];
    while (slots.length < K.DICE) slots.push('<span class="die blank"></span>');
    return `<div class="tray" role="group" aria-label="${T('Set aside')}"><div class="tray-top"><span>${T('Set aside')}</span>${undoButton()}</div><div class="dice">${slots.join('')}</div></div>`;
  }

  const canBankNow = () => K.canBankOwn(game, Number(entry));

  // Time until the next turn starts by itself, as a bar that fills up
  const counting = () => (autoKey ? `counting" style="--gone:-${Math.round(performance.now() - autoSince)}ms` : '');
  function actionsView() {
    const s = game;
    const btn = (act, label, primary, off) =>
      `<button class="btn ${primary ? 'primary' : ''}" data-act="${act}" data-key="${primary ? 'main' : act}" ${off ? 'disabled' : ''}>${label}</button>`;
    const pts = fmt(K.turnPoints(s));
    if ((freeRolls() || spinning()) && !(guest && linkStatus !== 'on')) return `<p class="btn running"><span>${T('Free roll {0}', s.rolls || 1)}</span></p>`;
    if (!mayAct()) {
      const who = esc(s.players[s.current].name);
      if (guest && linkStatus !== 'on') return `<p class="wait">${statusText()}</p>`;
      if (s.phase === 'ended') return `<p class="wait ${counting()}">${T('Next: {0}', esc(s.players[(s.current + 1) % s.players.length].name))}</p>`;
      if (!guest && isAway(s.current)) return btn('skip', T('Skip turn')) + btn('help', T('Play for {0}', who), true);
      return `<p class="wait">${isAway(s.current) ? T('Waiting for {0}. The host can step in.', who) : T('{0}’s turn', who)}</p>`;
    }
    if (s.phase === 'enter') {
      const card = s.card && s.card.type;
      const bank = btn('enter', canBankNow() && pending() ? T('Bank {0}', fmt(pending())) : card === 'lights' && !entry ? T('No points') : T('Bank'), true, !canBankNow());
      if (card === 'lights') return bank;
      const none = btn('none', T('No points'));
      if (!card) return none + bank;
      const label = card !== 'midsummer' ? `Kaikki! ${bonusText(s.card)}` : s.cleared ? T('Second Kaikki: win!') : T('First Kaikki');
      const kaikki = `<button class="btn kaikki" data-act="kaikki" data-key="kaikki" ${K.canKaikki(s, Number(entry)) ? '' : 'disabled'}>${label}</button>`;
      return none + kaikki + (needsKeys() ? bank : '');
    }
    if (s.phase === 'roll') return btn('roll', s.card.type === 'lights' ? T('Start free rolls') : T('Roll six dice'), true);
    if (s.phase === 'cleared') return btn('draw', T('Risk a new card')) + btn('bank', T('Bank {0}', pts), true);
    if (s.phase === 'ended') {
      const next = s.players[(s.current + 1) % s.players.length].name;
      return btn('next', T('Next: {0}', esc(next)), true).replace('btn primary', `btn primary ${counting()}`);
    }
    const left = K.DICE - s.kept.length - s.selected.length;
    return (K.CARDS[s.card.type].canStop ? btn('bank', K.canBank(s) ? T('Bank {0}', pts) : T('Bank'), false, !K.canBank(s)) : '') +
      btn('roll', s.selected.length ? left === 1 ? T('Roll 1 die') : T('Roll {0} dice', left) : T('Roll again'), true, !K.canRoll(s));
  }

  function gameView() {
    const s = game, last = lastTurn();
    const sheet = !s.cards || linked(); // the card is showing on another device
    const slot = slots() && !sheet, before = slot && animate === 'roll' && s.selected.length ? fmt(heldBefore()) : '', now = slot ? (animate === 'roll' ? level(heldBefore()) : wild()) : 0; // shown until the dice have landed
    const points = before ? `<i class="swap"><i class="was" aria-hidden="true">${before}</i><i class="now-is">${fmt(K.turnPoints(s))}</i></i>` : s.phase === 'ended' ? fmt(s.result.gained) : s.own ? turnFigure() : fmt(K.turnPoints(s));
    return `${topbar()}<main class="table ${sheet ? 'writer' : ''} ${slot ? 'slots' : ''} ${before ? 'landing' : ''}" ${slot ? `data-wild="${now}" style="--n:${now};--gap:${pace()}ms"` : ''}>
      ${slot && spinning() ? scoresView({ ...s, players: s.players.map((p, i) => (i === s.current && s.phase === 'ended' ? { ...p, score: p.score - s.result.gained } : p)) }, heldBefore()) : scoresView(s, pending())}
      <section class="stage" aria-label="${sheet ? T('Current player') : T('Current card')}">${sheet ? sheetView() : cardView(s.card, stampText())}</section>
      <section class="play" aria-label="${T('Your turn')}">
        ${!sheet ? `<div class="status"><p>${last ? `<small>${esc(last)}</small>` : ''}${esc(message())}</p><div class="turn"><span>${T('This turn')}</span><b>${points}</b></div></div>` : ''}
        ${s.own ? ownTools() + (needsKeys() ? keypadView() : '') : slot ? reelsView() : diceView() + trayView()}
        <div class="actions">${actionsView()}</div>
      </section></main>`;
  }

  // Which card it is, how rare, and what else was achieved
  function achievements(award) {
    const main = Awards.byId(award.id), more = award.badges.map((id) => Awards.byId(id));
    return `<div class="earned"><p><b>${Awards.fullTitle(award)}</b> <span class="tier">${T(Awards.TIERS[main.tier].name)}</span></p>${award.golden ? `<p>${T('A golden version! Only about 1 in 20 winners gets one.')}</p>` : ''}<p>${T(main.how)}. ${Awards.chanceText(main)}.</p>${
      more.length ? `<ul>${more.map((a) => `<li><b>${T(a.title)}</b> ${T(a.how)}</li>`).join('')}</ul>` : ''}</div>`;
  }

  function overView() {
    const s = game;
    const title = T('{0} wins', s.players[s.winners[0]].name), award = currentAward();
    const order = s.players.map((p, i) => ({ ...p, win: s.winners.includes(i) })).sort((a, b) => b.win - a.win || b.score - a.score);
    return `${topbar()}<main class="setup">
      ${award ? winnerCard(award) : `<div class="setup-art trophy" style="--t:-${Math.round(performance.now())}ms">${Art.trophy()}</div>`}
      <div class="result"><h2>${esc(title)}</h2>
        ${s.result.type === 'midsummer' ? `<p>${T('Two Kaikkis in a row on the Midsummer card.')}</p>` : `<p>${T('First to {0}, with {1} points in the last turn.', fmt(s.target), fmt(s.result.gained))}</p>`}
        ${award ? achievements(award) : s.target === Awards.TARGET ? '' : `<p>${T('Winner’s cards are only for games to {0}.', fmt(Awards.TARGET))}</p>`}
        ${award && maySave() ? `<button class="btn kaikki wide" data-act="saveCard" data-key="saveCard">${handheld ? T('Save card to photos') : T('Download card')}</button>` : ''}
        <ol class="ranking">${order.map((p) => `<li class="${p.win ? 'win' : ''}"><span>${esc(p.name)}</span><b>${fmt(p.score)}</b></li>`).join('')}</ol>
        ${mayUndo() ? `<p>${undoButton()}</p>` : ''}
        ${guest ? `<p>${linkStatus === 'on' ? T('The host can start another game.') : statusText()}</p>` : `<div class="row"><button class="btn" data-act="setup">${T('Change players')}</button><button class="btn primary" data-act="again">${T('Play again')}</button></div>`}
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
  const playCode = () => location.hash.slice(6).toUpperCase();
  const deckCode = () => (/^#deck=([a-z0-9]{6})$/i.exec(location.hash) || ['', ''])[1].toUpperCase();
  function deckView() {
    if (deckCode()) return linkedDeckView();
    return `<header class="top"><h1>Kaikki</h1><nav>
      <button class="link" data-act="rules">${T('Rules')}</button><button class="link" data-act="shuffle">${T('Shuffle')}</button><a class="link" href="#">${T('Close')}</a></nav></header>
      <main class="table deck"><section class="stage" aria-label="${T('Current card')}" data-act="deckNext">${cardView(deck.drawn[deck.drawn.length - 1])}</section>
      <div class="actions"><button class="btn" data-act="deckBack" data-key="alt" ${deck.drawn.length > 1 ? '' : 'disabled'}>${T('Previous')}</button>
      <button class="btn primary" data-act="deckNext" data-key="main">${T('Next card')}</button></div></main>`;
  }
  const say = (text) => text[Lang.code()]; // the score keeper sends its texts in every language
  // Connected: a pure display of the score keeper's game
  function linkedDeckView() {
    const s = remote, on = linkStatus === 'on';
    const top = `<header class="top"><h1>Kaikki</h1><nav><button class="link" data-act="rules">${T('Rules')}</button><a class="link" href="#">${T('Close')}</a>${speaker()}</nav></header>`;
    if (!s) {
      return `${top}<main class="table deck"><section class="stage"><div class="card sheet"><h2>${statusText()}</h2>
        <p>${T('Code {0}. Keep the game open on the score keeper’s device.', deckCode())}</p></div></section>
        <div class="actions"><button class="btn" data-act="join">${T('Change code')}</button></div></main>`;
    }
    const status = on ? say(s.text) : T('Connection lost. Trying again…');
    return `${top}<main class="table deck linked">${scoresView(s, s.pending)}
      <section class="stage" aria-label="${T('Current card')}">${s.winner ? (s.award ? winnerCard(s.award) : `<div class="card face"><div class="art">${Art.trophy()}</div><div class="text"><h2>${T('{0} wins', esc(s.winner))}</h2></div></div>`) : cardView(s.card, on ? say(s.stamp) : '')}</section>
      <div class="status"><p>${on && say(s.last) ? `<small>${esc(say(s.last))}</small>` : ''}${esc(status)}</p>${s.winner ? (s.award ? `<p class="won"><strong>${T('{0} wins', esc(s.winner))}</strong><br>${Awards.fullTitle(s.award)}, ${T(Awards.TIERS[Awards.byId(s.award.id).tier].name)}</p>` : '') : `<div class="turn"><span>${T('This turn')}</span><b>${fmt(s.pending)}</b></div>`}</div></main>`;
  }

  // Score keeper: what the deck screens need to know. id names this moment of the game,
  // so that the deck knows when a new card is up.
  let sent = '';
  function share(force) {
    if (inLobby() || (game && game.phones)) return shareRoom(force);
    if (!link || !game || !game.remote || isDeck()) return;
    const s = game, over = s.phase === 'over', who = s.players[s.current].name;
    const state = {
      type: 'state', v: VERSION, did, id: `${s.current}/${s.deck.length}`,
      players: s.players, current: s.current, target: s.target, card: s.card,
      last: Lang.all(() => (over ? '' : lastTurn())),
      text: Lang.all(() => (over ? '' : s.phase === 'ended' ? message() : s.kaikki && s.phase === 'cleared' ? message()
        : s.cleared ? T('{0}, one more Kaikki wins the game!', who) : T('{0}, roll the dice.', who))),
      stamp: Lang.all(stampText),
      pending: pending(), winner: over ? s.players[s.winners[0]].name : '', award: over ? Awards.of(s) : null,
    };
    const text = JSON.stringify(state);
    if (text === sent && !force) return;
    sent = text;
    link.send(state);
  }

  // Host: every phone gets the same game, plus which player it is and whether it may undo
  const sentTo = new WeakMap();
  function shareRoom(force, only) {
    if (guest || !link || isDeck()) return;
    const seats = game ? game.players : setup.names;
    const common = {
      type: 'room', v: VERSION, rev, did, target: game ? game.target : setup.target,
      names: seats.map((p, i) => (typeof p === 'string' ? p.trim() || T('Player {0}', i + 1) : p.name)),
      game: game && Room.pack(game, isAway), card: game ? game.deck.length : 0, award: game ? Awards.of(game) : null,
    };
    for (const conn of link.connections()) {
      if (!phones.has(conn) || (only && conn !== only)) continue;
      const id = phones.get(conn), you = id ? seats.findIndex((p) => p.id === id) : -1;
      const state = { ...common, you, undo: Boolean(game && history.length && you >= 0 && lastActor() === you) };
      const text = JSON.stringify(state);
      if (!force && sentTo.get(conn) === text) continue;
      sentTo.set(conn, text);
      link.send(state, conn);
    }
  }

  // Host: a message from a phone. Everything in it is checked, since anyone with the code can send it.
  function fromPhone(m, conn) {
    if (!usesPhones()) return;
    if (m.type === 'hello') {
      const id = Room.isId(m.id) ? m.id : '';
      phones.set(conn, id);
      if (game && id && game.players[game.current].id === id) helping = -1; // back again: their turn is theirs
      shareRoom(true, conn);
      return renderSoon();
    }
    const id = phones.get(conn);
    if (!id || m.v !== VERSION) return;
    if (m.type === 'join' && !game) {
      const name = freeName(Room.cleanName(m.name), id), i = setup.names.findIndex((n) => n.id === id);
      if (!name) return;
      if (i >= 0) setup.names[i] = { name, id };
      else if (setup.names.length < K.MAX_PLAYERS) setup.names.push({ name, id });
      store.set(SETUP, setup);
      return renderSoon();
    }
    if (m.type === 'leave' && !game) {
      setup.names = setup.names.filter((n) => n.id !== id);
      store.set(SETUP, setup);
      return renderSoon();
    }
    if (m.type !== 'move' || !game || !Room.MOVES.includes(m.name)) return;
    const you = game.players.findIndex((p) => p.id === id);
    const allowed = m.name === 'undo' ? history.length && lastActor() === you : game.current === you;
    if (you < 0 || !allowed || m.rev !== rev) return shareRoom(true, conn);
    if (m.name === 'toggle') { // says which way, so that a double tap does not put the die back
      if (!Number.isInteger(m.i) || !(m.i in game.roll) || game.selected.includes(m.i) === m.on) return;
    }
    if (m.name === 'next') { if (game.phase === 'ended') nextTurn(); } else makeMove(m.name, m.i);
  }
  // Two players with the same name would be hard to tell apart
  function freeName(name, id) {
    const taken = (t) => setup.names.some((n) => n.id !== id && (n.id ? n.name : n).trim().toLowerCase() === t.toLowerCase());
    if (!name || !taken(name)) return name;
    let n = 2;
    while (taken(`${name.slice(0, 13)} ${n}`)) n++;
    return `${name.slice(0, 13)} ${n}`;
  }

  const withName = (award) => award && { ...award, name: nameFor(award.name) };
  // Joined phone: the host's game has changed
  function fromHost(m) {
    if (m.type === 'state') { location.hash = `deck=${playCode()}`; return; } // a code for a card deck
    if (m.type !== 'room') return;
    if (m.v !== VERSION) { room = game = null; linkStatus = 'version'; return render(); }
    const next = m.game ? Room.unpack(m.game) : null;
    if (next) for (const p of next.players) p.name = nameFor(p.name);
    if (m.game && !next) return;
    did = String(m.did);
    const before = room, wasMine = game && game.phase !== 'over' && room.you === game.current;
    room = {
      rev: m.rev, card: m.card, award: withName(Awards.clean(m.award)), undo: m.undo === true, you: Number.isInteger(m.you) ? m.you : -1,
      target: Number(m.target) || K.DEFAULT_TARGET,
      names: (Array.isArray(m.names) ? m.names : []).slice(0, K.MAX_PLAYERS).map((n) => nameFor(String(n).slice(0, 16))),
    };
    const newCard = next && (!game || before.card !== m.card || game.current !== next.current);
    if (newCard) animate = 'card';
    else if (next && before.rev !== m.rev && (m.did === 'roll' || m.did === 'rollAll')) animate = 'roll';
    if (game && next && game.current !== next.current) turnChanged = performance.now();
    game = next;
    linkStatus = 'on';
    if (game && game.phase !== 'over' && room.you === game.current && !wasMine && navigator.vibrate) navigator.vibrate(120);
    renderSoon();
  }
  function ask(name, i) {
    const on = name === 'toggle' ? !game.selected.includes(Number(i)) : undefined;
    link.send({ type: 'move', v: VERSION, rev: room.rev, name, i: i === undefined ? undefined : Number(i), on });
  }

  // Deck screen: keep only well-formed values, since they come from another device
  function readState(m) {
    const text = (v, n = 200) => String(v || '').slice(0, n);
    const num = (v) => (Number.isFinite(v) ? v : 0);
    const words = (v, n) => ({ en: text(v && v.en, n), de: text(v && v.de, n) });
    if (!Array.isArray(m.players) || !m.players.length || !m.card || !Object.hasOwn(K.CARDS, m.card.type)) return null;
    const value = [200, 300, 400, 500, 600].includes(m.card.value) ? m.card.value : 200;
    return {
      id: text(m.id), current: num(m.current), target: num(m.target) || K.DEFAULT_TARGET, card: { type: m.card.type, value },
      players: m.players.slice(0, K.MAX_PLAYERS).map((p) => ({ name: nameFor(text(p && p.name, 16)), score: num(p && p.score) })),
      last: words(m.last), text: words(m.text), stamp: words(m.stamp, 40), pending: num(m.pending), winner: nameFor(text(m.winner, 16)), award: withName(Awards.clean(m.award)),
    };
  }

  // Open, keep or close the connection to match what this device is doing
  let linkKey = '';
  function updateLink() {
    if (inLobby() && !setup.code) setup.code = letters(6);
    const code = guest ? playCode() : isDeck() ? deckCode() : inLobby() || (game && (game.remote || game.phones)) ? setup.code : '';
    const key = code && `${guest ? 'guest' : isDeck() ? 'deck' : 'host'} ${code}`;
    if (key === linkKey) return;
    if (link) link.stop();
    linkKey = key;
    link = remote = null;
    phones.clear();
    linkStatus = '';
    if (!key) return;
    const host = !isDeck() && !guest;
    link = Link.open({
      host, code,
      onJoin: (conn) => {
        if (!host) link.send({ type: 'hello', v: VERSION, id: guest ? me.id : '' });
        else if (!usesPhones()) share(true); // phones say hello first
      },
      onLeave: (conn) => { if (phones.delete(conn)) renderSoon(); },
      onStatus: (status) => {
        linkStatus = status;
        if (status === 'on' && linkDialog.open && !usesPhones()) linkDialog.close();
        showStatus();
        renderSoon();
      },
      onMessage: (m, conn) => {
        if (host) return fromPhone(m, conn);
        if (guest) return fromHost(m);
        if (m.type === 'room') { location.hash = `play=${deckCode()}`; return; } // a code for a whole game
        const state = m.type === 'state' && readState(m);
        if (m.type === 'state' && m.v !== VERSION) { remote = null; linkStatus = 'version'; render(); return; }
        if (!state) return;
        linkStatus = 'on';
        did = String(m.did);
        if (!remote || remote.id !== state.id) animate = 'card';
        remote = state;
        render();
      },
    });
  }

  const linkDialog = document.getElementById('link');
  const joinDialog = document.getElementById('join');
  const showStatus = () => {
    const away = game && game.phones ? game.players.filter((p, i) => isAway(i)).map((p) => p.name) : [];
    document.getElementById('link-status').textContent = !game || !game.phones || (linkStatus !== 'on' && linkStatus !== 'waiting') ? statusText()
      : away.length ? T('Not connected: {0}', away.join(', ')) : T('Everyone is connected');
  };
  const isLocal = () => location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  const joinUrl = () => `${location.href.split('#')[0]}#${usesPhones() ? 'play' : 'deck'}=${setup.code}`;
  // Phones open their own menu with WhatsApp, Messages and so on; computers copy the link
  const canSend = () => handheld && Boolean(navigator.share);
  const linkLabel = () => (canSend() ? T('Send link') : T('Copy link'));
  async function sendLink() {
    const url = joinUrl(), text = usesPhones() ? T('Play Kaikki with me:') : T('Open this as the Kaikki card deck:');
    if (canSend()) {
      try { await navigator.share({ title: 'Kaikki', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); } catch { prompt(T('Copy this link:'), url); return; }
    live.textContent = T('Link copied');
    const buttons = document.querySelectorAll('[data-act=sendLink], #send-link');
    buttons.forEach((b) => { b.textContent = T('Link copied'); });
    setTimeout(() => document.querySelectorAll('[data-act=sendLink], #send-link').forEach((b) => { b.textContent = linkLabel(); }), 2000);
  }
  const spaced = (code) => `${code.slice(0, 3)} ${code.slice(3)}`;
  const drawn = {}; // QR codes by address
  function qrCode(url) {
    if (drawn[url] === undefined) {
      drawn[url] = '';
      Link.qr(url).then((svg) => { drawn[url] = svg; renderSoon(); }, () => { delete drawn[url]; });
    }
    return drawn[url];
  }
  function showLink() {
    const url = joinUrl(), local = isLocal(), all = usesPhones();
    document.getElementById('link-title').textContent = all ? T('Connect the phones') : T('Connect the card deck');
    document.getElementById('link-text').textContent = all
      ? T('Lost your place? Scan this or open the link again with the same phone, or open Kaikki there, tap “Join with a code” and enter it. New people can watch.')
      : T('Scan this with the second device, or open Kaikki there, tap “Use as card deck” and enter the code.');
    document.getElementById('unlink').hidden = all;
    document.getElementById('link-code').textContent = spaced(setup.code);
    document.getElementById('link-local').hidden = !local;
    const send = document.getElementById('send-link');
    send.hidden = local;
    send.textContent = linkLabel();
    const box = document.getElementById('link-qr');
    box.hidden = local; // another device could not open this address
    Link.qr(url).then((svg) => { box.innerHTML = svg; }, () => { box.hidden = true; });
    showStatus();
    linkDialog.showModal();
  }
  function letters(n) {
    const all = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // none that look alike
    return Array.from({ length: n }, () => all[K.randomInt(all.length)]).join('');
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

  // News from another device must not take away the button under a finger, or the keyboard while typing
  let pressed = false, waiting = false;
  const typing = () => Boolean(document.activeElement && document.activeElement.matches('#app input:not([type=radio])'));
  function renderSoon() {
    if (!pressed && !typing()) return render();
    waiting = true;
    updateLink();
    share();
    const joined = document.getElementById('joined');
    if (joined) joined.innerHTML = joinedText();
  }
  function release() {
    pressed = false;
    if (waiting && !typing()) render();
  }
  addEventListener('pointerdown', () => { pressed = true; }, true);
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => setTimeout(release, 60), true); // after the click
  addEventListener('focusout', () => setTimeout(release, 60));

  // On-screen dice: the next turn starts by itself. The host keeps the time; other phones only show it.
  let autoKey = '', autoSince = 0, autoTimer = 0;
  function updateAuto() {
    const key = !isDeck() && game && !game.own && game.phase === 'ended' ? String(guest ? room.rev : rev) : '';
    if (key === autoKey) return;
    clearTimeout(autoTimer);
    autoKey = key;
    autoSince = performance.now();
    if (key && !guest) autoTimer = setTimeout(autoNext, AUTO);
  }
  function autoNext() {
    if (document.querySelector('dialog[open]')) autoTimer = setTimeout(autoNext, 1000); // someone is reading the rules
    else if (!isDeck() && game && game.phase === 'ended') nextTurn();
  }

  // The free rolls of Northern Lights. Only the device that keeps the game rolls; the others watch.
  let freeKey = '', freeTimer = 0;
  function updateFree() {
    const key = !isDeck() && !guest && freeRolls() ? String(rev) : '';
    if (key === freeKey) return;
    clearTimeout(freeTimer);
    freeKey = key;
    if (key) freeTimer = setTimeout(freeRoll, pace() * (K.completesSix(game) ? partyBars() : 1)); // time to celebrate a Kaikki
  }
  function freeRoll() {
    if (document.querySelector('dialog[open]')) freeTimer = setTimeout(freeRoll, 1000);
    else if (!isDeck() && freeRolls()) makeMove(K.completesSix(game) ? 'rollAll' : 'roll');
  }

  // All six dice set aside: burst and jackpot, once, on every device that shows the game
  let seen = null; // { place, count } at the last render
  function noticeKaikki() {
    let now = null;
    if (isDeck()) {
      if (deckCode() && remote) now = { place: `deck ${remote.id}`, count: remote.winner && remote.card.type === 'midsummer' ? 2 : say(remote.stamp) ? 1 : 0, card: remote.card };
    } else if (game && game.card) {
      now = { place: 'game', count: (game.cleared || 0) + (K.completesSix(game) ? 1 : 0), card: game.card };
    }
    const again = now && seen && now.place === seen.place && now.count > seen.count && did !== 'undo';
    seen = now;
    if (animate === 'card' && !again) document.getElementById('burst').replaceChildren();
    if (again) celebrate(now.card, animate !== 'roll' ? 0 : slots() ? pace() * 0.7 : 550, slots() ? pace() * (partyBars() - 0.75) : 2200);
  }
  // The turn is lost: the sad trombone, after the dice have landed or the till has rung
  let lossKey = null, cashAt = -5000;
  function noticeLoss() {
    let key = '';
    if (isDeck()) {
      if (deckCode() && remote && !remote.winner && (remote.card.type === 'snow' || did === 'none')) key = remote.id;
    } else if (game && ((game.phase === 'ended' && ['snow', 'bust'].includes(game.result.type)) || (game.own && did === 'none'))) {
      key = `${game.current}/${guest ? room.card : game.deck.length}`;
    }
    if (key && lossKey !== null && key !== lossKey && did !== 'undo') Sound.fail(performance.now() - cashAt < 100 ? 0.9 : animate === 'roll' ? 1 : 0.1);
    if (isDeck() ? remote : game) lossKey = key;
  }
  // Someone has won: fanfare and confetti, once
  let hadWinner = null, confettiTimer = 0;
  function noticeWin() {
    const s = isDeck() ? deckCode() && remote : game, won = s ? Boolean(isDeck() ? s.winner : s.phase === 'over') : null;
    const box = document.getElementById('confetti');
    if (!won) { box.replaceChildren(); wonAt = -60000; }
    else if (hadWinner === false && did !== 'undo') {
      wonAt = performance.now();
      const jackpot = document.querySelector('.burst');
      Sound.win(jackpot ? 1.7 : 0.9);
      const colours = ['#b93a45', '#e5b13f', '#24505a', '#5f8a72', '#6ff0b4', '#f7f8f5', '#cdbde2'];
      box.innerHTML = Array.from({ length: 110 }, (_, i) => `<i style="left:${(Math.random() * 100).toFixed(1)}%;--c:${colours[i % colours.length]};--w:${6 + Math.round(Math.random() * 7)}px;--late:${Math.round(Math.random() * 3200)}ms;--d:${2600 + Math.round(Math.random() * 1900)}ms;--sway:${Math.round(Math.random() * 120 - 60)}px;--r:${Math.round(Math.random() * 1400 - 700)}deg"></i>`).join('');
      clearTimeout(confettiTimer);
      confettiTimer = setTimeout(() => box.replaceChildren(), 8000);
    }
    hadWinner = won;
  }

  // The more points are banked, the more berries fly
  let berryTimer = 0;
  function throwBerries(points) {
    const box = document.getElementById('berries'), n = Math.round(Math.max(4, Math.min(130, points / 38)));
    box.innerHTML = Array.from({ length: n }, (_, i) => `<i style="--x:${((Math.random() - 0.5) * Math.min(100, 34 + n)).toFixed(1)}vw;--y:-${(14 + Math.random() * Math.min(76, 24 + n * 0.6)).toFixed(1)}vh;--r:${Math.round(Math.random() * 500 - 250)}deg;--s:${(0.6 + Math.random() * (0.5 + n / 110)).toFixed(2)};--d:${Math.round(1500 + Math.random() * 900)}ms;--late:${Math.round(Math.random() * n * 7)}ms">${Art.piece('berries', i % 4 === 3 ? 1 : 0)}</i>`).join('');
    clearTimeout(berryTimer);
    berryTimer = setTimeout(() => box.replaceChildren(), 3600);
  }

  const cardHint = () => (setup.target === Awards.TARGET ? T('The winner gets a card.') : T('No winner’s card: only games to {0} have one.', fmt(Awards.TARGET)));

  // The winner's card. It shows its back with the trophy first, then turns over.
  let wonAt = -60000, picture = null; // picture: the card as a file, ready before anyone taps "Save"
  const currentAward = () => (isDeck() ? remote && remote.award : guest ? room && room.award : game && Awards.of(game));
  function winnerCard(award) {
    const tier = Awards.byId(award.id).tier;
    return `<div class="winner-card tier${tier}" style="--gone:-${Math.round(performance.now() - wonAt)}ms;--t:-${Math.round(performance.now())}ms"><div class="turning">
      <div class="side front">${Cards.draw(award)}</div><div class="side back">${Cards.back(award)}</div></div></div>`;
  }
  const maySave = () => (guest ? room.you === game.winners[0] : !game.phones || !game.players[game.winners[0]].id);
  function preparePicture() {
    const award = !isDeck() && game && game.phase === 'over' && maySave() ? currentAward() : null, key = award ? Lang.code() + JSON.stringify(award) : '';
    if (picture && picture.key === key) return;
    const mine = picture = { key, file: null };
    if (award) mine.ready = Cards.file(award).then((file) => { mine.file = file; }, () => {});
  }
  const handheld = matchMedia('(pointer: coarse)').matches;
  const canShare = (file) => handheld && navigator.canShare && navigator.canShare({ files: [file] });
  async function saveCard() {
    if (!picture) return;
    if (!picture.file) await picture.ready;
    const { file } = picture;
    if (!file) { live.textContent = T('The picture could not be made.'); return; }
    if (canShare(file)) { // phones: their own menu offers "Save image"
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  // Someone's score went up: points were banked
  let scores = null;
  function noticeBank() {
    const s = isDeck() ? deckCode() && remote : game, now = s ? s.players.map((p) => p.score) : null;
    if (now && scores && now.length === scores.length && did !== 'undo' && now.some((n, i) => n > scores[i])) {
      const gained = Math.max(...now.map((n, i) => n - scores[i]));
      const pay = () => { Sound.cash(); throwBerries(gained); };
      if (animate === 'roll') setTimeout(pay, game && slots() ? pace() * 0.7 : 900); else pay(); // free rolls: once the last dice have landed
      cashAt = performance.now();
    }
    scores = now;
  }
  // During a game, say so if this device is still silent. A tap anywhere is enough.
  function updateSoundHint() {
    const playing = isDeck() ? deckCode() && remote && !remote.winner : game && game.phase !== 'over';
    document.getElementById('sound-hint').hidden = !(playing && Sound.isBlocked());
  }
  Sound.onChange(updateSoundHint);
  let burstTimer = 0;
  function celebrate(card, delay, long = 2200) {
    const box = document.getElementById('burst'), worth = bonusText(card);
    Sound.jackpot(delay / 1000);
    box.innerHTML = `<div class="burst" style="--wait:${delay}ms;--long:${long}ms">${Array.from({ length: 34 }, (_, i) => {
      const angle = (i / 34) * Math.PI * 2 + Math.random() * 0.3, far = 28 + Math.random() * 34;
      return `<span class="piece" style="--x:${(Math.cos(angle) * far).toFixed(1)}vmax;--y:${(Math.sin(angle) * far).toFixed(1)}vmax;--r:${Math.round(Math.random() * 720 - 360)}deg;--s:${(0.7 + Math.random() * 0.9).toFixed(2)};--late:${Math.round(Math.random() * 260)}ms">${Art.piece(card.type, i)}</span>`;
    }).join('')}<strong>KAIKKI!${worth ? `<small>${worth}</small>` : ''}</strong></div>`;
    document.body.classList.add('hop');
    clearTimeout(burstTimer);
    burstTimer = setTimeout(() => { box.replaceChildren(); document.body.classList.remove('hop'); }, delay + long + 100);
  }

  function render() {
    waiting = false;
    updateLink();
    updateAuto();
    updateFree();
    noticeKaikki();
    noticeBank();
    noticeLoss();
    noticeWin();
    preparePicture();
    updateSoundHint();
    if (animate === 'roll' && game) {
      Sound.dice(game.roll.length);
      if (slots()) playSlots();
    }
    updateWild();
    const key = document.activeElement && document.activeElement.dataset.key;
    const strip = app.querySelector('.scores');
    const scroll = strip ? strip.scrollLeft : 0;
    setTheme();
    app.innerHTML = isDeck() ? deckView() : guest && !game ? guestLobbyView() : !game ? setupView() : game.phase === 'over' ? overView() : gameView();
    animate = '';
    if (linkDialog.open) showStatus();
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
      const text = remote ? `${say(remote.last)} ${cardName(remote.card.type)}. ${say(remote.text)}` : statusText();
      if (live.textContent !== text) live.textContent = text;
    } else if (isDeck()) {
      const card = deck.drawn[deck.drawn.length - 1];
      live.textContent = `${cardName(card.type)}. ${CARD_TEXT[card.type].rule(card)}`;
    } else if (game) {
      const text = game.phase === 'over' ? app.querySelector('main h2').textContent
        : `${lastTurn()} ${game.card ? cardName(game.card.type) + '. ' : ''}${message()}`;
      if (live.textContent !== text) live.textContent = text;
    }
  }

  // direct: right after a move, without a stop to look at the result. The other devices still see that move.
  function nextTurn(direct) {
    K.next(game);
    entry = '';
    animate = 'card';
    helping = -1;
    rev++;
    if (direct !== true) did = 'next';
    turnChanged = performance.now();
    store.set(SAVE, game);
    render();
  }

  function shuffled(list) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = K.randomInt(i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  function start(list) {
    const order = list; // as typed or joined
    if (!setup.own) list = shuffled(list);
    game = K.newGame(list.map((n) => (n.id ? n.name : n)), { target: setup.target, own: setup.own });
    game.phones = usesPhonesSetup();
    if (game.phones) list.forEach((n, i) => { if (n.id) game.players[i].id = n.id; });
    helping = -1;
    rev++;
    did = 'next';
    game.remote = setup.own && !setup.cards; // cards show on a second device while it is connected
    if (game.remote && !setup.code) setup.code = letters(6);
    clearHistory();
    setup.names = order;
    store.set(SETUP, setup);
    store.set(SAVE, game);
    animate = 'card';
    render();
    scrollTo(0, 0);
    if (game.remote && !linked()) showLink();
  }
  const usesPhonesSetup = () => setup.phones && !setup.own;
  const seats = () => game.players.map((p) => (p.id ? { name: p.name, id: p.id } : p.name));
  function leave() {
    setup.names = seats();
    game = null;
    rev++;
    store.set(SETUP, setup);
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
    app.querySelector('#target-hint').textContent = cardHint();
  }

  const act = {
    rules: () => document.getElementById('rules').showModal(),
    leave: () => (game.phase === 'over' ? leave() : document.getElementById('confirm-new').showModal()),
    setup: leave,
    again: () => start(seats()),
    addPlayer: () => { setup.names.push(''); render(); app.querySelector(`[data-key="name-${setup.names.length - 1}"]`).focus(); },
    remove: (i) => { setup.names.splice(i, 1); store.set(SETUP, setup); render(); },
    saveCard,
    language: () => setLanguage(other()),
    sound: () => { Sound.toggle(); render(); },
    help: () => { helping = game.current; render(); },
    rename: () => { renaming = true; render(); app.querySelector('[data-key=me]').focus(); },
    quit: () => {
      if (link && !game) link.send({ type: 'leave', v: VERSION });
      setTimeout(() => { location.hash = ''; }, link && !game ? 200 : 0); // let the message out first
    },
    less: () => stepTarget(-500),
    more: () => stepTarget(500),
    shuffle: shuffleDeck,
    showLink,
    sendLink,
    join: () => showJoin('deck'),
    joinGame: () => showJoin('play'),
    deckNext: turnDeck,
    deckBack: () => { deck.left.push(deck.drawn.pop()); showDeck(); },
  };
  const play = {
    skip: () => K.skip(game),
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
    if (guest) return ask(name, i);
    if (name === 'undo' && !history.length) return;
    const before = { game: JSON.parse(JSON.stringify(game)), entry };
    play[name](i);
    if (game.phase === 'over' && !game.endedAt) game.endedAt = Date.now();
    if (name !== 'toggle') rev++;
    did = name;
    const undoable = game.own ? ['draw', 'win', 'kaikki', 'enter', 'bank', 'none'].includes(name)
      : name === 'bank' || name === 'skip' || (name === 'toggle' && game.phase !== 'select');
    if (undoable) history = [...history, before].slice(-30);
    else if (!game.own && ['roll', 'rollAll', 'draw'].includes(name)) history = [];
    store.set(HISTORY, history);
    const stay = game.own ? game.result && game.result.type === 'snow' : game.result && STAY.includes(game.result.type);
    if (game.phase === 'ended' && !stay) return nextTurn(true);
    store.set(SAVE, game); // saved at once, so a reload cannot undo a roll
    render();
  }

  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const name = b.dataset.act, i = b.dataset.i;
    pressed = false;
    stayAwake();
    // A quick second tap must not act for the next player or turn two cards
    if ((play[name] || name === 'next' || name === 'deckNext') && performance.now() - turnChanged < 450) return;
    if (name === 'deckNext') turnChanged = performance.now();
    if (act[name]) act[name](Number(i));
    else if (name === 'next' && !guest) nextTurn();
    else makeMove(name, i);
  });
  app.addEventListener('input', (e) => {
    const t = e.target;
    if (t.name === 'target') { setup.target = Number(t.value); app.querySelector('#target-hint').textContent = cardHint(); }
    else if (t.name === 'me') me.name = t.value;
    else if (t.name === 'code') return;
    else if (t.name === 'dice') { setup.own = t.value === 'own'; fitNames(); render(); }
    else if (t.name === 'phones') { setup.phones = t.value === 'each'; fitNames(); render(); }
    else if (t.name === 'cards') { setup.cards = t.value === 'here'; render(); }
    else setup.names[Number(t.dataset.i)] = t.value;
  });
  // Joined phones only belong to a game where everyone has their own
  function fitNames() {
    if (usesPhonesSetup()) setup.names = setup.names.filter((n, i) => i === 0 || n.id || n.trim());
    else setup.names = setup.names.filter((n) => !n.id);
    while (!usesPhonesSetup() && setup.names.length < 2) setup.names.push('');
    store.set(SETUP, setup);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    stayAwake();
    if (game || isDeck()) render(); // catch up after the page was in the background
    share(true);
  });
  addEventListener('hashchange', () => {
    if (guest || /^#play=/i.test(location.hash)) return location.reload(); // start clean with or without the other game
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
      live.textContent = T('{0} is now number {1}', setup.names[to].name || setup.names[to] || T('Player'), to + 1);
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
    if (e.target.id === 'seat') {
      const name = Room.cleanName(me.name);
      if (!name || !link) return;
      me.name = name;
      renaming = false;
      store.set(ME, me);
      if (document.activeElement) document.activeElement.blur();
      link.send({ type: 'join', v: VERSION, name });
      return;
    }
    if (setup.names.length < 2) return;
    start(setup.names.map((n, i) => (n.id ? n : n.trim() || T('Player {0}', i + 1))));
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
  let joining = 'deck';
  function showJoin(kind) {
    joining = kind;
    const play = kind === 'play';
    document.getElementById('join-title').textContent = play ? T('Join a game') : T('Use as card deck');
    document.getElementById('join-label').textContent = play ? T('Code from the phone that started the game') : T('Code from the score keeper’s device');
    document.getElementById('join-alone').hidden = play;
    joinDialog.showModal();
  }
  document.getElementById('join-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = e.target.code.value.replace(/[^a-z0-9]/gi, '').toUpperCase();
    e.target.code.setCustomValidity(code.length === 6 ? '' : T('The code has 6 letters and numbers.'));
    if (!e.target.reportValidity()) return;
    joinDialog.close();
    location.hash = `${joining}=${code}`;
  });
  document.getElementById('join-code').addEventListener('input', (e) => e.target.setCustomValidity(''));
  document.getElementById('send-link').addEventListener('click', sendLink);
  document.getElementById('join-alone').addEventListener('click', () => { joinDialog.close(); location.hash = 'deck'; });

  // Everything outside the game screen: dialogs, rules and the two lists in them
  function translatePage() {
    document.documentElement.lang = Lang.code();
    for (const el of document.querySelectorAll('[data-t]')) el.textContent = T(el.dataset.t);
    for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === Lang.code());
    document.getElementById('sound-hint').textContent = T('Tap to turn the sound on');
    const cards = CARD_LIST.map(([c, count, text]) => `<tr><th scope="row">${cardName(c.type)}<small>${T(count)}</small></th><td>${text ? T(text) : CARD_TEXT[c.type].rule(c)}</td></tr>`).join('');
    const awards = Awards.LIST.filter((a) => !a.secret).map((a) => `<tr><th scope="row">${T(a.title)}<small>${T(Awards.TIERS[a.tier].name)}</small></th><td>${T(a.how)}</td></tr>`).join('');
    for (const table of document.querySelectorAll('.card-list')) table.innerHTML = cards;
    for (const table of document.querySelectorAll('.award-list')) table.innerHTML = awards;
  }
  // Only this device changes. The others keep their own language, even in the same game.
  function setLanguage(code) {
    Lang.set(code);
    translatePage();
    if (game) for (const p of game.players) p.name = nameFor(p.name);
    for (const h of history) for (const p of h.game.players) p.name = nameFor(p.name);
    if (room) { room.names = room.names.map(nameFor); room.award = withName(room.award); }
    if (remote) { remote.players.forEach((p) => { p.name = nameFor(p.name); }); remote.winner = nameFor(remote.winner); remote.award = withName(remote.award); }
    if (game && !guest) store.set(SAVE, game);
    render();
  }
  document.getElementById('rules').addEventListener('click', (e) => { if (e.target.dataset.lang) setLanguage(e.target.dataset.lang); });
  translatePage();
  // Tilting the card with a finger or the mouse moves its reflection
  app.addEventListener('pointermove', (e) => {
    const card = e.target.closest && e.target.closest('.winner-card');
    if (!card) return;
    const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    card.style.setProperty('--tx', `${(x * 22).toFixed(1)}deg`);
    card.style.setProperty('--ty', `${(-y * 16).toFixed(1)}deg`);
    card.style.setProperty('--move', `${(x * 420).toFixed(0)}px`);
  });
  if (guest) store.set(ME, me);
  if (isDeck() && !deckCode() && !deck) shuffleDeck(); else render();
})();
