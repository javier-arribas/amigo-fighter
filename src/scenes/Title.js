import { JUEGO } from '../config/roster.js';
import { Save, LADDER, storyInProgress } from '../game/progress.js';

import { skyline } from '../gfx/skyline.js';
import { Sound } from '../audio/sound.js';
import { txt, button, fadeTo, muteButton, camButton, elegir } from '../ui.js';
import { Cam } from '../camara/juego.js';
import { V, alAncho } from '../pantalla.js';

export class Title extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    this.cameras.main.fadeIn(300); this.yendo = false;

    skyline(this);
    const cover=this.add.image(480,270,'cover').setOrigin(1);
    cover.setScale(270/cover.height); alAncho(this, () => cover.setX(V.x1));
    for(let i=0;i<24;i++){
      const spark=this.add.rectangle(Phaser.Math.Between(170,480),280,Phaser.Math.Between(1,3),1,0xffbb33).setAngle(-40);
      this.tweens.add({targets:spark,x:'+=55',y:0,alpha:0,delay:i*170,duration:2600+i*80,repeat:-1});
    }
    const logo=this.add.container(117,56).setAngle(-6);
    const [top,...bottom]=JUEGO.titulo.split(' ');
    for(const [word,y,size,ink] of [[top,-17,36,'#ffd23f'],[bottom.join(' '),16,20,'#ff4f6d']]){
      logo.add(txt(this,2,y+4,word,size,'#791031',{strokeThickness:7}));
      logo.add(txt(this,0,y,word,size,ink,{strokeThickness:3}));
    }
    this.tweens.add({targets:logo,scale:{from:1.45,to:1},alpha:{from:0,to:1},duration:430,ease:'Back.out'});
    txt(this,107,108,JUEGO.subtitulo,8,'#9ef0ff');
    muteButton(this);
    if(window.__installUI){window.__installUI.show();this.events.once('shutdown',()=>window.__installUI.hide());}
    Sound.music('title');
    this.showMenu();
  }
  showMenu() {
    const items = [
      [storyInProgress() ? 'CONTINUAR HISTORIA' : 'MODO HISTORIA', () => this.story(), 0xe94560],
      ['2 JUGADORES EN VIVO', () => this.dosJugadores(), 0xe67e22],
      ['ONLINE', () => fadeTo(this, 'Online', { modo: '1v1' }), 0x2ecc71],
      ['TORNEO', () => fadeTo(this, 'Online', { modo: 'torneo' }), 0x8a5cff],
    ];
    this.btns = items.map(([label, fn, col], i) => {
      const b = button(this, 105, 126 + i * 26, label, fn, { color: col, w: 172, h: 22 });
      b.setAlpha(0); this.tweens.add({ targets: b, alpha: 1, duration: 200, delay: i * 80 });
      return { b, fn };
    });
    // ajustes, en una fila aparte debajo de los modos
    const y = 126 + items.length * 26, ops = () => fadeTo(this, 'Opciones');
    button(this, 55, y, 'OPCIONES', ops, { color: 0x555577, w: 72, h: 22 });
    this.btns.push({ fn: ops }, { x: 95, fn: camButton(this, 144, y, { w: 94, h: 22 }).pulsa });
    // teclado: flechas + Enter/J
    this.sel = 0;
    const mark = txt(this, 9, 126, '▶', 8, '#ffd23f');
    const upd = () => { const x = this.btns[this.sel].x; mark.setPosition(x || 9, 126 + Math.min(this.sel, items.length) * 26).setDepth(5); };
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-UP', () => { this.sel = (this.sel + this.btns.length - 1) % this.btns.length; upd(); Sound.sfx('select'); });
      this.input.keyboard.on('keydown-DOWN', () => { this.sel = (this.sel + 1) % this.btns.length; upd(); Sound.sfx('select'); });
      const go = () => { Sound.init(); Sound.sfx('confirm'); this.btns[this.sel].fn(); };
      this.time.delayedCall(150, () => { this.input.keyboard.on('keydown-ENTER', go); this.input.keyboard.on('keydown-J', go); });
    }
  }

  // dos personas en la misma pantalla: con un móvil cada una o ante la misma cámara
  async dosJugadores() {
    if (this.yendo) return; this.yendo = true;
    const modo = await elegir('¿A QUÉ JUGÁIS?', ['COMBATE SUELTO', 'REY DE LA PISTA (VARIOS)', 'VOLVER']);
    if (modo === 2) { this.yendo = false; return; }
    const como = await elegir('¿CÓMO OS VE EL JUEGO?', ['DOS MÓVILES (RECOMENDADO)', 'LA CÁMARA DE ESTE APARATO', 'VOLVER']);
    const ok = como === 0 ? await Cam.conectarMoviles() : como === 1 ? await Cam.encender() : false;
    this.yendo = false;
    if (ok && this.sys.isActive()) modo ? fadeTo(this, 'Pista') : fadeTo(this, 'VersusSelect', { amigo: true });
  }

  story() {
    const d = Save.data;
    if (d.next >= LADDER.length) Save.newGame();       // ya se la pasó: vuelve a empezar
    if (d.next === 0) fadeTo(this, 'Intro');
    else fadeTo(this, 'Mapa');
  }
}
