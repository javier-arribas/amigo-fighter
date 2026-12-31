// Cómo se encuentran dos aparatos aunque estén en wifis distintas. Los servidores STUN solo dicen
// a cada uno su dirección; la partida va directa entre los dos. Con redes muy cerradas (algunos datos
// móviles o wifis de empresa) haría falta además un servidor TURN propio: se añade a esta lista.
export const RED = {
  debug: 0,
  config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], sdpSemantics: 'unified-plan' },
};
