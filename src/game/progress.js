// Escalera del modo historia, dificultad y guardado. Todo sale de config/roster.js
import { PERSONAJES, JEFE_EXTRA, PROTA as PROTA_ID, ORDEN_HISTORIA, JEFE_FINAL, JEFE_SIEMPRE_DISPONIBLE } from '../config/roster.js';

const find = (id) => PERSONAJES.find(c => c.id === id);

export const PROTA = find(PROTA_ID) || PERSONAJES[0];
export const JEFE = (JEFE_FINAL && JEFE_FINAL !== 'extra' && find(JEFE_FINAL)) || JEFE_EXTRA;
export const JEFE_ES_EXTRA = JEFE === JEFE_EXTRA;

// rivales normales: el orden configurado y, detrás, cualquiera que se haya quedado fuera
const ordered = [...new Set([...ORDEN_HISTORIA, ...PERSONAJES.map(c => c.id)])]
  .map(find).filter(c => c && c !== PROTA && c !== JEFE);
export const RIVALES = ordered;

// cada paso de la escalera: { def, boss }
export const LADDER = [
  ...RIVALES.map(def => ({ def })),
  { def: JEFE, boss: true },
];

export const ALL = JEFE_ES_EXTRA ? [...PERSONAJES, JEFE] : [...PERSONAJES];
export const byId = (id) => ALL.find(c => c.id === id);

// dificultad de la CPU en la historia: empieza ya peleona y acaba a tope
export function difficulty(step) {
  if (step.boss) return 1;
  const i = RIVALES.indexOf(step.def);
  return 0.25 + 0.60 * (i / Math.max(1, RIVALES.length - 1));
}

export const DIFICULTADES = [
  { nombre: 'FÁCIL', nivel: 0.25 },
  { nombre: 'NORMAL', nivel: 0.55 },
  { nombre: 'DIFÍCIL', nivel: 0.8 },
  { nombre: 'LEYENDA', nivel: 1 },
];

const KEY = 'amigoFighter_v2';
const clone = (o) => JSON.parse(JSON.stringify(o));
const DEFAULT = { next: 0, ally: null, done: false, vs: { p1: null, p2: null, stage: 0, dif: 1 } };
export const Save = {
  data: clone(DEFAULT),
  load() {
    try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) this.data = { ...clone(DEFAULT), ...d, vs: { ...DEFAULT.vs, ...(d.vs || {}) } }; } catch (e) {}
    if (this.data.next > LADDER.length) this.data.next = LADDER.length;
    return this.data;
  },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) {} },
  newGame() { this.data.next = 0; this.data.ally = null; this.save(); },
  wipe() { this.data = clone(DEFAULT); this.save(); },
};
Save.load();

export const bossUnlocked = () => JEFE_SIEMPRE_DISPONIBLE || Save.data.done;
export const storyInProgress = () => Save.data.next > 0 && Save.data.next < LADDER.length;

// escenarios elegibles en versus (los de todos los personajes, sin repetir)
export const ESCENARIOS = (() => {
  const seen = new Set(), out = [];
  for (const c of ALL) { const k = c.escenario.tema + '|' + c.escenario.nombre; if (!seen.has(k)) { seen.add(k); out.push(c.escenario); } }
  return out;
})();
