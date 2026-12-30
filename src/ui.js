// Utilidades de interfaz
import { Sound } from './audio/sound.js';
import { Cam } from './camara/juego.js';
import { V } from './pantalla.js';

export const FONT = '"Press Start 2P"';
// la fuente no tiene mayúsculas acentuadas: las cambiamos por la letra sin tilde
export const fix = (str) => String(str).replace(/[ÁÀ]/g, 'A').replace(/[ÉÈ]/g, 'E').replace(/[ÍÌ]/g, 'I').replace(/[ÓÒ]/g, 'O').replace(/[ÚÙÜ]/g, 'U');

export function txt(scene, x, y, str, size = 8, color = '#ffffff', opts = {}) {
  const t = scene.add.text(x, y, fix(str), {
    resolution: 3, fontFamily: FONT, fontSize: size + 'px', color,
    stroke: opts.stroke || '#140c1c', strokeThickness: opts.strokeThickness ?? Math.max(2, Math.round(size / 4)),
    align: opts.align || 'center', lineSpacing: opts.lineSpacing ?? Math.round(size / 2),
    wordWrap: opts.wrap ? { width: opts.wrap } : undefined,
  });
  t.setOrigin(opts.ox ?? 0.5, opts.oy ?? 0.5);
  if (opts.shadow !== false) t.setShadow(0, Math.max(1, Math.round(size / 8)), '#000000', 0, true, true);
  if (opts.depth != null) t.setDepth(opts.depth);
  return t;
}

export function button(scene, x, y, label, onClick, { w = 150, h = 24, color = 0xe94560, size = 8 } = {}) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  const draw = (down) => {
    g.clear();
    g.fillStyle(0x000000, 0.6).fillRect(-w / 2 + 3, -h / 2 + 3, w, h);
    g.fillStyle(color, 1).fillRect(-w / 2, -h / 2 + (down ? 2 : 0), w, h);
    g.fillStyle(0xffffff, 0.25).fillRect(-w / 2, -h / 2 + (down ? 2 : 0), w, 3);
    g.lineStyle(2, 0x140c1c, 1).strokeRect(-w / 2, -h / 2 + (down ? 2 : 0), w, h);
  };
  draw(false);
  const t = txt(scene, 0, 1, label, size, '#ffffff');
  c.add([g, t]);
  c.setSize(w, h);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => { draw(true); t.y = 3; });
  c.on('pointerout', () => { draw(false); t.y = 1; });
  c.on('pointerup', () => { draw(false); t.y = 1; Sound.init(); Sound.sfx('confirm'); onClick(); });
  return c;
}

// pregunta a pantalla completa; devuelve el número de la opción
export function elegir(titulo, opciones) {
  return new Promise(bien => {
    const c = document.createElement('div'); c.id = 'elegir';
    const t = document.createElement('b'); t.textContent = titulo; c.append(t);
    opciones.forEach((o, i) => { const b = document.createElement('button'); b.textContent = o; b.onclick = () => { Sound.sfx('confirm'); c.remove(); bien(i); }; c.append(b); });
    document.body.append(c); c.querySelector('button').focus();
  });
}

// botón que enciende o apaga la cámara
export function camButton(scene, x, y, { w = 164, h = 22 } = {}) {
  let b, ocupado = false;
  const pinta = () => { b && b.destroy(); b = button(scene, x, y, 'CÁMARA: ' + (Cam.activa ? 'SÍ' : 'NO'), pulsa, { w, h, color: Cam.activa ? 0x2e8a5a : 0x555577 }); };
  const pulsa = async () => {
    if (ocupado) return; ocupado = true;
    if (Cam.activa) Cam.apagar(); else await Cam.encender();
    ocupado = false;
    if (scene.sys.isActive()) pinta();
  };
  pinta();
  return { pulsa };
}

export function typewriter(scene, textObj, full, speed = 28, onDone) {
  full = fix(full); let i = 0; textObj.setText('');
  const ev = scene.time.addEvent({
    delay: speed, loop: true, callback: () => {
      i++; textObj.setText(full.slice(0, i));
      if (full[i - 1] && full[i - 1] !== ' ' && i % 2) Sound.sfx('type');
      if (i >= full.length) { ev.remove(); onDone && onDone(); }
    },
  });
  return { skip: () => { if (i >= full.length) return; i = full.length; ev.remove(); textObj.setText(full); onDone && onDone(); }, get done() { return i >= full.length; } };
}

export function fadeTo(scene, key, data) {
  scene.cameras.main.fadeOut(220, 0, 0, 0);
  scene.cameras.main.once('camerafadeoutcomplete', () => scene.scene.start(key, data));
}

export function muteButton(scene, x = V.x1 - 18, y = 16) {
  const g = scene.add.graphics().setDepth(1000);
  const upd = () => {
    g.clear();
    g.fillStyle(0x000000, 0.45).fillRect(x - 11, y - 9, 22, 18);
    g.fillStyle(0xffffff, 1).fillRect(x - 7, y - 3, 4, 6).fillTriangle(x - 4, y - 3, x + 1, y - 7, x + 1, y + 7).fillTriangle(x - 4, y + 3, x + 1, y - 7, x + 1, y + 7);
    if (Sound.muted) { g.lineStyle(2, 0xff5a5a, 1).lineBetween(x + 3, y - 4, x + 9, y + 4).lineBetween(x + 9, y - 4, x + 3, y + 4); }
    else { g.fillStyle(0xffffff, 1).fillRect(x + 3, y - 2, 2, 4).fillRect(x + 6, y - 4, 2, 8); }
  };
  upd();
  const zone = scene.add.zone(x, y, 28, 24).setDepth(1001).setInteractive({ useHandCursor: true });
  zone.on('pointerup', (p, lx, ly, ev) => { ev && ev.stopPropagation(); Sound.init(); Sound.toggleMute(); upd(); });
  return zone;
}

// fondo de rayos animado (pantallas de menú)
export function rays(scene, colA = 0x2b1055, colB = 0x1a0b33, cx = 240, cy = 135) {
  const g = scene.add.graphics().setDepth(-10);
  let a = 0;
  scene.events.on('update', (t, d) => {
    if (!g.active) return;
    a += d * 0.00008; g.clear();
    g.fillStyle(colB, 1).fillRect(-80, 0, 640, 270);
    g.fillStyle(colA, 1);
    const n = 16;
    for (let i = 0; i < n; i++) {
      const a0 = a + (i / n) * Math.PI * 2, a1 = a0 + Math.PI / n;
      g.fillTriangle(cx, cy, cx + Math.cos(a0) * 600, cy + Math.sin(a0) * 600, cx + Math.cos(a1) * 600, cy + Math.sin(a1) * 600);
    }
  });
  return g;
}
