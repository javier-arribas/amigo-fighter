import { PROTA, LADDER, byId, ESCENARIOS } from '../game/progress.js';
import { portraitKey, shade, hexNum, ORIGIN_Y, spriteK } from '../gfx/sprites.js';
import { Sound } from '../audio/sound.js';
import { txt, typewriter, fadeTo } from '../ui.js';

export class Versus extends Phaser.Scene {
  constructor() { super('Versus'); }
  init(data) { this.data_ = data || {}; }
  create() {
    this.going = false; this.leaving = false; this.kbArrows = null; this.optRow = 0; this.paused = false;
    const d = this.data_;
    let p1, p2, hidden = false, label, step = null;
    if (d.mode === 'versus' || d.mode === 'online') {
      p1 = byId(d.p1Id) || PROTA; p2 = byId(d.p2Id) || LADDER[0].def;
      const st = d.stage > 0 ? ESCENARIOS[d.stage - 1] : p2.escenario;
      label = d.label ? d.label + ' - ' + st.nombre : st.nombre;
    } else {
      step = LADDER[d.idx] || LADDER[0];
      p1 = PROTA; p2 = step.def;
      label = step.boss ? '¡JEFE FINAL!' : hidden ? '¡COMBATE SECRETO!' : p2.escenario.nombre;
    }
    Sound.stopMusic();
    if (step && step.boss && !d.revealed) return this.bossIntro(p2);
    this.cameras.main.fadeIn(200);

    const g = this.add.graphics();
    const cA = hexNum(shade(p1.especial.color, -0.45)), cB = hidden ? 0x1a0a2a : hexNum(shade(p2.especial.color, -0.45));
    g.fillStyle(cA, 1).fillPoints([{ x: 0, y: 0 }, { x: 270, y: 0 }, { x: 210, y: 270 }, { x: 0, y: 270 }], true);
    g.fillStyle(cB, 1).fillPoints([{ x: 270, y: 0 }, { x: 480, y: 0 }, { x: 480, y: 270 }, { x: 210, y: 270 }], true);
    for (let i = 0; i < 30; i++) g.fillStyle(0xffffff, 0.06).fillRect(0, i * 9, 480, 3);
    g.lineStyle(4, 0xffffff, 1).lineBetween(270, 0, 210, 270);

    const pl = this.add.image(-120, 108, portraitKey(this, p1)).setDisplaySize(120, 120);
    const pr = this.add.image(600, 108, portraitKey(this, p2, hidden)).setDisplaySize(120, 120).setFlipX(!hidden);
    this.tweens.add({ targets: pl, x: 96, duration: 380, ease: 'Cubic.out' });
    this.tweens.add({ targets: pr, x: 384, duration: 380, ease: 'Cubic.out' });
    // sprites de cuerpo entero delante del retrato
    const sl = this.add.sprite(-60, 214, 'f_' + p1.id, 'idle0').setOrigin(0.5, ORIGIN_Y).setScale(1.6 * (p1.escala || 1) * spriteK(p1));
    const sr = this.add.sprite(540, 214, 'f_' + p2.id + (hidden ? '_sh' : ''), 'idle0').setOrigin(0.5, ORIGIN_Y).setScale(1.6 * Math.min(1.2, p2.escala || 1) * spriteK(p2)).setFlipX(true);
    this.tweens.add({ targets: sl, x: 162, duration: 420, delay: 120, ease: 'Cubic.out' });
    this.tweens.add({ targets: sr, x: 318, duration: 420, delay: 120, ease: 'Cubic.out' });
    let f = 0; this.time.addEvent({ delay: 320, loop: true, callback: () => { f ^= 1; sl.setFrame(f ? 'pres1' : 'pres0'); sr.setFrame(f ? 'pres0' : 'pres1'); } });

    txt(this, 96, 182, p1.nombre, 12, '#ffffff');
    txt(this, 384, 182, hidden ? '???' : p2.nombre, 12, '#ffffff');
    if (d.sides) d.sides.forEach((s, i) => txt(this, i ? 384 : 96, 198, s.cpu ? 'CPU' : s.name, 8, s.cpu ? '#9ef0ff' : '#ffd23f'));

    const vs = txt(this, 240, 108, 'VS', 32, '#ffd23f', { strokeThickness: 8 }).setScale(4).setAlpha(0);
    this.tweens.add({ targets: vs, scale: 1, alpha: 1, duration: 300, delay: 350, ease: 'Back.out', onStart: () => Sound.sfx('heavy') });
    this.tweens.add({ targets: vs, angle: { from: -4, to: 4 }, duration: 120, yoyo: true, repeat: -1, delay: 700 });

    txt(this, 240, 16, label, 8, step && (step.boss || hidden) ? '#ff5a5a' : '#9ef0ff');
    const gq = this.add.graphics(); gq.fillStyle(0x000000, 0.55).fillRect(0, 222, 480, 30);
    const q = txt(this, 240, 237, '', 8, '#ffffff', { wrap: 460 });
    this.time.delayedCall(700, () => typewriter(this, q, (hidden ? '???: ' : p2.nombre + ': ') + '«' + p2.frase + '»', 30));

    const go = () => { if (this.going) return; this.going = true; fadeTo(this, 'Fight', this.data_); };
    this.time.delayedCall(3800, go);
    if (d.mode === 'online') return;          // online: todos a la vez, sin saltar
    this.time.delayedCall(600, () => { this.input.once('pointerup', go); this.input.keyboard && this.input.keyboard.once('keydown', go); });
  }

  // aparición del jefe secreto: aviso, rayos, temblor y un gigante gritando
  bossIntro(def) {
    const cam = this.cameras.main;
    this.add.rectangle(240, 135, 600, 300, 0x000000).setOrigin(0.5);
    const warn = txt(this, 240, 70, '¡CUIDADO!', 24, '#ff2a2a', { strokeThickness: 6 });
    const sub = txt(this, 240, 100, 'SE ACERCA UN NUEVO RETADOR', 8, '#ffffff');
    this.tweens.add({ targets: [warn, sub], alpha: 0.1, duration: 180, yoyo: true, repeat: 6 });
    let n = 0;
    this.time.addEvent({ delay: 260, repeat: 5, callback: () => Sound.sfx(n++ % 2 ? 'select' : 'heavy') });
    // silueta gigante
    const sil = this.add.sprite(240, 300, 'f_' + def.id + '_sh', 'idle0').setOrigin(0.5, ORIGIN_Y).setScale(3.2 * spriteK(def)).setAlpha(0);
    this.time.delayedCall(1600, () => {
      warn.destroy(); sub.destroy();
      sil.setAlpha(1);
      this.tweens.add({ targets: sil, y: 262, duration: 900, ease: 'Cubic.out' });
      cam.shake(900, 0.008);
    });
    const bolt = (x) => {
      const g = this.add.graphics();
      g.lineStyle(4, 0xfff6a0, 1); g.beginPath(); g.moveTo(x, 0);
      let y = 0, xx = x; while (y < 270) { y += 20 + Math.random() * 20; xx += (Math.random() - 0.5) * 40; g.lineTo(xx, y); }
      g.strokePath(); cam.flash(120, 255, 255, 255);
      Sound.sfx('rayo');
      this.tweens.add({ targets: g, alpha: 0, duration: 300, onComplete: () => g.destroy() });
    };
    this.time.delayedCall(2700, () => {
      bolt(150); this.time.delayedCall(180, () => bolt(340));
      // ¡revelado!
      const real = this.add.sprite(240, 262, 'f_' + def.id, 'win0').setOrigin(0.5, ORIGIN_Y).setScale(3.2 * spriteK(def));
      sil.destroy();
      let f = 0; this.time.addEvent({ delay: 200, loop: true, callback: () => { f ^= 1; if (real.active) real.setFrame(f ? 'win1' : 'win0'); } });
      cam.shake(1200, 0.02);
      const name = txt(this, 240, 40, def.nombre, 32, '#ffd23f', { strokeThickness: 8 }).setScale(3).setAlpha(0);
      this.tweens.add({ targets: name, scale: 1, alpha: 1, duration: 350, ease: 'Back.out' });
      txt(this, 240, 72, 'JEFE FINAL', 8, '#ff5a5a');
      Sound.music('boss');
      const insult = (def.insultos || [def.frase])[0];
      const q = txt(this, 240, 252, '', 8, '#ffffff', { wrap: 460 });
      this.time.delayedCall(500, () => typewriter(this, q, def.nombre + ': «' + insult.toUpperCase() + '»', 30));
    });
    const go = () => { if (this.leaving) return; this.leaving = true; this.scene.restart({ ...this.data_, revealed: true }); };
    this.time.delayedCall(6200, go);
    this.time.delayedCall(3600, () => { this.input.once('pointerup', go); this.input.keyboard && this.input.keyboard.once('keydown', go); });
  }
}
