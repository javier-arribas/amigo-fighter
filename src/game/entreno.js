// Entrenamiento con la cámara, antes del primer combate: cada jugador hace los cinco movimientos.
import { txt, button } from '../ui.js';
import { Sound } from '../audio/sound.js';

const TOPE = 14000;      // si un paso no sale en este tiempo, se sigue (nadie se queda atascado)
const PASOS = [
  { t: 'PASO ADELANTE', d: 'HACIA TU RIVAL', ok: (i, f) => i.held[f], dir: 1, ms: 180 },
  { t: 'PASO ATRÁS', d: 'AL OTRO LADO: ASÍ TE CUBRES', ok: (i, f) => i.held[f === 'right' ? 'left' : 'right'], dir: -1, ms: 180 },
  { t: 'PUÑETAZO', d: 'ESTIRA UN BRAZO, RÁPIDO', ok: i => i.pressed.punch },
  { t: 'PATADA', d: 'SUBE UNA PIERNA', ok: i => i.pressed.kick },
  { t: 'ESPECIAL', d: 'DE FRENTE Y BRAZOS EN CRUZ', ok: i => i.pressed.special },
];

// lados: [{ input: () => entrada, yo, rival, color, nombre }]
export function entrenar(scene, lados) {
  return new Promise(res => {
    const C = scene.add.container(0, 0).setDepth(910), dos = lados.length === 2;
    const fichas = lados.map((l, i) => {
      const x = dos ? (i ? 362 : 118) : 240, g = scene.add.graphics();
      const f = { l, x, g, n: 0, t: 0, bien: 0, brillo: 0,
        arriba: txt(scene, x, 72, '', 8, l.color), titulo: txt(scene, x, 90, '', 12, '#ffffff'), pista: txt(scene, x, 107, '', 8, '#9ef0ff') };
      C.add([g, f.arriba, f.titulo, f.pista]); return f;
    });
    let hecho = false;
    const acabar = () => {
      if (hecho) return; hecho = true;
      scene.events.off('update', paso); scene.input.keyboard?.off('keydown-ENTER', acabar);
      C.destroy(); res();
    };
    C.add(button(scene, 240, 148, 'SALTAR', acabar, { w: 84, h: 20, color: 0x555577 }));
    scene.input.keyboard?.on('keydown-ENTER', acabar);
    let fin = 0;
    const paso = (_, dt) => {
      if (scene.paused) return;
      for (const f of fichas) {
        const { l, x, g } = f, p = PASOS[f.n], alante = l.rival.x >= l.yo.x ? 'right' : 'left';
        f.brillo = Math.max(0, f.brillo - dt);
        if (p) {
          f.t += dt; f.bien = p.ok(l.input(), alante) ? f.bien + dt : 0;
          const logrado = f.bien > (p.ms || 0);
          if (logrado || f.t > TOPE) { f.n++; f.t = f.bien = 0; if (logrado) { f.brillo = 350; Sound.sfx('confirm'); } else Sound.sfx('select'); }
        }
        const q = PASOS[f.n], der = q?.dir && (q.dir > 0) === (alante === 'right');
        const s = q ? (q.dir && !der ? '◀ ' : '') + q.t + (q.dir && der ? ' ▶' : '') : '¡LISTO!';
        f.arriba.setText(l.nombre + ' · PRUEBA ' + Math.min(f.n + 1, 5) + ' DE 5');
        if (f.titulo.text !== s) f.titulo.setText(s.replace('Á', 'A'));
        f.pista.setText(q ? q.d : dos && fichas.some(o => PASOS[o.n]) ? 'ESPERA A TU RIVAL' : '');
        g.clear().fillStyle(f.brillo ? 0x1d8f4c : 0x140c1c, 0.92).fillRect(x - 114, 60, 228, 68).lineStyle(2, 0xffd23f, 1).strokeRect(x - 114, 60, 228, 68);
        PASOS.forEach((_, i) => g.fillStyle(i < f.n ? 0x7bff8a : i === f.n ? 0xffd23f : 0x4a3d66, 1).fillRect(x - 58 + i * 24, 118, 20, 5));
      }
      if (!fichas.some(f => PASOS[f.n]) && (fin += dt) > 900) acabar();
    };
    scene.events.on('update', paso);
    scene.events.once('shutdown', acabar);
  });
}
