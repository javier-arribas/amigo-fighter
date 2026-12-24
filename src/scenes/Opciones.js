import { Save } from '../game/progress.js';
import { Sound } from '../audio/sound.js';
import { txt, button, fadeTo, rays } from '../ui.js';

const PAGES = {
  controles: ['CONTROLES', [
    'CRUCETA: moverse · arriba: saltar',
    'abajo: agacharse',
    'ATRÁS: cubrirse (agachado cubre abajo)',
    'P: puñetazo · K: patada',
    'agachado + K: barrido',
    '★: especial (gasta 1/3 de la barra)',
    '',
    'TECLADO: flechas/WASD · J/Z puño',
    'K/X patada · L/C especial · P pausa',
  ]],
  camara: ['JUGAR CON LA CÁMARA', [
    'A 2 METROS, DE LA CABEZA A LOS PIES',
    'INCLÍNATE A UN LADO: andar o cubrirte',
    'UN BRAZO RÁPIDO: puñetazo',
    'SUBE UNA PIERNA: patada',
    'FLEXIONA LAS RODILLAS: agacharte',
    'SALTA O SUBE LOS BRAZOS: saltar',
    'BRAZOS EN CRUZ: especial (con barra)',
    '',
    'El vídeo no sale de tu dispositivo.',
  ]],
  instalar: ['INSTALAR EN EL MÓVIL', [
    'IPHONE (Safari): botón Compartir',
    '> «Añadir a pantalla de inicio».',
    '',
    'ANDROID (Chrome): menú (3 puntos)',
    '> «Instalar aplicación».',
    '',
    'Se abre a pantalla completa',
    'y funciona sin conexión.',
  ]],
};

export class Opciones extends Phaser.Scene {
  constructor() { super('Opciones'); }
  create() {
    this.cameras.main.fadeIn(250);
    rays(this, 0x203040, 0x101820, 240, 135);
    this.menu();
  }

  clear() { if (this.c) this.c.destroy(); this.c = this.add.container(0, 0); return (o) => { this.c.add(o); return o; }; }

  menu() {
    const C = this.clear();
    C(txt(this, 240, 30, 'OPCIONES', 16, '#ffd23f'));
    const soundLbl = () => 'SONIDO: ' + (Sound.muted ? 'NO' : 'SÍ');
    const bs = C(button(this, 240, 80, soundLbl(), () => { Sound.toggleMute(); this.menu(); }, { w: 210, h: 26, color: Sound.muted ? 0x7a3a4a : 0x2e8a5a }));
    C(button(this, 185, 114, 'CONTROLES', () => this.page('controles'), { w: 100, h: 26, color: 0x3d7eff }));
    C(button(this, 295, 114, 'CÁMARA', () => this.page('camara'), { w: 100, h: 26, color: 0x3d7eff }));
    C(button(this, 240, 148, 'CÓMO INSTALARLO', () => this.page('instalar'), { w: 210, h: 26, color: 0x3d7eff }));
    C(button(this, 240, 182, 'BORRAR PROGRESO', () => this.confirmWipe(), { w: 210, h: 26, color: 0xe94560 }));
    C(button(this, 240, 228, 'VOLVER', () => fadeTo(this, 'Title'), { w: 120, h: 24, color: 0x555577 }));
    const d = Save.data;
    C(txt(this, 240, 256, d.done ? '★ HISTORIA COMPLETADA ★' : `HISTORIA: COMBATE ${d.next + 1}`, 8, '#a08ac0')).setScale(0.75);
  }

  page(key) {
    const [title, lines] = PAGES[key];
    const C = this.clear();
    const g = C(this.add.graphics());
    g.fillStyle(0x140c1c, 0.9).fillRect(40, 20, 400, 196).lineStyle(2, 0xffd23f, 1).strokeRect(40, 20, 400, 196);
    C(txt(this, 240, 38, title, 12, '#ffd23f'));
    C(txt(this, 240, 128, lines.join('\n'), 8, '#ffffff', { lineSpacing: 7 }));
    C(button(this, 240, 238, 'VOLVER', () => this.menu(), { w: 120, h: 24, color: 0x555577 }));
  }

  confirmWipe() {
    const C = this.clear();
    C(txt(this, 240, 70, '¿BORRAR TODO EL PROGRESO?', 8, '#ffffff'));
    C(txt(this, 240, 92, 'Se pierde la historia y lo desbloqueado.', 8, '#a08ac0')).setScale(0.75);
    C(button(this, 240, 140, 'SÍ, BORRAR', () => { Save.wipe(); this.registry.set('menuSeen', true); Sound.sfx('ko'); this.cameras.main.flash(200, 255, 60, 60); this.menu(); }, { w: 170, h: 26, color: 0xe94560 }));
    C(button(this, 240, 178, 'NO, VOLVER', () => this.menu(), { w: 170, h: 26, color: 0x555577 }));
  }
}
