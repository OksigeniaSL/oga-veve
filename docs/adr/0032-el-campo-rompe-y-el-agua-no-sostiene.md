# 0032 — El campo rompe el tren, y el agua no sostiene

Fecha: 2026-11-19
Estado: aceptado · dos percances nuevos (`tren` y `agua`, en
`flight/percance.ts`), una pregunta nueva al mundo (`Terrain.esAgua`); cierra
lo que quedaba del #44

## Contexto

El #44 pedía que el suelo tuviera tipo, y lo gordo ya estaba: asfalto, hierba
y campo con su rodadura (`world/superficie.ts`), los percances de pasarse de
largo, aterrizar fuera y meterse en un edificio, el de tocar el monte volando
(`percanceAlTocar`) y el de tomar tierra sin tren. Quedaban dos cosas, y las
dos enseñaban al revés:

- **Rodar a ochenta por un campo no rompía nada.** El avión traqueteaba y
  frenaba más, pero salía del campo entero. Salirse de la pista a velocidad
  es justo lo que rompe aviones de verdad, y es la lección.
- **El agua era un suelo más.** `Terrain.sampleSurface` la pone a su cota para
  que el avión no se hunda hasta el fondo dibujado, y con eso el avión se
  posaba en el mar y rodaba por él. Tocarlo volando ya daba el percance de
  «fuera» con el dibujo de la hierba, que es contar otra historia; y llegar a
  él rodando desde la orilla no daba nada.

## Decisión

### El tren: lo que lo rompe es un golpe de abajo arriba

**No hay una cifra certificada de a qué velocidad se rompe un tren fuera de la
pista.** Se buscó. Lo que dice la certificación es lo contrario: el tren tiene
que aguantar rodar por «el terreno más áspero que quepa esperar en operación
normal» (CS-25.235 / 14 CFR 25.235; CS-23 pide lo mismo para las pistas sin
pavimentar), y la franja de una pista se allana para que un avión que se sale
la cruce «sin daños estructurales» (FAA AC 150/5300-13B, la RSA; su largo sale
de que nueve de cada diez salidas por el final van a setenta nudos o menos).
Un campo no es ni lo uno ni lo otro: ahí nadie promete nada. Eso es lo que ya
separaba `campo` de `hierba` y de la franja, y se mantiene.

Lo que sí es de verdad es **qué** rompe el tren: un golpe de abajo arriba más
fuerte del que aguanta, lo mismo que rompe una toma dura. Una rueda que avanza
a `v` y pilla un surco, una piedra o el borde de tierra blanda en la que se
hunde sube a `v` por lo empinado del bache, de golpe. Así que:

```
se rompe si  v · (PENDIENTE_DEL_CAMPO + |cuesta|)  >  limiteDeCaida
```

- `limiteDeCaida` es **el mismo número** que decide el golpe al tocar, el que
  pone el modelo de vuelo de cada peldaño (`FlightModel.limiteDeCaida`). No
  hay un listón nuevo por peldaño: hay uno, y crece con `crashTolerance` como
  ya crecía.
- `PENDIENTE_DEL_CAMPO = 0,3` **es la simplificación, y se dice como tal**. Es
  el bache corriente de un campo sin preparar, no el peor: para la rueda de
  morro de una avioneta, de unos dieciocho centímetros de radio, un escalón de
  centímetro y medio ya la hace subir con una pendiente de cuatro décimas; en
  tierra blanda la rueda se hunde y el escalón es de palmos.
- `cuesta` es la del terreno en el sentido de la marcha, medida a cuatro
  metros por delante y por detrás. Entrar desde la franja, que es llana, en una
  ladera es subir de golpe esa cuesta; y en una ladera los baches de cara a la
  subida son más empinados. Es la «pendiente» que pedía el issue, y es también
  una simplificación.
- Hacen falta **tres décimas de segundo seguidas** (`HASTA_EL_BACHE`): un campo
  tiene un surco cada pocos metros, y pisar el borde de una calle un fotograma
  no es rodar por el campo.

Lo que sale, sin cuesta:

| Peldaño | `limiteDeCaida` | Se rompe por encima de |
|---|---|---|
| Taguató Ruvichá | 6 m/s | 20 m/s — 72 km/h, 39 kt |
| Taguató | 11,6 m/s | 39 m/s — 139 km/h |
| Tukã | 20 m/s | 67 m/s — en una avioneta, eso es volar |
| Guyrami | — | nunca |

**Rodar a ochenta por un campo rompe el tren en el peldaño de arriba**, que es
lo que pedía el issue; al paso por la hierba de al lado de una calle, no.

### Guyrami: no se rompe, como no se rompe nada

En el modelo sencillo «ni pérdida ni choque: en este peldaño no se puede
perder» (final de `ArcadeFlightModel.step`), y el tren roto es un choque del
modelo. Ahí rodar por el campo traquetea, frena y suena, y si se queda parado
el tractor lo devuelve a la raya. Va con `sePuedeRomper: tier.model !==
"simple"`, y el helicóptero no entra: no rueda por el campo, se posa en él.

### El agua: la pregunta que le faltaba a la superficie

`Terrain.esAgua(x, z)` contesta con **lo mismo que decide la superficie**, para
que lo que se pisa como agua sea lo que se llama agua:

- **el mar y el río de casa**: el suelo, con su pavimento, por debajo de la
  lámina del mundo (`waterLevel`); fuera del mapa fino, solo donde el horizonte
  pinta agua (`esAguaDeCasa`);
- **los lagos**: el relieve mide su lámina como suelo a su cota, así que la
  cota no los distingue y se pregunta a su contorno (`world/lagos.ts`);
- **en el mundo de un vecino**, lo que diga su `Terrain`, con su lámina
  (`MundoVecino.agua`).

Tocarla con las ruedas es percance —`percanceEnElAgua`—, **del aire o rodando**,
porque va en cada paso con las ruedas en el suelo y no solo al tocar; y va antes
del veredicto de la toma, así que tocar el mar volando es el agua y no «fuera
de la pista». Nunca es agua la pista con su franja ni lo pavimentado, diga lo
que diga el mapa: va a treinta metros por muestra, y en las pistas que acaban
junto al mar la orilla interpolada no puede comerse la franja.

**En todos los peldaños**, como el resto de lo que se toca fuera de la pista:
en Guyrami tocar el campo volando ya era un percance (el de «fuera»), y el
agua lo era con el dibujo equivocado. Ahora lo es con el suyo.

El helicóptero, igual: no lleva flotadores. `flotadores` queda en la ficha para
el que los lleve —los del Tujuju son el #185— y **amerizar como lección es otro
encargo**. Los flotadores de emergencia de un helicóptero de mar no cuentan:
son para un amerizaje forzoso, que termina el vuelo igual.

### Lo que el mundo no sabe

Dónde hay agua lo sabe el mundo **por la cota, por los lagos y por lo que
dibuja aparte quien lo dibuja**, no por un contorno del mar ni de los ríos:

- un río que el relieve no talla por debajo de su lámina no es agua (los de
  casa —el Paraguay en Asunción, Concepción y Pilar, el Paraná en Guaraní,
  Ayolas y Encarnación— sí lo están);
- de lagos solo hay dos con contorno, el Ypacaraí y el embalse de Itaipú
  (`data/terrain/lagos.json`); cualquier otra laguna, estero, balsa, presa o
  gravera es tierra. Se ve en la fotografía y no tiene contorno: los de
  OpenStreetMap que hay en `data/cities/` no se dibujan ni se pisan (enmienda
  H177). Desde la enmienda H204, las del mapa fino tienen contorno, en
  `data/terrain/lagunas/`, y se dibujan y se pisan con él;
- el tajamar de Yvytu Rape se dibuja (`world/granja.ts`) y, desde la enmienda
  H177, la física lo sabe con el mismo borde con el que se dibuja;
- con la fotografía 3D puesta fuera del escenario, lo que se pisa allí es ella
  y no hay agua lejana (`ponerAguaLejana(null)`), como no hay superficie lejana.

### Cada percance, como los demás

Su dibujo, de frente como los otros y con la misma avioneta: el tren, ladeada
sobre unos lomos con la rueda escapándose; el agua, con el ala a ras de las
olas y la panza tapada por ellas. Su frase en `es-PY` y en `en`
(`percance.tren`, `percance.agua`), y el mismo botón y la misma red de volver
solo. No se dramatiza: se ve la consecuencia y se vuelve a intentar.

## Consecuencias

- Las reglas se prueban sin navegador en `flight/tren-y-agua.test.ts`, y con
  los mapas de verdad: la franja de las ocho pistas de Canarias no es agua, el
  mar existe en todas, la explanada de Garachico donde se posa el Super Puma
  no es agua y el Ypacaraí sí.
- El banco `scripts/verificar-tren-y-agua.mjs` lo mira con el juego entero: el
  tren en Taguató Ruvichá y en Guyrami, la pista, la franja y la hierba de
  Yvytu Rape, y el agua del aire y sin venir de él.
- Si un día se quiere un campo que rompa según su terreno —un rastrojo no es
  un pedregal—, el sitio es `PENDIENTE_DEL_CAMPO`, que hoy es uno para todo.

## Enmienda H35b (19-11-2026): los árboles se tocan

### Contexto

El despegue de pista corta (ADR 0027, enmienda H35a) pone tres filas de
lapachos de quince metros a ciento veinte del final de Yvytu Rape, y la
lección entera es pasarlos por encima. Pasar por debajo de las copas se
contaba —«justo», y otra vez— pero **el avión las atravesaba**. Y no solo
esas: ningún árbol del juego se tocaba. Un monte que se atraviesa enseña que
los árboles del final de la pista dan igual, que es lo contrario de lo que
cuenta toda tabla de despegue, cuyo obstáculo de cincuenta pies es
precisamente una fila de árboles.

### Decisión

**Meterse en un árbol con velocidad es un percance, `arbol`**, con su dibujo
—un árbol de copa redonda con la avioneta de frente metida en ella y unas
hojas cayendo—, su frase (`percance.arbol`, en `es-PY` y en `en`) y el mismo
botón y la misma red de volver solo que los demás. En un ejercicio, como todo
percance, lo cuenta el «otra vez» del ejercicio.

**Qué árboles: todos los que se dibujan.** Los de la vegetación del mundo
(`world/vegetation.ts`, hasta siete mil por escenario), los de la granja de
Yvytu Rape (`world/granja.ts`) y los del monte de la pista corta. Se apuntan
al plantarlos en una `Arboleda` (`world/arboleda.ts`) y la forma que se toca es
**la que se dibuja**: el octaedro achatado de la copa, girado como el dibujo, y
el tronco, en los de la vegetación y el monte; la bola principal de la copa, en
los de la granja. Si la forma fuera mayor que el dibujo, el avión chocaría con
el aire; si fuera menor, se vería pasar por dentro.

**Por qué todos y no solo los del ejercicio: porque sale barato de verdad.**
Medido en `arboleda.test.ts` con la vegetación entera de Yvytu Rape (siete mil
árboles): montar la rejilla con la vegetación, 54 ms una vez por partida; una
pregunta a la altura de las copas, 0,15 µs. El juego hace unas seis por paso
—las ruedas a lo largo del camino del paso y las dos puntas del ala—, así que
el coste por fotograma es de un microsegundo, una diezmilésima de los 16,7 ms
de un fotograma; aunque una tablet de gama media sea diez veces más lenta, es
ruido. Y en vuelo es menos: cada celda de treinta y dos metros sabe lo alto que
llega lo más alto que tiene, y por encima de eso la pregunta acaba en la
primera comparación. Sin reservar memoria al preguntar.

**Qué se mira del avión**: las ruedas a lo largo del camino del paso —lo
primero que llega a las copas al pasar por encima de un monte; y con el paso
largo de la pestaña de fondo, una copa se cruzaría entera entre dos puntos— y
las dos puntas del ala donde ha llegado, que es lo que engancha un árbol al
virar bajo. **Arrimarse despacio no es un choque**: por debajo de `ROCE`, cinco
metros por segundo, como en un edificio.

### Por peldaños: lo que se gradúa es cuánta copa se perdona

**Meterse en un árbol es percance en los cuatro peldaños**, como meterse en un
edificio, tocar el campo volando o tocar el agua: el árbol existe en todos.
Lo que crece con el peldaño es **cuánta piel de copa se perdona**
(`holguraDeLaCopa`), con `crashTolerance`, como crece lo que aguanta el tren al
tocar:

| Peldaño | `crashTolerance` | Se perdona de la copa |
|---|---|---|
| Taguató Ruvichá | 0 | nada: tocar la copa que se ve es tocar el árbol |
| Taguató | 0,4 | 80 cm |
| Tukã | 1 | 2 m |
| Guyrami | 1 | 2 m |

Los dos metros (`ROZAR_LA_COPA`) son la simplificación, y se dice como tal: lo
de fuera de una copa son hojas y ramitas, y una avioneta que las barre con las
ruedas puede volver a casa con hojas en el tren —pasa, y sale en los informes
como lo que estuvo a punto de ser un accidente—; de ahí para dentro están las
ramas que paran un avión. No hay una cifra de cuánta copa aguanta un tren, y
la que se pone es la piel de un lapacho de quince metros, que tiene cuatro de
semialto. **Y nunca más de dos quintos de la copa** (`PIEL`, en
`world/arboleda.ts`): con los dos metros enteros, los árboles pequeños de la
granja —un naranjo, un karanday, con menos de dos metros de semialto— se
quedaban sin copa que tocar, y en Guyrami el banco voló a través de uno. En un
naranjo de cuatro metros no hay dos de hojas que barrer. El tronco no se
perdona en ningún peldaño.

En Guyrami no hay ejercicio de pista corta (empieza en Tukã), así que ahí solo
cuentan los árboles del mundo, que la vegetación ya aparta de la franja, de las
calles y de las superficies de aproximación.

### Consecuencias

- `world/arboleda.test.ts`: que la copa del monte llega justo a sus quince
  metros y ahí se toca; que las seis puntas de cada copa de la vegetación, justo
  por dentro, se tocan, y la de arriba, justo por fuera, no; que se apuntan
  tantos como se dibujan; la holgura de cada peldaño; y lo que cuesta.
- `scripts/verificar-arboles.mjs`: volar contra un árbol del mundo, fuera de
  todo ejercicio, en Yvytu Rape (Taguató Ruvichá y Guyrami) y en Los Rodeos, da
  el percance con su dibujo, su frase donde se lee y su botón.
- `world/arboles-de-la-senda.test.ts`: con el relieve de verdad de seis
  campos —Yvytu Rape, Los Rodeos, Silvio Pettirossi, La Palma, Gran Canaria y
  Encarnación—, ningún árbol de los que se tocan asoma por la senda de tres
  grados ni diez metros por debajo de ella, ni por una subida del 4 % desde
  los treinta y cinco pies, en las dos cabeceras, hasta tres kilómetros y con
  las puntas de un ala de doce metros. Es lo que asegura que un vuelo
  corriente no acabe en un árbol por pasar cerca de los que bordean la pista.
- `scripts/ver-la-pista-corta.mjs` vuela además el caso de quedarse bajo, por
  debajo de las copas: da el percance del árbol, a 84 nudos y nueve metros por
  debajo de la cima, en Taguató Ruvichá y en Tukã (ADR 0027, enmienda H35b).
- Por debajo de `ROCE` el avión todavía pasa por dentro de un árbol, despacio.
  Rodar al paso contra un tronco no se para como contra un hangar; si un día
  hace falta, el sitio es el mismo que el de los edificios en Guyrami.

## Enmienda H43 (20-11-2026): la franja que pisaba asfalto era del banco

### Lo que se vio

En la ronda de la tanda 19, `verificar-tren-y-agua.mjs` dio 8 de 9. Falló «ni
por su franja, que es campo allanado»: sin percance, a 25,2 m/s como mucho y
en el suelo todo el rato, pero **pisando asfalto**. En la tanda 18, 9 de 9.

### La causa: se leía el suelo antes de que el juego lo mirase

El juego decide de qué está hecho el suelo al principio de cada paso
(`sueloEn` en `update`), y `colocar` no lo vuelve a mirar. Cada prueba posa
el avión parado en la pista, lo coloca en su sitio y espera cuarenta
milisegundos partidos por el reloj —diez, con el juego por cuatro— antes de
la primera lectura. Si en esos diez milisegundos no ha corrido ningún
fotograma, lo que se lee es lo de la pista de antes: asfalto.

No es una sospecha. En la ronda de la tanda 18, la que pasó, salieron dos
lecturas imposibles: «pisaba asfalto» rompiendo el tren en el campo, a ciento
cincuenta metros del eje, y «pisaba asfalto» metido en el mar a nueve
kilómetros y tres cuartos de la pista. Pasaron porque esas dos pruebas no
miran el suelo; la de la franja sí lo mira, y en la tanda 19 le tocó a ella.
El juego no ha cambiado aquí: ni la franja, ni el asfalto con sus márgenes,
ni la regla del tren.

### Lo cambiado

El banco toma el suelo de la primera lectura con el reloj del juego ya en
marcha desde que se colocó, que es cuando ya ha corrido un paso entero con el
avión en su sitio, y apunta todo lo que se pisa (`pisadas`). Si lo de antes
del primer paso era otra cosa, lo dice.

### Volado

Dos veces, **9 de 9** las dos. La franja, 49 de 49 lecturas en campo en la
primera y 59 de 59 en la segunda; la pista, todo asfalto; el campo, campo
hasta romper el tren a los 0,3 s. Ninguna de las catorce pruebas leyó otra
cosa antes del primer paso, así que el fallo no se volvió a dar: lo que dice
que era este es lo leído en la tanda 18.

## Enmienda H177 (06-12-2026): el tajamar es agua, y el resto del agua que se ve está en la foto

### Lo que pasaba

El tajamar de Yvytu Rape se dibujaba y la física no lo sabía. Es una lámina
de veinticuatro metros de radio en el bajo del potrero, más chica que una
muestra del mapa de alturas, así que la cota no la distingue, y no es uno de
los dos lagos con contorno. Quien se posaba en él rodaba sobre el agua.

### Lo cambiado

**El borde del agua es uno solo.** `bordeDelTajamar`, en `world/granja.ts`,
da el polígono de dieciocho lados del que sale la lámina dibujada, y del
mismo borde sale `Granja.aguaEn(x, z)`: la cota del agua dentro, `null`
fuera. No hay un contorno copiado para la física, así que retocar el dibujo
mueve también el agua que se pisa.

**El terreno lo pregunta** con `Terrain.ponerAguaDibujada`, que es la misma
forma que ya tenían el agua y la superficie lejanas. Dentro del borde,
`esAgua` dice agua y `sampleSurface` pone el suelo a la cota de la lámina,
como hace con el mar: el que lleve flotadores flota en ella. Solo dentro del
mapa fino; la granja de un vecino se lo dice a su propio terreno, en sus
coordenadas.

**Fuera del borde no cambia nada.** Con el relieve de verdad, en una rejilla
de cuarenta metros sobre los doce kilómetros del mapa fino, los noventa mil
puntos de fuera del tajamar dan el mismo `esAgua` y la misma `sampleSurface`
con la granja puesta que sin ella (`flight/tren-y-agua.test.ts`).

**Se nota como el resto del agua**: es campo, no pista ni pavimento, así que
posarse en él sin flotadores es `percanceEnElAgua`, con el dibujo y la frase
de siempre. No hay nada nuevo que grabar.

### Lo que se ve y la física no sabe

Lo único que el mundo dibujaba como agua sin que la física lo supiera era el
tajamar. El resto está en la fotografía: lagunas, balsas, presas, graveras y
esteros que se ven como píxeles y no salen de ningún contorno. En
`data/cities/` hay polígonos de agua de OpenStreetMap, horneados con la
ciudad, pero **no se dibujan**: `cargarCiudad` no los lee. Medidos contra lo
que la física ya sabe, en el mapa fino:

| Escenario | Contornos cerrados | Superficie | Ya agua para la física |
|---|---|---|---|
| Silvio Pettirossi | 32 | 245 ha | 0 % |
| Guaraní | 10 | 124 ha | 0 % |
| Concepción | 11 | 2.197 ha | 1 % |
| Ayolas | 5 | 1.025 ha | 36 % |
| Pilar | 14 | 458 ha | 60 % |
| Encarnación | 1 | 383 ha | 88 % |
| Barajas | 30 | 142 ha | 0 % |
| Gran Canaria | 6 | 248 ha | 0 % |
| Cuatro Vientos | 6 | 60 ha | 0 % |
| La Gomera | 7 | 57 ha | 0 % |

Los ríos grandes, que el relieve sí talla, entran en esos ficheros como
relaciones de OpenStreetMap, y `osm-a-ciudad.mjs` guarda cada vía de la
relación por separado: trozos abiertos, sin juntar en anillos y sin restar
las islas. Y solo guarda lo que pasa de dos hectáreas. Así que esos
polígonos no sirven tal cual, y darlos por agua sin dibujarlos cambiaría un
desajuste por el contrario: agua que no se ve, en una laguna que la foto,
de otra estación, enseña seca.

### Lo que haría falta

Que cada laguna entre como entraron el Ypacaraí e Itaipú: con contorno en un
fichero de agua, y que de ese contorno salgan a la vez la lámina que se
dibuja y `esAgua`. La extracción, por escenario y en la caja del mapa fino,
es una consulta a Overpass de `natural=water` y `waterway=riverbank`, vías y
relaciones, más `landuse=reservoir` y `landuse=basin`, con `out geom`;
después, juntar los miembros `outer` de cada relación en anillos, restar los
`inner`, simplificar a quince metros, quedarse con lo que pase de media
hectárea y medir la cota de cada lámina en el relieve. Pesaría de treinta a
ciento cincuenta kilobytes en los escenarios con río y decenas en el resto,
y es una consulta de agua sola: minutos por escenario, una o dos horas para
los diecinueve en segundo plano, nunca dos del mismo a la vez. La licencia
es la ODbL de OpenStreetMap, ya anotada en `CREDITOS.md`. No se ha lanzado.

### Volado

`scripts/verificar-el-tajamar.mjs`, a tiempo real y con la Intel, dos
veces, **6 de 6** las dos. En Taguató Ruvichá y en Guyrami, posarse en el
tajamar viniendo del aire da el percance del agua, tocando entre uno y siete
metros del centro; estar en él sin venir del aire, también; y el potrero de
al lado, pasada la orilla, es campo y rodar despacio por él no da nada. La
foto de la final enseña el avión llegando a la lámina con su orilla de
barro, y la del percance, el avión metido en ella detrás del dibujo.

Y lo de siempre no va a peor: `verificar-vuelo-entero.mjs tenerife-norte
guyrami 3 jaz-20`, 67 de 67.

## Enmienda H204 (08-12-2026): las lagunas, balsas y embalses son agua

### Lo que pasaba

Lo que dejó escrito la enmienda H177: las lagunas, balsas, presas y esteros
se veían en la fotografía y la física no los sabía, y posarse en uno era
aterrizar en un potrero. Los polígonos de agua de `data/cities/` estaban
rotos (las vías de cada relación por separado, sin anillos ni islas) y no se
dibujaban.

### Lo cambiado

**Un extractor hermano del de los lagos.** `scripts/lagunas-de-osm.mjs` pide
a Overpass, en la caja del mapa fino de cada escenario, `natural=water`,
`waterway=riverbank`, `landuse=reservoir` y `landuse=basin`, vías y
relaciones con `out geom`. Cose los `outer` de cada relación en anillos y
resta los `inner` con lo mismo que usan los lagos, que pasa de
`relieve-fino.mjs` a `osm-comun.mjs` (comprobado: las mismas salidas sobre
los anillos de `lagos.json`). Simplifica a quince metros, recorta al mapa
fino y se queda con lo que pasa de media hectárea de agua, islas restadas.
Lo deja en `data/terrain/lagunas/<escenario>.json` en metros del mundo de
su escenario, que pesa la mitad que en grados; lo que baja de Overpass va a
`datos/lagunas/`, fuera de git.

**Lo que no entra:**

- lo que ya es agua para la física: más de la mitad por debajo de la lámina
  del mundo (el mar, los ríos de casa), o dentro del Ypacaraí o de Itaipú;
- las relaciones de más de tres veces el mapa fino, que son el río Paraguay
  y sus iguales, sin pedirlas enteras;
- las hoyas de tormenta (`basin=detention` e `infiltration`), que están
  secas casi todo el año;
- **un río que baja**: lo que corre (`water=river`, `stream`, `canal`,
  `ditch`, `waterway=riverbank`…) entra solo si su relieve cae menos de tres
  metros del diez al noventa por ciento. Una lámina plana sobre un río con
  cuesta enseñaría un río que no corre, así que los ríos que el relieve no
  talla siguen siendo el pendiente del #44;
- la misma laguna con dos etiquetas: se queda la de fuera.

**La cota de cada lámina** es la del relieve fino del escenario, el mismo
`.bin` que pisa el juego: la mediana de las muestras de dentro más medio
metro, porque las cotas del mapa son metros enteros y una lámina a la cota
exacta de un llano parpadearía con él.

**Del mismo contorno, la lámina y el agua.** `world/lagunas.ts` lee el
fichero de su escenario, y de cada contorno salen a la vez la lámina, con
el material del agua del juego (el de los lagos, `materialDelLago`), y la
respuesta del terreno: `esAgua` dice agua dentro y `sampleSurface` pone el
suelo a la cota de la lámina, o al del relieve donde asome por encima, como
con el tajamar. Las láminas de un escenario van en una sola malla, que son
decenas y cada una aparte sería una llamada de dibujo más. La pregunta va
por un índice de cuadros de doscientos metros y el contorno exacto, sin el
redondeo de cincuenta y cinco metros de los lagos, que en una balsa de
setenta es la balsa entera. Un vecino carga las suyas, que es en su mapa
fino donde se posa quien vuela hasta él.

**El suelo no se hunde debajo.** El fondo de los lagos se hunde porque está
en el horizonte, a muestras de kilómetro; una laguna ocupa una o dos
muestras del mapa fino, y hundir un nudo abriría un hoyo de sesenta metros
alrededor de la orilla, fuera del agua. Donde el suelo asoma por encima de
la lámina se ve la fotografía de la laguna.

**Posarse en una sin flotadores** es `percanceEnElAgua`, con el dibujo y la
frase de siempre. No hay nada nuevo que grabar.

**Y Overpass.** `osm-comun.mjs` preguntaba de reserva a `overpass.osm.ch`,
que solo tiene Suiza: a Guaraní y a Encarnación les contestó cero vías con
un 200, y eso se habría guardado como «aquí no hay lagunas». Fuera, como ya
se quitó del extractor del aeródromo, y un 200 sin la fecha de su copia de
la base de datos, o que no es JSON, cuenta como fallo.

### Lo que enseña la foto

Mirado sobre la ortofoto del juego (Sentinel-2 en Paraguay, PNOA en
Canarias), con el contorno de OpenStreetMap dibujado encima:

- **La laguna Pytã**, la más grande junto a Silvio Pettirossi (34 ha):
  casan. Agua oscura con camalotes, y la orilla de OpenStreetMap va por
  donde acaba.
- **Una laguna de 11 ha en un meandro abandonado** (vía 862167755): el brazo
  del norte es agua en la foto; el del sureste se ve de tierra y pasto.
- **Unas balsas de 24 ha al este del aeropuerto** (`landuse=basin`, vía
  164887374): rectángulos de color barro, sin el oscuro del agua.
- **La balsa de riego más grande del mapa fino de Gran Canaria** (4 ha, vía
  47250692): casan, con el contorno por dentro del muro de tierra.

Donde no casan, **lo real es el agua de OpenStreetMap**: la foto es de una
estación, y una laguna que en ella sale seca o barrosa se llena con las
lluvias. Así que la lámina se dibuja encima y tapa la tierra de la foto, y
quien se posa ahí se moja, que es lo que pasaría el día que la vea llena.
Lo que no se hace es al revés: dar por agua lo que la foto enseña mojado y
OpenStreetMap no tiene.

### Lo que hay en cada escenario

Lo que dejó el extractor el 08-12-2026, en el mapa fino de cada uno:

| Escenario | Lagunas | Superficie | Peso del fichero |
|---|---:|---:|---:|
| Silvio Pettirossi | 102 | 321 ha | 26,5 KB |
| Guaraní | 45 | 535 ha | 16,6 KB |
| Concepción | 17 | 2.185 ha | 9,9 KB |
| Pilar | 24 | 66 ha | 3,8 KB |
| Ayolas | 6 | 64 ha | 1,5 KB |
| Estigarribia | 10 | 31 ha | 1,9 KB |
| Pedro Juan | 9 | 17 ha | 2,2 KB |
| Encarnación | 4 | 6 ha | 0,8 KB |
| Barajas | 74 | 131 ha | 17,2 KB |
| Cuatro Vientos | 26 | 42 ha | 5,4 KB |
| Gran Canaria | 22 | 25 ha | 3,1 KB |
| Tenerife Norte | 9 | 19 ha | 1,9 KB |
| Tenerife Sur | 15 | 16 ha | 2,6 KB |
| La Gomera | 4 | 3,5 ha | 0,9 KB |
| El Hierro | 3 | 6,6 ha | 0,8 KB |
| Fuerteventura | 2 | 2 ha | 0,6 KB |
| Lanzarote | 0 | 0 | 0,2 KB |
| La Palma | 0 | 0 | 0,2 KB |
| Yvytu Rape | 0 | 0 | 0,2 KB |

En Guaraní, 376 de las 535 hectáreas son el embalse del Acaray. En
Concepción, 1.893 son el cauce del río Paraguay, en dos tramos que se tocan, a 67,5 m: medio metro
sobre la lámina del mundo, que está a 67, con el relieve sin cauce a esa
misma cota. Hasta ahora la física los daba por tierra (el 1 % de la tabla de
la H177), y un río de llanura sin cuesta es una lámina plana. En Pilar,
Ayolas y Encarnación quedan pocas, porque su río ya era agua.

La extracción duró de las 07:56 a las 09:42 en segundo plano, con el
servidor principal de Overpass dando 502 y los dos espejos con el
despachador caído a ratos. Se repite con el mismo script
(`npx tsx scripts/lagunas-de-osm.mjs --todos`); sin su fichero, un
escenario vuela como antes.

### Lo que cuesta

`verificar-rendimiento.mjs pettirossi`, el escenario con más lagunas, con la
Intel y dos veces seguidas: con el fichero y sin él. Una llamada de dibujo
más y mil triángulos más; el tiempo de cuadro y el de la tarjeta, dentro del
ruido de una medida a otra:

| Sitio | Con lagunas | Sin lagunas |
|---|---|---|
| En el puesto, ×1 | 3,8 ms, GPU 3,05 ms, 159 dibujos | 3,9 ms, GPU 3,05 ms, 158 dibujos |
| En el puesto, ×4 | 13,7 ms, GPU 5,60 ms | 13,9 ms, GPU 5,53 ms |
| En el aire, ×1 | 2,8 ms, GPU 3,26 ms | 3,9 ms, GPU 3,51 ms |
| En el aire, ×4 | 12,5 ms, GPU 4,28 ms | 13,0 ms, GPU 5,23 ms |
| En crucero, ×1 | 2,9 ms, GPU 4,07 ms | 2,9 ms, GPU 3,86 ms |

### Volado

`scripts/verificar-las-lagunas.mjs`, con la Intel, **8 de 8**: en la laguna
Pytã y en las lagunas de Ambroz, junto a Barajas, la lámina está dibujada
con el agua del juego, su centro es agua y se pisa a la cota de la lámina,
veinte metros fuera de la orilla es tierra, y posarse viniendo del aire es
el percance del agua, tocando a uno o dos metros del centro. Las fotos desde
el aire, en tablet y en teléfono tumbado, enseñan las dos láminas con su
contorno sobre la foto.

Y lo de siempre, con las lagunas de Tenerife Norte puestas:
`verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20`, dos veces: 68
de 69 la primera, con la salida recortada sin la línea del fallo, y 69 de 69
la segunda.

## Enmienda H220 (09-12-2026): los ríos con cuesta, a la cota de su cauce

### Lo que pasaba

La enmienda H204 dejó fuera lo que corre y baja más de tres metros del diez
al noventa por ciento del relieve: una lámina plana sobre un río con cuesta
enseñaría un río que no corre. Esos ríos seguían siendo tierra.

### Lo que había

Vueltos a pedir a Overpass, solo con las etiquetas del agua que corre:

| Escenario | Ríos con cuesta | Lo que son |
|---|---:|---|
| Tenerife Norte | 9 | el Barranco Grande y el de Santos: secos |
| La Gomera | 11 | barrancos: secos |
| Gran Canaria | 3 | el de Tirajana y dos más: secos |
| Pedro Juan Caballero | 33 | arroyos de 4 a 7 m de ancho; bajan de 7 a 169 m |
| Barajas | 7 | el Manzanares por Madrid Río y el Jarama |
| Cuatro Vientos | 1 | el Manzanares |
| Concepción | 3 | tres tramos de unos 70 m de ancho |
| Ayolas | 2 | el Paraná |

El relieve no les talla el cauce: en la orilla está a la cota del agua, a
treinta metros fuera a la misma (en Concepción, de uno a cuatro metros más) y
a cien, de uno a siete metros por encima. Dibuja el valle por el que bajan,
no un surco que el agua pueda llenar, y ninguno queda por debajo de la
lámina del mundo.

### Lo cambiado

**Una cota por vértice.** `lagunas-de-osm.mjs --rios` pide solo el agua que
corre y mete cada río con cuesta en el fichero de lagunas de su escenario,
con `cotas`: la orilla, partida en tramos de cuarenta metros como mucho, lleva
cada vértice a la cota del relieve de su tramo más el medio metro de las
lagunas. Las lagunas del fichero no se tocan.

**Del mismo triangulado, la lámina y el agua.** `triangulosDe`, en
`world/lagunas.ts`, triangula el contorno una vez, con la cota de cada
vértice, y de ahí salen la malla, que es la de las lagunas, y la respuesta
del terreno: `cotaEn` busca el triángulo que cae debajo, por un índice de
cuadros de doscientos metros, y da su altura en ese punto. Lo que se pisa es
la lámina que se ve también donde baja. Posarse en ella sin flotadores es
`percanceEnElAgua`, como en una laguna.

**Los cauces secos no entran.** Los barrancos de Canarias llevan
`intermittent` o `ephemeral` —el Barranco Grande, además, `surface=gravel`— y
van secos casi todo el año. Pintarlos de agua enseñaría un río donde hay
piedras; quedan fuera como las hoyas de tormenta de la H204.

**La orilla de un arroyo, más fina.** Un arroyo de seis metros simplificado a
quince se cruza consigo mismo, y el triangulado tiende agua sobre el monte de
dentro de cada curva. Cada río se simplifica a un cuarto de su ancho, y a la
mitad otra vez mientras alguna orilla se cruce. Pedro Juan pasa de 70 a
128 KB.

**Un río estrecho y uno ancho no se miden igual.** Por debajo de veinte
metros de ancho el relieve no ve el río de orilla a orilla y lo que da es el
valle: cada vértice va a la mediana a sesenta metros, que sigue la bajada. En
uno ancho, el relieve de dentro ve también islas, bancos y el monte de las
orillas: con la mediana, el Paraná en Ayolas salía de 54,5 a 78 m y los ríos
de Concepción bajaban ocho metros en cinco kilómetros de llanura. Ahí cada
vértice va al diez por ciento más bajo en un radio de su ancho, y el Paraná
queda de 54,5 a 62,6 m.

### Lo que cuesta

Las preguntas, entre 0,04 y 0,18 µs cada una en una rejilla de veinte metros
sobre todo el mapa fino. El dibujo, `verificar-rendimiento.mjs pedro-juan`
con la Intel, sin los ríos y con ellos: seis mil triángulos más en la malla
de las lagunas y ninguna llamada de dibujo más.

| Sitio | Sin ríos | Con ríos |
|---|---|---|
| En el puesto, ×1 | 3,0 ms, GPU 1,65 ms, 149 dibujos | 2,5 ms, GPU 1,63 ms, 148 dibujos |
| En el puesto, ×4 | 9,0 ms, GPU 3,22 ms | 8,7 ms, GPU 3,47 ms |
| En el aire, ×1 | 2,1 ms, GPU 1,74 ms | 2,0 ms, GPU 1,73 ms |
| En el aire, ×4 | 10,6 ms, GPU 3,63 ms | 10,4 ms, GPU 3,37 ms |
| En crucero, ×4 | 10,0 ms, GPU 4,38 ms | 9,8 ms, GPU 3,86 ms |

### Consecuencias

- `world/rios-con-cuesta.test.ts`: un río sin mapas es agua a la cota de su
  cauce en cada punto, baja aguas abajo, la orilla de fuera es tierra y se
  pisa la lámina que se ve; y el arroyo más empinado de Pedro Juan, con el
  relieve de verdad, es agua arriba y abajo a la cota del relieve de su
  tramo, baja más de ciento veinte metros y quince metros fuera es tierra.
- `verificar-las-lagunas.mjs` vale también para un río: toma la cota de su
  tramo y llega a él a lo largo del cauce.
- La ortofoto no enseña agua en los arroyos de Pedro Juan: van bajo el monte
  de galería. Lo real es el arroyo de OpenStreetMap, como en las lagunas.

### Volado

`verificar-las-lagunas.mjs` con la Intel, en el Manzanares de Barajas y en el
arroyo más empinado de Pedro Juan, **8 de 8**: la lámina está dibujada con el
agua del juego, su centro es agua y se pisa a la cota de su tramo, veinte
metros fuera de la orilla es tierra, y posarse viniendo del aire es el
percance del agua. El Manzanares voló con sus cotas de antes de medir los
ríos anchos por lo más bajo, que lo bajaron menos de un metro. Desde el aire, en tablet y en teléfono tumbado, el arroyo
se ve como una cinta de agua que baja por el fondo de su valle entre los
cerros.

Y lo de siempre: `verificar-vuelo-entero.mjs tenerife-norte guyrami 3
jaz-20`, con la Intel, 71 de 71.
