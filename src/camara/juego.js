// Cámara dentro del juego: se enciende o se apaga desde los menús y da a Controls.js
// las mismas acciones que el teclado. MediaPipe (25 MB) solo se descarga al encenderla.
import { Moviles } from '../net/Moviles.js';
import { V } from '../pantalla.js';
import { Calibrador, Gestos, cuerpoVisible } from './Gestos.js';
import { Camara, explicarError } from './Camara.js';     // MediaPipe no se descarga hasta encenderla


const COLOR = ['#3d9bff', '#ff4f6d'];
const HUESOS = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const centro = lm => (lm[11].x + lm[12].x + lm[23].x + lm[24].x) / 4;

// 'granted', 'denied' o 'prompt' (también si el navegador no lo dice)
async function estadoPermiso() { try { return (await Promise.race([navigator.permissions.query({ name: 'camera' }), new Promise((_, mal) => setTimeout(mal, 1500))])).state; } catch (e) { return 'prompt'; } }

function comoPermitir() {
  const u = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const app = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
  if (/Instagram|FBAN|FBAV|WhatsApp|TikTok|; wv\)/.test(u)) return 'Lo has abierto dentro de otra aplicación. Abre el enlace en ' + (ios ? 'Safari' : 'Chrome') + ' y vuelve a probar.';
  if (ios && /CriOS/.test(u)) return 'Ve a Ajustes del iPhone, Apps, Chrome y activa Cámara. Después pulsa REINTENTAR.';
  if (ios) return 'Ve a Ajustes del iPhone, Apps, Safari, Cámara y elige «Permitir» o «Preguntar». Después ' + (app ? 'cierra el juego del todo y vuelve a abrirlo.' : 'recarga la página y vuelve a probar.');
  if (/Android/.test(u)) return '1. Toca el icono que hay a la izquierda de la dirección, entra en Permisos y permite la Cámara.\n2. Si ahí no sale: Ajustes del móvil, Aplicaciones, ' + (/SamsungBrowser/.test(u) ? 'Internet de Samsung' : /Firefox/.test(u) ? 'Firefox' : 'Chrome') + ', Permisos, Cámara, Permitir.\n3. Vuelve aquí y pulsa REINTENTAR.';
  return 'Pulsa el icono que hay junto a la dirección de la página, permite la cámara y vuelve a probar.';
}

// MediaPipe a veces ve dos veces a la misma persona
function distintas(personas) {
  return personas.filter((p, i) => !personas.slice(0, i).some(q => {
    const ancho = Math.max(0.03, Math.abs(q.lm[11].x - q.lm[12].x));
    return Math.abs(centro(p.lm) - centro(q.lm)) < ancho * 0.6;
  }));
}

// Reparte las personas entre los jugadores según dónde estaban, para que no se intercambien.
export function repartir(personas, xs) {
  if (xs.length === 1) return [personas[0] || null];
  const d = (p, i) => Math.abs(centro(p.lm) - xs[i]);
  if (!personas.length) return [null, null];
  if (personas.length === 1) return d(personas[0], 0) <= d(personas[0], 1) ? [personas[0], null] : [null, personas[0]];
  const [a, b] = personas;
  return d(a, 0) + d(b, 1) <= d(a, 1) + d(b, 0) ? [a, b] : [b, a];
}

export const Cam = {
  activa: false,        // el usuario la ha encendido
  modo: 'reposo',       // reposo · calibrar · jugar
  jugadores: [],        // { gestos, x, raw, t, visto }
  moviles: false,       // las cámaras son dos móviles (net/Moviles.js)
  entrenado: false,     // ya se han practicado los movimientos desde que se encendió
  color: 0, alProgreso: null, alFotograma: null,
  alEstado: null, extras: null,       // la página del móvil: avisar al ordenador y añadir sus botones de ayuda
  cam: null, ui: null, fin: null, bucleOn: false, escucha: null,

  // ---------- encender y apagar ----------
  // conBoton: quien llama ya ha enseñado su propio botón (la página del móvil)
  async encender(conBoton = false) {
    if (this.moviles) this.apagar();
    if (this.activa) return true;
    this.montar(); this.pantalla('grande');
    this.ui.cambiar.hidden = this.ui.saltar.hidden = true;
    this.cam ||= new Camara(this.ui.video, { width: { ideal: 1280 }, height: { ideal: 720 } });
    this.cam.trasera = leer('camara-trasera') === '1';
    let permiso = await estadoPermiso();
    if (permiso === 'prompt' && !conBoton) {
      this.texto('VAMOS A USAR LA CÁMARA', 'Toca el botón y, cuando el móvil o el navegador pregunte, pulsa «Permitir». El vídeo no sale de este aparato.');
      if (await this.preguntar(['ACTIVAR CÁMARA', 'VOLVER'])) return this.salir();
    }
    for (;;) {
      // a pantalla completa el aviso del permiso puede quedar escondido
      if (permiso !== 'granted') { try { await (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); } catch (e) {} }
      this.texto(permiso === 'granted' ? 'ENCENDIENDO LA CÁMARA...' : 'PULSA «PERMITIR» EN EL AVISO', permiso === 'granted' ? '' : 'Lo pregunta el navegador, arriba o en el centro de la pantalla.');
      this.alEstado?.('permiso');
      let error = null, salta;
      const intento = this.arrancar(() => { clearTimeout(aviso); this.quitarBotones(); this.alEstado?.('cargando'); this.texto('CARGANDO EL RECONOCIMIENTO...', 'Permiso concedido. La primera vez descarga unos 20 MB y puede tardar hasta un minuto.'); })
        .then(() => 'ok', e => { error = e; return 'error'; });
      // si el aviso no sale, no se queda esperando para siempre
      const atasco = new Promise(r => { salta = r; });
      const aviso = setTimeout(async () => { this.texto('¿NO TE SALE EL AVISO?', comoPermitir()); salta(await this.preguntar(['REINTENTAR', 'VOLVER']) ? 'volver' : 'otra'); }, 7000);
      const r = await Promise.race([intento, atasco]);
      clearTimeout(aviso); this.quitarBotones();
      if (r === 'ok' && this.cam.activa) { this.activa = true; this.pantalla('oculta'); return true; }
      this.cam.parar();
      if (r === 'volver') return this.salir();
      if (r === 'error') {
        console.warn('Cámara:', error);
        const negado = error.name === 'NotAllowedError';
        this.alEstado?.(negado ? 'bloqueada' : 'error');
        this.texto(negado ? 'LA CÁMARA ESTÁ BLOQUEADA' : 'CÁMARA NO DISPONIBLE', negado ? comoPermitir() : explicarError(error));
        if (await this.preguntar(['REINTENTAR', 'VOLVER'])) return this.salir();
      }
      permiso = await estadoPermiso();
    }
  },
  salir() { this.cam?.parar(); this.pantalla('oculta'); return false; },
  // botones pasajeros en la pantalla de la cámara; devuelve el número del pulsado
  preguntar(rotulos) {
    this.quitarBotones();
    return new Promise(r => {
      const caja = this.ui.caja.querySelector('.bot');
      rotulos.forEach((t, i) => { const b = document.createElement('button'); b.className = 'pasajero' + (i ? '' : ' principal'); b.textContent = t; b.onclick = () => { this.quitarBotones(); r(i); }; caja.append(b); });
      this.extras?.(caja);
    });
  },
  quitarBotones() { this.ui.caja.querySelectorAll('.pasajero').forEach(b => b.remove()); },
  async arrancar(alPermiso) {
    await this.cam.iniciar(alPermiso);
    this.cam.flujo?.getVideoTracks()[0].addEventListener('ended', () => this.apagar());
  },
  apagar() {
    if (this.activa) this.alEstado?.('espera');
    this.activa = this.entrenado = false; this.cam?.parar(); this.reposo(); this.jugadores = [];
    if (this.moviles) { this.moviles = false; Moviles.cerrar(); }
  },
  async cambiar() {      // selfie <-> trasera
    this.cam.parar(); this.cam.trasera = !this.cam.trasera; guardar('camara-trasera', this.cam.trasera ? '1' : '0');
    try { await this.arrancar(); } catch (e) { console.error(e); return this.terminar(false); }
    this.calibs?.forEach(c => { c.reiniciar(); c.listo = null; });
  },

  // ---------- antes de cada combate ----------
  // Muestra la cámara en grande y calibra a uno o a dos. Resuelve true, o false si se salta.
  async preparar(n) {
    if (!this.activa) return false;
    if (this.moviles) return this.prepararMoviles();
    this.terminar(false);
    await this.cam.jugadores(n);
    this.calibs = Array.from({ length: n }, () => new Calibrador(n === 2 ? 2500 : 3000));
    this.n = n; this.modo = 'calibrar'; this.pantalla('grande');
    this.ui.cambiar.hidden = !matchMedia('(any-pointer: coarse)').matches;
    this.ui.saltar.hidden = !!this.alFotograma;       // en el móvil no hay nada que saltar
    this.ui.saltar.textContent = n === 2 ? 'SALIR' : 'JUGAR SIN CÁMARA';
    this.ui.saltar.onclick = () => this.terminar(false);
    this.arrancarBucle();
    return new Promise(res => { this.fin = res; });
  },
  terminar(ok) { const f = this.fin; this.fin = null; if (!f) return; this.pantalla(ok ? 'mini' : 'oculta'); this.modo = ok ? 'jugar' : 'reposo'; f(ok); },
  reposo() { this.terminar(false); this.escucha = null; this.modo = 'reposo'; this.pantalla('oculta'); },

  // vuelve a tomar como centro el sitio donde está ahora cada uno (entre rondas)
  recentrar() { if (this.moviles) Moviles.enviar({ t: 'centro' }); this.jugadores.forEach(j => j.gestos.recentrar()); },

  // acciones del jugador i, o null si no hay cámara o no se le ve
  acciones(i) {
    if (this.moviles) return this.modo === 'jugar' ? Moviles.acciones(i) : null;
    const j = this.jugadores[i];
    return this.modo === 'jugar' && j && performance.now() - j.t < 400 ? j.raw : null;
  },

  // sitio del jugador i para el indicador: 0 = centro, ±1 = empieza a andar; null si no se le ve
  posicion(i) {
    if (!this.activa || this.modo !== 'jugar') return null;
    if (this.moviles) return Moviles.posicion(i);
    const j = this.jugadores[i];
    return j?.visto ? j.gestos.posicion : null;
  },

  // fotos del momento (para el K.O.): una de esta cámara, o una de cada móvil. No se suben a ningún sitio.
  async fotos() {
    if (this.moviles) return Moviles.fotos();
    return this.activa ? [this.foto(900)] : [];
  },
  foto(ancho) {
    const v = this.ui.video, k = Math.min(1, ancho / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas');
    c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
    const g = c.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(v, 0, 0, c.width, c.height);
    return c;
  },

  // menús a distancia: cualquiera abre los brazos en cruz y se ejecuta fn (true si está disponible)
  alCruz(scene, fn, verse = true) {
    if (this.moviles) {
      if (!Moviles.todos()) return false;
      const desde = performance.now() + 1200;
      const mio = Moviles.alGolpe = () => { if (performance.now() > desde) { Moviles.alGolpe = null; fn(); } };
      scene.events.once('shutdown', () => { if (Moviles.alGolpe === mio) Moviles.alGolpe = null; });
      return true;
    }
    if (!this.activa || !this.jugadores.length) return false;
    const mia = this.escucha = { fn, desde: performance.now() + 1200 };
    this.modo = 'jugar'; this.pantalla(verse ? 'mini' : 'oculta'); this.arrancarBucle();
    scene.events.once('shutdown', () => { if (this.escucha === mia) this.reposo(); });
    return true;
  },

  // ---------- dos móviles ----------
  // Enseña un QR por jugador y espera a que entren los dos.
  async conectarMoviles() {
    if (this.moviles && Moviles.todos()) return true;
    this.apagar(); this.montar(); this.pantalla('grande');
    this.ui.cambiar.hidden = true;
    this.texto('PREPARANDO LOS CÓDIGOS...', '');
    let salir; const cancelado = new Promise(r => { salir = () => r(false); });
    this.ui.saltar.hidden = false; this.ui.saltar.textContent = 'VOLVER'; this.ui.saltar.onclick = salir;
    try { await Promise.race([Moviles.abrir(), cancelado.then(() => { throw new Error('cancelado'); })]); }
    catch (e) {
      Moviles.cerrar();
      if (e.message !== 'cancelado') { this.texto('NO SE HA PODIDO CONECTAR', 'Hace falta internet. Vuelve a intentarlo.'); await cancelado; }
      this.pantalla('oculta'); return false;
    }
    const aviso = ['localhost', '127.0.0.1'].includes(location.hostname)
      ? 'OJO: el juego está abierto en local y los móviles no pueden entrar. Ábrelo desde su dirección https.'
      : 'Cada jugador escanea el suyo con la cámara del móvil.';
    this.texto('UN MÓVIL POR JUGADOR', aviso);
    this.ui.qr.replaceChildren(...[0, 1].map(i => this.tarjetaQR(i))); this.ui.qr.hidden = false;
    const ok = await Promise.race([cancelado, new Promise(r => {
      Moviles.alCambiar = () => { this.ui.qr.querySelectorAll('div').forEach((d, i) => { d.classList.toggle('ok', Moviles.conectado(i)); d.querySelector('em').textContent = this.pasoMovil(i); }); if (Moviles.todos()) setTimeout(() => { if (Moviles.todos()) r(true); }, 700); };
    })]);
    Moviles.alCambiar = null; this.ui.qr.hidden = true; this.pantalla('oculta');
    if (!ok) { Moviles.cerrar(); return false; }
    this.moviles = this.activa = true;
    return true;
  },
  // qué le falta a cada móvil, para verlo desde el ordenador
  pasoMovil(i) {
    if (!Moviles.enlazado(i)) return Moviles.lados[i].visita ? 'MÓVIL ENCONTRADO: ENCIENDE SU CÁMARA' : 'ESCANÉAME';
    return { espera: 'PULSA «ENCENDER CÁMARA» EN EL MÓVIL', permiso: 'PULSA «PERMITIR» EN EL MÓVIL', cargando: 'CARGANDO...', bloqueada: 'CÁMARA BLOQUEADA: MIRA EL MÓVIL', error: 'LA CÁMARA FALLA: MIRA EL MÓVIL', lista: 'LISTO' }[Moviles.lados[i].est];
  },
  tarjetaQR(i) {
    const d = document.createElement('div'), c = document.createElement('canvas'), n = document.createElement('span');
    const qr = window.qrcode(0, 'M'); qr.addData(Moviles.enlace(i)); qr.make();
    const N = qr.getModuleCount(), q = 4, e = 6; c.width = c.height = (N + q * 2) * e;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (qr.isDark(y, x)) g.fillRect((x + q) * e, (y + q) * e, e, e);
    n.textContent = 'JUGADOR ' + (i + 1); n.style.color = COLOR[i]; const s = document.createElement('em'); s.textContent = this.pasoMovil(i); d.append(n, c, s); d.dataset.enlace = Moviles.enlace(i);
    return d;
  },
  // cada móvil calibra a su jugador; aquí se ve cómo van, porque los dos miran esta pantalla
  prepararMoviles() {
    this.terminar(false); this.modo = 'calibrar'; this.pantalla('grande'); this.ui.cambiar.hidden = true;
    this.ui.saltar.hidden = false; this.ui.saltar.textContent = 'SALIR'; this.ui.saltar.onclick = () => this.terminar(false);
    Moviles.calibrar();
    const FRASE = { fuera: 'ALÉJATE, QUE SE TE VEA ENTERO', depie: 'PONTE DE PIE', quieto: 'EN GUARDIA Y QUIETO: ESE ES TU CENTRO', listo: '¡LISTO!' };
    let pedido = [true, true];
    const iv = setInterval(() => {
      if (this.modo !== 'calibrar') return clearInterval(iv);
      const L = Moviles.lados, linea = i => (i + 1) + 'P: ' + (!Moviles.conectado(i) ? 'MÓVIL DESCONECTADO' : FRASE[L[i].cal?.m] || 'PONTE DELANTE DE TU MÓVIL');
      // un móvil que se ha reconectado empieza de cero
      [0, 1].forEach(i => { if (!Moviles.conectado(i)) pedido[i] = false; else if (!pedido[i]) { pedido[i] = true; L[i].conn.send({ t: 'calibra' }); } });
      this.texto(linea(0) + '\n' + linea(1), 'Un paso hacia el rival: avanzas. Un paso al otro lado: retrocedes y te cubres. En tu centro: quieto.');
      this.ui.barra.style.width = Math.min(...L.map(l => l.cal?.p || 0)) * 100 + '%';
      if (L.every((l, i) => Moviles.conectado(i) && l.cal?.m === 'listo')) { clearInterval(iv); this.terminar(true); this.pantalla('oculta'); }
    }, 100);
    return new Promise(res => { this.fin = res; });
  },

  // ---------- bucle ----------
  arrancarBucle() { if (!this.bucleOn) { this.bucleOn = true; requestAnimationFrame(() => this.bucle()); } },
  bucle() {
    if (this.modo === 'reposo' || !this.activa) { this.bucleOn = false; return; }
    requestAnimationFrame(() => this.bucle());
    let f;
    try { f = this.cam.leer(); } catch (e) { console.error(e); return this.apagar(); }
    if (!f) return;
    const personas = distintas(f.personas);
    if (this.modo === 'calibrar') this.calibrar(personas, f);
    else {
      const quien = repartir(personas, this.jugadores.map(j => j.x));
      this.jugadores.forEach((j, i) => {
        const p = quien[i], antes = j.raw?.special;
        if (p) j.x = centro(p.lm);
        j.visto = !!p; j.t = f.t; j.lm = p?.lm;
        j.raw = j.gestos.actualizar(p?.lm, p?.mundo, f.aspecto, f.t);
        if (j.raw.special && !antes && this.escucha && f.t > this.escucha.desde) { const { fn } = this.escucha; this.escucha = null; fn(); }
      });
      this.alFotograma?.();
      this.dibujar(this.jugadores.map(j => j.lm), this.jugadores.map(j => j.gestos.bordes(f.aspecto)));
      this.ui.caja.classList.toggle('perdido', this.jugadores.some(j => !j.visto));
    }
    this.colocar();
  },
  calibrar(personas, f) {
    const n = this.n, gente = personas.sort((a, b) => centro(a.lm) - centro(b.lm));   // 1P a la izquierda de la pantalla
    this.dibujar(gente.map(p => p.lm));
    if (gente.length < n || !gente.slice(0, n).every(p => cuerpoVisible(p.lm))) {
      this.calibs.forEach(c => { c.reiniciar(); c.listo = null; });
      this.ui.barra.style.width = 0; this.alProgreso?.(0, 'fuera');
      return this.texto(n === 2 ? 'QUE SE OS VEA A LOS DOS' : 'ALÉJATE UN POCO', n === 2 ? 'Uno al lado del otro, de la cabeza a las rodillas y sin taparos.' : 'Que se te vea de la cabeza a las rodillas.');
    }
    let min = 1, motivo = 'quieto';
    this.calibs.forEach((c, i) => {
      if (c.listo) return;
      const r = c.paso(gente[i].lm, f.aspecto, f.t);
      if (r.resultado) c.listo = r.resultado;
      if (r.motivo === 'depie') motivo = 'depie';
      min = Math.min(min, r.progreso);
    });
    this.ui.barra.style.width = min * 100 + '%'; this.alProgreso?.(min, motivo);
    this.texto(motivo === 'depie' ? 'PONTE DE PIE' : 'EN GUARDIA Y QUIETO' + (n === 2 ? 'S' : ''), n === 2 ? 'Ese será vuestro centro. Un paso hacia el rival: avanzar. Al otro lado: retroceder y cubrirse.' : 'Ese será tu centro. Un paso hacia el rival: avanzar. Al otro lado: retroceder y cubrirte.');
    if (this.calibs.every(c => c.listo)) {
      const sens = Math.min(1.6, Math.max(0.6, parseFloat(leer('camara-sens')) || 1));
      this.jugadores = this.calibs.map((c, i) => ({ gestos: new Gestos(c.listo, sens), x: centro(gente[i].lm), raw: null, t: 0, visto: true }));
      this.terminar(true);
    }
  },

  // ---------- pantalla ----------
  montar(caja) {
    if (this.ui) return;
    if (!caja) {
    caja = document.createElement('div'); caja.id = 'cam'; caja.className = 'oculta';
    caja.innerHTML = '<video playsinline muted></video><canvas></canvas><div class="qr" hidden></div><div class="txt"><b></b><p></p><div class="bot"><button class="cambiar">CAMBIAR CÁMARA</button><button class="saltar"></button></div></div><i></i>';
    document.body.append(caja);
    }
    const $ = s => caja.querySelector(s);
    this.ui = { caja, video: $('video'), lienzo: $('canvas'), qr: $('.qr'), titulo: $('b'), detalle: $('p'), cambiar: $('.cambiar'), saltar: $('.saltar'), barra: $('i') };
    this.ui.cambiar.onclick = () => this.cambiar();
  },
  pantalla(cual) { if (this.ui) { this.ui.caja.className = cual; this.ui.barra.style.width = 0; if (cual !== 'mini') this.ui.caja.removeAttribute('style'); else this.colocar(); } },
  texto(a, b) { if (this.ui.titulo.textContent !== a) this.ui.titulo.textContent = a; if (this.ui.detalle.textContent !== b) this.ui.detalle.textContent = b; },
  // en pequeño: en el suelo durante el combate y arriba en los menús, para no tapar nada
  colocar() {
    if (!this.ui.caja.classList.contains('mini')) return;
    const juego = document.querySelector('#game canvas'); if (!juego) return;      // en la página del móvil no hay juego
    const r = juego.getBoundingClientRect(), w = r.width / V.w * 62, v = this.ui.video;
    const h = w * (v.videoHeight || 9) / (v.videoWidth || 16);
    Object.assign(this.ui.caja.style, { left: r.left + (r.width - w) / 2 + 'px', top: (this.escucha ? r.top + r.height * 0.015 : r.bottom - h - r.height * 0.008) + 'px', width: w + 'px', height: h + 'px' });
  },
  dibujar(cuerpos, zonas = []) {
    const c = this.ui.lienzo, v = this.ui.video, g = c.getContext('2d');
    if (c.width !== v.videoWidth || c.height !== v.videoHeight) { c.width = v.videoWidth; c.height = v.videoHeight; }
    const W = c.width, H = c.height; g.clearRect(0, 0, W, H);
    g.lineCap = 'round'; g.lineWidth = W / (this.ui.caja.className.includes('mini') ? 50 : 130);
    // bordes de la zona quieta de cada uno
    zonas.forEach((z, i) => { g.fillStyle = COLOR[i + this.color]; z.forEach(x => g.fillRect(x * W - W / 300, 0, W / 150, H)); });
    cuerpos.forEach((lm, i) => {
      if (!lm) return;
      g.strokeStyle = COLOR[i + this.color] || '#fff';
      for (const [a, b] of HUESOS) {
        if ((lm[a].visibility ?? 1) < 0.4 || (lm[b].visibility ?? 1) < 0.4) continue;
        g.beginPath(); g.moveTo(lm[a].x * W, lm[a].y * H); g.lineTo(lm[b].x * W, lm[b].y * H); g.stroke();
      }
    });
  },
};
