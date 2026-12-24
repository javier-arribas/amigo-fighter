// Sala online: código + QR, lista de jugadores, elegir luchador, y el anfitrión empieza
import { PERSONAJES } from '../config/roster.js';
import { byId } from '../game/progress.js';
import { Net, MAX_JUGADORES } from '../net/Net.js';
import { goRoom, qrTexture, joinLink } from '../net/netui.js';
import { portraitKey, ORIGIN_Y, spriteK } from '../gfx/sprites.js';
import { Sound } from '../audio/sound.js';
import { txt, button, fadeTo, rays, camButton } from '../ui.js';

export class Sala extends Phaser.Scene {
  constructor() { super('Sala'); }
  create() {
    this.leaving = false;
    if (!Net.online || !Net.room) return this.scene.start('Online', { msg: 'NO ESTÁS EN NINGUNA SALA' });
    this.cameras.main.fadeIn(250);
    rays(this, 0x0f3a2a, 0x081a14, 240, 120);
    Sound.music('title');
    const R = Net.room;

    // código y QR
    txt(this, 120, 16, 'CÓDIGO DE SALA', 8, '#9ef0ff').setScale(0.75);
    txt(this, 120, 38, R.code, 24, '#ffd23f', { strokeThickness: 6 });
    const qk = qrTexture(this, 'qr_' + R.code, joinLink(R.code));
    if (qk) {
      const g = this.add.graphics(); g.fillStyle(0xffffff, 1).fillRect(392, 6, 80, 80);
      this.add.image(432, 46, qk).setDisplaySize(76, 76);
      txt(this, 432, 94, 'ESCANEA Y ENTRA', 8, '#ffffff').setScale(0.6);
    }

    camButton(this, 290, 38, { w: 124, h: 24 });     // cada uno enciende la suya
    this.list = this.add.container(0, 0);
    this.msg = txt(this, 240, 206, '', 8, '#7bff8a', { wrap: 460 }).setScale(0.85);
    this.bottom = this.add.container(0, 0);
    button(this, 36, 252, 'SALIR', () => this.salir(), { w: 60, h: 22, color: 0x555577 });

    Net.listen(this, 'room', (r) => this.onRoom(r));
    this.render(R);
    if (R.fase !== 'sala') goRoom(this, R);
  }

  onRoom(r) {
    if (this.leaving) return;
    if (r.fase !== 'sala') { this.leaving = true; this.closePicker(); return goRoom(this, r); }
    this.render(r);
  }

  render(R) {
    const L = this.list; L.removeAll(true);
    L.add(txt(this, 20, 62, 'JUGADORES ' + R.players.length + '/' + MAX_JUGADORES, 8, '#ffffff', { ox: 0 }).setScale(0.85));
    R.players.forEach((p, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = 20 + col * 180, y = 84 + row * 28;
      const def = p.char && byId(p.char);
      const g = this.add.graphics(); g.fillStyle(p.pid === Net.myPid ? 0x1f4a3a : 0x140c1c, 0.85).fillRect(x, y - 12, 170, 24); L.add(g);
      if (def) L.add(this.add.image(x + 12, y, portraitKey(this, def)).setDisplaySize(20, 20));
      else L.add(txt(this, x + 12, y, '?', 12, '#ffd23f'));
      L.add(txt(this, x + 28, y - 4, p.name + (p.pid === Net.myPid ? ' (TÚ)' : ''), 8, '#ffffff', { ox: 0 }).setScale(0.85));
      L.add(txt(this, x + 28, y + 6, (i === 0 ? 'ANFITRIÓN - ' : '') + (def ? def.nombre : 'ELIGIENDO...'), 8, i === 0 ? '#ffd23f' : '#9ef0ff', { ox: 0 }).setScale(0.6));
    });
    this.msg.setText(R.msg || (R.ultimo ? 'ÚLTIMO COMBATE: GANÓ ' + R.ultimo.ganador : ''));

    // botones de abajo
    const B = this.bottom; B.removeAll(true);
    const me = R.players.find(p => p.pid === Net.myPid);
    B.add(button(this, 108, 230, me && me.char ? 'CAMBIAR LUCHADOR' : 'ELEGIR LUCHADOR', () => this.openPicker(), { w: 140, h: 24, color: 0x3d7eff }));
    if (Net.isHost) {
      B.add(button(this, 256, 230, R.modo === 'torneo' ? 'MODO: TORNEO' : 'MODO: 1 VS 1', () => { Sound.sfx('select'); Net.setModo(R.modo === 'torneo' ? '1v1' : 'torneo'); }, { w: 140, h: 24, color: 0x8a5cff, size: 8 }));
      B.add(button(this, 400, 230, '¡EMPEZAR!', () => { Sound.sfx('confirm'); Net.empezar(); }, { w: 130, h: 24, color: 0x2ecc71 }));
      const hint = R.modo === '1v1' ? (R.players.length < 2 ? 'SOLO ESTÁS TÚ: JUGARÁS CONTRA LA CPU' : R.players[0].name + ' CONTRA ' + R.players[1].name + (R.players.length > 2 ? '; EL RESTO MIRA' : ''))
        : 'TORNEO DE ' + (R.players.length <= 4 ? 4 : 8) + ': LOS HUECOS LIBRES LOS LLENA LA CPU';
      B.add(txt(this, 300, 252, hint, 8, '#a08ac0', { wrap: 330 }).setScale(0.6));
    } else {
      const t = txt(this, 330, 230, 'ESPERANDO AL ANFITRIÓN...', 8, '#ffffff').setScale(0.85); B.add(t);
      this.tweens.add({ targets: t, alpha: 0.3, duration: 600, yoyo: true, repeat: -1 });
      B.add(txt(this, 330, 248, R.modo === 'torneo' ? 'MODO: TORNEO' : 'MODO: 1 CONTRA 1', 8, '#a08ac0').setScale(0.7));
    }
  }

  // rejilla para elegir luchador (se puede cambiar cuantas veces quieras)
  openPicker() {
    Sound.init(); Sound.sfx('select');
    this.closePicker();
    const C = this.picker = this.add.container(0, 0).setDepth(100);
    C.add(this.add.rectangle(240, 135, 480, 270, 0x05020c, 1).setInteractive());
    C.add(txt(this, 240, 18, 'ELIGE TU LUCHADOR', 12, '#3d9bff'));
    const list = [...PERSONAJES, null];
    const COLS = 8, CELL = 40, GX = 240 - (COLS - 1) * CELL / 2;
    const big = this.add.sprite(240, 244, 'f_' + PERSONAJES[0].id, 'idle0').setOrigin(0.5, ORIGIN_Y).setVisible(false);
    const name = txt(this, 240, 258, '', 8, '#ffffff');
    C.add([big, name]);
    let cur = null;
    list.forEach((c, i) => {
      const x = GX + (i % COLS) * CELL, y = 62 + Math.floor(i / COLS) * CELL;
      const g = this.add.graphics(); g.fillStyle(0x140c1c, 1).fillRect(x - 18, y - 18, 36, 36); C.add(g);
      if (c) C.add(this.add.image(x, y, portraitKey(this, c)).setDisplaySize(34, 34));
      else C.add(txt(this, x, y + 1, '?', 16, '#ffd23f'));
      const sel = this.add.graphics(); C.add(sel);
      const z = this.add.zone(x, y, CELL, CELL).setInteractive({ useHandCursor: true }); C.add(z);
      z.on('pointerup', () => {
        if (cur === i) return choose(c);          // segundo toque = elegir
        cur = i; Sound.sfx('select');
        C.list.filter(o => o.isSel).forEach(o => o.clear());
        sel.isSel = true; sel.lineStyle(3, 0x3d9bff, 1).strokeRect(x - 20, y - 20, 40, 40);
        if (c) { big.setTexture('f_' + c.id, 'pres0').setScale(1.3 * spriteK(c)).setVisible(true); name.setText(c.nombre + ': ' + c.especial.nombre); }
        else { big.setVisible(false); name.setText('ALEATORIO'); }
        okBtn.setVisible(true);
      });
    });
    const choose = (c) => {
      const id = c ? c.id : PERSONAJES[Math.floor(Math.random() * PERSONAJES.length)].id;
      Sound.sfx('confirm'); Net.pick(Net.myPid, id); this.closePicker();
    };
    const okBtn = button(this, 400, 200, '¡ELEGIR!', () => choose(list[cur]), { w: 110, h: 26, color: 0x3d9bff }); okBtn.setVisible(false); C.add(okBtn);
    C.add(button(this, 80, 200, 'CANCELAR', () => this.closePicker(), { w: 100, h: 22, color: 0x555577 }));
    let f = 0; this.pickT = this.time.addEvent({ delay: 380, loop: true, callback: () => { f ^= 1; if (big.visible) big.setFrame(f ? 'pres1' : 'pres0'); } });
  }
  closePicker() { if (this.picker) { this.picker.destroy(); this.picker = null; } if (this.pickT) { this.pickT.remove(); this.pickT = null; } }

  salir() {
    if (Net.isHost) Net.broadcast({ t: 'bye', msg: 'EL ANFITRIÓN HA CERRADO LA SALA' });
    this.leaving = true;
    setTimeout(() => Net.close(), 150);
    fadeTo(this, 'Title');
  }
}
