// Página del móvil: mira a UN jugador y manda al ordenador sus acciones y una foto del K.O.
import { Cam } from './juego.js';
import { K, GOLPES } from '../net/Moviles.js';
import { encuadrar } from '../encuadre.js';

encuadrar();

const m = location.hash.match(/^#([0-9a-f]{24})([12])$/);
const j = m ? +m[2] - 1 : 0;
let conn = null, cuenta = GOLPES.map(() => 0), antes = {}, ultimoH = -1, ultimoT = 0, ultimoX = 0, listo = false;

Cam.montar(document.getElementById('cam'));
Cam.color = j;
const estado = (a, b) => Cam.texto((m ? 'JUGADOR ' + (j + 1) + ' · ' : '') + a, b);
const enviar = d => { if (conn?.open) conn.send(d); };

if (!m) { estado('FALTA EL CÓDIGO', 'Escanea el QR que sale en la pantalla del ordenador.'); Cam.ui.saltar.hidden = true; }
else estado('MÓVIL COMO CÁMARA', 'Apóyalo junto a la pantalla, mirando hacia ti. El vídeo no sale de este móvil: al ordenador solo van los golpes y una foto del K.O.');

Cam.ui.saltar.onclick = async () => {
  Cam.ui.saltar.hidden = true;
  if (!await Cam.encender(true)) { Cam.pantalla('grande'); Cam.ui.saltar.hidden = false; Cam.ui.saltar.textContent = 'REINTENTAR'; Cam.ui.saltar.onclick = () => location.reload(); return; }
  Cam.pantalla('grande'); Cam.ui.cambiar.hidden = false;
  conectar();
};

function conectar() {
  estado('CONECTANDO...', 'Buscando el ordenador.');
  const peer = new window.Peer({ debug: 0 });
  let hecho = false;
  const otra = () => { if (hecho) return; hecho = true; conn = null; listo = false; Cam.reposo(); Cam.pantalla('grande'); try { peer.destroy(); } catch (e) {} estado('SIN CONEXIÓN', 'Reintentando... Si no vuelve, escanea otra vez el QR.'); setTimeout(conectar, 2500); };
  const limite = setTimeout(otra, 15000);
  peer.on('open', () => {
    const c = peer.connect('mhfc-cam-' + m[1], { serialization: 'json', reliable: true, metadata: { j } });
    c.on('open', () => { clearTimeout(limite); conn = c; cuenta = GOLPES.map(() => 0); antes = {}; estado('CONECTADO', 'Elegid luchadores en el ordenador. Deja el móvil apoyado y ponte a unos 2 metros.'); });
    c.on('data', d => { if (d?.t === 'calibra') calibrar(); else if (d?.t === 'centro') Cam.recentrar(); else if (d?.t === 'foto') mandarFoto(); });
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
