// Cámara + detector de postura. Todo se procesa en este dispositivo.
const BASE = new URL('../../lib/mediapipe', import.meta.url).href;

export class Camara {
  constructor(video, tamano = { width: { ideal: 640 }, height: { ideal: 480 } }) { this.video = video; this.tamano = tamano; this.activa = false; this.turno = 0; this.trasera = false; }

  // alPermiso: se llama en cuanto la cámara está concedida, antes de cargar el detector
  async iniciar(alPermiso) {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('sin https'), { name: 'SinHttps' });
    const turno = ++this.turno;
    const lado = { facingMode: this.trasera ? 'environment' : 'user' };
    const pedir = video => navigator.mediaDevices.getUserMedia({ audio: false, video });
    const flujo = await pedir({ ...lado, ...this.tamano, frameRate: { ideal: 30 } }).catch(async e => {
      if (['NotAllowedError', 'NotFoundError', 'SecurityError'].includes(e.name) || turno !== this.turno) throw e;
      await new Promise(r => setTimeout(r, 500));            // algunos Android no aceptan ese tamaño, o tardan en soltar la cámara
      return pedir(lado);
    });
    if (turno !== this.turno) { flujo.getTracks().forEach(t => t.stop()); return; }
    this.flujo = flujo; alPermiso?.();
    this.video.srcObject = flujo;
    await Promise.race([this.video.play(), new Promise((_, mal) => setTimeout(() => mal(new Error('la cámara no da imagen')), 10000))]);
    if (!this.detector) this.detector = await this.crear();
    if (turno !== this.turno) return;
    this.activa = true;
    // que el móvil no se bloquee por no tocar la pantalla
    navigator.wakeLock?.request('screen').then(w => { if (this.activa) this.bloqueo = w; else w.release(); }).catch(() => {});
  }

  // Primero en un hilo aparte; si el navegador no puede, en el hilo principal.
  async crear() {
    try { const d = await crearHilo(); this.motor = d.motor + ' (hilo)'; return d; }
    catch (e) { console.warn('Sin hilo aparte:', e.message); }
    const { FilesetResolver, PoseLandmarker } = await import('../../lib/mediapipe/vision_bundle.js');
    const archivos = await FilesetResolver.forVisionTasks(BASE);
    const con = delegate => PoseLandmarker.createFromOptions(archivos, {
      baseOptions: { modelAssetPath: BASE + '/pose_landmarker_lite.task', delegate },
      runningMode: 'VIDEO', numPoses: 1,
    });
    try { this.motor = 'GPU'; return await con('GPU'); }
    catch (e) { console.warn('Sin GPU, uso CPU', e); this.motor = 'CPU'; return con('CPU'); }
  }

  jugadores(n) { return this.detector.setOptions({ numPoses: n }); }

  // Devuelve null si no hay resultado nuevo.
  leer() {
    const v = this.video, d = this.detector;
    if (!this.activa || v.readyState < 2) return null;
    const nuevo = v.currentTime !== this.ultimo;
    if (d.hilo) {
      if (d.error) throw new Error(d.error);
      if (nuevo && !d.ocupado) { this.ultimo = v.currentTime; d.pedir(v); }
      const r = d.resultado; d.resultado = null;
      return r && this.formato(r, r.t, r.ms);
    }
    if (!nuevo) return null;
    this.ultimo = v.currentTime;
    const t = performance.now(), r = d.detectForVideo(v, t);
    return this.formato(r, t, performance.now() - t);
  }

  formato(r, t, ms) {
    // siempre en espejo, también la trasera: el jugador mira hacia la cámara y su derecha tiene que ser la derecha de la pantalla
    const personas = r.landmarks.map((lm, i) => ({ lm: lm.map(p => ({ ...p, x: 1 - p.x })), mundo: r.worldLandmarks[i] }));
    return { t, ms, aspecto: this.video.videoWidth / this.video.videoHeight, personas, lm: personas[0]?.lm, mundo: personas[0]?.mundo };
  }

  parar() {
    this.turno++; this.activa = false;
    this.flujo?.getTracks().forEach(t => t.stop());
    this.bloqueo?.release().catch(() => {}); this.bloqueo = null;
    this.flujo = null; this.video.srcObject = null;
  }
}

function crearHilo() {
  return new Promise((bien, mal) => {
    const w = new Worker(new URL('./detector-hilo.js', import.meta.url), { type: 'module' });
    const falla = m => { clearTimeout(limite); w.terminate(); mal(new Error(m)); };
    const limite = setTimeout(() => falla('tarda demasiado'), 60000);
    const d = {
      hilo: true, ocupado: false, resultado: null, error: null,
      async pedir(video) {
        this.ocupado = true;
        const t = performance.now();
        try { const imagen = await createImageBitmap(video); w.postMessage({ imagen, t }, [imagen]); }
        catch (e) { this.ocupado = false; }        // la cámara se está cambiando o apagando
      },
      setOptions(o) { return new Promise(r => { this.opciones = r; w.postMessage(o); }); },
    };
    w.onerror = e => falla(e.message || 'no arranca');
    w.onmessage = ({ data: m }) => {
      if (m.listo) { clearTimeout(limite); d.motor = m.listo; w.onerror = e => { d.error = e.message || 'hilo caído'; }; bien(d); }
      else if (m.opciones) d.opciones?.();
      else if (m.error) { if (!d.motor) return falla(m.error); d.ocupado = false; d.error = m.error; d.opciones?.(); }
      else { d.ocupado = false; d.resultado = m; }
    };
    w.postMessage({ crear: true });
  });
}

export function explicarError(e) {
  switch (e.name) {
    case 'NotAllowedError': return 'No hay permiso para usar la cámara. Actívalo en el icono junto a la dirección y vuelve a probar.';
    case 'NotFoundError': return 'No encuentro ninguna cámara conectada.';
    case 'NotReadableError': return 'La cámara está ocupada. Cierra Teams, Zoom o la app que la use y vuelve a probar.';
    case 'SinHttps': return 'El navegador solo deja usar la cámara en https o en localhost. Si lo has abierto desde otra aplicación, ábrelo en Safari o en Chrome.';
    default: return 'No se ha podido arrancar: ' + (e.message || e);
  }
}
