// Selección de luchadores del modo VERSUS: tú eliges a los dos (el tuyo y el de la CPU)
//   1) tocas un retrato → se ve en grande (vista previa)
//   2) ¡ELEGIR! (o tocar otra vez el mismo retrato) → confirmado
//   3) cada lado tiene un botón CAMBIAR para volver a elegirlo cuando quieras
import { PERSONAJES } from '../config/roster.js';
import { PROTA, JEFE, JEFE_ES_EXTRA, Save, bossUnlocked, ESCENARIOS, DIFICULTADES } from '../game/progress.js';
import { portraitKey, ORIGIN_Y, hexNum, spriteK } from '../gfx/sprites.js';
import { drawStage } from '../gfx/stages.js';
import { Sound } from '../audio/sound.js';
import { txt, button, fadeTo, muteButton, rays } from '../ui.js';

const COLS = 8, CELL = 30, GAP = 3, GX = 240 - (COLS - 1) * (CELL + GAP) / 2, GY = 216;
const RANDOM = { id: '__random', nombre: 'ALEATORIO' };
const LOCKED = { id: '__locked', nombre: 'BLOQUEADO' };
const SIDE_X = [62, 418], SIDE_COL = [0x3d9bff, 0xff4f6d], SIDE_TXT = ['#3d9bff', '#ff4f6d'];

export class VersusSelect extends Phaser.Scene {
  constructor() { super('VersusSelect'); }
  init(data) { this.opts = data || {}; this.amigo = !!this.opts.amigo; }   // amigo: el rival es otra persona
  create() {
    this.going = false; this.kbArrows = null; this.optRow = 0;
    this.cameras.main.fadeIn(250);
    rays(this, 0x3a1030, 0x1a0818, 240, 120);
    Sound.music('title');
    const vs = Save.data.vs;

    this.slots = [...PERSONAJES];
    if (JEFE_ES_EXTRA) this.slots.push(bossUnlocked() ? JEFE : LOCKED);
    this.slots.push(RANDOM);
    const idxOf = (id, def) => { const i = this.slots.findIndex(c => c.id === id); return i >= 0 ? i : def; };
    this.cur = [idxOf(vs.p1, idxOf(PROTA.id, 0)), idxOf(vs.p2, 1)];
    this.pick = [null, null];
    this.stage = Math.min(vs.stage || 0, ESCENARIOS.length);
    this.dif = Math.min(vs.dif ?? 1, DIFICULTADES.length - 1);

    // rejilla
    this.grid = this.add.container(0, 0);
    const g = this.add.graphics(); this.grid.add(g);
    this.slots.forEach((c, i) => {
      const { x, y } = this.slotPos(i);
      g.fillStyle(0x000000, 0.6).fillRect(x - CELL / 2 + 2, y - CELL / 2 + 2, CELL, CELL);
      g.fillStyle(0x140c1c, 1).fillRect(x - CELL / 2 - 1, y - CELL / 2 - 1, CELL + 2, CELL + 2);
      if (c === RANDOM) { g.fillStyle(0x2a1f48, 1).fillRect(x - CELL / 2 + 1, y - CELL / 2 + 1, CELL - 2, CELL - 2); this.grid.add(txt(this, x, y + 1, '?', 16, '#ffd23f')); }
      else if (c === LOCKED) { g.fillStyle(0x200a10, 1).fillRect(x - CELL / 2 + 1, y - CELL / 2 + 1, CELL - 2, CELL - 2); this.lock(x, y); }
      else this.grid.add(this.add.image(x, y, portraitKey(this, c)).setDisplaySize(CELL - 2, CELL - 2));
      const z = this.add.zone(x, y, CELL + GAP, CELL + GAP).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => this.tapSlot(i));
    });
    this.cursorG = this.add.graphics().setDepth(5);

    // luchadores grandes a cada lado
    this.big = [0, 1].map(k => this.add.sprite(SIDE_X[k], 176, 'f_' + PROTA.id, 'idle0').setOrigin(0.5, ORIGIN_Y).setScale(2.1).setFlipX(!!k));
    this.names = [0, 1].map(k => txt(this, SIDE_X[k], 186, '', 8, '#ffffff'));
    this.okMark = [0, 1].map(k => txt(this, SIDE_X[k], 48, 'LISTO', 8, '#7bff8a').setScale(0.75).setVisible(false));
    [0, 1].forEach(k => txt(this, SIDE_X[k], 14, k ? (this.amigo ? '2P' : 'CPU') : '1P', 12, SIDE_TXT[k]));
    this.changeBtn = [0, 1].map(k => button(this, SIDE_X[k], 204, 'CAMBIAR', () => this.edit(k), { w: 84, h: 20, size: 8, color: SIDE_COL[k] }));
    let f = 0; this.time.addEvent({ delay: 380, loop: true, callback: () => { f ^= 1; this.big.forEach((b, k) => { if (b.frame && this.bigDef[k]) b.setFrame(this.pick[k] ? (f ? 'win1' : 'win0') : (f ? 'idle1' : 'idle0')); }); } });
    this.bigDef = [null, null];

    // panel central
    this.center = this.add.container(0, 0);
    button(this, 240, 14, '◀ MENÚ', () => fadeTo(this, 'Title'), { w: 74, h: 20, color: 0x555577 });
    muteButton(this, 462, 248);
    this.setPhase(0);
    this.keys();
  }

  slotPos(i) { return { x: GX + (i % COLS) * (CELL + GAP), y: GY + Math.floor(i / COLS) * (CELL + GAP) }; }

  lock(x, y) {
    const g = this.add.graphics(); this.grid.add(g);
    g.lineStyle(2, 0x8a6a7a, 1).strokeRect(x - 4, y - 7, 8, 7);
    g.fillStyle(0x8a6a7a, 1).fillRect(x - 6, y - 1, 12, 9);
    g.fillStyle(0x200a10, 1).fillRect(x - 1, y + 2, 2, 3);
  }

  defAt(i) { const c = this.slots[i]; return c === RANDOM || c === LOCKED ? null : c; }

  // tocar un retrato: vista previa; si ya estaba seleccionado, confirmar
  tapSlot(i) {
    Sound.init();
    if (this.slots[i] === LOCKED) { Sound.sfx('block'); this.toast('SE DESBLOQUEA AL PASARTE LA HISTORIA'); return; }
    if (this.phase === 2) { Sound.sfx('block'); this.toast('PULSA «CAMBIAR» EN 1P O EN ' + (this.amigo ? '2P' : 'CPU')); return; }
    const k = this.phase;
    if (this.cur[k] === i) return this.confirm();
    this.cur[k] = i; Sound.sfx('select');
    this.refresh();
  }

  confirm() {
    const k = this.phase;
    if (k > 1) return this.go();
    let i = this.cur[k];
    if (this.slots[i] === LOCKED) { Sound.sfx('block'); return; }
    if (this.slots[i] === RANDOM) {
      const pool = this.slots.map((c, j) => j).filter(j => this.defAt(j));
      i = pool[Math.floor(Math.random() * pool.length)];
      this.cur[k] = i;
    }
    this.pick[k] = this.defAt(i);
    Sound.sfx('confirm');
    this.showBig(k, this.pick[k], true);
    const s = this.big[k].scaleX;
    this.tweens.add({ targets: this.big[k], scaleX: s * 1.15, scaleY: s * 1.15, duration: 90, yoyo: true });
    this.cameras.main.flash(90, 255, 255, 255);
    this.setPhase(!this.pick[0] ? 0 : !this.pick[1] ? 1 : 2);
  }

  // volver a elegir un lado
  edit(k) {
    Sound.init(); Sound.sfx('select');
    this.pick[k] = null;
    this.setPhase(k);
  }

  showBig(k, c, won) {
    const b = this.big[k];
    this.bigDef[k] = c;
    if (c) { b.setTexture('f_' + c.id, won ? 'win0' : 'idle0').clearTint().setScale(2.1 * Math.min(1.1, c.escala || 1) * spriteK(c)); }
    else { b.setTexture('f_' + PROTA.id, 'idle0').setTintFill(0x2a1f48).setScale(2.1*spriteK(PROTA)); }
  }

  setPhase(p) {
    this.phase = p;
    this.center.removeAll(true);
    this.kbArrows = null;
    const C = (o) => { this.center.add(o); return o; };
    this.grid.setAlpha(p === 2 ? 0.45 : 1);
    if (p < 2) {
      C(txt(this, 240, 40, p === 0 ? (this.amigo ? 'ELIGE EL LUCHADOR DEL 1P' : 'ELIGE TU LUCHADOR') : this.amigo ? 'ELIGE EL LUCHADOR DEL 2P' : 'ELIGE AL RIVAL (CPU)', 8, SIDE_TXT[p]));
      this.infoBox = C(this.add.container(0, 0));
      C(button(this, 240, 180, '¡ELEGIR!', () => { Sound.init(); this.confirm(); }, { w: 130, h: 24, size: 12, color: SIDE_COL[p] }));
    } else {
      this.infoBox = null;
      const P2 = this.pick[1];
      C(txt(this, 240, 40, 'VS', 16, '#ffd23f', { strokeThickness: 5 }));
      // escenario (con miniatura)
      const st = this.stage > 0 ? ESCENARIOS[this.stage - 1] : P2.escenario;
      const key = 'stage_' + st.tema + '_' + st.nombre;
      drawStage(this, key, st);
      const gf = C(this.add.graphics()); gf.fillStyle(0x140c1c, 1).fillRect(186, 56, 108, 62);
      C(this.add.image(240, 87, key).setDisplaySize(104, 58));
      const sn = C(txt(this, 240, 126, this.stage > 0 ? st.nombre : 'DEL RIVAL: ' + st.nombre, 8, '#9ef0ff')); sn.setScale(Math.min(0.75, 190 / sn.width));
      this.arrows(C, 126, (d) => { this.stage = (this.stage + d + ESCENARIOS.length + 1) % (ESCENARIOS.length + 1); this.setPhase(2); });
      if (this.amigo) C(txt(this, 240, 148, '1P A LA IZQUIERDA · 2P A LA DERECHA', 8, '#7bff8a').setScale(0.7));
      else C(txt(this, 240, 148, 'CPU: ' + DIFICULTADES[this.dif].nombre, 8, ['#7bff8a', '#ffd23f', '#ff9f1a', '#ff4f6d'][this.dif]));
      if (!this.amigo) this.arrows(C, 148, (d) => { this.dif = (this.dif + d + DIFICULTADES.length) % DIFICULTADES.length; this.setPhase(2); });
      C(button(this, 240, 180, '¡A LUCHAR!', () => this.go(), { w: 150, h: 26, size: 12 }));
    }
    this.refresh();
  }

  arrows(C, y, fn) {
    [-1, 1].forEach(d => {
      C(txt(this, 240 + d * 108, y, d < 0 ? '◀' : '▶', 8, '#ffffff'));
      const z = C(this.add.zone(240 + d * 108, y, 34, 22).setInteractive({ useHandCursor: true }));
      z.on('pointerup', () => { Sound.init(); Sound.sfx('select'); fn(d); });
    });
    this.kbArrows = this.kbArrows || []; this.kbArrows.push(fn);
  }

  refresh() {
    // cursores: el lado que eliges parpadea; el ya elegido se queda fijo
    const g = this.cursorG; g.clear();
    [0, 1].forEach(k => {
      if (this.phase !== k && !this.pick[k]) return;
      const { x, y } = this.slotPos(this.cur[k]);
      const same = this.cur[0] === this.cur[1] && (this.pick[0] || this.phase === 0) && (this.pick[1] || this.phase === 1);
      const o = same ? (k ? 2 : -1) : 0;
      g.lineStyle(3, SIDE_COL[k], this.phase === k ? 1 : 0.7).strokeRect(x - CELL / 2 - 3 - o, y - CELL / 2 - 3 - o, CELL + 6 + o * 2, CELL + 6 + o * 2);
      g.fillStyle(SIDE_COL[k], 1).fillRect(x - CELL / 2 - 3 + (k ? CELL - 8 : 0), y - CELL / 2 - 10, 14, 7);
    });
    [0, 1].forEach(k => {
      const active = this.phase === k, has = !!this.pick[k];
      this.big[k].setVisible(active || has);
      this.names[k].setVisible(active || has);
      this.changeBtn[k].setVisible(has);
      this.okMark[k].setVisible(has);
      if (has) { this.names[k].setText(this.pick[k].nombre); }
    });
    // vista previa del que está bajo el cursor
    if (this.phase < 2) {
      const k = this.phase, c = this.defAt(this.cur[k]);
      this.showBig(k, c, false);
      this.names[k].setText(c ? c.nombre : this.slots[this.cur[k]].nombre);
      if (this.infoBox) {
        this.infoBox.removeAll(true);
        if (c) {
          const esp = c.especial;
          this.infoBox.add(txt(this, 240, 62, 'ESPECIAL', 8, '#a08ac0').setScale(0.75));
          const en = txt(this, 240, 76, esp.nombre, 8, esp.color); if (en.width > 200) en.setScale(200 / en.width); this.infoBox.add(en);
          if (c.especial2) { const e2 = txt(this, 240, 90, 'ABAJO+★ ' + c.especial2.nombre, 8, c.especial2.color); e2.setScale(Math.min(0.75, 200 / e2.width)); this.infoBox.add(e2); }
          const st = c.stats || {};
          [['VELOCIDAD', st.velocidad], ['FUERZA', st.fuerza], ['VIDA', st.vida]].forEach(([n, v], j) => {
            const y = 108 + j * 16;
            this.infoBox.add(txt(this, 150, y, n, 8, '#ffffff', { ox: 0 }).setScale(0.75));
            const bg = this.add.graphics(); const w = Math.round(Phaser.Math.Clamp(((v || 1) - 0.75) / 0.6, 0.08, 1) * 110);
            bg.fillStyle(0x140c1c, 1).fillRect(220, y - 4, 112, 8).fillStyle(hexNum(esp.color), 1).fillRect(221, y - 3, w, 6);
            this.infoBox.add(bg);
          });
          const ef = esp.efecto === 'invertir' ? 'INVIERTE LOS CONTROLES' : esp.efecto === 'aturdir' ? 'MAREA AL RIVAL' : esp.pasiva ? '¡PARADÓN! AL CUBRIRSE' : '';
          if (ef) this.infoBox.add(txt(this, 240, 160, ef, 8, '#9ef0ff').setScale(0.75));
        } else this.infoBox.add(txt(this, 240, 110, this.slots[this.cur[k]] === RANDOM ? '¿QUIÉN SERÁ?' : '', 8, '#ffd23f'));
      }
    }
  }

  go() {
    if (this.going || !this.pick[0] || !this.pick[1]) return; this.going = true;
    Sound.sfx('confirm');
    Object.assign(Save.data.vs, { p1: this.pick[0].id, p2: this.pick[1].id, stage: this.stage, dif: this.dif }); Save.save();
    fadeTo(this, 'Versus', { mode: 'versus', p1Id: this.pick[0].id, p2Id: this.pick[1].id, stage: this.stage, amigo: this.amigo, cpu: DIFICULTADES[this.dif].nivel });
  }

  toast(s) {
    if (this.toastT) this.toastT.destroy();
    const t = this.toastT = txt(this, 240, 200, s, 8, '#ff8a8a', { depth: 50 }).setScale(0.75);
    this.tweens.add({ targets: t, alpha: 0, delay: 1300, duration: 300, onComplete: () => t.destroy() });
  }

  keys() {
    const kb = this.input.keyboard; if (!kb) return;
    const move = (dx, dy) => {
      if (this.phase === 2) {
        if (dx && this.kbArrows) this.kbArrows[this.optRow % this.kbArrows.length]?.(dx);
        if (dy) { this.optRow = (this.optRow + 1) % 2; Sound.sfx('select'); }
        return;
      }
      const k = this.phase, n = this.slots.length;
      let i = this.cur[k];
      if (dx) i = (i + dx + n) % n;
      if (dy) { i += dy * COLS; if (i < 0 || i >= n) i = this.cur[k]; }
      this.cur[k] = i; Sound.sfx('select'); this.refresh();
    };
    kb.on('keydown-LEFT', () => move(-1, 0)); kb.on('keydown-RIGHT', () => move(1, 0));
    kb.on('keydown-UP', () => move(0, -1)); kb.on('keydown-DOWN', () => move(0, 1));
    kb.on('keydown-A', () => move(-1, 0)); kb.on('keydown-D', () => move(1, 0));
    const ok = () => { Sound.init(); this.confirm(); };
    this.time.delayedCall(200, () => { kb.on('keydown-ENTER', ok); kb.on('keydown-J', ok); });
    kb.on('keydown-K', () => { if (this.phase === 2) this.edit(1); else if (this.phase === 1) this.edit(0); else fadeTo(this, 'Title'); });
    kb.on('keydown-ESC', () => fadeTo(this, 'Title'));
  }
}
