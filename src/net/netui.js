// Utilidades de interfaz para el modo online
import { Net } from './Net.js';
import { fadeTo } from '../ui.js';
import { V } from '../pantalla.js';

// <input> de HTML colocado encima del lienzo (para escribir nombre y código)
export function htmlInput(scene, { x, y, w = 160, h = 22, value = '', placeholder = '', maxLength = 10, upper = true }) {
  const el = document.createElement('input');
  el.type = 'text'; el.value = value; el.placeholder = placeholder; el.maxLength = maxLength;
  el.autocomplete = 'off'; el.spellcheck = false; el.setAttribute('autocapitalize', 'characters');
  el.className = 'net-input';
  document.body.appendChild(el);
  if (upper) el.addEventListener('input', () => { const p = el.selectionStart; el.value = el.value.toUpperCase(); el.setSelectionRange(p, p); });
  const place = () => {
    const r = scene.game.canvas.getBoundingClientRect(), k = r.width / V.w;
    Object.assign(el.style, { left: (r.left + (x - w / 2 - V.x0) * k) + 'px', top: (r.top + (y - h / 2) * k) + 'px', width: (w * k) + 'px', height: (h * k) + 'px', fontSize: Math.max(10, 8 * k) + 'px' });
  };
  place();
  const iv = setInterval(place, 300);
  window.addEventListener('resize', place);
  const kill = () => { clearInterval(iv); window.removeEventListener('resize', place); el.remove(); };
  scene.events.once('shutdown', kill);
  return el;
}

// ir a la pantalla que toca según el estado de la sala
export function goRoom(scene, room) {
  const key = Net.sceneFor(room);
  if (key === 'Versus') fadeTo(scene, 'Versus', Net.versusData(room));
  else fadeTo(scene, key);
}

// textura con el QR de un texto
export function qrTexture(scene, key, text) {
  if (scene.textures.exists(key)) return key;
  if (!window.qrcode) return null;
  const qr = window.qrcode(0, 'M'); qr.addData(text); qr.make();
  const n = qr.getModuleCount(), q = 2;
  const c = document.createElement('canvas'); c.width = c.height = n + q * 2;
  const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000000';
  for (let r = 0; r < n; r++) for (let cc = 0; cc < n; cc++) if (qr.isDark(r, cc)) x.fillRect(cc + q, r + q, 1, 1);
  scene.textures.addCanvas(key, c);
  return key;
}

export const joinLink = (code) => location.origin + location.pathname + '?sala=' + code;
