// Dos móviles como cámaras: el ordenador es la pantalla y cada móvil reconoce a un jugador.
// Viajan solo las acciones (puño, patada...) y una foto del K.O., directas del móvil al ordenador. Nunca vídeo.
import { RED } from './red.js';
const PREFIJO = 'mhfc-cam-';
export const K = ['left', 'right', 'up', 'down', 'punch', 'kick', 'special'];
export const GOLPES = ['up', 'punch', 'kick', 'special'];   // se cuentan, para no perder ninguno
const PULSO = 130, CADUCA = 1200;
// el código va en el QR y es imposible de adivinar: solo entra quien lo escanea
const codigo = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
const nuevo = () => ({ conn: null, h: 0, c: null, pulso: {}, t: 0, visto: false, cal: null, lista: false, est: '' });
// lo que cuenta el móvil sobre su cámara
const ESTADOS = ['espera', 'permiso', 'cargando', 'bloqueada', 'error', 'lista'];

export const Moviles = {
  peer: null, code: null, lados: [nuevo(), nuevo()], alCambiar: null, alGolpe: null,

  abrir() {
    this.cerrar(); this.code = codigo();
    return new Promise((bien, mal) => {
      const peer = this.peer = new window.Peer(PREFIJO + this.code, RED);
      const limite = setTimeout(() => mal(new Error('sin respuesta')), 15000);
      peer.on('open', () => { clearTimeout(limite); bien(); });
      peer.on('error', e => { clearTimeout(limite); mal(e); });
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
      peer.on('connection', c => this.entra(c));
    });
  },
  enlace(i) { return new URL('mando.html', location.href).href.split(/[?#]/)[0] + '#' + this.code + (i + 1); },
  entra(conn) {
    const i = conn.metadata?.j;
    if (i !== 0 && i !== 1) return conn.close();
    // ya ha escaneado, aunque todavía no se haya abierto el canal
    if (!this.enlazado(i)) { this.lados[i].visita = performance.now(); this.alCambiar?.(); }
    conn.on('open', () => {
      const viejo = this.lados[i].conn;
      // los móviles con la versión antigua solo se conectan cuando su cámara ya va
      const vieja = !(conn.metadata?.v >= 2);
      this.lados[i] = { ...nuevo(), conn, lista: vieja, est: vieja ? 'lista' : 'espera' };
      // el mismo QR abierto en otro sitio: manda el último, y al anterior se le dice que no insista
      if (viejo) { try { viejo.send({ t: 'fuera' }); } catch (e) {} setTimeout(() => viejo.close(), 400); }
      this.alCambiar?.();
    });
    conn.on('data', d => { if (this.lados[i].conn === conn) this.recibe(this.lados[i], d); });
    conn.on('close', () => { if (this.lados[i].conn === conn) { this.lados[i] = nuevo(); this.alCambiar?.(); } });
    conn.on('error', () => {});
  },
  recibe(L, d) {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'est' && ESTADOS.includes(d.s)) {
      L.est = d.s; L.lista = d.s === 'lista'; this.alCambiar?.();
    } else if (d.t === 'e' && Array.isArray(d.c)) {
      const t = performance.now(); let especial = false;
      L.h = d.h | 0; L.t = t; L.visto = !!d.v;
      L.x = Number.isFinite(d.x) ? Math.max(-3, Math.min(3, d.x)) : L.h & 1 ? -1.5 : L.h & 2 ? 1.5 : 0;
      const c = GOLPES.map((_, j) => d.c[j] | 0);
      if (L.c) GOLPES.forEach((k, j) => { if (c[j] > L.c[j]) { L.pulso[k] = t + PULSO; if (k === 'special') especial = true; } });
      L.c = c;
      if (especial) this.alGolpe?.();
    } else if (d.t === 'f' && L.foto) {
      // llega a trozos; solo se acepta un JPEG de tamaño razonable
      const n = d.n | 0, k = d.i | 0; if (n < 1 || n > 30 || k < 0 || k >= n || typeof d.s !== 'string' || d.s.length > 14000) return;
      L.foto.trozos[k] = d.s;
      if (Object.keys(L.foto.trozos).length === n) { const s = L.foto.trozos.join(''); if (/^[A-Za-z0-9+/=]+$/.test(s)) L.foto.bien('data:image/jpeg;base64,' + s); }
    } else if (d.t === 'cal') { L.cal = { p: Math.min(1, Math.max(0, +d.p || 0)), m: String(d.m).slice(0, 10) }; }
  },
  enlazado(i) { return !!this.lados[i].conn?.open; },
  conectado(i) { return this.enlazado(i) && this.lados[i].lista; },       // enlazado y con la cámara en marcha
  todos() { return this.conectado(0) && this.conectado(1); },
  enviar(m) { this.lados.forEach(L => { if (L.conn?.open) L.conn.send(m); }); },
  calibrar() { this.lados.forEach(L => { L.cal = null; }); this.enviar({ t: 'calibra' }); },
  acciones(i) {
    const L = this.lados[i], t = performance.now();
    if (!L.conn || t - L.t > CADUCA) return null;           // sin noticias: se sueltan los mandos
    const r = {};
    K.forEach((k, j) => { r[k] = GOLPES.includes(k) ? (L.pulso[k] || 0) > t : !!(L.h & (1 << j)); });
    return r;
  },
  // pide a cada móvil su foto del K.O.; espera 4 s como mucho y devuelve las que lleguen
  fotos() {
    return Promise.all([0, 1].map(i => new Promise(bien => {
      const L = this.lados[i]; if (!L.conn?.open) return bien(null);
      const limite = setTimeout(() => { L.foto = null; bien(null); }, 4000);
      L.foto = { trozos: [], bien: url => { clearTimeout(limite); L.foto = null; const im = new Image(); im.onload = () => bien(im); im.onerror = () => bien(null); im.src = url; } };
      L.conn.send({ t: 'foto' });
    }))).then(f => f.filter(Boolean));
  },
  posicion(i) { const L = this.lados[i]; return L.conn && L.visto && performance.now() - L.t < CADUCA ? L.x : null; },
  cerrar() { try { this.peer?.destroy(); } catch (e) {} this.peer = null; this.lados = [nuevo(), nuevo()]; this.alGolpe = this.alCambiar = null; },
};
