// Mapa del modo historia: el camino de combates, a quién has vencido y quién es el siguiente
import { PROTA, LADDER, Save } from '../game/progress.js';
import { portraitKey } from '../gfx/sprites.js';
import { Sound } from '../audio/sound.js';
import { txt, button, fadeTo, muteButton, rays } from '../ui.js';

export class Mapa extends Phaser.Scene {
  constructor() { super('Mapa'); }
  init(data) { this.justBeat = data && data.justBeat; }
  create() {
    this.going = false; this.leaving = false; this.kbArrows = null; this.optRow = 0; this.paused = false;
    this.cameras.main.fadeIn(250);
    rays(this, 0x14305c, 0x0b1a36, 240, 135);
    Sound.music('title');
    const d = Save.data;
    const steps = LADDER;
    const next = Math.min(d.next, steps.length - 1);
    if (d.next >= LADDER.length) return fadeTo(this, 'Title');

    txt(this, 240, 12, 'CAMINO AL JEFE FINAL', 8, '#ffd23f');
    txt(this, 240, 26, `COMBATE ${d.next + 1} DE ${steps.length}`, 8, '#9ef0ff').setScale(0.85);

    // posiciones en serpiente: fila 1 de izquierda a derecha, fila 2 de vuelta
    const M = steps.length, c1 = Math.ceil(M / 2), c2 = M - c1;
    const xs = (n, i) => 40 + (n > 1 ? i * 400 / (n - 1) : 200);
    const pos = steps.map((s, i) => i < c1 ? { x: xs(c1, i), y: 72 } : { x: xs(Math.max(c2, 2), Math.max(c2, 2) - 1 - (i - c1)) , y: 152 });
    if (c2 === 1) pos[M - 1].x = 240;

    // camino
    const g = this.add.graphics();
    for (let i = 0; i < M - 1; i++) {
      const a = pos[i], b = pos[i + 1];
      const done = i < next;
      const dist = Math.hypot(b.x - a.x, b.y - a.y), n = Math.floor(dist / 7);
      for (let k = 1; k < n; k++) { const t = k / n; g.fillStyle(done ? 0xffd23f : 0x5a6a9a, 1).fillRect(a.x + (b.x - a.x) * t - 1, a.y + (b.y - a.y) * t - 1, 3, 3); }
    }

    steps.forEach((s, i) => {
      const { x, y } = pos[i];
      const boss = !!s.boss;
      const ps = boss ? 46 : 34;
      const beaten = i < d.next;
      const known = !boss || i <= d.next || d.done;
      const fg = this.add.graphics();
      fg.fillStyle(0x000000, 0.6).fillRect(x - ps / 2 + 2, y - ps / 2 + 3, ps + 4, ps + 4);
      fg.fillStyle(boss ? 0x5a0a1a : 0x140c1c, 1).fillRect(x - ps / 2 - 2, y - ps / 2 - 2, ps + 4, ps + 4);
      const img = this.add.image(x, y, portraitKey(this, s.def)).setDisplaySize(ps, ps);
      if (!known) { img.setTintFill(0x1a0a10); txt(this, x, y + 2, '?', 16, '#ff2244'); }
      const nm = txt(this, x, y + ps / 2 + 9, known ? s.def.nombre : '???', 8, boss ? '#ff8a8a' : '#ffffff', { strokeThickness: 2 });
      if (nm.width > 62) nm.setScale(62 / nm.width);
      if (boss) txt(this, x, y - ps / 2 - 9, 'JEFE', 8, '#ff5a5a');
      if (beaten) {
        img.setTint(0x555555);
        const xg = this.add.graphics();
        xg.lineStyle(4, 0xff2244, 1).lineBetween(x - ps / 3, y - ps / 3, x + ps / 3, y + ps / 3).lineBetween(x + ps / 3, y - ps / 3, x - ps / 3, y + ps / 3);
        if (this.justBeat === i) {
          xg.setScale(3).setAlpha(0); xg.x = -x * 2; xg.y = -y * 2;
          this.tweens.add({ targets: xg, scale: 1, x: 0, y: 0, alpha: 1, duration: 350, delay: 250, ease: 'Back.out', onStart: () => Sound.sfx('hit') });
        }
      }
      if (i === next) {
        const fr = this.add.graphics();
        fr.lineStyle(3, 0xff2244, 1).strokeRect(x - ps / 2 - 3, y - ps / 2 - 3, ps + 6, ps + 6);
        this.tweens.add({ targets: fr, alpha: 0.2, duration: 300, yoyo: true, repeat: -1 });
        img.setInteractive({ useHandCursor: true }).on('pointerup', () => this.fight());
      }
    });

    // ficha del prota: llega desde el combate anterior
    const to = pos[next], from = this.justBeat != null && pos[this.justBeat] ? pos[this.justBeat] : to;
    const token = this.add.container(from.x, from.y - 30);
    const tg = this.add.graphics();
    tg.fillStyle(0x140c1c, 1).fillRect(-11, -11, 22, 22); tg.lineStyle(2, 0x3d9bff, 1).strokeRect(-11, -11, 22, 22);
    tg.fillStyle(0x3d9bff, 1).fillTriangle(-5, 11, 5, 11, 0, 17);
    token.add([tg, this.add.image(0, 0, portraitKey(this, PROTA)).setDisplaySize(18, 18)]);
    const lift = steps[next].boss ? 36 : 30;
    if (from !== to) this.tweens.add({ targets: token, x: to.x, y: to.y - lift, duration: 700, delay: 650, ease: 'Sine.inOut', onComplete: () => Sound.sfx('select') });
    else token.y = to.y - lift;
    this.tweens.add({ targets: token, scaleY: 0.92, duration: 300, yoyo: true, repeat: -1 });

    // pie: siguiente rival
    const nx = steps[next].def;
    const ng = this.add.graphics();
    ng.fillStyle(0x140c1c, 0.85).fillRect(96, 196, 288, 64).lineStyle(2, 0xffd23f, 1).strokeRect(96, 196, 288, 64);
    txt(this, 240, 207, 'SIGUIENTE: ' + nx.nombre, 8, '#ffffff');
    button(this, 240, 238, '¡A LUCHAR!', () => this.fight(), { w: 190, h: 30, size: 12 });
    button(this, 44, 246, 'MENÚ', () => fadeTo(this, 'Title'), { w: 66, h: 24, color: 0x555577 });
    muteButton(this, 462, 16);
    if (this.input.keyboard) this.time.delayedCall(200, () => { this.input.keyboard.on('keydown-ENTER', () => this.fight()); this.input.keyboard.on('keydown-J', () => this.fight()); });
  }

  fight() {
    if (this.going) return; this.going = true;
    Sound.init(); Sound.sfx('confirm');
    fadeTo(this, 'Versus', { mode: 'historia', idx: Save.data.next });
  }
}
