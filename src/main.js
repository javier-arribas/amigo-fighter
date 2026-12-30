import { Boot } from './scenes/Boot.js';
import { Title } from './scenes/Title.js';
import { Intro } from './scenes/Intro.js';
import { Mapa } from './scenes/Mapa.js';
import { VersusSelect } from './scenes/VersusSelect.js';
import { Opciones } from './scenes/Opciones.js';
import { Versus } from './scenes/Versus.js';
import { Fight } from './scenes/Fight.js';
import { Ending, Credits } from './scenes/Ending.js';
import { Online } from './scenes/Online.js';
import { Sala } from './scenes/Sala.js';
import { Cuadro } from './scenes/Cuadro.js';
import { Net } from './net/Net.js';
import { Gallery } from './scenes/Gallery.js';
import * as SPR from './gfx/sprites.js';
import { encuadrar } from './encuadre.js';
import { Cam } from './camara/juego.js';

async function start() {
  encuadrar(() => {
    const e = window.__game?.scale;
    if (e?.canvas) { e.getParentBounds(); e.refresh(); }      // refresh() solo usa la medida vieja: hay que releerla antes
    if (Cam.ui) Cam.colocar();
  });
  await document.fonts.load('8px "Press Start 2P"').catch(()=>{});
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: 1440, height: 810,
    pixelArt: false, antialias: true, roundPixels: false,
    backgroundColor: '#05020c',
    input: { activePointers: 4 },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [Boot, Title, Intro, Mapa, VersusSelect, Opciones, Versus, Fight, Ending, Credits, Online, Sala, Cuadro, Gallery].map(Scene => class extends Scene {
      // El mundo conserva las coordenadas originales. La cámara renderiza a 3x.
      create(...args) {
        this.cameras.main.setOrigin(0,0).setZoom(3);
        super.create(...args);
      }
    }),
  });
  window.__game = game; window.__net = Net; window.__sprites = SPR;   // para pruebas y herramientas
  Net.game = game;
}
start();

// ---------- que se sienta como una app ----------
const standalone = () => matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// pantalla completa y horizontal al primer toque (y otra vez si se sale)
function goFull(e) {
  if (e?.target?.closest?.('#cam, #elegir')) return;      // taparía el aviso del permiso de la cámara
  if (standalone() || document.fullscreenElement || document.webkitFullscreenElement) return;
  const el = document.documentElement;
  const req = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen ? el.webkitRequestFullscreen() : null;
  if (req && req.then) req.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {});
}
document.addEventListener('touchend', goFull, { passive: true });

// botón «INSTALAR APP» (Android/Chrome) y aviso para iPhone (Safari no deja instalar por código)
let deferred = null;
const bar = document.getElementById('install');
const msg = bar.querySelector('span'), btn = bar.querySelector('button'), close = bar.querySelector('.x');
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; installUI.refresh(); });
window.addEventListener('appinstalled', () => { deferred = null; installUI.hide(); });
btn.addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); try { await deferred.userChoice; } catch (e) {} deferred = null; installUI.hide(); });
close.addEventListener('click', () => { localStorage.setItem('af_noinstall', '1'); installUI.hide(); });
const installUI = {
  want: false,
  show() { this.want = true; this.refresh(); },
  hide() { this.want = false; bar.style.display = 'none'; },
  refresh() {
    if (!this.want || standalone() || localStorage.getItem('af_noinstall')) { bar.style.display = 'none'; return; }
    if (deferred) { msg.textContent = 'Instálalo y se abre como una app'; btn.style.display = ''; bar.style.display = 'flex'; }
    else if (isIOS) { msg.textContent = 'Para jugar a pantalla completa: Compartir  →  Añadir a pantalla de inicio'; btn.style.display = 'none'; bar.style.display = 'flex'; }
  },
};
window.__installUI = installUI;

// en localhost no: guardaría versiones viejas mientras se prueba
if ('serviceWorker' in navigator && location.hostname !== 'localhost' && (location.protocol === 'https:' || window.isSecureContext && location.protocol === 'http:')) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}

