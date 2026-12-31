// Página del móvil: mira a UN jugador y manda al ordenador sus acciones y una foto del K.O.
import { Cam } from './juego.js';
import { K, GOLPES } from '../net/Moviles.js';
import { RED } from '../net/red.js';
import { encuadrar } from '../encuadre.js';

encuadrar();

const m = location.hash.match(/^#([0-9a-f]{24})([12])$/);
const j = m ? +m[2] - 1 : 0;
let conn = null, cuenta = GOLPES.map(() => 0), antes = {}, ultimoH = -1, ultimoT = 0, ultimoX = 0, listo = false;

Cam.montar(document.getElementById('cam'));
Cam.color = j;
const estado = (a, b) => Cam.texto((m ? 'JUGADOR ' + (j + 1) + ' · ' : '') + a, b);
const enviar = d => { if (conn?.open) conn.send(d); };

// ---------- cámara ----------
// El enlace con el ordenador se hace nada más abrir; la cámara va aparte y se le cuenta cómo va.
let camara = 'espera', enlace = 'Se conectará con el ordenador al encender la cámara.', ayuda = '', fallos = 0, reintenta = null;
const android = /Android/.test(navigator.userAgent);
const otraApp = /; wv\)|Version\/4\.0 Chrome|Instagram|FBAN|FBAV|WhatsApp|TikTok/.test(navigator.userAgent) || !navigator.mediaDevices?.getUserMedia;
Cam.alEstado = s => {
  const cortada = camara === 'lista' && s === 'espera';       // el sistema ha quitado la cámara
  camara = s; enviar({ t: 'est', s });
  // Hasta que no hay permiso de cámara, el navegador esconde la dirección del móvil en la wifi y algunos
  // Android no llegan al ordenador. Con el permiso recién dado se vuelve a intentar ya con la buena.
  if (s === 'cargando' && !conn) { fallos = 0; reintenta?.(); }
  if (cortada) setTimeout(() => { listo = false; Cam.pantalla('grande'); Cam.ui.cambiar.hidden = true; Cam.ui.saltar.hidden = false; pinta(); });
};

function pinta() {
  if (camara === 'espera') estado('MÓVIL COMO CÁMARA', (otraApp ? 'Lo has abierto dentro de otra aplicación y ahí la cámara no suele funcionar. ' + (android ? 'Pulsa ABRIR EN CHROME.' : 'Copia el enlace y ábrelo en Safari.') : 'Pulsa el botón y luego «Permitir». Apóyalo junto a la pantalla, mirando hacia ti.') + '\nEl vídeo no sale de este móvil: al ordenador solo van los golpes y una foto del K.O.\n' + (ayuda || enlace));
  else if (camara === 'lista' && !listo && Cam.modo === 'reposo') {
    if (conn?.open) estado('CONECTADO', 'Elegid luchadores en el ordenador. Deja el móvil apoyado y ponte a unos 2 metros.');
    else estado(ayuda ? 'SIN CONEXIÓN' : 'CONECTANDO...', ayuda || 'Buscando el ordenador.');
  }
}

function boton(caja, texto, fn, principal) {
  const b = document.createElement('button'); b.className = 'pasajero' + (principal ? ' principal' : ''); b.textContent = texto; b.onclick = () => fn(b); caja.append(b);
}
// los lectores de QR de algunos Android abren su propio navegador, que no puede pedir la cámara
Cam.extras = caja => {
  if (android) boton(caja, 'ABRIR EN CHROME', () => { location.href = 'intent://' + location.href.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end'; }, otraApp);
  boton(caja, 'COPIAR ENLACE', async b => { try { await navigator.clipboard.writeText(location.href); b.textContent = 'COPIADO'; } catch (e) { prompt('Copia este enlace:', location.href); } });
};

if (!m) { estado('FALTA EL CÓDIGO', 'Escanea el QR que sale en la pantalla del ordenador.'); Cam.ui.saltar.hidden = true; }
else { if (otraApp) Cam.extras(Cam.ui.caja.querySelector('.bot')); pinta(); conectar(); }

Cam.ui.saltar.onclick = async () => {
  Cam.ui.saltar.hidden = true;
  const ok = await Cam.encender(true);
  Cam.pantalla('grande');
  if (ok) { Cam.ui.cambiar.hidden = false; Cam.alEstado('lista'); }
  else { Cam.alEstado('espera'); Cam.ui.saltar.hidden = false; if (otraApp) Cam.extras(Cam.ui.caja.querySelector('.bot')); }
  pinta();
};

// ---------- enlace con el ordenador ----------
// para saber por qué no conecta: qué tipo de direcciones tiene cada lado, sin enseñar ninguna
function pistas(c) {
  const pc = c?.peerConnection; if (!pc) return 'sin canal';
  const tipos = d => [...new Set((d?.sdp.match(/a=candidate:.*/g) || []).map(l => /\.local/.test(l) ? 'oculta' : (l.match(/typ (\w+)/) || [])[1]))].join('+') || 'nada';
  return 'móvil ' + tipos(pc.localDescription) + ' · PC ' + tipos(pc.remoteDescription) + ' · ' + pc.iceConnectionState;
}
function conectar() {
  const peer = new window.Peer(RED);
  let hecho = false, servidor = false, canal = null;
  const otra = e => {
    if (hecho) return; hecho = true; clearTimeout(limite);
    const habia = !!conn, detalle = pistas(canal); conn = null; reintenta = null; listo = false;
    if (camara === 'lista') { Cam.reposo(); Cam.pantalla('grande'); }
    try { peer.destroy(); } catch (x) {}
    ayuda = e === 'ya' ? '' : e?.type === 'peer-unavailable' ? 'Ese código ya no vale. Escanea el QR que sale ahora en el ordenador.'
      : !servidor ? 'No hay internet en este móvil. Reintentando...'
      : habia ? 'Se ha cortado. Reintentando...'
      : camara !== 'cargando' && camara !== 'lista' ? ''        // sin cámara es normal: se reintenta al darle permiso
      : ++fallos < 2 ? 'Está tardando. Probando otra vez...'
      : 'El móvil no llega al ordenador. Si tienes una VPN o un bloqueador de anuncios en este móvil, apágalo. Mira que no esté en la wifi de invitados ni con datos móviles. Sigo probando...\nDetalle: ' + detalle;
    pinta(); setTimeout(conectar, e === 'ya' ? 50 : 2500);
  };
  const fuera = () => {
    hecho = true; clearTimeout(limite); conn = null; listo = false; Cam.apagar(); Cam.pantalla('grande'); try { peer.destroy(); } catch (x) {}
    setTimeout(() => { Cam.quitarBotones(); Cam.ui.cambiar.hidden = true; Cam.ui.saltar.hidden = false; Cam.ui.saltar.textContent = 'USAR ESTE'; Cam.ui.saltar.onclick = () => location.reload(); estado('ABIERTO EN OTRO SITIO', 'Este código se está usando en otra pestaña o en otro móvil.'); }, 50);
  };
  reintenta = () => otra('ya');
  const limite = setTimeout(otra, 12000);
  peer.on('open', () => {
    servidor = true;
    const c = canal = peer.connect('mhfc-cam-' + m[1], { serialization: 'json', reliable: true, metadata: { j, v: 2 } });
    c.on('open', () => { clearTimeout(limite); conn = c; ayuda = ''; enlace = 'Conectado con el ordenador.'; cuenta = GOLPES.map(() => 0); antes = {}; enviar({ t: 'est', s: camara }); pinta(); });
    c.on('data', d => { if (d?.t === 'calibra') { if (camara === 'lista') calibrar(); } else if (d?.t === 'centro') Cam.recentrar(); else if (d?.t === 'foto') mandarFoto(); else if (d?.t === 'fuera') fuera(); });
    c.on('close', otra);
  });
  peer.on('error', otra);
}

// a trozos, porque PeerJS no deja mandar mensajes grandes de una vez
let ultimaFoto = -1e9;
function mandarFoto() {
  if (!Cam.activa || performance.now() - ultimaFoto < 3000) return;
  ultimaFoto = performance.now();
  const s = Cam.foto(720).toDataURL('image/jpeg', 0.75).split(',')[1], n = Math.ceil(s.length / 12000);
  for (let i = 0; i < n && n <= 30; i++) enviar({ t: 'f', i, n, s: s.slice(i * 12000, (i + 1) * 12000) });
}

let vez = 0;
async function calibrar() {
  const mia = ++vez; listo = false;
  const ok = await Cam.preparar(1);
  if (mia !== vez) return;
  Cam.pantalla('grande'); listo = ok;
  if (ok) { enviar({ t: 'cal', p: 1, m: 'listo' }); estado('¡A PELEAR!', 'Mira la pantalla del ordenador.'); }
}

Cam.alProgreso = (p, motivo) => { const t = performance.now(); if (t - ultimoT > 150) { ultimoT = t; enviar({ t: 'cal', p: Math.min(p, 0.99), m: motivo }); } };
Cam.alFotograma = () => {
  if (!listo) return;
  const J = Cam.jugadores[0], r = J.raw; let h = 0, nuevo = false;
  K.forEach((k, i) => { if (r[k] && !GOLPES.includes(k)) h |= 1 << i; });
  GOLPES.forEach((k, i) => { if (r[k] && !antes[k]) { cuenta[i]++; nuevo = true; } antes[k] = r[k]; });
  const t = performance.now();
  const x = Math.round(J.gestos.posicion * 100) / 100;
  if (nuevo || h !== ultimoH || t - ultimoT > 200 || (Math.abs(x - ultimoX) > 0.08 && t - ultimoT > 45)) { ultimoH = h; ultimoT = t; ultimoX = x; enviar({ t: 'e', h, c: cuenta, v: J.visto, x }); }
};
