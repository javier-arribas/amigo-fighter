// Cuadro del torneo online: eliminatorias, siguiente combate y campeón
import { byId } from '../game/progress.js';
import { Net } from '../net/Net.js';
import { goRoom } from '../net/netui.js';
import { portraitKey, ORIGIN_Y, spriteK } from '../gfx/sprites.js';
import { Sound } from '../audio/sound.js';
import { txt, button, fadeTo, rays } from '../ui.js';

export class Cuadro extends Phaser.Scene {
  constructor() { super('Cuadro'); }
  create() {
    this.leaving = false;
    if (!Net.online || !Net.room) return this.scene.start('Online', { msg: 'NO ESTÁS EN NINGUNA SALA' });
    this.cameras.main.fadeIn(250);
    rays(this, 0x3a2a0f, 0x1a1408, 240, 120);
    this.layer = this.add.container(0, 0);
    Net.listen(this, 'room', (r) => this.onRoom(r));
    this.onRoom(Net.room, true);
  }

  onRoom(r, first) {
    if (this.leaving) return;
    if (r.fase === 'combate' || r.fase === 'sala') { this.leaving = true; return goRoom(this, r); }
    if (!r.torneo) return;
    if (r.fase === 'fin') { if (this.shown !== 'fin') { this.shown = 'fin'; Sound.music('ending'); Sound.sfx('win'); } }
    else if (first) Sound.music('title');
    this.render(r);
  }

  render(R) {
    const L = this.layer; L.removeAll(true);
    if (this.auto) { this.auto.remove(); this.auto = null; }
    const T = R.torneo, nR = Math.log2(T.size);
    const fin = R.fase === 'fin';
    L.add(txt(this, 240, 14, fin ? '¡CAMPEÓN DEL TORNEO!' : 'TORNEO', 12, '#ffd23f'));

    // columnas del cuadro: ronda 0 a la izquierda, final a la derecha
    const colX = (ri) => 22 + ri * (fin ? 118 : 132);
    const H0 = 210 / T.size;
    const posY = (ri, k) => 40 + (k + 0.5) * H0 * Math.pow(2, ri);
    const g = this.add.graphics(); L.add(g);
    const entry = (slotIdx, x, y, state) => {
      const s = T.slots[slotIdx], def = byId(s.char);
      const out = state === 'out', next = state === 'next';
      g.fillStyle(next ? 0x3d2a6a : 0x140c1c, 0.9).fillRect(x, y - 9, 104, 18);
      if (next) g.lineStyle(2, 0xffd23f, 1).strokeRect(x, y - 9, 104, 18);
      const img = this.add.image(x + 9, y, portraitKey(this, def)).setDisplaySize(16, 16).setAlpha(out ? 0.35 : 1); L.add(img);
      const t = txt(this, x + 20, y, s.name, 8, out ? '#6a5a7a' : s.cpu ? '#9ef0ff' : '#ffffff', { ox: 0 }).setScale(0.7); L.add(t);
      if (s.cpu) L.add(txt(this, x + 100, y, 'CPU', 8, '#6a7a9a', { ox: 1 }).setScale(0.5));
    };
    let nextM = null;
    for (let ri = 0; ri < nR; ri++) {
      const ronda = T.rounds[ri] || [];
      const x = colX(ri);
      L.add(txt(this, x + 52, 30, Net.rondaNombre(ri), 8, '#a08ac0').setScale(0.6));
      for (let mi = 0; mi < T.size / Math.pow(2, ri + 1); mi++) {
        const m = ronda[mi];
        const ya = posY(ri, mi * 2), yb = posY(ri, mi * 2 + 1);
        g.lineStyle(1, 0x6a5a8a, 1).lineBetween(x + 104, ya, x + 112, ya).lineBetween(x + 104, yb, x + 112, yb).lineBetween(x + 112, ya, x + 112, yb).lineBetween(x + 112, (ya + yb) / 2, colX(ri + 1), (ya + yb) / 2);
        if (!m) continue;
        const isNext = !nextM && m.w == null && !fin;
        if (isNext) nextM = m;
        entry(m.a, x, ya, m.w == null ? (isNext ? 'next' : '') : m.w === m.a ? '' : 'out');
        entry(m.b, x, yb, m.w == null ? (isNext ? 'next' : '') : m.w === m.b ? '' : 'out');
      }
    }
    // campeón
    if (fin) {
      const s = T.slots[T.campeon], def = byId(s.char);
      const sp = this.add.sprite(420, 200, 'f_' + def.id, 'win0').setOrigin(0.5, ORIGIN_Y).setScale(2 * spriteK(def)); L.add(sp);
      let f = 0; this.auto = this.time.addEvent({ delay: 420, loop: true, callback: () => { f ^= 1; sp.setFrame(f ? 'win1' : 'win0'); } });
      L.add(txt(this, 420, 214, s.name, 12, '#ffd23f'));
      L.add(txt(this, 420, 230, s.cpu ? '(LA CPU...)' : '¡ENHORABUENA!', 8, '#ffffff').setScale(0.75));
      for (let i = 0; i < 30; i++) {
        const c = this.add.rectangle(-80 + Math.random() * 640, -10 - Math.random() * 200, 3, 5, [0xffd23f, 0xff4f6d, 0x3dd6ff, 0x7bff8a][i % 4]); L.add(c);
        this.tweens.add({ targets: c, y: 290, angle: 360, duration: 2500 + Math.random() * 2000, repeat: -1, delay: Math.random() * 1500 });
      }
    }
    L.add(txt(this, 240, 244, R.msg || '', 8, '#7bff8a').setScale(0.8));

    // botones
    if (Net.isHost) {
      if (fin) L.add(button(this, 240, 258, 'VOLVER A LA SALA', () => Net.volverASala(), { w: 160, h: 20, color: 0x2ecc71 }));
      else {
        let n = 8;
        const b = button(this, 240, 258, '¡AL COMBATE! (' + n + ')', () => go(), { w: 170, h: 20, color: 0xe94560 }); L.add(b);
        const go = () => { if (this.auto) { this.auto.remove(); this.auto = null; } Sound.sfx('confirm'); Net.siguiente(); };
        this.auto = this.time.addEvent({ delay: 1000, loop: true, callback: () => { n--; if (n <= 0) go(); else b.list[1].setText('¡AL COMBATE! (' + n + ')'); } });
      }
    } else L.add(txt(this, 240, 258, fin ? 'EL ANFITRIÓN VOLVERÁ A LA SALA' : 'EL ANFITRIÓN LANZA EL SIGUIENTE COMBATE', 8, '#a08ac0').setScale(0.7));
    L.add(button(this, 30, 258, 'SALIR', () => this.salir(), { w: 50, h: 18, color: 0x555577 }));
  }

  salir() {
    if (Net.isHost) Net.broadcast({ t: 'bye', msg: 'EL ANFITRIÓN HA CERRADO LA SALA' });
    this.leaving = true;
    setTimeout(() => Net.close(), 150);
    fadeTo(this, 'Title');
  }
}
