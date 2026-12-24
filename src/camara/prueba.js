import { Camara, explicarError } from './Camara.js';
import { Calibrador, Gestos } from './Gestos.js';
const $ = s => document.querySelector(s);

const LISTA = [
  { n: 'ANDAR', d: 'Inclínate o da un paso a un lado', k: ['left', 'right'], v: v => Math.abs(v.lado || 0) },
  { n: 'PUÑO', d: 'En guardia, estira un solo brazo rápido', k: ['punch'], v: v => v.puno },
  { n: 'PATADA', d: 'Levanta una rodilla o una pierna', k: ['kick'], v: v => v.patada },
  { n: 'AGACHARSE', d: 'Flexiona las rodillas y baja', k: ['down'], v: v => v.agacharse },
  { n: 'SALTAR', d: 'Salta o sube los dos brazos', k: ['up'], v: v => v.saltar },
  { n: 'ESPECIAL', d: 'Abre los dos brazos en cruz y para un instante', k: ['special'], v: v => v.especial },
];
const ROTULO = { left: '◀ IZQUIERDA', right: 'DERECHA ▶', punch: '¡PUÑO!', kick: '¡PATADA!', down: 'AGACHADO', up: '¡SALTO!', special: '¡ESPECIAL!' };
const HUESOS = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];

for (const g of LISTA) {
  const li = document.createElement('li');
  li.innerHTML = `<span>0</span><b>${g.n}</b><small>${g.d}</small><i></i>`;
  $('#gestos').append(li);
  Object.assign(g, { li, num: li.querySelector('span'), bar: li.querySelector('i'), total: 0 });
}

const cam = new Camara($('#video')), lienzo = $('#lienzo'), g2 = lienzo.getContext('2d');
let fase = 'off', calib = new Calibrador(), gestos = null, antes = {}, rotulo = { txt: '', hasta: 0 }, fps = 0, ms = 0, ultimoT = 0, audio;

const guardada = parseFloat(leer('camara-sens'));
let sens = guardada >= 0.6 && guardada <= 1.6 ? guardada : 1;
function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
const rango = $('#sens input'), pintaSens = () => { $('#sens output').textContent = 'x' + sens.toFixed(1); };
rango.value = sens; pintaSens();
rango.oninput = () => { sens = +rango.value; pintaSens(); if (gestos) gestos.sensibilidad = sens; try { localStorage.setItem('camara-sens', sens); } catch (e) {} };

function pitido(f, dur = 0.12) {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = 'square'; o.frequency.value = f; g.gain.value = 0.06;
  o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
}

function calibrar() { if (fase === 'off') return; fase = 'calibrar'; calib.reiniciar(); gestos = null; limpiar(); }
function limpiar() { antes = {}; for (const g of LISTA) { g.li.classList.remove('on'); g.bar.style.width = 0; } }

$('#empezar').onclick = async () => {
  const b = $('#empezar'); b.disabled = true;
  $('#mensaje').className = ''; $('#mensaje').textContent = 'Acepta el permiso de la cámara. La primera carga tarda unos segundos…';
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    await cam.iniciar();
    cam.flujo?.getVideoTracks()[0].addEventListener('ended', () => apagar('Se ha desconectado la cámara.'));
    fase = 'calibrar'; calib.reiniciar(); $('#inicio').hidden = true;
    $('#calibrar').disabled = $('#parar').disabled = false;
    requestAnimationFrame(bucle);
  } catch (e) { console.error(e); cam.parar(); $('#mensaje').className = 'error'; $('#mensaje').textContent = explicarError(e); }
  b.disabled = false;
};
// Selfie o trasera (solo en móvil y tableta)
$('#cambiar').hidden = !matchMedia('(any-pointer: coarse)').matches;
$('#cambiar').onclick = () => {
  const encendida = fase !== 'off';
  if (encendida) apagar();
  cam.trasera = !cam.trasera;
  $('#video').classList.toggle('trasera', cam.trasera);
  $('#cambiar').textContent = cam.trasera ? 'CÁMARA: TRASERA' : 'CÁMARA: SELFIE';
  if (encendida) $('#empezar').click();
};
function apagar(txt = 'Cámara apagada.') {
  fase = 'off'; cam.parar(); limpiar(); g2.clearRect(0, 0, lienzo.width, lienzo.height);
  $('#grande').textContent = ''; $('#barra i').style.width = 0; $('#datos').textContent = '\u00a0';
  $('#mensaje').className = ''; $('#mensaje').textContent = txt; $('#inicio').hidden = false;
  $('#calibrar').disabled = $('#parar').disabled = true;
}
$('#parar').onclick = () => apagar();
$('#calibrar').onclick = calibrar;
$('#cero').onclick = () => LISTA.forEach(g => { g.total = 0; g.num.textContent = 0; });
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'c' && !e.ctrlKey && !e.metaKey) calibrar(); });

let segundo = 0;
function bucle() {
  if (fase === 'off') return;
  requestAnimationFrame(bucle);
  let f;
  try { f = cam.leer(); } catch (e) { console.error(e); return apagar('El detector ha fallado: ' + e.message); }
  if (!f) return;
  if (ultimoT) fps += (1000 / Math.max(1, f.t - ultimoT) - fps) * 0.1;
  ultimoT = f.t; ms += (f.ms - ms) * 0.1;
  $('#datos').textContent = `${Math.round(fps)} imágenes/s · ${Math.round(ms)} ms por imagen · ${cam.motor}`;
  dibujar(f.lm);

  if (fase === 'calibrar') {
    const r = calib.paso(f.lm, f.aspecto, f.t);
    $('#barra i').style.width = r.progreso * 100 + '%';
    $('#grande').textContent = r.motivo === 'fuera' ? 'ALÉJATE: QUE SE VEAN LAS RODILLAS' : r.motivo === 'depie' ? 'PONTE DE PIE, DE FRENTE' : 'QUIETO… ' + Math.max(1, Math.ceil(3 - r.progreso * 3));
    const s = Math.floor(r.progreso * 3); if (s > segundo && s < 3) pitido(520); segundo = s;
    if (r.resultado) { gestos = new Gestos(r.resultado, sens); fase = 'jugar'; pitido(1040, 0.35); rotulo = { txt: '¡A PELEAR!', hasta: f.t + 1200 }; $('#barra i').style.width = 0; }
    return;
  }

  const e = gestos.actualizar(f.lm, f.mundo, f.aspecto, f.t);
  for (const g of LISTA) {
    let on = false;
    for (const k of g.k) {
      on ||= e[k];
      if (e[k] && !antes[k]) { g.total++; g.num.textContent = g.total; rotulo = { txt: ROTULO[k], hasta: f.t + 600 }; }
    }
    g.li.classList.toggle('on', on);
    g.bar.style.width = Math.max(0, Math.min(1, g.v(gestos.valores) || 0)) * 100 + '%';
  }
  antes = e;
  const fijo = ['down', 'left', 'right'].find(k => e[k]);
  $('#grande').textContent = !f.lm ? 'NO TE VEO' : f.t < rotulo.hasta ? rotulo.txt : fijo ? ROTULO[fijo] : '';
}

function dibujar(lm) {
  const v = cam.video, W = v.videoWidth, H = v.videoHeight;
  if (lienzo.width !== W || lienzo.height !== H) { lienzo.width = W; lienzo.height = H; }
  g2.clearRect(0, 0, W, H);
  if (!lm) return;
  const P = i => [lm[i].x * W, lm[i].y * H], ok = i => (lm[i].visibility ?? 1) > 0.4;
  g2.lineWidth = W / 110; g2.lineCap = 'round'; g2.strokeStyle = '#3dd6ff';
  for (const [a, b] of HUESOS) if (ok(a) && ok(b)) { g2.beginPath(); g2.moveTo(...P(a)); g2.lineTo(...P(b)); g2.stroke(); }
  g2.fillStyle = '#ffd23f';
  for (const i of [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) if (ok(i)) { g2.beginPath(); g2.arc(...P(i), W / 90, 0, 7); g2.fill(); }
}
