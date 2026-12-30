// Menú online: poner tu nombre y crear una sala o unirte con un código
import { Net } from '../net/Net.js';
import { htmlInput, goRoom } from '../net/netui.js';
import { Sound } from '../audio/sound.js';
import { txt, button, fadeTo, rays } from '../ui.js';

const KEY_NAME = 'amigoFighter_nombre';

export class Online extends Phaser.Scene {
  constructor() { super('Online'); }
  init(data) { this.data_ = data || {}; }
  create() {
    this.busy = false;
    this.cameras.main.fadeIn(250);
    rays(this, 0x0f3a2a, 0x081a14, 240, 120);
    Sound.music('title');
    const torneo = this.data_.modo === 'torneo';
    txt(this, 240, 22, torneo ? 'TORNEO ONLINE' : 'JUGAR ONLINE', 16, '#7bff8a');
    txt(this, 240, 42, torneo ? 'DE 2 A 8 MÓVILES. GANA EL ÚLTIMO EN PIE' : '1 CONTRA 1, CADA UNO CON SU MÓVIL', 8, '#9ef0ff').setScale(0.75);

    txt(this, 240, 64, 'TU NOMBRE', 8, '#ffd23f');
    let saved = ''; try { saved = localStorage.getItem(KEY_NAME) || ''; } catch (e) {}
    this.nameEl = htmlInput(this, { x: 240, y: 82, w: 170, value: saved, placeholder: 'NOMBRE', maxLength: 10 });

    button(this, 130, 126, 'CREAR SALA', () => this.crear(), { w: 150, h: 28, color: 0x2ecc71, size: 8 });
    txt(this, 350, 108, 'CÓDIGO DE SALA', 8, '#ffd23f').setScale(0.75);
    const params = new URLSearchParams(location.search);
    const code0 = (this.data_.code || params.get('sala') || '').toUpperCase().slice(0, 4);
    this.codeEl = htmlInput(this, { x: 350, y: 126, w: 110, value: code0, placeholder: 'ABCD', maxLength: 4 });
    button(this, 350, 156, 'UNIRSE', () => this.unirse(), { w: 110, h: 26, color: 0x3d7eff, size: 8 });

    this.status = txt(this, 240, 196, this.data_.msg || '', 8, '#ff8a8a', { wrap: 440 });
    txt(this, 240, 222, 'LOS MÓVILES NECESITAN INTERNET. MEJOR TODOS EN LA MISMA WIFI.', 8, '#a08ac0', { wrap: 440 }).setScale(0.75);
    button(this, 50, 252, '◀ MENÚ', () => { Net.close(); fadeTo(this, 'Title'); }, { w: 80, h: 22, color: 0x555577 });

    // si se ha entrado con el enlace del QR y ya hay nombre, se une solo
    if (code0.length === 4 && saved && !this.data_.msg) this.time.delayedCall(400, () => this.unirse());
  }

  nombre() {
    const n = (this.nameEl.value || '').trim().toUpperCase().slice(0, 10);
    if (!n) { this.say('ESCRIBE TU NOMBRE', '#ff8a8a'); this.nameEl.focus(); return null; }
    try { localStorage.setItem(KEY_NAME, n); } catch (e) {}
    return n;
  }
  say(s, col = '#ffffff') { this.status.setText(s).setColor(col); }

  async crear() {
    if (this.busy) return; Sound.init();
    const n = this.nombre(); if (!n) return;
    this.busy = true; Sound.sfx('confirm'); this.say('CREANDO SALA...', '#ffd23f');
    try { await Net.host(n); if (this.data_.modo) Net.setModo(this.data_.modo); Net.game = this.game; fadeTo(this, 'Sala'); }
    catch (e) { this.busy = false; this.say('NO SE HA PODIDO CREAR LA SALA. ¿HAY INTERNET?', '#ff8a8a'); }
  }

  async unirse() {
    if (this.busy) return; Sound.init();
    const n = this.nombre(); if (!n) return;
    const code = (this.codeEl.value || '').trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(code)) { this.say('EL CÓDIGO SON 4 LETRAS', '#ff8a8a'); return; }
    this.busy = true; Sound.sfx('confirm'); this.say('CONECTANDO CON LA SALA ' + code + '...', '#ffd23f');
    const room = new Promise(res => { const un = Net.on('room', r => { un(); res(r); }); });
    try {
      await Net.join(code, n); Net.game = this.game;
      const r = await Promise.race([room, new Promise(res => setTimeout(() => res(null), 4000))]);
      if (r) goRoom(this, r); else fadeTo(this, 'Sala');
    } catch (e) {
      this.busy = false;
      const m = e && e.message;
      this.say(m === 'nosala' ? 'NO EXISTE LA SALA ' + code : m === 'llena' ? 'LA SALA ESTÁ LLENA (8)' : 'NO SE HA PODIDO CONECTAR', '#ff8a8a');
    }
  }
}
