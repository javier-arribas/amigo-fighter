import { Save, RIVALES } from './progress.js';

// Se aplica una sola vez por ronda. Los multiplicadores duran hasta el siguiente reset.
const skills = {
  arturo:   ['¡Alto! Rival más lento', (p,r) => r.spd *= .6],
  wark:     ['Rival sin energía', (p,r) => r.meter = 0],
  tadeo:    ['Botiquín +22 vida', p => heal(p,22)],
  fer:      ['Remontada +35% daño', p => p.pow *= 1.35],
  perico:   ['+12 vida y un especial', p => { heal(p,12); charge(p); }],
  miguel:   ['Escudo de 3 segundos', p => p.invuln = 3000],
  fayos:    ['Turbo +40% velocidad', p => p.spd *= 1.4],
  cardenas: ['Energía al máximo', p => p.meter = 100],
  javi:     ['Hackeo +1 especial', (p,r) => { r.meter = 0; charge(p); p.inverted = 0; }],
  oscar:    ['Humo · rival -30% daño', (p,r) => r.pow *= .7],
  canals:   ['+20% velocidad y daño', p => { p.spd *= 1.2; p.pow *= 1.2; }],
  mateo:    ['Escudo 2s y especial', p => { p.invuln = 2000; charge(p); }],
  diego:    ['+15 vida y +20% daño', p => { heal(p,15); p.pow *= 1.2; }],
};
function heal(p,n) {
  p.hp = Math.min(p.maxHp,p.hp+n);
  p.ghostHp = Math.max(p.hp,p.ghostHp);
}
function charge(p) { p.meter = Math.min(100,p.meter+34); }
export function corner(idx) {
  const available = RIVALES.slice(0,Math.min(idx,Save.data.next));
  const def = available.find(c => c.id === Save.data.ally) || available.at(-1);
  if (!def) return null;
  const [label, apply] = skills[def.id] || skills.tadeo;
  return { def, label, apply };
}
