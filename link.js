/* Direct connection between the device that runs the game (host) and other phones or card deck screens.
   PeerJS introduces the devices to each other; the game data is encrypted between them.
   A single timer repairs whatever broke: lost broker, lost peer or a sleeping phone. */
const Link = (() => {
  'use strict';
  const PREFIX = 'kaikki-deck-';
  const TICK = 3000;
  const SILENT = 20000; // no message for this long means the other device is gone; background pages are slow
  const RETRY = 8000; // give one attempt to connect this long
  const SERVERS = { iceServers: [{
    urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp',
  }] };

  const loading = {};
  function script(src) {
    loading[src] = loading[src] || new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = src;
      el.onload = resolve;
      el.onerror = () => { delete loading[src]; el.remove(); reject(new Error(`Could not load ${src}`)); };
      document.head.append(el);
    });
    return loading[src];
  }

  // status: connecting | waiting (host is ready) | missing (no such host) | offline | on
  function open({ host, code, onStatus, onMessage, onJoin, onLeave = () => {} }) {
    const conns = new Map(); // open connection -> time of its last message
    let peer = null, tried = 0, status = '', stopped = false;

    function report(next) {
      if (stopped || next === status) return;
      status = next;
      onStatus(status);
    }
    const settle = (otherwise) => report(conns.size ? 'on' : otherwise);

    async function start() {
      tried = Date.now();
      try { await script('vendor/peerjs.min.js'); } catch { report('offline'); return; }
      if (stopped) return;
      if (peer) peer.destroy();
      const mine = host ? new Peer(PREFIX + code, { config: SERVERS, debug: 0 }) : new Peer({ config: SERVERS, debug: 0 });
      peer = mine;
      mine.on('open', () => {
        if (mine !== peer) return;
        if (host) settle('waiting');
        else if (!conns.size) add(mine.connect(PREFIX + code, { reliable: true, serialization: 'json' }));
      });
      if (host) mine.on('connection', add);
      mine.on('error', (e) => {
        if (mine !== peer) return;
        if (e.type === 'peer-unavailable') settle('missing');
        else if (e.type === 'unavailable-id') settle('connecting'); // our own old session, freed shortly
        else settle('offline');
      });
    }

    function add(conn) {
      conn.on('open', () => {
        conns.set(conn, Date.now());
        settle('on');
        if (!stopped) onJoin(conn);
      });
      conn.on('data', (msg) => {
        if (!conns.has(conn) || stopped) return;
        conns.set(conn, Date.now());
        if (msg && typeof msg === 'object' && msg.type !== 'ping') onMessage(msg, conn);
      });
      const gone = () => {
        if (!conns.delete(conn)) return;
        tried = 0; // the other devices look for the host again at the next tick
        settle(host ? 'waiting' : 'connecting');
        if (!stopped) onLeave(conn);
      };
      conn.on('close', gone);
      conn.on('error', gone);
    }

    // To one connection, or to all of them
    function send(msg, only) {
      for (const conn of conns.keys()) if (conn.open && (!only || conn === only)) conn.send(msg);
    }

    function tick() {
      const now = Date.now();
      for (const [conn, seen] of conns) {
        if (now - seen > SILENT) { conns.delete(conn); conn.close(); tried = 0; settle(host ? 'waiting' : 'connecting'); onLeave(conn); }
      }
      send({ type: 'ping' });
      if (host) {
        if (!peer || peer.destroyed) start();
        else if (peer.disconnected && now - tried > RETRY) { tried = now; peer.reconnect(); } // the free service blocks pushy devices
      } else if (!conns.size && now - tried > (status === 'missing' ? TICK : RETRY)) start();
    }

    const timer = setInterval(tick, TICK);
    const wake = () => { if (!document.hidden) tick(); };
    document.addEventListener('visibilitychange', wake);
    report('connecting');
    start();
    return {
      send,
      connections: () => [...conns.keys()],
      stop() {
        stopped = true;
        clearInterval(timer);
        document.removeEventListener('visibilitychange', wake);
        if (peer) peer.destroy();
      },
    };
  }

  // QR code as SVG markup
  async function qr(text) {
    await script('vendor/qrcode.js');
    const q = qrcode(0, 'M');
    q.addData(text);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
  }

  return { open, qr };
})();
