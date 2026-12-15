// Sonido chiptune sintetizado con WebAudio (sin archivos de audio)
let ctx = null, master = null, sfxBus = null, musBus = null;
let muted = false;
try { muted = localStorage.getItem('af_mute') === '1'; } catch (e) {}
let seq = null;

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function tone(freq, dur, { type = 'square', vol = 0.25, slide = 0, when = 0, bus = sfxBus, attack = 0.005 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
let noiseBuf = null;
function noise(dur, { vol = 0.3, freq = 1800, when = 0, q = 0.8, bus = sfxBus } = {}) {
  if (!ctx) return;
  if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + when;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(bus); s.start(t); s.stop(t + dur + 0.02);
}

// ---- canciones (notas MIDI por corchea, null = silencio) ----
const _ = null;
const SONGS = {
  title: { bpm: 132,
    lead: [72,_,76,79, 84,_,83,79, 81,_,77,81, 79,_,_,_, 72,_,76,79, 84,_,86,88, 86,_,84,83, 84,_,_,_],
    bass: [48,48,55,48, 53,53,57,53, 50,50,57,50, 55,55,59,55, 48,48,55,48, 53,53,57,53, 55,55,62,55, 48,55,48,_] },
  fight: { bpm: 150,
    lead: [69,_,72,74, 76,_,74,72, 74,_,72,69, 67,_,69,_, 69,_,72,74, 76,79,81,79, 76,_,74,72, 74,_,_,_],
    bass: [45,45,57,45, 45,45,57,45, 43,43,55,43, 43,43,55,43, 41,41,53,41, 41,41,53,41, 40,40,52,40, 40,52,40,52] },
  boss: { bpm: 164,
    lead: [74,_,73,74, 77,_,76,74, 73,_,70,73, 74,_,_,_, 74,77,80,_, 79,77,76,74, 73,_,76,73, 70,_,69,_],
    bass: [38,38,50,38, 38,38,50,38, 37,37,49,37, 37,37,49,37, 34,34,46,34, 34,34,46,34, 33,33,45,33, 33,45,33,45] },
  ending: { bpm: 112,
    lead: [76,_,79,_, 81,79,76,_, 74,_,77,_, 76,74,72,_, 72,_,76,_, 79,_,84,_, 83,81,79,77, 76,_,_,_],
    bass: [48,_,55,_, 52,_,55,_, 50,_,57,_, 53,_,57,_, 45,_,52,_, 53,_,57,_, 55,_,59,_, 48,_,55,_] },
};

function startSeq(name) {
  stopSeq();
  const song = SONGS[name]; if (!song || !ctx) return;
  const stepDur = 60 / song.bpm / 2;
  let step = 0, next = ctx.currentTime + 0.05;
  const id = setInterval(() => {
    if (!ctx) return;
    while (next < ctx.currentTime + 0.15) {
      const i = step % song.lead.length;
      const l = song.lead[i], b = song.bass[i];
      const when = next - ctx.currentTime;
      if (l != null) { tone(mtof(l), stepDur * 0.9, { type: 'square', vol: 0.09, when, bus: musBus }); tone(mtof(l + 12), stepDur * 0.5, { type: 'triangle', vol: 0.03, when, bus: musBus }); }
      if (b != null) tone(mtof(b), stepDur * 0.85, { type: 'triangle', vol: 0.22, when, bus: musBus });
      if (name !== 'ending') { if (i % 4 === 0) noise(0.06, { vol: 0.12, freq: 120, when, bus: musBus }); if (i % 4 === 2) noise(0.05, { vol: 0.08, freq: 5000, when, bus: musBus }); }
      next += stepDur; step++;
    }
  }, 25);
  seq = { id, name };
}
function stopSeq() { if (seq) { clearInterval(seq.id); seq = null; } }

export const Sound = {
  init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.6; master.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
      musBus = ctx.createGain(); musBus.gain.value = 0.55; musBus.connect(master);
      if (this._pending) { startSeq(this._pending); this._pending = null; }
    } catch (e) { ctx = null; }
  },
  get muted() { return muted; },
  setMuted(v) { if (v !== muted) this.toggleMute(); },
  toggleMute() {
    muted = !muted; try { localStorage.setItem('af_mute', muted ? '1' : '0'); } catch (e) {}
    if (master) master.gain.value = muted ? 0 : 0.6;
    return muted;
  },
  music(name) { if (!ctx) { this._pending = name; return; } if (seq && seq.name === name) return; startSeq(name); },
  stopMusic() { stopSeq(); this._pending = null; },
  sfx(name) {
    if (!ctx) return;
    switch (name) {
      case 'punch': noise(0.07, { vol: 0.25, freq: 900 }); tone(180, 0.06, { type: 'square', vol: 0.1, slide: 0.5 }); break;
      case 'kick': noise(0.1, { vol: 0.3, freq: 600 }); tone(140, 0.09, { type: 'square', vol: 0.12, slide: 0.4 }); break;
      case 'whoosh': noise(0.08, { vol: 0.08, freq: 2500, q: 0.4 }); break;
      case 'hit': noise(0.12, { vol: 0.45, freq: 400, q: 0.5 }); tone(110, 0.12, { type: 'sawtooth', vol: 0.18, slide: 0.4 }); break;
      case 'heavy': noise(0.2, { vol: 0.55, freq: 250, q: 0.5 }); tone(90, 0.2, { type: 'sawtooth', vol: 0.22, slide: 0.3 }); break;
      case 'block': tone(900, 0.05, { type: 'square', vol: 0.12 }); noise(0.05, { vol: 0.15, freq: 3000 }); break;
      case 'special': tone(300, 0.25, { type: 'sawtooth', vol: 0.15, slide: 3 }); tone(450, 0.25, { type: 'square', vol: 0.08, slide: 2.5, when: 0.03 }); break;
      case 'jump': tone(220, 0.12, { type: 'square', vol: 0.08, slide: 2 }); break;
      case 'ko': tone(400, 0.8, { type: 'sawtooth', vol: 0.2, slide: 0.15 }); noise(0.5, { vol: 0.3, freq: 300 }); break;
      case 'select': tone(880, 0.05, { type: 'square', vol: 0.1 }); break;
      case 'confirm': tone(660, 0.08, { type: 'square', vol: 0.12 }); tone(990, 0.12, { type: 'square', vol: 0.12, when: 0.08 }); break;
      case 'round': [0, 4, 7, 12].forEach((n, i) => tone(mtof(64 + n), 0.12, { type: 'square', vol: 0.12, when: i * 0.07 })); break;
      case 'win': [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => tone(mtof(67 + n), 0.14, { type: 'square', vol: 0.12, when: i * 0.1 })); break;
      case 'lose': [7, 6, 5, 4, 0].forEach((n, i) => tone(mtof(60 + n), 0.22, { type: 'triangle', vol: 0.18, when: i * 0.18 })); break;
      case 'reveal': [0, 7, 12, 16, 19, 24].forEach((n, i) => { tone(mtof(60 + n), 0.3, { type: 'square', vol: 0.1, when: i * 0.09 }); tone(mtof(48 + n), 0.3, { type: 'triangle', vol: 0.15, when: i * 0.09 }); }); break;
      case 'type': tone(1200 + Math.random() * 200, 0.02, { type: 'square', vol: 0.04 }); break;
      // especiales
      case 'p_kiai': tone(520, 0.18, { type: 'square', vol: 0.14, slide: 0.55 }); tone(260, 0.3, { type: 'sawtooth', vol: 0.12, slide: 1.6, when: 0.06 }); break;
      case 'p_esposas': [0, 0.07, 0.14].forEach(w => tone(1800 + Math.random() * 300, 0.04, { type: 'square', vol: 0.08, when: w })); tone(700, 0.15, { type: 'square', vol: 0.1, slide: 1.4 }); break;
      case 'p_pan': noise(0.15, { vol: 0.2, freq: 700, q: 0.5 }); tone(200, 0.15, { type: 'triangle', vol: 0.2, slide: 1.5 }); break;
      case 'p_pastilla': [0, 5, 9].forEach((n, i) => tone(mtof(76 + n), 0.06, { type: 'square', vol: 0.1, when: i * 0.04 })); break;
      case 'p_tenis': tone(900, 0.04, { type: 'square', vol: 0.15 }); noise(0.05, { vol: 0.3, freq: 2000 }); break;
      case 'p_cohete': noise(0.6, { vol: 0.35, freq: 400, q: 0.3 }); tone(80, 0.6, { type: 'sawtooth', vol: 0.12, slide: 3 }); break;
      case 'p_glitch': for (let i = 0; i < 8; i++) tone(200 + Math.random() * 1600, 0.03, { type: 'square', vol: 0.07, when: i * 0.03 }); break;
      case 'p_granada': tone(1200, 0.4, { type: 'triangle', vol: 0.1, slide: 0.4 }); break;
      case 'p_balon': noise(0.08, { vol: 0.5, freq: 300 }); tone(160, 0.08, { type: 'square', vol: 0.15, slide: 0.5 }); break;
      case 'p_espray': noise(0.5, { vol: 0.22, freq: 6000, q: 0.4 }); break;
      case 'p_sonido': tone(55, 0.45, { type: 'sawtooth', vol: 0.3, slide: 0.6 }); tone(110, 0.3, { type: 'square', vol: 0.12, when: 0.1 }); noise(0.1, { vol: 0.3, freq: 120, when: 0.0 }); break;
      case 'p_onda': case 'p_bola': tone(300, 0.25, { type: 'sawtooth', vol: 0.12, slide: 0.5 }); break;
      case 'boom': noise(0.5, { vol: 0.6, freq: 150, q: 0.4 }); tone(70, 0.4, { type: 'sawtooth', vol: 0.25, slide: 0.3 }); break;
      case 'dizzy': [0, 3, 0, 3].forEach((n, i) => tone(mtof(84 + n), 0.07, { type: 'triangle', vol: 0.1, when: i * 0.08 })); break;
      case 'sp_embiste': noise(0.3, { vol: 0.3, freq: 900, q: 0.4 }); tone(150, 0.3, { type: 'square', vol: 0.12, slide: 2 }); break;
      case 'sp_gancho': tone(120, 0.3, { type: 'sawtooth', vol: 0.18, slide: 4 }); break;
      case 'p_lata': tone(700, 0.05, { type: 'square', vol: 0.12 }); noise(0.12, { vol: 0.2, freq: 3500, q: 0.6, when: 0.04 }); break;
      case 'p_sangre': noise(0.3, { vol: 0.25, freq: 500, q: 0.8 }); tone(300, 0.25, { type: 'triangle', vol: 0.12, slide: 0.4 }); break;
      case 'p_farmaco': [0, 4, 7, 11, 14].forEach((n, i) => tone(mtof(74 + n), 0.05, { type: 'square', vol: 0.08, when: i * 0.05 })); break;
      case 'p_captura': tone(500, 0.1, { type: 'square', vol: 0.1, slide: 2 }); tone(1000, 0.15, { type: 'triangle', vol: 0.1, when: 0.1 }); break;
      case 'p_codigo': for (let i = 0; i < 6; i++) tone(1000 + (i % 2) * 500, 0.03, { type: 'square', vol: 0.06, when: i * 0.035 }); break;
      case 'p_humo': tone(1200, 0.3, { type: 'triangle', vol: 0.08, slide: 0.5 }); break;
      case 'nube': noise(0.7, { vol: 0.25, freq: 1200, q: 0.3 }); break;
      case 'bicho': [0, 7, 12].forEach((n, i) => tone(mtof(72 + n), 0.07, { type: 'square', vol: 0.12, when: i * 0.06 })); noise(0.2, { vol: 0.2, freq: 800, when: 0.15 }); break;
      case 'rayo': noise(0.5, { vol: 0.5, freq: 2000, q: 0.3 }); tone(60, 0.5, { type: 'sawtooth', vol: 0.25, slide: 0.4 }); break;
      case 'parada': tone(1400, 0.06, { type: 'square', vol: 0.14 }); tone(700, 0.2, { type: 'triangle', vol: 0.15, slide: 2, when: 0.05 }); break;
      case 'pecho': noise(0.07, { vol: 0.35, freq: 200, q: 0.8 }); tone(90, 0.07, { type: 'square', vol: 0.15 }); break;
      case 'sp_giro': for (let i = 0; i < 4; i++) noise(0.06, { vol: 0.15, freq: 2500, when: i * 0.08 }); break;
    }
  },
};
