import { JUEGO } from '../config/roster.js';
import { PROTA, JEFE, ALL, Save, LADDER } from '../game/progress.js';
import { ORIGIN_Y, portraitKey, spriteK } from '../gfx/sprites.js';
import { Sound } from '../audio/sound.js';
import { txt, typewriter, fadeTo, rays } from '../ui.js';

// Final: celebración de la victoria
export class Ending extends Phaser.Scene {
  constructor() { super('Ending'); }
  create() {
    this.going = false; this.leaving = false; this.kbArrows = null; this.optRow = 0; this.paused = false;
    Save.data.done = true; Save.data.next = LADDER.length; Save.save();
    this.cameras.main.fadeIn(400);
    Sound.stopMusic();
    this.confetti = [];
    this.victory();
  }

  victory() {
    rays(this, 0x5a1a7a, 0x1c0838, 240, 150);
    const s = this.add.sprite(240, 300, 'f_' + PROTA.id, 'win0').setOrigin(0.5, ORIGIN_Y).setScale(1.65 * spriteK(PROTA));
    const cup=this.add.image(278,125,'item_copa').setDisplaySize(35,35).setAlpha(0);
    this.tweens.add({targets:cup,alpha:1,y:104,delay:720,duration:300});
    this.tweens.add({ targets: s, y: 160, duration: 700, ease: 'Back.out' });
    const friends = LADDER.filter(step=>!step.boss);
    friends.forEach(({def},i)=>{
      const x=i<6 ? 34+(i%3)*51 : 305+(i-6)%4*46;
      const y=i<6 ? 88+Math.floor(i/3)*50 : 88+Math.floor((i-6)/4)*50;
      const card=this.add.container(x,-40).setAngle(i%2?5:-5);
      card.add(this.add.rectangle(0,0,43,43,0xffe6b6));
      card.add(this.add.image(0,0,portraitKey(this,def)).setDisplaySize(39,39));
      this.tweens.add({targets:card,y,duration:410,delay:820+i*72,ease:'Back.out'});
    });
    Sound.sfx('reveal');
    const t = txt(this, 240, 15, '¡ENHORABUENA,', 12, '#ffffff').setAlpha(0);
    const n = txt(this, 240, 43, PROTA.nombre + '!', 24, '#ffd23f', { strokeThickness: 6 }).setScale(3).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, duration: 300, delay: 500 });
    this.tweens.add({ targets: n, scale: 1, alpha: 1, duration: 400, delay: 700, ease: 'Back.out', onStart: () => { this.burst(); this.cameras.main.flash(300, 255, 255, 255); } });
    Sound.music('ending');
    this.time.delayedCall(2200, () => this.message(JUEGO.mensajeVictoria));
  }

  message(lines) {
    const g = this.add.graphics().setDepth(50);
    g.fillStyle(0x140c1c, 0.92).fillRect(20, 168, 440, 90).lineStyle(2, 0xffd23f, 1).strokeRect(20, 168, 440, 90);
    const t = txt(this, 240, 213, '', 8, '#ffffff', { lineSpacing: 7, depth: 51 });
    const tw = typewriter(this, t, lines.join('\n'), 40, () => {
      const go = txt(this, 440, 248, '▶', 8, '#9ef0ff', { depth: 51 });
      this.tweens.add({ targets: go, alpha: 0.2, duration: 400, yoyo: true, repeat: -1 });
    });
    this.time.delayedCall(500, () => {
      const h = () => { if (!tw.done) return tw.skip(); if (this.leaving) return; this.leaving = true; fadeTo(this, 'Credits'); };
      this.input.on('pointerup', h);
      this.input.keyboard && this.input.keyboard.on('keydown', h);
    });
  }

  burst() {
    const cols = [0xff4f6d, 0xffd23f, 0x3dd6ff, 0x7bff8a, 0xb05cff, 0xffffff];
    for (let i = 0; i < 90; i++) {
      const r = this.add.rectangle(240, 140, 3, 5, cols[i % cols.length]).setDepth(40);
      const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 260;
      this.confetti.push({ r, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 150, spin: Math.random() * 10 });
    }
  }
  update(t, d) {
    const dt = d / 1000;
    for (const c of this.confetti) { c.vy += 300 * dt; c.vx *= 0.99; c.r.x += c.vx * dt; c.r.y += c.vy * dt; c.r.angle += c.spin; if (c.r.y > 290) { c.r.y = -10; c.r.x = -80 + Math.random() * 640; c.vy = 30; c.vx = (Math.random() - 0.5) * 40; } }
  }
}

export class Credits extends Phaser.Scene {
  constructor() { super('Credits'); }
  create() {
    this.going = false; this.leaving = false; this.kbArrows = null; this.optRow = 0; this.paused = false;
    this.cameras.main.fadeIn(400);
    Sound.music('ending');
    this.add.rectangle(240, 135, 640, 270, 0x05020c);
    for (let i = 0; i < 80; i++) this.add.rectangle(-80 + Math.random() * 640, Math.random() * 270, 1, 1, 0xffffff, Math.random());
    const c = this.add.container(0, 290);
    let y = 0;
    c.add(txt(this, 240, y, 'REPARTO', 16, '#ffd23f')); y += 44;
    const cast = [PROTA, ...ALL.filter(ch => ch !== PROTA)];
    cast.forEach((ch, i) => {
      const left = i % 2 === 0;
      const x = left ? 130 : 350;
      c.add(this.add.image(x, y, portraitKey(this, ch)).setDisplaySize(52, 52));
      c.add(this.add.sprite(x + (left ? -58 : 58), y + 36, 'f_' + ch.id, 'win0').setOrigin(0.5, ORIGIN_Y).setScale(0.9 * spriteK(ch)).setFlipX(!left));
      c.add(txt(this, x, y + 38, ch.nombre + (ch === JEFE ? ' (JEFE)' : ''), 8, '#ffffff'));
      c.add(txt(this, x, y + 54, '«' + ch.frase + '»', 8, '#9ef0ff', { wrap: 220 }).setScale(0.7));
      if (!left || i === cast.length - 1) y += 100;
    });
    y += 40;
    c.add(txt(this, 240, y, 'GRACIAS POR JUGAR', 12, '#ffffff')); y += 30;
    c.add(txt(this, 240, y, '¡FELIZ NAVIDAD!', 16, '#ff4f6d')); y += 26;
    c.add(txt(this, 240, y, JUEGO.creditos || '', 8, '#ffd23f'));
    const total = y + 300;
    this.tweens.add({ targets: c, y: -y + 120, duration: total * 26, ease: 'Linear' });
    const skip = txt(this, 470, 262, 'SALIR ▶', 8, '#a08ac0', { ox: 1, depth: 10 }).setScale(0.75);
    this.time.delayedCall(1500, () => { this.input.on('pointerup', () => fadeTo(this, 'Title')); this.input.keyboard && this.input.keyboard.on('keydown', () => fadeTo(this, 'Title')); });
  }
}
