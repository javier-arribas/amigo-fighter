// Encuadre: mide lo que se VE de verdad (sin barras del navegador, muesca ni barra de gestos)
// y lo deja en variables CSS (--x --y --w --h). El juego y las pantallas de encima se ajustan a ellas.
// iOS avisa del giro antes de tener las medidas nuevas y Safari puede flotar encima de la página:
// por eso se usa visualViewport y se vuelve a medir varias veces.
const raiz = document.documentElement;
const sonda = document.createElement('div'); sonda.id = 'sonda'; document.body.append(sonda);
let ultimo = '', avisar = () => {};

export function medir() {
  const v = window.visualViewport;
  if (v && Math.abs(v.scale - 1) > 0.02) return;                       // ampliado con los dedos: no perseguirlo
  if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;   // teclado abierto: no encoger el juego
  if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
  const s = getComputedStyle(sonda), n = k => parseFloat(s[k]) || 0;
  const W = window.innerWidth, H = window.innerHeight;
  const vx = v ? v.offsetLeft : 0, vy = v ? v.offsetTop : 0, vw = v ? v.width : W, vh = v ? v.height : H;
  const x = Math.max(vx, n('paddingLeft')), y = Math.max(vy, n('paddingTop'));
  const w = Math.min(vx + vw, W - n('paddingRight')) - x, h = Math.min(vy + vh, H - n('paddingBottom')) - y;
  if (w < 50 || h < 50) return;
  const k = [x, y, w, h].map(a => Math.floor(a) + 'px'), t = k.join();
  if (t === ultimo) return;
  ultimo = t; ['--x', '--y', '--w', '--h'].forEach((c, i) => raiz.style.setProperty(c, k[i]));
  avisar();
}

export function encuadrar(fn) {
  if (fn) avisar = fn;
  const varias = () => [0, 60, 200, 450, 900, 1600].forEach(ms => setTimeout(medir, ms));
  for (const e of ['resize', 'orientationchange', 'pageshow', 'focusout']) window.addEventListener(e, varias);
  for (const e of ['fullscreenchange', 'webkitfullscreenchange', 'visibilitychange']) document.addEventListener(e, varias);
  window.visualViewport?.addEventListener('resize', varias);
  window.visualViewport?.addEventListener('scroll', medir);
  setInterval(medir, 1000);
  medir(); varias();
}
