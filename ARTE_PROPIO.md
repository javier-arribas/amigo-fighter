# Arte propio: cómo meter sprites PNG dibujados a mano o con IA

El juego sigue usando el **pixel art generado por código**, pero cualquier personaje se puede sustituir por una **hoja de sprites PNG propia**, sin tocar el código.
Si un personaje no tiene PNG, o el PNG falla, se usa el sprite generado. Así se puede ir metiendo el arte **personaje a personaje**, según vaya llegando.

---

## 1. Formato de la hoja (lo que tiene que entregar el artista)

- **Un PNG por personaje**, con **fondo transparente**.
- **Una sola fila horizontal de 19 frames**, en el orden de la tabla. Opcionalmente, **6 frames más al final** (del 20 al 25) para las poses nuevas.
- **Tamaño de cada frame: 104 × 132 px.** La hoja completa mide **1976 × 132 px** con 19 frames, o **2600 × 132 px** con los 25.
  - Se puede usar otro tamaño. Se indica en la configuración (`frameW`, `frameH`) y el juego lo escala solo.
  - 104 × 132 coincide 1:1 con los píxeles que ocupa el luchador en pantalla. Es el tamaño recomendado.
- **El personaje mira a la DERECHA.** El juego lo voltea cuando mira a la izquierda.
- **Los pies apoyados en el borde inferior** del frame, en la línea rosa de la plantilla, y el cuerpo **centrado** en la celda (línea discontinua).
- En todos los frames el personaje tiene que estar **a la misma escala** y con el suelo a la misma altura.
- Estilo recomendado: **pixel art** con contorno oscuro, para que pegue con los escenarios y el resto del juego.

| # | Frame | Qué es | ¿Obligatorio? |
|---|---|---|---|
| 1 | `idle0` | Quieto en guardia (1) | **Sí** |
| 2 | `idle1` | Quieto en guardia (2), respirando | no |
| 3 | `walk0` | Andar (1) | **recomendado** |
| 4 | `walk1` | Andar (2) | no |
| 5 | `jump` | Salto, piernas recogidas | **recomendado** |
| 6 | `crouch` | Agachado | **recomendado** |
| 7 | `punch` | Puñetazo, brazo estirado al frente | **recomendado** |
| 8 | `kick` | Patada alta | **recomendado** |
| 9 | `cpunch` | Puñetazo agachado | no |
| 10 | `sweep` | Barrido, agachado con la pierna estirada a ras de suelo | no |
| 11 | `jkick` | Patada en el aire | no |
| 12 | `special` | Lanzando su especial: cohete, balón, espray… | **recomendado** |
| 13 | `upper` | Gancho hacia arriba, puño en alto | no |
| 14 | `hit` | Recibiendo un golpe, echado hacia atrás | **recomendado** |
| 15 | `block` | Cubriéndose de pie, brazos delante de la cara | no |
| 16 | `cblock` | Cubriéndose agachado | no |
| 17 | `ko` | K.O.: tumbado en el suelo | **recomendado** |
| 18 | `win` | **Pose de victoria**, propia de su personaje | **recomendado** |
| 19 | `intro` | **Pose de presentación**, propia de su personaje | no |
| 20 | `dizzy` | Mareado o esposado, tambaleándose | no |
| 21 | `win2` | Victoria (2): segunda pose para animarla | no |
| 22 | `intro2` | Presentación (2): segunda pose para animarla | no |
| 23 | `lose` | **Derrota**: de rodillas, hundido | no |
| 24 | `pre0` | Preparando el especial (1): p. ej. los golpes de pecho de Juanval | no |
| 25 | `pre1` | Preparando el especial (2) | no |

Los frames del 20 al 25 son **opcionales**: una hoja de 19 frames sigue valiendo tal cual. Si faltan, se usa uno parecido (`dizzy` → `hit`, `win2` → `win`, `intro2` → `intro`, `lose` → `crouch`, `pre0` → `special`, `pre1` → `pre0`).

Las poses que cada personaje tiene en su ficha (la placa del poli, el DJ pinchando, la estirada del portero…) van en `intro`/`intro2`, `win`/`win2` y `lose`. La plantilla guía muestra las del pixel art generado como referencia.

**¿Faltan frames?** Deja esa celda **vacía, transparente**, o corta la hoja antes. El juego usa uno parecido en su lugar: si falta `kick`, usa `punch`; si falta `cblock`, usa `crouch`… Solo el frame 1 (`idle0`) es imprescindible. Con los 10 marcados como *sí* o *recomendado* ya queda muy bien.

### Plantillas incluidas (`plantillas/`)
- `plantilla_guia.png`: rejilla de 25 celdas (las 6 últimas, opcionales, en amarillo) con nombre, número, línea de suelo, eje central y un **maniquí semitransparente** en cada pose como referencia. Se dibuja en una capa por encima y **se exporta sin la capa de la guía**.
- `plantilla_vacia.png`: lienzo transparente con el tamaño exacto, 2600 × 132. Si solo vas a hacer los 19 primeros, recórtalo a 1976 × 132.
- `ejemplo_hoja.png`: hoja de ejemplo ya válida, el sprite generado ampliado a 104 × 132, con 3 celdas vacías a propósito.
- `ejemplo_proyectil.png`: ejemplo de proyectil propio (un cohete).

### Programas
- **Aseprite** (de pago, el estándar del pixel art): *File → Export Sprite Sheet → Horizontal Strip*.
- **Piskel** (gratis, en el navegador) o **LibreSprite** (gratis): exportar PNG como *spritesheet* de 19 (o 25) columnas y 1 fila.
- Photoshop, Krita o similares también valen: un lienzo de 1976 × 132 (o 2600 × 132) con la guía como capa de fondo.

---

## 2. Proyectiles propios (opcional)

El dibujo del especial también se puede sustituir: el cohete de Fayos, la barra de pan de Wark, el balón de Canals, la lata de Cardenasty…

- PNG con fondo transparente, **mirando a la derecha**, de unos **32 × 14 px** (cualquier tamaño vale).
- Se configura en `especial.imagen`, y opcionalmente `especial.altoImagen` para cambiar su tamaño en pantalla. El segundo especial (Tadeo, Diego) admite lo mismo en `especial2.imagen`.

---

## 3. Cómo se activa (en `src/config/roster.js`)

1. Copia el PNG en `assets/sprites/<id>.png`. Los proyectiles van en `assets/fx/<id>.png`.
2. Añade el campo `sprite` al personaje:

```js
// forma corta: hoja estándar de 104x132 por frame (19 o 25 frames)
sprite: 'assets/sprites/fayos.png',

// forma larga, si el tamaño u otros ajustes son distintos
sprite: {
  src: 'assets/sprites/fayos.png',
  frameW: 104, frameH: 132,   // tamaño de cada frame
  pies: 0,                    // píxeles entre los pies y el borde inferior (si no los apoyó abajo del todo)
  retrato: [26, 8, 52, 52],   // recorte [x, y, ancho, alto] del frame 1 para el retrato (si no hay foto)
},

// proyectil propio
especial: { tipo: 'bola', nombre: 'DESPEGUE', color: '#ff7a1a', imagen: 'assets/fx/fayos.png', altoImagen: 14 },
```

3. Ejecuta `python3 tools/build_sw.py` antes de desplegar, para que los móviles descarguen el arte nuevo.

---

## 4. Comprobar que está bien: la galería

Abre **`?escena=Galeria&rival=<id>`**, por ejemplo `http://localhost:8000/?escena=Galeria&rival=fayos`.

- Muestra los **25 frames** con su número (los que faltan, con el que los sustituye), la **línea de suelo** y una animación de andar a la izquierda.
- Arriba indica si es un **PNG PROPIO** (con su tamaño) o el **GENERADO**.
- Tocando a los lados (o con las flechas ←/→) se pasa de un personaje a otro.
- En la consola del navegador se avisa de los frames que faltan y de los errores del PNG.

Revisa sobre todo:
- Los **pies** tocan la línea rosa en todos los frames.
- El personaje **no «salta» de tamaño ni de posición** entre frames.
- Mira a la **derecha**.

---

## 5. Hacerlos con IA a partir de las fotos (consejos)

La IA no suele mantener el mismo personaje en 19 poses distintas. Lo que mejor funciona:

1. **Primero, un diseño base** del personaje en pixel art, de cuerpo entero, mirando a la derecha y en pose de guardia. Usa la foto y la ficha de `CLAUDE.md` (ropa, rasgos, colores). Itera hasta que se le reconozca.
2. **Después, las poses a partir de esa imagen**, pidiendo siempre «mismo personaje, misma paleta, mismo tamaño, fondo transparente, vista lateral mirando a la derecha». Ve de pocas en pocas: guardia, puñetazo, patada, golpe recibido, K.O. y victoria.
3. **Limpieza final** en Aseprite o Piskel: igualar el tamaño, recolocar los pies sobre la línea de suelo, quitar el fondo y repasar el contorno.
4. Si una pose no sale, **deja la celda vacía**: el juego usa una parecida.

Prompt de partida:
> *Pixel art sprite of a fighting game character, full body, side view facing right, fighting stance, 16-bit retro arcade style like 90s fighting games, dark outline, limited palette, transparent background. Character: [descripción de la ficha: ropa, pelo, rasgos, colores]. Based on the attached photo.*

> Ojo con **marcas, escudos y personajes con copyright** (clubes, Pokémon, anime…): no los metas en los sprites.
