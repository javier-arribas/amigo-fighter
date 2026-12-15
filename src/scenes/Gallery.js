// Galería de sprites: para revisar las hojas PNG propias (o las generadas)
// Abrir con ?escena=Galeria&rival=<id> · flechas o tocar en los lados para cambiar de personaje
import { ALL, byId } from '../game/progress.js';
import { ARTE_FRAMES, ORIGIN_Y, spriteK, isCustom, customSpriteConfig } from '../gfx/sprites.js';
import { txt, button, fadeTo } from '../ui.js';

// celda de la hoja propia -> frame interno del juego
const INTERNO = { win: 'win0', win2: 'win1', intro: 'pres0', intro2: 'pres1' };

export class Gallery extends Phaser.Scene {
  constructor() { super('Galeria'); }
  init(d) { this.idx = Math.max(0, ALL.indexOf(byId(d && (d.p2Id || d.oppId)))); }
  create() {
    this.add.rectangle(240, 135, 480, 270, 0x1b1b2b);
    const g = this.add.graphics();
    for (let x = 0; x < 480; x += 16) for (let y = 0; y < 270; y += 16) if ((x + y) / 16 % 2) g.fillStyle(0x222236, 1).fillRect(x, y, 16, 16);
    this.items = this.add.container(0, 0);
    this.show();
    const go = (d) => { this.idx = (this.idx + d + ALL.length) % ALL.length; this.show(); };
    if (this.input.keyboard) { this.input.keyboard.on('keydown-RIGHT', () => go(1)); this.input.keyboard.on('keydown-LEFT', () => go(-1)); }
    this.input.on('pointerup', (p) => { if (p.worldY > 20 && p.worldY < 245) go(p.worldX > 240 ? 1 : -1); });
    button(this, 446, 10, 'MENÚ', () => fadeTo(this, 'Title'), { w: 56, h: 16, color: 0x555577 });
  }
  show() {
    this.items.removeAll(true);
    const def = ALL[this.idx], k = spriteK(def), custom = isCustom(def), cfg = customSpriteConfig(def);
    this.items.add(txt(this, 200, 10, def.nombre + ' (' + def.id + ')  -  ' + (custom ? 'PNG PROPIO ' + cfg.frameW + 'x' + cfg.frameH : def.sprite ? 'PNG CON ERRORES: GENERADO' : 'GENERADO'), 8, custom ? '#7bff8a' : '#ffd23f').setScale(0.8));
    // vista grande animada
    const big = this.add.sprite(60, 200, 'f_' + def.id, 'idle0').setOrigin(0.5, ORIGIN_Y).setScale(1.4 * k);
    this.items.add(big);
    const anim = ['idle0', 'idle1', 'walk0', 'idle0', 'walk1', 'idle1'];
    let n = 0;
    if (this.animEv) this.animEv.remove();
    this.animEv = this.time.addEvent({ delay: 220, loop: true, callback: () => big.active && big.setFrame(anim[n++ % anim.length]) });
    this.items.add(this.add.rectangle(60, 200, 110, 1, 0xff3c8e));
    // todos los frames, en el orden de la hoja (2 filas de 13)
    const cols = 13, cw = 25, ch = 112;
    ARTE_FRAMES.forEach((f, i) => {
      const x = 152 + (i % cols) * cw, y = 104 + Math.floor(i / cols) * ch;
      this.items.add(this.add.rectangle(x, y - 34, cw - 2, 76, i < 19 ? 0x000000 : 0x10203a, 0.35).setStrokeStyle(1, 0x444466));
      this.items.add(this.add.sprite(x, y, 'f_' + def.id, INTERNO[f] || f).setOrigin(0.5, ORIGIN_Y).setScale(0.72 * k));
      this.items.add(this.add.rectangle(x, y, cw - 4, 1, 0xff3c8e, 0.7));
      this.items.add(txt(this, x, y + 8, String(i + 1), 8, '#ffffff', { strokeThickness: 2 }).setScale(0.6));
      this.items.add(txt(this, x, y + 17, f, 8, i < 19 ? '#9ef0ff' : '#ffd23f', { strokeThickness: 2 }).setScale(0.4));
    });
    this.items.add(txt(this, 240, 252, '< TOCA A LOS LADOS PARA CAMBIAR >   LINEA ROSA = SUELO   20-25: OPCIONALES', 8, '#9ef0ff').setScale(0.6));
  }
}
