import { itemIds } from '../game/items.js';
import { portraitBackground } from '../gfx/skyline.js';
import { ALL, PROTA, LADDER } from '../game/progress.js';
import { buildFighterTextures, buildFxTextures, buildProjectileTextures, customSpriteConfig } from '../gfx/sprites.js';
import { txt } from '../ui.js';
import { camara } from '../pantalla.js';

export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    camara(this);
    txt(this, 240, 135, 'CARGANDO...', 8);
    this.load.image('items', 'assets/objetos.webp');
    this.load.image('cover', 'assets/juanval.webp');
    this.load.on('loaderror', () => {});
    ALL.forEach(c => {
      if (c.foto) this.load.image('foto_' + c.id, c.foto);
      const sp = customSpriteConfig(c);
      if (sp) this.load.image('custom_' + c.id, sp.src);                                   // hoja de sprites PNG propia
      if (c.especial && c.especial.imagen) this.load.image('fximg_' + c.id, c.especial.imagen);       // proyectil PNG propio
      if (c.especial2 && c.especial2.imagen) this.load.image('fximg_' + c.id + '_2', c.especial2.imagen);
    });
  }
  create() {
    const atlas = this.textures.get('items').getSourceImage();
    itemIds.forEach((id,i)=>{
      const tile = document.createElement('canvas');
      tile.width = tile.height = 256;
      tile.getContext('2d').drawImage(atlas, (i%4)*256, Math.floor(i/4)*256, 256,256, 0,0,256,256);
      this.textures.addCanvas('item_'+id,tile).setFilter(Phaser.Textures.FilterMode.LINEAR);
    });
    this.textures.get('cover').setFilter(Phaser.Textures.FilterMode.LINEAR);
    ALL.forEach(c=>portraitBackground(this,c));
    buildFxTextures(this);
    ALL.forEach(c => { buildFighterTextures(this, c, { shadow: c.id === LADDER[LADDER.length - 1].def.id }); buildProjectileTextures(this, c); });
    this.textures.each(t => { if (/^(foto_|fximg_|custom_)/.test(t.key)) t.setFilter(Phaser.Textures.FilterMode.LINEAR); });
    // Atajos de pruebas:
    //   ?escena=Fight&rival=tadeo[&jugador=wark][&auto=1]   combate versus directo
    //   ?escena=Fight&modo=historia&idx=3                    combate n.º 3 de la historia
    //   ?escena=Mapa | VersusSelect | Opciones | Ending | Credits | Online | Galeria
    const q = new URLSearchParams(location.search);
    const esc = q.get('escena');
    if (esc) {
      const modo = q.get('modo') || 'versus';
      const idx = q.has('idx') ? +q.get('idx') : LADDER.length - 1;
      return this.scene.start(esc, { mode: modo, idx, p1Id: q.get('jugador') || PROTA.id, p2Id: q.get('rival') || LADDER[0].def.id, stage: +(q.get('escenario') || 0), cpu: q.has('cpu') ? +q.get('cpu') : 0.45 });
    }
    if (/^[A-Za-z]{4}$/.test(q.get('sala') || '')) return this.scene.start('Online', { code: q.get('sala').toUpperCase() });   // enlace del QR
    this.scene.start('Title');
  }
}
