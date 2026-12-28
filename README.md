# Wild Brawl

Juego local de lucha de plataformas para 2–4 combatientes. Acumula daño para expulsar al rival y conserva tus vidas. Se juega en horizontal.

![Wild Brawl](docs/portada.jpg)

## Arranque

Usa Node 22.12+ o 24 y npm. Desde la raíz del proyecto ejecuta lo siguiente.

```sh
npm ci
npm run dev
```

Abre la URL que imprime Vite. Elige **Jugar → Combate rápido**, establece las reglas, elige una ficha de jugador y después su luchador. Puedes seleccionar también a los rivales. Pulsa **Escenario**, elige una miniatura y pulsa **¡A luchar!**. La opción competitiva detiene las plataformas móviles de Fábrica, Laboratorio, Atlántida y Regata aérea. En equipos, J1 y J3 se enfrentan a J2 y J4. Puedes completar la partida con bots.

En entrenamiento el rival permanece quieto y las vidas son ilimitadas. Activa las cajas de colisión en las reglas o durante la pausa. En supervivencia cada rival tiene una vida y al vencerlo llega el siguiente. En las partidas cronometradas se priorizan las vidas restantes del equipo, después el menor daño acumulado con una bonificación por KO.

![Combate](docs/combate.jpg)

## Ocho luchadores y catorce arenas

![Selección de personajes](docs/luchadores.jpg)

| Luchador | Especial | Cómo aprovecharlo |
| --- | --- | --- |
| Marea, el tiburón | Ola rompiente | Empieza el ataque a media distancia. La ola se extiende durante los fotogramas activos y golpea una vez por rival. |
| Nube, la coneja | Patada lunar | Ataca desde debajo del rival para elevarlo y seguirlo en el aire. |
| Roca, el rinoceronte | Carga blindada | Aprovecha el arco dorado de la preparación para bloquear ataques ligeros. Los fuertes y especiales interrumpen la carga. |

![Selección de arenas](docs/arenas.jpg)

**Escenario aleatorio** sortea una de las catorce arenas al iniciar cada partida o revancha. El nombre aparece durante la cuenta atrás. Elige una miniatura para volver a la selección manual. Arcade mantiene el escenario de cada nivel.

**Atlántida** combina dos balcones de coral y una plataforma superior que recorre el centro. **Santuario Sakura** permite subir por los dos laterales y deja el centro abierto. **Gruta de amatista** tiene dos plataformas apiladas en el centro y dos salientes bajos para volver desde los bordes. En **Regata aérea** las tres plataformas elevadas se desplazan a distintas alturas. La variante competitiva mantiene todas las superficies fijas.

## Modos y potenciadores

![Nueve modos de juego](docs/modos.jpg)

### Arcade

Desde **Jugar → Arcade** elige a tu luchador y pulsa **Ver niveles**. Cada personaje tiene su propio progreso local. Selecciona una tarjeta disponible para iniciar el duelo. El siguiente combate se desbloquea al ganar. Puedes reintentar un nivel, repetir uno anterior o volver a la campaña después de cerrar el juego. La dificultad sube con el nivel. Los duelos usan la última configuración de potenciadores y de plataformas.

![Ruta de ocho duelos](docs/arcade.jpg)

Dispones de tres vidas nuevas en cada nivel. Chispa, Pincho y Nube empiezan con una vida. Marea, Pluma, Rayo y Bruno tienen dos. El duelo final enfrenta a tu luchador con Roca en el Castillo flotante, con tres vidas cada uno. Si eliges a un personaje que también aparece en la ruta tendrás un duelo contra el mismo personaje.

### Supervivencia

En **Jugar → Supervivencia** selecciona las vidas, los potenciadores, el luchador y la arena. Los otros siete luchadores se turnan de uno en uno. Cada rival tiene una vida. Empiezas en el nivel 1. Cada KO acreditado suma un nivel y tras una breve pausa aparece el siguiente enemigo. Si el rival cae sin que lo hayas golpeado, se repite el enfrentamiento en el mismo nivel. Conservas tu daño y vidas entre rivales. Al agotar tus vidas se guarda el récord de eliminaciones de tu dispositivo.

![Supervivencia tras el primer KO](docs/supervivencia.jpg)

En ambos modos la IA mejora la precisión, el tiempo de reacción y las decisiones de ataque y esquiva. La progresión tiene rendimientos decrecientes. No se modifican los atributos de los luchadores. La ruta se configura en `src/content/campaign.ts` y la curva de la IA en `src/engine/ai/index.ts`.

### Otras variantes

Ajusta el número de participantes humanos para completar las plazas restantes con bots.

- **Rey de la colina**. Acumula 20 segundos en el tramo iluminado del suelo central. El tiempo solo suma cuando estás en el suelo y eres el único ocupante. Conservas el progreso al reaparecer.
- **Carrera de KO**. El primero que logra 5 eliminaciones gana. Las vidas son ilimitadas. Las caídas sin atacante no dan puntos. Si varios alcanzan la meta a la vez, se sigue jugando hasta que haya un líder único.
- **Muerte súbita**. Todos empiezan con una sola vida y 150 % de daño. Gana el último en pie.

![Zona central y potenciador en juego](docs/colina.jpg)

Los potenciadores se recogen por contacto. El primero aparece en el centro a los 4 segundos de simulación. Los siguientes salen cada 11 segundos, alternando centro, izquierda y derecha. Cada objeto desaparece tras 9 segundos si nadie lo recoge. Sobre el retrato se indica el tiempo restante de los efectos activos. Se pierden al caer fuera de la arena.

| Potenciador | Efecto |
| --- | --- |
| Cura | Resta 35 puntos de daño sin bajar de cero |
| Escudo | Bloquea el siguiente impacto durante 10 s |
| Turbo | Aumenta la velocidad de desplazamiento un 35 % durante 8 s |
| Furia | Aumenta el daño infligido un 35 % durante 8 s |

Puedes desactivarlos en las reglas. Se excluyen automáticamente en la variante competitiva y en Muerte súbita. La lógica está en `src/engine/simulation/arcade.ts` y los iconos en `public/assets/effects`.

## Controles

| Acción | Teclado 1 | Teclado 2 | Mando estándar |
| --- | --- | --- | --- |
| Mover y dirigir | W A S D | Flechas | Stick izquierdo o cruceta |
| Saltar | Espacio | Intro | A |
| Ligero | J | 1 o Num 1 | X |
| Fuerte | K | 2 o Num 2 | Y |
| Especial | L | 3 o Num 3 | B |
| Esquivar | I | 5 o Num 5 | RB |
| Recuperación | U | 4 o Num 4 | LB |
| Pausa | Esc | Esc | Start |

- Pulsa abajo para atravesar una plataforma secundaria. En el aire, abajo acelera la caída. El salto admite una segunda pulsación y una tercera activa la recuperación. El punto blanco indica el salto restante y el dorado indica la recuperación.
- Combina dirección y ataque, o pulsa ligero varias veces para encadenar la serie de tres golpes. La esquiva tiene recarga. Atacar cancela la protección tras reaparecer.
- En los menús, usa flechas o WASD para moverte, Intro o Espacio para aceptar y Esc para volver, o cruceta, A y B. Pulsa un botón del mando para que el navegador lo exponga. En **Ajustes → Dispositivos** puedes fijar cada puesto. Auto reparte los mandos disponibles y los teclados. Con tres o cuatro personas, conecta mandos adicionales o asigna el control táctil. El orden de los índices depende del navegador. Si dos dispositivos se intercambian al reconectar, revisa las asignaciones.
- En un portátil, el teclado 2 admite los números de la fila superior mientras no se asignen a otra acción. Pulsa Esc durante el combate para consultar los controles. En **Ajustes → Mando** o **Teclado**, elige una acción y pulsa el nuevo botón. Si ya estaba asignado se intercambian las acciones. Esc cancela la captura. Con Steam Input utiliza una configuración de mando estándar. Para el navegador la salida debe ser un gamepad.
- En táctil, arrastra el joystick izquierdo y combina varios botones con la derecha. De izquierda a derecha, la fila superior permite recuperar, esquivar y lanzar el especial. La inferior activa fuerte, ligero y salto. Puedes intercambiar posiciones, ajustar tamaño, opacidad y márgenes. El control táctil se oculta al usar el mando.
- El engranaje permite reducir resolución, partículas y sacudida. Zustand guarda ajustes y estadísticas de participantes humanos por ID en localStorage bajo `wild-prefs-v1`. El entrenamiento queda fuera del historial.

## Estructura y extensión

- React, Zustand y Motion controlan las pantallas. El componente Fight monta PixiJS y mantiene el HUD fuera de la reconciliación por fotograma. Howler reproduce efectos WAV sintetizados con `scripts/sfx.py`.
- `src/engine/simulation` expone `new Game(rules)` y `game.step(masks)`. Cada paso representa 1/60 s. El adaptador de render acumula tiempo, limita la recuperación tras una pausa larga e interpola las posiciones. El motor recibe una máscara por jugador y usa una semilla reproducible para los bots. Para reproducir una partida conserva reglas, semilla inicial, versión de contenido y entradas de cada paso. Este límite permite incorporar transporte de entradas en el futuro. No hay servidores ni sincronización online.
- `engine/input/actions.ts` define los bits de dirección y acción. `engine/input/index.ts` lee los dispositivos. La simulación detecta flancos, retiene pulsaciones breves y controla la preparación, actividad y recuperación. `engine/physics` cruza la altura superior de cada superficie desde arriba. `engine/combat` calcula cajas rectangulares en coordenadas del mundo sin consultar las imágenes.
- Para un **luchador**, copia un archivo de `src/content/fighters`, asigna un ID único estable y registra el módulo al final de su índice. Ajusta peso, velocidad, aceleración, salto, potencia, alcance, recuperación y tamaño. Mantén el orden del catálogo para preservar selecciones locales. Añade el retrato PNG y el atlas WebP con el ID como nombre a `public/assets/fighters`.
- Para un **atlas**, usa 8 columnas y 18 filas de celdas RGBA de 160 × 160 px. Centra los pies en (80,160). El índice empieza en cero y avanza por filas. Las secuencias en `engine/animation` seleccionan celdas y comparten poses de transición. `scripts/atlas.py` requiere Pillow y admite originales magenta con una silueta conexa por celda. Por ejemplo, `python3 scripts/atlas.py originales lince:base:movimiento:combate` busca archivos `exec-base*.png`, `exec-movimiento*.png` y `exec-combate*.png` de 4×4, 8×8 y 8×8. Revisa las agrupaciones antes de incorporar el resultado. Los atlas procesados ya están incluidos.
- Para un **ataque**, edita `content/attacks` o la propiedad `special` del luchador. Los campos wind, active y lag están en pasos. El intervalo activo empieza en wind y termina antes de wind + active. Cada objetivo recibe como máximo un golpe por ataque. Configura alcance, impulso horizontal, impulso vertical, área radial y efecto. Para otras geometrías amplía hit en `engine/combat` y comprueba el resultado en entrenamiento. Las cajas de daño son rojas y las vulnerables verdes. El efecto se dibuja en `engine/rendering/special.ts`.
- Para una **arena**, añade a `src/content/arenas` una entrada con ID, nombre, ancho de base, margen de eliminación y plataformas auxiliares [centro X, altura Y, ancho, desplazamiento opcional]. El mundo de referencia mide 1280 × 720 con Y positiva hacia abajo. La base está en Y=540. El constructor calcula cuatro posiciones iniciales y el zoom. Añade fondo WebP y superficie PNG con borde superior plano y fondo transparente en `public/assets/arenas`. El fondo se mueve a menor velocidad que las plataformas.
- `npm run catalog` comprueba rutas, dimensiones y transparencia de los atlas y genera `public/assets/catalog.json` con recursos, ancla, rectángulos y secuencias. También se ejecuta antes del build.

## Verificación y despliegue

```sh
npm run lint
npm test
npm run balance
npm run build
npx playwright install chromium
npm run e2e
npm run preview
```

Vitest cubre las 896 combinaciones ordenadas de luchadores y mapas, regresos desde ambos bordes, golpes, esquiva, IA y reglas. El ensayo de equilibrio enfrenta a cada personaje con los otros siete en catorce mapas, ambos lados y cinco semillas. Imprime victorias, partidas y finales por tiempo por luchador. No equivale a partidas entre personas. Playwright usa la compilación de producción en el puerto 4197 y mide la cadencia de requestAnimationFrame en Chromium sin interfaz. Los mandos se simulan sobre la API del navegador.

Publica el contenido de `dist/` en la raíz de un origen HTTPS. El repositorio conserva el flujo de GitHub Pages y el CNAME existentes. Para instalar, abre el sitio desde el navegador y elige su opción de instalación o añadir a inicio. Espera a que termine la primera carga con red. El service worker guarda los archivos del juego, incluidas fuentes y sonido. El cliente solicita activar las actualizaciones en el menú principal. El servidor de desarrollo no genera la PWA.

## Alcance de las pruebas

La validación local se realizó en Chromium. Quedan por probar Steam Deck, Steam Input real, mandos físicos, TV, navegadores móviles y dispositivos de baja potencia. Los atlas tienen 144 poses por luchador, con reutilización de algunas poses entre secuencias y variaciones de escala o detalle entre dibujos. La portada anima la ilustración por conjunto y las partículas. El control táctil usa posiciones intercambiables en dos filas. El paralaje separa el fondo ilustrado del plano de combate.


## Analítica anónima

Analítica de uso: AlonApi contabiliza aperturas y acciones de juego, navegador y tipo de dispositivo de forma agregada. No utiliza cookies de analítica ni guarda IP, User-Agent completo ni identificadores personales. Respeta las preferencias DNT y GPC. Se envían únicamente eventos y valores numéricos de juego al API central, sin credenciales ni datos de cuenta. Solo en el dominio HTTPS de producción; errores de red nunca bloquean la partida. No se estiman visitantes únicos.
