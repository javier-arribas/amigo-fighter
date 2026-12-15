// Luchador: estados, físicas, ataques y cajas de golpe
import { ORIGIN_Y, spriteK, needsProj } from '../gfx/sprites.js';
import { GROUND_Y } from '../gfx/stages.js';
import { Sound } from '../audio/sound.js';

export const S = 2;                // escala base de sprite
const GRAV = 1250, JUMP_V = -470;
export const METER_COST = 34;
// límites del escenario (Fight los ensancha si la pantalla es más ancha)
export const ARENA = { min: 26, max: 454 };

// box: [delante desde el centro, arriba desde los pies (negativo), ancho, alto] en píxeles de sprite
export const ATK = {
  punch:  { frame: 'punch',  startup: 50,  active: 90,  recovery: 140, dmg: 5, stun: 260, push: 80,  box: [6, -40, 18, 9],  level: 'mid' },
  kick:   { frame: 'kick',   startup: 110, active: 110, recovery: 230, dmg: 8, stun: 330, push: 120, box: [8, -34, 20, 11], level: 'mid', sfx: 'kick' },
  cpunch: { frame: 'cpunch', startup: 50,  active: 90,  recovery: 140, dmg: 4, stun: 240, push: 70,  box: [6, -26, 18, 9],  level: 'mid', crouch: true },
  sweep:  { frame: 'sweep',  startup: 120, active: 120, recovery: 320, dmg: 7, stun: 0,   push: 40,  box: [6, -8, 22, 8],   level: 'low', knockdown: true, crouch: true, sfx: 'kick' },
  jkick:  { frame: 'jkick',  startup: 60,  active: 600, recovery: 0,   dmg: 7, stun: 320, push: 90,  box: [4, -22, 20, 13], level: 'high', air: true, sfx: 'kick' },
};
export const SPECIALS = {
  bola:       { frame: 'special', startup: 200, active: 80,  recovery: 300, spawn: true },
  onda:       { frame: 'cpunch',  startup: 220, active: 80,  recovery: 320, spawn: true, crouch: true },
  rafaga:     { frame: 'special', startup: 180, active: 300, recovery: 280, spawn: true },
  invocar:    { frame: 'special', startup: 220, active: 80,  recovery: 340, spawn: true },
  // lanza algo y después carga: el golpe del cuerpo solo cuenta a partir de dashFrom
  lanzaCarga: { frame: 'special', startup: 170, active: 640, recovery: 260, spawn: true, dashFrom: 300, dashFrame: 'punch', moveX: 360, box: [2, -46, 22, 30], dmg: 9, stun: 0, push: 150, level: 'mid', knockdown: true, chip: 2 },
  embiste:    { frame: 'punch',   startup: 130, active: 330, recovery: 260, moveX: 340, box: [2, -46, 22, 30], dmg: 12, stun: 0, push: 160, level: 'mid', knockdown: true, chip: 3 },
  gancho:     { frame: 'upper',   startup: 40,  active: 360, recovery: 260, jumpVy: -520, moveX: 70, box: [0, -72, 20, 44], dmg: 13, stun: 0, push: 110, level: 'mid', knockdown: true, invuln: 160, chip: 3 },
  giro:       { frame: 'kick',    startup: 100, active: 600, recovery: 260, moveX: 150, box: [-20, -40, 42, 16], dmg: 4, stun: 220, push: 70, level: 'mid', multi: 150, spin: true, chip: 1 },
  // parada de portero: si le golpean durante la parada, contraataca
  parada:     { frame: 'block',   startup: 30,  active: 760, recovery: 220, parry: true },
};
const CONTRA = { frame: 'upper', startup: 20, active: 300, recovery: 240, jumpVy: -380, moveX: 130, box: [0, -66, 22, 44], dmg: 12, stun: 0, push: 130, level: 'mid', knockdown: true, chip: 2 };
const PRE_MS = 480;                 // duración de la pose previa (p. ej. golpes en el pecho)
const HURT = { stand: [-8, -54, 16, 54], crouch: [-9, -38, 18, 38], air: [-8, -54, 16, 44] };

export class Fighter {
  constructor(scene, def, x, facing, { hidden = false } = {}) {
    this.scene = scene; this.def = def;
    this.k = S * (def.escala || 1);                       // escala lógica (cajas de golpe)
    this.texKey = hidden ? 'f_' + def.id + '_sh' : 'f_' + def.id;
    this.shadowImg = scene.add.image(x, GROUND_Y + 1, 'shadow').setDepth(5);
    this.sprite = scene.add.sprite(x, GROUND_Y, this.texKey, 'idle0').setOrigin(0.5, ORIGIN_Y).setScale(this.k * spriteK(def)).setDepth(10);
    const st = def.stats || {};
    this.spd = st.velocidad || 1; this.pow = st.fuerza || 1;
    this.maxHp = Math.round(100 * (st.vida || 1));
    this.meter = METER_COST;
    this.reset(x, facing);
  }

  reset(x, facing) {
    Object.assign(this, { x, y: GROUND_Y, vx: 0, vy: 0, facing, hp: this.maxHp, ghostHp: this.maxHp, state: 'idle', atk: null, stun: 0, invuln: 0, animT: 0, onGround: true, holdBack: false, crouching: false, airAttacked: false, flash: 0, inverted: 0, introPose: false, dizzyIcon: null });
    this.sprite.setAlpha(1).clearTint();
    this.render();
  }

  get busy() { return ['attack', 'hitstun', 'blockstun', 'down', 'getup', 'ko', 'win', 'lose', 'dizzy'].includes(this.state); }

  update(dt, input, opp) {
    const ms = dt * 1000;
    this.animT += ms;
    if (this.invuln > 0) this.invuln -= ms;
    if (this.flash > 0) this.flash -= ms;
    if (this.ghostHp > this.hp) this.ghostHp = Math.max(this.hp, this.ghostHp - dt * 30);
    if (this.inverted > 0) {           // hackeado: izquierda y derecha al revés
      this.inverted -= ms;
      const sw = (o) => ({ ...o, left: o.right, right: o.left });
      input = { held: sw(input.held), pressed: sw(input.pressed) };
    }
    const tw = opp.x >= this.x ? 1 : -1;
    const back = tw === 1 ? input.held.left : input.held.right;
    const fwd = tw === 1 ? input.held.right : input.held.left;
    this.holdBack = back;

    switch (this.state) {
      case 'ko': case 'win': case 'lose': case 'intro': break;
      case 'hitstun': this.stun -= ms; if (this.stun <= 0 && this.onGround) this.state = 'idle'; break;
      case 'dizzy': this.stun -= ms; if (this.stun <= 0) this.state = 'idle'; break;
      case 'blockstun': this.stun -= ms; if (this.stun <= 0) this.state = this.crouching ? 'crouch' : 'idle'; break;
      case 'down':
        this.stun -= ms;
        if (this.stun <= 0 && this.onGround) {
          if (this.hp <= 0) { this.state = 'ko'; }
          else { this.state = 'getup'; this.stun = 260; this.invuln = 520; }
        }
        break;
      case 'getup': this.stun -= ms; if (this.stun <= 0) this.state = 'idle'; break;
      case 'attack': this.updateAttack(ms); break;
      default: this.control(input, fwd, back, tw);
    }
    if (!['ko', 'win', 'lose'].includes(this.state)) this.meter = Math.min(100, this.meter + dt * 2.5);

    // físicas
    if (!this.onGround) this.vy += GRAV * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y; this.vy = 0;
      if (!this.onGround) { this.onGround = true; this.landed(); }
    }
    if (this.onGround && ['hitstun', 'blockstun', 'down', 'getup', 'ko', 'dizzy', 'lose'].includes(this.state)) this.vx *= Math.pow(0.004, dt);
    this.x = Math.max(ARENA.min, Math.min(ARENA.max, this.x));
    this.render();
  }

  control(input, fwd, back, tw) {
    if (this.onGround) {
      this.facing = tw;
      this.crouching = input.held.down;
      if (input.pressed.special && this.meter >= METER_COST) return this.startSpecial(input.held.down && this.def.especial2 ? 2 : 1);
      if (input.pressed.kick) return this.startAttack(this.crouching ? 'sweep' : 'kick');
      if (input.pressed.punch) return this.startAttack(this.crouching ? 'cpunch' : 'punch');
      if (input.held.up && !this.crouching) {
        this.vy = JUMP_V; this.onGround = false; this.state = 'jump';
        this.vx = (fwd ? tw : back ? -tw : 0) * 160 * this.spd;
        Sound.sfx('jump'); return;
      }
      if (this.crouching) { this.state = 'crouch'; this.vx = 0; }
      else if (fwd) { this.state = 'walk'; this.vx = tw * 100 * this.spd; }
      else if (back) { this.state = 'walk'; this.vx = -tw * 80 * this.spd; }
      else { this.state = 'idle'; this.vx = 0; }
    } else if (!this.airAttacked && (input.pressed.kick || input.pressed.punch)) {
      this.airAttacked = true; this.startAttack('jkick');
    }
  }

  startAttack(name) {
    this.atk = { ...ATK[name], name, t: 0, hit: false };
    this.state = 'attack';
    if (this.onGround) this.vx = 0;
    Sound.sfx('whoosh');
  }

  especialDe(slot) { return slot === 2 && this.def.especial2 ? this.def.especial2 : this.def.especial; }

  startSpecial(slot = 1) {
    const esp = this.especialDe(slot);
    const sp = SPECIALS[esp.tipo] || SPECIALS.bola;
    if (sp.spawn && this.scene.hasProjectile(this)) return;
    this.meter -= METER_COST;
    this.atk = { ...sp, name: 'special', t: 0, hit: false, spawned: false, esp, slot, efecto: esp.efecto || null, icono: esp.icono || null };
    if (esp.proyectil==='balon' || ['canals','oscar'].includes(esp.objeto)) this.atk.frame='kick';
    if (sp.spawn) this.atk.efecto = null;                       // el efecto lo lleva el proyectil
    if (this.atk.efecto === 'aturdir') this.atk.knockdown = false;
    if (esp.pre) { this.atk.pre = esp.pre; this.atk.startup += PRE_MS; }
    this.state = 'attack'; this.vx = 0;
    if (sp.invuln) this.invuln = sp.invuln;
    Sound.sfx('special');
    this.scene.onSpecial(this, esp, this.atk);
  }

  updateAttack(ms) {
    const a = this.atk; a.t += ms;
    const tA = a.startup, tB = a.startup + a.active, tEnd = tB + a.recovery;
    a.phase = a.t < tA ? 'startup' : a.t < tB ? 'active' : 'recovery';
    a.dashing = !a.dashFrom || a.t >= tA + a.dashFrom;
    if (a.pre && a.phase === 'startup') { const b = Math.floor(a.t / 120); if (b !== a.preBeat) { a.preBeat = b; if (b * 120 < PRE_MS) Sound.sfx('pecho'); } }
    if (a.moveX) { if (a.phase === 'active' && a.dashing) this.vx = this.facing * a.moveX * this.spd; else if (a.phase === 'recovery' && this.onGround) this.vx *= 0.8; }
    if (a.jumpVy && !a.jumped && a.phase !== 'startup') { this.vy = a.jumpVy; this.onGround = false; a.jumped = true; }
    if (a.multi && a.phase === 'active' && a.t - (a.lastMulti || tA) >= a.multi) { a.hit = false; a.lastMulti = a.t; Sound.sfx('whoosh'); }
    if (a.spawn && !a.spawned && a.t >= tA) { a.spawned = true; this.scene.spawnProjectile(this, a.esp, a.slot); }
    if (a.air) { if (this.onGround) { this.atk = null; this.state = 'idle'; } return; }
    if (a.t >= tEnd && this.onGround) { this.atk = null; this.state = this.crouching && a.crouch ? 'crouch' : 'idle'; this.vx = 0; }
  }

  landed() {
    this.airAttacked = false;
    if (this.state === 'jump') { this.state = 'idle'; this.vx = 0; }
    if (this.state === 'attack' && this.atk && (this.atk.air || this.atk.jumpVy)) { if (this.atk.air) { this.atk = null; this.state = 'idle'; } this.vx = 0; }
    this.scene.dust(this.x);
  }

  rect(box) {
    const k = this.k;
    const x0 = this.facing > 0 ? this.x + box[0] * k : this.x - (box[0] + box[2]) * k;
    return { x: x0, y: this.y + box[1] * k, w: box[2] * k, h: box[3] * k };
  }
  getHitbox() {
    const a = this.atk;
    if (this.state !== 'attack' || !a || a.phase !== 'active' || a.hit || !a.box || !a.dashing) return null;
    return this.rect(a.box);
  }
  getHurtbox() {
    if (this.invuln > 0 || ['down', 'ko', 'getup', 'win', 'lose'].includes(this.state)) return null;
    const crouchy = this.state === 'crouch' || (this.state === 'blockstun' && this.crouching) || (this.atk && this.atk.crouch);
    return this.rect(!this.onGround ? HURT.air : crouchy ? HURT.crouch : HURT.stand);
  }

  isBlocking(level) {
    if (!this.onGround || !this.holdBack) return false;
    if (!['idle', 'walk', 'crouch', 'blockstun'].includes(this.state)) return false;
    if (level === 'low' && !this.crouching) return false;
    if (level === 'high' && this.crouching) return false;
    return true;
  }

  takeHit(a, dir, attackerPow = 1) {
    const me = this.atk;
    if (this.state === 'attack' && me && me.parry && me.phase === 'active') {     // ¡MANO CELESTIAL!
      this.atk = { ...CONTRA, name: 'special', t: 0, hit: false, esp: me.esp, counter: true };
      this.invuln = 360; this.vx = 0;
      this.meter = Math.min(100, this.meter + 6);
      return 'parada';
    }
    if (this.isBlocking(a.level)) {
      if (this.def.especial.pasiva === 'paradon') {   // ¡PARADÓN! sin daño y recarga
        this.state = 'blockstun'; this.stun = 130; this.vx = dir * (a.push || 80) * 0.5;
        this.meter = Math.min(100, this.meter + 9);
        return 'parada';
      }
      const chip = Math.round((a.chip || 0) * attackerPow);
      if (chip) this.hp = Math.max(1, this.hp - chip);
      this.state = 'blockstun'; this.stun = 170; this.vx = dir * (a.push || 80) * 0.9;
      this.meter = Math.min(100, this.meter + 3);
      return 'block';
    }
    const dmg = Math.max(1, Math.round(a.dmg * attackerPow));
    this.hp = Math.max(0, this.hp - dmg);
    this.atk = null; this.flash = 90;
    this.meter = Math.min(100, this.meter + 6);
    if (a.efecto === 'invertir') this.inverted = 2800;
    if (this.hp <= 0 || a.knockdown || !this.onGround) {
      this.state = 'down'; this.stun = 800; this.vy = -260; this.onGround = false; this.vx = dir * 140;
    } else if (a.efecto === 'aturdir') {
      this.state = 'dizzy'; this.stun = 1050; this.vx = dir * (a.push || 80) * 0.6; this.dizzyIcon = a.icono || null;
    } else {
      this.state = 'hitstun'; this.stun = a.stun; this.vx = dir * (a.push || 80);
    }
    return 'hit';
  }

  // ¿la CPU puede usar este especial de lejos?
  static esDistancia(esp) { return !!esp && needsProj(esp); }

  render() {
    let f = 'idle0';
    const a = this.atk;
    switch (this.state) {
      case 'idle': f = Math.floor(this.animT / 320) % 2 ? 'idle1' : 'idle0'; break;
      case 'intro': f = this.introPose ? (Math.floor(this.animT / 420) % 2 ? 'pres1' : 'pres0') : (Math.floor(this.animT / 320) % 2 ? 'idle1' : 'idle0'); break;
      case 'walk': f = ['walk0', 'idle0', 'walk1', 'idle1'][Math.floor(this.animT / 130) % 4]; break;
      case 'crouch': f = 'crouch'; break;
      case 'jump': f = 'jump'; break;
      case 'attack':
        if (!a) f = 'idle0';
        else if (a.pre && a.phase === 'startup' && a.t < PRE_MS) f = Math.floor(a.t / 120) % 2 ? 'pre1' : 'pre0';
        else if (a.dashFrame && a.phase === 'active' && a.dashing) f = a.dashFrame;
        else if (a.phase === 'recovery' && a.name !== 'special' && this.onGround && a.t > a.startup + a.active + a.recovery * 0.6) f = a.crouch ? 'crouch' : 'idle0';
        else f = a.frame;
        break;
      case 'hitstun': f = 'hit'; break;
      case 'blockstun': f = this.crouching ? 'cblock' : 'block'; break;
      case 'down': case 'ko': f = this.onGround ? 'ko' : 'hit'; break;
      case 'getup': f = 'crouch'; break;
      case 'win': f = Math.floor(this.animT / 450) % 2 ? 'win1' : 'win0'; break;
      case 'lose': f = 'lose'; break;
      case 'dizzy': f = Math.floor(this.animT / 220) % 2 ? 'dizzy' : 'hit'; break;
    }
    const s = this.sprite;
    s.setFrame(f);
    s.x = Math.round(this.x); s.y = Math.round(this.y);
    let flip = this.facing < 0;
    if (this.state === 'attack' && a && a.spin && a.phase === 'active') flip = Math.floor(a.t / 75) % 2 ? !flip : flip;
    s.setFlipX(flip);
    if(this.def.sprite?.atlas){
      const step = this.state==='walk', rest = ['idle','intro','win','walk'].includes(this.state);
      const beat = Math.sin(this.animT/(step ? 79 : 275));
      const scale = this.k*spriteK(this.def);
      s.setScale(scale,scale*(rest ? 1 + beat*(step ? .023 : .009) : 1));
      s.setAngle(this.facing*(step ? 3*beat : f==='block' ? 5 : 0));
      s.x = this.x + (step ? this.facing*beat*1.6 : 0);
      s.y = this.y;
    }
    if (this.flash > 0) s.setTintFill(0xffffff);
    else if (this.inverted > 0 && Math.floor(this.animT / 90) % 3 === 0) s.setTint(0x3dff8a);
    else if (this.state === 'attack' && a && a.parry && a.phase === 'active' && Math.floor(a.t / 80) % 2) s.setTint(0xffe680);
    else s.clearTint();
    s.setAlpha(this.state === 'getup' || (this.invuln > 0 && this.state === 'idle') ? (Math.floor(this.animT / 60) % 2 ? 0.5 : 1) : 1);
    const hgt = Math.max(0, GROUND_Y - this.y);
    const sc = Math.max(0.4, 1 - hgt / 160);
    this.shadowImg.x = this.x; this.shadowImg.setScale(this.k * 0.9 * sc, this.k * 0.7 * sc);
  }

  destroy() { this.sprite.destroy(); this.shadowImg.destroy(); }
}
