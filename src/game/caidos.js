// Objetos que caen al escenario: el kebab cura y la lata llena la barra. Los coge quien los pise.
import { GROUND_Y } from '../gfx/stages.js';
import { Sound } from '../audio/sound.js';
import { ARENA } from './Fighter.js';

const PINTA = {
  kebab: { col: { a: '#f2d29b', b: '#c98a45', c: '#7a3b1e', v: '#5fbf4a', r: '#e0402f', w: '#fff6e0', o: '#241018' }, px: [
    '....oooooo....', '..oovvrrvvoo..', '.ovrccvccrrvo.', '.occrcccvccco.', 'oavccwwccrccao', 'oaaccccwwccaao', '.oaabccccbaao.', '.oaaabbbbaaao.', '..oaaaaaaaao..', '..obaaaaaabo..', '...obaaaabo...', '...oobaaboo...', '....oobboo....', '......oo......'] },
  lata: { col: { a: '#d62828', b: '#8f1520', w: '#ffffff', g: '#d8dce6', d: '#8a93a8', o: '#241018', y: '#ffd23f' }, px: [
    '..oooooooo..', '.oggggggddo.', '.oddddddddo.', 'oaaaaaaaaabo', 'oawaaaaaaabo', 'oawaayyaaabo', 'oawayyaaaabo', 'oaaayyyyaabo', 'oaaaaayyaabo', 'oaaaayyaaabo', 'oaaaaaaaaabo', 'obbbbbbbbbbo', '.oddddddddo.', '..oooooooo..'] },
};
const EFECTO = {
  kebab: { txt: '+18 VIDA', color: '#7bff8a', fn: f => { f.hp = Math.min(f.maxHp, f.hp + 18); f.ghostHp = Math.max(f.hp, f.ghostHp); } },
  lata: { txt: '+ENERGÍA', color: '#3dd6ff', fn: f => { f.meter = Math.min(100, f.meter + 50); } },
};

export function texturas(scene) {
  for (const [k, { col, px }] of Object.entries(PINTA)) {
    if (scene.textures.exists('cae_' + k)) continue;
    const c = document.createElement('canvas'); c.width = px[0].length; c.height = px.length;
    const g = c.getContext('2d');
    px.forEach((f, y) => [...f].forEach((ch, x) => { if (col[ch]) { g.fillStyle = col[ch]; g.fillRect(x, y, 1, 1); } }));
    scene.textures.addCanvas('cae_' + k, c).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}

export class Caidos {
  constructor(scene) { this.s = scene; this.lista = []; texturas(scene); this.reiniciar(); }
  reiniciar() { this.lista.forEach(o => o.sprite.destroy()); this.lista = []; this.falta = 7 + Math.random() * 5; }
  soltar(tipo = Math.random() < 0.5 ? 'kebab' : 'lata', x = Phaser.Math.Between(ARENA.min + 30, ARENA.max - 30)) {
    const sprite = this.s.add.sprite(x, -20, 'cae_' + tipo, '__BASE').setScale(1.8).setDepth(9);
    this.lista.push({ tipo, x, y: -20, t: 0, sprite });
  }
  actualizar(dt) {
    this.falta -= dt;
    if (this.falta <= 0) { this.falta = 11 + Math.random() * 6; if (!this.lista.length) this.soltar(); }
    for (const o of this.lista) {
      const suelo = GROUND_Y - 13;
      if (o.y < suelo) { o.y = Math.min(suelo, o.y + 120 * dt); if (o.y === suelo) this.s.dust(o.x); } else o.t += dt;
      o.sprite.setPosition(o.x, o.y + (o.t ? Math.sin(o.t * 5) * 1.5 : 0));
      if (o.t > 5) o.sprite.setAlpha(Math.floor(o.t * 8) % 2 ? 0.35 : 1);
      // si los dos llegan a la vez, para el que tiene menos vida
      const quien = [this.s.p1, this.s.p2].filter(f => f.hp > 0 && f.state !== 'down' && Math.abs(f.x - o.x) < 22 && o.y > f.y - 60 * f.k / 2).sort((a, b) => a.hp - b.hp)[0];
      if (quien) { const e = EFECTO[o.tipo]; e.fn(quien); o.fuera = true; Sound.sfx('confirm'); this.s.flota(quien.x, quien.y - 118, e.txt, e.color); }
      else if (o.t > 7) o.fuera = true;
      if (o.fuera) o.sprite.destroy();
    }
    this.lista = this.lista.filter(o => !o.fuera);
  }
}
