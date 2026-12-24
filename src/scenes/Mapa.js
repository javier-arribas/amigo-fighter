import { corner } from '../game/corner.js';
// Mapa del modo historia: el camino de combates, a quién has vencido y quién es el siguiente
import { PROTA, LADDER, Save } from '../game/progress.js';
import { portraitKey } from '../gfx/sprites.js';
import { Sound } from '../audio/sound.js';
import { Cam } from '../camara/juego.js';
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

    const chapter = steps[next].boss ? 'ÚLTIMO ASALTO' : next<4 ? 'I  /  LA QUEDADA' : next<9 ? 'II  /  SE HA PICADO EL GRUPO' : 'III  /  LOS INTOCABLES';
    txt(this,240,12,chapter,8,'#ffd23f');
    txt(this, 240, 25, `COMBATE ${d.next + 1} DE ${steps.length}`, 8, '#9ef0ff').setScale(0.85);

    // posiciones en serpiente: fila 1 de izquierda a derecha, fila 2 de vuelta
    const M = steps.length, c1 = Math.ceil(M / 2), c2 = M - c1;
    const xs = (n, i) => 40 + (n > 1 ? i * 400 / (n - 1) : 200);
    const pos = steps.map((s, i) => i < c1 ? { x: xs(c1, i), y: 79 } : { x: xs(Math.max(c2, 2), Math.max(c2, 2) - 1 - (i - c1)) , y: 155 });
    if (c2 === 1) pos[M - 1].x = 240;

    // camino
    const g = this.add.graphics();
    for (let i = 0; i < M - 1; i++) {
      const a = pos[i], b = pos[i + 1];
      const done = i < next;
      const dist = Math.hypot(b.x - a.x, b.y - a.y), n = Math.floor(dist / 7);
      for (let k = 1; k < n; k++) { const t = k / n; g.fillStyle(done ? 0xffd23f : 0x5a6a9a, 1).fillRect(a.x + (b.x - a.x) * t - 1, a.y + (b.y - a.y) * t - 1, 3, 3); }
    }

    const frame = this.add.graphics().setDepth(5);
    const tag = txt(this,136,208,'',8,'#72ffce',{depth:5});
    const effect = txt(this,136,225,'',8,'#ffffff',{depth:5});
    const item = txt(this,136,258,'',8,'#ffd23f',{depth:5});
    const icon = this.add.image(22,210,'item_arturo').setDisplaySize(24,24).setDepth(6).setVisible(false);
    const select = i => {
      if(i>=0){
        d.ally = steps[i].def.id;
        Save.save();
      }
      const a=corner(next);
      tag.setText(a ? 'EN TU ESQUINA · '+a.def.nombre : 'GANA PARA RECLUTAR A ART');
      effect.setText(a ? a.label : 'Cada victoria suma un aliado');
      if(a){
        icon.setTexture('item_'+a.def.id).setVisible(true);
        item.setText((this.sys.game.device.input.touch ? 'Abajo + ★' : 'Abajo + L')+' · '+a.def.item.nombre);
        const {x,y}=pos[steps.findIndex(s=>s.def===a.def)];
        frame.clear().lineStyle(3,0x52ffbf).strokeRect(x-19,y-19,38,38);
      }
    };
    select(-1);
    const cycle = delta => {
      if(!next || this.going)return;
      const i = steps.findIndex(s=>s.def===corner(next).def);
      select((i+next+delta)%next);
      Sound.sfx('select');
    };
    this.input.keyboard?.on('keydown-LEFT',()=>cycle(-1));
    this.input.keyboard?.on('keydown-RIGHT',()=>cycle(1));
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
      const nm = txt(this, x, y + ps / 2 + 8, known ? s.def.nombre : '???', 8, boss ? '#ff8a8a' : '#ffffff', { strokeThickness: 2 });
      if (nm.width > 62) nm.setScale(62 / nm.width);
      if (boss && i!==next) txt(this, x, y - ps / 2 - 9, 'JEFE', 8, '#ff5a5a');
      if (beaten) {
        img.setInteractive({useHandCursor:true}).on('pointerup',()=>{Sound.sfx('select');select(i);});
        this.add.rectangle(x,y+17,34,2,0x52ffbf);
        if(this.justBeat===i) this.tweens.add({targets:img,alpha:{from:0,to:1},duration:400});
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
    const token = this.add.container(from.x, from.y - 30).setDepth(6);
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
    this.add.rectangle(240,232,480,76,0x140c1c,.94);
    this.add.rectangle(240,194,480,2,0xffd23f);
    txt(this,136,243,next?(this.sys.game.device.input.touch?'Toca aliado · ayuda al 50%':'Flechas · ayuda al 50%'):'Mantén atrás para bloquear',8,'#9ef0ff');
    txt(this,344,208,'VS '+nx.nombre,8,'#ffd23f');
    button(this,344,236,'¡A LUCHAR!',()=>this.fight(),{w:136,h:32,color:0xe94560});
    button(this,447,236,'MENÚ',()=>fadeTo(this,'Title'),{w:54,h:32,color:0x555577});
    if (Cam.alCruz(this, () => this.fight(), false)) txt(this, 344, 260, 'O BRAZOS EN CRUZ', 8, '#ffd23f').setScale(0.75);
    muteButton(this, 462, 16);
    if (this.input.keyboard) this.time.delayedCall(200, () => { this.input.keyboard.on('keydown-ENTER', () => this.fight()); this.input.keyboard.on('keydown-J', () => this.fight()); });
  }

  fight() {
    if (this.going) return; this.going = true;
    Sound.init(); Sound.sfx('confirm');
    fadeTo(this, 'Versus', { mode: 'historia', idx: Save.data.next });
  }
}
