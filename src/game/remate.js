// Remate final: animación a pantalla completa, distinta para cada personaje.
// acto = cómo ataca · obj = su objeto (textura item_<id>)
import { ORIGIN_Y, spriteK, hexNum, shade } from '../gfx/sprites.js';
import { Sound } from '../audio/sound.js';
import { txt } from '../ui.js';

export const DURA = 3000;
export const REMATES = {
  juanval:  { nombre: 'MACACO DESATADO', acto: 'corre' },
  arturo:   { nombre: 'QUEDA DETENIDO', acto: 'orbita' },
  wark:     { nombre: 'EMPACHO DE GLUTEN', acto: 'aplasta' },
  tadeo:    { nombre: 'RECETA FINAL', acto: 'lluvia' },
  fer:      { nombre: 'ÚLTIMA HORA', acto: 'dispara' },
  perico:   { nombre: 'FIN DE FIESTA', acto: 'orbita' },
  miguel:   { nombre: 'JUEGO, SET Y PARTIDO', acto: 'dispara' },
  fayos:    { nombre: 'PUESTO EN ÓRBITA', acto: 'cohete' },
  cardenas: { nombre: 'CHILENO BIEN DURO', acto: 'aplasta' },
  javi:     { nombre: 'A PAPÁ GORILA', acto: 'lluvia' },
  oscar:    { nombre: 'DESFILE MILITAR', acto: 'corre' },
  canals:   { nombre: 'POR TODA LA ESCUADRA', acto: 'cohete', obj: 'balon' },
  mateo:    { nombre: 'OBRA MAESTRA', acto: 'pinta' },
  diego:    { nombre: 'CASTIGO DIVINO', acto: 'rayo' },
  justo:    { nombre: 'APLASTADO, BOBO', acto: 'gigante' },
};

export function remate(scene, gana, pierde) {
  const def = gana.def, R = REMATES[def.id] || REMATES.juanval, col = hexNum(def.especial.color);
  const C = scene.add.container(0, 0).setDepth(930), T = (o) => scene.tweens.add(o), a = (ms, fn) => scene.time.delayedCall(ms, () => { if (C.active) fn(); });
  const mete = o => { C.add(o); return o; };
  mete(scene.add.rectangle(240, 135, 720, 330, hexNum(shade(def.especial.color, -0.8))));
  const rayos = mete(scene.add.graphics().setPosition(240, 150));
  for (let i = 0; i < 14; i++) { const p = i * Math.PI / 7; rayos.fillStyle(col, 0.22).fillTriangle(0, 0, 460 * Math.cos(p), 460 * Math.sin(p), 460 * Math.cos(p + 0.2), 460 * Math.sin(p + 0.2)); }
  T({ targets: rayos, angle: 90, duration: DURA });
  mete(scene.add.rectangle(240, 262, 720, 76, 0x05020c, 0.75));
  const esc = f => 2.1 * Math.min(1.2, f.def.escala || 1) * spriteK(f.def);
  const A = mete(scene.add.sprite(-120, 236, gana.texKey, 'pres0').setOrigin(0.5, ORIGIN_Y).setScale(esc(gana)));
  const B = mete(scene.add.sprite(350, 236, pierde.texKey, 'dizzy').setOrigin(0.5, ORIGIN_Y).setScale(esc(pierde)).setFlipX(true));
  T({ targets: A, x: 120, duration: 260, ease: 'Back.out' });
  mete(txt(scene, 240, 16, 'REMATE FINAL', 8, '#ffffff'));
  const n = mete(txt(scene, 240, 40, R.nombre, 20, shade(def.especial.color, 0.35), { strokeThickness: 6 })); const k = Math.min(1, 440 / n.width);
  n.setScale(k * 2.4).setAlpha(0); T({ targets: n, scale: k, alpha: 1, duration: 220, delay: 150, ease: 'Back.out' });
  Sound.sfx('special');

  const obj = 'item_' + (R.obj || def.id), hay = scene.textures.exists(obj);
  const cosa = (x, y, w) => mete(hay ? scene.add.image(x, y, obj).setDisplaySize(w, w) : scene.add.star(x, y, 5, w / 4, w / 2, col));
  const dedo = (fuerte) => {                      // un impacto sobre el rival
    B.setFrame('hit').setTintFill(0xffffff); a(60, () => B.clearTint());
    T({ targets: B, x: B.x + (fuerte ? 14 : 5), duration: 50, yoyo: true });
    const s = mete(scene.add.image(B.x + Phaser.Math.Between(-22, 22), Phaser.Math.Between(140, 215), 'spark').setScale(fuerte ? 1.6 : 0.9).setAngle(Math.random() * 90));
    T({ targets: s, alpha: 0, scale: s.scale * 1.6, duration: 200, onComplete: () => s.destroy() });
    scene.cameras.main.shake(fuerte ? 220 : 70, fuerte ? 0.016 : 0.006); Sound.sfx(fuerte ? 'heavy' : 'hit');
  };
  const G = 1950;      // golpe definitivo
  ({
    corre() { A.setFrame('punch'); for (let i = 0; i < 6; i++) a(550 + i * 220, () => { A.setFlipX(!!(i % 2)); A.x = i % 2 ? 580 : -100; A.setFrame(i % 2 ? 'kick' : 'punch'); T({ targets: A, x: i % 2 ? -100 : 580, duration: 200 }); a(100, () => dedo()); if (R.obj || def.id === 'oscar') { const o = cosa(i % 2 ? 580 : -100, 180, 40); T({ targets: o, x: i % 2 ? -100 : 580, angle: 360, duration: 210, onComplete: () => o.destroy() }); } }); a(1880, () => { A.setFlipX(false).setFrame('punch'); A.x = 60; T({ targets: A, x: 290, duration: 70 }); }); },
    orbita() { A.setFrame('special'); const os = [0, 1, 2, 3, 4, 5].map(i => ({ o: cosa(350, 170, 36), p: i * Math.PI / 3 })), e = { r: 130, g: 0 }; T({ targets: e, r: 8, g: 9, duration: 1350, delay: 550, ease: 'Cubic.in', onUpdate: () => os.forEach(({ o, p }) => { if (o.active) o.setPosition(350 + Math.cos(p + e.g) * e.r, 175 + Math.sin(p + e.g) * e.r * 0.6).setAngle(e.g * 60); }) }); [900, 1250, 1600].forEach(t => a(t, () => dedo())); a(G, () => os.forEach(({ o }) => o.destroy())); },
    aplasta() { A.setFrame('upper'); const o = cosa(350, -120, 150); T({ targets: o, y: 5, duration: 700, delay: 500, ease: 'Sine.out' }); T({ targets: o, y: 165, duration: 180, delay: G - 180, ease: 'Cubic.in' }); a(G + 60, () => T({ targets: o, y: 300, angle: 60, alpha: 0, duration: 400 })); },
    lluvia() { A.setFrame('special'); for (let i = 0; i < 16; i++) a(480 + i * 76, () => { const o = cosa(300 + Math.random() * 100, -30, 34); T({ targets: o, y: 180, angle: 300, duration: 230, onComplete: () => { o.destroy(); if (i % 2) dedo(); } }); }); },
    dispara() { for (let i = 0; i < 7; i++) a(500 + i * 190, () => { A.setFrame(i % 2 ? 'punch' : 'special'); const o = cosa(160, 165, 38); T({ targets: o, x: 345, y: 150 + (i % 3) * 22, angle: 540, duration: 150, onComplete: () => { o.destroy(); dedo(); } }); }); },
    cohete() { A.setFrame('kick'); const o = cosa(150, 215, 54); T({ targets: o, x: 340, angle: 360, duration: 260, delay: 520, onComplete: () => { dedo(true); T({ targets: [B, o], y: '-=360', angle: 720, duration: 700, ease: 'Cubic.out' }); } }); a(1500, () => { B.setAngle(180); o.destroy(); T({ targets: B, y: 236, duration: G - 1500, ease: 'Cubic.in', onComplete: () => B.setAngle(0) }); }); },
    pinta() { A.setFrame('special'); const cs = [0xff3c8e, 0x3dd6ff, 0xffd23f, 0x7bff8a, 0xb05cff]; for (let i = 0; i < 18; i++) a(480 + i * 78, () => { const m = mete(scene.add.circle(150, 160, 9, cs[i % 5])); T({ targets: m, x: 350 + Phaser.Math.Between(-48, 48), y: 180 + Phaser.Math.Between(-62, 50), scale: 1 + Math.random() * 1.8, duration: 160, onComplete: () => { if (i % 3 === 0) dedo(); } }); }); const o = cosa(150, 120, 46); T({ targets: o, angle: 20, duration: 120, yoyo: true, repeat: 10 }); },
    rayo() { A.setFrame('upper'); const o = cosa(120, 100, 44); T({ targets: o, y: 90, scale: o.scale * 1.3, duration: 300, yoyo: true, repeat: 2 }); [650, 950, 1250, 1550, 1850].forEach((t, i) => a(t, () => { const g = mete(scene.add.graphics()); for (const [w, c] of [[8, 0xffd23f], [3, 0xffffff]]) { g.lineStyle(w, c, 1).beginPath(); let y = -10; g.moveTo(350, y); while (y < 190) { y += 22; g.lineTo(350 + (Math.random() - 0.5) * 50, y); } g.strokePath(); } T({ targets: g, alpha: 0, duration: 240, onComplete: () => g.destroy() }); Sound.sfx('rayo'); dedo(i === 4); })); },
    gigante() { A.setFrame('win1'); T({ targets: A, scale: A.scaleX * 2.1, duration: 700, delay: 450, ease: 'Bounce.out' }); a(1250, () => { A.setFrame('jump'); T({ targets: A, y: -20, x: 230, duration: 350, ease: 'Cubic.out' }); }); a(1650, () => { A.setFrame('kick'); C.bringToTop(A); T({ targets: A, y: 220, x: 300, duration: G - 1650, ease: 'Cubic.in' }); }); a(G + 80, () => T({ targets: A, x: 130, y: 236, scale: esc(gana), duration: 300 })); },
  })[R.acto]();

  a(G, () => {
    dedo(true); Sound.sfx('boom'); scene.cameras.main.flash(200, 255, 255, 255);
    a(80, () => B.setFrame('hit')); T({ targets: B, x: 330, y: 228, angle: 84, duration: 320, ease: 'Bounce.out' });
    const t = mete(txt(scene, 240, 118, 'K.O.', 48, '#ff3b3b', { strokeThickness: 12 }).setScale(3).setAlpha(0));
    T({ targets: t, scale: 1, alpha: 1, duration: 180, ease: 'Back.out' }); Sound.sfx('ko');
  });
  a(G + 420, () => { scene.tweens.killTweensOf(A); A.setFlipX(false).setFrame('win0').setPosition(120, 236).setScale(esc(gana)); });
  a(DURA - 250, () => T({ targets: C, alpha: 0, duration: 240, onComplete: () => C.destroy() }));
}
