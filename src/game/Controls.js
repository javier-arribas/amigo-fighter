// Entrada unificada: teclado + controles táctiles (cruceta virtual + 3 botones) + cámara
import { Cam } from '../camara/juego.js';
import { V, alAncho } from '../pantalla.js';
const KEYS = ['left', 'right', 'up', 'down', 'punch', 'kick', 'special'];

export function emptyInput() {
  const held = {}, pressed = {};
  KEYS.forEach(k => { held[k] = false; pressed[k] = false; });
  return { held, pressed };
}

export class Controls {
  // jugador: a quién mira la cámara (0 o 1) · teclado: false para el segundo jugador
  constructor(scene, { touch, jugador = 0, teclado = true }) {
    this.jugador = jugador;
    this.scene = scene;
    this.input = emptyInput();
    this.prev = {};
    const K = Phaser.Input.Keyboard.KeyCodes;
    const kb = teclado && scene.input.keyboard;
    this.keys = kb ? {
      left: [kb.addKey(K.LEFT), kb.addKey(K.A)],
      right: [kb.addKey(K.RIGHT), kb.addKey(K.D)],
      up: [kb.addKey(K.UP), kb.addKey(K.W)],
      down: [kb.addKey(K.DOWN), kb.addKey(K.S)],
      punch: [kb.addKey(K.J), kb.addKey(K.Z)],
      kick: [kb.addKey(K.K), kb.addKey(K.X)],
      special: [kb.addKey(K.L), kb.addKey(K.C)],
    } : null;
    this.touch = touch;
    if (touch) this.buildTouch();
  }

  buildTouch() {
    const s = this.scene;
    // objetivos grandes: en un iPhone horizontal (844x390) la escala es ~x1.45
    this.pad = { x: 68, y: 204, r: 44 };
    this.btns = [
      { k: 'punch', x: 368, y: 226, r: 25, label: 'P', col: 0xff5a5a },
      { k: 'kick', x: 430, y: 204, r: 25, label: 'K', col: 0x4fa3ff },
      { k: 'special', x: 404, y: 148, r: 22, label: '★', col: 0xffd23f },
    ];
    this.g = s.add.graphics().setDepth(900);
    this.labels = this.btns.map(b => s.add.text(b.x, b.y + 1, b.label, { fontFamily: '"Press Start 2P"', resolution: 3, fontSize: '12px', color: '#ffffff' }).setOrigin(0.5).setDepth(901).setAlpha(0.9));
    this.knob = { x: 0, y: 0 };
    const x = this.btns.map(b => b.x);
    alAncho(s, () => { this.pad.x = V.x0 + 68; this.btns.forEach((b, i) => { b.x = x[i] + V.x1 - 480; this.labels[i].x = b.x; }); });
  }

  readTouch(raw) {
    const s = this.scene;
    this.knob.x = 0; this.knob.y = 0;
    this.btns.forEach(b => b.down = false);
    const ptrs = s.input.manager.pointers;
    for (const p of ptrs) {
      if (!p.isDown) continue;
      const {x,y} = s.cameras.main.getWorldPoint(p.x,p.y);
      if (x < 220 && y > 90) {
        // cruceta flotante: la mitad izquierda entera sirve
        let dx = x - this.pad.x, dy = y - this.pad.y;
        const len = Math.hypot(dx, dy);
        if (len > this.pad.r) { dx *= this.pad.r / len; dy *= this.pad.r / len; }
        this.knob.x = dx; this.knob.y = dy;
        if (dx > 11) raw.right = true;
        if (dx < -11) raw.left = true;
        if (dy < -18) raw.up = true;
        if (dy > 15) raw.down = true;
        continue;
      }
      // cada dedo pulsa el botón más cercano (si está razonablemente cerca)
      let best = null, bd = 1e9;
      for (const b of this.btns) { const d = Math.hypot(x - b.x, y - b.y) - b.r; if (d < bd) { bd = d; best = b; } }
      if (best && bd < 16) { raw[best.k] = true; best.down = true; }
    }
    this.drawTouch();
  }

  drawTouch() {
    const g = this.g; g.clear();
    const { x, y, r } = this.pad;
    g.fillStyle(0x000000, 0.28).fillCircle(x, y, r + 6);
    g.lineStyle(1.5, 0xffffff, 0.35).strokeCircle(x, y, r + 6);
    g.fillStyle(0xffffff, 0.15);
    g.fillTriangle(x - r + 2, y, x - r + 12, y - 7, x - r + 12, y + 7);
    g.fillTriangle(x + r - 2, y, x + r - 12, y - 7, x + r - 12, y + 7);
    g.fillTriangle(x, y - r + 2, x - 7, y - r + 12, x + 7, y - r + 12);
    g.fillTriangle(x, y + r - 2, x - 7, y + r - 12, x + 7, y + r - 12);
    g.fillStyle(0xffffff, 0.55).fillCircle(x + this.knob.x, y + this.knob.y, 17);
    g.lineStyle(1.5, 0x000000, 0.4).strokeCircle(x + this.knob.x, y + this.knob.y, 17);
    for (const b of this.btns) {
      g.fillStyle(0x000000, 0.35).fillCircle(b.x + 2, b.y + 3, b.r);
      g.fillStyle(b.col, b.down ? 0.95 : 0.45).fillCircle(b.x, b.y + (b.down ? 2 : 0), b.r);
      g.lineStyle(1.5, 0xffffff, b.down ? 0.9 : 0.5).strokeCircle(b.x, b.y + (b.down ? 2 : 0), b.r);
    }
  }

  setVisible(v) { if (this.g) { this.g.setVisible(v); this.labels.forEach(l => l.setVisible(v)); } }

  update() {
    const raw = {}; KEYS.forEach(k => raw[k] = false);
    if (this.keys) for (const k of KEYS) raw[k] = this.keys[k].some(key => key.isDown);
    if (this.touch) this.readTouch(raw);
    const cam = Cam.acciones(this.jugador);
    if (cam) for (const k of KEYS) raw[k] ||= cam[k];
    for (const k of KEYS) {
      this.input.pressed[k] = raw[k] && !this.prev[k];
      this.input.held[k] = raw[k];
      this.prev[k] = raw[k];
    }
    return this.input;
  }
}
