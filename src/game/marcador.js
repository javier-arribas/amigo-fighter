// Marcador del grupo: lo que se juega en «rey de la pista». Se guarda solo en este aparato.
const CLAVE = 'mhfc-marcador';
export const Marcador = {
  leer() { try { const d = JSON.parse(localStorage.getItem(CLAVE)); return d && typeof d === 'object' ? d : {}; } catch (e) { return {}; } },
  sumar(gana, pierde, racha) {
    const d = this.leer(), f = id => d[id] ||= { g: 0, p: 0, r: 0 };
    f(gana).g++; f(pierde).p++; f(gana).r = Math.max(f(gana).r, racha);
    try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) {}
  },
  tabla() { return Object.entries(this.leer()).map(([id, x]) => ({ id, ...x })).sort((a, b) => b.g - a.g || a.p - b.p || b.r - a.r); },
  borrar() { try { localStorage.removeItem(CLAVE); } catch (e) {} },
};
