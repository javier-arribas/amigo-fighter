// Foto del K.O.: se monta aquí, en este aparato, y solo se guarda si alguien pulsa el botón.
import { button } from '../ui.js';

const FUENTE = '"Press Start 2P"';
const limpio = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function postal(fotos, gana, pierde, extra = '') {
  const W = 1080, H = 760, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), aw = W - 60, ah = 560, n = fotos.length;
  g.fillStyle = '#fff6e0'; g.fillRect(0, 0, W, H);
  fotos.forEach((f, i) => {                       // recorta para llenar su hueco
    const w = (aw - (n - 1) * 10) / n, x = 30 + i * (w + 10), fw = f.width, fh = f.height, k = Math.max(w / fw, ah / fh);
    g.save(); g.beginPath(); g.rect(x, 30, w, ah); g.clip();
    g.drawImage(f, x + (w - fw * k) / 2, 30 + (ah - fh * k) / 2, fw * k, fh * k); g.restore();
  });
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const pon = (s, y, t, col, borde) => { g.font = t + 'px ' + FUENTE; while (g.measureText(s).width > W - 80) g.font = --t + 'px ' + FUENTE; if (borde) { g.lineWidth = borde; g.lineJoin = 'round'; g.strokeStyle = '#140c1c'; g.strokeText(s, W / 2, y); } g.fillStyle = col; g.fillText(s, W / 2, y); };
  pon('K.O.', 535, 84, '#ff3b3b', 18);
  pon(limpio(gana.toUpperCase() + ' HA TUMBADO A ' + pierde.toUpperCase()), 648, 34, '#140c1c');
  pon('MH FIGHT CLUB · ' + new Date().toLocaleDateString('es-ES') + (extra ? ' · ' + limpio(extra) : ''), 708, 20, '#a0305a');
  return c;
}

export async function guardar(c) {
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9)), nombre = 'ko-mh-fight-club-' + Date.now() + '.jpg';
  const f = new File([blob], nombre, { type: 'image/jpeg' });
  // en el móvil, la hoja de compartir permite guardarla en Fotos
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// la foto con su botón; devuelve los objetos para meterlos en un contenedor
export function mostrar(scene, c, x, y, w, alTocar) {
  if (scene.textures.exists('fotoko')) scene.textures.remove('fotoko');
  scene.textures.addCanvas('fotoko', c);
  const h = w * c.height / c.width, im = scene.add.image(x, y, 'fotoko').setDisplaySize(w, h).setAngle(-3);
  const s = im.scaleX; im.setScale(s * 1.8).setAlpha(0);
  scene.tweens.add({ targets: im, scale: s, alpha: 1, duration: 260, ease: 'Back.out' });
  const b = button(scene, x, y + h / 2 + 18, 'GUARDAR FOTO', () => guardar(c), { w: 124, h: 22, color: 0xe67e22 });
  if (alTocar) b.on('pointerdown', alTocar);
  return [im, b];
}
