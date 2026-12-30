// REY DE LA PISTA: cada uno juega con su personaje, el que gana se queda y el que pierde va al final de la cola.
import { PERSONAJES } from '../config/roster.js';
import { byId, ESCENARIOS } from '../game/progress.js';
import { Marcador } from '../game/marcador.js';
import { mostrar } from '../game/foto.js';
import { portraitKey } from '../gfx/sprites.js';
import { Sound } from '../audio/sound.js';
import { Cam } from '../camara/juego.js';
import { txt, button, fadeTo, rays } from '../ui.js';

let P = { cola: [], lados: [], rey: null, racha: 0 };

export class Pista extends Phaser.Scene {
  constructor() { super('Pista'); }
  init(d) { this.d = d || {}; }
  create() {
    this.yendo = false; this.L = null;
    this.cameras.main.fadeIn(250);
    rays(this, 0x4a2a08, 0x1a0e04, 240, 120);
    Sound.music('title');
    if (this.d.gano == null) { this.orden = []; return this.elegir(); }
    // resultado del combate: el que pierde sale y entra el siguiente
    const g = this.d.gano, gana = P.lados[g], pierde = P.lados[1 - g];
    P.racha = P.rey === gana ? P.racha + 1 : 1; P.rey = gana;
    Marcador.sumar(gana, pierde, P.racha);
    P.cola.push(pierde); P.lados[1 - g] = P.cola.shift();
    this.entre();
  }
  capa() { this.L?.destroy(); return this.L = this.add.container(0, 0); }

  // ---------- quién juega ----------
  elegir() {
    const L = this.capa(), n = this.orden.length;
    L.add(txt(this, 240, 18, 'REY DE LA PISTA', 16, '#ffd23f'));
    L.add(txt(this, 240, 40, 'TOCAD LOS QUE JUGÁIS, EN ORDEN DE ENTRADA', 8, '#ffffff'));
    PERSONAJES.forEach((c, i) => {
      const x = 48 + (i % 7) * 64, y = 84 + Math.floor(i / 7) * 74, k = this.orden.indexOf(c.id);
      L.add(this.add.rectangle(x, y, 50, 50, k < 0 ? 0x140c1c : 0xffd23f));
      const im = this.add.image(x, y, portraitKey(this, c)).setDisplaySize(44, 44).setAlpha(k < 0 ? 0.55 : 1).setInteractive({ useHandCursor: true });
      im.on('pointerup', () => { Sound.init(); Sound.sfx('select'); if (k < 0) this.orden.push(c.id); else this.orden.splice(k, 1); this.elegir(); });
      L.add(im);
      if (k >= 0) L.add(txt(this, x + 18, y - 18, String(k + 1), 12, '#7bff8a'));
      const t = txt(this, x, y + 33, c.nombre, 8, k < 0 ? '#a08ac0' : '#ffffff'); t.setScale(Math.min(0.85, 60 / t.width)); L.add(t);
    });
    L.add(txt(this, 240, 212, 'A UNA RONDA · EL QUE GANA SE QUEDA · EL QUE PIERDE, A LA COLA', 8, '#ffcf8a').setScale(0.75));
    L.add(button(this, 60, 242, '◀ MENÚ', () => fadeTo(this, 'Title'), { w: 90, h: 24, color: 0x555577 }));
    L.add(button(this, 190, 242, 'MARCADOR', () => this.marcador(() => this.elegir()), { w: 120, h: 24, color: 0x3d7eff }));
    L.add(button(this, 360, 242, n < 2 ? 'FALTAN ' + (2 - n) : 'EMPEZAR (' + n + ')', () => {
      if (this.orden.length < 2) return Sound.sfx('block');
      P = { cola: this.orden.slice(2), lados: this.orden.slice(0, 2), rey: null, racha: 0 }; this.luchar();
    }, { w: 170, h: 28, color: n < 2 ? 0x444455 : 0x2ecc71 }));
  }

  // ---------- entre combates ----------
  entre() {
    const L = this.capa(), i = P.lados.indexOf(P.rey), rey = byId(P.rey), otro = byId(P.lados[1 - i]);
    const X = [82, 398], foto = this.d.postal;
    L.add(txt(this, 240, 16, 'REY DE LA PISTA', 12, '#ffd23f'));
    const ficha = (c, x, arriba, abajo, col) => {
      L.add(txt(this, x, 38, arriba, 8, col));
      L.add(this.add.rectangle(x, 90, 86, 86, col === '#ffd23f' ? 0xffd23f : 0x140c1c));
      L.add(this.add.image(x, 90, portraitKey(this, c)).setDisplaySize(80, 80));
      L.add(txt(this, x, 144, c.nombre, 12, '#ffffff'));
      const t = txt(this, x, 162, abajo, 8, col); t.setScale(Math.min(1, 150 / t.width)); L.add(t);
    };
    ficha(rey, X[i], 'SE QUEDA', P.racha === 1 ? '1 VICTORIA' : P.racha + ' SEGUIDAS', '#ffd23f');
    ficha(otro, X[1 - i], 'ENTRA', (Cam.moviles ? 'COGE EL MÓVIL DEL ' : 'PONTE EN EL LADO DEL ') + (2 - i) + 'P', '#7bff8a');
    if (foto) L.add(mostrar(this, foto, 240, 88, 150)); else L.add(txt(this, 240, 90, 'VS', 32, '#ffffff', { strokeThickness: 8 }));
    if (P.cola.length) {
      L.add(txt(this, 240, 182, 'EN LA COLA', 8, '#ffcf8a').setScale(0.75));
      const W = (P.cola.length - 1) * 24; P.cola.forEach((id, k) => L.add(this.add.image(240 - W / 2 + k * 24, 199, portraitKey(this, byId(id))).setDisplaySize(21, 21)));
    }
    L.add(button(this, 60, 246, 'ACABAR', () => this.marcador(() => fadeTo(this, 'Title')), { w: 90, h: 24, color: 0x555577 }));
    L.add(button(this, 240, 232, '¡SIGUIENTE!', () => this.luchar(), { w: 170, h: 28, color: 0x2ecc71 }));
    L.add(button(this, 420, 246, 'MARCADOR', () => this.marcador(() => this.entre()), { w: 90, h: 24, color: 0x3d7eff }));
    if (Cam.alCruz(this, () => { if (this.enMarcador) return; this.luchar(); }, false)) L.add(txt(this, 240, 256, 'O BRAZOS EN CRUZ', 8, '#ffd23f').setScale(0.85));
  }

  marcador(volver) {
    this.enMarcador = true;
    const L = this.capa(), T = Marcador.tabla();
    L.add(txt(this, 240, 18, 'MARCADOR DEL GRUPO', 12, '#ffd23f'));
    if (!T.length) L.add(txt(this, 240, 120, 'TODAVÍA NO HAY COMBATES', 8, '#ffffff'));
    T.slice(0, 14).forEach((f, i) => {
      const c = byId(f.id); if (!c) return;
      const x = i < 7 ? 14 : 246, y = 50 + (i % 7) * 25;
      L.add(this.add.rectangle(x + 110, y, 222, 22, i ? 0x140c1c : 0x6a4a08, 0.85));
      L.add(txt(this, x + 14, y + 1, i + 1 + '', 8, '#ffd23f'));
      L.add(this.add.image(x + 36, y, portraitKey(this, c)).setDisplaySize(20, 20));
      const n = txt(this, x + 52, y + 1, c.nombre, 8, '#ffffff', { ox: 0 }); n.setScale(Math.min(0.85, 72 / n.width)); L.add(n);
      L.add(txt(this, x + 216, y + 1, f.g + 'G ' + f.p + 'P · RACHA ' + f.r, 8, '#9ef0ff', { ox: 1 }).setScale(0.68));
    });
    L.add(txt(this, 240, 224, 'CUENTA LO QUE JUGÁIS EN REY DE LA PISTA, EN ESTE APARATO', 8, '#ffcf8a').setScale(0.7));
    L.add(button(this, 240, 248, 'VOLVER', () => { this.enMarcador = false; volver(); }, { w: 130, h: 24, color: 0x2ecc71 }));
    if (T.length) {
      let seguro = false;
      const b = button(this, 420, 248, 'BORRAR', () => { if (seguro) { Marcador.borrar(); return this.marcador(volver); } seguro = true; b.list[1].setText('¿SEGURO?'); }, { w: 90, h: 22, color: 0x7a3a4a }); L.add(b);
    }
  }

  luchar() {
    if (this.yendo) return; this.yendo = true; Sound.sfx('confirm');
    fadeTo(this, 'Versus', { mode: 'versus', amigo: true, pista: true, p1Id: P.lados[0], p2Id: P.lados[1], stage: Phaser.Math.Between(1, ESCENARIOS.length) });
  }
}
