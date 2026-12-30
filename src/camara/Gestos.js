// Convierte los puntos del cuerpo (MediaPipe Pose) en las mismas 7 acciones que Controls.js.
// No toca ni la cámara ni la pantalla: recibe puntos y devuelve { left, right, up, down, punch, kick, special }.
// Las distancias se miden en «torsos» (hombros-cadera), así da igual la altura o lo lejos que estés.
export const ACCIONES = ['left', 'right', 'up', 'down', 'punch', 'kick', 'special'];

// Umbrales a sensibilidad 1. Con más sensibilidad hace falta menos movimiento.
export const UMBRAL = {
  lado: 0.55,      // cadera fuera del centro: un paso corto (inclinarse o pegar no mueve)
  agacharse: 0.30, // bajada de hombros y cadera
  salto: 0.18,     // subida de hombros y cadera
  punoLado: 0.35,  // cuánto se estira el brazo de golpe hacia un lado
  punoFrente: 0.40, // cuánto avanza la muñeca de golpe hacia la cámara
  patada: 0.30,    // cuánto sube una rodilla respecto a la otra
  cruz: 0.72,      // brazos abiertos a los lados (del todo = 1 más o menos)
};
const PULSO = 130;     // ms que dura una pulsación, para que el juego no se la pierda
const VENTANA = 350;   // ms en los que un golpe tiene que completarse
const ESPERA = 120;    // ms que el puño espera por si el otro brazo también se abre (sería el especial)
const PERDIDO = 300;   // ms sin ver a nadie antes de soltarlo todo

const HOMBRO = [11, 12], MUNECA = [15, 16], CADERA = [23, 24], RODILLA = [25, 26], TOBILLO = [27, 28], NARIZ = 0;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const medio = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const visto = (p, min = 0.5) => (p.visibility ?? 1) >= min;
const pareja = (lm, [a, b], min) => Math.max(lm[a].visibility ?? 1, lm[b].visibility ?? 1) >= min;
const mediana = v => { const s = [...v].sort((a, b) => a - b); return s[s.length >> 1]; };

export function cuerpoVisible(lm) {
  // de lado, un hombro o una rodilla tapa al otro: basta con ver bien uno de cada pareja
  return !!lm && [HOMBRO, CADERA, RODILLA].every(q => pareja(lm, q, 0.5)) && [...HOMBRO, ...CADERA, ...RODILLA].every(i => lm[i].x > 0 && lm[i].x < 1 && lm[i].y > 0 && lm[i].y < 1);
}

// lm ya viene como se ve en pantalla (Camara.js lo pone en espejo si es la selfie); aquí se corrige la proporción
function medir(lm, aspecto) {
  const p = i => ({ x: lm[i].x * aspecto, y: lm[i].y });
  const hombros = medio(p(11), p(12)), cadera = medio(p(23), p(24));
  return { p, hombros, cadera, torso: dist(hombros, cadera) };
}

// Junta muestras con la persona quieta y saca su postura neutra.
export class Calibrador {
  constructor(duracion = 3000) { this.duracion = duracion; this.reiniciar(); }
  reiniciar() { this.m = []; this.hecho = 0; this.t0 = null; }
  // devuelve { progreso, motivo, resultado }
  paso(lm, aspecto, t) {
    if (!cuerpoVisible(lm)) { this.reiniciar(); return { progreso: 0, motivo: 'fuera' }; }
    const d = medir(lm, aspecto);
    if (this.m.length) {
      const o = this.m[0];
      if (Math.abs(d.cadera.x - o.cx) > o.torso * 0.2 || Math.abs(d.hombros.y - o.y) > o.torso * 0.15) this.reiniciar();
    }
    // cada fotograma cuenta 100 ms como mucho: un tirón al arrancar no acorta la calibración
    if (this.t0 !== null) this.hecho += Math.min(100, t - this.t0);
    this.t0 = t;
    this.m.push({
      y: d.hombros.y, cx: d.cadera.x, cy: d.cadera.y, torso: d.torso,
      // en guardia una pierna ya está algo más alta: se guarda para descontarla
      rodillas: d.p(25).y - d.p(26).y, tobillos: d.p(27).y - d.p(28).y,
      muslo: (d.p(25).y - d.p(23).y + d.p(26).y - d.p(24).y) / 2,
    });
    const progreso = Math.min(1, this.hecho / this.duracion);
    if (progreso < 1 || this.m.length < 10) return { progreso, motivo: 'quieto' };
    const resultado = {};
    for (const k of Object.keys(this.m[0])) resultado[k] = mediana(this.m.map(s => s[k]));
    // sentado o demasiado de lado: el muslo no se ve de pie
    if (resultado.muslo < resultado.torso * 0.4) { this.reiniciar(); return { progreso: 0, motivo: 'depie' }; }
    return { progreso: 1, motivo: 'listo', resultado };
  }
}

export class Gestos {
  constructor(calibracion, sensibilidad = 1) {
    this.cal = calibracion; this.sensibilidad = sensibilidad;
    this.reiniciar();
  }

  reiniciar() {
    this.pulso = {}; this.hist = []; this.ultimo = -1e9;
    this.lado = 0; this.agachado = false; this.saltando = false; this.pateando = false;
    this.brazo = [true, true]; // listo para otro puñetazo
    this.punoT = this.especialT = this.recogeT = -1e9; this.pendiente = null; this.cruzT = 1e9; this.enEspecial = false;
    this.valores = {}; this.dx = 0; this.orden = -1;   // en el espejo, el hombro izquierdo queda a la izquierda
  }

  // lm: puntos de imagen (0..1); mundo: puntos en metros; t: ms
  actualizar(lm, mundo, aspecto, t) {
    if (!lm || !mundo || !pareja(lm, HOMBRO, 0.5) || !pareja(lm, CADERA, 0.3)) {
      if (t - this.ultimo > PERDIDO) { const u = this.ultimo; this.reiniciar(); this.ultimo = u; }
      return this.salida(t);
    }
    this.ultimo = t;
    const c = this.cal, T = c.torso, s = this.sensibilidad, U = k => UMBRAL[k] / s;
    const d = medir(lm, aspecto), p = d.p, v = this.valores;

    // --- PATADA: una rodilla mucho más alta que la otra, o un pie levantado
    let patada = 0;
    if (visto(lm[25], 0.4) && visto(lm[26], 0.4)) patada = Math.abs(p(25).y - p(26).y - c.rodillas) / T;
    if (visto(lm[27], 0.6) && visto(lm[28], 0.6)) patada = Math.max(patada, Math.abs(p(27).y - p(28).y - c.tobillos) / T * 0.6);
    v.patada = patada / U('patada');
    if (!this.pateando && v.patada >= 1) { this.pateando = true; this.pulsar('kick', t); }
    else if (this.pateando && v.patada < 0.5) this.pateando = false;

    // --- MOVERSE por zonas: en el centro, quieto; a cada lado, anda. Manda la cadera, no los hombros.
    const dx = this.dx = (d.cadera.x - c.cx) / T;
    v.lado = dx / U('lado');
    if (Math.abs(v.lado) >= 1 && !this.pateando) this.lado = Math.sign(dx);
    else if (Math.abs(v.lado) < 0.7 || Math.sign(dx) !== this.lado) this.lado = 0;

    // --- AGACHARSE Y SALTAR: hombros y cadera bajan o suben a la vez
    const dh = (d.hombros.y - c.y) / T, dc = (d.cadera.y - c.cy) / T;
    v.agacharse = Math.min(dh, dc) / U('agacharse');
    this.agachado = v.agacharse >= (this.agachado ? 0.6 : 1);
    const nariz = p(NARIZ).y, mu = MUNECA.map(p), hayMano = MUNECA.map(i => visto(lm[i], 0.4));
    const brazosArriba = hayMano[0] && hayMano[1] && mu.every(m => m.y < nariz - T * 0.1);
    v.saltar = Math.max(Math.min(-dh, -dc) / U('salto'), brazosArriba ? 1 : 0);
    if (!this.saltando && v.saltar >= 1 && !this.pateando) { this.saltando = true; this.pulsar('up', t); }
    else if (this.saltando && v.saltar < 0.5) this.saltando = false;

    // --- BRAZOS: se guarda el pasado reciente para medir golpes rápidos
    const Tm = Math.max(0.3, Math.hypot(...['x', 'y', 'z'].map(k => (mundo[11][k] + mundo[12][k] - mundo[23][k] - mundo[24][k]) / 2)));
    const brazos = [0, 1].map(i => {
      const h = p(HOMBRO[i]);
      return {
        ok: hayMano[i],
        rel: (mu[i].x - h.x) / T,
        ext: Math.abs(mu[i].x - h.x) / T,                                   // hacia un lado
        fre: (mundo[HOMBRO[i]].z - mundo[MUNECA[i]].z) / Tm,                // hacia la cámara
        alto: (mu[i].y - h.y) / T,                                         // 0 = a la altura del hombro
      };
    });
    const separacion = dist(mu[0], mu[1]) / T;
    this.hist.push({ t, brazos });
    while (t - this.hist[0].t > VENTANA) this.hist.shift();
    const reciente = this.hist;
    const minimo = (i, k) => Math.min(...reciente.filter(q => q.brazos[i].ok).map(q => q.brazos[i][k]));

    // --- ESPECIAL: brazos en cruz. Se ve de frente, sin depender de la profundidad.
    // De lado los hombros se juntan y su orden baila: se conserva el último orden claro.
    const ancho = (p(HOMBRO[0]).x - p(HOMBRO[1]).x) / T, perfil = Math.abs(ancho) < 0.35;
    if (!perfil) this.orden = Math.sign(ancho);
    const fuera = [0, 1].map(i => (mu[i].x - p(HOMBRO[i]).x) * this.orden * (i ? -1 : 1) / T);
    const abierto = Math.max(Math.min(...fuera), perfil ? Math.min(...fuera.map(x => -x)) : -9);
    fuera.forEach((x, i) => { brazos[i].fuera = x; });
    const enCruz = hayMano[0] && hayMano[1] && brazos.every(b => Math.abs(b.alto) < 0.45);
    const cruz = enCruz ? Math.max(0, abierto) / U('cruz') : 0;
    // subir los brazos por los lados para saltar pasa por la cruz: tienen que pararse un instante en ella
    const paso = this.hist.filter(q => t - q.t <= 140);
    const quietos = [0, 1].every(i => { const a = paso.map(q => q.brazos[i].alto); return Math.max(...a) - Math.min(...a) < 0.25; });
    if (cruz < 1 || !quietos) this.cruzT = t;
    const cruzLista = t - this.cruzT >= 60;

    v.especial = cruz;
    if (!this.enEspecial && cruzLista && t - this.especialT > 900) {
      this.enEspecial = true; this.pulsar('special', t); this.especialT = t;
      this.brazo = [false, false]; this.pendiente = null;
    }
    if (this.enEspecial || this.pateando) this.recogeT = t + (this.enEspecial && perfil ? 250 : 0); // tras el especial o una patada los brazos se mueven solos
    if (perfil ? abierto < 0.3 : Math.max(...fuera) < 0.5) this.enEspecial = false; // no hay otro golpe hasta recoger los dos brazos

    // --- PUÑO: un solo brazo que se estira de golpe a la altura del pecho
    const fuerza = [0, 1].map(i => {
      const b = brazos[i];
      if (!b.ok || b.alto > 0.55 || b.alto < -0.6) return 0;
      const lado = b.ext > 0.65 ? (b.ext - minimo(i, 'ext')) / U('punoLado') : 0;
      const alturaAntes = Math.max(...reciente.filter(q => q.brazos[i].ok).map(q => q.brazos[i].alto));
      // al recoger un puño lateral la mano vuelve por delante del pecho: eso no es otro puño
      const recoge = Math.max(...reciente.filter(q => q.brazos[i].ok).map(q => q.brazos[i].ext)) - b.ext > 0.25;
      const frente = b.fre > 0.7 && alturaAntes < 0.75 && !recoge ? (b.fre - minimo(i, 'fre')) / U('punoFrente') : 0;
      return Math.max(lado, frente);
    });
    v.puno = Math.max(...fuerza);
    // ¿el otro brazo también se está abriendo o adelantando? Entonces no es un puñetazo
    // de perfil: ¿el brazo i se está yendo hacia atrás mientras el otro va hacia delante? Entonces es la cruz
    const atras = i => {
      if (!perfil || !hayMano[i]) return false;
      const s = Math.sign(brazos[1 - i].rel);
      return brazos[i].rel * s < 0 && Math.max(...reciente.map(q => q.brazos[i].rel * s)) - brazos[i].rel * s > 0.3;
    };
    const acompana = i => atras(i) || (fuerza[i] >= 0.6 && fuerza[i] >= fuerza[1 - i] * 0.85) || cruz >= 0.7 || (hayMano[i] && fuera[i] > 0.3 && fuera[i] - minimo(i, 'fuera') > 0.32);
    const libre = !brazosArriba && !this.enEspecial && t - this.recogeT > VENTANA;
    if (this.pendiente) {
      const { i, desde } = this.pendiente;
      if (!libre || acompana(1 - i)) { this.pendiente = null; this.punoT = t; }
      else if (t - desde >= ESPERA) { this.pendiente = null; this.pulsar('punch', t); this.punoT = t; }
    }
    for (const i of [0, 1]) {
      if (!this.pendiente && fuerza[i] >= 1 && this.brazo[i] && libre && t - this.punoT > 150) {
        this.brazo[i] = false;
        if (!acompana(1 - i)) this.pendiente = { i, desde: t };
      } else if (!this.brazo[i] && this.pendiente?.i !== i && brazos[i].ok && fuerza[i] < 0.4 && brazos[i].ext < 0.65) this.brazo[i] = true;
    }
    return this.salida(t);
  }

  // toma como centro el sitio actual, si no se ha ido muy lejos
  recentrar() { if (Math.abs(this.dx || 0) < 1.5) this.cal.cx += (this.dx || 0) * this.cal.torso; this.dx = 0; this.lado = 0; }

  // dónde está el jugador: 0 = centro, a partir de ±1 anda
  get posicion() { return this.valores.lado || 0; }
  // los dos bordes de la zona quieta, en 0..1 de la imagen
  bordes(aspecto) { const r = UMBRAL.lado / this.sensibilidad * this.cal.torso; return [(this.cal.cx - r) / aspecto, (this.cal.cx + r) / aspecto]; }

  pulsar(k, t) { this.pulso[k] = t + PULSO; }

  salida(t) {
    const r = {};
    for (const k of ACCIONES) r[k] = (this.pulso[k] ?? -1) > t;
    r.left = this.lado < 0; r.right = this.lado > 0; r.down = this.agachado;
    return r;
  }
}
