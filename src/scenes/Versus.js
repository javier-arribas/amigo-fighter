import { PROTA, LADDER, byId, ESCENARIOS } from '../game/progress.js';
import { portraitKey, shade, hexNum, ORIGIN_Y, spriteK } from '../gfx/sprites.js';
import { itemIcon } from '../game/items.js';
import { Sound } from '../audio/sound.js';
import { txt, typewriter, fadeTo, rays } from '../ui.js';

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

    const g=this.add.graphics();
    g.fillStyle(hexNum(shade(p1.especial.color,-.50))).fillRect(-80, 0, 640, 270);
    g.fillStyle(hexNum(shade(p2.especial.color,-.55))).fillPoints([{x:270,y:0},{x:560,y:0},{x:560,y:270},{x:210,y:270}],true);
    for(let i=0;i<30;i++)g.fillStyle(0xffffff,.07).fillRect(-80,i*9,640,3);
    g.lineStyle(5,0x140c1c,1).lineBetween(270,0,210,270);
    g.lineStyle(2,0xffedb5,1).lineBetween(270,0,210,270);
    for(const x of [96,384]){
      g.fillStyle(0x140c1c).fillRect(x-76,27,152,170);
      g.lineStyle(1,0xffdc68).strokeRect(x-73,30,146,146);
    }
    const pl = this.add.image(-200, 103, portraitKey(this, p1)).setDisplaySize(144, 144);
    const pr = this.add.image(680, 103, portraitKey(this, p2, hidden)).setDisplaySize(144, 144).setFlipX(!hidden);
    this.tweens.add({ targets: pl, x: 96, duration: 380, ease: 'Cubic.out' });
    this.tweens.add({ targets: pr, x: 384, duration: 380, ease: 'Cubic.out' });
    txt(this, 96, 186, p1.nombre, 12, '#ffffff');
    txt(this, 384, 186, hidden ? '???' : p2.nombre, 12, '#ffffff');
    if (d.sides) d.sides.forEach((s, i) => txt(this, i ? 384 : 96, 198, s.cpu ? 'CPU' : s.name, 8, s.cpu ? '#9ef0ff' : '#ffd23f'));

    for (const [def,x] of [[p1,160],[p2,320]]) {
      if(!def.item) continue;
      const badge = itemIcon(this,def.id,x,160,34).setAlpha(0);
      this.tweens.add({targets:badge,alpha:1,duration:150,delay:390});
    }
    const vs = txt(this, 240, 108, 'VS', 32, '#ffd23f', { strokeThickness: 8 }).setScale(4).setAlpha(0);
    this.tweens.add({ targets: vs, scale: 1, alpha: 1, duration: 300, delay: 350, ease: 'Back.out', onStart: () => Sound.sfx('heavy') });
    this.tweens.add({ targets: vs, angle: { from: -4, to: 4 }, duration: 120, yoyo: true, repeat: -1, delay: 700 });

    txt(this, 240, 16, label, 8, step && (step.boss || hidden) ? '#ff5a5a' : '#9ef0ff');
    const gq = this.add.graphics(); gq.fillStyle(0x000000, 0.55).fillRect(-80, 222, 640, 30);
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
    rays(this,0x570b26,0x1b0319,240,135);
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
      sil.destroy();
      this.add.rectangle(240,152,180,180,0x140c1c).setStrokeStyle(2,0xffd23f);
      const real=this.add.image(240,152,portraitKey(this,def)).setDisplaySize(160,160);
      this.tweens.add({targets:real,displayWidth:175,displayHeight:175,duration:2800});
      cam.shake(350,.009);
      const name = txt(this, 240, 27, def.nombre, 32, '#ffd23f', { strokeThickness: 8 }).setScale(3).setAlpha(0);
      this.tweens.add({ targets: name, scale: 1, alpha: 1, duration: 350, ease: 'Back.out' });
      txt(this, 240, 56, 'JEFE FINAL', 8, '#ff5a5a');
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
