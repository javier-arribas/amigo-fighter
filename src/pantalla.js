// Ancho visible del mundo. Los menús ocupan siempre 480 (de 0 a 480) y se quedan centrados;
// en móviles alargados se ve más por los lados: de V.x0 a V.x1. Los fondos se pintan hasta MAX.
export const MAX = 640, RES = 3;
export const V = { w: 480, get x0() { return 240 - this.w / 2; }, get x1() { return 240 + this.w / 2; } };

export const anchoPara = (w, h) => Math.max(480, Math.min(MAX, 2 * Math.round(w / h * 135)));
export function camara(scene) { scene.cameras.main.setOrigin(0, 0).setZoom(RES).setScroll(V.x0, 0); }

export function ajustar(game, w, h) {
  const n = anchoPara(w, h);
  if (n === V.w) return;
  V.w = n;
  if (!game) return;
  game.scale.setGameSize(n * RES, 270 * RES);
  game.scene.getScenes(false).forEach(s => { if (s.cameras?.main) camara(s); });
  game.events.emit('ancho');
}
// coloca algo ahora y cada vez que cambie el ancho (al girar o al salir la barra del navegador)
export function alAncho(scene, fn) {
  fn();
  scene.game.events.on('ancho', fn);
  scene.events.once('shutdown', () => scene.game.events.off('ancho', fn));
}
// agranda un fondo de 480x270 hasta llenar el ancho, dejando fija la altura `suelo`
export function llenar(scene, img, suelo = 270) {
  alAncho(scene, () => { const s = V.w / 480; img.setDisplaySize(480 * s, 270 * s).setPosition(240, suelo + (135 - suelo) * s); });
  return img;
}
