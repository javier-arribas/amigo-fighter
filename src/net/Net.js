// Multijugador online entre móviles con PeerJS (WebRTC).
//  · El ANFITRIÓN crea la sala: su id en el servidor de PeerJS es «amigofighter-CODIGO».
//  · Los demás se unen con el código (o el QR) y se conectan directamente con él.
//  · El anfitrión manda: lleva la sala, el cuadro del torneo y simula los combates.
//    Los demás le envían sus botones y reciben lo que hay que pintar.
import { RED } from './red.js';
import { PERSONAJES } from '../config/roster.js';

const PREFIX = 'amigofighter-';
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const MAX_JUGADORES = 8;

const randCode = () => Array.from({ length: 4 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const charIds = () => PERSONAJES.map(c => c.id);

export const Net = {
  peer: null, role: null, code: null, myPid: null, name: '',
  conns: new Map(),          // anfitrión: pid -> conexión
  hostConn: null,            // invitado: conexión con el anfitrión
  inputs: new Map(),         // anfitrión: pid -> último mensaje de mandos
  room: null,
  handlers: {},
  game: null,

  get online() { return !!this.role; },
  get isHost() { return this.role === 'host'; },

  // ---------- eventos ----------
  on(t, fn) { (this.handlers[t] ||= new Set()).add(fn); return () => this.handlers[t] && this.handlers[t].delete(fn); },
  emit(t, ...a) { if (this.handlers[t]) [...this.handlers[t]].forEach(fn => fn(...a)); },
  // escucha mientras la escena esté viva
  listen(scene, t, fn) { const un = this.on(t, fn); scene.events.once('shutdown', un); return un; },

  // ---------- conexión ----------
  host(name) {
    return new Promise((resolve, reject) => {
      this.close();
      if (!window.Peer) return reject(new Error('sin PeerJS'));
      this.role = 'host'; this.name = name; this.myPid = 'host';
      const intento = (n) => {
        const code = randCode();
        const peer = new window.Peer(PREFIX + code, RED);
        let abierto = false;
        peer.on('open', () => {
          abierto = true; this.peer = peer; this.code = code;
          this.room = { code, v: 0, fase: 'sala', modo: 'torneo', players: [{ pid: 'host', name, char: null }], torneo: null, match: null, msg: '', nMatch: 0 };
          resolve(code);
        });
        peer.on('error', (e) => {
          if (!abierto && e.type === 'unavailable-id' && n < 6) { peer.destroy(); intento(n + 1); }
          else if (!abierto) { this.close(); reject(e); }
          else this.emit('error', e);
        });
        peer.on('connection', (conn) => this.accept(conn));
        peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
      };
      intento(0);
    });
  },

  join(code, name) {
    return new Promise((resolve, reject) => {
      this.close();
      if (!window.Peer) return reject(new Error('sin PeerJS'));
      this.role = 'guest'; this.name = name; this.code = code;
      const peer = new window.Peer(RED);
      this.peer = peer;
      let hecho = false;
      const fallo = (e) => { if (hecho) return; hecho = true; clearTimeout(to); this.close(); reject(e); };
      const to = setTimeout(() => fallo(new Error('timeout')), 15000);
      peer.on('open', (id) => {
        this.myPid = id;
        const conn = peer.connect(PREFIX + code, { serialization: 'json' });
        this.hostConn = conn;
        conn.on('open', () => conn.send({ t: 'hello', name }));
        conn.on('data', (d) => {
          if (d.t === 'welcome' && !hecho) { hecho = true; clearTimeout(to); resolve(); }
          if (d.t === 'full') return fallo(new Error('llena'));
          this.onGuestData(d);
        });
        conn.on('close', () => { if (hecho) this.lost('SE HA CERRADO LA SALA'); });
        conn.on('error', () => {});
      });
      peer.on('error', (e) => { if (!hecho) fallo(e.type === 'peer-unavailable' ? new Error('nosala') : e); else if (e.type !== 'peer-unavailable') this.emit('error', e); });
    });
  },

  close() {
    try { this.conns.forEach(c => c.close()); } catch (e) {}
    try { this.hostConn && this.hostConn.close(); } catch (e) {}
    try { this.peer && this.peer.destroy(); } catch (e) {}
    this.peer = null; this.role = null; this.code = null; this.hostConn = null; this.room = null;
    this.conns = new Map(); this.inputs = new Map();
  },

  lost(msg) {
    if (!this.role) return;                    // ya se ha gestionado (llega el «bye» y luego el cierre)
    const g = this.game;
    this.close();
    this.emit('lost', msg);
    if (!g) return;
    const s = g.scene.getScenes(true)[0];
    if (s) s.scene.start('Online', { msg }); else g.scene.start('Online', { msg });
  },

  // ---------- mensajes ----------
  send(msg) {                                          // invitado -> anfitrión
    if (this.hostConn && this.hostConn.open) this.hostConn.send(msg);
  },
  broadcast(msg) {                                     // anfitrión -> todos
    this.conns.forEach(c => { if (c.open) c.send(msg); });
  },
  sendTo(pid, msg) { const c = this.conns.get(pid); if (c && c.open) c.send(msg); },

  accept(conn) {
    conn.on('open', () => {
      conn.on('data', (d) => { if (d && d.t === 'hello') this.hello(conn, d); else this.onHostData(conn.peer, d); });
      conn.on('close', () => this.dropped(conn.peer));
      conn.on('error', () => {});
    });
  },

  hello(conn, d) {
    const R = this.room, pid = conn.peer; if (!R) return;
    if (R.players.length >= MAX_JUGADORES && !R.players.find(p => p.pid === pid)) { conn.send({ t: 'full' }); return; }
    this.conns.set(pid, conn);
    const name = String(d.name || 'AMIGO').toUpperCase().slice(0, 10);
    if (!R.players.find(p => p.pid === pid)) R.players.push({ pid, name, char: null });
    conn.send({ t: 'welcome', pid });
    this.push(R.fase === 'sala' ? name + ' HA ENTRADO' : name + ' ESTÁ MIRANDO');
  },

  onHostData(pid, d) {
    const R = this.room; if (!R) return;
    switch (d.t) {
      case 'pick': this.pick(pid, d.char); break;
      case 'in': { const o = this.inputs.get(pid); if (!o || d.s > o.s || d.m !== o.m) this.inputs.set(pid, d); break; }
      default: this.emit(d.t, d, pid);
    }
  },

  onGuestData(d) {
    switch (d.t) {
      case 'room': if (!this.room || d.room.v > this.room.v) { this.room = d.room; this.emit('room', this.room); } break;
      case 'bye': this.lost(d.msg || 'EL ANFITRIÓN HA CERRADO LA SALA'); break;
      default: this.emit(d.t, d);
    }
  },

  dropped(pid) {
    this.conns.delete(pid); this.inputs.delete(pid);
    const R = this.room; if (!R) return;
    const p = R.players.find(x => x.pid === pid);
    R.players = R.players.filter(x => x.pid !== pid);
    // en el torneo le sustituye la CPU
    if (R.torneo) R.torneo.slots.forEach(s => { if (s.pid === pid) { s.pid = null; s.cpu = true; } });
    if (R.match) ['a', 'b'].forEach(k => { if (R.match[k].pid === pid) { R.match[k].pid = null; R.match[k].cpu = true; } });
    this.push(p ? p.name + ' SE HA IDO' + (R.torneo ? ' (LE SUSTITUYE LA CPU)' : '') : '');
  },

  connected(pid) { return pid === this.myPid || this.conns.has(pid); },

  // publica el estado de la sala (el anfitrión lo recibe también)
  push(msg) {
    const R = this.room; if (!R || !this.isHost) return;
    if (msg != null) R.msg = msg;
    R.v++;
    this.broadcast({ t: 'room', room: R });
    this.emit('room', R);
  },

  // ---------- acciones de la sala ----------
  pick(pid, char) {
    if (!this.isHost) return this.send({ t: 'pick', char });
    const p = this.room.players.find(x => x.pid === pid); if (!p) return;
    p.char = charIds().includes(char) ? char : null;
    this.push();
  },
  setModo(modo) { if (this.isHost && this.room.fase === 'sala') { this.room.modo = modo; this.push(''); } },

  // el anfitrión empieza (1 contra 1 o torneo)
  empezar() {
    const R = this.room; if (!this.isHost || R.fase !== 'sala') return;
    R.players.forEach(p => { if (!p.char) p.char = charIds()[Math.floor(Math.random() * PERSONAJES.length)]; });
    if (R.modo === '1v1') {
      const [a, b] = R.players;
      const B = b ? { pid: b.pid, name: b.name, char: b.char, cpu: false } : this.cpuEntrant([a.char]);
      R.torneo = null;
      return this.lanzar({ pid: a.pid, name: a.name, char: a.char, cpu: false }, B, '1 CONTRA 1');
    }
    // torneo: 4 u 8 huecos; los humanos repartidos para que empiecen contra la CPU
    const humanos = shuffle(R.players.map(p => ({ pid: p.pid, name: p.name, char: p.char, cpu: false })));
    const size = humanos.length <= 4 ? 4 : 8;
    const orden = size === 4 ? [0, 2, 1, 3] : [0, 4, 2, 6, 1, 5, 3, 7];
    const slots = new Array(size).fill(null);
    humanos.forEach((h, i) => { slots[orden[i]] = h; });
    const usados = humanos.map(h => h.char);
    for (let i = 0; i < size; i++) if (!slots[i]) { const c = this.cpuEntrant(usados); usados.push(c.char); slots[i] = c; }
    const r0 = []; for (let i = 0; i < size; i += 2) r0.push({ a: i, b: i + 1, w: null });
    R.torneo = { size, slots, rounds: [r0], campeon: null };
    R.fase = 'cuadro';
    this.push('¡EMPIEZA EL TORNEO!');
  },

  cpuEntrant(usados) {
    const libres = charIds().filter(id => !usados.includes(id));
    const pool = libres.length ? libres : charIds();
    const char = pool[Math.floor(Math.random() * pool.length)];
    return { pid: null, name: PERSONAJES.find(c => c.id === char).nombre, char, cpu: true };
  },

  rondaNombre(ri) {
    const T = this.room.torneo; const n = T.size / Math.pow(2, ri + 1);
    return n === 1 ? 'FINAL' : n === 2 ? 'SEMIFINAL' : 'CUARTOS';
  },

  // siguiente combate del torneo (los de CPU contra CPU se resuelven solos)
  siguiente() {
    const R = this.room, T = R.torneo; if (!this.isHost || !T) return;
    for (;;) {
      const ri = T.rounds.length - 1, ronda = T.rounds[ri];
      const m = ronda.find(x => x.w == null);
      if (!m) {
        if (ronda.length === 1) { T.campeon = ronda[0].w; R.fase = 'fin'; R.match = null; return this.push('¡' + T.slots[T.campeon].name + ' GANA EL TORNEO!'); }
        const nueva = []; for (let i = 0; i < ronda.length; i += 2) nueva.push({ a: ronda[i].w, b: ronda[i + 1].w, w: null });
        T.rounds.push(nueva); continue;
      }
      const A = T.slots[m.a], B = T.slots[m.b];
      if (A.cpu && B.cpu) { m.w = Math.random() < 0.5 ? m.a : m.b; m.auto = true; continue; }
      R.matchRef = [ri, ronda.indexOf(m)];
      return this.lanzar(A, B, this.rondaNombre(ri));
    }
  },

  lanzar(A, B, etiqueta) {
    const R = this.room;
    R.nMatch++;
    R.match = { id: R.nMatch, a: { ...A }, b: { ...B }, etiqueta };
    R.fase = 'combate';
    this.push('');
  },

  // el anfitrión informa del resultado de un combate (0: gana a · 1: gana b)
  resultado(lado, matchId) {
    const R = this.room; if (!this.isHost || !R.match || R.match.id !== matchId) return;
    const M = R.match, ganador = lado === 0 ? M.a : M.b;
    R.ultimo = { ganador: ganador.name, char: ganador.char, etiqueta: M.etiqueta };
    R.match = null;
    if (R.torneo) {
      const [ri, mi] = R.matchRef; const m = R.torneo.rounds[ri][mi];
      m.w = lado === 0 ? m.a : m.b;
      R.fase = 'cuadro';
      this.push(ganador.name + ' PASA DE RONDA');
      // si quedan solo combates de CPU, se resuelven ya para mostrar el cuadro al día
      return;
    }
    R.fase = 'sala';
    this.push('¡' + ganador.name + ' GANA!');
  },

  volverASala() {
    const R = this.room; if (!this.isHost) return;
    R.fase = 'sala'; R.torneo = null; R.match = null;
    this.push('');
  },

  // pantalla que toca según la fase
  sceneFor(room) { return room.fase === 'combate' ? 'Versus' : room.fase === 'sala' ? 'Sala' : 'Cuadro'; },
  versusData(room) {
    const M = room.match;
    return { mode: 'online', p1Id: M.a.char, p2Id: M.b.char, sides: [M.a, M.b], matchId: M.id, label: M.etiqueta };
  },
};
