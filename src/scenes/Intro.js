import { JUEGO } from '../config/roster.js';
import { txt, typewriter, fadeTo } from '../ui.js';

export class Intro extends Phaser.Scene {
  constructor() { super('Intro'); }
  create() {
    this.ready = false;
    this.cameras.main.fadeIn(300);
    this.add.rectangle(240, 135, 640, 270,0x08040f);
    for(let i=0;i<70;i++)this.add.rectangle(-80 + Math.random() * 640,Math.random()*270,1,1,0xffffff,Math.random());
    const t = txt(this, 240, 70, '', 8, '#ffffff', { lineSpacing: 8 });
    const tw = typewriter(this, t, JUEGO.dedicatoria.join('\n'), 30, () => this.showHelp());
    this.input.on('pointerup', () => { if (!tw.done) tw.skip(); else if (this.ready) fadeTo(this, 'Mapa'); });
    this.input.keyboard && this.input.keyboard.on('keydown', () => { if (!tw.done) tw.skip(); else if (this.ready) fadeTo(this, 'Mapa'); });
  }
  showHelp() {
    if (this.ready) return; this.ready = true;
    const box = this.add.graphics();
    box.fillStyle(0x1d1238, 1).fillRect(40, 140, 400, 92).lineStyle(2, 0xffd23f, 1).strokeRect(40, 140, 400, 92);
    txt(this, 240, 152, 'CONTROLES', 8, '#ffd23f');
    const lines = this.sys.game.device.input.touch ? [
      'CRUCETA: moverse · arriba saltar',
      'abajo agacharse · ATRÁS = cubrirse',
      'P puñetazo · K patada (agachado: barrido)',
      '★ especial: gasta 1/3 de la barra',
    ] : [
      'Flechas para moverte y saltar',
      'Mantén atrás para cubrirte',
      'J puñetazo · K patada · L especial',
      'Abajo + K barrido · P pausa',
    ];
    txt(this, 240, 192, lines.join('\n'), 8, '#ffffff', { lineSpacing: 6 }).setScale(0.85);
    const go = txt(this, 240, 250, 'TOCA PARA CONTINUAR', 8, '#9ef0ff');
    this.tweens.add({ targets: go, alpha: 0.2, duration: 500, yoyo: true, repeat: -1 });
  }
}
