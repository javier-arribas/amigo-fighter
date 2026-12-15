// =====================================================================
//  MH FIGHT CLUB · CONFIGURACIÓN
//  ESTE ES EL ÚNICO ARCHIVO QUE HACE FALTA TOCAR
// =====================================================================
//
//  QUÉ SE CAMBIA AQUÍ
//    JUEGO            títulos y textos generales
//    PROTA            id del protagonista del modo historia
//    ORDEN_HISTORIA   orden de los combates del modo historia
//    JEFE_FINAL       id de un personaje del grupo, o 'extra' para usar JEFE_EXTRA
//    JEFE_EXTRA       jefe que no es del grupo: JUSTO. Es secreto: sale como «???» hasta que llegas a él
//    JEFE_SIEMPRE_DISPONIBLE  true = el jefe se puede elegir en versus sin pasarse la historia
//
//  CAMPOS DE CADA PERSONAJE
//    nombre     lo que sale en pantalla (las mayúsculas con tilde se ven sin tilde)
//    frase      lo que dice en la pantalla VS (presentación)
//    gana       lo que dice cuando gana
//    derrota    lo que dice cuando pierde
//    insultos   (opcional) frases que suelta en mitad del combate, en un bocadillo
//    escala     altura: bajito 0.92 · normal 1 · alto 1.08 · grande 1.15
//    stats      velocidad / fuerza / vida (1 = normal; 0.8..1.3 recomendado)
//    escenario  { tema, nombre, color? }  (temas al final de este comentario)
//    foto       retrato pixelado (tools/pixelar_fotos.py) o null
//    sprite     ARTE PROPIO (opcional, ver ARTE_PROPIO.md). null = pixel art generado con `look`.
//               'assets/sprites/<id>.png'  -> tira de frames de 104x132 (19 obligatorios en orden + 6 opcionales)
//               o { src, frameW: 104, frameH: 132, pies: 0, retrato: [x, y, ancho, alto] }
//                  pies    = píxeles entre los pies y el borde inferior del frame
//                  retrato = recorte del frame idle0 para el retrato si no hay foto
//               Si el PNG falta o falla, se usa el sprite generado.
//    poses      { presentacion: [a, b], victoria: [a, b], derrota: 'derrota' }
//               poses disponibles: guardia, senala, pecho, placa, gafas, cremallera, fuma,
//               liar, portero, plancha, cruzados, reportar, pincha, baila, bota, puno,
//               casco, saludo, chulo, morritos, musculo, grita (con 0/1 detrás), derrota
//
//  look (aspecto del sprite; colores en hex)
//    piel, colorPelo, colorBarba, ojos ('#hex')
//    pelo:   'corto' | 'flequillo' | 'rapado' | 'rizoGrande' | 'rizoCorto' | 'ondulado'
//            | 'cortinas' | 'degradadoAlto' | 'mulletPunta' | 'despeinado' | 'ladeado'
//            | 'mullet' | 'haciaAtras' | 'largo' | 'rizo' | 'calvo' | ...
//    degradado: true (lados rapados) · entradas: true
//    barba:  'corta' | 'perfilada' | 'perilla' | 'bigoteBarbilla' | 'llena'
//    gafas:  'sol' | 'pasta' | 'protectoras' (subidas en la cabeza)
//    cejas:  'gruesas' · boca: 'sonrisa' | 'picara' | 'grande' | 'media' | 'seria'
//    ojosEntrecerrados: true (al sonreír cierra los ojos)
//    ropa:   'kimono' | 'policia' | 'sudadera' | 'bata' | 'rayas_atleti' | 'mediaCremallera'
//            | 'astronauta' | 'chandal' | 'jersey' | 'toga' | 'tirantes' | 'futbolista' | ...
//    color, cam2      colores principal y secundario de la ropa
//    interior, interiorRayas  camiseta de debajo (bata, chándal abierto con abierta: true)
//    letras / manchas (sudadera) · cruz (bata de farmacia) · corto (pantalón corto) · medias
//    pantalon, pantalonCamo, zapas (con zapas = piel parece que va descalzo)
//    brazos: 5 (musculoso) · ancho: true (corpulento)
//    mano:   'raqueta' | 'micro' | 'balon' | 'espray' | null
//    acc:    color de gorra / cinturón / auriculares
//    extras: gorra, gorraAtras, gorraPolicia, pin, pendientes ('#hex'), piercing, cadena,
//            chapas, estetoscopio, mascarilla, auricularesCuello, laurel, caraRedonda,
//            tatuaje, anillo, munequeras ('#hex'), guantes ('#hex')
//
//  especial (y especial2 opcional: se lanza con ABAJO + ★)
//    tipo:      'bola' (proyectil) | 'onda' (por el suelo) | 'embiste' (carga)
//               | 'gancho' (uppercut) | 'giro' | 'rafaga' (lluvia de proyectiles)
//               | 'lanzaCarga' (lanza y luego carga) | 'invocar' (bola que suelta un bicho)
//               | 'parada' (parada de portero: si le pegan, contraataca)
//    nombre, color
//    proyectil: 'kiai' | 'pan' | 'farmaco' | 'tenis' | 'cohete' | 'codigo' | 'humo' | 'balon'
//               | 'lata' | 'sangre' | 'captura' | 'espray' | 'sonido' | 'esposas' | 'granada' | 'onda'
//    efecto:    null | 'aturdir' | 'invertir' (controles al revés)
//    icono:     'esposas' (en vez de estrellitas al aturdir)
//    pre:       pose de preparación, p. ej. ['pecho0', 'pecho1']
//    grito:     frase que suelta al lanzarlo · aura: color · rayo: true · curva: true
//    imagen:    'assets/fx/<id>.png' dibujo propio del proyectil · altoImagen: 14 (alto en píxeles de sprite)
//
//  escenario.tema: 'dojo' | 'comisaria' | 'parqueNoche' | 'farmacia' | 'plato' | 'discoteca'
//    | 'tenis' | 'cohetes' | 'barrio' | 'servidores' | 'olimpo' | 'cuartel' | 'estadio'
//    | 'grafiti' | 'calle' | 'gimnasio' | 'oficina' | 'bar' | 'parque' | 'navidad' | 'lunes' ...
// =====================================================================

export const JUEGO = {
  titulo: 'MH FIGHT CLUB',
  subtitulo: 'EDICIÓN JUANVAL 2026',
  // pantalla de introducción del modo historia
  dedicatoria: [
    'JUANVAL:',
    '',
    'Te hemos preparado un regalo.',
    'Art dice que para abrirlo hay que ganarle.',
    'Los otros doce se han venido arriba.',
    'Gánales y se unirán a tu esquina.',
  ],
  // se muestra al pasarse el modo historia
  mensajeVictoria: [
    'Empezaste tú solo contra todos.',
    'Mira quién está en tu esquina ahora.',
    'Que nos queden mil revanchas juntos.',
    '¡Feliz Navidad, Juanval!',
  ],
  creditos: 'NAVIDAD 2026',
};

export const PROTA = 'juanval';

// [PENDIENTE] Orden de los combates. Si el jefe o el prota están aquí, se ignoran.
export const ORDEN_HISTORIA = [
  'arturo', 'wark', 'tadeo', 'fer', 'perico', 'miguel', 'fayos',
  'cardenas', 'javi', 'oscar', 'canals', 'mateo', 'diego',
];

// 'extra' = JEFE_EXTRA (Justo). También vale el id de alguien del grupo, p. ej. 'diego'.
export const JEFE_FINAL = 'extra';

export const JEFE_SIEMPRE_DISPONIBLE = false;

// Frases marcadas (prov.) o [PENDIENTE]: cámbialas aquí cuando lleguen.
import { equipItems } from '../game/items.js';
export const PERSONAJES = [
  {
    id: 'juanval', nombre: 'JUANVAL',
    frase: '¡Ataque del macaco!',
    gana: '¡Osu!',                                           // [PENDIENTE]
    derrota: 'Necesito... otro cinturón.',                   // [PENDIENTE]
    escala: 0.92,
    look: { piel: '#e3b48f', pelo: 'flequillo', colorPelo: '#2b1d14', ojos: '#4a2c18', boca: 'picara', ropa: 'kimono', color: '#f4f1ea', cam2: '#d8d3c4', pantalon: '#f4f1ea', zapas: '#e3b48f', manga: 'larga', acc: '#151515', extras: { caraRedonda: true, munequeras: "#e33824" } },
    stats: { velocidad: 1.08, fuerza: 1.0, vida: 1.0 },
    especial: { tipo: 'embiste', nombre: 'RABIA PERUANA', color: '#ff3b3b', pre: ['pecho0', 'pecho1'], aura: '#ff2a2a', grito: '¡ATAQUE DEL MACACO!' },
    poses: { presentacion: ['guardia0', 'guardia1'], victoria: ['senala0', 'senala1'], derrota: 'derrota' },
    escenario: { tema: 'dojo', nombre: 'EL DOJO' },
    foto: 'assets/retratos/juanval.webp', sprite: { src: 'assets/sprites/juanval.webp', frameW: 336, frameH: 288, atlas: true },
  },
  {
    id: 'arturo', nombre: 'ART',
    frase: '¡Detenido! Honor a mi país.',
    gana: '¡Fuck ACAB!',
    derrota: 'Vale, Juanval. Esto no va en el atestado. Si alguno corre, lo paro yo.',
    escala: 1.0,
    look: { piel: '#d29a6e', pelo: 'rapado', entradas: true, colorPelo: '#2a1c14', barba: 'bigoteBarbilla', gafas: 'sol', boca: 'sonrisa', ropa: 'policia', color: '#1f2f5a', cam2: '#ffd23f', pantalon: '#18223e', zapas: '#111111', manga: 'corta', acc: '#1f2f5a', extras: { gorraPolicia: true, cadena: true } },
    stats: { velocidad: 1.0, fuerza: 1.08, vida: 1.05 },
    especial: { tipo: 'embiste', nombre: '¡ALTO, POLICÍA!', color: '#c9d6e8', efecto: 'aturdir', icono: 'esposas' },
    poses: { presentacion: ['placa0', 'placa1'], victoria: ['gafas0', 'gafas1'], derrota: 'derrota' },
    escenario: { tema: 'comisaria', nombre: 'LA COMISARÍA' },
    foto: 'assets/retratos/arturo.webp', sprite: { src: 'assets/sprites/arturo.webp', frameW: 336, frameH: 288, atlas: true },
  },
  {
    id: 'wark', nombre: 'WARK',
    frase: 'Si yo no puedo, tú tampoco.',                    // (prov.)
    gana: '¡Me voy a fumar uno!',
    derrota: '¿Eso llevaba trigo? Si me eliges, al otro le dejo sin energía.',
    escala: 1.0,
    look: { piel: '#efc3a0', pelo: 'corto', colorPelo: '#3a281a', barba: 'corta', colorBarba: '#6b4a32', boca: 'seria', ropa: 'sudadera', letras: true, color: '#151519', cam2: '#f4f4f4', pantalon: '#151519', zapas: '#151519', manga: 'larga', acc: '#151519', ancho: true, extras: { gorra: true, pin: true, pendientes: '#d8d8e0', anillo: true } },
    stats: { velocidad: 1.02, fuerza: 1.05, vida: 1.1 },
    especial: { tipo: 'bola', nombre: 'SIN GLUTEN', color: '#e0a44a', proyectil: 'pan' },
    poses: { presentacion: ['cremallera0', 'cremallera1'], victoria: ['fuma0', 'fuma1'], derrota: 'derrota' },
    escenario: { tema: 'parqueNoche', nombre: 'EL PARQUE DE NOCHE' },
    foto: 'assets/retratos/wark.webp', sprite: { src: 'assets/sprites/wark.webp', frameW: 336, frameH: 288, atlas: true },
  },
  {
    id: 'tadeo', nombre: 'TADEO',
    frase: 'Abre la boca y di «aaah».',                      // [PENDIENTE]
    gana: '¡Ni una se me escapa!',                           // [PENDIENTE]
    derrota: 'Te receto una revancha. Y si te quedas a media vida, te curo yo.',
    escala: 1.0,
    look: { piel: '#e6b892', pelo: 'rizoGrande', colorPelo: '#2e1f17', ojos: '#4a2c18', boca: 'grande', ojosEntrecerrados: true, gafas: 'protectoras', ropa: 'bata', cruz: true, interior: '#1b1b1f', color: '#f4f6f8', pantalon: '#2f3542', zapas: '#2a2a30', manga: 'larga', extras: { caraRedonda: true, guantes: '#ff7a1a' } },
    stats: { velocidad: 0.98, fuerza: 1.0, vida: 1.1 },
    especial: { tipo: 'rafaga', nombre: 'FÁRMACO INFINITO', color: '#ff5d8f', proyectil: 'farmaco' },
    especial2: { tipo: 'parada', nombre: 'MANO CELESTIAL', color: '#ffd23f' },
    poses: { presentacion: ['portero0', 'portero1'], victoria: ['plancha', 'portero1'], derrota: 'derrota' },
    escenario: { tema: 'farmacia', nombre: 'LA FARMACIA' },
    foto: 'assets/retratos/tadeo.webp', sprite: { src: 'assets/sprites/tadeo.webp', frameW: 336, frameH: 288, atlas: true },
  },
  {
    id: 'fer', nombre: 'FER',
    frase: 'Sin preguntas. Solo respuestas.',                // [PENDIENTE]
    gana: 'Exclusiva: he ganado yo.',                        // [PENDIENTE]
    derrota: 'Sin comentarios. Dame la camiseta, que ahora juego en tu equipo.',
    escala: 1.0,
    look: { piel: '#efc4a2', pelo: 'flequillo', degradado: true, colorPelo: '#1f1712', cejas: 'gruesas', ojos: '#4a2c18', boca: 'seria', ropa: 'rayas_atleti', color: '#d4202c', cam2: '#f4f4f4', pantalon: '#1c3c8c', zapas: '#f4f4f4', manga: 'corta', mano: 'micro', extras: {} },
    stats: { velocidad: 1.08, fuerza: 1.0, vida: 0.98 },
    especial: { tipo: 'bola', nombre: '¡HEMORRAGIA!', color: '#e0202c', proyectil: 'sangre' },
    poses: { presentacion: ['cruzados0', 'cruzados1'], victoria: ['reportar0', 'reportar1'], derrota: 'derrota' },
    escenario: { tema: 'plato', nombre: 'EL PLATÓ' },
    foto: 'assets/retratos/fer.webp', sprite: { src: 'assets/sprites/fer.webp', frameW: 336, frameH: 288, atlas: true },
  },
  {
    id: 'perico', nombre: 'PERICO',
    frase: 'Receta: bajo a tope y pastillita.',              // (prov.)
    gana: '¡Makinero hasta la muerte!',
    derrota: 'Se ha rayado el vinilo. Te pongo otra y salimos a por el siguiente.',
    escala: 1.0,
    look: { piel: '#efc6a6', pelo: 'rapado', colorPelo: '#e8e4d0', ojos: '#3fae5a', boca: 'media', ropa: 'bata', interior: '#1b1b1f', interiorRayas: '#1b6f86', color: '#f4f6f8', pantalon: '#2a2f45', zapas: '#e8e8e8', manga: 'larga', acc: '#1b6f86', extras: { estetoscopio: true, auricularesCuello: true } },
    stats: { velocidad: 1.0, fuerza: 1.0, vida: 1.0 },
    especial: { tipo: 'onda', nombre: 'MELODÍA A TOPE', color: '#3dd6ff', proyectil: 'sonido' },
    poses: { presentacion: ['pincha0', 'pincha1'], victoria: ['baila0', 'baila1'], derrota: 'derrota' },
    escenario: { tema: 'discoteca', nombre: 'LA DISCOTECA' },
    foto: 'assets/retratos/perico.webp', sprite: { src: 'assets/sprites/perico.webp', frameW: 336, frameH: 288, atlas: true },
  },
  {
    id: 'miguel', nombre: 'MIGUEL',
    frase: 'Quince-nada. Y sacas tú... o no.',               // (prov.)
    gana: 'Hacienda somos todos... pero sobre todo yo.',
    derrota: '¡Ha sido fuera! Pídeme el ojo de halcón y te cubro tres segundos.',
    escala: 1.08,
    look: { piel: '#ddb08a', pelo: 'ondulado', colorPelo: '#2f2118', gafas: 'pasta', barba: 'corta', boca: 'sonrisa', ropa: 'sudadera', color: '#164e3e', cam2: '#e8ede7', pantalon: '#2b2f3a', corto: false, medias: '#f4f4f4', zapas: '#f4f4f4', manga: 'larga', mano: 'raqueta', raqueta: '#2a9d8f', acc: '#2a2a36', extras: { gorraAtras: true, munequeras: '#f4f4f4' } },
    stats: { velocidad: 1.05, fuerza: 1.0, vida: 1.0 },
    especial: { tipo: 'bola', nombre: 'SAQUE DIRECTO', color: '#d7f23a', proyectil: 'tenis' },
    poses: { presentacion: ['bota0', 'bota1'], victoria: ['puno0', 'puno1'], derrota: 'derrota' },
    escenario: { tema: 'tenis', nombre: 'LA PISTA DE TENIS' },
    foto: 'assets/retratos/miguel.webp', sprite: { src: 'assets/sprites/miguel.webp', frameW: 336, frameH: 288, atlas: true },
  },
  {
    id: 'fayos', nombre: 'FAYOS',
    frase: 'Houston, tenemos un problema... y eres tú.',
    gana: 'Esto no es ingeniería aeroespacial... bueno, sí.',
    derrota: 'Houston, tenemos un Juanval. Te presto los propulsores.',
    escala: 1.08,
    look: { piel: '#e2b28c', pelo: 'cortinas', colorPelo: '#5a4130', ojos: '#4a2c18', boca: 'grande', ropa: 'astronauta', color: '#f2f3f6', cam2: '#ff8c1a', pantalon: '#f2f3f6', zapas: '#b8bcc4', manga: 'larga', extras: {} },
    stats: { velocidad: 0.98, fuerza: 1.05, vida: 1.02 },
    especial: { tipo: 'bola', nombre: 'DESPEGUE', color: '#ff8c1a', proyectil: 'cohete' },
    poses: { presentacion: ['casco0', 'casco1'], victoria: ['saludo0', 'saludo1'], derrota: 'derrota' },
    escenario: { tema: 'cohetes', nombre: 'RAMPA DE LANZAMIENTO' },
    foto: 'assets/retratos/fayos.webp', sprite: { src: 'assets/sprites/fayos.webp', frameW: 336, frameH: 288, atlas: true },
  },
  {
    id: 'cardenas', nombre: 'CARDENASTY',
    frase: '¡Ni dioses, ni amos, ni lunes!',
    gana: '¡Tus bienes han sido colectivizados!',
    derrota: 'Tranquilo, primo. La próxima lata es para ti. Te lleno la barra.',
    escala: 1.0,
    look: { piel: '#efc4a0', pelo: 'degradadoAlto', colorPelo: '#1e1511', ojos: '#4a2c18', boca: 'sonrisa', ropa: 'chandal', abierta: true, interior: '#f4f4f4', color: '#1d3f8f', cam2: '#f4f4f4', pantalon: '#1d3f8f', zapas: '#f4f4f4', manga: 'larga', extras: { cadena: true } },
    stats: { velocidad: 1.1, fuerza: 1.02, vida: 0.98 },
    especial: { tipo: 'bola', nombre: 'LATAZO', color: '#d62828', proyectil: 'lata' },
    poses: { presentacion: ['chulo0', 'chulo1'], victoria: ['puno0', 'chulo1'], derrota: 'derrota' },
    escenario: { tema: 'barrio', nombre: 'EL BARRIO' },
    foto: 'assets/retratos/cardenas.webp', sprite: { src: 'assets/sprites/cardenas.webp', frameW: 336, frameH: 288, atlas: true },
  },
  {
    id: 'javi', nombre: 'JAVI',
    frase: '¿A que quieres que te gane?',
    gana: '¡Soy tu padre!',
    derrota: 'Error 404. Victoria no encontrada. ¿Le vacío la barra al siguiente?',
    escala: 1.08,
    look: { piel: '#eec29e', pelo: 'mulletPunta', colorPelo: '#4a3020', cejas: 'gruesas', ojos: '#4a2c18', barba: 'perilla', colorBarba: '#2a1d15', boca: 'media', ropa: 'chandal', abierta: true, interior: '#fafafa', color: '#1b191e', cam2: '#f4a61b', pantalon: '#3a4f7a', zapas: '#f4f4f4', manga: 'larga', extras: { pendientes: '#d8d8e0' } },
    stats: { velocidad: 1.05, fuerza: 0.95, vida: 1.0 },
    especial: { tipo: 'bola', nombre: 'HACKEO', color: '#3dff8a', proyectil: 'codigo', efecto: 'invertir', grito: 'Estoy guay.' },
    poses: { presentacion: ['morritos0', 'morritos1'], victoria: ['senala0', 'morritos1'], derrota: 'derrota' },
    escenario: { tema: 'servidores', nombre: 'SALA DE SERVIDORES' },
    foto: 'assets/retratos/javi.webp', sprite: { src: 'assets/sprites/javi.webp', frameW: 336, frameH: 288, atlas: true },
  },
  {
    id: 'diego', nombre: 'DIEGO',
    frase: '¿Has visto estos bíceps?',                       // (prov.)
    gana: 'Ni Zeus me para.',                                // (prov.)
    derrota: 'Ni Zeus se lo va a creer. Mañana entrenamos juntos.',
    escala: 1.15,
    look: { piel: '#f0c6a3', pelo: 'despeinado', colorPelo: '#4a3324', gafas: 'pasta', boca: 'media', ropa: 'toga', color: '#f4f4f4', pantalon: '#3a5a8a', zapas: '#5a3a22', brazos: 5, ancho: true, extras: { laurel: true } },
    stats: { velocidad: 0.92, fuerza: 1.3, vida: 1.3 },
    especial: { tipo: 'invocar', nombre: '¡TE ELIJO A TI!', color: '#2f6fd8', proyectil: 'captura' },
    especial2: { tipo: 'gancho', nombre: 'FURIA DEL OLIMPO', color: '#ffd23f', rayo: true },
    poses: { presentacion: ['musculo0', 'musculo1'], victoria: ['musculo1', 'puno0'], derrota: 'derrota' },
    escenario: { tema: 'olimpo', nombre: 'EL OLIMPO' },
    foto: 'assets/retratos/diego.webp', sprite: { src: 'assets/sprites/diego.webp', frameW: 336, frameH: 288, atlas: true },
  },
  {
    id: 'oscar', nombre: 'OSCAR',
    frase: '¡Nos lo vamos a fumar to\'!',
    gana: '¡Nos lo vamos a fumar to\'!',
    derrota: 'Retirada estratégica. Te cubro con humo desde la esquina.',
    escala: 1.0,
    look: { piel: '#e3b089', pelo: 'rizoCorto', colorPelo: '#2a1c14', boca: 'grande', ojosEntrecerrados: true, ropa: 'tirantes', color: '#5b6b3a', cam2: '#3a4426', pantalon: '#6b7a4a', pantalonCamo: true, zapas: '#2a2418', brazos: 5, extras: { chapas: true, caraRedonda: true } },
    stats: { velocidad: 1.0, fuerza: 1.12, vida: 1.05 },
    especial: { tipo: 'lanzaCarga', nombre: 'CORTINA DE HUMO', color: '#6b7a4a', proyectil: 'humo', efecto: 'aturdir' },
    poses: { presentacion: ['saludo0', 'saludo1'], victoria: ['fuma0', 'fuma1'], derrota: 'derrota' },
    escenario: { tema: 'cuartel', nombre: 'EL CUARTEL' },
    foto: 'assets/retratos/oscar.webp', sprite: { src: 'assets/sprites/oscar.webp', frameW: 336, frameH: 288, atlas: true },
  },
  {
    id: 'canals', nombre: 'CANALS',
    frase: '¡Tu pequeño Canals!',
    gana: 'Partido ganado... ahora, el tercer tiempo.',
    derrota: 'El árbitro estaba comprado. Pero para el próximo te hago la asistencia.',
    escala: 0.92,
    look: { piel: '#efc5a3', pelo: 'ladeado', colorPelo: '#8a6a45', ojos: '#3a8fe0', barba: 'corta', boca: 'picara', ropa: 'futbolista', color: '#1b1b1f', cam2: '#d62828', pantalon: '#1b1b1f', medias: '#1b1b1f', zapas: '#d62828', manga: 'corta', mano: 'balon', extras: { tatuaje: true } },
    stats: { velocidad: 1.12, fuerza: 0.95, vida: 0.95 },
    especial: { tipo: 'bola', nombre: 'CHUTAZO', color: '#f4f4f4', proyectil: 'balon', curva: true, grito: 'Messi aprendió viéndome a mí.' },
    poses: { presentacion: ['senala0', 'senala1'], victoria: ['liar', 'fuma1'], derrota: 'derrota' },
    escenario: { tema: 'estadio', nombre: 'EL CAMPO DE FÚTBOL', color: '#d62828' },
    foto: 'assets/retratos/canals.webp', sprite: { src: 'assets/sprites/canals.webp', frameW: 336, frameH: 288, atlas: true },
  },
  {
    id: 'mateo', nombre: 'MATEO',
    frase: '¡Os voy a exterminar a todos!',
    gana: 'Tatakae... ¡TATAKAE!',
    derrota: 'Se me ha secado el bote. Le he pintado una flecha al regalo. Sigue recto.',
    escala: 1.0,
    look: { piel: '#d9a47c', pelo: 'flequillo', degradado: true, colorPelo: '#1f1611', ojos: '#7fd08a', barba: 'perfilada', boca: 'sonrisa', ropa: 'sudadera', manchas: true, color: '#151519', cam2: '#d8d8e0', pantalon: '#2e3a4a', zapas: '#f4f4f4', manga: 'larga', mano: 'espray', acc: '#ff3c8e', extras: { piercing: true, mascarilla: true } },
    stats: { velocidad: 1.05, fuerza: 1.05, vida: 0.98 },
    especial: { tipo: 'lanzaCarga', nombre: 'PINTADA RABIOSA', color: '#ff3c8e', proyectil: 'espray', efecto: 'aturdir', grito: '¡AAAAARGH!' },
    poses: { presentacion: ['grita0', 'grita1'], victoria: ['grita1', 'grita0'], derrota: 'derrota' },
    escenario: { tema: 'grafiti', nombre: 'EL CALLEJÓN' },
    foto: 'assets/retratos/mateo.webp', sprite: { src: 'assets/sprites/mateo.webp', frameW: 336, frameH: 288, atlas: true },
  },
];

// Jefe final: JUSTO. Argentino, gigante, mamadísimo y con muy mala leche.
// Es secreto: en el mapa sale como «???» hasta que llegas a él.
export const JEFE_EXTRA = {
  id: 'justo', nombre: 'JUSTO',
  frase: '¿Vos sos el campeón? ¡No me hagás reír, pelotudo!',
  gana: '¡Andá pa\' allá, bobo! ¡ANDÁ PA\' ALLÁ!',
  derrota: 'No puede ser... ¡la concha de la lora!',
  insultos: [
    '¡Boludo!', '¡Qué mirás, bobo!', '¡Sos un pelotudo bárbaro!', '¡Te voy a cagar a trompadas!',
    '¡Vení, vení, cagón!', '¡Andá a laburar, vago!', '¡Me tenés las bolas llenas!', '¡La puta que te parió!',
    '¡Sos un muerto, flaco!', '¡Dale, gil, pegá!',
  ],
  escala: 1.42,
  look: { piel: '#d9a07a', pelo: 'mullet', colorPelo: '#20140c', barba: 'corta', colorBarba: '#20140c', cejas: 'gruesas', ojos: '#3a2412', boca: 'grito', ropa: 'tirantes', color: '#8fd0f5', cam2: '#f4f4f4', pantalon: '#2b3a5a', zapas: '#f4f4f4', brazos: 5, ancho: true, extras: { bigote: true, cadena: true } },
  stats: { velocidad: 1.05, fuerza: 1.45, vida: 2.0 },
  especial: { tipo: 'embiste', nombre: '¡ANDÁ PA\' ALLÁ, BOBO!', color: '#5ab8f0', pre: ['grita0', 'grita1'], aura: '#ff3030', grito: '¡¿QUÉ MIRÁS, BOBO?!' },
  especial2: { tipo: 'gancho', nombre: 'TROMPADA PORTEÑA', color: '#ffd23f', rayo: true, grito: '¡TOMÁ!' },
  poses: { presentacion: ['musculo0', 'musculo1'], victoria: ['grita0', 'grita1'], derrota: 'derrota' },
  escenario: { tema: 'parrilla', nombre: 'LA PARRILLA DE JUSTO' },
  foto: 'assets/retratos/justo.webp', sprite: { src: 'assets/sprites/justo.webp', frameW: 336, frameH: 288, atlas: true },
};

// La edición portátil incluye los textos al principio del HTML.
const textos = globalThis.textosJuanval;
if (textos) {
  Object.assign(JUEGO, textos.juego);
  for (const def of [...PERSONAJES, JEFE_EXTRA]) {
    const { grito, grito2, ...frases } = textos.personajes?.[def.id] || {};
    Object.assign(def, frases);
    if (grito != null) def.especial.grito = grito;
    if (grito2 != null && def.especial2) def.especial2.grito = grito2;
  }
}

equipItems([...PERSONAJES, JEFE_EXTRA]);
