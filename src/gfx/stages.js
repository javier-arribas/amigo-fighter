// Escenarios pixel art generados por código (480x270)
import { shade } from './sprites.js';

export const W = 480, H = 270, FLOOR_Y = 206, GROUND_Y = 242;

function rng(seed) { let s = 0; for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

const THEMES = {
  oficina:  { sky: ['#1b2a4a', '#3e5c8a'], wall: '#c9c2b2', floor: '#6b5b4b', floor2: '#5a4b3d' },
  calle:    { sky: ['#0b0f2a', '#5b2a6e'], floor: '#4a4a55', floor2: '#3c3c46' },
  bar:      { sky: ['#2a1410', '#5a2e1c'], wall: '#7a3b22', floor: '#5c3a22', floor2: '#4a2e1a' },
  parque:   { sky: ['#4aa3df', '#bfe6ff'], floor: '#6aa84f', floor2: '#5a9440' },
  gimnasio: { sky: ['#2b2b33', '#45454f'], wall: '#55555f', floor: '#b07a45', floor2: '#9a6a3b' },
  azotea:   { sky: ['#06061a', '#2b1f5e'], floor: '#5d5d6b', floor2: '#4f4f5c' },
  navidad:  { sky: ['#050a1e', '#1b2d5a'], floor: '#e8f0ff', floor2: '#cfdcf2' },
  lunes:    { sky: ['#ff7b54', '#ffd56b'], wall: '#9aa0a6', floor: '#565c63', floor2: '#4a4f55' },
  playa:    { sky: ['#ff9a5a', '#ffe0a3'], floor: '#e9cf8f', floor2: '#dcbf7c' },
  garaje:   { sky: ['#1e1e24', '#34343e'], wall: '#4b4b55', floor: '#5f5f66', floor2: '#53535a' },
  dojo:       { sky: ['#3a2416', '#5a3a22'], wall: '#e9dcc0', floor: '#c9b46a', floor2: '#a8944e' },
  comisaria:  { sky: ['#2a3442', '#3c4a5e'], wall: '#9fb3c8', floor: '#6e7884', floor2: '#5e6772' },
  panaderia:  { sky: ['#5a3018', '#7a4524'], wall: '#f2d9a6', floor: '#b5835a', floor2: '#9c6e48' },
  farmacia:   { sky: ['#cfe8dc', '#e8f5ee'], wall: '#e6f2ec', floor: '#a9b8b0', floor2: '#95a49c' },
  estadio:    { sky: ['#05081a', '#1a2450'], floor: '#3f9a3a', floor2: '#358a31' },
  discoteca:  { sky: ['#0a0418', '#24103e'], floor: '#2a1440', floor2: '#ff3c8e' },
  tenis:      { sky: ['#5fb0ea', '#cdeaff'], floor: '#3a72b8', floor2: '#2f62a0' },
  cohetes:    { sky: ['#1a1240', '#ff8a5a'], floor: '#b88a5a', floor2: '#a0764a' },
  servidores: { sky: ['#05080c', '#0e1620'], wall: '#141c26', floor: '#1c2632', floor2: '#2a3a4c' },
  cuartel:    { sky: ['#7fb0d8', '#e6d6a8'], floor: '#8a7650', floor2: '#76643f' },
  grafiti:    { sky: ['#0b0a1e', '#2a1f48'], floor: '#3e3e48', floor2: '#34343c' },
  parqueNoche:{ sky: ['#04061a', '#1a2348'], floor: '#2f4a2a', floor2: '#283f24' },
  plato:      { sky: ['#0a0a14', '#1a1a2a'], wall: '#1c2a5a', floor: '#2a2a36', floor2: '#23232e' },
  barrio:     { sky: ['#ff8a5a', '#ffd08a'], floor: '#7a7a80', floor2: '#6c6c72' },
  olimpo:     { sky: ['#6ab0ff', '#fff2c8'], floor: '#e8e2d0', floor2: '#d8d0b8' },
  parrilla:   { sky: ['#12061a', '#5a1a1a'], floor: '#6a4a3a', floor2: '#5a3c2e' },
};

export function drawStage(scene, key, stage) {
  if (scene.textures.exists(key)) return;
  const th = THEMES[stage.tema] || THEMES.calle;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const R = rng(key);
  const px = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  // cielo por bandas con tramado
  const bands = 10;
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    const col = mix(th.sky[0], th.sky[1], t);
    const y0 = Math.floor(i * FLOOR_Y / bands), y1 = Math.floor((i + 1) * FLOOR_Y / bands);
    px(0, y0, W, y1 - y0, col);
    if (i < bands - 1) { const nx = mix(th.sky[0], th.sky[1], (i + 1) / (bands - 1)); for (let x = 0; x < W; x += 2) px(x + ((y1 >> 0) % 2), y1 - 1, 1, 1, nx); }
  }

  const skyline = (base, colA, lit, count = 14) => {
    let x = -10;
    while (x < W) {
      const w = 26 + Math.floor(R() * 40), h = 40 + Math.floor(R() * 100);
      px(x, base - h, w, h, colA);
      px(x + w - 3, base - h, 3, h, shade(colA, -0.25));
      for (let wy = base - h + 6; wy < base - 8; wy += 9) for (let wx = x + 4; wx < x + w - 6; wx += 7) if (R() < 0.45) px(wx, wy, 3, 4, lit);
      if (R() < 0.3) px(x + w / 2, base - h - 10, 1, 10, colA);
      x += w + Math.floor(R() * 6);
    }
  };
  const stars = (n, col = '#ffffff') => { for (let i = 0; i < n; i++) px(R() * W, R() * 120, 1, 1, R() < 0.2 ? '#ffe66d' : col); };
  const moon = (x, y, r, col = '#fff6d5') => { for (let yy = -r; yy <= r; yy++) { const w = Math.floor(Math.sqrt(r * r - yy * yy)); px(x - w, y + yy, w * 2, 1, col); } px(x - r / 3, y - r / 4, 3, 3, shade(col, -0.15)); px(x + r / 4, y + r / 4, 4, 3, shade(col, -0.15)); };
  const sign = (x, y, text, col) => {
    text = text.replace(/[ÁÀ]/g, 'A').replace(/[ÉÈ]/g, 'E').replace(/[ÍÌ]/g, 'I').replace(/[ÓÒ]/g, 'O').replace(/[ÚÙÜ]/g, 'U');
    px(x - 3, y - 3, text.length * 9 + 6, 16, '#111'); px(x - 2, y - 2, text.length * 9 + 4, 14, shade(col, -0.6));
    ctx.fillStyle = col; ctx.font = '8px "Press Start 2P"'; ctx.textBaseline = 'top'; ctx.fillText(text, x + 1, y + 1);
  };
  const windowGrid = (x, y, w, h, nightA, nightB) => {
    px(x - 4, y - 4, w + 8, h + 8, '#2f2f38'); px(x, y, w, h, nightA);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    let bx = x; while (bx < x + w) { const bw = 14 + R() * 20, bh = 20 + R() * (h - 10); px(bx, y + h - bh, bw, bh, nightB); for (let wy = y + h - bh + 4; wy < y + h; wy += 6) for (let wx = bx + 2; wx < bx + bw - 3; wx += 5) if (R() < 0.4) px(wx, wy, 2, 3, '#ffd86b'); bx += bw + 2; }
    ctx.restore();
    for (let i = 1; i < 3; i++) px(x + (w * i) / 3, y, 2, h, '#2f2f38');
  };

  switch (stage.tema) {
    case 'oficina': {
      px(0, 0, W, FLOOR_Y, th.wall); px(0, 0, W, 14, shade(th.wall, -0.2));
      for (let i = 0; i < 3; i++) windowGrid(30 + i * 160, 34, 110, 80, '#162447', '#1f4068');
      for (let i = 0; i < 6; i++) { px(20 + i * 80, 6, 40, 4, '#fffbe6'); }
      for (let i = 0; i < 4; i++) { const x = 20 + i * 120; px(x, 150, 70, 6, '#8d6e63'); px(x + 4, 156, 4, 50, '#5d4037'); px(x + 62, 156, 4, 50, '#5d4037'); px(x + 20, 128, 30, 20, '#222'); px(x + 22, 130, 26, 15, '#4fc3f7'); px(x + 33, 148, 4, 3, '#222'); }
      px(440, 150, 18, 56, '#3e7d3a'); px(436, 130, 26, 26, '#4caf50'); px(442, 190, 14, 16, '#8d6e63');
      sign(190, 120, stage.nombre.slice(0, 18), '#ffeb3b');
      break;
    }
    case 'calle': {
      stars(60); moon(400, 40, 14);
      skyline(FLOOR_Y, '#1c1838', '#ffd86b'); skyline(FLOOR_Y, '#2a2350', '#ff9f43');
      px(0, FLOOR_Y - 12, W, 12, '#3a3a44');
      for (let x = 30; x < W; x += 140) { px(x, 120, 3, 86, '#222'); px(x - 6, 118, 15, 4, '#222'); px(x - 4, 122, 11, 3, '#fff3b0'); }
      sign(60, 90, 'BAR', '#ff4fa3'); sign(300, 100, 'OPEN 24H', '#4fffd2');
      break;
    }
    case 'bar': {
      px(0, 0, W, FLOOR_Y, th.wall);
      for (let y = 0; y < FLOOR_Y; y += 12) for (let x = (y / 12) % 2 ? 0 : 12; x < W; x += 24) px(x, y, 22, 10, shade(th.wall, -0.08));
      for (let s = 0; s < 3; s++) { px(40, 40 + s * 32, 400, 4, '#3e2116'); for (let b = 0; b < 22; b++) { const bx = 46 + b * 18 + R() * 4; const col = ['#2e7d32', '#8e24aa', '#f9a825', '#c62828', '#e0e0e0'][Math.floor(R() * 5)]; px(bx, 22 + s * 32, 7, 18, col); px(bx + 2, 16 + s * 32, 3, 6, col); px(bx + 1, 26 + s * 32, 2, 8, shade(col, 0.4)); } }
      px(0, 150, W, 56, '#4e2a16'); px(0, 146, W, 6, '#8d5a3a'); px(0, 152, W, 2, '#2a140a');
      for (let x = 50; x < W; x += 130) { px(x, 0, 2, 20, '#111'); px(x - 10, 20, 22, 8, '#e0a040'); px(x - 6, 28, 14, 3, '#fff3b0'); }
      sign(170, 120, stage.nombre.slice(0, 18), '#ffd166');
      break;
    }
    case 'parque': {
      moon(410, 40, 18, '#fff3b0');
      for (let i = 0; i < 4; i++) { const cx = 40 + i * 120 + R() * 30, cy = 30 + R() * 30; px(cx, cy, 40, 10, '#ffffff'); px(cx + 8, cy - 6, 24, 8, '#ffffff'); }
      for (let x = 0; x < W; x++) { const h = 30 + Math.sin(x / 50) * 14 + Math.sin(x / 17) * 4; px(x, FLOOR_Y - h, 1, h, '#4f8f3a'); }
      for (let i = 0; i < 7; i++) { const x = 20 + i * 70 + R() * 20; px(x + 8, 120, 8, 86, '#6d4c41'); px(x - 10, 80, 44, 44, '#2e7d32'); px(x - 4, 70, 32, 20, '#388e3c'); px(x, 86, 10, 8, '#43a047'); }
      px(200, 175, 80, 5, '#8d6e63'); px(204, 180, 4, 26, '#5d4037'); px(272, 180, 4, 26, '#5d4037'); px(200, 165, 80, 4, '#8d6e63');
      break;
    }
    case 'gimnasio': {
      px(0, 0, W, FLOOR_Y, th.wall);
      for (let i = 0; i < 4; i++) { px(20 + i * 118, 30, 100, 110, '#9fb8c8'); px(24 + i * 118, 34, 92, 102, '#c7dbe6'); px(30 + i * 118, 40, 20, 90, 'rgba(255,255,255,0.35)'); }
      px(0, 150, W, 8, '#33333b');
      for (let i = 0; i < 9; i++) { const x = 30 + i * 48; px(x, 166, 30, 4, '#222'); px(x - 4, 160, 6, 16, '#111'); px(x + 28, 160, 6, 16, '#111'); }
      sign(150, 176, 'NO PAIN NO GAIN', '#ff5252');
      break;
    }
    case 'azotea': {
      stars(120); moon(80, 50, 20);
      skyline(FLOOR_Y + 10, '#151233', '#ffd86b'); skyline(FLOOR_Y + 10, '#221c4a', '#7ee8fa');
      px(0, FLOOR_Y - 18, W, 18, '#3d3d4a'); for (let x = 0; x < W; x += 16) px(x, FLOOR_Y - 26, 3, 10, '#2b2b36'); px(0, FLOOR_Y - 26, W, 3, '#2b2b36');
      px(370, 80, 50, 60, '#6d4c41'); px(366, 76, 58, 8, '#4e342e'); px(375, 140, 4, 50, '#3e2723'); px(410, 140, 4, 50, '#3e2723');
      break;
    }
    case 'navidad': {
      stars(90); moon(420, 36, 12);
      for (let x = 0; x < W; x++) { const h = 44 + Math.sin(x / 40) * 10; px(x, FLOOR_Y - h, 1, h, '#c9d8f0'); }
      for (let i = 0; i < 6; i++) { const x = 20 + i * 85; px(x, 110, 50, 60, '#5a2a1a'); px(x - 4, 100, 58, 12, '#f0f6ff'); px(x + 18, 140, 14, 30, '#3a160c'); px(x + 6, 120, 10, 10, '#ffd86b'); px(x + 34, 120, 10, 10, '#ffd86b'); }
      // árbol
      const tx = 240; for (let i = 0; i < 6; i++) { const w = 12 + i * 10; px(tx - w / 2, 70 + i * 18, w, 20, i % 2 ? '#1b5e20' : '#2e7d32'); }
      px(tx - 5, 178, 10, 28, '#5d4037'); px(tx - 4, 60, 8, 8, '#ffeb3b');
      for (let i = 0; i < 18; i++) px(tx - 30 + R() * 60, 80 + R() * 90, 3, 3, ['#ff5252', '#ffd740', '#40c4ff', '#ffffff'][i % 4]);
      for (let i = 0; i < 4; i++) { const gx = 200 + i * 22; const col = ['#e53935', '#43a047', '#1e88e5', '#fdd835'][i]; px(gx, 190, 16, 16, col); px(gx + 7, 190, 2, 16, '#fff'); px(gx, 196, 16, 2, '#fff'); }
      for (let i = 0; i < 120; i++) px(R() * W, R() * FLOOR_Y, 1, 1, '#ffffff');
      break;
    }
    case 'lunes': {
      px(0, 0, W, FLOOR_Y, th.wall);
      windowGrid(20, 30, 140, 100, '#ff9966', '#cc5c3b');
      // calendario gigante
      px(190, 24, 110, 120, '#ffffff'); px(190, 24, 110, 30, '#e53935'); px(194, 16, 6, 14, '#555'); px(290, 16, 6, 14, '#555');
      ctx.fillStyle = '#fff'; ctx.font = '8px "Press Start 2P"'; ctx.textBaseline = 'top'; ctx.fillText('DICIEMBRE', 210, 35);
      ctx.fillStyle = '#e53935'; ctx.font = '16px "Press Start 2P"'; ctx.fillText('LUNES', 206, 74);
      ctx.fillStyle = '#333'; ctx.font = '24px "Press Start 2P"'; ctx.fillText('8:00', 198, 104);
      // reloj
      px(340, 40, 60, 60, '#333'); px(344, 44, 52, 52, '#f5f5f5'); px(369, 50, 2, 21, '#111'); px(369, 69, 18, 2, '#111');
      for (let i = 0; i < 4; i++) { const x = 330 + i * 38; px(x, 150, 30, 56, '#7f8c8d'); px(x + 4, 160, 22, 4, '#555'); px(x + 4, 180, 22, 4, '#555'); }
      break;
    }
    case 'playa': {
      moon(380, 70, 26, '#fff1b8');
      for (let y = 120; y < FLOOR_Y; y += 4) px(0, y, W, 4, mix('#2a7fd4', '#58b8ff', (y - 120) / 90));
      for (let i = 0; i < 40; i++) px(R() * W, 124 + R() * 80, 8, 1, '#bfe8ff');
      px(0, FLOOR_Y - 6, W, 6, '#f6e3b0');
      const palm = (x) => { for (let i = 0; i < 12; i++) px(x + i * 1.2, 100 + i * 9, 7, 10, '#8d6e63'); px(x - 24, 92, 30, 6, '#2e7d32'); px(x + 4, 90, 34, 6, '#388e3c'); px(x - 14, 86, 22, 6, '#43a047'); px(x - 4, 100, 8, 8, '#5d4037'); };
      palm(40); palm(420);
      px(250, 150, 4, 56, '#ddd'); px(220, 140, 64, 14, '#e53935'); px(236, 140, 16, 14, '#fff');
      break;
    }
    case 'garaje': {
      px(0, 0, W, FLOOR_Y, th.wall);
      for (let y = 20; y < 150; y += 8) px(110, y, 260, 6, '#6b6b75');
      px(106, 16, 268, 4, '#333');
      for (let i = 0; i < 5; i++) { px(14, 40 + i * 30, 70, 3, '#3a3a3a'); px(396, 40 + i * 30, 70, 3, '#3a3a3a'); for (let k = 0; k < 4; k++) { px(18 + k * 16, 30 + i * 30, 10, 10, ['#e74c3c', '#f1c40f', '#3498db', '#95a5a6'][(i + k) % 4]); px(400 + k * 16, 30 + i * 30, 10, 10, ['#16a085', '#e67e22', '#9b59b6', '#bdc3c7'][(i + k) % 4]); } }
      px(150, 170, 60, 36, '#222'); px(156, 176, 48, 24, '#c0392b'); px(260, 176, 70, 30, '#111'); px(266, 182, 58, 18, '#2980b9');
      sign(190, 60, stage.nombre.slice(0, 14), '#f1c40f');
      break;
    }
    case 'dojo': {
      px(0, 0, W, FLOOR_Y, th.wall);
      for (let x = 0; x < W; x += 60) { px(x, 0, 6, FLOOR_Y, '#5a3a22'); }
      px(0, 0, W, 10, '#5a3a22'); px(0, 140, W, 6, '#5a3a22');
      for (let x = 6; x < W; x += 60) for (let y = 10; y < 140; y += 26) px(x, y, 54, 2, '#cdbd9a');
      for (let x = 6; x < W; x += 60) for (let k = 1; k < 3; k++) px(x + k * 18, 10, 2, 130, '#cdbd9a');
      // pergamino con el sol
      px(206, 20, 68, 104, '#f7f0dc'); px(202, 16, 76, 6, '#5a3a22'); px(202, 122, 76, 6, '#5a3a22');
      moon(240, 62, 18, '#d83a3a');
      ctx.fillStyle = '#1b1b1b'; ctx.font = '8px "Press Start 2P"'; ctx.textBaseline = 'top'; ctx.fillText('OSU', 228, 96);
      for (let i = 0; i < 2; i++) { const x = i ? 400 : 40; px(x, 160, 40, 46, '#7a2e1a'); px(x + 4, 150, 32, 12, '#a0402a'); px(x + 16, 140, 8, 10, '#ffd86b'); }
      break;
    }
    case 'comisaria': {
      px(0, 0, W, FLOOR_Y, th.wall);
      // tallímetro de rueda de reconocimiento
      px(120, 20, 240, 160, '#d9e2ea');
      for (let i = 0; i <= 8; i++) { const y = 28 + i * 18; px(120, y, 240, 1, '#4a5a6a'); ctx.fillStyle = '#4a5a6a'; ctx.font = '8px "Press Start 2P"'; ctx.textBaseline = 'top'; ctx.fillText(String(200 - i * 10), 124, y + 3); }
      for (let i = 0; i < 4; i++) { const x = 160 + i * 54; px(x, 168, 26, 12, '#1c2a4a'); ctx.fillStyle = '#ffffff'; ctx.fillText(String(i + 1), x + 9, 170); }
      // carteles SE BUSCA
      for (let i = 0; i < 2; i++) { const x = i ? 392 : 22; px(x, 40, 64, 80, '#f2e6c4'); px(x + 16, 62, 32, 32, '#c9b48a'); px(x + 24, 66, 16, 16, '#8a7050'); ctx.fillStyle = '#7a1010'; ctx.font = '8px "Press Start 2P"'; ctx.fillText('SE', x + 24, 44); ctx.fillText('BUSCA', x + 12, 52); }
      px(0, 0, W, 10, '#2f5fb3'); sign(196, 0, 'POLICIA', '#ffffff');
      for (let x = 30; x < W; x += 160) { px(x, 10, 30, 4, '#fffbe6'); }
      break;
    }
    case 'panaderia': {
      px(0, 0, W, FLOOR_Y, th.wall);
      for (let y = 0; y < FLOOR_Y; y += 10) px(0, y, W, 1, shade(th.wall, -0.06));
      for (let s = 0; s < 3; s++) {
        const y = 40 + s * 34; px(30, y, 420, 4, '#6d4128');
        for (let b = 0; b < 14; b++) {
          const x = 36 + b * 30 + R() * 4, kind = Math.floor(R() * 3);
          if (kind === 0) { px(x, y - 8, 24, 7, '#d38b35'); px(x + 2, y - 9, 20, 2, '#e9ac5a'); for (let k = 0; k < 3; k++) px(x + 4 + k * 7, y - 7, 3, 1, '#f6d79a'); }
          else if (kind === 1) { px(x + 2, y - 12, 18, 11, '#c07a30'); px(x, y - 9, 22, 8, '#c07a30'); px(x + 4, y - 12, 12, 3, '#e0a050'); }
          else { px(x + 4, y - 10, 14, 9, '#e8b060'); px(x + 6, y - 12, 10, 3, '#f6d79a'); }
        }
      }
      px(0, 156, W, 50, '#8a5a3a'); px(0, 152, W, 6, '#b07a50'); px(40, 162, 400, 30, '#cfeaf2'); px(40, 162, 400, 2, '#ffffff');
      sign(150, 8, 'PANADERIA', '#ffd23f'); sign(330, 120, 'SIN GLUTEN: 0', '#ff5a5a');
      break;
    }
    case 'farmacia': {
      px(0, 0, W, FLOOR_Y, th.wall);
      for (let s = 0; s < 4; s++) { const y = 30 + s * 28; px(20, y + 20, 160, 3, '#9aa9a2'); px(300, y + 20, 160, 3, '#9aa9a2'); for (let b = 0; b < 10; b++) { const col = ['#ff5d8f', '#5ad1ff', '#ffd23f', '#3aa56b', '#ffffff'][Math.floor(R() * 5)]; px(24 + b * 16, y + 8, 12, 12, col); px(24 + b * 16, y + 8, 12, 3, shade(col, -0.25)); px(304 + b * 16, y + 8, 12, 12, col); px(304 + b * 16, y + 14, 12, 2, '#ffffff'); } }
      // cruz verde luminosa
      px(214, 24, 52, 52, '#0e3a22'); px(232, 30, 16, 40, '#3dff8a'); px(220, 42, 40, 16, '#3dff8a'); px(236, 34, 8, 32, '#c8ffe0'); px(224, 46, 32, 8, '#c8ffe0');
      // portería al fondo (Tadeo es portero)
      px(200, 100, 80, 3, '#ffffff'); px(200, 100, 3, 56, '#ffffff'); px(277, 100, 3, 56, '#ffffff');
      for (let x = 204; x < 277; x += 6) px(x, 103, 1, 53, '#cfd8d4'); for (let y = 106; y < 156; y += 6) px(203, y, 74, 1, '#cfd8d4');
      px(0, 156, W, 50, '#3aa56b'); px(0, 152, W, 6, '#5ac58b');
      sign(186, 168, 'FARMACIA', '#ffffff');
      break;
    }
    case 'estadio': {
      const col = stage.color || '#d4202c';
      stars(40);
      // gradas con público
      for (let r = 0; r < 9; r++) {
        const y = 70 + r * 12; px(0, y, W, 12, r % 2 ? '#1c2238' : '#232a44');
        for (let x = 2; x < W; x += 5) { const c = R() < 0.5 ? col : R() < 0.6 ? '#f4f4f4' : ['#ffd23f', '#3a72b8', '#e8b896'][Math.floor(R() * 3)]; px(x + R() * 2, y + 3 + R() * 2, 3, 4, c); px(x + R() * 2, y + 1, 2, 2, '#e0aa82'); }
      }
      px(0, 176, W, 30, '#2a2a36'); for (let x = 0; x < W; x += 60) { px(x + 4, 180, 52, 20, x % 120 ? col : '#f4f4f4'); }
      sign(160, 184, stage.nombre.slice(0, 16), col === '#f4f4f4' ? '#1e88e5' : '#ffffff');
      // focos
      for (const x of [40, 440]) { px(x - 2, 10, 4, 60, '#555'); px(x - 18, 4, 36, 14, '#333'); for (let k = 0; k < 4; k++) px(x - 16 + k * 9, 6, 7, 10, '#fff7c0'); }
      break;
    }
    case 'discoteca': {
      // haces de luz
      const beams = [['#ff3c8e', 60], ['#3dd6ff', 200], ['#ffd23f', 330], ['#7bff8a', 430]];
      ctx.globalAlpha = 0.18; for (const [c, x] of beams) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(240, 0); ctx.lineTo(x - 40, FLOOR_Y); ctx.lineTo(x + 40, FLOOR_Y); ctx.closePath(); ctx.fill(); } ctx.globalAlpha = 1;
      // bola de discoteca
      moon(240, 26, 14, '#d8d8e8'); for (let i = 0; i < 20; i++) px(228 + R() * 24, 14 + R() * 24, 2, 2, ['#ffffff', '#9fe0ff', '#ff9ad0'][i % 3]);
      // altavoces y cabina de DJ
      for (const x of [20, 400]) { px(x, 90, 60, 116, '#111'); px(x + 4, 94, 52, 108, '#1e1e26'); moon(x + 30, 125, 16, '#333'); moon(x + 30, 125, 7, '#555'); moon(x + 30, 178, 12, '#333'); moon(x + 30, 178, 5, '#555'); }
      px(160, 130, 160, 50, '#1a1a22'); px(160, 126, 160, 6, '#ff3c8e'); moon(205, 146, 12, '#222'); moon(205, 146, 3, '#ff3c8e'); moon(275, 146, 12, '#222'); moon(275, 146, 3, '#3dd6ff'); px(232, 138, 16, 24, '#333'); for (let i = 0; i < 4; i++) px(235, 141 + i * 5, 10, 2, ['#7bff8a', '#ffd23f', '#ff3c8e', '#3dd6ff'][i]);
      sign(170, 60, 'DROP THE BEAT', '#ff3c8e');
      break;
    }
    case 'tenis': {
      for (let i = 0; i < 3; i++) { const cx = 60 + i * 150 + R() * 30, cy = 26 + R() * 20; px(cx, cy, 40, 10, '#ffffff'); px(cx + 8, cy - 6, 24, 8, '#ffffff'); }
      // gradas y valla
      px(0, 96, W, 40, '#2e5a3a'); for (let x = 0; x < W; x += 4) px(x, 100 + (x % 8 ? 10 : 0), 3, 4, ['#f4f4f4', '#ffd23f', '#e63946', '#5ad1ff'][Math.floor(R() * 4)]);
      px(0, 136, W, 70, '#1f6b3a'); for (let x = 0; x < W; x += 8) px(x, 136, 1, 70, '#2a8048'); for (let y = 140; y < FLOOR_Y; y += 8) px(0, y, W, 1, '#2a8048');
      // silla del juez
      px(380, 120, 4, 86, '#ddd'); px(404, 120, 4, 86, '#ddd'); px(376, 112, 36, 8, '#2a9d8f'); px(380, 96, 28, 16, '#2a9d8f');
      sign(150, 150, 'SET POINT', '#d7f23a');
      break;
    }
    case 'cohetes': {
      stars(40);
      for (let x = 0; x < W; x++) { const h = 20 + Math.sin(x / 60) * 10 + Math.sin(x / 13) * 3; px(x, FLOOR_Y - h, 1, h, '#5a3a4a'); }
      // torre y cohete
      const rx = 300;
      for (let y = 30; y < FLOOR_Y; y += 10) { px(rx + 40, y, 3, 10, '#888'); px(rx + 62, y, 3, 10, '#888'); px(rx + 40, y, 25, 2, '#777'); }
      px(rx, 50, 28, 140, '#eef0f4'); px(rx, 50, 6, 140, '#ffffff'); px(rx + 22, 50, 6, 140, '#c8ccd4');
      px(rx + 4, 34, 20, 16, '#ff8c1a'); px(rx + 8, 24, 12, 10, '#ff8c1a'); px(rx + 12, 18, 4, 6, '#ff8c1a');
      px(rx - 10, 160, 10, 30, '#ff8c1a'); px(rx + 28, 160, 10, 30, '#ff8c1a');
      px(rx + 8, 80, 12, 12, '#5ad1ff'); px(rx + 6, 110, 16, 4, '#1b1b1b');
      ctx.fillStyle = '#1b1b1b'; ctx.font = '8px "Press Start 2P"'; ctx.textBaseline = 'top'; ctx.fillText('AF-1', rx + 0, 124);
      px(rx - 20, 190, 70, 16, '#555');
      sign(40, 60, 'T-10', '#ff8c1a'); sign(40, 84, 'IGNICION', '#7bff8a');
      break;
    }
    case 'servidores': {
      px(0, 0, W, FLOOR_Y, th.wall);
      for (let i = 0; i < 8; i++) {
        const x = 8 + i * 60; px(x, 30, 48, 176, '#0a0e14'); px(x + 2, 32, 44, 172, '#1a222e');
        for (let y = 38; y < 196; y += 10) { px(x + 4, y, 40, 8, '#232d3c'); px(x + 6, y + 3, 2, 2, R() < 0.7 ? '#3dff8a' : '#ff3c3c'); px(x + 10, y + 3, 2, 2, R() < 0.5 ? '#3dd6ff' : '#1a222e'); for (let k = 0; k < 5; k++) px(x + 18 + k * 5, y + 2, 3, 4, '#151c26'); }
      }
      px(0, 0, W, 24, '#0a0e14'); for (let x = 0; x < W; x += 12) px(x, 20, 8, 2, '#3dff8a');
      ctx.fillStyle = '#3dff8a'; ctx.font = '8px "Press Start 2P"'; ctx.textBaseline = 'top'; ctx.fillText('> sudo rm -rf rival', 8, 6);
      break;
    }
    case 'cuartel': {
      for (let i = 0; i < 3; i++) { const cx = 40 + i * 160 + R() * 30, cy = 26 + R() * 20; px(cx, cy, 40, 10, '#ffffff'); px(cx + 8, cy - 6, 24, 8, '#ffffff'); }
      // barracones
      for (let i = 0; i < 3; i++) { const x = 10 + i * 160; px(x, 110, 140, 70, '#6b7a4a'); px(x - 4, 100, 148, 12, '#4a5634'); for (let k = 0; k < 4; k++) px(x + 12 + k * 32, 128, 18, 14, '#2a3220'); px(x + 60, 150, 20, 30, '#3a4426'); }
      // torre de vigilancia
      px(420, 40, 4, 140, '#5a4a32'); px(456, 40, 4, 140, '#5a4a32'); px(412, 30, 56, 16, '#6b5a3a'); px(408, 24, 64, 8, '#4a3a22');
      // sacos terreros
      for (let r = 0; r < 3; r++) for (let k = 0; k < 10 - r; k++) { px(20 + k * 22 + r * 11, 186 - r * 10, 20, 10, '#c8b27a'); px(20 + k * 22 + r * 11, 186 - r * 10, 20, 2, '#d8c48c'); }
      sign(250, 70, 'ZONA MILITAR', '#ffd23f');
      break;
    }
    case 'parqueNoche': {
      stars(110); moon(70, 44, 16, '#f4f0d8');
      skyline(FLOOR_Y - 20, '#0e1230', '#ffd86b');
      for (let x = 0; x < W; x++) { const h = 26 + Math.sin(x / 45) * 10 + Math.sin(x / 13) * 3; px(x, FLOOR_Y - h, 1, h, '#1a2e1c'); }
      for (let i = 0; i < 6; i++) { const x = 10 + i * 82 + R() * 20; px(x + 8, 116, 7, 90, '#2a1e18'); px(x - 12, 76, 46, 44, '#14301c'); px(x - 6, 66, 34, 18, '#1a3a22'); }
      // farolas con halo
      for (const x of [110, 370]) { for (let r = 34; r > 0; r -= 6) px(x - r, 120 - r / 2, r * 2, r, 'rgba(255,220,120,0.05)'); px(x, 110, 4, 96, '#15151c'); px(x - 8, 104, 20, 6, '#15151c'); px(x - 5, 110, 14, 4, '#ffe9a0'); }
      // banco y papelera
      px(200, 176, 82, 5, '#5a3a24'); px(200, 166, 82, 4, '#5a3a24'); px(204, 181, 4, 25, '#222'); px(274, 181, 4, 25, '#222');
      px(300, 184, 14, 22, '#2e5a32'); px(298, 182, 18, 3, '#1e3a20');
      break;
    }
    case 'plato': {
      px(0, 0, W, FLOOR_Y, '#101018');
      // pantalla gigante del fondo
      px(110, 26, 260, 124, '#0a0a10'); px(114, 30, 252, 116, th.wall);
      for (let y = 30; y < 146; y += 3) px(114, y, 252, 1, 'rgba(255,255,255,0.05)');
      sign(150, 70, 'EN DIRECTO', '#ff4040'); px(150, 96, 180, 4, '#ff4040');
      sign(170, 112, 'NOTICIAS', '#ffffff');
      // mesa del presentador y focos
      px(150, 160, 180, 46, '#1e2a4a'); px(146, 156, 188, 6, '#c9d6e8'); px(150, 176, 180, 3, '#3dd6ff');
      for (const x of [40, 440]) { px(x - 2, 40, 4, 166, '#333'); px(x - 12, 30, 24, 14, '#222'); px(x - 9, 33, 18, 8, '#fff6c0'); }
      // cámara
      px(20, 150, 44, 26, '#2a2a30'); px(60, 156, 12, 12, '#111'); px(62, 158, 8, 8, '#3a6aff'); px(38, 176, 4, 30, '#222'); px(24, 204, 32, 3, '#222');
      px(28, 156, 6, 4, '#ff3030');
      break;
    }
    case 'barrio': {
      // bloques de pisos
      for (let i = 0; i < 5; i++) {
        const x = i * 100 - 10, h = 120 + (i % 2) * 30, col = ['#c98a5a', '#d8a878', '#b87a4a'][i % 3];
        px(x, FLOOR_Y - h, 92, h, col); px(x + 88, FLOOR_Y - h, 4, h, shade(col, -0.25));
        for (let wy = FLOOR_Y - h + 10; wy < FLOOR_Y - 30; wy += 22) for (let wx = x + 8; wx < x + 84; wx += 20) {
          px(wx, wy, 12, 12, '#3a4a6a'); px(wx, wy + 12, 14, 3, '#6a6a70');
          if (R() < 0.3) px(wx + 1, wy + 1, 10, 6, ['#ff5a5a', '#5ad1ff', '#ffd23f', '#ffffff'][Math.floor(R() * 4)]);   // ropa tendida / toldos
        }
      }
      px(0, FLOOR_Y - 20, W, 20, '#9a9aa0'); px(0, FLOOR_Y - 22, W, 3, '#b4b4ba');
      // bancos y farolas
      for (const x of [60, 330]) { px(x, 178, 60, 5, '#3a6a3a'); px(x, 170, 60, 4, '#3a6a3a'); px(x + 4, 183, 3, 23, '#333'); px(x + 53, 183, 3, 23, '#333'); }
      for (const x of [200, 450]) { px(x, 104, 4, 102, '#2a2a30'); px(x - 10, 100, 24, 5, '#2a2a30'); px(x - 7, 105, 18, 3, '#fff3b0'); }
      sign(240, 140, 'BAR PACO', '#ffd23f');
      break;
    }
    case 'olimpo': {
      for (let i = 0; i < 7; i++) { const cx = R() * W, cy = 20 + R() * 60; px(cx, cy, 60, 12, '#ffffff'); px(cx + 10, cy - 8, 36, 10, '#ffffff'); px(cx + 4, cy + 10, 52, 4, '#e8f0ff'); }
      // sol radiante
      for (let r = 26; r > 0; r -= 4) px(240 - r, 40 - r, r * 2, r * 2, r > 18 ? 'rgba(255,230,120,0.15)' : '#fff3b0');
      // templo
      px(80, 70, 320, 10, '#f4efe0'); for (let i = 0; i < 16; i++) px(240 - i * 10, 52 + i, i * 20, 2, '#f4efe0');
      for (let i = 0; i < 7; i++) { const x = 92 + i * 48; px(x, 80, 16, 110, '#f8f4e8'); px(x + 12, 80, 4, 110, '#d8d0b8'); px(x + 4, 80, 2, 110, '#ffffff'); px(x - 4, 80, 24, 6, '#e8e2d0'); px(x - 4, 184, 24, 6, '#e8e2d0'); }
      px(70, 190, 340, 16, '#e0d8c0'); px(60, 200, 360, 6, '#d0c8b0');
      // nubes al nivel del suelo
      for (let x = -20; x < W; x += 46) { px(x, FLOOR_Y - 10, 56, 14, '#ffffff'); px(x + 10, FLOOR_Y - 16, 30, 8, '#ffffff'); }
      // laureles dorados
      px(20, 120, 4, 86, '#b08a3a'); px(456, 120, 4, 86, '#b08a3a'); px(12, 110, 20, 12, '#ffd23f'); px(448, 110, 20, 12, '#ffd23f');
      break;
    }
    case 'parrilla': {
      stars(60); moon(420, 34, 12, '#ffe0b0');
      // pared de ladrillo
      px(0, 60, W, FLOOR_Y - 60, '#7a3424');
      for (let y = 60; y < FLOOR_Y; y += 8) for (let x = ((y / 8) % 2) * 9; x < W; x += 18) px(x, y, 16, 6, R() < 0.5 ? '#8a3c2a' : '#6e2e20');
      px(0, 56, W, 6, '#3a1a12');
      // guirnalda de bombillas
      for (let x = 0; x < W; x += 4) { const y = 70 + Math.sin(x / 76 * Math.PI) * 10; px(x, y, 4, 1, '#222'); if (x % 24 === 0) { px(x, y + 1, 3, 4, ['#ffd23f', '#ff5a5a', '#7ec8f0', '#ffffff'][(x / 24) % 4]); } }
      // pizarra con el menú
      px(30, 90, 90, 64, '#4a2a1a'); px(34, 94, 82, 56, '#1e2a22');
      ctx.fillStyle = '#f4f4f4'; ctx.font = '8px "Press Start 2P"'; ctx.textBaseline = 'top';
      ['ASADO', 'CHORI', 'VACIO', 'MATE'].forEach((t, i) => ctx.fillText(t, 40, 100 + i * 12));
      // parrilla gigante con humo y fuego
      px(170, 140, 160, 8, '#2a2a30'); px(176, 148, 148, 24, '#1a1a1e');
      for (let x = 180; x < 320; x += 10) { px(x, 132, 2, 9, '#3a3a40'); }
      px(170, 128, 160, 4, '#4a4a52');
      for (let i = 0; i < 9; i++) { const x = 182 + i * 15; px(x, 120, 12, 7, i % 3 ? '#8a3a1a' : '#b05a2a'); px(x + 1, 120, 10, 2, '#c87a4a'); }   // carne
      for (let i = 0; i < 14; i++) px(180 + R() * 140, 150 + R() * 18, 3, 3, R() < 0.5 ? '#ff7a1a' : '#ffd23f');                                     // brasas
      for (let i = 0; i < 12; i++) { const x = 190 + R() * 120, y = 60 + R() * 55, r = 6 + R() * 10; px(x - r, y - r / 2, r * 2, r, 'rgba(220,220,230,0.18)'); }
      px(176, 172, 6, 34, '#222'); px(318, 172, 6, 34, '#222');
      // mesa con mate y sifones
      px(370, 160, 90, 6, '#6a3a1a'); px(376, 166, 5, 40, '#4a2a12'); px(450, 166, 5, 40, '#4a2a12');
      px(386, 146, 10, 14, '#8a5a2a'); px(388, 142, 2, 6, '#c0c0c8'); px(410, 138, 8, 22, '#3a8a5a'); px(411, 134, 6, 5, '#c0c0c8');
      sign(170, 92, 'PARRILLA', '#ffd23f');
      break;
    }
    case 'grafiti': {
      stars(30); moon(420, 30, 10);
      // muro de ladrillo
      px(0, 50, W, 156, '#7a3b2e');
      for (let y = 50; y < FLOOR_Y; y += 8) for (let x = (y / 8) % 2 ? 0 : 10; x < W; x += 20) px(x, y, 18, 6, shade('#7a3b2e', -0.08 + R() * 0.12));
      // grafitis
      const blob = (x, y, r, c) => { for (let yy = -r; yy <= r; yy++) { const w = Math.floor(Math.sqrt(r * r - yy * yy) * (0.8 + R() * 0.4)); px(x - w, y + yy, w * 2, 1, c); } };
      blob(80, 120, 26, '#ff3c8e'); blob(110, 110, 18, '#ffd23f'); blob(380, 128, 30, '#3dd6ff'); blob(350, 112, 16, '#7bff8a');
      ctx.font = '24px "Press Start 2P"'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#140c1c'; ctx.fillText('MATEO', 166, 92); ctx.fillStyle = '#ffd23f'; ctx.fillText('MATEO', 163, 89);
      ctx.font = '8px "Press Start 2P"'; ctx.fillStyle = '#ffffff'; ctx.fillText('MH', 56, 116); ctx.fillText('FIGHT CLUB', 344, 124);
      for (let i = 0; i < 30; i++) px(R() * W, 60 + R() * 140, 1, 4 + R() * 6, ['#ff3c8e', '#3dd6ff', '#ffd23f'][i % 3]);
      for (const x of [30, 450]) { px(x, 40, 3, 166, '#222'); px(x - 8, 38, 19, 4, '#222'); px(x - 6, 42, 15, 3, '#fff3b0'); }
      break;
    }
  }

  // suelo con perspectiva
  for (let y = FLOOR_Y; y < H; y++) { const t = (y - FLOOR_Y) / (H - FLOOR_Y); px(0, y, W, 1, mix(th.floor, shade(th.floor, -0.35), t)); }
  for (let y = FLOOR_Y + 6, step = 6; y < H; step += 4, y += step) px(0, y, W, 1, th.floor2);
  for (let i = -12; i <= 12; i++) { const x0 = W / 2 + i * 22, x1 = W / 2 + i * 60; ctx.strokeStyle = th.floor2; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, FLOOR_Y); ctx.lineTo(x1, H); ctx.stroke(); }
  px(0, FLOOR_Y, W, 2, shade(th.floor, 0.2));
  if (stage.tema === 'navidad') for (let i = 0; i < 60; i++) px(R() * W, FLOOR_Y + R() * 60, 2, 1, '#ffffff');
  if (stage.tema === 'tenis' || stage.tema === 'estadio') { px(0, FLOOR_Y + 8, W, 2, '#f4f4f4'); px(W / 2 - 1, FLOOR_Y + 8, 2, H - FLOOR_Y, '#f4f4f4'); }
  if (stage.tema === 'discoteca') for (let y = FLOOR_Y + 4; y < H; y += 14) for (let x = (y % 28 ? 0 : 24); x < W; x += 48) px(x, y, 22, 10, ['#5a1a6a', '#1a3a6a', '#6a1a3a'][Math.floor(R() * 3)]);
  if (stage.tema === 'olimpo') for (let x = 0; x < W; x += 40) { px(x, FLOOR_Y + 6, 30, 6, '#ffffff'); px(x + 14, FLOOR_Y + 30, 22, 5, '#ffffff'); }
  if (stage.tema === 'plato') for (let x = 0; x < W; x += 24) px(x, FLOOR_Y, 12, H - FLOOR_Y, 'rgba(255,255,255,0.04)');
  if (stage.tema === 'dojo') for (let x = 0; x < W; x += 80) px(x, FLOOR_Y, 2, H - FLOOR_Y, '#7a6a3a');

  scene.textures.addCanvas(key, c).setFilter(Phaser.Textures.FilterMode.NEAREST);
}

function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = ((pa >> 16) & 255) + ((((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
  const g = ((pa >> 8) & 255) + ((((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
  const bl = (pa & 255) + (((pb & 255) - (pa & 255)) * t);
  return '#' + [r, g, bl].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
}
