// Generador procedural de sprites pixel art de luchadores.
// Cada personaje sale de una base común de poses + su "look" (ropa, pelo, cara, accesorios, objeto en la mano)
// y sus poses propias de presentación, victoria y derrota.
// Si el personaje tiene `sprites: 'ruta.png'`, se usa esa hoja dibujada a mano en lugar de la generada
// (mismo orden de frames que FRAMES; ver README → «Sprites propios»).

export const FW = 52, FH = 66;          // tamaño de cada frame
const OX = 2, OY = 1;                    // margen dentro del frame (para el contorno)
export const ORIGIN_Y = 64 / FH;         // los pies quedan en y=63 del frame

// ---------- poses de combate ----------
// coordenadas mirando a la derecha (lienzo base 48x64, suelo y=62)
// h=cabeza, s=hombros, p=pelvis, ba/fa=brazo trasero/delantero [codo, mano], bl/fl=pierna [rodilla, pie]
const BASE = { h:[25,16], s:[23,26], p:[23,41], ba:[[18,33],[22,27]], fa:[[30,33],[33,25]], bl:[[18,51],[15,61]], fl:[[28,51],[31,61]] };
const POSES = {
  idle0:   { ...BASE },
  idle1:   { h:[25,17], s:[23,27], p:[23,41], ba:[[18,34],[22,28]], fa:[[30,34],[33,26]], bl:[[18,51],[15,61]], fl:[[28,51],[31,61]] },
  walk0:   { h:[25,16], s:[23,26], p:[23,41], ba:[[18,33],[22,27]], fa:[[30,33],[33,25]], bl:[[21,51],[21,61]], fl:[[26,51],[27,61]] },
  walk1:   { h:[25,17], s:[23,27], p:[23,42], ba:[[18,34],[22,28]], fa:[[30,34],[33,26]], bl:[[16,51],[11,61]], fl:[[30,51],[35,61]] },
  jump:    { h:[24,10], s:[23,20], p:[23,35], ba:[[18,26],[21,20]], fa:[[30,26],[33,19]], bl:[[19,42],[16,50]], fl:[[30,40],[28,49]] },
  crouch:  { h:[25,30], s:[23,39], p:[22,51], ba:[[19,45],[24,41]], fa:[[30,45],[33,38]], bl:[[15,53],[12,61]], fl:[[31,52],[33,61]] },
  punch:   { h:[26,16], s:[24,26], p:[23,41], ba:[[19,33],[22,29]], fa:[[34,26],[43,26]], bl:[[17,51],[13,61]], fl:[[30,51],[33,61]], boca: 'grito' },
  kick:    { h:[20,17], s:[21,27], p:[23,41], ba:[[16,33],[17,27]], fa:[[26,32],[29,26]], bl:[[21,51],[20,61]], fl:[[33,38],[44,34]] },
  cpunch:  { h:[26,30], s:[24,39], p:[22,51], ba:[[19,45],[23,42]], fa:[[34,40],[43,40]], bl:[[15,53],[12,61]], fl:[[31,52],[33,61]] },
  sweep:   { h:[18,34], s:[19,43], p:[22,52], ba:[[14,49],[12,57]], fa:[[25,46],[28,42]], bl:[[17,56],[14,61]], fl:[[33,58],[45,61]] },
  jkick:   { h:[22,10], s:[22,20], p:[23,35], ba:[[17,25],[19,19]], fa:[[28,24],[31,18]], bl:[[20,40],[18,48]], fl:[[32,42],[42,48]] },
  special: { h:[25,17], s:[23,27], p:[22,41], ba:[[31,30],[38,30]], fa:[[32,28],[40,27]], bl:[[16,51],[12,61]], fl:[[30,51],[34,61]], boca: 'grito' },
  upper:   { h:[25,14], s:[24,24], p:[23,40], ba:[[19,31],[20,37]], fa:[[30,16],[32,6]],  bl:[[20,50],[18,58]], fl:[[28,48],[30,56]], boca: 'grito' },
  hit:     { h:[19,18], s:[20,28], p:[23,42], ba:[[14,31],[11,26]], fa:[[26,33],[29,38]], bl:[[19,52],[16,61]], fl:[[28,52],[30,61]], ojos: 'cerrados', boca: 'dolor' },
  block:   { h:[24,18], s:[22,28], p:[22,42], ba:[[28,30],[30,20]], fa:[[31,32],[33,21]], bl:[[17,52],[14,61]], fl:[[28,52],[31,61]], boca: 'seria' },
  cblock:  { h:[24,31], s:[22,40], p:[22,51], ba:[[28,42],[30,33]], fa:[[31,44],[33,34]], bl:[[15,53],[12,61]], fl:[[31,52],[33,61]], boca: 'seria' },
  ko:      { h:[7,56],  s:[13,58], p:[28,59], ba:[[16,62],[22,62]], fa:[[18,54],[23,52]], bl:[[36,60],[45,61]], fl:[[36,57],[44,56]], ojos: 'x', boca: 'dolor' },
  win:     { h:[24,16], s:[23,26], p:[23,41], ba:[[17,34],[20,40]], fa:[[29,18],[30,8]],  bl:[[18,51],[15,61]], fl:[[28,51],[31,61]] },
  dizzy:   { h:[23,18], s:[22,28], p:[23,42], ba:[[16,35],[15,41]], fa:[[28,35],[29,41]], bl:[[19,52],[17,61]], fl:[[28,52],[30,61]], ojos: 'x', boca: 'dolor' },
};

// ---------- poses de personaje (presentación, victoria, derrota, preparación del especial) ----------
// Se aplican encima de la pose de reposo. props: objetos extra; boca/ojos: expresión; mano: dibujar su objeto.
const T = {
  guardia0:    { fa:[[31,27],[38,22]], ba:[[19,32],[24,36]], boca: 'picara' },
  guardia1:    { h:[25,15], fa:[[31,26],[38,21]], ba:[[19,31],[24,35]], boca: 'picara' },
  senala0:     { fa:[[31,24],[39,19]], ba:[[18,33],[20,39]], props: ['dedo'], boca: 'picara' },
  senala1:     { h:[26,16], fa:[[31,25],[40,21]], ba:[[18,33],[20,39]], props: ['dedo'], boca: 'picara', ojos: 'guino' },
  pecho0:      { ba:[[17,31],[23,29]], fa:[[31,31],[27,29]], boca: 'grito' },
  pecho1:      { h:[25,15], ba:[[15,27],[13,21]], fa:[[32,27],[36,21]], boca: 'grito' },
  placa0:      { fa:[[31,28],[39,24]], ba:[[18,33],[20,39]], props: ['placa'], boca: 'seria' },
  placa1:      { fa:[[31,27],[39,22]], ba:[[18,33],[20,39]], props: ['placa'], boca: 'seria' },
  gafas0:      { fa:[[31,26],[30,17]], ba:[[18,33],[20,39]], boca: 'media' },
  gafas1:      { fa:[[31,26],[30,18]], ba:[[18,33],[20,39]], props: ['gafasBajadas'], boca: 'sonrisa' },
  cremallera0: { ba:[[18,34],[24,32]], fa:[[29,34],[25,31]], boca: 'seria' },
  cremallera1: { ba:[[18,32],[24,28]], fa:[[29,32],[25,27]], boca: 'seria' },
  fuma0:       { fa:[[30,31],[29,21]], ba:[[18,33],[20,39]], props: ['cigarro'], boca: 'media' },
  fuma1:       { fa:[[31,31],[35,27]], ba:[[18,33],[20,39]], props: ['cigarro', 'humo'], boca: 'sonrisa' },
  liar:        { ba:[[19,33],[26,32]], fa:[[30,33],[28,31]], props: ['papel'], boca: 'picara' },
  portero0:    { ba:[[15,23],[11,15]], fa:[[31,23],[37,15]], bl:[[16,51],[11,61]], fl:[[30,51],[35,61]], boca: 'grande', ojos: 'cerrados' },
  portero1:    { h:[25,17], s:[23,27], ba:[[15,24],[10,17]], fa:[[31,24],[38,17]], bl:[[16,51],[11,61]], fl:[[30,51],[35,61]], boca: 'grande', ojos: 'cerrados' },
  plancha:     { h:[42,40], s:[33,42], p:[18,44], ba:[[39,37],[46,33]], fa:[[40,40],[47,37]], bl:[[10,47],[3,49]], fl:[[10,44],[3,43]], boca: 'grande', ojos: 'cerrados' },
  cruzados0:   { ba:[[17,32],[27,31]], fa:[[30,32],[20,30]], boca: 'seria', mano: false },
  cruzados1:   { h:[25,17], s:[23,27], ba:[[17,33],[27,32]], fa:[[30,33],[20,31]], boca: 'seria', mano: false },
  reportar0:   { fa:[[30,30],[30,22]], ba:[[18,33],[20,39]], boca: 'seria' },
  reportar1:   { fa:[[31,29],[37,24]], ba:[[18,33],[20,39]], boca: 'abierta' },
  pincha0:     { ba:[[20,22],[22,15]], fa:[[31,32],[37,33]], cascos: true, boca: 'media' },
  pincha1:     { h:[25,15], ba:[[20,21],[22,14]], fa:[[31,31],[37,30]], cascos: true, boca: 'media' },
  baila0:      { ba:[[17,22],[14,12]], fa:[[31,31],[36,36]], bl:[[18,50],[14,61]], fl:[[29,52],[32,61]], cascos: true, boca: 'grande', ojos: 'cerrados' },
  baila1:      { h:[26,15], ba:[[17,33],[13,37]], fa:[[31,22],[35,12]], bl:[[19,52],[16,61]], fl:[[28,50],[33,61]], cascos: true, boca: 'grande', ojos: 'cerrados' },
  bota0:       { fa:[[31,31],[37,35]], ba:[[19,32],[23,36]], props: ['pelotaAbajo'], boca: 'sonrisa' },
  bota1:       { fa:[[31,30],[37,33]], ba:[[19,32],[23,36]], props: ['pelotaArriba'], boca: 'sonrisa' },
  puno0:       { ba:[[17,34],[20,40]], fa:[[29,18],[30,8]], boca: 'grande' },
  puno1:       { h:[24,15], ba:[[17,33],[20,39]], fa:[[29,17],[31,7]], boca: 'grande', ojos: 'cerrados' },
  casco0:      { ba:[[17,33],[17,39]], fa:[[30,33],[33,27]], props: ['casco'], boca: 'grande' },
  casco1:      { ba:[[17,33],[17,39]], fa:[[31,29],[35,21]], props: ['casco'], boca: 'grande' },
  saludo0:     { fa:[[32,22],[29,13]], ba:[[18,34],[19,40]], boca: 'grande', mano: false },
  saludo1:     { h:[25,15], fa:[[32,21],[29,12]], ba:[[18,34],[19,40]], boca: 'grande', mano: false },
  chulo0:      { ba:[[15,32],[10,30]], fa:[[32,32],[38,30]], boca: 'sonrisa' },
  chulo1:      { h:[26,15], ba:[[15,31],[11,27]], fa:[[32,31],[38,27]], boca: 'grande' },
  morritos0:   { fa:[[30,31],[29,22]], ba:[[18,33],[20,39]], boca: 'morritos', mano: false },
  morritos1:   { h:[26,16], fa:[[30,31],[29,23]], ba:[[18,33],[20,39]], boca: 'morritos', ojos: 'guino', mano: false },
  musculo0:    { ba:[[14,24],[16,15]], fa:[[33,24],[31,15]], boca: 'media' },
  musculo1:    { h:[25,17], ba:[[13,25],[15,16]], fa:[[34,25],[32,16]], boca: 'grande' },
  grita0:      { h:[27,17], ba:[[17,34],[16,40]], fa:[[29,34],[30,40]], boca: 'grito' },
  grita1:      { h:[26,15], ba:[[16,24],[15,14]], fa:[[31,24],[33,14]], boca: 'grito' },
  derrota:     { h:[28,32], s:[25,40], p:[21,51], ba:[[22,46],[27,51]], fa:[[30,46],[31,53]], bl:[[25,61],[14,61]], fl:[[30,52],[31,61]], boca: 'triste', ojos: 'cerrados', mano: false },
};
export const POSE_NAMES = Object.keys(T);
// frames extra que cada personaje rellena con sus poses
const CHAR_FRAMES = ['pres0', 'pres1', 'win0', 'win1', 'lose', 'pre0', 'pre1'];
export const FRAMES = [...Object.keys(POSES), ...CHAR_FRAMES];

const DEFAULT_POSES = { presentacion: ['guardia0', 'guardia1'], victoria: ['puno0', 'puno1'], derrota: 'derrota' };
function poseFor(def, frame) {
  const P = { ...DEFAULT_POSES, ...(def.poses || {}) };
  const pick = (list, i) => { const n = Array.isArray(list) ? list[i % list.length] : list; return T[n] ? { ...BASE, ...T[n] } : { ...POSES.win }; };
  switch (frame) {
    case 'pres0': return pick(P.presentacion, 0);
    case 'pres1': return pick(P.presentacion, 1);
    case 'win0': return pick(P.victoria, 0);
    case 'win1': return pick(P.victoria, 1);
    case 'lose': return pick(P.derrota, 0);
    case 'pre0': return def.especial.pre ? pick(def.especial.pre, 0) : { ...POSES.special };
    case 'pre1': return def.especial.pre ? pick(def.especial.pre, 1) : { ...POSES.special };
  }
  return POSES[frame];
}

export const OUT = '#140c1c';

// ---------- utilidades de color ----------
function hexToRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgbToHex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
export function shade(hex, amt) { const [r, g, b] = hexToRgb(hex); if (amt < 0) return rgbToHex(r * (1 + amt), g * (1 + amt), b * (1 + amt)); return rgbToHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt); }
export function mixHex(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
export const hexNum = (s) => parseInt(s.replace('#', ''), 16);

// ---------- primitivas ----------
function makePen(ctx, ox, oy) {
  const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(ox + Math.round(x), oy + Math.round(y), w, h); };
  const limb = (a, b, t, c) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 2));
    ctx.fillStyle = c;
    for (let i = 0; i <= n; i++) {
      const x = a[0] + dx * i / n, y = a[1] + dy * i / n;
      ctx.fillRect(ox + Math.round(x - t / 2), oy + Math.round(y - t / 2), t, t);
    }
  };
  const disc = (cx, cy, r, c) => { ctx.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y + r * 0.6)); ctx.fillRect(ox + Math.round(cx - w), oy + Math.round(cy + y), w * 2 + 1, 1); } };
  return { px, limb, disc };
}
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return h ^ (h >>> 16); };

// lienzo auxiliar para el torso (permite estampados: rayas, camuflaje, punto...)
let tmp = null;
function tmpCanvas() { if (!tmp) { tmp = document.createElement('canvas'); tmp.width = FW; tmp.height = FH; } const c = tmp.getContext('2d'); c.clearRect(0, 0, FW, FH); return c; }

const LONG = ['kimono', 'bata', 'astronauta', 'sudadera', 'jersey', 'mediaCremallera', 'chandal', 'chaqueta', 'urbana', 'militar'];
const BARE = ['tirantes', 'toga'];

// ---------- dibujo de un luchador en una pose ----------
function drawFighter(ctx, ox, oy, pose, L) {
  const { px, limb, disc } = makePen(ctx, ox, oy);
  const ex = L.extras || {};
  const ropa = L.ropa || L.camiseta || 'lisa';
  const skin = L.piel, hair = L.colorPelo, shirt = L.color, pants = L.pantalon, shoes = L.zapas;
  const beard = L.colorBarba || hair;
  const c2 = L.cam2 || '#ffffff';
  const acc = L.acc || '#e84118';
  const bare = BARE.includes(ropa);
  const longSleeve = !bare && (L.manga === 'larga' || LONG.includes(ropa)) && L.manga !== 'corta';
  const AW = L.brazos || 4;                  // grosor de brazos (musculosos: 5)
  const TW = L.ancho ? 14 : 12;              // anchura del torso
  const props = pose.props || [];
  const { h, s, p } = pose;
  const sB = [s[0] - 3, s[1] + 1], sF = [s[0] + 3, s[1] + 1];
  const pB = [p[0] - 3, p[1] + 1], pF = [p[0] + 3, p[1] + 1];

  const fist = (ha, d) => {
    if (ex.guantes) {
      px(ha[0] - 3, ha[1] - 3, 6, 6, shade(ex.guantes, d)); px(ha[0] - 3, ha[1] + 2, 6, 1, shade(ex.guantes, d - 0.3));
      px(ha[0] - 3, ha[1] + 1, 6, 1, shade('#ffffff', d)); px(ha[0] - 2, ha[1] - 3, 3, 1, shade(ex.guantes, d + 0.35));
    } else {
      px(ha[0] - 2, ha[1] - 2, 5, 4, shade(skin, d));
      px(ha[0] - 2, ha[1] + 1, 5, 1, shade(skin, d - 0.18));
      if (ex.anillo && !d) px(ha[0], ha[1] - 1, 1, 1, '#d8d8e0');
    }
  };
  const arm = (sh, [el, ha], dark) => {
    const d = dark ? -0.28 : 0;
    const sc = shade(shirt, d), sk = shade(skin, d);
    const sleeve = ropa === 'policia' || ropa === 'futbolista' || ropa === 'rayas_atleti' || !longSleeve;
    limb(sh, el, AW, bare ? sk : sc);
    if (sleeve && !bare) { const m = lerp(sh, el, 0.7); limb(m, el, AW, sk); }
    limb(el, ha, AW, longSleeve ? sc : sk);
    if (AW > 4 && bare) { const m = lerp(sh, el, 0.45); px(m[0] - 1, m[1] - 2, 3, 2, shade(skin, d + 0.12)); }
    if (ropa === 'chandal') { limb(sh, el, 1, shade(c2, d)); limb(el, lerp(el, ha, 0.7), 1, shade(c2, d)); }
    if (ropa === 'astronauta') { const m = lerp(sh, el, 0.35); px(m[0] - 2, m[1] - 1, 4, 2, shade(c2, d)); }
    if (ropa === 'sudadera' && L.manchas) { const m = lerp(sh, el, 0.5), m2 = lerp(el, ha, 0.4); px(m[0], m[1], 1, 1, '#ffd23f'); px(m2[0] - 1, m2[1], 1, 1, '#3dd6ff'); }
    if (ropa === 'jersey') { for (let t = 0.2; t < 1; t += 0.3) { const m = lerp(sh, el, t); px(m[0] - 1, m[1], 2, 1, shade(sc, -0.15)); } }
    if (ropa === 'rayas_atleti' || ropa === 'futbolista') { const m = lerp(sh, el, 0.66); px(m[0] - 2, m[1] - 1, 4, 1, shade(ropa === 'futbolista' ? c2 : c2, d)); }
    if (ropa === 'militar') { const m = lerp(sh, el, 0.5); px(m[0] - 1, m[1] - 1, 2, 2, shade(c2, d)); }
    if (longSleeve) px(ha[0] - 2, ha[1] - 2, 4, 1, shade(ropa === 'astronauta' || ropa === 'chandal' || ropa === 'chaqueta' ? c2 : shade(shirt, -0.2), d)); // puño de la manga
    if (!dark && ex.tatuaje) { for (let t = 0.15; t < 0.95; t += 0.2) { const m = lerp(el, ha, t); px(m[0] - 1, m[1] - 1 + (t * 10 % 2), 2, 1, '#2a3a5a'); } }
    if (ex.munequeras) { const m = lerp(el, ha, 0.75); limb(m, lerp(el, ha, 0.85), AW, shade(ex.munequeras, d)); }
    fist(ha, d);
  };
  const leg = (hp, [kn, ft], dark) => {
    const d = dark ? -0.28 : 0;
    if (ropa === 'futbolista' || L.corto) {
      const mid = lerp(hp, kn, 0.65), sock = L.medias || shirt;
      limb(hp, mid, 5, shade(pants, d)); limb(mid, kn, 4, shade(skin, d));
      limb(lerp(kn, ft, 0.25), ft, 4, shade(sock, d));
      limb(kn, lerp(kn, ft, 0.25), 4, shade(skin, d));
      if (ropa === 'futbolista') limb(lerp(kn, ft, 0.3), lerp(kn, ft, 0.4), 4, shade(c2, d));
    } else {
      limb(hp, kn, 5, shade(pants, d));
      limb(kn, ft, 5, shade(pants, d));
      if (ropa === 'chandal') { limb(hp, kn, 1, shade(c2, d)); limb(kn, lerp(kn, ft, 0.8), 1, shade(c2, d)); }
      if (ropa === 'militar' || L.pantalonCamo) { for (const [t, c] of [[0.3, c2], [0.7, '#3b2f1f']]) { const a = lerp(hp, kn, t), b = lerp(kn, ft, t); px(a[0] - 1, a[1], 3, 2, shade(c, d)); px(b[0], b[1] - 1, 2, 2, shade(t > 0.5 ? c2 : '#3b2f1f', d)); } }
      if (ropa === 'kimono') { const b = lerp(kn, ft, 0.85); px(b[0] - 3, b[1] - 1, 6, 1, shade(pants, d - 0.12)); }
      if (ropa === 'astronauta') { px(kn[0] - 2, kn[1] - 1, 5, 3, shade(c2, d)); }
      if (ropa === 'toga') { const a = lerp(hp, kn, 0.5); px(a[0] - 1, a[1], 2, 1, shade(pants, d + 0.2)); }
    }
    px(ft[0] - 3, ft[1] - 2, 7, 3, shade(shoes, d));
    px(ft[0] - 3, ft[1] + 1, 7, 1, shade(shoes, d - 0.3));
    if (L.pantalonCamo || ropa === 'militar' || ropa === 'astronauta') px(ft[0] - 3, ft[1] - 4, 5, 2, shade(shoes, d));
  };

  // mochila del astronauta (detrás de todo)
  if (ropa === 'astronauta') { px(s[0] - 11, s[1] - 4, 6, 15, '#c8ccd4'); px(s[0] - 11, s[1] - 4, 6, 2, '#e8eaee'); px(s[0] - 10, s[1] + 2, 4, 2, c2); }
  // brazo y pierna traseros
  arm(sB, pose.ba, true);
  leg(pB, pose.bl, true);
  // capucha (detrás de la cabeza)
  if (ropa === 'urbana' || ropa === 'sudadera') px(s[0] - 8, s[1] - 6, 7, 6, shade(shirt, -0.25));
  // cuello
  limb(s, [h[0] - 1, h[1] + 5], 4, shade(skin, -0.12));

  // ---- torso: parte de arriba en un lienzo aparte, para poder estampar
  const tl = Math.max(Math.abs(p[0] - s[0]), Math.abs(p[1] - s[1])) * 2;
  const tc = tmpCanvas();
  tc.fillStyle = ropa === 'toga' ? skin : shirt;
  const hw = TW / 2;
  for (let i = 0; i <= tl; i++) { const t = i / tl; if (t > 0.8) break; const [x, y] = lerp(s, p, t); tc.fillRect(OX + Math.round(x - hw), OY + Math.round(y - 6), TW, 12); }
  const pattern = {
    rayas_atleti: (dx) => (Math.floor((dx + 64) / 2) % 2 ? c2 : null),
    raya: (dx, dy) => (Math.floor((dy + 64) / 3) % 2 ? c2 : null),
    militar: (dx, dy) => { const v = hash(Math.floor((dx + 64) / 2), Math.floor((dy + 64) / 2)) % 6; return v === 0 ? c2 : v === 1 ? '#3b2f1f' : v === 2 ? shade(shirt, 0.18) : null; },
    jersey: (dx, dy) => ((dy + 64) % 3 === 0 ? shade(shirt, -0.14) : ((dx + dy + 64) % 4 === 0 ? shade(shirt, 0.08) : null)),
    sudadera: L.manchas ? (dx, dy) => { const v = hash(dx + 64, dy + 64) % 23; return v === 0 ? '#ff3c8e' : v === 1 ? '#ffd23f' : v === 2 ? '#3dd6ff' : v === 3 ? '#7bff8a' : null; } : null,
  }[ropa];
  if (pattern) {
    tc.globalCompositeOperation = 'source-atop';
    for (let y = -12; y < 30; y++) for (let x = -16; x < 16; x++) { const col = pattern(x, y); if (col) { tc.fillStyle = col; tc.fillRect(OX + Math.round(s[0]) + x, OY + Math.round(s[1]) + y, 1, 1); } }
    tc.globalCompositeOperation = 'source-over';
  }
  ctx.drawImage(tmp, ox - OX, oy - OY);
  for (let i = 0; i <= tl; i++) { const t = i / tl; if (t <= 0.8) continue; const [x, y] = lerp(s, p, t); px(x - hw, y - 6, TW, 12, pants); }
  // sombra lateral del torso
  limb([s[0] - hw + 1, s[1]], lerp([p[0] - hw + 1, p[1]], [s[0] - hw + 1, s[1]], 0.25), 2, shade(ropa === 'toga' ? skin : shirt, -0.22));

  const at = (t, dx = 0, dy = 0) => { const q = lerp(s, p, t); return [q[0] + dx, q[1] + dy]; };
  // franja central abierta (bata, chándal abierto) con la camiseta de dentro
  const openFront = (inner, stripes) => {
    for (let t = 0; t <= 0.78; t += 0.04) { const q = at(t); for (let k = 0; k < 4; k++) px(q[0] + k, q[1] - 5, 1, 1, stripes && k % 2 ? stripes : inner); }
    limb([s[0] - 1, s[1] - 5], at(0.78, -1), 1, shade(shirt, -0.25)); limb([s[0] + 4, s[1] - 5], at(0.78, 4), 1, shade(shirt, -0.25));
  };
  switch (ropa) {
    case 'chaqueta': limb([s[0] + 2, s[1] - 2], at(0.72, 2), 3, c2); break;
    case 'tirantes': px(s[0] - hw, s[1] - 6, 2, 3, skin); px(s[0] + hw - 2, s[1] - 6, 2, 3, skin); px(s[0] - 2, s[1] - 6, 5, 2, skin); break;
    case 'logo': { const c = at(0.3); px(c[0] + 1, c[1] - 2, 4, 4, c2); px(c[0] + 2, c[1] - 1, 2, 2, shade(c2, -0.4)); break; }
    case 'kimono': {
      limb([s[0] - 3, s[1] - 5], at(0.6, 4), 2, shade(c2, -0.15));
      limb([s[0] + 4, s[1] - 5], at(0.45, -1), 1, shade(c2, -0.3));
      px(s[0] - 1, s[1] - 5, 3, 3, skin);
      break;
    }
    case 'policia': {
      const b = at(0.22, 3); px(b[0], b[1] - 2, 3, 3, c2); px(b[0] + 1, b[1] - 1, 1, 1, shade(c2, -0.4));
      const pk = at(0.3, -2); px(pk[0] - 1, pk[1] - 1, 4, 1, shade(shirt, -0.3));
      limb([s[0] + 1, s[1] - 5], at(0.7, 1), 1, shade(shirt, -0.25));
      for (let t = 0.15; t < 0.7; t += 0.17) { const q = at(t, 1); px(q[0] + 1, q[1] - 4, 1, 1, shade(shirt, 0.35)); }
      px(s[0] - hw, s[1] - 6, 3, 2, shade(shirt, -0.35));
      break;
    }
    case 'chandal':
      if (L.abierta) openFront(L.interior || '#f4f4f4');
      else limb([s[0] + 2, s[1] - 5], at(0.78, 2), 1, c2);
      px(s[0] - hw, s[1] - 6, TW, 2, shade(shirt, 0.15));
      break;
    case 'bata': {
      openFront(L.interior || c2, L.interiorRayas);
      const pk = at(0.62, 3); px(pk[0], pk[1], 4, 3, shade(shirt, -0.12)); px(pk[0], pk[1], 4, 1, shade(shirt, -0.25));
      if (L.cruz) { const c = at(0.25, -4); px(c[0] + 1, c[1] - 3, 1, 3, '#2fbf5a'); px(c[0], c[1] - 2, 3, 1, '#2fbf5a'); }
      else { const pen = at(0.25, -4); px(pen[0], pen[1] - 3, 1, 4, '#2f5fb3'); }
      break;
    }
    case 'sudadera': {
      limb([s[0] + 2, s[1] - 5], at(0.78, 2), 1, '#b8bcc4');
      px(s[0] + 2, s[1] - 6, 1, 1, '#e8eaee');
      const pk = at(0.66, -1); px(pk[0] - 3, pk[1], 9, 3, shade(shirt, 0.08));
      limb([s[0] + 0, s[1] - 5], [s[0] - 1, s[1] + 2], 1, '#d8d8e0'); limb([s[0] + 4, s[1] - 5], [s[0] + 4, s[1] + 1], 1, '#d8d8e0');
      if (L.letras) {   // letras blancas grandes de estilo gótico
        const c = at(0.3, -4);
        px(c[0], c[1] - 3, 1, 5, c2); px(c[0] + 1, c[1] - 3, 2, 1, c2); px(c[0] + 2, c[1] - 1, 1, 1, c2); px(c[0] + 1, c[1] + 1, 2, 1, c2);
        const d = at(0.3, 4); px(d[0], d[1] - 3, 1, 5, c2); px(d[0] + 2, d[1] - 3, 1, 5, c2); px(d[0] + 1, d[1] - 1, 1, 1, c2); px(d[0] - 1, d[1] - 3, 1, 1, c2);
      }
      break;
    }
    case 'mediaCremallera': {
      px(s[0] - 4, s[1] - 7, 9, 3, shade(shirt, -0.1)); px(s[0] - 4, s[1] - 7, 9, 1, shade(shirt, 0.1));
      limb([s[0] + 2, s[1] - 5], at(0.25, 2), 1, shade(c2, -0.3));
      px(s[0] - hw, s[1] - 6, 2, 10, shade(shirt, -0.08));
      break;
    }
    case 'astronauta': {
      const st = at(0.18); px(st[0] - hw, st[1] - 3, TW, 2, c2);
      const pa = at(0.38, -4); disc(pa[0], pa[1], 2, '#2f5fb3'); px(pa[0], pa[1] - 1, 1, 1, '#ffd23f');
      const pb = at(0.38, 3); px(pb[0], pb[1] - 1, 3, 2, '#d62828'); px(pb[0], pb[1] - 1, 1, 2, '#f4f4f4');
      const bl = at(0.72); px(bl[0] - hw, bl[1] - 6, TW, 2, '#8a8f98');
      px(s[0] - 4, s[1] - 7, 9, 2, '#c8ccd4');
      break;
    }
    case 'jersey': px(s[0] - 3, s[1] - 6, 7, 2, shade(shirt, -0.25)); break;
    case 'toga': {
      const pc = at(0.25); px(pc[0] - 4, pc[1] + 1, 4, 1, shade(skin, -0.2)); px(pc[0] + 1, pc[1] + 1, 4, 1, shade(skin, -0.2));
      for (let k = 0; k < 3; k++) { const a = at(0.45 + k * 0.1); px(a[0] - 2, a[1], 2, 1, shade(skin, -0.16)); px(a[0] + 1, a[1], 2, 1, shade(skin, -0.16)); }
      px(pc[0] - 1, pc[1] - 3, 1, 9, shade(skin, -0.12));
      limb([s[0] - hw + 1, s[1] - 5], at(0.8, hw - 2), 3, shirt); limb([s[0] - hw + 2, s[1] - 4], at(0.78, hw - 3), 1, shade(shirt, -0.18));
      px(s[0] - hw, s[1] - 6, 3, 3, '#ffd23f');
      break;
    }
    case 'futbolista': px(s[0] - 2, s[1] - 6, 6, 2, c2); px(s[0], s[1] - 5, 2, 2, shade(shirt, 0.1)); { const b = at(0.75); px(b[0] - hw, b[1] - 6, TW, 1, c2); } break;
    case 'rayas_atleti': px(s[0] - 3, s[1] - 6, 7, 1, shade(pants, 0.1)); break;
    case 'urbana': {
      const pk = at(0.62, -1); px(pk[0] - 3, pk[1], 8, 4, shade(shirt, -0.18)); px(pk[0] - 3, pk[1], 8, 1, shade(shirt, -0.3));
      limb([s[0] + 1, s[1] - 5], [s[0] + 1, s[1] + 3], 1, c2); limb([s[0] + 4, s[1] - 5], [s[0] + 4, s[1] + 2], 1, c2);
      break;
    }
  }
  if (ex.corbata) limb([s[0] + 2, s[1] - 3], at(0.62, 2), 2, acc);
  if (ex.cadena) {
    limb([s[0] - 3, s[1] - 5], [s[0] + 1, s[1] - 1], 1, '#ffd23f'); limb([s[0] + 1, s[1] - 1], [s[0] + 4, s[1] - 5], 1, '#ffd23f');
    px(s[0], s[1] - 1, 3, 3, '#ffd23f'); px(s[0] + 1, s[1], 1, 1, '#fff3a0');
  }
  if (ex.chapas) { limb([s[0] - 2, s[1] - 5], [s[0] + 1, s[1] - 1], 1, '#c8ccd4'); limb([s[0] + 1, s[1] - 1], [s[0] + 4, s[1] - 5], 1, '#c8ccd4'); px(s[0], s[1] - 1, 2, 3, '#d8dce4'); px(s[0] + 2, s[1], 2, 3, '#aeb4be'); }
  if (ex.estetoscopio) { limb([s[0] - 3, s[1] - 5], at(0.35, -3), 1, '#5a6070'); limb([s[0] + 4, s[1] - 5], at(0.3, 5), 1, '#5a6070'); const d = at(0.38, -3); px(d[0] - 1, d[1], 3, 2, '#c8ccd4'); }
  if (ex.mascarilla) { px(s[0] - 3, s[1] - 7, 8, 3, '#e8e8ec'); px(s[0] - 3, s[1] - 7, 8, 1, '#ffffff'); px(s[0] - 4, s[1] - 7, 1, 2, '#9aa0a6'); }
  if (ex.auricularesCuello && !pose.cascos) { px(s[0] - 5, s[1] - 7, 10, 2, '#2a2a36'); px(s[0] - 6, s[1] - 7, 3, 4, '#2a2a36'); px(s[0] + 4, s[1] - 7, 3, 4, '#2a2a36'); px(s[0] + 5, s[1] - 6, 1, 2, acc); }
  // cinturón
  const bc = at(0.8);
  if (ropa === 'kimono') { px(bc[0] - hw, bc[1] - 7, TW, 3, acc); px(bc[0] + 2, bc[1] - 5, 2, 5, acc); px(bc[0] + 4, bc[1] - 4, 2, 4, acc); }
  else if (ropa === 'policia') { px(bc[0] - hw, bc[1] - 6, TW, 2, '#1a1a1a'); px(bc[0] - 1, bc[1] - 6, 2, 2, '#ffd23f'); }
  else if (ropa === 'toga') { px(bc[0] - hw, bc[1] - 6, TW, 2, '#5a3a22'); px(bc[0], bc[1] - 6, 2, 2, '#c8ccd4'); }
  else if (ropa !== 'bata' && ropa !== 'astronauta') px(bc[0] - hw, bc[1] - 6, TW, 1, shade(pants, -0.4));

  // pierna delantera
  leg(pF, pose.fl, false);

  // faldones (bata larga y chaqueta de kimono) por encima de las piernas
  if (ropa === 'bata') {
    limb([p[0] - 3, p[1] - 4], lerp(p, pose.bl[0], 0.85), 7, shade(shirt, -0.14));
    limb([p[0] + 2, p[1] - 4], lerp(p, pose.fl[0], 0.85), 7, shirt);
    const hem = lerp(p, pose.fl[0], 0.85); px(hem[0] - 3, hem[1] + 2, 6, 1, shade(shirt, -0.25));
  }
  if (ropa === 'kimono') {
    limb([p[0] - 3, p[1] - 5], lerp(p, pose.bl[0], 0.25), 7, shade(shirt, -0.12));
    limb([p[0] + 2, p[1] - 5], lerp(p, pose.fl[0], 0.25), 7, shirt);
    px(bc[0] - hw, bc[1] - 7, TW, 3, acc); px(bc[0] + 2, bc[1] - 5, 2, 6, acc); px(bc[0] + 4, bc[1] - 4, 2, 5, shade(acc, 0.15));
  }

  drawHead(ctx, ox, oy, pose, L, { px, limb, disc });

  // brazo delantero + objeto en la mano
  arm(sF, pose.fa, false);
  if (L.mano && pose.mano !== false) drawItem(L.mano, pose.fa, { px, limb, disc }, L, fist);
  drawProps(props, pose, { px, limb, disc }, L, fist);
}

function drawHead(ctx, ox, oy, pose, L, { px, limb, disc }) {
  const ex = L.extras || {};
  const skin = L.piel, hair = L.colorPelo, beard = L.colorBarba || hair, acc = L.acc || '#e84118';
  const props = pose.props || [];
  const hx = Math.round(pose.h[0]), hy = Math.round(pose.h[1]);
  const dark = shade(skin, -0.45);
  // cara
  px(hx - 5, hy - 5, 10, 10, skin); px(hx - 4, hy - 6, 8, 1, skin); px(hx - 4, hy + 5, 8, 1, skin);
  if (ex.caraRedonda) { px(hx - 6, hy - 4, 12, 9, skin); px(hx - 5, hy + 5, 10, 1, skin); px(hx - 3, hy + 6, 7, 1, shade(skin, -0.1)); px(hx + 3, hy + 2, 2, 1, mixHex(skin, '#ff6a6a', 0.3)); }
  px(hx - 5, hy + 3, 10, 2, shade(skin, -0.1));
  if (ex.caraRedonda) px(hx - 5, hy + 3, 11, 2, shade(skin, -0.06));
  px(hx + 5, hy, 1, 2, skin);                                       // nariz
  if (ex.caraRedonda) px(hx + 6, hy, 1, 2, skin);
  px(hx - 2, hy - 1, 2, 3, shade(skin, -0.18));                      // oreja
  px(hx - 2, hy, 1, 1, shade(skin, -0.32));

  // barba (antes de ojos y boca)
  const B = L.barba || (ex.barba ? 'llena' : ex.perilla ? 'perilla' : null);
  const stub = mixHex(skin, beard, 0.45);
  switch (B) {
    case 'corta': px(hx - 2, hy + 1, 7, 5, stub); px(hx - 3, hy - 1, 1, 4, stub); px(hx + 1, hy + 2, 4, 1, stub); break;
    case 'perfilada': px(hx - 2, hy + 2, 7, 4, mixHex(skin, beard, 0.7)); px(hx - 3, hy, 1, 4, mixHex(skin, beard, 0.7)); px(hx + 2, hy + 2, 3, 1, beard); break;
    case 'llena': px(hx - 1, hy + 1, 6, 5, beard); px(hx - 3, hy + 1, 2, 3, beard); break;
    case 'bigoteBarbilla': px(hx + 1, hy + 2, 5, 1, beard); px(hx + 1, hy + 2, 1, 2, beard); px(hx + 2, hy + 4, 3, 2, beard); px(hx + 3, hy + 6, 1, 1, beard); break;
    case 'perilla': px(hx + 1, hy + 2, 5, 1, beard); px(hx + 1, hy + 4, 4, 3, beard); px(hx + 2, hy + 7, 2, 1, beard); break;
  }
  if (ex.bigote) { px(hx + 1, hy + 2, 5, 1, beard); px(hx + 1, hy + 2, 1, 2, beard); px(hx + 5, hy + 2, 1, 2, beard); }

  // ojos
  const eyes = pose.ojos || (L.ojosEntrecerrados && /grande|sonrisa|picara/.test(pose.boca || L.boca || '') ? 'cerrados' : null);
  if (eyes === 'cerrados') { px(hx + 2, hy, 2, 1, OUT); px(hx + 2, hy - 1, 1, 1, OUT); }
  else if (eyes === 'x') { px(hx + 2, hy - 1, 1, 1, OUT); px(hx + 4, hy - 1, 1, 1, OUT); px(hx + 3, hy, 1, 1, OUT); px(hx + 2, hy + 1, 1, 1, OUT); px(hx + 4, hy + 1, 1, 1, OUT); }
  else if (eyes === 'guino') { px(hx + 2, hy, 3, 1, OUT); }
  else { px(hx + 2, hy - 1, 2, 2, '#ffffff'); px(hx + 3, hy - 1, 1, 1, L.ojos || OUT); px(hx + 3, hy, 1, 1, OUT); }
  // cejas
  const brow = shade(hair, -0.2);
  if (L.cejas === 'gruesas') px(hx + 1, hy - 3, 4, 2, shade(hair, -0.35)); else px(hx + 1, hy - 3, 3, 1, brow);
  if (pose.boca === 'grito' || pose.boca === 'dolor') px(hx + 1, hy - 3, 1, 1, shade(skin, -0.1));
  if (props.includes('gafasBajadas')) px(hx + 1, hy - 4, 3, 1, brow);
  // boca
  const boca = pose.boca || L.boca || 'media';
  const lip = shade(skin, -0.42);
  switch (boca) {
    case 'seria': px(hx + 2, hy + 3, 3, 1, lip); break;
    case 'media': px(hx + 2, hy + 3, 3, 1, lip); px(hx + 5, hy + 2, 1, 1, lip); break;
    case 'sonrisa': px(hx + 1, hy + 2, 1, 1, lip); px(hx + 2, hy + 3, 4, 1, lip); px(hx + 2, hy + 3, 3, 1, '#ffffff'); px(hx + 2, hy + 4, 3, 1, lip); break;
    case 'picara': px(hx + 1, hy + 3, 1, 1, lip); px(hx + 2, hy + 3, 4, 1, '#ffffff'); px(hx + 2, hy + 4, 4, 1, lip); px(hx + 6, hy + 2, 1, 1, lip); break;
    case 'grande': px(hx + 1, hy + 2, 5, 3, '#7a1a1a'); px(hx + 1, hy + 2, 5, 1, '#ffffff'); px(hx + 2, hy + 4, 3, 1, '#d9606a'); break;
    case 'grito': px(hx + 2, hy + 2, 3, 4, '#5a0f14'); px(hx + 2, hy + 2, 3, 1, '#ffffff'); break;
    case 'abierta': px(hx + 2, hy + 2, 3, 3, '#5a0f14'); break;
    case 'dolor': px(hx + 2, hy + 3, 3, 2, '#5a0f14'); px(hx + 2, hy + 3, 3, 1, '#ffffff'); break;
    case 'triste': px(hx + 2, hy + 4, 3, 1, lip); px(hx + 1, hy + 5, 1, 1, lip); px(hx + 5, hy + 5, 1, 1, lip); break;
    case 'morritos': px(hx + 5, hy + 2, 2, 2, mixHex(skin, '#d9606a', 0.6)); px(hx + 7, hy + 3, 1, 1, mixHex(skin, '#d9606a', 0.5)); break;
  }
  if (B === 'perilla' || B === 'bigoteBarbilla') px(hx + 1, hy + 2, 5, 1, beard);

  // pelo
  const fade = mixHex(hair, skin, L.degradado ? 0.55 : 0);
  const short = () => { px(hx - 5, hy - 7, 10, 3, hair); px(hx - 6, hy - 6, 3, 6, L.degradado ? fade : hair); px(hx + 2, hy - 5, 4, 1, hair); px(hx - 3, hy - 7, 5, 1, shade(hair, 0.25)); };
  switch (L.pelo) {
    case 'largo': short(); px(hx - 7, hy - 5, 4, 13, hair); px(hx - 6, hy + 7, 3, 2, shade(hair, -0.2)); break;
    case 'coleta': short(); limb([hx - 6, hy - 4], [hx - 11, hy + 5], 3, hair); px(hx - 7, hy - 5, 2, 2, acc); break;
    case 'pincho': short(); px(hx - 5, hy - 9, 2, 2, hair); px(hx - 2, hy - 10, 2, 3, hair); px(hx + 1, hy - 9, 2, 2, hair); px(hx + 3, hy - 8, 3, 2, hair); break;
    case 'rizo': px(hx - 7, hy - 9, 13, 5, hair); px(hx - 8, hy - 6, 5, 10, hair); px(hx + 4, hy - 6, 3, 2, hair);
      for (let i = 0; i < 6; i++) px(hx - 7 + i * 2, hy - 9 + (i % 2), 1, 1, shade(hair, 0.3)); break;
    case 'rizoGrande': {
      px(hx - 9, hy - 12, 16, 8, hair); px(hx - 11, hy - 9, 8, 13, hair); px(hx + 3, hy - 10, 5, 6, hair); px(hx - 7, hy - 14, 10, 3, hair); px(hx + 5, hy - 6, 3, 3, hair);
      for (let i = 0; i < 18; i++) { const a = i * 0.9; px(hx - 3 + Math.cos(a) * 7, hy - 7 + Math.sin(a) * 5, 1, 1, shade(hair, 0.32)); }
      for (let i = 0; i < 6; i++) px(hx - 10 + (i % 2), hy - 6 + i * 2, 1, 1, shade(hair, 0.3));
      break;
    }
    case 'calvo': px(hx - 6, hy - 2, 2, 4, hair); px(hx - 2, hy - 5, 3, 1, shade(skin, 0.35)); break;
    case 'mono': short(); px(hx - 6, hy - 11, 5, 4, hair); px(hx - 5, hy - 11, 2, 1, shade(hair, 0.3)); break;
    case 'cresta': px(hx - 6, hy - 4, 2, 4, shade(hair, -0.3)); px(hx - 3, hy - 11, 4, 6, hair); px(hx - 2, hy - 11, 2, 1, shade(hair, 0.35)); break;
    case 'rapado': {
      const buzz = mixHex(hair, skin, 0.35);
      px(hx - 5, hy - 7, 10, 2, buzz); px(hx - 6, hy - 6, 2, 5, buzz); px(hx - 4, hy - 6, 2, 1, buzz);
      for (let i = 0; i < 5; i++) px(hx - 5 + i * 2, hy - 7 + (i % 2), 1, 1, shade(buzz, -0.15));
      px(hx - 2, hy - 7, 3, 1, shade(skin, 0.3));
      break;
    }
    case 'flequillo': {
      short(); px(hx + 1, hy - 6, 5, 2, hair); px(hx + 2, hy - 4, 1, 1, hair); px(hx + 4, hy - 4, 2, 1, hair); px(hx + 6, hy - 5, 1, 1, shade(hair, -0.2));
      px(hx - 2, hy - 8, 6, 1, hair); px(hx, hy - 8, 3, 1, shade(hair, 0.25));
      break;
    }
    case 'mullet': short(); px(hx - 8, hy - 4, 3, 11, hair); px(hx - 7, hy + 6, 3, 3, hair); px(hx - 8, hy + 7, 2, 2, shade(hair, -0.2)); px(hx - 7, hy - 2, 1, 6, shade(hair, 0.25)); px(hx - 1, hy - 8, 4, 1, hair); break;
    case 'mulletPunta': {
      px(hx - 5, hy - 9, 11, 4, hair); px(hx - 6, hy - 6, 3, 6, hair); px(hx + 3, hy - 6, 3, 2, hair);
      px(hx - 4, hy - 11, 2, 2, hair); px(hx - 1, hy - 12, 2, 3, hair); px(hx + 2, hy - 11, 2, 2, hair); px(hx + 5, hy - 10, 2, 2, hair);
      px(hx - 2, hy - 10, 1, 1, shade(hair, 0.3)); px(hx + 1, hy - 9, 1, 1, shade(hair, 0.3)); px(hx + 4, hy - 8, 1, 1, shade(hair, 0.3));
      px(hx - 8, hy - 4, 3, 11, hair); px(hx - 7, hy + 6, 3, 3, hair); px(hx - 7, hy - 2, 1, 6, shade(hair, 0.25));
      break;
    }
    case 'haciaAtras': {
      px(hx - 5, hy - 8, 10, 3, hair); px(hx - 7, hy - 7, 4, 5, hair); px(hx - 8, hy - 4, 4, 11, hair); px(hx - 7, hy + 6, 3, 3, shade(hair, -0.2));
      px(hx + 3, hy - 6, 2, 1, hair); px(hx - 3, hy - 8, 6, 1, shade(hair, 0.3)); px(hx - 6, hy - 6, 1, 4, shade(hair, 0.3)); px(hx - 7, hy - 2, 1, 6, shade(hair, 0.2));
      break;
    }
    case 'cortinas': {   // melena media con raya al medio hasta la mandíbula
      px(hx - 5, hy - 8, 11, 3, hair); px(hx - 7, hy - 7, 4, 6, hair); px(hx - 8, hy - 3, 4, 9, hair); px(hx - 7, hy + 5, 3, 1, shade(hair, -0.2));
      px(hx + 2, hy - 6, 4, 2, hair); px(hx + 5, hy - 5, 1, 4, hair); px(hx + 1, hy - 8, 1, 2, shade(hair, -0.3));
      px(hx - 3, hy - 8, 3, 1, shade(hair, 0.35)); px(hx + 3, hy - 7, 2, 1, shade(hair, 0.35)); px(hx - 7, hy - 3, 1, 6, shade(hair, 0.3));
      break;
    }
    case 'degradadoAlto': {
      px(hx - 4, hy - 7, 9, 2, hair); px(hx - 5, hy - 6, 2, 1, hair); px(hx + 1, hy - 6, 4, 1, hair);
      px(hx - 6, hy - 5, 2, 5, mixHex(hair, skin, 0.62)); px(hx - 4, hy - 5, 1, 2, mixHex(hair, skin, 0.5));
      px(hx - 2, hy - 7, 4, 1, shade(hair, 0.25));
      break;
    }
    case 'ondulado': {
      short(); px(hx + 2, hy - 6, 4, 2, hair); px(hx + 5, hy - 5, 1, 2, hair); px(hx + 3, hy - 4, 1, 1, hair);
      px(hx - 7, hy - 4, 2, 5, hair); px(hx - 7, hy + 1, 1, 1, hair); px(hx + 3, hy - 6, 1, 1, shade(hair, 0.3));
      break;
    }
    case 'despeinado': {
      short(); px(hx - 4, hy - 10, 2, 3, hair); px(hx - 1, hy - 10, 3, 2, hair); px(hx + 2, hy - 9, 3, 2, hair); px(hx + 4, hy - 7, 2, 2, hair); px(hx - 6, hy - 8, 2, 2, hair);
      px(hx - 3, hy - 10, 1, 1, shade(hair, 0.3)); px(hx + 1, hy - 9, 1, 1, shade(hair, 0.3));
      if (L.degradado !== false) px(hx - 6, hy - 5, 2, 4, mixHex(hair, skin, 0.45));
      break;
    }
    case 'rizoCorto': {
      px(hx - 5, hy - 9, 11, 4, hair); px(hx - 6, hy - 6, 3, 2, hair); px(hx + 2, hy - 6, 3, 1, hair);
      for (let i = 0; i < 6; i++) px(hx - 5 + i * 2, hy - 9 + (i % 2), 1, 1, shade(hair, 0.35));
      px(hx - 6, hy - 4, 2, 4, mixHex(hair, skin, 0.55));
      break;
    }
    case 'ladeado': {
      short(); px(hx + 1, hy - 7, 6, 2, hair); px(hx + 5, hy - 5, 2, 2, hair); px(hx + 6, hy - 4, 1, 1, hair);
      px(hx - 4, hy - 8, 7, 1, hair); px(hx - 2, hy - 9, 3, 1, hair); px(hx + 1, hy - 7, 4, 1, shade(hair, 0.3)); px(hx - 3, hy - 8, 2, 1, shade(hair, 0.3));
      break;
    }
    default: short();
  }
  if (L.entradas) { px(hx + 1, hy - 7, 5, 2, skin); px(hx + 1, hy - 5, 5, 1, skin); }

  // extras de cabeza
  const G = L.gafas || (ex.gafas ? 'normal' : null);
  if (G === 'sol') {
    const gy = props.includes('gafasBajadas') ? hy + 1 : hy - 2;
    px(hx + 1, gy, 5, 3, '#0c0c10'); px(hx + 2, gy, 2, 1, '#5a6a8a'); px(hx - 1, gy + 1, 2, 1, '#0c0c10');
  } else if (G === 'pasta') {
    px(hx + 1, hy - 2, 5, 1, OUT); px(hx + 1, hy + 1, 5, 1, OUT); px(hx + 1, hy - 2, 1, 4, OUT); px(hx + 5, hy - 2, 1, 4, OUT); px(hx - 1, hy - 1, 2, 1, OUT);
  } else if (G === 'normal') {
    px(hx + 1, hy - 2, 5, 3, OUT); px(hx + 2, hy - 1, 3, 1, '#9fe0ff'); px(hx - 1, hy - 1, 2, 1, OUT);
  }
  if (ex.pendientes) { const c = typeof ex.pendientes === 'string' ? ex.pendientes : '#ffd23f'; px(hx - 2, hy + 2, 1, 2, c); px(hx - 3, hy + 3, 1, 1, c); px(hx - 1, hy + 3, 1, 1, c); }
  if (ex.piercing) { px(hx + 5, hy + 2, 1, 1, '#e8e8f0'); px(hx + 6, hy + 1, 1, 1, '#b8b8c8'); }
  if (ex.gorra) { px(hx - 6, hy - 9, 11, 4, acc); px(hx + 4, hy - 6, 5, 2, shade(acc, -0.25)); px(hx - 3, hy - 9, 4, 1, shade(acc, 0.3)); if (ex.pin) px(hx + 1, hy - 8, 2, 2, '#d8d8e0'); }
  if (ex.gorraAtras) { px(hx - 6, hy - 9, 11, 4, acc); px(hx - 11, hy - 6, 6, 2, shade(acc, -0.25)); px(hx - 2, hy - 9, 4, 1, shade(acc, 0.3)); px(hx + 1, hy - 6, 4, 1, shade(acc, -0.15)); }
  if (ex.gorraPolicia) {
    px(hx - 6, hy - 11, 12, 5, acc); px(hx - 7, hy - 10, 14, 2, acc); px(hx - 3, hy - 11, 6, 1, shade(acc, 0.25));
    px(hx - 6, hy - 6, 12, 2, '#111111'); px(hx + 3, hy - 5, 6, 2, '#111111');
    px(hx, hy - 10, 2, 3, '#ffd23f'); px(hx, hy - 9, 1, 1, '#fff3a0');
  }
  if (G === 'protectoras') { px(hx - 6, hy - 10, 12, 1, '#3a3a44'); px(hx - 2, hy - 12, 7, 3, '#5ad1ff'); px(hx - 1, hy - 12, 2, 1, '#c8f2ff'); px(hx - 2, hy - 12, 7, 1, '#3a3a44'); }
  if (ex.laurel) {
    const gold = '#ffd23f', dk = '#c89a1a';
    for (let i = 0; i < 6; i++) { const x = hx - 6 + i * 2; px(x, hy - 8 + (i % 2), 2, 2, i % 2 ? dk : gold); }
    px(hx + 5, hy - 7, 2, 2, gold); px(hx - 7, hy - 6, 2, 2, dk);
  }
  if (ex.cinta) { px(hx - 6, hy - 5, 12, 2, acc); limb([hx - 6, hy - 4], [hx - 10, hy], 2, acc); }
  if (ex.auriculares || pose.cascos) { const hp = '#2a2a36'; px(hx - 3, hy - 9, 6, 1, hp); px(hx - 5, hy - 8, 2, 3, hp); px(hx - 4, hy - 4, 4, 6, hp); px(hx - 3, hy - 3, 2, 4, acc); px(hx - 4, hy + 2, 4, 1, shade(hp, -0.3)); }
}

function dirOf([el, ha]) { let dx = ha[0] - el[0], dy = ha[1] - el[1]; const len = Math.hypot(dx, dy) || 1; return [dx / len, dy / len]; }

function drawItem(kind, [el, ha], { px, limb, disc }, L, fist) {
  const [dx, dy] = dirOf([el, ha]);
  const nx = -dy, ny = dx;
  const at = (a, b = 0) => [ha[0] + dx * a + nx * b, ha[1] + dy * a + ny * b];
  switch (kind) {
    case 'raqueta': {
      limb(ha, at(7), 2, '#6d4c41');
      const c = at(13), col = L.raqueta || '#2a9d8f';
      for (let u = -6; u <= 6; u++) for (let v = -4; v <= 4; v++) {
        const r = (u * u) / 36 + (v * v) / 16;
        if (r <= 1) { const q = [c[0] + dx * u + nx * v, c[1] + dy * u + ny * v]; px(q[0], q[1], 1, 1, r > 0.62 ? col : ((u + v) % 3 ? '#eef6d8' : '#c9d6b0')); }
      }
      fist(ha, 0);
      break;
    }
    case 'micro': {
      limb(at(-1), at(5), 2, '#222222');
      const c = at(7); disc(c[0], c[1], 2, '#7d858c'); px(c[0] - 1, c[1] - 2, 2, 1, '#c8d0d6');
      const l = at(3); px(l[0] - 1, l[1] - 1, 3, 2, '#d4202c');
      fist(ha, 0);
      break;
    }
    case 'balon': {
      const c = at(4, -1);
      disc(c[0], c[1], 4, '#f4f4f4');
      px(c[0] - 1, c[1] - 1, 3, 3, '#1b1b1b'); px(c[0] - 4, c[1], 2, 2, '#1b1b1b'); px(c[0] + 3, c[1] - 2, 1, 2, '#1b1b1b'); px(c[0] + 1, c[1] + 3, 2, 1, '#1b1b1b'); px(c[0] - 2, c[1] - 4, 2, 1, '#1b1b1b');
      px(c[0] - 2, c[1] - 3, 1, 1, '#ffffff');
      break;
    }
    case 'espray': {
      const x = ha[0], y = ha[1], col = L.acc || '#ff3c8e';
      px(x - 2, y - 9, 5, 9, col); px(x - 2, y - 9, 1, 9, shade(col, 0.35));
      px(x - 2, y - 6, 5, 2, '#f4f4f4'); px(x - 1, y - 11, 3, 2, '#d8d8e0'); px(x + 1, y - 12, 2, 1, '#888888');
      fist(ha, 0);
      break;
    }
  }
}

function drawProps(props, pose, { px, limb, disc }, L, fist) {
  const ha = pose.fa[1], hb = pose.ba[1], [dx, dy] = dirOf(pose.fa);
  for (const pr of props) {
    switch (pr) {
      case 'dedo': limb(ha, [ha[0] + dx * 5, ha[1] + dy * 5], 2, L.piel); break;
      case 'placa': px(ha[0] + 1, ha[1] - 5, 5, 6, '#ffd23f'); px(ha[0] + 2, ha[1] - 4, 3, 3, '#fff3a0'); px(ha[0] + 3, ha[1] - 3, 1, 1, '#c89a1a'); px(ha[0] + 1, ha[1] + 1, 5, 1, '#3a2a1a'); fist(ha, 0); break;
      case 'cigarro': px(ha[0] + 1, ha[1] - 3, 4, 1, '#f4f4f4'); px(ha[0] + 5, ha[1] - 3, 1, 1, '#ff7a1a'); break;
      case 'humo': px(ha[0] + 5, ha[1] - 6, 2, 2, '#c8c8d0'); px(ha[0] + 6, ha[1] - 9, 2, 2, '#dcdce4'); px(ha[0] + 5, ha[1] - 12, 3, 2, '#e8e8f0'); break;
      case 'papel': px((ha[0] + hb[0]) / 2 - 2, (ha[1] + hb[1]) / 2 - 2, 5, 2, '#f4f4f4'); break;
      case 'pelotaAbajo': disc(ha[0] + 10, 58, 1, '#d7f23a'); break;
      case 'pelotaArriba': disc(ha[0] + 11, 44, 1, '#d7f23a'); break;
      case 'casco': { const c = [hb[0] - 1, hb[1] - 3]; disc(c[0], c[1], 5, '#f2f3f6'); px(c[0] - 1, c[1] - 3, 5, 4, '#ff8c1a'); px(c[0], c[1] - 3, 2, 1, '#ffd0a0'); px(c[0] - 5, c[1] + 3, 10, 2, '#c8ccd4'); break; }
    }
  }
}

// ---------- contorno + variantes ----------
function outline(ctx, w, h, cellW, cellH, col = OUT) {
  const img = ctx.getImageData(0, 0, w, h); const d = img.data;
  const a = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3] > 0 ? 1 : 0;
  const [r, g, b] = hexToRgb(col);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (a[i]) continue;
    const cx = Math.floor(x / cellW) * cellW, cy = Math.floor(y / cellH) * cellH;
    const n = (x > cx && a[i - 1]) || (x < cx + cellW - 1 && a[i + 1]) || (y > cy && a[i - w]) || (y < cy + cellH - 1 && a[i + w]);
    if (n) { d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; }
  }
  ctx.putImageData(img, 0, 0);
}
// silueta oscura con borde morado (sirve también para hojas dibujadas a mano)
function silhouette(srcCanvas) {
  const c = document.createElement('canvas'); c.width = srcCanvas.width; c.height = srcCanvas.height;
  const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(srcCanvas, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height); const d = img.data, W = c.width, H = c.height;
  const solid = (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 40;
  const edge = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (solid(x, y) && (!solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1))) edge[y * W + x] = 1;
  for (let i = 0; i < W * H; i++) {
    if (d[i * 4 + 3] <= 40) { d[i * 4 + 3] = 0; continue; }
    if (edge[i]) { d[i * 4] = 190; d[i * 4 + 1] = 90; d[i * 4 + 2] = 255; } else { d[i * 4] = 22; d[i * 4 + 1] = 12; d[i * 4 + 2] = 34; }
    d[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); return c;
}

function addCanvasSheet(scene, key, canvas, fw = FW, fh = FH) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.addCanvas(key, canvas);
  const cols = Math.max(1, Math.floor(canvas.width / fw));
  FRAMES.forEach((f, i) => tex.add(f, 0, (i % cols) * fw, Math.floor(i / cols) * fh, fw, fh));
  return tex;
}

// =====================================================================
//  ARTE PROPIO: hojas de sprites PNG dibujadas a mano o con IA (ver ARTE_PROPIO.md)
// =====================================================================
//  Tira horizontal con los frames en el orden de ARTE_FRAMES, mirando a la DERECHA,
//  fondo transparente, pies en el borde inferior (o `pies` px por encima).
//  Los 19 primeros son el formato original; del 20 al 25 son opcionales (poses nuevas).
//  Las celdas vacías o que falten usan un frame parecido (FALLBACK).
export const ARTE_FRAMES = ['idle0', 'idle1', 'walk0', 'walk1', 'jump', 'crouch', 'punch', 'kick', 'cpunch', 'sweep', 'jkick', 'special', 'upper', 'hit', 'block', 'cblock', 'ko', 'win', 'intro',
  'dizzy', 'win2', 'intro2', 'lose', 'pre0', 'pre1'];
export const CUSTOM_DEFAULT = { frameW: 104, frameH: 132, pies: 0 };
export const FALLBACK = {
  idle1: 'idle0', walk0: 'idle0', walk1: 'walk0', jump: 'idle0', crouch: 'idle0',
  punch: 'idle0', kick: 'punch', cpunch: 'crouch', sweep: 'kick', jkick: 'kick',
  special: 'punch', upper: 'punch', hit: 'idle0', block: 'idle0', cblock: 'crouch',
  ko: 'hit', win: 'idle0', intro: 'win',
  dizzy: 'hit', win2: 'win', intro2: 'intro', lose: 'crouch', pre0: 'special', pre1: 'pre0',
};
// frame interno del juego -> celda de la hoja propia
const ARTE_ALIAS = { win0: 'win', win1: 'win2', pres0: 'intro', pres1: 'intro2' };

export function customSpriteConfig(def) {
  if (!def.sprite) return null;
  const cfg = typeof def.sprite === 'string' ? { src: def.sprite } : def.sprite;
  return { ...CUSTOM_DEFAULT, ...cfg };
}
function cellIsEmpty(ctx, x, y, w, h) {
  const d = ctx.getImageData(x, y, w, h).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 8) return false;
  return true;
}

// Monta la hoja propia en el orden interno de FRAMES, con los pies a la misma altura
// relativa que los sprites generados (así el resto del juego no distingue unos de otros)
function customSheet(scene, def) {
  const cfg = customSpriteConfig(def), key = 'custom_' + def.id;
  if (!cfg || !scene.textures.exists(key)) return null;
  const src = scene.textures.get(key).getSourceImage();
  const { frameW: w, frameH: h } = cfg, pies = cfg.pies || 0;
  const cols = Math.floor(src.width / w);
  if (cols < 1 || src.height < h) { console.warn('[sprites] ' + def.id + ': la imagen es más pequeña que un frame; uso el sprite generado'); return null; }
  const sc = document.createElement('canvas'); sc.width = src.width; sc.height = src.height;
  const sctx = sc.getContext('2d', { willReadFrequently: true }); sctx.imageSmoothingEnabled = false; sctx.drawImage(src, 0, 0);
  const have = {};
  ARTE_FRAMES.forEach((f, i) => { if (i < cols && !cellIsEmpty(sctx, i * w, 0, w, h)) have[f] = i; });
  if (have.idle0 == null) { console.warn('[sprites] ' + def.id + ': falta idle0 (primer frame); uso el sprite generado'); return null; }
  const resolve = (f) => { let k = f, n = 0; while (have[k] == null && n++ < 30) k = FALLBACK[k] || 'idle0'; return have[k] ?? have.idle0; };
  const missing = ARTE_FRAMES.filter(f => have[f] == null);
  if (missing.length) console.info('[sprites] ' + def.id + ': frames que faltan (se usa uno parecido): ' + missing.join(', '));
  // celda de salida: pies en la fila ORIGIN_Y de la celda
  const feet = h - pies;
  const fh = Math.ceil(feet / ORIGIN_Y), dy = Math.round(fh * ORIGIN_Y) - feet;
  const c = document.createElement('canvas'); c.width = w * FRAMES.length; c.height = fh;
  const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.imageSmoothingEnabled = false;
  FRAMES.forEach((f, i) => { const cell = resolve(ARTE_ALIAS[f] || f); ctx.drawImage(sc, cell * w, 0, w, h, i * w, dy, w, h); });
  return { canvas: c, fw: w, fh, k: FH / h, cfg, src: sc };
}

// Genera la hoja de sprites de un personaje (+ silueta si se pide) y su retrato
export function buildFighterTextures(scene, def, { shadow = false } = {}) {
  // Las poses compartidas apuntan a la misma región de textura, sin duplicar la hoja.
  const source = 'custom_' + def.id;
  if (def.sprite?.atlas && scene.textures.exists(source)) {
    const { frameW:w, frameH:h } = def.sprite;
    const texture = scene.textures.get(source);
    const slots = {punch:1,cpunch:1,special:1,upper:1,kick:2,jkick:2,sweep:2,crouch:3,
      cblock:3,lose:3,ko:3,hit:4,dizzy:4};
    const register = tex => FRAMES.forEach(f=>tex.add(f,0,(slots[f]||0)*w,0,w,h));
    const key='f_'+def.id;
    scene.textures.renameTexture(source,key);
    register(texture);
    if(shadow)register(scene.textures.addCanvas(key+'_sh',silhouette(texture.getSourceImage())));
    def._frame={w,h,k:60/h,custom:true};
    return;
  }
  const custom = customSheet(scene, def);
  let c, fw = FW, fh = FH;
  if (custom) { ({ canvas: c, fw, fh } = custom); }
  else {
    c = document.createElement('canvas'); c.width = FW * FRAMES.length; c.height = FH;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    FRAMES.forEach((f, i) => drawFighter(ctx, i * FW + OX, OY, poseFor(def, f), def.look));
    outline(ctx, c.width, c.height, FW, FH);
  }
  addCanvasSheet(scene, 'f_' + def.id, c, fw, fh);
  def._frame = { w: fw, h: fh, k: custom ? custom.k : 1, custom: !!custom };   // escala para que mida lo mismo que uno generado
  if (shadow) addCanvasSheet(scene, 'f_' + def.id + '_sh', silhouette(c), fw, fh);

  // retrato procedural 28x28 recortado de la cabeza
  const pc = document.createElement('canvas'); pc.width = 28; pc.height = 28;
  const pctx = pc.getContext('2d');
  const bg1 = shade(def.especial.color, -0.6), bg2 = shade(def.especial.color, -0.35);
  for (let y = 0; y < 28; y++) { pctx.fillStyle = y > 14 ? (y % 2 ? bg2 : bg1) : bg1; pctx.fillRect(0, y, 28, 1); }
  if (custom && custom.cfg.retrato) { const [rx, ry, rw, rh] = custom.cfg.retrato; pctx.imageSmoothingEnabled = false; pctx.drawImage(custom.src, rx, ry, rw, rh, 0, 0, 28, 28); }
  else if (custom) { const s = Math.round(fw * 0.5); pctx.imageSmoothingEnabled = false; pctx.drawImage(c, Math.round((fw - s) / 2), Math.round(fh * 0.03), s, s, 0, 0, 28, 28); }
  else pctx.drawImage(c, 0 * FW + 13, 0, 28, 28, 0, 0, 28, 28);
  if (scene.textures.exists('p_' + def.id)) scene.textures.remove('p_' + def.id);
  scene.textures.addCanvas('p_' + def.id, pc);
  if (shadow) {
    const sc = silhouette(pc);
    const sctx = sc.getContext('2d'); sctx.fillStyle = '#ffe66d'; sctx.font = '16px "Press Start 2P"'; sctx.textAlign = 'center'; sctx.fillText('?', 14, 21);
    if (scene.textures.exists('p_' + def.id + '_sh')) scene.textures.remove('p_' + def.id + '_sh');
    scene.textures.addCanvas('p_' + def.id + '_sh', sc);
  }
}

// escala de dibujo de un personaje (1 si es generado; menor si su hoja propia es más grande)
export const spriteK = (def) => (def._frame ? def._frame.k : 1);
export const isCustom = (def) => !!(def._frame && def._frame.custom);

// Clave del retrato a usar (foto pixelada si existe)
export function portraitKey(scene, def, hidden = false) {
  if (hidden) return 'p_' + def.id + '_sh';
  if (def.foto && scene.textures.exists('foto_' + def.id)) return 'foto_' + def.id;
  return 'p_' + def.id;
}

// Plantillas para el arte propio (ARTE_PROPIO.md), en el orden de ARTE_FRAMES y a 104x132 por frame.
//   modo 'guia'    -> rejilla con número, nombre, suelo, eje y maniquí semitransparente
//   modo 'vacia'   -> lienzo transparente del tamaño exacto
//   modo 'ejemplo' -> hoja válida: el sprite generado ampliado x2 (con 3 celdas vacías a propósito)
export function plantillaCanvas(scene, def, modo = 'guia') {
  const W = 104, H = 132, n = ARTE_FRAMES.length;
  const INTERNO = { win: 'win0', win2: 'win1', intro: 'pres0', intro2: 'pres1' };
  const c = document.createElement('canvas'); c.width = W * n; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  if (modo === 'vacia') return c;
  const tex = scene.textures.get('f_' + def.id), src = tex.getSourceImage();
  const vacias = modo === 'ejemplo' ? ['cpunch', 'cblock', 'jkick'] : [];
  ARTE_FRAMES.forEach((f, i) => {
    const X = i * W;
    if (modo === 'guia') {
      x.fillStyle = i % 2 ? '#f2f2f6' : '#e6e6ee'; x.fillRect(X, 0, W, H);
      if (i >= 19) { x.fillStyle = 'rgba(255,210,63,0.18)'; x.fillRect(X, 0, W, H); }
      x.strokeStyle = '#9a9ab0'; x.strokeRect(X + 0.5, 0.5, W - 1, H - 1);
      x.fillStyle = '#3dd6ff'; for (let y = 14; y < H - 2; y += 6) x.fillRect(X + W / 2, y, 1, 3);   // eje central
    }
    if (vacias.includes(f)) return;
    const fr = tex.get(INTERNO[f] || f);
    // los pies del sprite generado (fila 63 de 66) al borde inferior de la celda
    const dy = H - 2 * 64;
    x.globalAlpha = modo === 'guia' ? 0.35 : 1;
    x.drawImage(src, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, X, dy, W, H);
    x.globalAlpha = 1;
    if (modo === 'guia') {
      x.fillStyle = '#ff3c8e'; x.fillRect(X, H - 1, W, 1);                                            // suelo
      x.fillStyle = '#140c1c'; x.font = 'bold 10px sans-serif'; x.fillText((i + 1) + ' ' + f, X + 4, 12);
      if (i >= 19) { x.font = '8px sans-serif'; x.fillText('opcional', X + 4, 23); }
    }
  });
  return c;
}

// ---------- efectos ----------
export function buildFxTextures(scene) {
  const mk = (key, w, h, fn) => {
    if (scene.textures.exists(key)) return;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d'); fn(ctx, (x, y, ww, hh, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, ww, hh); });
    scene.textures.addCanvas(key, c);
  };
  const star = (cA, cB) => (ctx, px) => {
    px(5, 0, 2, 12, cA); px(0, 5, 12, 2, cA); px(2, 2, 2, 2, cA); px(8, 2, 2, 2, cA); px(2, 8, 2, 2, cA); px(8, 8, 2, 2, cA);
    px(4, 4, 4, 4, cB); px(5, 1, 2, 2, cB); px(5, 9, 2, 2, cB); px(1, 5, 2, 2, cB); px(9, 5, 2, 2, cB);
  };
  for (const [key,color] of [['spark','#ff932b'],['bspark','#77caff']]) {
    mk(key,36,36,ctx=>{
      const g=ctx.createRadialGradient(18,18,0,18,18,18);
      g.addColorStop(0,'#ffffff');
      g.addColorStop(.2,color+'bb');
      g.addColorStop(1,color+'00');
      ctx.fillStyle=g;
      ctx.fillRect(0,0,36,36);
    });
  }
  mk('dust', 6, 6, (ctx, px) => { px(1, 1, 4, 4, '#d9cbb0'); px(0, 2, 6, 2, '#d9cbb0'); px(2, 0, 2, 6, '#d9cbb0'); px(2, 2, 2, 2, '#fff7e6'); });
  mk('smoke', 6, 6, (ctx, px) => { px(1, 1, 4, 4, '#c8c8d0'); px(0, 2, 6, 2, '#c8c8d0'); px(2, 0, 2, 6, '#c8c8d0'); px(2, 2, 2, 2, '#f4f4f8'); });
  mk('px', 2, 2, (ctx, px) => px(0, 0, 2, 2, '#ffffff'));
  mk('dstar', 7, 7, (ctx, px) => { px(3, 0, 1, 7, '#140c1c'); px(0, 3, 7, 1, '#140c1c'); px(2, 2, 3, 3, '#140c1c'); px(3, 1, 1, 5, '#ffe14d'); px(1, 3, 5, 1, '#ffe14d'); px(3, 3, 1, 1, '#ffffff'); });
  mk('dcuffs', 14, 7, (ctx, px) => { for (const cx of [3, 10]) { px(cx - 3, 1, 6, 5, '#140c1c'); px(cx - 2, 2, 4, 3, '#c9d6e8'); px(cx - 1, 3, 2, 1, '#140c1c'); } px(6, 3, 2, 1, '#8a97a8'); });
  mk('shadow', 55, 11, ctx => {
    ctx.scale(5,1);
    const gradient=ctx.createRadialGradient(5.5,5.5,0,5.5,5.5,5.5);
    gradient.addColorStop(0,'rgba(1,4,10,.72)');
    gradient.addColorStop(.55,'rgba(1,4,10,.45)');
    gradient.addColorStop(1,'rgba(1,4,10,0)');
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,11,11);
  });
  // nube de humo (granada de Óscar)
  mk('nubehumo', 40, 26, (ctx, px) => {
    const blob = (x, y, r, c) => { for (let yy = -r; yy <= r; yy++) { const w = Math.floor(Math.sqrt(r * r - yy * yy)); px(x - w, y + yy, w * 2, 1, c); } };
    [[10, 15, 8], [20, 11, 10], [30, 15, 8], [20, 18, 7]].forEach(([x, y, r]) => blob(x, y, r, '#8a8f98'));
    [[10, 14, 6], [20, 10, 8], [30, 14, 6]].forEach(([x, y, r]) => blob(x, y, r, '#b8bcc4'));
    blob(18, 7, 3, '#dcdee4');
  });
  // bicho original que sale de la bola de captura de Diego (2 frames)
  if (!scene.textures.exists('bicho')) {
    const c = document.createElement('canvas'); c.width = 56; c.height = 22; const x = c.getContext('2d');
    for (let f = 0; f < 2; f++) {
      const P = makePen(x, f * 28, 0);
      P.disc(13, 12, 7, '#2f6fd8'); P.px(6, 11, 15, 5, '#2f6fd8'); P.disc(14, 10, 4, '#4f8ff0');
      P.px(19, 7, 3, 2, '#ffd23f'); P.px(21, 4, 2, 3, '#ffd23f'); P.px(22, 2, 1, 2, '#fff3a0');            // cuerno
      P.px(17, 9, 3, 3, '#ffffff'); P.px(19, 10, 1, 2, '#140c1c');                                           // ojo
      P.px(3, 9, 4, 2, '#ffd23f'); P.px(1, 7, 3, 2, '#ffd23f');                                              // cola de rayo
      P.px(9 + f * 2, 17, 3, 4, '#1f4fa8'); P.px(16 - f * 2, 17, 3, 4, '#1f4fa8');                           // patas
      P.px(8, 13, 10, 1, '#ffd23f');
    }
    outline(x, 56, 22, 28, 22);
    const tex = scene.textures.addCanvas('bicho', c); tex.add(0, 0, 0, 0, 28, 22); tex.add(1, 0, 28, 0, 28, 22);
  }
}

// ---------- proyectiles: cada uno con su gráfico (2 frames) ----------
const PROJ_ART = {
  kiai: [22, 16, (P, f, col) => {
    P.disc(13, 8, 6, shade(col, -0.2)); P.disc(13, 8, 4, col); P.disc(14, 8, 2, '#ffffff');
    for (let i = 0; i < 4; i++) P.px(1 + i * 2 + f, 5 + ((i + f) % 3) * 2, 3, 2, shade(col, 0.2 - i * 0.1));
  }],
  bola: [16, 14, (P, f, col) => {
    P.px(0, 5 + f, 4, 3, shade(col, -0.3)); P.px(2, 3 - f, 3, 2, shade(col, -0.3));
    P.disc(9, 7, 5, col); P.px(7, 4, 5, 5, shade(col, 0.5)); P.px(9, 5, 3, 2, '#ffffff');
  }],
  pan: [26, 10, (P, f) => {
    P.px(2, 2, 22, 6, '#d38b35'); P.px(1, 3, 24, 4, '#d38b35'); P.px(3, 2, 20, 2, '#e9ac5a');
    for (let i = 0; i < 4; i++) { P.px(5 + i * 5, 3, 3, 1, '#f6d79a'); P.px(6 + i * 5, 4, 2, 1, '#f6d79a'); }
    P.px(2, 7, 22, 1, '#a8641f');
    if (f) { P.px(0, 1, 1, 1, '#f6d79a'); P.px(25, 8, 1, 1, '#f6d79a'); }
  }],
  pastilla: [18, 10, (P, f, col) => {
    P.px(2, 2, 14, 6, col); P.px(1, 3, 16, 4, col); P.px(9, 2, 7, 6, '#f4f4f4'); P.px(9, 3, 8, 4, '#f4f4f4');
    P.px(3, 3, 5, 1, shade(col, 0.5)); P.px(10, 3, 5, 1, '#ffffff'); P.px(8, 2, 1, 6, shade(col, -0.3));
  }],
  // frame 0: pastilla · frame 1: bote de jarabe
  farmaco: [12, 14, (P, f, col) => {
    if (!f) { P.px(1, 5, 10, 5, col); P.px(6, 5, 5, 5, '#f4f4f4'); P.px(2, 6, 3, 1, shade(col, 0.5)); }
    else { P.px(3, 4, 6, 9, '#8a4a1a'); P.px(3, 7, 6, 4, '#f4f4f4'); P.px(4, 8, 2, 1, '#2fbf5a'); P.px(4, 1, 4, 3, '#2fbf5a'); P.px(4, 4, 1, 8, '#b06a2a'); }
  }],
  tenis: [14, 10, (P, f, col) => {
    P.px(0, 4, 4, 1, shade(col, -0.2)); P.px(1, 6, 3, 1, shade(col, -0.3));
    P.disc(9, 5, 4, col); P.px(6 + f, 2, 1, 6, '#ffffff'); P.px(11 - f, 2, 1, 6, '#ffffff'); P.px(8, 3, 2, 1, shade(col, 0.5));
  }],
  cohete: [32, 14, (P, f, col) => {
    const fl = f ? '#ffd23f' : '#ff8c1a';
    P.px(0, 5, 6 + f * 2, 4, fl); P.px(2, 4, 4, 6, f ? '#ff8c1a' : '#ffd23f'); P.px(4, 6, 3, 2, '#ffffff');
    P.px(7, 4, 16, 6, '#e6e9ef'); P.px(7, 4, 16, 2, '#ffffff'); P.px(7, 9, 16, 1, '#9aa3b0');
    P.px(23, 5, 3, 4, col); P.px(26, 6, 3, 2, col); P.px(29, 7, 1, 1, col);
    P.px(8, 1, 4, 3, col); P.px(8, 10, 4, 3, col);
    P.px(16, 5, 3, 3, '#5ad1ff'); P.px(17, 5, 1, 1, '#ffffff');
  }],
  // código verde (hackeo de Javi)
  codigo: [26, 14, (P, f, col) => {
    const bits = f ? ['1', '0', '1', '1', '0'] : ['0', '1', '0', '0', '1'];
    bits.forEach((b, i) => { const x = 1 + i * 5, y = 2 + ((i + f) % 3) * 2; if (b === '1') { P.px(x + 1, y, 1, 7, col); P.px(x, y + 1, 1, 1, col); } else { P.px(x, y + 1, 1, 5, col); P.px(x + 2, y + 1, 1, 5, col); P.px(x + 1, y, 1, 1, col); P.px(x + 1, y + 6, 1, 1, col); } });
    P.px(0, 11, 26, 1, shade(col, -0.4)); P.px(22, 3, 3, 1, '#ffffff');
  }],
  glitch: [22, 16, (P, f, col) => {
    let s = f ? 99 : 7; const r = () => { s = (s * 1103515245 + 12345) >>> 0; return (s >>> 16) / 65536; };
    for (let i = 0; i < 18; i++) { const w = 2 + Math.floor(r() * 6), x = Math.floor(r() * (22 - w)), y = 2 + Math.floor(r() * 12); P.px(x, y, w, 1 + Math.floor(r() * 2), [col, '#ff3cf0', '#ffffff', shade(col, -0.4)][i % 4]); }
  }],
  granada: [12, 14, (P, f, col) => {
    P.disc(6, 8, 5, col); P.px(3, 6, 6, 1, shade(col, -0.35)); P.px(3, 10, 6, 1, shade(col, -0.35)); P.px(5, 4, 1, 8, shade(col, -0.35));
    P.px(4, 1, 4, 3, '#8a8f98'); P.px(8, 2, 3, 1, '#8a8f98'); P.px(9, 0, 2, 2, f ? '#ffd23f' : '#c9cdd4');
  }],
  // granada de humo (bote cilíndrico)
  humo: [12, 14, (P, f, col) => {
    P.px(3, 4, 7, 9, col); P.px(3, 4, 2, 9, shade(col, 0.3)); P.px(3, 7, 7, 2, '#e8e8ec'); P.px(4, 1, 5, 3, '#8a8f98'); P.px(9, 1, 2, 1, '#8a8f98');
    if (f) { P.px(0, 0, 2, 2, '#c8c8d0'); P.px(1, 3, 2, 1, '#dcdce4'); }
  }],
  balon: [12, 12, (P, f) => {
    P.disc(6, 6, 5, '#f4f4f4');
    const sp = f ? [[5, 5, 3, 3], [1, 3, 2, 2], [9, 7, 2, 2], [4, 10, 2, 1]] : [[4, 4, 3, 3], [8, 2, 2, 2], [1, 8, 2, 2], [8, 9, 2, 1]];
    sp.forEach(([x, y, w, h]) => P.px(x, y, w, h, '#1b1b1b')); P.px(3, 2, 1, 1, '#ffffff');
  }],
  // lata de bebida abollada (sin marca)
  lata: [10, 14, (P, f, col) => {
    P.px(2, 2, 7, 11, col); P.px(2, 2, 2, 11, shade(col, 0.35)); P.px(2, 1, 7, 1, '#c8ccd4'); P.px(2, 13, 7, 1, '#9aa0a6');
    P.px(6, 5, 2, 3, shade(col, -0.4)); P.px(3, 8, 5, 2, '#f4f4f4'); P.px(7, 9, 1, 2, shade(col, -0.35));
  }],
  // chorro cómico de sangre de nariz (Fer), estilo dibujos
  sangre: [30, 12, (P, f, col) => {
    for (let i = 0; i < 6; i++) { const x = 2 + i * 4 + (f ? 1 : 0), y = 5 + Math.round(Math.sin(i + f) * 2); P.disc(x, y, i > 3 ? 2 : 1, col); }
    P.disc(26, 6, 3, col); P.px(25, 4, 2, 1, shade(col, 0.5));
    P.px(4 + f, 9, 2, 2, col); P.px(12 - f, 1, 2, 2, col);
  }],
  // bola de captura inventada (azul y dorada, con estrella)
  captura: [14, 14, (P, f) => {
    P.disc(7, 7, 6, '#2f6fd8'); P.disc(6, 6, 3, '#4f8ff0');
    for (let i = -5; i <= 5; i++) P.px(7 + i, 7 + (f ? i : -i) * 0.6, 1, 2, '#ffd23f');
    P.px(6, 3, 2, 5, '#ffd23f'); P.px(4, 5, 6, 1, '#ffd23f'); P.px(6, 5, 2, 1, '#ffffff');
  }],
  espray: [30, 22, (P, f, col) => {
    const blobs = f ? [[8, 11, 6], [16, 8, 7], [22, 13, 6], [14, 15, 5]] : [[9, 10, 6], [17, 10, 7], [23, 11, 5], [12, 15, 5]];
    blobs.forEach(([x, y, r]) => P.disc(x, y, r, shade(col, -0.1)));
    blobs.forEach(([x, y, r]) => P.disc(x - 1, y - 1, r - 2, col));
    P.disc(17, 8, 2, shade(col, 0.5)); P.px(3, 9 + f, 2, 2, '#ffd23f'); P.px(1, 13 - f, 2, 2, '#3dd6ff');
  }],
  sonido: [20, 18, (P, f, col) => {
    for (let k = 0; k < 3; k++) { const r = 4 + k * 3 + f; for (let a = -0.9; a <= 0.9; a += 0.12) P.px(2 + Math.cos(a) * r, 10 + Math.sin(a) * r * 1.2, 2, 2, k === 1 ? '#ffffff' : col); }
    P.px(14, 2 + f, 2, 5, col); P.px(15, 2 + f, 3, 2, col); P.px(12, 6 + f, 3, 2, col);
  }],
  esposas: [22, 12, (P, f) => {
    const ring = (cx, cy) => { P.disc(cx, cy, 4, '#c9d6e8'); P.disc(cx, cy, 2, null); };
    ring(5, f ? 5 : 7); ring(17, f ? 7 : 5);
    for (let i = 0; i < 3; i++) P.px(9 + i * 2, 6, 2, 1, i % 2 ? '#8a97a8' : '#c9d6e8');
  }],
  onda: [16, 14, (P, f, col) => {
    P.px(3, 7, 10, 6, col); P.px(5, 3 - f, 6, 10, col); P.px(6, 5, 4, 8, shade(col, 0.5)); P.px(7, 6, 2, 6, '#ffffff');
  }],
};
// propiedades de juego de cada proyectil
export const PROJ = {
  kiai:     { speed: 260, dmg: 11 },
  bola:     { speed: 250, dmg: 11 },
  esposas:  { speed: 240, dmg: 8 },
  pan:      { speed: 235, dmg: 11, spin: 720 },
  pastilla: { speed: 250, dmg: 10, spin: 900 },
  farmaco:  { speed: 210, dmg: 4, spin: 600, arc: -260, count: 5, fixedFrame: true },
  tenis:    { speed: 340, dmg: 10 },
  cohete:   { speed: 160, accel: 520, dmg: 13, smoke: true },
  codigo:   { speed: 240, dmg: 7, flicker: true },
  glitch:   { speed: 230, dmg: 7, flicker: true },
  granada:  { speed: 170, dmg: 14, arc: -330, spin: 540, onLand: 'explota' },
  humo:     { speed: 180, dmg: 3, arc: -300, spin: 480, onLand: 'nube' },
  balon:    { speed: 300, dmg: 11, spin: 900 },
  lata:     { speed: 270, dmg: 11, spin: 1000 },
  sangre:   { speed: 290, dmg: 10, desde: 'cara' },
  captura:  { speed: 190, dmg: 5, arc: -320, spin: 720, onLand: 'bicho' },
  espray:   { speed: 140, dmg: 8, grow: true, life: 1.6 },
  sonido:   { speed: 220, dmg: 10, ground: true },
  onda:     { speed: 210, dmg: 10, ground: true },
};
export const projKind = (esp) => esp.proyectil || (esp.tipo === 'onda' ? 'onda' : 'bola');
export const needsProj = (esp) => !!esp && (!!esp.proyectil || ['bola', 'onda', 'rafaga', 'lanzaCarga', 'invocar'].includes(esp.tipo));

export function buildProjectileTextures(scene, def) {
  [def.especial, def.especial2].forEach((esp, n) => {
    if (!esp || !needsProj(esp)) return;
    const key = 'pr_' + def.id + (n ? '_2' : '');
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const kind = projKind(esp);
    const [w, h, draw] = PROJ_ART[kind] || PROJ_ART.bola;
    const c = document.createElement('canvas'); c.width = w * 2; c.height = h; const ctx = c.getContext('2d', { willReadFrequently: true });
    for (let f = 0; f < 2; f++) {
      const P = makePen(ctx, f * w, 0);
      const disc0 = P.disc;
      P.disc = (cx, cy, r, col) => { if (col === null) { ctx.save(); ctx.globalCompositeOperation = 'destination-out'; disc0(cx, cy, r, '#000'); ctx.restore(); } else disc0(cx, cy, r, col); };
      ctx.save(); ctx.beginPath(); ctx.rect(f * w, 0, w, h); ctx.clip();
      draw(P, f, esp.color);
      ctx.restore();
    }
    outline(ctx, c.width, c.height, w, h);
    const tex = scene.textures.addCanvas(key, c);
    tex.add(0, 0, 0, 0, w, h); tex.add(1, 0, w, 0, w, h);
  });
}
