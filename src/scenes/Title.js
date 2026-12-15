import { JUEGO } from '../config/roster.js';
import { PROTA, Save, LADDER, storyInProgress } from '../game/progress.js';
import { ORIGIN_Y, spriteK } from '../gfx/sprites.js';
import { Sound } from '../audio/sound.js';
import { txt, button, fadeTo, muteButton, rays } from '../ui.js';

export class Title extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    this.cameras.main.fadeIn(300);
    rays(this, 0x3a0f5c, 0x1c0838, 240, 100);
    const floor = this.add.graphics();
    floor.fillStyle(0x0d0420, 1).fillRect(0, 200, 480, 70);
    floor.fillStyle(0xff3c8e, 1).fillRect(0, 200, 480, 2);
    for (let i = 0; i < 8; i++) floor.fillStyle(0xff3c8e, 0.25 - i * 0.025).fillRect(0, 206 + i * i * 1.2, 480, 1);

    // cara a cara: Juanval solo contra todos los demás (el jefe final no sale: es secreto)
    const left = this.add.sprite(64, 222, 'f_' + PROTA.id, 'idle0').setOrigin(0.5, ORIGIN_Y).setScale(2.6 * (PROTA.escala || 1) * spriteK(PROTA));
    const glow = this.add.graphics().setDepth(-1);
    glow.fillStyle(0xffd23f, 0.12).fillCircle(64, 150, 70);
    txt(this, 64, 236, PROTA.nombre, 12, '#ffd23f', { strokeThickness: 5 });
    const rivals = LADDER.filter(s => !s.boss).map(s => s.def);
    const rows = [rivals.slice(0, 5), rivals.slice(5, 9), rivals.slice(9)];
    const crowd = [];
    rows.forEach((row, r) => {
      const y = 150 + r * 50, slot = 178 / 5, x0 = 389 - (row.length - 1) * slot / 2 + (r === 1 ? 0 : 0);
      row.forEach((def, i) => {
        const x = x0 + i * slot;
        const sp = this.add.sprite(x, y, 'f_' + def.id, 'idle0').setOrigin(0.5, ORIGIN_Y).setScale(0.82 * Math.min(1.15, def.escala || 1) * spriteK(def)).setFlipX(true).setAlpha(0);
        const nm = txt(this, x, y + 5, def.nombre, 8, '#ffffff', { strokeThickness: 3 }).setScale(def.nombre.length > 7 ? 0.42 : 0.55).setAlpha(0);
        this.tweens.add({ targets: [sp, nm], alpha: 1, duration: 250, delay: 200 + (r * 5 + i) * 60 });
        crowd.push(sp);
      });
    });
    let t = 0;
    this.time.addEvent({ delay: 320, loop: true, callback: () => {
      t ^= 1; left.setFrame(t ? 'pres1' : 'pres0');
      crowd.forEach((c, i) => c.setFrame((t + i) % 2 ? 'pres1' : 'pres0'));
    } });
    this.vs = txt(this, 200, 170, 'VS', 24, '#ff4f6d', { strokeThickness: 6 });
    this.tweens.add({ targets: this.vs, scale: { from: 0.9, to: 1.1 }, duration: 400, yoyo: true, repeat: -1 });

    // título
    const words = JUEGO.titulo.split(' ');
    const title = this.add.container(240, 56);
    words.forEach((w, i) => {
      const y = (i - (words.length - 1) / 2) * 30;
      const back = txt(this, 2, y + 3, w, 24, '#7a1030', { strokeThickness: 6 });
      const front = txt(this, 0, y, w, 24, i % 2 ? '#ff4f6d' : '#ffd23f', { strokeThickness: 6 });
      title.add([back, front]);
    });
    title.setScale(0.2).setAlpha(0);
    this.tweens.add({ targets: title, scale: 1, alpha: 1, duration: 600, ease: 'Back.out' });
    this.tweens.add({ targets: title, y: 60, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: 600 });
    txt(this, 240, 96, JUEGO.subtitulo, 8, '#9ef0ff');

    this.prompt = txt(this, 200, 205, 'TOCA PARA EMPEZAR', 8, '#ffffff');
    this.tweens.add({ targets: this.prompt, alpha: 0.15, duration: 500, yoyo: true, repeat: -1 });
    
    muteButton(this);
    if (window.__installUI) { window.__installUI.show(); this.events.once('shutdown', () => window.__installUI.hide()); }

    Sound.music('title');
    this.menuShown = false;
    if (this.registry.get('menuSeen')) this.showMenu(true);
    else {
      this.input.once('pointerup', () => this.showMenu());
      this.input.keyboard && this.input.keyboard.once('keydown', () => this.showMenu());
    }
  }

  showMenu(quiet) {
    if (this.menuShown) return; this.menuShown = true;
    this.registry.set('menuSeen', true);
    if (!quiet) { Sound.init(); Sound.music('title'); Sound.sfx('confirm'); }
    this.prompt.destroy(); if (this.vs) this.vs.destroy();
    const items = [
      [storyInProgress() ? 'CONTINUAR HISTORIA' : 'MODO HISTORIA', () => this.story(), 0xe94560],
      ['VERSUS', () => fadeTo(this, 'VersusSelect'), 0x3d7eff],
      ['ONLINE / TORNEO', () => fadeTo(this, 'Online'), 0x2ecc71],
      ['OPCIONES', () => fadeTo(this, 'Opciones'), 0x555577],
    ];
    this.btns = items.map(([label, fn, col], i) => {
      const b = button(this, 200, 128 + i * 27, label, fn, { color: col, w: 150, h: 23 });
      b.setAlpha(0); this.tweens.add({ targets: b, alpha: 1, duration: 200, delay: i * 80 });
      return { b, fn };
    });
    // teclado: flechas + Enter/J
    this.sel = 0;
    const mark = txt(this, 116, 128, '▶', 8, '#ffd23f');
    const upd = () => { mark.y = 128 + this.sel * 27; };
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-UP', () => { this.sel = (this.sel + 3) % 4; upd(); Sound.sfx('select'); });
      this.input.keyboard.on('keydown-DOWN', () => { this.sel = (this.sel + 1) % 4; upd(); Sound.sfx('select'); });
      const go = () => { Sound.init(); Sound.sfx('confirm'); this.btns[this.sel].fn(); };
      this.time.delayedCall(150, () => { this.input.keyboard.on('keydown-ENTER', go); this.input.keyboard.on('keydown-J', go); });
    }
  }

  story() {
    const d = Save.data;
    if (d.next >= LADDER.length) Save.newGame();       // ya se la pasó: vuelve a empezar
    if (d.next === 0) fadeTo(this, 'Intro');
    else fadeTo(this, 'Mapa');
  }
}
