# Operación Bellota

Arcade lateral para uno o dos jugadores. Paco Bellota y María Cereza recorren once zonas de Extremadura. Cada mundo tiene diez misiones. Las nueve primeras terminan con un minijefe y la décima con el jefe del mundo. Al completar una misión se desbloquea la siguiente. Supervivencia tiene su propio récord.

## Ejecución

Usa Node 24 y npm. Ejecuta `npm ci` y `npm run dev`. Para probar la versión instalable ejecuta `npm run build` y después `npm run preview`. La PWA almacena sus recursos durante la primera visita. Una versión nueva espera al cierre de las pestañas de la anterior. Los datos se guardan por origen bajo la clave localStorage `bellota`.

## Jugar

| Acción | J1 | J2 | Mando estándar |
|---|---|---|---|
| Mover y apuntar | WASD | Flechas | Stick izquierdo o cruceta |
| Saltar | Espacio | Num 0 | A |
| Disparar | J | Num 1 | X |
| Pulso | K | Num 2 | B |
| Pausa | Escape | Escape | Start |

En menú usa flechas, Intro y Escape, o cruceta, A y B. En Steam Deck usa la distribución de mando estándar. Para dos jugadores sin teclado numérico, reasigna J2 en Ajustes. El primer mando controla J1. La pantalla táctil controla J1.

Mantén abajo para agacharte o bajar de una plataforma. Combina arriba con el desplazamiento para disparar en diagonal. Rompe las cajas, acércate a los vecinos y usa el pulso en las marcas de interrogación. Recoge un vehículo para entrar automáticamente. En helicóptero sube con salto y baja con abajo. Sigue las balizas azules de cada misión: al alcanzar su posición se activa el objetivo y aparece el siguiente. Las habitaciones incluyen escaleras, puentes, galerías, descensos y regresos de corta distancia. Completa los objetivos del tramo para abrir la puerta; se guarda un punto de control y aparecen suministros. Acaba con el guardián y avanza hasta el extremo derecho. En supervivencia recoge las provisiones entre oleadas. Cada quinta oleada incluye un jefe.

Ambos protagonistas usan la Bellotera con munición ilimitada. Cada disparo requiere pulsar y soltar Fuego (teclado, táctil o mando), salvo con el potenciador de cadencia. El pulso de la misma carabina se recarga cada 2,5 segundos. Los potenciadores duran 12 segundos por jugador. Se pueden combinar y recoger de nuevo para renovar el tiempo. La bota aumenta un 35 % la velocidad, las flechas elevan el salto, el rayo duplica la cadencia y permite mantener pulsado el disparo y el puño duplica el daño.

## Contenido

- En `src/catalog.ts`, cada fila de campaña tiene nombre, secuencia de enemigos y alturas. Cada símbolo corresponde a 160 píxeles desde x=260. Un punto deja espacio libre y las mayúsculas crean veteranos. Sigue el orden de `kinds` para los índices de IA. La altura 0 omite la plataforma y 1–4 suben en pasos de 30 píxeles.
- `src/routes.ts` combina doce trazados de salas validadas, con tres salas por misión, objetivos regionales y algunas rutas reflejadas. Cada misión tiene una combinación diferente; los objetivos y las colisiones comparten coordenadas.
- Las 33 misiones originales se conservan en los puestos 1, 5 y 10 de cada mundo. `src/progress.ts` convierte las partidas antiguas y registra por separado el acceso y las victorias. Los niveles nuevos anteriores al punto alcanzado quedan disponibles sin contar como superados.
- En `src/itineraries.ts` cada mundo tiene siete rutas adicionales. Los tres dígitos de cada ficha eligen vehículo, panorámica local y ambiente (normal, atardecer, lluvia o noche). Cada letra de la ruta elige seis tramos de terreno, patrullas y tiradores. La letra suelta elige el minijefe y el texto restante es el título. Para crear otro bloque, añade seis símbolos a cada tabla de terreno, patrullas y formaciones. Los dígitos de patrulla se traducen con la lista local del mundo. Los 33 fondos se comparten dentro de sus respectivos mundos.
- Las misiones 81–110 recorren Las Hurdes, Plasencia y La Siberia. Las tres zonas están disponibles directamente en Supervivencia. En frontier.png las primeras 54 celdas contienen seis poses por enemigo y las nueve siguientes corresponden al decorado.
- `src/ai.ts` contiene las estadísticas y la preparación, desplazamiento y ataque de cada tipo. En public/moves.png hay seis poses consecutivas por tipo en orden de lectura, con los jefes al final. Las celdas son de 128 × 128, ocho por fila, con el apoyo a 124 px. Los índices globales de render.ts comienzan en 0 para atlas, 56 para moves, 192 para decor, 208 para powers, 232 para heroes y 264 para frontier. Actualiza esos desplazamientos al ampliar un atlas.
- Ajusta la carabina en carbine de src/catalog.ts y los potenciadores en src/boosts.ts. El efecto se aplica en physics.ts y combat.ts. Los personajes llevan el arma integrada en heroes.png y powers.png.
- La simulación se ejecuta a 60 pasos por segundo. La zona lógica mide 480 × 270. PixiJS ajusta el lienzo hasta 1920 × 1080 según la pantalla, con un máximo de 960 × 540 en bajo consumo. Los efectos y ambiente se sintetizan en audio.ts.

## Comprobaciones

Ejecuta `npm run lint`, `npm test` y `npm run build`. Las pruebas de Vitest recorren físicamente los objetivos de las 110 misiones mediante entradas simuladas y prueban por separado los guardianes y el combate de los dos personajes en dificultad normal. Cubren disparos, cooperativo básico, oleadas y límites de entidades. No miden la calidad artística, todas las posibles colisiones ni el rendimiento de la GPU.

Con Chromium de Playwright instalado y preview activo, ejecuta `npm run smoke` en otra terminal. Para un puerto distinto usa por ejemplo `URL=http://localhost:4217 npm run smoke`. La prueba usa teclado, Gamepad API simulado, eventos táctiles, cambio de tamaño, almacenamiento y desconexión. La cifra de FPS mide callbacks del navegador durante una muestra breve. Queda por validar en dispositivos físicos, incluida la vibración.

## Publicación

El flujo .github/workflows/pages.yml compila y publica dist a partir de master. En el repositorio de destino selecciona GitHub Actions en Settings → Pages y configura el dominio operacionbellota.alon.one. El CNAME del DNS debe apuntar al host de Pages de la cuenta que publique. Comprueba el certificado antes de activar HTTPS obligatorio. El proyecto espera servirse desde la raíz del dominio. El archivo public/CNAME se copia en dist. El flujo no modifica el DNS.


## Revisión de animaciones

En `src/animation.ts` cada fila de enemigos corresponde a seis pares de tamaño y desplazamiento horizontal. La dirección del personaje invierte el desplazamiento. Ajusta cada pose según el cuerpo, sin incluir el largo del arma o el fogonazo en el cálculo de la altura. La carrera avanza con la distancia recorrida y el salto usa la velocidad vertical. La función muzzle alinea los disparos con el cañón.

Con el servidor de desarrollo abierto y Playwright instalado, ejecuta `node review.mjs` en otra terminal. Si Vite usa otro puerto, establece `DEV_URL` con su URL. El script reúne los fotogramas de PixiJS en siete láminas `/tmp/review-*.png`. La marca azul señala el punto de apoyo. La lámina fire muestra la carabina en ambas direcciones. Las de stride y jump permiten comprobar la unión del torso con las piernas y las fases del salto normalizado a una altura común.
Con el servidor de desarrollo abierto y Playwright instalado, ejecuta `node review.mjs` en otra terminal. Si Vite usa otro puerto, establece `DEV_URL` con su URL. El script reúne los fotogramas de PixiJS en ocho láminas `/tmp/review-*.png`. La marca azul señala el punto de apoyo. Las láminas guns y heavy muestran las seis armas en ambas direcciones. Las de stride y jump permiten comprobar la unión del torso con las piernas y las fases del salto normalizado a una altura común.


## Analítica anónima

Analítica de uso: AlonApi contabiliza aperturas y acciones de juego, navegador y tipo de dispositivo de forma agregada. No utiliza cookies de analítica ni guarda IP, User-Agent completo ni identificadores personales. Respeta las preferencias DNT y GPC. Se envían únicamente eventos y valores numéricos de juego al API central, sin credenciales ni datos de cuenta. Solo en el dominio HTTPS de producción; errores de red nunca bloquean la partida. No se estiman visitantes únicos.

### Tiradores y refuerzos

En `src/barrage.ts` cada zona tiene un tirador con su proyectil, cadencia, velocidad y patrón de tiro. Cada misión usa una secuencia de formaciones que se repite por tramos de 160 px. La letra r añade un tirador de suelo, h aprovecha una plataforma, d crea una pareja y a deja un descanso. El motor añade centinelas, paracaidistas y refuerzos por la retaguardia en `src/game.ts`.

En `public/shooters.png` cada celda mide 128 × 128 px. Los pies se alinean a 124 px y la escala se conserva en las seis poses de cada personaje. Ajusta el centro del torso en `gunnerShift` de `src/animation.ts`. El atlas empieza en el índice 328 y agrupa seis poses por tirador, seguidas de la munición de cada zona y el paracaídas. Las pruebas de `src/barrage.test.ts` verifican los avisos, el fuego enemigo y la presencia simultánea de enemigos al avanzar disparando en dificultad normal.
