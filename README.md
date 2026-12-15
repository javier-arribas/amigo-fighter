# AMIGO FIGHTER 🥊

Juego de lucha arcade retro en pixel art: el regalo de Navidad 2026 para Juanval.
Es una web app instalable (PWA) pensada para jugar en el móvil en horizontal, con controles táctiles. En el PC también se juega con teclado.

- **Modo historia:** Juanval contra todo el grupo, uno tras otro, con mapa de combates, un **jefe final secreto** (sale como «???» hasta que llegas), final y créditos. La dificultad sube combate a combate y la CPU pega de verdad. Tiene continues infinitos y el progreso se guarda.
- **Pantalla de resultado** animada al acabar cada combate: ¡VICTORIA! o HAS PERDIDO.
- **Versus:** eliges a los dos luchadores, el tuyo y el de la CPU, además del escenario y la dificultad.
- **Online / torneo:** de 2 a 8 móviles se unen a una sala con un código o un QR. Se puede jugar 1 contra 1 o un torneo por eliminatorias en el que la CPU rellena los huecos. Mientras dos pelean, el resto lo ve en directo.
- 14 personajes, cada uno con su ropa, sus accesorios, su especial con gráfico propio, sus poses de presentación, victoria y derrota, y su escenario.

---

## Arrancar en local
Los módulos ES no funcionan con `file://`, así que hay que servir la carpeta:
```bash
cd game
python3 -m http.server 8000      # o: npx serve .
```
Abre http://localhost:8000. Para probarlo en el móvil, conéctalo a la misma wifi y abre `http://IP-DE-TU-PC:8000`.

**Teclado:** flechas o WASD para moverte · J/Z puñetazo · K/X patada · L/C especial · P/Esc pausa · Enter para confirmar en los menús.

**Táctil:** la mitad izquierda de la pantalla es la cruceta. **P** es puñetazo, **K** patada y **★** el especial (gasta 1/3 de la barra). **Abajo + ★** lanza el segundo especial de quien lo tenga (Tadeo y Diego). Para cubrirte, mantén pulsado hacia atrás; agachado + K es un barrido.

---

## Jugar online entre móviles
1. Uno pulsa **ONLINE / TORNEO → CREAR SALA**. Sale un **código de 4 letras** y un **QR**.
2. Los demás pulsan **UNIRSE** con el código, o escanean el QR con la cámara y entran directamente.
3. Cada uno elige su luchador. El anfitrión elige el modo (**1 VS 1** o **TORNEO**) y pulsa **¡EMPEZAR!**.
4. En el torneo, el cuadro se rellena con la CPU hasta 4 u 8 plazas. Los combates de CPU contra CPU se resuelven solos.

Cómo funciona: la conexión entre móviles es directa (WebRTC, con la librería PeerJS incluida en `lib/`). Para encontrarse, usa el servidor público y gratuito de PeerJS, así que **hace falta internet**. El móvil del anfitrión simula los combates; los demás le mandan sus botones y reciben la imagen. Funciona mejor con todos en la **misma wifi**. Si alguien se desconecta en mitad del torneo, la CPU juega por él. En algunas redes móviles muy cerradas la conexión directa puede fallar; si pasa, conectaos todos a una wifi.

---

## Publicar en GitHub Pages
1. Crea un repositorio, por ejemplo `amigo-fighter`, y sube **el contenido de la carpeta `game/`** a la raíz.
2. **Antes de cada subida**, regenera el service worker para que los móviles descarguen la versión nueva:
   ```bash
   python3 tools/build_sw.py
   ```
3. En GitHub, ve a **Settings → Pages → Source: Deploy from a branch**, elige la rama `main` y la carpeta `/ (root)`.
4. En un minuto estará en `https://TU_USUARIO.github.io/amigo-fighter/`.

El modo online necesita **https** (GitHub Pages ya lo da) o `localhost`.

## Cómo instalarlo en el móvil
- **iPhone (Safari):** abre la URL, pulsa el botón **Compartir** y luego **«Añadir a pantalla de inicio»**.
- **Android (Chrome):** abre la URL, pulsa el menú **⋮** y luego **«Instalar aplicación»** (o «Añadir a pantalla de inicio»).

Se abre a pantalla completa y en horizontal, y **funciona sin conexión** después de abrirlo una vez (todo menos el modo online). Estas instrucciones también están dentro del juego, en **Opciones → Cómo instalarlo**.

### QR para la tarjeta del regalo
```bash
pip install "qrcode[pil]"
python3 tools/hacer_qr.py https://TU_USUARIO.github.io/amigo-fighter/
```
Genera `qr.png`, listo para imprimir.

---

## Configurar el juego → `src/config/roster.js`
**Es el único archivo que hace falta tocar.** Al principio tiene comentadas todas las opciones posibles.

| Qué | Dónde |
|---|---|
| Título, subtítulo, dedicatoria y mensajes finales | `JUEGO` |
| Orden de los combates | `ORDEN_HISTORIA: ['arturo', 'wark', ...]` |
| Jefe final | `JEFE_FINAL: 'extra'` (usa `JEFE_EXTRA`: **JUSTO**, el argentino gigante) o el id de alguien del grupo, por ejemplo `'diego'` |
| Insultos en mitad del combate | `insultos: ['¡Boludo!', ...]` en cualquier personaje (Justo los tiene) |
| Jefe elegible en versus sin pasarse la historia | `JEFE_SIEMPRE_DISPONIBLE: true` |
| Personajes | `PERSONAJES`: nombre, frases (`frase`, `gana`, `derrota`), `escala`, `stats`, `look`, `especial`, `especial2`, `poses`, `escenario`, `foto` y `sprite` |

Las frases marcadas en el archivo como `(prov.)` o `[PENDIENTE]` son provisionales: cámbialas ahí mismo.

**El jefe secreto:** en el título, el mapa y la selección del versus sale como «???» hasta que llegas a él. Cuando llegas, tiene su propia presentación (aviso, rayos y silueta) y en el combate va soltando insultos. Al vencerlo se muestra `JUEGO.mensajeVictoria`.

**Dificultad:** el primer rival empieza en 0.42 y sube hasta 0.92; el jefe va a 1. En Opciones se elige FÁCIL, NORMAL, DIFÍCIL o LEYENDA.

**Especiales:**

| Campo | Valores |
|---|---|
| `tipo` | `bola` (proyectil) · `onda` (por el suelo) · `embiste` (carga) · `gancho` · `giro` · `rafaga` (lluvia de proyectiles) · `lanzaCarga` (lanza algo y después carga) · `invocar` (bola que suelta un bicho) · `parada` (parada de portero con contraataque) |
| `proyectil` | `pan` · `farmaco` · `tenis` · `cohete` · `codigo` · `humo` · `balon` · `lata` · `sangre` · `captura` · `espray` · `sonido` · `esposas` · `granada` · `kiai` · `onda` |
| `efecto` | `aturdir` · `invertir` (controles al revés) |
| Extras | `pre` (pose de preparación) · `grito` (bocadillo al lanzarlo) · `aura` · `rayo` · `curva` · `icono: 'esposas'` · `imagen` (PNG propio) |

**Poses:** `poses: { presentacion: ['placa0', 'placa1'], victoria: ['gafas0', 'gafas1'], derrota: 'derrota' }`. La lista de poses disponibles está al principio de `roster.js`.

> La fuente no tiene mayúsculas acentuadas: el juego cambia sola la Á por A y el resto. Puedes escribir «CÁRDENAS» sin miedo.

## Fotos → retratos pixel art
```bash
pip install pillow
# mete en game/fotos/ una foto por persona con el id como nombre: juanval.jpg, wark.jpg...
python3 tools/pixelar_fotos.py fotos/ assets/retratos/
```
Después, en `roster.js`, pon `foto: 'assets/retratos/juanval.png'` en cada personaje. El retrato se usa en el mapa, la selección, la pantalla VS, los diálogos, el HUD y los créditos. No subas la carpeta `fotos/` original al repositorio: solo hacen falta los retratos.

## Arte propio: sprites PNG dibujados a mano o con IA
Cualquier personaje puede cambiar su pixel art generado por una **hoja de sprites PNG** (`sprite: 'assets/sprites/<id>.png'`) y su proyectil por un dibujo propio (`especial.imagen`). Todo está explicado en **[ARTE_PROPIO.md](ARTE_PROPIO.md)**: formato (frames de 104×132), plantillas en `plantillas/` y galería para revisarlas en `?escena=Galeria&rival=<id>`.

Recuerda ejecutar `python3 tools/build_sw.py` después de añadir fotos o sprites.

---

## Atajos para probar
- `?escena=Fight&rival=tadeo&jugador=wark`: combate versus directo. Añade `&cpu=0.9` para cambiar la dificultad y `&escenario=3` para el escenario.
- `?escena=Fight&modo=historia&idx=5`: el combate n.º 5 del modo historia.
- `&auto=1`: la CPU juega por ti (demo; también en online).
- `?escena=Galeria&rival=fayos`: todos los frames de un personaje.
- `?sala=ABCD`: entra directo a la sala online ABCD (es el enlace del QR).
- `?escena=Mapa`, `?escena=VersusSelect`, `?escena=Opciones`, `?escena=Online`, `?escena=Ending` o `?escena=Credits`.
- Para borrar el progreso: **Opciones → Borrar progreso**, o borra el localStorage `amigoFighter_v2`.

## Estructura
```
src/config/roster.js   ← personajes y textos (EDITAR AQUÍ)
src/game/progress.js   escalera de la historia, dificultad, guardado
src/game/Fighter.js    estados, golpes, especiales (carga, ráfaga, parada…), efectos (mareo, hackeo)
src/game/AI.js         IA con dificultad 0..1
src/game/Controls.js   teclado + cruceta táctil y botones
src/gfx/sprites.js     sprites procedurales (poses + look), poses por personaje, proyectiles y hojas PNG propias
src/gfx/stages.js      escenarios generados por código
src/net/Net.js         salas online (PeerJS) y cuadro del torneo
src/net/netui.js       campos de texto, QR y enlaces de sala
src/audio/sound.js     música y efectos chiptune con WebAudio
src/scenes/            Boot → Title → Intro → Mapa → Versus → Fight → Ending → Credits
                       Title → VersusSelect → Versus → Fight   ·   Title → Opciones
                       Title → Online → Sala → (Cuadro) → Versus → Fight   ·   Galeria
plantillas/            plantillas para dibujar sprites propios (ARTE_PROPIO.md)
tools/build_sw.py      regenera sw.js (ejecútalo antes de cada despliegue)
tools/pixelar_fotos.py fotos → retratos pixel art de 48×48
tools/hacer_qr.py      QR imprimible con la URL
```
Motor: Phaser 3.90, incluido en `lib/` junto con PeerJS 1.5 y qrcode-generator. No hay build.
