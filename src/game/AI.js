// IA con dificultad 0..1
//  · se cubre por reflejos (más cuanto más difícil) y salta los proyectiles bajos
//  · castiga los golpes fallados, encadena combos y hace antiaéreos
//  · si la arrinconan, sale: salta por encima, usa un especial o contraataca
import { emptyInput } from './Controls.js';
import { METER_COST, ARENA } from './Fighter.js';

const RANGO = ['bola', 'onda', 'rafaga', 'invocar', 'lanzaCarga'], CERCA = ['gancho', 'giro', 'embiste'];

export class AI {
  constructor(level) {
    this.level = Math.max(0, Math.min(1, level));
    this.input = emptyInput();
    this.timer = 400; this.holdT = 0; this.hold = {};
    this.escapeCD = 0; this.comboStep = 0; this.reactCD = 0;
  }

  press(k) { this.input.pressed[k] = true; }
  holdFor(h, ms) { this.hold = h; this.holdT = ms; }

  update(dt, me, opp, scene) {
    const ms = dt * 1000;
    const I = this.input, L = this.level;
    for (const k in I.pressed) I.pressed[k] = false;
    if (this.holdT > 0) { this.holdT -= ms; if (this.holdT <= 0) this.hold = {}; }
    if (this.escapeCD > 0) this.escapeCD -= ms;
    if (this.reactCD > 0) this.reactCD -= ms;
    const done = () => { for (const k in I.held) I.held[k] = !!this.hold[k]; return I; };
    if (me.busy && me.state !== 'blockstun') return done();

    const dist = Math.abs(opp.x - me.x);
    const tw = opp.x > me.x ? 'right' : 'left', away = tw === 'right' ? 'left' : 'right';
    const e1 = me.def.especial, e2 = me.def.especial2;
    const canSp = me.meter >= METER_COST;
    const preferItem = e2?.objeto && Math.random() < 0.45;
    const pick = tipos => {
      if (preferItem && tipos.includes(e2.tipo)) return 2;
      if (tipos.includes(e1.tipo)) return 1;
      return e2 && tipos.includes(e2.tipo) ? 2 : 0;
    };
    const sp = (slot) => { this.press('special'); this.holdFor(slot === 2 ? { down: true } : {}, 60); for (const k in I.held) I.held[k] = !!this.hold[k]; return I; };
    const rnd = Math.random;

    // ---- defensa por reflejos ----
    const oppAtk = opp.state === 'attack' && opp.atk && opp.atk.phase !== 'recovery';
    const incoming = scene.projectiles.find(p => p.owner !== me && !(p.info && p.info.static) && Math.abs(p.x - me.x) < 150 && Math.sign(p.vx) === Math.sign(me.x - p.x));
    if ((oppAtk && dist < 115) || incoming) {
      if (!this.reacted) {
        this.reacted = true;
        if (rnd() < 0.25 + 0.65 * L) {
          if (canSp && e2 && e2.tipo === 'parada' && oppAtk && dist < 90 && rnd() < 0.5 * L) return sp(2);   // parada de portero
          const low = (opp.atk && opp.atk.level === 'low') || (incoming && incoming.ground);
          if (incoming && incoming.ground && rnd() < 0.6) this.holdFor({ up: true, [tw]: true }, 120);
          else if (incoming && !incoming.ground && dist > 120 && canSp && pick(RANGO) && rnd() < 0.4 * L) return sp(pick(RANGO));
          else this.holdFor({ [away]: true, down: low }, 240 + 220 * L);
          return done();
        }
      }
    } else this.reacted = false;

    // ---- esquina: no quedarse encerrado ----
    const nearWall = me.x < ARENA.min + 55 || me.x > ARENA.max - 55;
    const center = (ARENA.min + ARENA.max) / 2;
    const pinned = nearWall && dist < 95 && Math.sign(opp.x - me.x) === (me.x < center ? 1 : -1);
    if (pinned && this.escapeCD <= 0 && me.onGround && me.state !== 'blockstun') {
      this.escapeCD = 650 - 350 * L;
      const r = rnd();
      if (canSp && pick(['gancho']) && r < 0.35 + 0.3 * L) return sp(pick(['gancho']));          // gancho invulnerable
      if (canSp && pick(['embiste', 'lanzaCarga']) && r < 0.45 + 0.2 * L) return sp(pick(['embiste', 'lanzaCarga']));
      if (r < 0.78) { this.holdFor({ up: true, [tw]: true }, 140); return done(); }              // saltar por encima
      if (dist < 55) { this.press(rnd() < 0.5 ? 'punch' : 'kick'); return done(); }             // golpe rápido
    }

    // ---- castigo y combos ----
    const oppRecovering = opp.state === 'attack' && opp.atk && opp.atk.phase === 'recovery';
    const oppStunned = opp.state === 'hitstun' || opp.state === 'dizzy';
    if (dist < 68 && (oppRecovering || oppStunned) && this.reactCD <= 0 && rnd() < 0.35 + 0.6 * L) {
      this.reactCD = 120;
      this.comboStep = (this.comboStep + 1) % 4;
      if (oppStunned && canSp && pick(CERCA) && this.comboStep === 3) return sp(pick(CERCA));
      if (this.comboStep === 2) { this.holdFor({ down: true }, 80); this.press('kick'); return done(); }
      this.press(this.comboStep === 1 ? 'kick' : 'punch'); return done();
    }
    // antiaéreo
    if (!opp.onGround && dist < 95 && opp.vy > -150 && this.reactCD <= 0 && rnd() < 0.2 + 0.6 * L) {
      this.reactCD = 300;
      if (canSp && pick(['gancho'])) return sp(pick(['gancho']));
      this.press('kick'); return done();
    }

    // ---- decisiones normales ----
    this.timer -= ms;
    if (this.timer > 0) return done();
    this.timer = 440 - 330 * L + rnd() * (220 - 120 * L);
    const r = rnd();
    const aggro = 0.45 + 0.45 * L;                       // ganas de ir a por ti
    if (dist > 150) {
      if (canSp && pick(RANGO) && r < 0.25 + 0.3 * L) return sp(pick(RANGO));
      if (r < 0.55 + 0.3 * L) this.holdFor({ [tw]: true }, 300 + rnd() * 300);
      else if (r < 0.9) this.holdFor({ up: true, [tw]: true }, 100);
      else this.hold = {};
    } else if (dist > 70) {
      if (canSp && r < 0.18 + 0.25 * L && (pick(RANGO) || pick(['embiste']))) return sp(pick(RANGO) || pick(['embiste']));
      if (r < aggro) this.holdFor({ [tw]: true }, 200);
      else if (r < aggro + 0.15) this.holdFor({ up: true, [tw]: true }, 100);
      else if (r < aggro + 0.25) this.press('kick');
      else this.holdFor({ [away]: true }, 220);
    } else {
      if (canSp && pick(CERCA) && r < 0.12 + 0.25 * L) return sp(pick(CERCA));
      if (r < 0.34) this.press('punch');
      else if (r < 0.58) this.press('kick');
      else if (r < 0.7) { this.holdFor({ down: true }, 80); this.press('kick'); }
      else if (r < 0.8) { this.holdFor({ down: true }, 80); this.press('punch'); }
      else if (r < 0.8 + 0.12 * (1 - L)) this.holdFor({ [away]: true }, 280);
      else if (r < 0.95) this.holdFor({ [away]: true, down: rnd() < 0.5 }, 260 + 200 * L);   // se cubre
      else this.holdFor({ up: true, [tw]: true }, 100);
    }
    return done();
  }
}
