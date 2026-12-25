/* Kaikki: screen and input. Rules live in game.js. */
(() => {
  'use strict';
  const K = Kaikki;
  const app = document.getElementById('app');
  const live = document.getElementById('live');
  const SAVE = 'kaikki.game';
  const SETUP = 'kaikki.setup';

  const CARD_TEXT = {
    berries: { big: (c) => `+${c.value}`, rule: (c) => `Set aside all six dice to add ${c.value} points.` },
    echo: { big: () => '×2', rule: () => 'Set aside all six dice to double this turn’s points.' },
    snow: { big: () => 'Turn over', rule: () => 'Your turn ends here and its points are lost.' },
    lights: { big: () => 'Keep rolling', rule: () => 'Roll until nothing scores, then keep every point.' },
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
  let game = saved && saved.version === 2 ? saved : null;
  const setup = { names: ['', ''], target: K.DEFAULT_TARGET, own: false, ...store.get(SETUP) };
  let undo = null; // own dice: the game just before “Nothing scores” was tapped
  let animate = ''; // 'roll' or 'card', for one render only

  const topbar = () => `<header class="top"><h1>Kaikki</h1><nav>
    <button class="link" data-act="rules">Rules</button>
    ${game ? '<button class="link" data-act="leave">New game</button>' : ''}</nav></header>`;

  const GRIP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14M5 15h14"/></svg>';
  const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';

  function setupView() {
    const { names, target, own } = setup;
    const dice = (value, on, title, text) => `<label class="choice"><input type="radio" name="dice" value="${value}" ${on ? 'checked' : ''}><span><b>${title}</b>${text}</span></label>`;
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
        <button type="button" class="link" data-act="add" data-key="add" ${names.length >= K.MAX_PLAYERS ? 'disabled' : ''}>Add player</button>
        <fieldset><legend>Dice</legend><div class="choices">
          ${dice('screen', !own, 'On screen', 'Kaikki rolls for you')}
          ${dice('own', own, 'Your own', 'Roll real dice and log them')}
        </div></fieldset>
        <div class="goal"><label for="target">Points to win</label><div class="stepper">
          <button type="button" class="icon" data-act="less" aria-label="500 fewer points"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg></button>
          <input id="target" name="target" type="number" inputmode="numeric" min="500" max="50000" step="50" required value="${target}">
          <button type="button" class="icon" data-act="more" aria-label="500 more points"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg></button>
        </div></div>
        <button class="btn primary wide">Start game</button>
      </form></main>`;
  }

  function scoresView() {
    const s = game;
    return `<ol class="scores" aria-label="Scores">${game.players.map((p, i) => `
      <li class="${i === game.current ? 'now' : ''}" ${i === game.current ? 'aria-current="true"' : ''}>
        <span class="name">${esc(p.name)}</span><span class="pts">${fmt(p.score)}</span>
        <span class="bar"><i style="width:${Math.min(100, (p.score / s.target) * 100)}%"></i></span>
      </li>`).join('')}</ol>`;
  }

  function cardView() {
    const s = game;
    if (!s.card) {
      return `<button class="card back" data-act="draw" data-key="card" aria-label="Draw a card">${Art.back()}<span>Tap to draw</span></button>`;
    }
    const t = CARD_TEXT[s.card.type];
    return `<article class="card face ${animate === 'card' ? 'flip' : ''}">
      <div class="art">${Art.card(s.card)}</div>
      <div class="text"><h2>${K.CARDS[s.card.type].name}</h2><strong>${t.big(s.card)}</strong><p>${t.rule(s.card)}</p></div>
    </article>`;
  }

  function hitText() {
    return game.result.hit.map((h) => ` ${game.players[h.player].name} loses ${fmt(h.lost)}.`).join('');
  }

  function message() {
    const s = game, r = s.result, who = s.players[s.current].name;
    switch (s.phase) {
      case 'draw': return `${who}, draw a card.`;
      case 'roll':
        if (s.cleared) return s.card.type === 'midsummer' ? 'Kaikki! Once more to win the game.' : 'Kaikki! Roll all six again.';
        return `${who}, roll the dice.`;
      case 'select':
        if (K.completesSix(s)) return 'That’s all six!';
        if (s.own && !s.selected.length) {
          const n = K.DICE - s.kept.length;
          const again = !s.cleared || s.kept.length ? '' : s.card.type === 'midsummer' ? 'Kaikki! Once more to win. ' : 'Kaikki! ';
          return `${again}Roll ${n === 1 ? 'your last die' : `your ${n} dice`}, then tap ${s.card.type === 'lights' ? 'all that score' : 'what you set aside'}.`;
        }
        if (s.card.type === 'lights') return s.own ? 'Set aside every die that scores, then roll on.' : 'Every scoring die is set aside for you.';
        if (s.selected.length) return K.canBank(s) ? 'Bank your points or roll on.' : 'Roll on. You can’t stop yet.';
        return s.card.type === 'trail' ? 'Tap the new numbers to set them aside.' : 'Tap the dice you want to set aside.';
      case 'cleared': {
        const lead = s.tides ? K.leaders(s).map((i) => s.players[i].name) : [];
        return `Kaikki! Bank${lead.length ? ` and hit ${lead.join(' and ')}` : ''}, or risk it all on another card.`;
      }
      case 'ended': {
        const lost = r.lost ? ` ${who} loses ${fmt(r.lost)} points.` : ' No points this turn.';
        if (r.type === 'banked') return `${who} banks ${fmt(r.gained)} points.${hitText()}`;
        if (r.type === 'lights') return `The lights fade. ${who} keeps ${fmt(r.gained)} points.${hitText()}`;
        return (r.type === 'snow' ? 'Snowed in.' : 'Nothing scores.') + lost;
      }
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

  // Own dice: one button per number. 2, 3, 4 and 6 only score in threes.
  function padView() {
    const s = game;
    const single = (v) => v === 1 || v === 5 || (s.card && s.card.type === 'trail');
    return `<div class="dice" role="group" aria-label="Log your dice">${[1, 2, 3, 4, 5, 6].map((v) =>
      `<button class="die" data-act="log" data-i="${v}" data-key="log-${v}" aria-label="Set aside ${single(v) ? `a ${v}` : `three ${v}s`}"
        ${K.canLog(s, v) ? '' : 'disabled'}>${Art.die(v)}${single(v) ? '' : '<small>×3</small>'}</button>`).join('')}</div>`;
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
    return `<div class="tray" role="group" aria-label="Set aside"><span>Set aside</span><div class="dice">${slots.join('')}</div></div>`;
  }

  function actionsView() {
    const s = game;
    const btn = (act, label, primary, off) =>
      `<button class="btn ${primary ? 'primary' : ''}" data-act="${act}" data-key="${primary ? 'main' : 'alt'}" ${off ? 'disabled' : ''}>${label}</button>`;
    const pts = fmt(K.turnPoints(s));
    if (s.phase === 'draw') return btn('draw', 'Draw a card', true);
    if (s.phase === 'roll') return btn('roll', 'Roll six dice', true);
    if (s.phase === 'cleared') return btn('draw', 'Risk another card') + btn('bank', `Bank ${pts}`, true);
    if (s.phase === 'ended') {
      const next = s.players[(s.current + 1) % s.players.length].name;
      return (undo ? btn('undo', 'Undo') : '') + btn('next', `Pass to ${esc(next)}`, true);
    }
    if (K.completesSix(s)) return btn('clear', 'Set aside all six', true);
    const left = K.DICE - s.kept.length - s.selected.length;
    if (K.canLogNothing(s)) return btn('nothing', 'Nothing scores') + btn('roll', 'Roll again', true, true);
    return (K.CARDS[s.card.type].canStop ? btn('bank', K.canBank(s) ? `Bank ${pts}` : 'Bank', false, !K.canBank(s)) : '') +
      btn('roll', s.selected.length ? `Roll ${left} ${left === 1 ? 'die' : 'dice'}` : 'Roll again', true, !K.canRoll(s));
  }

  function gameView() {
    const s = game;
    return `${topbar()}<main class="table">
      ${scoresView()}
      <section class="stage" aria-label="Current card">${cardView()}</section>
      <section class="play" aria-label="Your turn">
        <div class="status"><p>${esc(message())}</p><div class="turn"><span>This turn</span><b>${fmt(s.phase === 'ended' ? s.result.gained : K.turnPoints(s))}</b></div></div>
        ${s.own ? padView() : diceView()}${trayView()}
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
        <div class="row"><button class="btn" data-act="setup">Change players</button><button class="btn primary" data-act="again">Play again</button></div>
      </div></main>`;
  }

  function render() {
    const key = document.activeElement && document.activeElement.dataset.key;
    const strip = app.querySelector('.scores');
    const scroll = strip ? strip.scrollLeft : 0;
    app.innerHTML = !game ? setupView() : game.phase === 'over' ? overView() : gameView();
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
    if (game) {
      const text = game.phase === 'over' ? app.querySelector('main h2').textContent
        : (game.card ? K.CARDS[game.card.type].name + '. ' : '') + message();
      if (live.textContent !== text) live.textContent = text;
    }
  }

  function start(list) {
    game = K.newGame(list, { target: setup.target, own: setup.own });
    undo = null;
    setup.names = list;
    store.set(SETUP, setup);
    store.set(SAVE, game);
    render();
    scrollTo(0, 0);
  }
  function leave() {
    setup.names = game.players.map((p) => p.name);
    game = null;
    undo = null;
    store.del(SAVE);
    render();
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
    add: () => { setup.names.push(''); render(); app.querySelector(`[data-key="name-${setup.names.length - 1}"]`).focus(); },
    remove: (i) => { setup.names.splice(i, 1); render(); },
    less: () => stepTarget(-500),
    more: () => stepTarget(500),
  };
  const play = {
    log: (v) => K.log(game, v),
    nothing: () => { undo = JSON.stringify(game); K.logNothing(game); },
    undo: () => { game = JSON.parse(undo); },
    draw: () => { K.draw(game); animate = 'card'; },
    roll: () => { K.roll(game); animate = 'roll'; },
    toggle: (i) => K.toggle(game, i),
    clear: () => K.clearSix(game),
    bank: () => K.bank(game),
    next: () => K.next(game),
  };

  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const i = Number(b.dataset.i);
    if (act[b.dataset.act]) return act[b.dataset.act](i);
    play[b.dataset.act](i);
    if (b.dataset.act !== 'nothing') undo = null;
    store.set(SAVE, game); // saved at once, so a reload cannot undo a roll
    render();
  });
  app.addEventListener('input', (e) => {
    const t = e.target;
    if (t.name === 'target') setup.target = Number(t.value);
    else if (t.name === 'dice') setup.own = t.value === 'own';
    else setup.names[Number(t.dataset.i)] = t.value;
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

  document.getElementById('card-list').innerHTML = CARD_LIST.map(([c, count, text]) =>
    `<tr><th scope="row">${K.CARDS[c.type].name}<small>${count}</small></th><td>${text || CARD_TEXT[c.type].rule(c)}</td></tr>`).join('');
  render();
})();
