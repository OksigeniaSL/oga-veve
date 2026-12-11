# 0018 — La ortofoto por teselas: la isla entera, y bajada según se mira

Fecha: 2026-10-05
Estado: aceptado · completa los ADR 0006 y 0010

## Contexto

Enrique, volando de Los Rodeos a La Palma por la costa este (punto 166 de la
lista, captura `124-ortofoto-la-palma.png`): Santa Cruz y su volcán, con la
foto fina, «preciosos»; el resto de la isla, «verde plano y a bloques, como
estar jugando en Minecraft».

La ortofoto eran cuatro fotos de una pieza por escenario (`world/ortofoto.ts`):
seis kilómetros a dos metros por píxel, dieciocho a ocho, cincuenta y cuatro a
diecisiete y el mundo entero a ciento treinta y cuatro. La isla de enfrente
solo trae la de dieciocho; el resto de la isla sale del horizonte de casa. Y
una isla de cuarenta y siete kilómetros, vista desde ella misma, cae casi
entera en la de diecisiete.

Agrandar las fotos de una pieza no tiene arreglo: el detalle que hace falta a
mil pies sobre la costa, extendido a una isla, son cientos de megas por
escenario, y se bajarían enteros aunque se mirara una esquina.

## Decisión

**Teselas del mosaico web, a varios niveles, bajadas según se miran.**

- **Qué hay en el servidor** (`world/cobertura-de-teselas.ts`): las siete
  islas enteras hasta z15 —cuatro metros por píxel—, y z16 —dos— en los
  pasillos de llegada y salida de cada pista (veinte kilómetros por cada
  punta, tres a cada lado del eje) y a cuatro kilómetros de lo que la
  comandante señala por la ventanilla. De z14 a z16, tal cual las sirve el
  IGN; de z11 a z13, **promediadas aquí** desde las de z14, porque los niveles
  bajos del IGN son otro mosaico con otra exposición y dibujarían costuras de
  color entre niveles.
- **Qué se baja** (`world/teselas-de-ortofoto.ts`): una tesela se parte en sus
  hijas cuando se mira desde menos de `k` veces su lado, con `k` sacado de
  que un píxel de tesela no cubra más de 1,75 de pantalla. Lo que queda fuera
  del cuadro no se parte, y más allá de donde una tesela de z10 bastaría se
  deja la foto del horizonte. Medido: entre noventa y doscientas teselas por
  vista, un megabyte y pico.
- **Cómo se pinta**: textura virtual en pequeño. Una textura de capas de
  192 × 256 × 256 con sus mipmaps, y un índice con una celda por tesela de
  z16 del mundo que dice qué capa y qué nivel leer. El mismo trozo de
  sombreador va en las cuatro clases de malla de suelo —el mapa fino, las dos
  del horizonte y la isla de cada vecino—, cada una en su marco, y sustituye a
  la foto de una pieza donde hay tesela. Las fotos de una pieza se quedan
  como base: lo que se ve mientras llegan las teselas y sin red.
- **La foto de en medio no se baja** cuando hay teselas en el mundo de casa:
  pinta lo mismo peor, y son cuarenta y siete megas en la tarjeta.
- **No se versionan.** 17.137 teselas y 197 MB no van al repositorio: van al
  servidor de la web con el juego (`deploy-oga-veve.sh`), desde `data/teselas`
  —carpeta o enlace—, y se rehacen con `scripts/ortofoto-a-teselas.mjs`, que sí
  está versionado junto con la regla de qué se saca. El índice
  (`manifiesto.json`) viaja con ellas: sin índice el juego no pide ninguna.
- **El trabajador de servicio las guarda para siempre**: no se vuelven a pedir
  por detrás al usarlas ni se borran al estrenar versión. Si un día se rehacen
  con otro vuelo del IGN, van a otra carpeta.

## Lo que se descartó

- **Una malla por tesela, como calcomanía.** El suelo ya son cuatro mallas
  distintas, una de ellas con dos detalles según la distancia; una calcomanía
  tendría que seguir a la de debajo al milímetro o morderse con ella. El
  sombreador no tiene que seguir nada.
- **Pedir los niveles bajos al IGN.** Más fácil y con costuras de exposición
  de hasta un 47 % (ver `scripts/casar-exposicion.mjs`).
- **Teselas a toda resolución en todas partes.** z16 de las islas enteras
  serían unos quinientos megas en el servidor para detalle que solo se ve a
  mil pies, y a mil pies se está en un pasillo.

## Consecuencias

- El aula y el teléfono bajan lo que se mira, y lo ya visto no se vuelve a
  bajar. Medido en el banco del vuelo entero, de puesto a puesto: Los Rodeos →
  La Palma, 472 teselas y 6,2 MB; Gran Canaria → Lanzarote, 398 y 4,5 MB. Una
  vista suelta, entre uno y tres megas. A cambio deja de bajarse la foto de
  en medio, que eran entre medio y un megabyte por escenario.
- La tarjeta lleva unos veinte megas más que antes (la textura de capas menos
  la foto de en medio): medido, de 178 a 198 MB en La Palma y de 233 a 253 en
  Los Rodeos.
- **Paraguay va con su fuente**, Sentinel-2 cloudless de EOX (CC BY-NC-SA
  4.0), la misma de sus fotos de una pieza: el país entero a z11, los pasillos
  de las rutas a z12 y z13 y treinta kilómetros alrededor de cada campo a z14,
  que es el tope de un satélite de diez metros. 16.030 teselas, 168 MB. No
  hay ortofoto nacional abierta que se pueda alcanzar; el día que la haya,
  es otra fuente en el mismo guion.
- La geometría del horizonte no cambia: lo lejano sigue en la rejilla del
  relieve lejano de cada escenario. La de La Palma va a 760 metros por
  muestra, y eso también se ve; es otro arreglo (`segmentosLejos`).

## Enmienda H151 (03-12-2026): la isla con un tajo por el medio

Volando hacia La Palma al atardecer, la isla salía con los dos macizos a los
lados y en medio un corte de paredes verticales, con las luces de la ciudad
colgadas sobre el mar y el cielo detrás. Ya había pasado el 09-10 con la
cuenca de La Laguna, volando de Tenerife Sur a Tenerife Norte, cuatro días
después de que entraran las teselas, y se dio por una caché vieja porque en
un Chrome limpio no salía.

**Qué era.** El suelo de una isla vecina lo visten tres, cada uno cuando le
llega lo suyo: el grano con su foto, las teselas y el fundido con la foto del
horizonte de casa (`MundoVecino.fundir`). Cada uno envuelve el
`onBeforeCompile` que encuentra, y el fundido solo sabía no envolverse a sí
mismo. La foto del horizonte pesa megas y llega a menudo después de que las
teselas hayan vestido el suelo: entonces el fundido se ponía por fuera de unas
teselas que ya llevaban el fundido de antes dentro, y el sombreador salía con
`vDelVecino` y los uniformes del fundido declarados dos veces. No compilaba,
three no dibujaba nada con él, y el horizonte, que no se malla donde va el
mapa fino del vecino (`huecosDelHorizonte`), dejaba ver lo de detrás. Lo
encontró el banco `scripts/ver-la-isla-entera.mjs` con `OGA_TARDE`, que hace
llegar tarde una descarga, y las teselas puestas: sin ellas en la copia de
trabajo, que viven fuera de git, no salía nunca.

**Lo que se decidió.** Quien tenga que ir por debajo de las teselas envuelve
lo que hay debajo de ellas (`debajoDeLasTeselas`), y las teselas vuelven a
vestir por fuera en su siguiente paso. Y las dos inyecciones, la de las
teselas y la del fundido, no se repiten si ya están en el sombreador. La
llave del programa del fundido deja de ser una cadena escrita a mano y sale
de la de debajo, como la de las teselas.

**Lo que cuesta**: nada. Medido con la tarjeta del portátil desde los mismos
sitios y a la misma hora, con la foto del horizonte llegando veinte segundos
tarde:

| Vista | Antes | Después |
|---|---|---|
| La Palma desde el este, a 14 km y 250 m | 434.290 triángulos, 126 llamadas | 434.290 triángulos, 126 llamadas |
| La Palma de lejos, a 46 km y 150 m | 270.182 triángulos, 109 llamadas | 270.182 triángulos, 109 llamadas |
| Los Rodeos desde el mar, de noche | 726.631 triángulos, 144 llamadas | 726.631 triángulos, 144 llamadas |

Los triángulos ya se contaban antes: three mandaba la llamada con el programa
roto y la tarjeta no pintaba nada.

**Y el hueco, con la isla de verdad aunque no llegue su mapa fino.** Buscando
lo de arriba salió otra forma de dejar el hueco mal tapado: si la descarga del
relieve fino de un campo falla, el campo se montaba con el relieve inventado
de `generarHeightfield`, lomas puntiagudas en mitad de Tenerife. Ahora se saca
del relieve de su horizonte, que cubre ese cuadrado con el dato de verdad a
trescientos metros por muestra (`relieveDesdeElHorizonte` en
`world/relieve.ts`). Solo cuando el fino falla; en Los Rodeos visto desde
Tenerife Sur son 295.088 triángulos en vez de 292.248.

## Enmienda H249 (10-12-2026): la raya recta en el borde de una tesela

**Qué se veía.** En Asunción, a novecientos metros fuera del mapa fino y a
ciento veinte sobre el suelo, una raya recta y diagonal salía de la cola del
avión, con el lado de abajo más oscuro y más verde; sin teselas no estaba, y la
foto de Sentinel-2 no tiene costura ahí. En Tenerife Sur, en la misma toma, la
foto se volvía nítida de golpe a unos trescientos metros por delante.

**Qué era**, medido con la tarjeta del portátil, de uno en uno: la raya es el
borde entre dos filas de teselas z14 —la toma mira al suroeste y no al oeste,
y por eso una recta este-oeste sale en diagonal—. No es el nivel (z14 a los dos
lados), ni el mipmap, ni la sombra, ni otra malla. El índice de la tarjeta es
igual que el de la CPU, celda a celda, y la cadena de mipmaps de las dos capas,
nivel a nivel, es la que se hizo al bajarlas. Píxel a píxel, el sombreador lee
la capa, el sitio y el nivel que tocan. Lo que pasa es que desde cerca un texel
de Sentinel-2, de ocho metros y medio, ocupa decenas de píxeles, y lo que se ve
es el filtro bilineal entre texeles vecinos: suave dentro de una tesela, y en
el borde, nada, porque cada tesela es una capa y el filtro no pasa de una capa a
otra. La última fila de una tesela y la primera de la de al lado no se mezclan
nunca, y el paso entre las dos, que en la foto es el de dos filas cualesquiera,
sale como un escalón nítido a lo largo de los dos kilómetros del borde. Con el
PNOA pasa igual, más corto de lejos: el paso de nitidez de Tenerife Sur es el
borde de la capa de debajo del avión.

**Lo que se decidió.** El filtro, a través del borde: en la media fila de texel
junto a cada borde, el sombreador lee también la tesela de al lado —y la de la
esquina, si toca— y las mezcla como lo haría el bilineal si fueran una sola
textura (`teselaDeAlLado` en `GLSL_DE_LAS_TESELAS`). Lo que se descartó: guardar
cada tesela con un marco de un texel de sus vecinas, que es lo que hacen las
texturas virtuales grandes; obliga a rehacer las diecisiete mil teselas o a
componer el marco al subirlas, con las vecinas que aún no han llegado.

Medido sin tarjeta sobre ese borde, las 256 columnas: el filtro de antes daba
en el borde un escalón medio de 13 de 255 —36 en la peor columna— donde una
sola textura da 0,26, y la mezcla coincide con la de una sola textura.

**Lo que cuesta**: fuera de la franja, una comparación por fragmento; dentro,
una o tres lecturas más del índice y de la capa, en una franja de medio texel
—a lo lejos, menos de un píxel—. Ninguna textura ni tesela de más. Medido con
la Intel del portátil, el banco de rendimiento a ×1 en Tenerife Norte y en
Pettirossi, sin el arreglo y con él, alternando dos veces seguidas y con la
misma carga: la tarjeta tarda por cuadro 0,06 ms más de media en las diez
posturas, de −0,07 a +0,22 según la postura (en Tenerife Norte, de 1,85 a
1,97 ms en el puesto, de 2,24 a 2,46 en el aire, de 2,27 a 2,37 en crucero;
en Pettirossi, de 3,12 a 3,20 en el puesto y de 4,27 a 4,24 en crucero). Es
menos que lo que varían entre sí dos tiradas del mismo código, hasta 0,33.
