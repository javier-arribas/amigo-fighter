// Detector de postura en un hilo aparte, para que el juego no pierda fluidez.
import { FilesetResolver, PoseLandmarker } from '../../lib/mediapipe/vision_bundle.js';
const BASE = new URL('../../lib/mediapipe', import.meta.url).href;
// La CSP de la página no llega a los hilos: aquí se cortan las estadísticas que MediaPipe manda a Google.
const pedir = self.fetch.bind(self), propia = u => { const x = new URL(u, location.href); return x.origin === location.origin || x.protocol === 'blob:' || x.protocol === 'data:'; };
self.fetch = (u, o) => propia(u?.url || u) ? pedir(u, o) : Promise.reject(new TypeError('bloqueado'));
const abrir = XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open = function (m, u, ...r) { if (!propia(u)) throw new TypeError('bloqueado'); return abrir.call(this, m, u, ...r); };
let det;
onmessage = async ({ data: d }) => {
  try {
    if (d.crear) {
      const archivos = await FilesetResolver.forVisionTasks(BASE, true);
      const con = delegate => PoseLandmarker.createFromOptions(archivos, { baseOptions: { modelAssetPath: BASE + '/pose_landmarker_lite.task', delegate }, runningMode: 'VIDEO', numPoses: 1 });
      let motor = 'GPU';
      try { det = await con('GPU'); } catch (e) { motor = 'CPU'; det = await con('CPU'); }
      postMessage({ listo: motor });
    } else if (d.numPoses) { await det.setOptions({ numPoses: d.numPoses }); postMessage({ opciones: true }); }
    else if (d.imagen) {
      const t0 = performance.now(), r = det.detectForVideo(d.imagen, d.t);
      d.imagen.close();
      postMessage({ t: d.t, ms: performance.now() - t0, landmarks: r.landmarks, worldLandmarks: r.worldLandmarks });
    }
  } catch (e) { d.imagen?.close(); postMessage({ error: String(e?.message || e) }); }
};
