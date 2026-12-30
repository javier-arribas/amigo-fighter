import { corner } from '../game/corner.js';
import { PROTA, JEFE, LADDER, Save, byId, difficulty, ESCENARIOS } from '../game/progress.js';
import { drawStage, GROUND_Y } from '../gfx/stages.js';
import { portraitKey, PROJ, projKind, hexNum, spriteK, ORIGIN_Y } from '../gfx/sprites.js';
import { Fighter, METER_COST, ARENA } from '../game/Fighter.js';
import { Controls, emptyInput } from '../game/Controls.js';
import { AI } from '../game/AI.js';
import { Sound } from '../audio/sound.js';
import { txt, button, fadeTo, typewriter } from '../ui.js';
import { Net } from '../net/Net.js';
import { goRoom } from '../net/netui.js';
import { Cam } from '../camara/juego.js';
import { V, alAncho, llenar } from '../pantalla.js';
import { entrenar } from '../game/entreno.js';
import { Caidos } from '../game/caidos.js';
import { remate, DURA as DURA_REMATE } from '../game/remate.js';
import { postal, mostrar } from '../game/foto.js';

const ROUND_TIME = 60, WINS = 2;

// cfg: { mode: 'historia' | 'versus', p1Id, p2Id, idx (historia), stage (índice de ESCENARIOS, versus), cpu (0..1, versus), amigo (versus: el 2P es otra persona), pista (rey de la pista: a una ronda) }
export class Fight extends Phaser.Scene {
  constructor() { super('Fight'); }
  init(data) { this.cfg = data || {}; }

  create() {
    this.going = false; this.leaving = false; this.kbArrows = null; this.optRow = 0; this.paused = false;
    const cfg = this.cfg;
    this.step = null;
    this.mode = cfg.mode === 'versus' ? 'versus' : cfg.mode === 'online' && Net.online ? 'online' : 'historia';
    this.amigo = this.mode === 'versus' && !!cfg.amigo;
    this.netRole = this.mode === 'online' ? Net.role : null;       // 'host' simula · 'guest' solo pinta
    let p1def, p2def, stage, level;
    if (this.mode === 'online') {
      p1def = byId(cfg.p1Id) || PROTA; p2def = byId(cfg.p2Id) || LADDER[0].def;
      this.hidden = false; stage = p2def.escenario; level = 0.6;
    } else if (this.mode === 'historia') {
      const idx = Math.max(0, Math.min(LADDER.length - 1, cfg.idx ?? Save.data.next));
      cfg.idx = idx;
      this.step = LADDER[idx];
      p1def = PROTA; p2def = this.step.def;
      this.hidden = false;
      stage = p2def.escenario;
      level = Math.max(.15,difficulty(this.step) - Math.min(5,cfg.losses || 0)*.13);
    } else {
      p1def = byId(cfg.p1Id) || PROTA; p2def = byId(cfg.p2Id) || LADDER[0].def;
      this.hidden = false;
      stage = (cfg.stage > 0 && ESCENARIOS[cfg.stage - 1]) || p2def.escenario;
      level = cfg.cpu ?? 0.45;
    }
    this.ally = this.mode === 'historia' ? corner(cfg.idx) : null;
    this.targetWins = cfg.pista || (this.mode === 'historia' && !this.step.boss) ? 1 : WINS;
    this.opp = p2def;
    this.cameras.main.fadeIn(250);

    const stKey = 'stage_' + stage.tema + '_' + stage.nombre;
    drawStage(this, stKey, stage);
    llenar(this, this.add.image(240, 135, stKey).setDepth(0), GROUND_Y);
    // en pantallas anchas hay más sitio para moverse (online no: los dos tienen que tener el mismo)
    alAncho(this, () => { ARENA.min = (this.mode === 'online' ? 0 : V.x0) + 26; ARENA.max = (this.mode === 'online' ? 480 : V.x1) - 26; });


    if (this.ally) p1def = {...p1def, especial2:this.ally.def.item};
    this.p1 = new Fighter(this, p1def, 150, 1);
    this.p2 = new Fighter(this, p2def, 330, -1, { hidden: this.hidden });
    this.mirror = p1def === p2def;
    this.baseStats = [this.p1,this.p2].map(f=>[f,f.pow,f.spd]);
    const pow2 = this.p2.pow;
    this.ponerNivel = (n) => {
      this.ai = new AI(n);
      if (this.mode !== 'online' && !this.amigo) this.baseStats[1][1] = this.p2.pow = pow2 * (0.85 + 0.45 * n);      // la CPU difícil pega más
    };
    this.ponerNivel(level); this.nivel = level;
    this.autoAI = new URLSearchParams(location.search).has('auto') ? new AI(0.9) : null;   // demo: la CPU juega por ti
    this.noInput = emptyInput();
    this.touch = this.sys.game.device.input.touch;
    this.controls = new Controls(this, { touch: this.touch });
    this.controls2 = this.amigo ? new Controls(this, { touch: false, teclado: false, jugador: 1 }) : null;
    this.projectiles = [];
    this.caidos = new Caidos(this); this.rematado = null; this.fotos = null; this.postal = null;
    this.wins = [0, 0];
    this.round = 0;
    this.freeze = 0; this.slow = 1;
    this.combo = 0;
    this.stars = [this.p1, this.p2].map(() => [0, 1, 2].map(() => this.add.image(0, 0, 'dstar').setDepth(15).setScale(2).setVisible(false)));

    this.hud = this.add.graphics().setDepth(800);
    this.timerTxt = txt(this, 240, 20, '60', 16, '#ffd23f', { depth: 801 });
    const nm2 = this.hidden ? '???' : p2def.nombre;
    this.add.image(30, 38, portraitKey(this, p1def)).setDisplaySize(18, 18).setDepth(801);
    this.add.image(450, 38, portraitKey(this, p2def, this.hidden)).setDisplaySize(18, 18).setDepth(801).setFlipX(!this.hidden);
    const lab = (i, def) => (this.mode === 'online' && cfg.sides && !cfg.sides[i].cpu ? cfg.sides[i].name : def.nombre);
    txt(this, 42, 33, lab(0, p1def), 8, '#ffffff', { ox: 0, depth: 801 });
    txt(this, 438, 33, this.hidden ? nm2 : lab(1, p2def), 8, '#ffffff', { ox: 1, depth: 801 });
    this.remTxt = [0, 1].map(i => txt(this, i ? 396 : 84, 70, '¡REMÁTALO! ★', 8, '#ff5a5a', { depth: 802 }).setVisible(false));
    this.comboTxt = txt(this, 70, 96, '', 12, '#ffd23f', { depth: 801 }).setAlpha(0);
    if (this.mode !== 'online') {
      txt(this, 240, 44, 'II', 8, '#ffffff', { depth: 801 });
      this.add.zone(240, 44, 48, 28).setInteractive().setDepth(802).on('pointerup', () => this.togglePause());
    }
    if (this.input.keyboard) { this.input.keyboard.on('keydown-P', () => this.togglePause()); this.input.keyboard.on('keydown-ESC', () => this.togglePause()); }

    Sound.music(this.step && this.step.boss ? 'boss' : 'fight');
    if (this.mode === 'online') this.setupOnline();
    // con cámara: en qué zona está cada jugador (se lee desde lejos)
    this.zonas = [0, 1].map(i => ({ g: this.add.graphics().setDepth(803), x: i ? 272 : 8, t: [0, 1].map(() => txt(this, 0, 254, '', 8, '#ffffff', { depth: 804 }).setVisible(false)) }));
    this.prepararCamara();
  }

  // ---------------- cámara ----------------
  // con cámara, se calibra antes de la primera ronda; online se espera a que todos estén listos
  async prepararCamara() {
    const usa = Cam.activa && !this.autoAI && (this.mode !== 'online' || this.localSide >= 0);
    if (!usa && this.mode !== 'online') return this.amigo ? fadeTo(this, 'Title') : this.startRound();
    if (this.netRole !== 'guest') this.phase = 'espera';
    let viva = true;
    this.events.once('shutdown', () => { viva = false; if (usa) Cam.reposo(); });
    if (usa) {
      const ok = await Cam.preparar(this.amigo ? 2 : 1);
      if (!viva) return;
      if (ok) {
        this.controls.setVisible(false);
        if (this.mode !== 'online') this.ponerNivel(this.nivel * 0.5);     // con el cuerpo se reacciona más lento que con botones
      } else if (this.amigo) return fadeTo(this, 'Title');
      else Cam.apagar();
      if (ok && !Cam.entrenado) {
        await this.entrenamiento(); if (!viva) return;
        Cam.entrenado = true;
      }
    }
    if (this.mode === 'online') this.esperarATodos(); else this.startRound();
  }

  // la primera vez que se enciende la cámara, cada uno practica los cinco movimientos
  async entrenamiento() {
    const F = [this.p1, this.p2], lado = this.mode === 'online' ? this.localSide : 0;
    const uno = (i, c) => ({ input: () => c.input, yo: F[i], rival: F[1 - i], color: i ? '#ff4f6d' : '#3d9bff', nombre: this.amigo ? (i + 1) + 'P' : 'TÚ' });
    if (this.mode !== 'online') this.phase = 'entreno';       // online los luchadores no se mueven: solo se reconoce el gesto
    await entrenar(this, this.amigo ? [uno(0, this.controls), uno(1, this.controls2)] : [uno(lado, this.controls)]);
    F.forEach(f => { f.meter = METER_COST; });
    if (!this.sys.isActive()) return;
    if (this.phase === 'entreno') this.phase = 'espera';
    Cam.recentrar();
  }

  esperarATodos() {
    const cfg = this.cfg, t = txt(this, 240, 150, 'ESPERANDO AL RIVAL...', 8, '#ffd23f', { depth: 920 }).setVisible(false);
    const t0 = this.time.now;
    this.time.delayedCall(500, () => { if (t.active) t.setVisible(true); });
    if (this.netRole === 'guest') {
      // se repite porque el anfitrión puede no haber llegado aún al combate
      const avisa = () => { if (this.empezado) { t.destroy(); ev.remove(); } else if (this.localSide >= 0) Net.send({ t: 'listo', m: cfg.matchId }); };
      const ev = this.time.addEvent({ delay: 400, loop: true, callback: avisa });
      avisa(); return;
    }
    const mira = () => {
      const listos = cfg.sides.every(s => s.cpu || s.pid === Net.myPid || !Net.connected(s.pid) || this.listos.has(s.pid));
      if (!listos && this.time.now - t0 < 90000) return;
      ev.remove(); t.destroy(); this.startRound();
    };
    const ev = this.time.addEvent({ delay: 200, loop: true, callback: mira });
  }

  // ---------------- online ----------------
  setupOnline() {
    const cfg = this.cfg;
    this.localSide = (cfg.sides || []).findIndex(s => !s.cpu && s.pid === Net.myPid);
    if (this.localSide < 0) {
      this.controls.setVisible(false);
      txt(this, 240, 60, 'ESTÁS MIRANDO', 8, '#9ef0ff', { depth: 801 }).setScale(0.75).setAlpha(0.8);
    }
    this.ais = [new AI(0.6), new AI(0.6)];
    this.rIn = [null, null];
    this.netEv = []; this.recDepth = 0; this.snapSeq = 0; this.lastSnap = 0; this.nidSeq = 0; this.inSeq = 0;
    this.cnt = { punch: 0, kick: 0, special: 0 }; this.lastInH = -1; this.lastInT = 0;
    this.pSprites = new Map();
    this.listos = new Set(); this.empezado = false;
    // la sala cambia (fin del combate, alguien se va...) -> a la pantalla que toque
    Net.listen(this, 'room', (r) => { if (!this.leaving && (r.fase !== 'combate' || !r.match || r.match.id !== cfg.matchId)) { this.leaving = true; goRoom(this, r); } else if (r.match) cfg.sides = [r.match.a, r.match.b]; });
    if (this.netRole === 'guest') {
      Net.listen(this, 'snap', (m) => this.applySnap(m));
      Net.listen(this, 'fx', (m) => { if (m.m === cfg.matchId) m.ev.forEach(e => this.replayFx(e)); });
      this.phase = 'net';
      return;
    }
    Net.listen(this, 'listo', (m, pid) => { if (m.m === cfg.matchId) this.listos.add(pid); });
    // anfitrión: grabar los efectos para mandarlos a los demás
    const F = (f) => (f === this.p2 ? 1 : 0);
    const rec = (name, map) => {
      const orig = this[name].bind(this);
      this[name] = (...a) => { if (!this.recDepth) this.netEv.push([name, ...map(a)]); this.recDepth++; try { return orig(...a); } finally { this.recDepth--; } };
    };
    rec('banner', a => a); rec('spark', a => a); rec('explosion', a => a); rec('dust', a => a); rec('flota', a => a);
    rec('remate', a => [F(a[0]), F(a[1])]);
    rec('onSpecial', a => [F(a[0]), a[0].def.especial2 && a[1] === a[0].def.especial2 ? 2 : 1, a[2] && a[2].pre ? 1 : 0]);
    rec('lightning', a => [F(a[0])]);
    const sfx0 = Sound.sfx, scene = this;
    Sound.sfx = function (n) { if (!scene.recDepth) scene.netEv.push(['sfx', n]); return sfx0.call(Sound, n); };
    const cam = this.cameras.main, sh = cam.shake, fl = cam.flash;
    cam.shake = function (...a) { if (!scene.recDepth) scene.netEv.push(['shake', ...a]); return sh.apply(cam, a); };
    cam.flash = function (...a) { if (!scene.recDepth) scene.netEv.push(['flash', ...a]); return fl.apply(cam, a); };
    this.events.once('shutdown', () => { Sound.sfx = sfx0; cam.shake = sh; cam.flash = fl; });
  }

  // mandos de cada lado en el anfitrión: el suyo, el de un invitado o la CPU
  inputFor(i, local) {
    const side = this.cfg.sides[i];
    const me = i === 0 ? this.p1 : this.p2, opp = i === 0 ? this.p2 : this.p1;
    if (!side.cpu && side.pid === Net.myPid) return this.autoAI ? this.autoAI.update(this.lastDt || 0.016, me, opp, this) : local;
    if (!side.cpu && Net.connected(side.pid)) {
      const m = Net.inputs.get(side.pid);
      const R = this.rIn[i] ||= { held: {}, pressed: {}, last: null };
      const K = ['left', 'right', 'up', 'down', 'punch', 'kick', 'special'];
      if (!m || m.m !== this.cfg.matchId) { K.forEach(k => { R.held[k] = false; R.pressed[k] = false; }); return R; }
      K.forEach((k, j) => { R.held[k] = !!(m.h & (1 << j)); });
      const P = ['punch', 'kick', 'special'];
      P.forEach((k, j) => { R.pressed[k] = !!R.last && m.c[j] > R.last[j]; });
      R.pressed.left = R.pressed.right = R.pressed.up = R.pressed.down = false;
      R.last = m.c.slice();
      return R;
    }
    return this.ais[i].update(this.lastDt || 0.016, me, opp, this);
  }

  // invitado: mandar mis botones al anfitrión
  sendInput(inp) {
    const K = ['left', 'right', 'up', 'down', 'punch', 'kick', 'special'];
    let h = 0; K.forEach((k, j) => { if (inp.held[k]) h |= 1 << j; });
    let pressed = false;
    ['punch', 'kick', 'special'].forEach(k => { if (inp.pressed[k]) { this.cnt[k]++; pressed = true; } });
    const now = this.time.now;
    if (h !== this.lastInH || pressed || now - this.lastInT > 120) {
      this.lastInH = h; this.lastInT = now;
      Net.send({ t: 'in', m: this.cfg.matchId, s: ++this.inSeq, h, c: [this.cnt.punch, this.cnt.kick, this.cnt.special] });
    }
  }

  // anfitrión: foto del combate para los demás
  sendSnap() {
    const F = [this.p1, this.p2].map(f => {
      const s = f.sprite;
      return [Math.round(s.x), Math.round(s.y), s.frame.name, s.flipX ? 1 : 0, s.isTintFill ? 1 : 0, s.tintTopLeft, Math.round(s.alpha * 100), Math.round(f.hp), Math.round(f.ghostHp), Math.round(f.meter), f.state === 'dizzy' ? (f.dizzyIcon === 'esposas' ? 2 : 1) : 0, Math.round(f.shadowImg.scaleX * 100), Math.round(f.shadowImg.scaleY * 100), s.depth];
    });
    const P = [...this.projectiles, ...this.caidos.lista].map(p => {
      const s = p.sprite; if (!p.nid) p.nid = ++this.nidSeq;
      return [p.nid, s.texture.key, s.frame.name, Math.round(s.x), Math.round(s.y), Math.round(s.scaleX * 100), Math.round(s.scaleY * 100), Math.round(s.angle), Math.round(s.alpha * 100), s.flipX ? 1 : 0, s.isTinted ? s.tintTopLeft : -1, s.depth];
    });
    const m = this.cfg.matchId;
    Net.broadcast({ t: 'snap', m, s: ++this.snapSeq, F, P, T: Math.ceil(this.time_ ?? ROUND_TIME), W: this.wins, E: this.phase === 'espera' ? 1 : 0 });
    if (this.netEv.length) Net.broadcast({ t: 'fx', m, ev: this.netEv.splice(0) });
  }

  applySnap(m) {
    if (m.m !== this.cfg.matchId || m.s <= this.lastSnap) return;
    this.lastSnap = m.s; if (!m.E) this.empezado = true;
    [this.p1, this.p2].forEach((f, i) => {
      const a = m.F[i], s = f.sprite;
      f.x = a[0]; f.y = a[1];
      s.setPosition(a[0], a[1]); if (s.frame.name !== a[2]) s.setFrame(a[2]); s.setFlipX(!!a[3]);
      if (a[4]) s.setTintFill(a[5]); else if (a[5] !== 0xffffff) s.setTint(a[5]); else s.clearTint();
      s.setAlpha(a[6] / 100); s.setDepth(a[13]);
      f.hp = a[7]; f.ghostHp = a[8]; f.meter = a[9];
      f.state = a[10] ? 'dizzy' : 'idle'; f.dizzyIcon = a[10] === 2 ? 'esposas' : null;
      f.shadowImg.x = a[0]; f.shadowImg.setScale(a[11] / 100, a[12] / 100);
    });
    const seen = new Set();
    for (const p of m.P) {
      const [id, key, fr, x, y, sx, sy, ang, al, fl, tint, depth] = p;
      seen.add(id);
      let spr = this.pSprites.get(id);
      if (!spr) { if (!this.textures.exists(key)) continue; spr = this.add.sprite(x, y, key, fr); this.pSprites.set(id, spr); }
      spr.setPosition(x, y); if (spr.frame.name !== fr) spr.setFrame(fr);
      spr.setScale(sx / 100, sy / 100).setAngle(ang).setAlpha(al / 100).setFlipX(!!fl).setDepth(depth);
      if (tint >= 0) spr.setTint(tint); else spr.clearTint();
    }
    for (const [id, spr] of this.pSprites) if (!seen.has(id)) { spr.destroy(); this.pSprites.delete(id); }
    this.time_ = m.T; this.wins = m.W;
  }

  replayFx(e) {
    const [n, ...a] = e, F = [this.p1, this.p2];
    switch (n) {
      case 'sfx': Sound.sfx(a[0]); break;
      case 'shake': this.cameras.main.shake(...a); break;
      case 'flash': this.cameras.main.flash(...a); break;
      case 'onSpecial': { const f = F[a[0]]; this.onSpecial(f, f.especialDe(a[1]), a[2] ? { pre: true, remote: true } : null); break; }
      case 'lightning': this.lightning(F[a[0]]); break;
      case 'banner': case 'spark': case 'explosion': case 'dust': case 'flota': this[n](...a); break;
      case 'remate': this.remate(F[a[0]], F[a[1]]); break;
    }
  }

  // ---------------- rondas ----------------
  startRound() {
    this.round++;
    if (this.baseStats) this.baseStats.forEach(([f,pow,spd])=>{f.pow=pow;f.spd=spd;});
    this.allyReady = !!this.ally;
    this.p1.reset(150, 1); this.p2.reset(330, -1);
    if (this.mirror) this.p2.sprite.setTint(0xa8c4ff);
    this.projectiles.forEach(p => p.sprite.destroy()); this.projectiles = [];
    this.caidos.reiniciar(); this.rematado = null;
    this.time_ = ROUND_TIME; this.timerAcc = 0;
    this.phase = 'intro';
    this.p1.state = this.p2.state = 'intro';
    const first = this.round === 1;
    this.p1.introPose = this.p2.introPose = first;     // pose de presentación de cada uno
    this.p1.animT = 0; this.p2.animT = 210;
    const final = this.wins[0] === this.targetWins - 1 && this.wins[1] === this.targetWins - 1;
    this.banner(this.targetWins===1 ? 'RONDA ÚNICA' : final ? 'RONDA FINAL' : 'RONDA ' + this.round, 16, '#ffffff', 650);
    Sound.sfx('round');
    this.time.delayedCall(first ? 1500 : 1000, () => {
      this.banner('¡A PELEAR!', 24, '#ffd23f', 700);
      Sound.sfx('heavy');
      this.phase = 'fight';
      if (!first) Cam.recentrar();
      this.p1.state = this.p2.state = 'idle';
    });
  }

  endRound(winnerIdx, reason) {
    if (this.phase !== 'fight') return;
    this.phase = 'end';
    const gana = [this.p1, this.p2][winnerIdx], pierde = [this.p2, this.p1][winnerIdx], D = reason === 'remate' ? DURA_REMATE - 600 : 0;
    // foto del K.O. que decide el combate, un instante después del golpe
    if (reason !== 'time' && winnerIdx >= 0 && this.wins[winnerIdx] + 1 >= this.targetWins && Cam.activa && this.mode !== 'online')
      this.time.delayedCall(120, () => { this.fotos = Cam.fotos().then(f => { if (f.length) this.postal = postal(f, gana.def.nombre, pierde.def.nombre); }).catch(e => console.warn('Sin foto:', e)); });
    if (reason === 'remate') this.remate(gana, pierde);
    else if (reason === 'ko') { this.slow = 0.25; Sound.sfx('ko'); this.banner('K.O.', 32, '#ff3b3b', 1300); this.cameras.main.flash(120, 255, 255, 255); this.time.delayedCall(900, () => this.slow = 1); }
    else this.banner('¡TIEMPO!', 24, '#ffffff', 1300);
    if (winnerIdx >= 0) this.wins[winnerIdx]++;
    this.time.delayedCall(1700 + D, () => {
      const w = winnerIdx >= 0 ? [this.p1, this.p2][winnerIdx] : null;
      if (w && w.state !== 'ko') { w.state = 'win'; w.vx = 0; w.atk = null; w.animT = 0; }
      // quien pierde el combate entero se queda en su pose de derrota
      const l = winnerIdx >= 0 ? [this.p2, this.p1][winnerIdx] : null;
      const decide = winnerIdx >= 0 && this.wins[winnerIdx] >= this.targetWins;
      if (l && decide && l.onGround) { l.state = 'lose'; l.vx = 0; l.atk = null; l.invuln = 0; }
      if (winnerIdx === 0) {
        const perfect = this.p1.hp === this.p1.maxHp;
        this.banner(perfect ? '¡PERFECTO!' : this.p1.def.nombre + ' GANA', 12, '#7bff8a', 1200);
      } else if (winnerIdx === 1) this.banner((this.hidden ? '???' : this.opp.nombre) + ' GANA', 12, '#ff8a8a', 1200);
      else this.banner('EMPATE', 12, '#ffffff', 1200);
    });
    this.time.delayedCall(3300 + D, () => {
      if (this.wins[0] >= this.targetWins) this.matchEnd(true);
      else if (this.wins[1] >= this.targetWins) this.matchEnd(false);
      else this.startRound();
    });
  }

  matchEnd(won) {
    this.phase = 'over';
    this.controls.setVisible(false);
    if (this.mode === 'online') {
      Sound.sfx('win');
      this.time.delayedCall(3200, () => Net.resultado(won ? 0 : 1, this.cfg.matchId));
      return;
    }
    Sound.stopMusic(); Sound.sfx(won ? 'win' : 'lose');
    this.resultScreen(won, () => {
      if (this.mode === 'versus') {
        const w = won ? this.p1.def : this.p2.def;
        return this.dialog(w, w.gana || '¡Gané!', () => this.versusMenu(won), false);
      }
      if (won) this.dialog(this.opp, this.opp.derrota || '...', () => this.advance(), this.hidden);
      else this.dialog(this.opp, this.opp.gana || '¡Otra vez será!', () => this.continueScreen(), this.hidden);
    });
  }

  // pantalla animada al acabar el combate: ¡VICTORIA! o HAS PERDIDO
  resultScreen(won, onDone) {
    const c = this.add.container(0, 0).setDepth(940);
    const W = 640, X0 = -(W - 480) / 2;
    const winner = won ? this.p1 : this.p2, loser = won ? this.p2 : this.p1;
    const bg = this.add.rectangle(240, 135, W + 4, 274, won ? 0x2a1a00 : 0x1a0004, 0).setOrigin(0.5);
    c.add(bg);
    this.tweens.add({ targets: bg, fillAlpha: 0.88, duration: 300 });
    const spokes=this.add.graphics().setPosition(240,145);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      spokes.fillStyle(won?0xffd23f:0xff2030,.12).fillTriangle(0,0,420*Math.cos(a),420*Math.sin(a),420*Math.cos(a+.1),420*Math.sin(a+.1));
    }
    c.add(spokes);
    this.tweens.add({targets:spokes,angle:360,duration:15000,repeat:-1});
    // el ganador en su pose de victoria; el perdedor, hundido
    const wk = Math.min(winner.k * 1.25, 2.6) * spriteK(winner.def), lk = loser.k * spriteK(loser.def) * 0.9;
    const ws = this.add.sprite(won ? 150 : 330, 300, winner.texKey, 'win0').setOrigin(0.5, ORIGIN_Y).setScale(wk).setFlipX(!won);
    const ls = this.add.sprite(won ? 360 : 120, 248, loser.texKey, 'lose').setOrigin(0.5, ORIGIN_Y).setScale(lk).setFlipX(won).setTint(0x777788).setAlpha(0);
    c.add([ls, ws]);
    this.tweens.add({ targets: ws, y: 250, duration: 500, ease: 'Back.out', delay: 200 });
    this.tweens.add({ targets: ls, alpha: 1, duration: 500, delay: 400 });
    let f = 0; const anim = this.time.addEvent({ delay: 380, loop: true, callback: () => { f ^= 1; if (ws.active) ws.setFrame(f ? 'win1' : 'win0'); } });
    // letras que caen una a una
    const bien = won || this.amigo;              // entre amigos siempre se celebra al que gana
    const word = bien ? '¡VICTORIA!' : (this.mode === 'versus' ? 'DERROTA' : 'HAS PERDIDO');
    const col = bien ? '#ffd23f' : '#ff3b3b', size = word.length > 9 ? 20 : 24;
    const letters = [...word];
    const lw = size * 1.05, x0 = 240 - (letters.length - 1) * lw / 2;
    letters.forEach((ch, i) => {
      const t = txt(this, x0 + i * lw, -30, ch, size, col, { strokeThickness: 6 }); c.add(t);
      this.tweens.add({ targets: t, y: 70, duration: 420, delay: 250 + i * 70, ease: 'Bounce.out', onComplete: () => { if (i === letters.length - 1 && !won) this.cameras.main.shake(250, 0.012); } });
      if (won) this.tweens.add({ targets: t, y: 64, duration: 300, yoyo: true, repeat: -1, delay: 1000 + i * 60, ease: 'Sine.inOut' });
    });
    const sub = txt(this, 240, 100, bien ? winner.def.nombre + ' GANA' : (this.hidden ? '???' : winner.def.nombre) + ' TE HA PODIDO', 8, '#ffffff').setAlpha(0); c.add(sub);
    this.tweens.add({ targets: sub, alpha: 1, duration: 300, delay: 1100 });
    // confeti o lluvia
    for (let i = 0; i < (won ? 40 : 30); i++) {
      const r = this.add.rectangle(X0 + Math.random() * W, -10 - Math.random() * 120, won ? 3 : 1, won ? 5 : 8, won ? [0xffd23f, 0xff4f6d, 0x3dd6ff, 0x7bff8a][i % 4] : 0x6a7a9a); c.add(r);
      this.tweens.add({ targets: r, y: 290, angle: won ? 360 : 0, x: r.x + (won ? (Math.random() - 0.5) * 60 : -20), duration: (won ? 1800 : 700) + Math.random() * 1200, repeat: -1, delay: Math.random() * 800 });
    }
    if (won) { this.cameras.main.flash(250, 255, 240, 180); Sound.sfx('reveal'); }
    let finished = false;
    const finish = () => { if (finished) return; finished = true; anim.remove(); this.tweens.add({ targets: c, alpha: 0, duration: 250, onComplete: () => { c.destroy(); onDone(); } }); };
    // contra la máquina la foto sale aquí; entre dos, en el menú de después
    const foto = this.postal && !this.amigo; let tocando = false;
    if (foto) this.time.delayedCall(900, () => { if (!c.active) return; Cam.pantalla('oculta'); c.add(mostrar(this, this.postal, 245, 168, 140, () => { tocando = true; })); });
    const toque = () => { if (tocando) { tocando = false; return; } this.input.off('pointerup', toque); finish(); };
    this.time.delayedCall(700, () => { this.input.on('pointerup', toque); this.input.keyboard && this.input.keyboard.once('keydown', finish); });
    this.time.delayedCall(foto ? 9000 : 3200, finish);
  }

  advance() {
    const idx = this.cfg.idx;
    Save.data.next = Math.max(Save.data.next, idx + 1);
    if (!this.step.boss) Save.data.ally = this.opp.id;
    else Save.data.done = true;
    Save.save();
    if (idx + 1 >= LADDER.length) return fadeTo(this, 'Ending');
    fadeTo(this, 'Mapa', { justBeat: idx });
  }

  dialog(who, text, onDone, hidden) {
    const c = this.add.container(0, 0).setDepth(950);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.55).fillRect(-80, 0, 640, 270);
    g.fillStyle(0x140c1c, 1).fillRect(20, 170, 440, 80);
    g.lineStyle(2, 0xffd23f, 1).strokeRect(20, 170, 440, 80);
    const img = this.add.image(62, 210, portraitKey(this, who, hidden)).setDisplaySize(64, 64);
    const joined = this.mode === 'historia' && !this.step.boss && this.wins[0] >= this.targetWins;
    const name = txt(this, 104, 184, hidden ? '???' : who.nombre + (joined ? ' SE UNE A TU ESQUINA' : ''), 8, '#ffd23f', { ox: 0 });
    const t = txt(this, 104, 200, '', 8, '#ffffff', { ox: 0, oy: 0, align: 'left', wrap: 340, lineSpacing: 6 });
    const hint = txt(this, 440, 240, '▶', 8, '#9ef0ff').setAlpha(0);
    c.add([g, img, name, t, hint]);
    const tw = typewriter(this, t, text, 30, () => { hint.setAlpha(1); this.tweens.add({ targets: hint, alpha: 0.2, duration: 400, yoyo: true, repeat: -1 }); });
    let ready = false;
    this.time.delayedCall(400, () => ready = true);
    const handler = () => {
      if (!ready) return; if (!tw.done) return tw.skip();
      this.input.off('pointerup', handler); this.input.keyboard && this.input.keyboard.off('keydown', handler);
      c.destroy(); onDone();
    };
    this.input.on('pointerup', handler);
    this.input.keyboard && this.input.keyboard.on('keydown', handler);
    // con cámara nadie está cerca para tocar la pantalla
    if (this.autoAI || Cam.activa) this.time.delayedCall(this.autoAI ? 2500 : 5000, () => { if (c.active) { tw.done || tw.skip(); ready = true; handler(); } });
  }

  versusMenu(won) {
    if (this.cfg.pista) return fadeTo(this, 'Pista', { gano: won ? 0 : 1, postal: this.postal });
    const X = this.postal ? 350 : 240;       // con foto, el menú se aparta a la derecha
    const c = this.add.container(0, 0).setDepth(950);
    c.add(this.add.rectangle(240, 135, 640, 270, 0x000000, 0.7));
    if (this.postal) c.add(mostrar(this, this.postal, 122, 125, 196));
    c.add(txt(this, X, 60, this.amigo ? 'GANA EL ' + (won ? '1P' : '2P') : won ? '¡VICTORIA!' : 'DERROTA', 16, won || this.amigo ? '#7bff8a' : '#ff5a5a'));
    c.add(txt(this, X, 86, this.p1.def.nombre + '  ' + this.wins[0] + ' - ' + this.wins[1] + '  ' + this.p2.def.nombre, 8, '#ffffff'));
    const otra = () => { if (this.going) return; this.going = true; this.scene.restart(this.cfg); };
    if (Cam.alCruz(this, otra)) c.add(txt(this, X, 106, 'BRAZOS EN CRUZ: REVANCHA', 8, '#ffd23f'));
    c.add(button(this, X, 130, 'REVANCHA', otra, { w: 200, h: 28, color: 0x2ecc71 }));
    c.add(button(this, X, 166, 'CAMBIAR LUCHADORES', () => fadeTo(this, 'VersusSelect', { amigo: this.amigo }), { w: 200, h: 28, color: 0x3d7eff }));
    c.add(button(this, X, 202, 'MENÚ PRINCIPAL', () => fadeTo(this, 'Title'), { w: 200, h: 24, color: 0x555577 }));
  }

  continueScreen() {
    const c = this.add.container(0, 0).setDepth(950);
    c.add(this.add.rectangle(240, 135, 640, 270, 0x000000, 0.7));
    c.add(txt(this, 240, 70, 'HAS PERDIDO', 16, '#ff3b3b'));
    c.add(txt(this, 240, 110, '¿CONTINUAR?', 12, '#ffffff'));
    const retry = () => {
      if(this.going)return;
      this.going=true;
      this.scene.restart({...this.cfg,losses:(this.cfg.losses||0)+1});
    };
    if (Cam.alCruz(this, retry)) c.add(txt(this, 240, 126, 'BRAZOS EN CRUZ: REVANCHA', 8, '#ffd23f'));
    button(this,240,148,'REVANCHA',retry,{w:200,h:30}).setDepth(951);
    button(this,240,188,'VOLVER AL MAPA',()=>fadeTo(this,'Mapa'),{w:200,h:30,color:0x28598a}).setDepth(951);
    button(this,240,228,'MENÚ',()=>fadeTo(this,'Title'),{w:130,h:26,color:0x555577}).setDepth(951);
    this.input.keyboard?.once('keydown-ENTER',retry);
    if(this.autoAI)this.time.delayedCall(1500,retry);
  }

  togglePause() {
    if (this.phase === 'over' || this.mode === 'online') return;
    this.paused = !this.paused;
    if (this.paused) {
      Sound.sfx('select');
      this.pauseC = this.add.container(0, 0).setDepth(990);
      const bg = this.add.rectangle(240, 135, 640, 270, 0x000000, 0.7);
      const t = txt(this, 240, 66, 'PAUSA', 16, '#ffd23f');
      const b1 = button(this, 240, 120, 'SEGUIR', () => this.togglePause(), { color: 0x2ecc71, w: 170, h: 28 });
      const b2 = button(this, 240, 158, 'REINICIAR', () => { this.paused = false; this.scene.restart(this.cfg); }, { color: 0xe67e22, w: 170, h: 28 });
      const b3 = button(this, 240, 196, 'SALIR AL MENÚ', () => { this.paused = false; fadeTo(this, 'Title'); }, { color: 0x555577, w: 170, h: 28 });
      this.pauseC.add([bg, t, b1, b2, b3]);
    } else if (this.pauseC) { this.pauseC.destroy(); this.pauseC = null; }
  }

  // ---------------- efectos ----------------
  flota(x, y, str, color) {
    const t = txt(this, x, y, str, 8, color, { depth: 803 });
    this.tweens.add({ targets: t, y: y - 26, alpha: 0, duration: 1100, ease: 'Cubic.in', onComplete: () => t.destroy() });
  }
  remate(gana, pierde) {
    remate(this, gana, pierde);
    // el anfitrión manda «remate» una vez: los temblores y sonidos de dentro ya los hace cada aparato
    if (this.netRole === 'host') { this.recDepth++; this.time.delayedCall(DURA_REMATE, () => { this.recDepth--; }); }
  }
  // un especial con el rival por debajo del 20 % acaba el combate (la máquina no puede hacerlo)
  puedeRematar(f) {
    const i = f === this.p2 ? 1 : 0, r = i ? this.p1 : this.p2;
    const persona = this.mode === 'online' ? !this.cfg.sides?.[i]?.cpu : i === 0 || this.amigo;
    return persona && ['fight', 'net'].includes(this.phase) && r.hp > 0 && r.hp <= r.maxHp * 0.2 && this.wins[i] >= this.targetWins - 1;
  }
  golpe(f, atk, esp) { return esp && this.puedeRematar(f) ? { ...atk, dmg: 9999, efecto: null, knockdown: true, remate: true } : atk; }

  banner(str, size, color, life) {
    const t = txt(this, 240, 120, str, size, color, { depth: 920, strokeThickness: Math.max(4, size / 4) }).setScale(2.5).setAlpha(0);
    this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 180, ease: 'Back.out' });
    this.tweens.add({ targets: t, alpha: 0, scale: 1.3, duration: 200, delay: life, onComplete: () => t.destroy() });
  }
  spark(x, y, blocked, big) {
    const s = this.add.image(x, y, blocked ? 'bspark' : 'spark').setDepth(700).setScale(big ? 1 : .65).setAngle(Math.random() * 90);
    this.tweens.add({ targets: s, scale: big ? 1.65 : 1.15, alpha: 0, angle: s.angle + 45, duration: 180, onComplete: () => s.destroy() });
    for (let i = 0; i < (big ? 10 : 5); i++) {
      const p = this.add.image(x, y, 'px').setDepth(700).setTint(blocked ? 0x9fe0ff : 0xffe066);
      const a = Math.random() * Math.PI * 2, d = 20 + Math.random() * 30;
      p.setRotation(a).setScale(2.5,.4);
      this.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, duration: 260, onComplete: () => p.destroy() });
    }
  }
  explosion(x, y, col) {
    Sound.sfx('boom');
    this.cameras.main.shake(200, 0.014);
    const ring = this.add.circle(x, y, 8, col, 0.9).setDepth(705);
    this.tweens.add({ targets: ring, scale: 5, alpha: 0, duration: 320, onComplete: () => ring.destroy() });
    for (let i = 0; i < 14; i++) {
      const p = this.add.image(x, y, i % 2 ? 'smoke' : 'dust').setDepth(704).setScale(2);
      const a = -Math.PI * Math.random(), d = 20 + Math.random() * 40;
      this.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, scale: 4, alpha: 0, duration: 500, onComplete: () => p.destroy() });
    }
  }
  dust(x) {
    for (let i = -1; i <= 1; i += 2) {
      const d = this.add.image(x + i * 8, GROUND_Y - 4, 'dust').setDepth(6).setScale(2).setAlpha(0.8);
      this.tweens.add({ targets: d, x: x + i * 28, y: GROUND_Y - 10, alpha: 0, scale: 3, duration: 300, onComplete: () => d.destroy() });
    }
  }
  onSpecial(f, esp, atk) {
    this.freeze = 240;
    const hidden = f === this.p2 && this.hidden;
    const nombre = hidden ? '???' : (/^[¡¿]/.test(esp.nombre) ? esp.nombre : '¡' + esp.nombre + '!');
    if (!hidden) this.specialPanel(f, esp, nombre);
    const flash = this.add.rectangle(240, 135, 640, 270, hexNum(esp.color), 0.25).setDepth(690);
    this.tweens.add({ targets: flash, alpha: 0, duration: 300, onComplete: () => flash.destroy() });
    // aura alrededor del luchador (larga y palpitante si hay pose previa, p. ej. RABIA PERUANA)
    const auraCol = hexNum(esp.aura || esp.color);
    const aura = this.add.ellipse(f.x, f.y - 28 * f.k, 34 * f.k, 62 * f.k, auraCol, 0.35).setDepth(9);
    if (atk && atk.pre) {
      aura.setAlpha(0.5); const t0 = this.time.now;
      const ev = this.time.addEvent({ delay: 16, loop: true, callback: () => {
        if (!aura.active) return ev.remove();
        aura.x = f.x; aura.y = f.y - 28 * f.k;
        aura.setScale(1 + Math.sin(this.time.now / 40) * 0.12);
        if (atk.remote ? this.time.now - t0 > 520 : (f.state !== 'attack' || f.atk !== atk || atk.phase === 'recovery')) { ev.remove(); this.tweens.add({ targets: aura, alpha: 0, scale: 1.6, duration: 200, onComplete: () => aura.destroy() }); }
      } });
    } else this.tweens.add({ targets: aura, scaleX: 1.4, scaleY: 1.2, alpha: 0, duration: 380, onComplete: () => aura.destroy() });
    if (esp.rayo) this.time.delayedCall(120, () => this.lightning(f));
    if (esp.tipo === 'parada') Sound.sfx('parada');
    else if (['embiste', 'gancho', 'giro', 'lanzaCarga'].includes(esp.tipo)) Sound.sfx('sp_' + (esp.tipo === 'lanzaCarga' ? 'embiste' : esp.tipo));
  }
  // El nombre y el retrato entran juntos y permanecen anclados al lateral.
  specialPanel(f, esp, nombre) {
    const left = f === this.p1;
    const sign = left ? 1 : -1;
    const side = left ? 'leftPanel' : 'rightPanel';
    if (this[side]?.active) {
      this.tweens.killTweensOf(this[side]);
      this[side].destroy();
    }
    const panel = this.add.container(left ? V.x0 - 250 : V.x1 + 250,81).setDepth(905);
    this[side] = panel;
    if (left && this.allyCard?.active) this.allyCard.y = 126;
    const stripe = this.add.graphics();
    stripe.fillStyle(0x140c1c,.95).fillRect(left ? 0 : -216,-22,216,44);
    stripe.fillStyle(hexNum(esp.color)).fillRect(left ? 0 : -216,20,216,3);
    stripe.fillTriangle(sign*216,-22,sign*235,-22,sign*216,23);
    const img = this.add.image(sign*36,4,portraitKey(this,f.def)).setDisplaySize(72,72).setFlipX(!left);
    const fw = img.frame.width;
    img.setCrop(0,Math.round(fw*.14),fw,Math.round(fw*.61));
    const label = txt(this,sign*144,0,nombre,8,'#fff4ce',{strokeThickness:2});
    label.setScale(Math.min(1,138/label.width));
    panel.add([stripe,img,label]);
    this.tweens.add({targets:panel,x:left?V.x0:V.x1,duration:110,hold:740,yoyo:true,onComplete:()=>panel.destroy()});
  }

  // rayo que cae del cielo (FURIA DEL OLIMPO)
  lightning(f) {
    Sound.sfx('rayo');
    const g = this.add.graphics().setDepth(705);
    const x0 = f.x + f.facing * 14;
    const draw = (col, w) => { g.lineStyle(w, col, 1); g.beginPath(); let x = x0 + (Math.random() - 0.5) * 20, y = 0; g.moveTo(x, y); while (y < f.y - 20) { y += 14 + Math.random() * 12; x = x0 + (Math.random() - 0.5) * 26; g.lineTo(x, Math.min(y, f.y - 20)); } g.strokePath(); };
    draw(0xffd23f, 5); draw(0xffffff, 2);
    const fl = this.add.rectangle(240, 135, 640, 270, 0xffffff, 0.5).setDepth(690);
    this.cameras.main.shake(160, 0.012);
    this.tweens.add({ targets: [g, fl], alpha: 0, duration: 260, onComplete: () => { g.destroy(); fl.destroy(); } });
  }

  // ---------------- proyectiles ----------------
  hasProjectile(f) { return this.projectiles.some(p => p.owner === f && !p.info.static); }
  spawnProjectile(f, esp = f.def.especial, slot = 1) {
    const k = f.k;
    const kind = projKind(esp), info = esp.vuelo || PROJ[kind] || PROJ.bola;
    const img = esp.objeto ? 'item_'+esp.objeto : kind==='balon' ? 'item_balon' : 'fximg_' + f.def.id + (slot === 2 ? '_2' : '');
    const custom = this.textures.exists(img);                 // proyectil PNG propio (cohete, barra de pan...)
    const key = custom ? img : 'pr_' + f.def.id + (slot === 2 ? '_2' : '');
    if (!this.textures.exists(key)) return;
    const frameH = this.textures.getFrame(key, custom ? '__BASE' : 0).height;
    const sc = custom ? (esp.altoImagen || 14) * k * 1.15 / frameH : k * 1.15;
    const n = esp.tipo === 'rafaga' ? (info.count || 5) : 1;
    for (let i = 0; i < n; i++) {
      const y = info.ground ? GROUND_Y - frameH * sc / 2 + 2 : info.desde === 'cara' ? f.y - 47 * k : f.y - 35 * k - (n > 1 ? i * 4 : 0);
      const spr = this.add.sprite(f.x + f.facing * 22 * k, y, key, custom ? undefined : info.fixedFrame ? i % 2 : 0).setDepth(650).setScale(sc).setFlipX(f.facing < 0);
      if (f === this.p2 && this.hidden) spr.setTint(0xb05cff);
      const spread = n > 1 ? 0.55 + 0.9 * i / (n - 1) : 1;
      this.projectiles.push({ owner: f, sprite: spr, x: spr.x, y, baseY: y, vx: f.facing * info.speed * spread, vy: (info.arc || 0) * (n > 1 ? 0.7 + 0.25 * (i % 3) : 1), info, kind, ground: !!info.ground, t: 0, sc, smokeT: 0, color: esp.color,
        curve: !!esp.curva, oneFrame: custom, atk: { dmg: info.dmg, stun: 320, push: 120, level: info.ground ? 'low' : 'mid', chip: n > 1 ? 1 : 2, efecto: info.onLand === 'nube' ? null : (esp.efecto || null), icono: esp.icono || null }, esp });
    }
    Sound.sfx('p_' + kind);
  }
  // nube de humo que se queda en el suelo y marea, o bicho que sale corriendo
  landProjectile(p, target) {
    const I = p.info, f = p.owner, x = Phaser.Math.Clamp(p.x, ARENA.min - 6, ARENA.max + 6);
    if (I.onLand === 'explota') return this.explodeAt(p, target);
    if (I.onLand === 'nube') {
      Sound.sfx('nube');
      const spr = this.add.image(x, GROUND_Y - 22, 'nubehumo').setDepth(655).setScale(0.5).setAlpha(0.95);
      this.tweens.add({ targets: spr, scale: 2.2, duration: 260, ease: 'Back.out' });
      this.projectiles.push({ owner: f, sprite: spr, x, y: GROUND_Y - 22, vx: 0, vy: 0, t: 0, sc: 2.2, info: { static: true, life: 1.9, dmg: 3 }, kind: 'nube',
        atk: { dmg: 3, stun: 300, push: 40, level: 'mid', chip: 0, efecto: 'aturdir' } });
      return;
    }
    if (I.onLand === 'bicho') {
      Sound.sfx('bicho');
      this.spark(x, GROUND_Y - 10, true, true);
      const spr = this.add.sprite(x, GROUND_Y - 22, 'bicho', 0).setDepth(651).setScale(2).setFlipX(f.facing < 0);
      this.projectiles.push({ owner: f, sprite: spr, x, y: GROUND_Y - 22, vx: f.facing * 280, vy: 0, t: 0, sc: 2, info: { dmg: 13, critter: true }, kind: 'bicho', ground: true,
        atk: { dmg: 13, stun: 0, push: 150, level: 'mid', chip: 3, knockdown: true } });
      return;
    }
    // aterriza sin más (pastillas, jarabe...)
    this.dust(x);
  }
  updateProjectiles(dt) {
    const born = [];
    const push = this.projectiles.push.bind(this.projectiles);
    this.projectiles.push = (...a) => born.push(...a);       // lo que nace en este frame se procesa en el siguiente
    for (const p of this.projectiles) {
      if (p.dead) continue;
      const I = p.info;
      p.t += dt;
      const target = p.owner === this.p1 ? this.p2 : this.p1;
      if (I.accel) p.vx += Math.sign(p.vx) * I.accel * dt;
      if (I.arc) p.vy += 900 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.curve) p.y = p.baseY - Math.sin(p.t * 5) * 22;      // chut con efecto
      p.sprite.x = p.x; p.sprite.y = p.y;
      if (I.critter) p.sprite.setFrame(Math.floor(p.t * 10) % 2);
      else if (!I.static && !I.fixedFrame && !p.oneFrame) p.sprite.setFrame(Math.floor(p.t * 12) % 2);
      if (I.spin) p.sprite.angle += I.spin * dt * Math.sign(p.vx);
      if (I.ground && !I.critter) p.sprite.setScale(p.sc * (1 + Math.sin(p.t * 30) * 0.08), p.sc * (1 - Math.sin(p.t * 30) * 0.08));
      if (I.critter) p.sprite.y = p.y - Math.abs(Math.sin(p.t * 14)) * 4;
      if (I.grow) p.sprite.setScale(p.sc * (1 + p.t * 0.5));
      if (I.static) p.sprite.setScale(p.sc * (1 + Math.sin(p.t * 6) * 0.05));
      if (I.flicker) p.sprite.setAlpha(Math.random() < 0.2 ? 0.4 : 1);
      if (I.smoke) {
        p.smokeT += dt;
        if (p.smokeT > 0.035) {
          p.smokeT = 0;
          const s = this.add.image(p.x - Math.sign(p.vx) * 16 * p.sc, p.y + (Math.random() - 0.5) * 6, 'smoke').setDepth(640).setScale(1.5);
          this.tweens.add({ targets: s, scale: 3.5, alpha: 0, y: s.y - 6, duration: 450, onComplete: () => s.destroy() });
        }
      }
      const w = p.sprite.displayWidth * 0.7, h = p.sprite.displayHeight * 0.7;
      const hb = { x: p.x - w / 2, y: p.y - h / 2, w, h };
      const hu = this.phase === 'entreno' ? null : target.getHurtbox();
      if (hu && overlap(hb, hu)) {
        if (I.onLand === 'explota') { p.dead = true; this.explodeAt(p, target); continue; }
        const at = this.golpe(p.owner, p.atk, true), res = target.takeHit(at, Math.sign(p.vx) || Math.sign(target.x - p.x) || 1, p.owner.pow);
        if (at.remate && res === 'hit') this.rematado = p.owner;
        this.onHitFx(p.owner, target, res, p.x, p.y, true);
        p.dead = true;
        if (I.onLand === 'nube' || I.onLand === 'bicho') this.landProjectile(p, target);
        continue;
      }
      if (I.arc && p.vy > 0 && p.y >= GROUND_Y - 6) { p.dead = true; this.landProjectile(p, target); continue; }
      if (I.life && p.t > I.life) { p.dead = true; p.fade = true; this.tweens.add({ targets: p.sprite, alpha: 0, duration: 200 }); }
      if (!I.static) for (const q of this.projectiles) if (q !== p && q.owner !== p.owner && !q.dead && !q.info.static && Math.abs(q.x - p.x) < 16 && Math.abs(q.y - p.y) < 30) { p.dead = q.dead = true; this.spark((p.x + q.x) / 2, p.y, true, true); Sound.sfx('block'); }
      if (p.x < -120 || p.x > 600) p.dead = true;
    }
    this.projectiles.push = push;
    this.projectiles = this.projectiles.filter(p => { if (p.dead) { if (p.fade) this.time.delayedCall(220, () => p.sprite.destroy()); else p.sprite.destroy(); } return !p.dead; }).concat(born);
  }
  explodeAt(p, target) {
    this.explosion(p.x, Math.min(p.y, GROUND_Y - 8), hexNum(p.color || p.owner.def.especial.color));
    const area = { x: p.x - 34, y: p.y - 50, w: 68, h: 70 };
    const hu = this.phase === 'entreno' ? null : target.getHurtbox();
    if (hu && overlap(area, hu)) {
      const at = this.golpe(p.owner, { ...p.atk, knockdown: true }, true), res = target.takeHit(at, Math.sign(target.x - p.x) || Math.sign(p.vx), p.owner.pow);
      if (at.remate && res === 'hit') this.rematado = p.owner;
      this.onHitFx(p.owner, target, res, target.x, p.y, true);
    }
  }

  // ---------------- golpes ----------------
  checkHit(att, def) {
    const hb = att.getHitbox(); if (!hb) return;
    const hu = def.getHurtbox(); if (!hu || !overlap(hb, hu)) return;
    att.atk.hit = true;
    const wasStunned = def.state === 'hitstun' || def.state === 'dizzy';
    const at = this.golpe(att, att.atk, att.atk.name === 'special'), res = def.takeHit(at, att.facing, att.pow);
    if (at.remate && res === 'hit') this.rematado = att;
    const ix = (Math.max(hb.x, hu.x) + Math.min(hb.x + hb.w, hu.x + hu.w)) / 2;
    const iy = (Math.max(hb.y, hu.y) + Math.min(hb.y + hb.h, hu.y + hu.h)) / 2;
    this.onHitFx(att, def, res, ix, iy, false, wasStunned);
  }
  onHitFx(att, def, res, x, y, proj, wasStunned) {
    if (res === 'parada') { Sound.sfx('parada'); this.spark(x, y, true, true); this.freeze = 90; return; }
    if (res === 'block') { Sound.sfx('block'); this.spark(x, y, true, false); this.freeze = 50; return; }
    att.meter = Math.min(100, att.meter + 9);
    const heavy = def.state === 'down' || proj || (att.atk && att.atk.name === 'special');
    Sound.sfx(heavy ? 'heavy' : (att.atk && att.atk.sfx) || 'hit');
    this.spark(x, y, false, heavy);
    this.freeze = heavy ? 110 : 70;
    if (heavy) this.cameras.main.shake(140, 0.01);
    if (def.state === 'dizzy') { Sound.sfx('dizzy'); }
    if (def.inverted > 2700) { Sound.sfx('p_glitch'); }
    if (att === this.p1) {
      this.combo = wasStunned ? this.combo + 1 : 1;
      if (this.combo >= 2) {
        this.comboTxt.setText(this.combo + ' GOLPES').setAlpha(1).setScale(1.4);
        this.tweens.killTweensOf(this.comboTxt);
        this.tweens.add({ targets: this.comboTxt, scale: 1, duration: 120 });
        this.tweens.add({ targets: this.comboTxt, alpha: 0, duration: 300, delay: 900 });
      }
    }
  }

  callAlly() {
    this.allyReady = false;
    const {def,label,apply}=this.ally;
    apply(this.p1,this.p2);
    this.freeze=400;
    Sound.sfx('confirm');
    const card=this.add.container(V.x0 - 240,this.leftPanel?.active ? 126 : 77).setDepth(810);
    this.allyCard=card;
    card.add(this.add.rectangle(119,0,238,37,0x140c1c,.96));
    card.add(this.add.rectangle(119,18,238,2,0x52ffbf));
    card.add(this.add.image(19,0,portraitKey(this,def)).setDisplaySize(36,36));
    card.add(txt(this,44,-7,def.nombre,8,'#52ffbf',{ox:0}));
    card.add(txt(this,44,7,label,8,'#ffffff',{ox:0}));
    this.tweens.add({targets:card,x:V.x0,duration:130,hold:1300,yoyo:true,onComplete:()=>card.destroy()});
  }

  separate() {
    const a = this.p1, b = this.p2;
    if (a.state === 'ko' || b.state === 'ko') return;
    if (Math.abs(a.y - b.y) > 70) return;
    const minD = 30 * Math.max(a.k, b.k) / 2 + 2;
    const d = b.x - a.x;
    if (Math.abs(d) < minD) {
      const push = (minD - Math.abs(d)) / 2 * (d >= 0 ? 1 : -1);
      a.x -= push; b.x += push;
      const lo = ARENA.min, hi = ARENA.max;
      if (a.x < lo) { b.x += lo - a.x; a.x = lo; } if (b.x > hi) { a.x -= b.x - hi; b.x = hi; }
      if (b.x < lo) { a.x += lo - b.x; b.x = lo; } if (a.x > hi) { b.x -= a.x - hi; a.x = hi; }
    }
  }

  drawStatus(time) {
    [this.p1, this.p2].forEach((f, i) => {
      const on = f.state === 'dizzy';
      const cuffs = f.dizzyIcon === 'esposas';
      this.stars[i].forEach((s, j) => {
        s.setVisible(on && (!cuffs || j === 0));
        if (!on) return;
        const tex = cuffs ? 'dcuffs' : 'dstar';
        if (s.texture.key !== tex) s.setTexture(tex);
        if (cuffs) { s.x = f.x; s.y = f.y - 60 * f.k + Math.sin(time / 120) * 2; s.angle = Math.sin(time / 150) * 15; return; }
        const a = time / 220 + j * (Math.PI * 2 / 3);
        s.x = f.x + Math.cos(a) * 12 * f.k / 2 * 1.6; s.y = f.y - 60 * f.k + Math.sin(a) * 3;
      });
    });
  }

  // ---------------- bucle ----------------
  update(time, delta) {
    const input = this.controls.update();
    if (this.controls2) this.input2 = this.controls2.update();
    this.drawHud();
    this.drawStatus(time);
    if (this.netRole === 'guest') {
      if (this.localSide >= 0) { const me = this.localSide ? this.p2 : this.p1, op = this.localSide ? this.p1 : this.p2; this.sendInput(this.autoAI ? this.autoAI.update(delta / 1000, me, op, this) : input); }
      return;
    }
    if (this.netRole === 'host') { this.step_(time, delta, input); this.sendSnap(); return; }
    this.step_(time, delta, input);
  }

  step_(time, delta, input) {
    if (this.paused || this.phase === 'over') return;
    if (this.freeze > 0) { this.freeze -= delta; return; }
    const dt = Math.min(delta, 50) / 1000 * this.slow;
    const entreno = this.phase === 'entreno', fighting = this.phase === 'fight' || entreno;
    if (entreno) this.p1.meter = this.p2.meter = 100;
    this.lastDt = dt;
    let in1, in2;
    if (this.netRole === 'host') { in1 = fighting ? this.inputFor(0, input) : this.noInput; in2 = fighting ? this.inputFor(1, input) : this.noInput; }
    else {
      in1 = fighting ? (this.autoAI ? this.autoAI.update(dt, this.p1, this.p2, this) : input) : this.noInput;
      in2 = !fighting ? this.noInput : this.controls2 ? this.input2 : entreno ? this.noInput : this.ai.update(dt, this.p2, this.p1, this);
    }
    this.p1.update(dt, in1, this.p2);
    this.p2.update(dt, in2, this.p1);
    if (this.mirror && this.p2.flash <= 0 && !(this.p2.inverted > 0)) this.p2.sprite.setTint(0xa8c4ff);
    if (!entreno && (fighting || this.phase === 'end')) { this.checkHit(this.p1, this.p2); this.checkHit(this.p2, this.p1); }
    this.updateProjectiles(dt);
    this.separate();
    this.p1.sprite.setDepth(this.p1.state === 'attack' ? 11 : 10);
    this.p2.sprite.setDepth(this.p2.state === 'attack' ? 11 : 10);

    if (fighting && !entreno) {
      this.caidos.actualizar(dt);
      if(this.allyReady && this.p1.hp>0 && this.p2.hp>0 && this.p1.hp*2<=this.p1.maxHp) this.callAlly();
      this.timerAcc += dt;
      if (this.timerAcc >= 1) { this.timerAcc -= 1; this.time_ = Math.max(0, this.time_ - 1); }
      if (this.p1.hp <= 0 || this.p2.hp <= 0) {
        this.endRound(this.p1.hp <= 0 && this.p2.hp <= 0 ? -1 : this.p1.hp <= 0 ? 1 : 0, this.rematado && this.rematado.hp > 0 ? 'remate' : 'ko');
      } else if (this.time_ <= 0) {
        const r1 = this.p1.hp / this.p1.maxHp, r2 = this.p2.hp / this.p2.maxHp;
        this.endRound(r1 === r2 ? -1 : r1 > r2 ? 0 : 1, 'time');
      }
    }
  }

  // ATRÁS | centro | ADELANTE, con un punto donde está el cuerpo del jugador
  drawZonas() {
    this.zonas.forEach((z, lado) => {
      const quien = this.amigo ? lado : lado === (this.mode === 'online' ? this.localSide : 0) ? 0 : -1;
      const pos = quien < 0 || this.phase === 'over' ? null : Cam.posicion(quien);
      z.g.clear(); z.t.forEach(t => t.setVisible(pos !== null));
      if (pos === null) return;
      const [yo, rival] = lado ? [this.p2, this.p1] : [this.p1, this.p2], alante = rival.x >= yo.x ? 1 : 0;
      const W = 200, B = 74, H = 20, Y = 244, activa = pos <= -1 ? 0 : pos >= 1 ? 1 : -1;
      z.g.fillStyle(0x140c1c, 0.85).fillRect(z.x - 2, Y - 2, W + 4, H + 4);
      [0, 1].forEach(d => {
        const va = d === alante;
        z.g.fillStyle(va ? 0x2ecc71 : 0x3d7eff, activa === d ? 1 : 0.35).fillRect(z.x + (d ? W - B : 0), Y, B, H);
        z.t[d].setText(va ? 'ADELANTE' : 'ATRAS').setX(z.x + (d ? W - B / 2 : B / 2)).setAlpha(activa === d ? 1 : 0.6);
      });
      // el centro mide de -1 a 1
      const x = z.x + W / 2 + Phaser.Math.Clamp(pos * (W / 2 - B), -W / 2 + 5, W / 2 - 5);
      z.g.fillStyle(0xffd23f, 1).fillRect(x - 3, Y - 4, 6, H + 8);
    });
  }

  drawHud() {
    this.drawZonas();
    const g = this.hud; g.clear();
    g.fillStyle(0x140c1c,.43).fillRect(-80,0,640,56);
    [this.p1, this.p2].forEach((f, i) => this.remTxt[i].setVisible(f.meter >= METER_COST && this.puedeRematar(f) && Math.floor(this.time.now / 180) % 3 > 0));
    const W = 190, H = 10, Y = 12;
    const bar = (x0, f, right) => {
      const r = Math.max(0, f.hp / f.maxHp), gr = Math.max(0, f.ghostHp / f.maxHp);
      g.fillStyle(0x140c1c, 1).fillRect(x0 - 2, Y - 2, W + 4, H + 4);
      g.fillStyle(0x5a1020, 1).fillRect(x0, Y, W, H);
      const gw = W * gr, w = W * r;
      g.fillStyle(0xff3b3b, 1).fillRect(right ? x0 : x0 + W - gw, Y, gw, H);
      const col = r > 0.5 ? 0xffd23f : r > 0.25 ? 0xff9f1a : 0xff5a2e;
      g.fillStyle(col, 1).fillRect(right ? x0 : x0 + W - w, Y, w, H);
      g.fillStyle(0xffffff, 0.35).fillRect(right ? x0 : x0 + W - w, Y, w, 2);
    };
    bar(20, this.p1, false); bar(270, this.p2, true);
    for (let i = 0; i < this.targetWins; i++) {
      g.fillStyle(i < this.wins[0] ? 0xffd23f : 0x333344, 1).fillCircle(206 - i * 12, 34, 4);
      g.fillStyle(i < this.wins[1] ? 0xffd23f : 0x333344, 1).fillCircle(274 + i * 12, 34, 4);
    }
    const meter = (x0, f, right) => {
      const MW = 84;
      g.fillStyle(0x140c1c, 1).fillRect(x0 - 1, 47, MW + 2, 7);
      const w = MW * f.meter / 100;
      const full = f.meter >= METER_COST;
      const blink = full && Math.floor(this.time.now / 250) % 2;
      g.fillStyle(full ? (blink ? 0x9ff0ff : 0x3dd6ff) : 0x2a5f80, 1).fillRect(right ? x0 + MW - w : x0, 48, w, 5);
      g.fillStyle(0x140c1c, 1).fillRect(x0 + MW / 3, 48, 1, 5).fillRect(x0 + (MW * 2) / 3, 48, 1, 5);
    };
    meter(20, this.p1, false); meter(376, this.p2, true);
    this.timerTxt.setText(String(Math.ceil(this.time_ ?? ROUND_TIME)).padStart(2, '0'));
    this.timerTxt.setColor(this.time_ <= 10 ? '#ff5a5a' : '#ffd23f');
  }
}

function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
