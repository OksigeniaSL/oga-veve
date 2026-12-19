# 0028 — Lo que el arranque calcula siempre igual: la rejilla del pavimento, horneada

Fecha: 2026-11-13
Estado: aceptado · añade un origen de datos derivado para el suelo que se pisa
—la rejilla del pavimento, horneada por aeródromo—; no cambia el del
aeródromo (ADR 0006 y 0007) ni el del relieve (ADR 0003, 0010 y 0022)

## Contexto

Barajas es el arranque más largo del juego. Con la CPU estrangulada cuatro
veces, como una tablet de gama media, tardaba 8,8 s en el capítulo de Madrid y
11,2 s con `?escenario=barajas`, después de quitarle el mundo que se montaba
dos veces (H8, commit `6ee9bf07`). Lo que quedaba caro, según aquel perfil: el
aeródromo, 2,2 s; elegir puesto, 1,4 s, solo cuando el vuelo no trae el puesto
pedido; el mapa del pavimento, 0,9 s; y la ciudad, 0,8 s.

Todo eso se calcula en el navegador de quien juega, en cada arranque, a partir
de unos datos que no cambian. La propuesta, aprobada, era **dejarlo calculado
en los datos**, en el paso que los prepara y nunca en el navegador, con tres
condiciones: que valga para todos los aeródromos y no solo para Barajas, que lo
precalculado dé exactamente lo mismo que la cuenta del navegador, y que pese lo
que ahorra o menos, porque quien juegue puede tener una conexión lenta: con
1,6 Mbps, cada kilobyte cuenta en el arranque.

La pregunta no es si se puede precalcular —se puede precalcular cualquier
cosa—, sino **qué parte es cuenta pura sobre datos fijos** y cuánto pesa
traerla hecha.

## Qué se midió

### El reparto del perfil

Perfil de CPU del arranque de `?escenario=barajas&leccion=despegue` a ×4, el
de después de H8: 11,2 s hasta el primer cuadro, 8,1 s dentro del constructor
del juego.

| Pieza | ×4 | De qué está hecha |
|---|---:|---|
| Montar el aeródromo (`createAerodrome`) | 2,21 s | La pintura de las calles tendida sobre el asfalto, 0,88 s: buscar la cota del asfalto bajo cada vértice de pintura, 0,32 s; las normales, 0,22 s; crear los atributos y las geometrías, 0,24 s. Preparar esa búsqueda de cota, 0,22 s. Triangular calles y plataformas, 0,37 s, de los que `earcut` son 0,06 y fundir vértices 0,09. Hacia dónde va la calle más cercana a cada trozo de pintura, 0,14 s; las marcas, 0,12 s; partir lo largo para la curvatura, 0,12 s; los edificios, 0,07 s |
| Elegir puesto (`puestoDeSalida`) | 1,61 s | Las rutas de cada puesto candidato a cada punto de espera, 0,76 s; contar sus medias vueltas, 0,31 s; cuánta pista se remonta, 0,17 s; los puntos de espera, 0,14 s; los candidatos, 0,13 s |
| El mapa del pavimento (`mapaDelPavimento`) | 0,89 s | Pasar 67.000 triángulos a una rejilla de once millones de celdas: 0,72 s de la propia cuenta y 0,13 s de preguntar la cota de cada celda |
| La ciudad, sus luces y el monte | 1,51 s | La ciudad, 0,60 s, y sus luces, 0,21 s, que son geometría; y **la máscara de lo pavimentado de la vegetación, cuatro veces**: la piden el juego, el monte, la ciudad y sus luces, 0,15 + 0,15 + 0,20 + 0,20 s |

Lo que se hace con three.js —crear geometrías, atributos, mallas— no se
precalcula: es el objeto que se dibuja. Y mirado con lupa, **en el aeródromo y
en la ciudad casi todo lo demás es calcular esa misma geometría**: dónde va
cada vértice, a qué cota y con qué normal. Traer eso hecho es traer la
geometría.

### De qué depende cada cosa

- **La geometría del aeródromo** sale del fichero del aeródromo y del relieve,
  pero también del suelo de la fotografía cuando hay teselas 3D —el asfalto se
  tiende sobre ella, ver `sueloReal` en `createAerodrome`—, que llega por la
  red y es distinto para cada jugador; de la curvatura; y de las 3.300 líneas
  de `aerodrome.ts`, que cambian cada semana. El viento solo orienta las
  mangas.
- **El puesto elegido** depende del avión: el grafo de rodaje penaliza las
  calles estrechas según su media envergadura, los puestos de contacto son de
  los de pasaje y la pista que se quiere por delante es la suya. Depende de
  la cabecera en uso, que la pone el viento del día. Y depende **del día**:
  remontar o no la pista se decide con la que ese avión necesita hoy, con el
  aire, el viento y el suelo de hoy (`pistaNecesariaHoy`, ADR 0027). Una
  tabla exacta tendría que ir por avión, por cabecera y por día, y el día es
  un número continuo.
- **La rejilla del pavimento** solo depende de dos cosas: los triángulos del
  asfalto dibujado y el mapa de alturas de debajo. Las dos se pueden
  comprobar al arrancar sin rehacer la cuenta.
- **La máscara de la vegetación** solo depende del fichero del aeródromo.

### Cuánto pesaría

Medido en el juego, con el mundo montado:

| | Barajas | Asunción | Gran Canaria | Tenerife Norte |
|---|---:|---:|---:|---:|
| Geometría del aeródromo, en crudo | 15,0 MB (212.000 triángulos) | 1,9 MB | 3,2 MB | 1,1 MB |
| Solo la del pavimento | 5,0 MB | 0,5 MB | 1,0 MB | 0,3 MB |
| Pares de salida, un avión y una cabecera | 126 KB (2.496 pares) | 6 KB | 25 KB | 9 KB |
| Rejilla del pavimento, cruda | 11,1 MB | 1,0 MB | 1,5 MB | 1,0 MB |
| La misma, en carreras | 149 KB | 24 KB | 37 KB | 21 KB |
| En carreras y con gzip | **43 KB** | **7,5 KB** | **13 KB** | **6 KB** |

La rejilla se comprime tanto porque casi toda es hierba o asfalto a la cota de
su resalte: de once millones de celdas, un millón tiene pavimento y casi todas
valen lo mismo que la de al lado.

## Decisión

### Se hornea la rejilla del pavimento, en todos los aeródromos

- **Qué**: la rejilla de `rejillaDelPavimento` —cuántos centímetros está el
  asfalto dibujado sobre el mapa de alturas, en celdas de dos metros, con las
  rendijas ya tapadas—, con su esquina y su tamaño. Es lo que consultan las
  ruedas al rodar (ver `mapa-del-pavimento.ts`).
- **Dónde**: `data/aerodromes/<id>.pavimento.bin`, uno por aeródromo, junto a
  su `.aero.json`. Son datos derivados de la geometría de OpenStreetMap y del
  relieve, y van con la licencia de esa carpeta.
- **Cómo es**: una cabecera de 48 bytes —firma, versión, huella, celda,
  esquina, tamaño— y la rejilla en carreras. En el repositorio va en crudo,
  352 KB los diecinueve; al empaquetar se comprime en gzip con todos los
  `.bin` —`relievesComprimidos` en `vite.config.ts`, el mismo camino que los
  relieves— y lo que viaja son 101 KB los diecinueve y 43 KB Barajas. Se
  abre con `descomprimirGzip`, que sin `DecompressionStream` tira de
  `desgzip`. Y no entra nunca en el paquete como `data:`, aunque pese menos
  de cuatro kilobytes: se pide por `fetch` y la política del sitio no deja
  leer `data:`. Ver `world/pavimento-horneado.ts`.
- **Cómo se hace**: `npm run pavimento`, que abre cada escenario **en el propio
  juego**, en un navegador sin ventana y sin teselas de Google, y le pide la
  rejilla que hace él. No hay una segunda versión del montaje del mundo fuera
  del juego que pueda dejar de coincidir: lo horneado es, por construcción, la
  cuenta del navegador. Con la máquina tranquila, unos tres minutos los
  diecinueve campos.
- **Cuándo se rehace**: al tocar cómo se dibuja el asfalto (`aerodrome.ts`),
  cómo se aplana el relieve bajo él (`terrain.ts`), el relieve de un campo o
  su fichero de aeródromo. No hace falta acordarse: lo dice la comprobación.
- **Cómo se sabe que no está vieja**: la rejilla lleva la **huella** de lo que
  la hizo —dos sumas de 32 bits sobre los índices y las posiciones de las
  mallas `pavimento:` en su orden, y sobre el mapa de alturas con su
  resolución, su paso y su mitad— y el juego, antes de usarla, saca la huella
  de lo que tiene delante. Si no coinciden, es de otro dibujo y la hace él.
  Sacar la huella es una pasada por esos números —las posiciones del asfalto
  y las 148.000 alturas del mapa fino—, frente a rasterizar once millones de
  celdas preguntando la cota de cada una. Lo único que la huella no ve es el código de las dos
  cuentas —`rejillaDelPavimento` y `sampleHeight`—, y para eso está
  `VERSION_DEL_HORNEADO`, que va dentro de ella y se sube a mano al
  tocarlas.
- **Cómo se comprueba**: `npm run pavimento -- --comprobar` abre cada campo,
  rehace la rejilla en el navegador y la compara byte a byte con el fichero,
  huella incluida; y mira que el juego la haya usado al arrancar. Sale con
  error si alguna no cuadra. El 13-11-2026, **las diecinueve cuadran**. Esa es
  la prueba de mesa de «da exactamente lo mismo», y necesita el juego montado;
  `pavimento-horneado.test.ts`, en vitest, mira lo que se puede mirar sin él:
  que el formato devuelve la rejilla celda a celda y con la esquina en los
  mismos bits, que la huella cambia con un milímetro del asfalto o del suelo,
  y que los ficheros de la carpeta se leen enteros.
- **Qué pasa si falta, o no vale**: el juego hace la cuenta como antes, que es
  lo que hacía siempre. Pasa con un aeródromo nuevo sin hornear, con una
  rejilla vieja, con el suelo de la fotografía 3D debajo del asfalto —llega
  por la red y cambia la huella— y con una rejilla que se saliera del mapa
  fino —ahí la cota la contesta el vecino o el horizonte, que la huella no
  cubre, y por eso no se hornea—. Una rejilla vieja no rompe nada: deja de
  ahorrar.
- **Cuándo se baja**: con lo demás del arranque, en el mismo `Promise.all` que
  el relieve y la ciudad, así que viaja mientras la CPU monta el mundo. Solo
  la del campo de salida; ver «Lo que queda».

### Y lo que se calculaba cuatro veces, una

La máscara de lo pavimentado de la vegetación (`mapaDePavimento` en
`vegetation.ts`) solo depende del fichero del aeródromo y la pedían cuatro.
Ahora se pinta una vez y se guarda contra ese objeto, en un `WeakMap`. Esto no
es precalcular en los datos, pero es la misma idea —una cuenta que sale
siempre igual se hace una vez— y en Barajas pesaba más que la ciudad entera.
Exacto por construcción: es el mismo objeto.

### Lo que no se hornea

- **La geometría del aeródromo, rechazada por peso y por origen.** Quince
  megas en Barajas para ahorrar 2,2 s de tablet: en la wifi de 1,6 Mbps son
  más de setenta segundos. Y aunque pesara poco, no sale solo de datos fijos:
  el suelo de la fotografía llega por la red, y el dibujo cambia cada semana,
  así que la huella sería la del código y habría que hornear en cada commit.
- **El puesto de salida, rechazado porque no se puede hacer exacto.** Depende
  del avión y del día, y la tabla de un solo avión con una sola cabecera ya
  son 126 KB en Barajas; por avión y por cabecera serían megas, y aun así no
  daría lo mismo que la cuenta, porque el día no se puede tabular. Además,
  solo cuesta cuando el vuelo no trae el puesto pedido: el capítulo de Madrid
  lo trae y no lo paga.
- **La ciudad, rechazada**: lo que cuesta es construir su geometría. La parte
  que era cuenta sobre datos fijos —la máscara del aeropuerto— es la de
  arriba.

## Lo medido

Arranque **del paquete de producción** —`npm run build` de `main` en
`ffccbcbd` y de esta rama, servidos como ficheros quietos—, con la CPU ×4
desde antes de pedir la página hasta el segundo cuadro con el HUD lleno, que
lo llena el constructor del juego en la misma tarea en la que monta el
mundo. Un navegador nuevo por medida, sin caché ni trabajador de servicio, y
sin red de fuera. **Alternando antes y después en la misma tanda**, con el
orden también alternado de una vuelta a otra, porque la máquina estaba
compartida —carga media de 17 a 149 durante la tarde— y las medidas bailan.
Mediana de dos vueltas, el 13-11-2026:

| Arranque, ×4 | Antes | Después | Rejilla bajada |
|---|---:|---:|---:|
| Barajas, `?escenario=barajas` | 12,3 s (12,1 · 12,6) | **10,3 s** (9,8 · 10,8) | 43 KB |
| Asunción, `?escenario=pettirossi` | 8,9 s (8,8 · 9,1) | **8,6 s** (8,5 · 8,7) | 8 KB |
| La llegada a Asunción del vuelo largo, `?inicio=4` | 6,4 s (6,3 · 6,4) | **5,7 s** (5,4 · 6,0) | 8 KB |
| Tenerife Norte, `?escenario=tenerife-norte` | 9,6 s (9,2 · 9,9) | 9,6 s (9,5 · 9,7) | 6 KB |

Barajas baja dos segundos, que es más que la suma de lo que el perfil daba a
las dos cuentas —0,9 s la rejilla y algo más de medio segundo la máscara—: con
dos vueltas y esta carga, el reparto exacto no se puede afinar más, pero la
diferencia está en las dos y va en el mismo sentido. En Asunción y en la
llegada del vuelo largo se nota poco y siempre a favor; en Tenerife Norte,
donde la rejilla es de un millón de celdas y casi no hay vegetación de
aeropuerto que pintar, se queda en el ruido.

**El capítulo de Madrid no está en la tabla.** `?capitulo=` solo se lee en
desarrollo (`capituloDeLaDireccion` en `main.ts`), así que en el paquete de
producción `?inicio=4` abre el capítulo de la llegada, que es la tercera fila;
medirlo en desarrollo pedía otra tanda con el navegador, que esa tarde
compartían varios bancos. Monta el mismo aeródromo, la misma rejilla y las
mismas cuatro máscaras que `?escenario=barajas` —lo que no paga es elegir
puesto, que no se toca aquí—, así que debería bajar lo mismo, pero eso está
sin medir.

## Lo que queda

- **Elegir puesto en Barajas suelto**, 1,4 s a ×4. No se hornea —ver arriba—;
  bajarlo es hacer la elección más barata en el navegador, y ya se probaron
  sin ganancia las dos ideas obvias (H8): sacar las 142 rutas de vuelta de
  una sola búsqueda y contar las medias vueltas sin guardar las muestras.
- **Montar el aeródromo**, 2,2 s a ×4 en Barajas. Es geometría; si se quiere
  bajar, es haciendo menos —la pintura tendida en rejillas de seis metros es
  la mayor parte— y no trayéndola hecha.
- **Los vecinos y los saltos de mundo**: solo se baja la rejilla del campo de
  salida. La de los vecinos se hace al llegar a ellos, como antes —es
  perezosa: «de los vecinos solo se hace el del sitio al que se vuela»—, y la
  del mundo al que se salta en el vuelo largo, también. Sus ficheros ya están
  horneados; bajarlos es una línea, pero es bajar datos de campos a los que a
  lo mejor no se vuela.
- **La comprobación no corre en la integración continua**, porque necesita
  navegador. Una rejilla vieja no rompe nada, pero deja de ahorrar sin
  avisar; por eso `--comprobar` va en la lista de lo que se pasa antes de
  publicar un cambio del aeródromo o del relieve.

## Enmienda H23a (17-11-2026): los vecinos, los saltos y elegir el puesto (#190)

Tres de las cosas que quedaban: la rejilla de los vecinos y de los saltos,
elegir el puesto en Barajas y, solo medido, dónde se va el montaje del
aeródromo de Barajas.

### La rejilla de los vecinos y de los saltos ya estaba horneada: faltaba bajarla

No se usaba por una sola razón: **solo se bajaba la del campo de salida**.
`main.ts` pedía `cargarPavimentoHorneado(escenario.aerodrome?.id)` y nada
más, así que el terreno de un vecino —otro `Terrain`, ver `MundoVecino`— y el
del mundo al que se salta —`ponerElMundo`— preguntaban a
`pavimentoHorneado(id, huella)`, no encontraban nada bajado de ese aeródromo y
hacían la cuenta. La huella no tenía nada que ver.

Medido en la mesa, con vitest y sin navegador, el 17-11-2026: los diecinueve
campos montados **de salida**, con su horizonte, y **de vecino**, sin él
—`sinHorizonte`—, dan la misma huella, y es la del fichero. Y la rejilla que
sale en Node es la del fichero byte a byte, la que se horneó en el navegador:
diecinueve de diecinueve. Así que no había nada que hornear ni que cambiar en
los ficheros. `pavimento-de-los-vecinos.test.ts` deja escrito lo que esto
necesita: que montado de salida, de vecino o tras un salto, y con el viento
dándole la vuelta a la pista en uso, la huella de cada campo sea la misma. No
compara con el fichero, por lo de siempre: una rejilla vieja no rompe nada.

Lo que se hizo:

- **Los vecinos**: la de cada uno se pide **después de arrancar**, junto a su
  ciudad, para los que se montan ese día (`destinosDeHoy`, cuatro como
  mucho). El arranque no la necesita —la de un vecino se hace la primera vez
  que algo pisa su asfalto: el avión al llegar o el tráfico al pasarse a su
  campo— y así, con una conexión lenta, no le quita nada. Llega minutos antes
  de hacer falta; si no llega, o no casa, se hace como antes.
- **El salto del vuelo largo**: en `cargarElMundo`, con el relieve y las
  fotos de ese mundo, que es lo que se espera bajo la tapa. Solo cuando se
  salta.

**Lo que se baja de más**: nada en el repositorio ni en el paquete —los
diecinueve ficheros ya viajaban como recursos desde la decisión de arriba—.
En cada partida, lo de cada vecino que se monta, en gzip: Gran Canaria
13,2 KB, Tenerife Sur 7,0, Tenerife Norte 6,1, Lanzarote 4,2, Fuerteventura
3,4, El Hierro 1,1, La Palma 0,9, La Gomera 0,6; Asunción 7,7, y los demás del
Paraguay, de 0,2 a 2,3 KB. Con los cuatro vecinos más gordos de Canarias, 31
KB, frente a los trescientos de cada relieve vecino que ya se bajan. En el
salto, 6,1 KB a Tenerife Norte o 7,7 a Asunción.

**Lo que ahorra**: hacer la rejilla del vecino al pisarlo. En la mesa, sin
estrangular, 49 ms Gran Canaria (1,5 millones de celdas), 25 Tenerife Norte y
Tenerife Sur, 36 Asunción. En el navegador, con la CPU ×4, abriendo
Tenerife Norte y pidiendo a cada vecino montado su rejilla como la pide el
primer paso sobre su asfalto (`rejillaDelPavimento`), dos vueltas:

| Vecino de Tenerife Norte | Celdas | Antes, hecha | Después, horneada |
|---|---:|---:|---:|
| Gran Canaria | 1,52 M | 216 · 247 ms | 12 · 12 ms |
| Tenerife Sur | 1,17 M | 124 · 127 ms | 9 · 9 ms |
| La Palma | 0,16 M | 21 · 20 ms | 7 · 5 ms |
| La Gomera | 0,13 M | 16 · 15 ms | 6 · 6 ms |

Un cuarto de segundo de tirón al llegar a Gran Canaria, en el sitio donde menos
se quiere uno —la final o el primer rodaje—, que se queda en un cuadro. Las
cuatro dicen `horneada` después, así que la huella casó también en el
navegador.

### Elegir el puesto: el mismo, más barato

Medido en la mesa con el perfil de V8 (`--cpu-prof` dentro de vitest),
`PlanDeVuelo.arranque()` en Barajas sin puesto pedido, con el día de tablas:
556 ms con el JAZ 20 y 1.000 con el JAZ 110, sin estrangular. Lo que se
llevaba, de todo eso:

- **Los puestos en el asfalto, un cuarto.** `puestosEnElAsfalto` miraba los
  425 puestos contra las 4 pistas, las 756 calles y las 24 plataformas del
  fichero, y elegir lo preguntaba tres o cuatro veces.
- **Enganchar los puestos a las calles, dos quintos.** Cada puesto se
  engancha dos veces —destino de la vuelta, con 600 m de salto, y origen de la
  ida, con 220—, y cada enganche proyecta el punto sobre todos los tramos del
  grafo y mira, cada dos metros, si las rectas candidatas van por pavimento.
- **El buscador desde el mismo sitio, una vez por puesto**: las vueltas de
  todos salen de mil metros pasado el umbral. Un 2,5 %.
- **`alGrafo`** —lo lejos que queda cada doble raya publicada de la red—, un
  6 %, midiendo contra todos los tramos.

Cinco atajos, cada uno exacto por construcción:

1. `puestosEnElAsfalto`, una vez por grafo: el grafo se rehace al mudarse de
   campo, y lo guardado va contra él.
2. `enElPavimentoDe`: `enElPavimento` sin margen, mirando solo las piezas que
   tienen el punto dentro de su caja —el eje ensanchado medio ancho, o el
   polígono—. Es un «o»: el orden no cambia nada, y fuera de la caja no se
   puede estar dentro.
3. Las vueltas, de una sola búsqueda: `rodajesDesde` con todos los puestos de
   destino, que es lo que ya era `rodajeEntre` con uno. H8 lo probó sin
   ganancia porque mandaban los enganches; con ellos abaratados, se nota.
4. Las rectas de enganche ya miradas se guardan por grafo y por punto, con las
   coordenadas enteras en la clave (`rectasDesde`), y los tramos cuya caja
   queda más lejos que el salto —o que lo mejor hasta ahora, en `alGrafo`— no
   se miden (`cajasDeLosTramos`, con un milímetro de holgura).
5. Los puestos contra las paredes de los 295 edificios —lo lejos que queda
   cada uno, para la avioneta; si caben las alas, para el de línea—, solo
   contra los que su caja no descarta (`paredesDe`). Y el sitio para el ala
   mira primero la distancia y solo después si es el mismo hueco, que es
   partir las dos `ref`: el que está lejos no quita sitio, sea o no del mismo.

Después, en la mesa: **297–326 ms con el JAZ 20 y 493–499 con el JAZ 110**,
alrededor de un 45 y un 50 % menos.

**Que sale lo mismo** lo dice `puesto-de-salida-de-cada-campo.test.ts`: en
los diecinueve campos, con los ocho aviones de la flota, despegando por cada
cabecera y, los de pasarela, de un puesto de contacto o no —418 casos—, el
puesto del que se arranca y la doble raya a la que va la raya son al
centímetro los de `1438bc99`, que van escritos en
`puesto-de-salida-de-cada-campo.json`. Si alguien cambia a propósito cómo se
elige, la prueba se cae y se rehace con `OGA_REHACER_SALIDAS=1`; lo que no
puede es cambiarla un atajo. Antes de escribirla se comparó además, fuera del
repositorio, todo lo que el plan apunta al elegir —los 2.176 y 2.295 pares de
Barajas con sus metros, `paresVistos`— también con un día de calor y viento
de cola: 1.216 casos, iguales.

### Y en el navegador

El arranque de `?escenario=barajas&leccion=despegue`, con la CPU ×4, la
tarjeta Intel del portátil y un navegador nuevo por carga, sin caché.
Compilado con `NODE_ENV=development vite build` —es el paquete de producción
con las sondas dentro, que hacen falta para medir—, el de `1438bc99` y el de
esta rama, servidos como ficheros quietos y alternando antes y después en la
misma tanda. Medido el 17-11-2026, **con la tanda entera de vitest corriendo
a la vez** en la misma máquina: los números absolutos llevan ese ruido, que
cae igual sobre los dos lados.

| ×4 | Antes | Después |
|---|---:|---:|
| Hasta el juego creado | 9,3 · 9,7 · 8,9 s | **8,1 · 7,8 · 7,0 s** |
| Hasta el segundo cuadro | 13,5 · 13,6 · 11,9 s | **10,2 · 10,0 · 8,4 s** |

En mediana, el juego creado llega 1,5 s antes —más de lo que los atajos le
quitan a elegir, que con los cuatro primeros es algo menos de la mitad de
1,4 s— y el segundo cuadro,
3,5 s antes. Lo que falta tiene una causa que no salía en el perfil de
arriba: **`arranque()` volvía a pasar por `puestosEnElAsfalto` cada vez que
se le preguntaba**, con el par ya elegido.
Lo preguntan el sitio del avión, el señalero, el remolque y el tráfico —su
puesto y el tuyo, para no aparcar encima—, en el constructor y en los
primeros pasos, y el tráfico pregunta las dos cosas cada vez que traza un
camino. Medido en la mesa, sin estrangular, con el par ya elegido:

| Cada `arranque()` repetido | Antes | Después |
|---|---:|---:|
| Barajas, JAZ 20 y JAZ 110 | 94 y 92 ms | 0,00 ms |
| Gran Canaria | 2,8 ms | 0,00 ms |
| Asunción | 1,3 ms | 0,00 ms |
| Tenerife Norte | 0,2 ms | 0,00 ms |

En Barajas eran unos 370 ms por pregunta con la CPU ×4 —multiplicando, no
medido—, y no solo al arrancar: cada vez que el tráfico traza, dos. Guardado contra el grafo, la segunda
pregunta ya no cuesta nada. La medida del navegador es de antes del quinto
atajo, el de las paredes, que se hizo después y solo se ha medido en la
mesa.

### El montaje del aeródromo de Barajas: dónde se va, sin tocarlo

`createAerodrome` de Barajas en la mesa, sin estrangular: 549–651 ms por
montaje, 208.534 triángulos. Por montaje, del perfil de cinco:

| Pieza | ms | |
|---|---:|---|
| La pintura de las calles (`rodadura`) | 304 | Más de la mitad |
| · tender la pintura sobre el asfalto (`pinturaEn`) | 215 | La cota del asfalto bajo cada vértice, 67; las normales de cada trozo, 59; los atributos y geometrías de three de cada trozo, con su identificador, 56 |
| · hacia dónde va la calle más cercana (`direccionCercana`) | 38 | |
| · juntar los trozos (`mergeGeometries`) | 14 | |
| Preparar la búsqueda de la cota (`alturaDelPavimento`) | 40 | Repartir los triángulos del asfalto en cubetas |
| Las plataformas y calles en polígono (`desdePoligono`) | 85 | `ShapeGeometry`, `earcut` y fundir vértices |
| Partir lo largo por la curvatura (`partirLoLargo`) | 49 | |
| Las marcas de las pistas | 28 | |
| Los edificios | 19 | |

El reparto es el mismo que daba el perfil del navegador de arriba —la pintura
tendida era 0,88 de los 2,2 s—, y mirado de cerca deja dos cosas que se
pueden hacer sin cambiar nada de lo que se dibuja:

- **La cota se pregunta varias veces por el mismo punto.** `pinturaEn` parte
  cada trozo de pintura en celdas de seis metros y escribe los seis vértices
  de sus dos triángulos, preguntando la cota del asfalto para cada uno. Pero
  una celda solo tiene cuatro esquinas, y las comparte con las de al lado: en
  una raya de una celda de ancho, que son casi todas, son 6n preguntas para
  2(n + 1) puntos, el triple. El mismo punto da la misma cota, así que
  preguntarla una vez por esquina sería exacto, y quitaría cerca de dos
  tercios de esos 67 ms.
- **Cada trozo de pintura es su propia geometría**, con sus normales y sus
  objetos de three, que después se juntan. Escritos de una vez en un arreglo
  por material, se ahorrarían buena parte de esos 56 ms de objetos y los 14
  de juntarlos; las normales costarían lo mismo, que van por vértice.

No se ha hecho: el encargo era medir.

### Lo que queda

- **Medir el salto del vuelo largo en el navegador.** Lo que se mide aquí es
  lo que cuesta la rejilla del vecino al pisarlo; el salto usa el mismo
  camino —un `Terrain` nuevo que pregunta a `pavimentoHorneado`—, pero no se
  ha visto saltar con ella.
- **La comprobación de lo horneado, en vitest.** Si Node da la rejilla byte a
  byte como el navegador en los diecinueve campos, `--comprobar` —y el propio
  horneado— podrían correr sin navegador, en la integración continua. Una
  prueba así se caería con cada cambio del asfalto hasta volver a hornear, y
  eso es una decisión, no un atajo.
- **Lo que queda de elegir el puesto**, del perfil de después: las rectas por
  otro sitio de los enganches de la ida, que la vuelta no había mirado; las
  medias vueltas de cada par, con dos `atan2` cada cinco metros de ruta
  —hacerlas sin `atan2` podría cambiar el resultado en un giro de 150° justos,
  y por eso no se ha tocado—; armar la ruta entera de cada par; y, una vez por punto de
  espera, cuánta pista se remonta desde él (`alEjeDesde`), unos 50 ms de mesa.
- **El arranque de Barajas, otra vez en el navegador** con el quinto atajo y
  con la máquina sin vitest al lado.
- **El montaje del aeródromo**, con las dos de arriba.

## Enmienda H23c (17-11-2026): la pintura de las calles y el programa del suelo de la isla vecina (#190)

Dos de las cosas que quedaban: abaratar la pintura del aeródromo sin cambiar
lo que se dibuja —lo que H23a dejó medido y sin tocar— y, al saltar de sitio,
el programa del suelo de la isla vecina. Y, solo medido, dónde se va el
tiempo del salto a crucero y de `ponerElAroDelPapi`.

### La pintura, escrita de seguido

Las dos cosas que H23a vio, hechas tal cual (`Pintura`, en `aerodrome.ts`):

- **Una pregunta de cota por esquina.** La rejilla de una pieza tiene
  `(n + 1)(m + 1)` esquinas y se preguntaban `6nm`; ahora se pregunta cada
  esquina una vez, y la esquina que ya era de la pieza anterior —el amarillo
  va en trozos seguidos de dos metros— se toma de ella sin preguntar.
- **Un arreglo por malla**, no una geometría por trozo. Los cincuenta y seis
  mil trozos de amarillo de Barajas eran cada uno su `BufferGeometry`, su
  atributo y sus normales, y se juntaban al final con `mergeGeometries`.
  Ahora cada `Pintura` escribe sus vértices en un `Float32Array` que crece, y
  las normales las calcula three de una vez al final.

**Que es el mismo dibujo, al bit.** Por construcción: `suelo` no guarda nada,
así que el mismo punto da la misma cota; los vértices salen en el mismo orden
y con los mismos números de coma flotante —la vuelta de los triángulos que
miraban al suelo se decide con la misma cuenta sobre los mismos `double`—, y
pasan a `Float32` igual; y sin índice, `computeVertexNormals` le da a cada
vértice la normal de su cara sin mirar a las demás, así que hacerla de una
vez o trozo a trozo da lo mismo. Las piezas que no son de cuatro esquinas —las
flechas de los umbrales desplazados— traen sus normales suavizadas con
índice, como antes, y se ponen encima.

Y comprobado, de dos maneras:

- `pintura-de-seguido.test.ts`, que se queda: monta el aeródromo de los
  diecinueve campos, apunta cada trozo que se le da a cada `Pintura` y con qué
  suelo, lo rehace con la cuenta de antes —trozo a trozo, con
  `mergeGeometries`— y compara cada malla **byte a byte**: los mismos
  atributos en el mismo orden, el mismo tipo y los mismos bytes de posiciones
  y normales. No compara con un fichero: si se cambia a propósito dónde va una
  raya, las dos cuentas la ponen en el mismo sitio; lo que no puede es
  cambiarla el atajo. Mira también que han pasado por las dos clases de
  pieza.
- Fuera del repositorio, antes y después del cambio, la huella de **todas las
  mallas** de los diecinueve aeródromos montados enteros —236 mallas, con sus
  atributos, índices y grupos—: iguales.

**Lo que ahorra**, en la mesa y sin estrangular, `createAerodrome` de Barajas
con el mismo instrumento que H23a, seis montajes seguidos en el mismo
proceso: **de 572–665 ms a 359–391**. Es más de lo que el perfil de H23a
daba a las dos cosas —67 ms la cota repetida, 56 los objetos y 14 juntarlos—;
lo de más es, muy probablemente, la basura de cincuenta y seis mil
geometrías, que aquel perfil cargaba al recolector y no a la pintura.

Lo que queda del montaje, del perfil de V8 en la mesa, cinco montajes:
unos 320 ms por montaje, de los que la pintura de las calles (`rodadura`)
son 146 —eran 304 en el de H23a—: poner los trozos, 81, con la cota de cada
esquina dentro; `direccionCercana`, 35; las normales de una vez, 16; y mirar
si cada trozo cae en la pista, 9. Fuera de la pintura, las plataformas y
calles en polígono (`desdePoligono`) 69, partir lo largo 41 y la basura 43.

**En el navegador**, el arranque de `?escenario=barajas&leccion=despegue`
con la CPU ×4 y la Intel, el instrumento de H23a dentro de la misma sonda:
el paquete de `d94094e2` y el de esta rama, un navegador nuevo por carga y
alternando antes y después, en dos tomas el 17-11-2026. La primera, con la
tanda entera de vitest al lado y una primera carga en frío que no vale —la
de antes, que abrió la tanda, 10,2 s—; la segunda, con la máquina algo más
tranquila al empezar y la carga subiendo al final.

| Barajas ×4, por parejas | Juego creado, antes → después | Segundo cuadro |
|---|---|---|
| Toma 1, vuelta 2 | 6,79 → 6,56 s | 8,20 → 8,22 s |
| Toma 1, vuelta 3 | 6,46 → 5,84 s | 7,87 → 7,27 s |
| Toma 2, vuelta 1 | 6,52 → 6,00 s | 8,38 → 7,44 s |
| Toma 2, vuelta 2 | 6,93 → 5,78 s | 9,03 → 7,24 s |
| Toma 2, vuelta 3 | 7,84 → 7,48 s | 9,89 → 9,16 s |
| Toma 2, vuelta 4 | 7,60 → 8,08 s | 9,60 → 10,15 s |

En cinco de las seis parejas, después llega antes. La mediana de la
diferencia es **casi medio segundo menos hasta el juego creado** (0,44 s) y
**dos tercios hasta el segundo cuadro** (0,67 s). Es algo más de la mitad de
lo que daría la mesa multiplicada por cuatro —unos 230 ms, casi un segundo a
×4—, y con esta máquina compartida, dos cargas seguidas de lo mismo se llevan
medio segundo: el sentido es claro, la cifra exacta no.

### El programa del suelo de la isla vecina, compilado antes de hacer falta

H9c lo dejó medido: tras un salto en El Hierro, con la CPU ×4 y la Intel, un
programa nuevo de `MeshLambertMaterial` —el suelo con foto— que se compilaba
en el primer cuadro y esperaba en `getProgramInfoLog` de 64 a 256 ms. Le pasa
al suelo de cada isla vecina cada vez que le llega algo que le cambia el
sombreado —su foto (`ponerFoto`), el fundido con la foto del horizonte
(`fundirConElHorizonte`) y las teselas (`vestirConTeselas`)—, y three no lo
compila hasta que la isla entra en el cuadro: al saltar, al virar hacia ella
o al despegar en su dirección.

Lo hecho: `prepararElSuelo`, en `game.ts`, le pide a three el programa
**en cuanto cambia**, con `renderer.compile` de la malla del suelo y las luces
y la niebla de la escena, que es con lo que se va a dibujar. La tarjeta lo
enlaza por su cuenta y nadie le pregunta si ha terminado hasta que la isla
entra en el cuadro. Lo llaman las tres cosas: al llegar la foto, al fundirla
con el horizonte y, desde las teselas, al vestirla (`alVestir`, en
`SueloConTeselas`). Si la van a vestir de teselas en el siguiente cuarto de
segundo, se espera a eso, para no compilar uno que no se usaría.

Es `compile` y no `compileAsync`: hacen lo mismo, pero el segundo además
pregunta cada diez milésimas si el programa está, y esa pregunta revienta si
entretanto se tira el material, que pasa al cambiar de mundo. Aquí no hay nada
que esperar.

**Que sale con la llave del dibujo de verdad**, que era lo que H9c no pudo
comprobar: three busca el programa por una llave hecha con el material, la
malla, las luces, la niebla y el estado del pintor; si la de `compile` no
fuera la del dibujo, el primer cuadro compilaría otro. Mirado en el
navegador, abajo: con `prepararElSuelo`, el programa del suelo de la isla
vecina ya está en la lista de programas de three antes del salto, y al saltar
encima de ella no aparece ninguno nuevo para el suelo. Si la llave no casara,
saldría otra vez. Y solo hay **uno** de más antes del salto, el bueno: no se
compila ninguno de paso —con foto y sin teselas, o sin fundido— que luego no
se use.

**Medido en el navegador**, el 17-11-2026, con la Intel y la CPU ×4. Una
sonda nueva sobre la de H9c (`medir-h23c.mjs`, en el directorio de trabajo de
H23c): el paquete de `d94094e2` y el de esta rama, compilados con
`NODE_ENV=development vite build` y servidos como ficheros quietos, un
navegador nuevo por carga y alternando antes y después. El Hierro, catorce
segundos quieto para que lleguen las fotos de las vecinas, el horizonte y las
teselas, y entonces la CPU ×4 y el avión puesto a 3.500 m **encima de La
Gomera**, la primera vecina, con su suelo en el cuadro desde el primero. Se
apunta el cuadro más largo del primer segundo, los programas que aparecen y
lo que tardan las llamadas de WebGL de programas (`linkProgram`,
`getProgramInfoLog` y sus primas, cronometradas). Tres vueltas; con la tanda
entera de vitest de esta rama corriendo al lado:

| Salto encima de La Gomera, ×4 | Antes | Después |
|---|---:|---:|
| Programas nuevos al saltar | 2 · 2 · 2 | **1 · 1 · 1** |
| De ellos, el del suelo (`…grano-del-suelo+fundido+teselas`) | sí, las tres | **ninguna** |
| Llamadas de programa, en los 5,2 s | 24 · 12 · 30 ms | **5 · 6 · 5 ms** |
| Cuadro más largo del primer segundo | 274 · 236 · 294 ms | **226 · 257 · 238 ms** |

El programa del suelo ya no se compila al saltar, y el tiempo parado en las
llamadas de programa baja de 12–30 ms a 5. El cuadro largo baja menos de lo
que H9c le daba al programa —de 274 a 238 ms en mediana—, porque **el resto
de ese cuadro no es el programa**: H9c midió de 64 a 256 ms de espera en
`getProgramInfoLog` con la traza de Chrome puesta, que pesa, y aquí, sin
ella, esa espera ha sido de 5 a 22. Lo que queda en ese cuadro de 230 ms está sin repartir; ver «Lo que
queda». El otro programa nuevo es un `MeshBasicMaterial` de algo de la isla
que no es el suelo, y ese sigue compilándose al verla.

### Lo medido sin cambiarlo: el salto a crucero y `ponerElAroDelPapi`

Con la misma sonda, en el paquete de esta rama: El Hierro, catorce segundos
quieto, la CPU ×4 y el perfil de CPU de V8 (una muestra cada 0,2 ms) durante
el segundo y medio que sigue a cada salto: a crucero —tres mil metros sobre
la pista, a 120 m/s y con el automático—, y a mirar la bandada, que es el de
H9c. Una vez sin peldaño y otra con `tramo=guyrami`, el de H9c. El perfil se
parte por cuadros —cada tramo seguido con el `frame` del juego en la pila—, y
de cada uno, lo que hay dentro. Todo a ×4.

**El salto en sí no cuesta**: lo que hace `colocar` con el piloto automático
y la ventanilla son 4 ms. Lo que cuesta es **el primer cuadro después**:

| Primer cuadro tras el salto, ×4 | Sin peldaño | `tramo=guyrami` |
|---|---:|---:|
| A crucero | 111 ms | 131 ms |
| A la bandada | 93 ms | 73 ms |

Y en el de crucero, que es el largo, una cuarta parte sin peldaño y más de un
tercio con él es **maquetación forzada**: dos lecturas del tamaño de algo del HUD justo después de
cambiarlo, que obligan al navegador a recolocar la página entera en ese
momento.

- **La tarjeta de las teclas** (`colocarLaTarjeta`, en
  `ui/teclas-que-tocan.ts`): al cambiar la tecla que toca, se le quita la
  posición y se lee su caja con `getBoundingClientRect`, y después la de cada
  cosa que podría tapar. 37 ms sin peldaño y 43 con él, de ellos 29 y 36 en
  esa primera lectura.
- **La señal** (`medirse`, en `ui/senal.ts`): al cambiar lo que dice la
  señal, lee su alto para que el tutor se le suba encima. 14 ms con el
  peldaño, dentro de `decirElPaso`.

El resto del cuadro se reparte por el paso del juego sin nada que destaque:
el plan, la radio, el dibujo —11 ms de un programa nuevo que se estrena en ese
cuadro, sin peldaño—.

**`ponerElAroDelPapi` no está.** Sin peldaño no tiene ni una muestra; con
`tramo=guyrami`, 63 ms en el cuadro de la bandada… pero **colgando debajo de
él va `unPaso`**, que no se llama desde ahí: es una línea que le pasa al aro
dónde está el PAPI. Es el perfilador de V8 que, con el código minimizado y
metido en línea, le pone a un trozo del paso del juego el nombre de la
función de al lado. Lo que hay debajo es el paso: la radio, la marca del
motor, el plan, sin nada mayor de 7 ms. Los 98 ms que H9c le dio con la traza
son, muy probablemente, eso mismo; con lo que se ve aquí no hay nada que
arreglar en el aro.

### Lo que queda

- **El resto del cuadro largo al saltar encima de una isla vecina**, unos
  230 ms a ×4 sin el programa del suelo. Sin repartir: puede ser la primera
  subida de su malla a la tarjeta —la isla de cerca, con todos sus nudos—, lo
  que el juego recoloca o las teselas. Pide un perfil de ese salto como el de
  arriba.
- **El otro programa de la isla vecina**, un `MeshBasicMaterial` que se
  compila al verla. Compilar el grupo entero del vecino y no solo su suelo lo
  quitaría, a cambio de recorrer su aeródromo; no se ha probado.
- **Los dos `getBoundingClientRect` del primer cuadro tras el salto** —la
  tarjeta de las teclas y la señal—, cada uno con su maquetación forzada. Ver
  arriba.
- **La pintura**: lo que queda del montaje de Barajas está sin perfilar de
  nuevo. Del perfil de H23a, sin tocar: hacia dónde va la calle más cercana a
  cada punto de espera (`direccionCercana`, 38 ms de mesa, mira todos los
  tramos de todas las calles por cada punto), las plataformas en polígono y
  partir lo largo.
- De la lista de #190, sin tocar: decodificar las fotos de una pieza fuera
  del hilo principal y los reescalados de las teselas en un `Worker`.

## Enmienda H23e (17-11-2026): las dos maquetaciones forzadas del HUD, la calle más cercana y la espera de los sitios (#190)

Tres de las cosas que quedaban: las dos lecturas de tamaño del primer cuadro
tras saltar a crucero, que H23c dejó medidas; la calle más cercana a cada
punto de espera, del montaje de Barajas; y la excepción de los sitios con
modelo al cambiar de mundo, que H23c vio de pasada.

### Las dos lecturas del HUD, después de maquetar

H23c midió en el primer cuadro tras saltar a crucero, con la CPU ×4, dos
lecturas de tamaño justo después de escribir en el HUD: la de la tarjeta de
las teclas (`colocarLaTarjeta`, 37–43 ms, de ellos 29–36 en su primer
`getBoundingClientRect`) y la de la señal (`medirse`, 12–14 ms, en el
`getBoundingClientRect` del rincón). Cada una obliga al navegador a recolocar
la página en ese momento, con todo lo que el cuadro lleva escrito hasta ahí,
y luego otra vez al final del cuadro.

Lo hecho, en las dos: **se mide en la llamada de un `ResizeObserver`**, que
llega después de que el navegador haya maquetado el cuadro y antes de que lo
pinte. Ahí las medidas ya están hechas y leerlas no cuesta, y lo que se
escribe se pinta en ese mismo cuadro: nada pasa un cuadro fuera de su sitio.
Sin `ResizeObserver` —un navegador viejo— se mide en el momento, como antes.

- **La tarjeta de las teclas** (`PistaDeTeclas`, en `ui/teclas-que-tocan.ts`).
  Al cambiar la tecla, al cambiar la pantalla y en la vuelta de cada treinta
  cuadros, se escribe ya lo de antes de medir —la tarjeta en su sitio de
  siempre, arriba y sin encoger, lo mismo que hacía antes de leer— y se
  empieza a observarla. Observar algo nuevo hace que el observador lo cuente
  en la siguiente maquetación aunque no haya cambiado de tamaño; en esa
  llamada se coloca el dedo, si toca, y la tarjeta, **con la misma regla y en
  el mismo orden**, y se deja de observar. La única diferencia es qué página
  ve la regla: antes, la de mitad del cuadro, sin lo que se escribía después
  —la señal que salía en ese mismo paso, por ejemplo—; ahora, la del cuadro
  entero. Lo que cambie de tamaño sin pedirlo lo sigue recogiendo la vuelta de
  cada treinta cuadros.
- **La señal** (`Senal`, en `ui/senal.ts`). Se observa su caja siempre: el
  observador llama al salir la tarjeta, al irse y al cambiar de tamaño, que
  son justo las veces que el rincón cambia; si cambia lo que dice y no lo que
  ocupa, no hay nada que medir. De paso, `medirse` ya no escribe
  `--senal-alto` ni `--senal-ancho`: no los leía nadie —ni la hoja ni el
  código; el tutor y la luz de la torre se colocan con `--rincon-alto` y
  `--rincon-izquierda`—, y cada variable que cambia en la raíz del HUD hace
  mirar otra vez el estilo de todo lo que cuelga de ella.

Sin DOM en vitest —no hay `jsdom` ni otro, y no se mete una dependencia para
esto— no hay prueba de mesa que valga: una página sin maquetar no fuerza nada.
Se comprueba en el navegador, abajo, y con `npm run carteles`, que mira que
la tarjeta de las teclas y la señal caigan donde deben en la tablet y en el
teléfono tumbado.

### La calle más cercana a cada punto de espera, por una rejilla

Las dos barras de cada punto de espera se orientan con la calle más cercana,
porque OpenStreetMap da el punto y no su dirección: el tramo de punto medio
más cercano, y en un empate, el primero de la lista. `direccionCercana`
recorría todos los tramos de todas las calles por cada punto —en Barajas, los
3.386 tramos de sus 756 calles por cada uno de sus 293 puntos—.

Ahora (`TramosCercanos`, en `world/calle-mas-cercana.ts`) los puntos medios se
reparten una vez en celdas de 64 m y se mira por anillos desde la del punto,
hasta que lo que queda sin mirar está más lejos que lo mejor encontrado, con
un milímetro de holgura para el redondeo de repartir. **Exacto por
construcción**: la misma cuenta con `Math.hypot` sobre los mismos `double`,
el empate deshecho por el índice, y con coordenadas que no son números finitos
o enormes, la vuelta de antes tal cual. Y comprobado: `calle-mas-cercana.test.ts`
lo compara con la cuenta de `5ebf7a7d` en los 384 puntos de espera de todos los
campos y en más de ocho mil puntos sueltos alrededor —dentro, fuera de la
rejilla, muy lejos, en el punto medio de un tramo y a medio camino entre dos,
que es donde caen los empates—, con `Object.is` en cada número, y en un empate
hecho a mano.

En la mesa, sin estrangular, los 293 puntos de Barajas: **de 36–40 ms a
0,6–2,8 ms**, montar la rejilla incluido —0,6 a 0,9 en cuatro de las cinco
vueltas—, seis vueltas en el mismo proceso; la primera, en frío, 58 y 3,9. `createAerodrome` de Barajas, con el mismo
instrumento de H23a y H23c, queda en 331–396 ms; H23c lo dejó en 359–391, en
otra tanda y con la máquina de otra manera, así que la diferencia es del orden
del ruido y no se da como medida.

### Los sitios con modelo, sin excepción al cambiar de mundo

`SitiosConModelo` esperaba a la tarjeta con `renderer.compileAsync` de three:
compila los programas de cada material y pregunta cada diez milésimas, desde
un temporizador, si ya están enlazados. Si el material se tira mientras tanto,
three ya ha borrado su fila y la pregunta es `undefined.isReady()`: **una
excepción en un temporizador, que no recoge nadie, y una promesa que no se
cumple nunca**. Pasa al cambiar de mundo, porque `soltarTodo` tira el material
con el que `calentar` compila en vacío el sombreado de los sitios, y esa espera
puede seguir en marcha.

Lo hecho: `compilarYEsperar` (`world/compilar-y-esperar.ts`), lo mismo que
`compileAsync` y en el mismo orden —`compile` con las luces y la niebla de la
escena, la primera pregunta ya si la tarjeta compila en paralelo y a las diez
milésimas si no—, pero **un material tirado deja de esperarse** —se le escucha
el `dispose`, y lo que no tenga programa en las tablas cuenta como listo— y
**la espera tiene plazo**, cinco segundos: con la tarjeta perdida, `isReady` no
dice nunca que sí, y `bajar` no volvería a bajar ningún otro sitio. No es
`compile` a secas, como en el suelo de la isla vecina: aquí sí hay algo que
esperar, porque un sitio se cuelga de la escena cuando su programa ya está, y
si no, el primer dibujo espera a la tarjeta (ver `bajar`).

`compilar-y-esperar.test.ts` lo prueba con un pintor de mentira que lleva las
tablas como three: que espera hasta que el programa está, que tirar el
material a media espera ni revienta ni deja la promesa colgada, que una fila
borrada sin aviso cuenta como lista, el plazo y la primera pregunta sin
compilación en paralelo.

### Lo medido en el navegador

El instrumento de H23c, adaptado (`medir-h23e.mjs`, en el directorio de
trabajo de H23e): el paquete de `5ebf7a7d` y el de esta rama, compilados con
`NODE_ENV=development vite build` y servidos como ficheros quietos, la tarjeta
Intel, un navegador nuevo por carga y alternando antes y después. El 17-11-2026,
con la máquina a una carga de 5 a 7 y sin vitest al lado.

**El salto a crucero**, el de H23c: El Hierro, catorce segundos quieto, la CPU
×4 y el avión a tres mil metros sobre la pista, a 120 m/s y con el
automático. Se apunta el cuadro más largo del primer segundo, con el perfil de
V8 de cada carga —qué se va en lecturas de maquetación dentro de él y de
quién— y lo que el propio navegador da como maquetación forzada por guion en
sus cuadros largos (`long-animation-frame`, `forcedStyleAndLayoutDuration`).
Tres vueltas sin peldaño y tres con `tramo=guyrami`:

| Primer segundo tras saltar a crucero, ×4 | Antes | Después |
|---|---:|---:|
| Sin peldaño: cuadro más largo | 186 · 175 · 165 ms | **133 · 152 · 147 ms** |
| · maquetación forzada | 46 · 52 · 36 ms | **11 · 13 · 11 ms** |
| · lecturas de `colocarLaTarjeta` y `medirse` en el perfil | 33 · 23 · 22 ms | **0 · 0 · 0 ms** |
| Con `tramo=guyrami`: cuadro más largo | 170 · 158 · 143 ms | **154 · 146 · 203 ms** |
| · maquetación forzada | 35 · 36 · 32 ms | **12 · 12 · 15 ms** |

Las dos lecturas del cuadro han desaparecido del perfil en las seis cargas, y
el cuadro largo baja, en mediana, de 175 a 147 ms sin peldaño y de 158 a 154
con él, con una carga de después de 203 ms que no se parece a las otras dos.

Lo que queda como forzada después, de 11 a 15 ms, **no es una lectura de
más**: es la llamada del observador de la señal, que en el cuadro del salto
llega justo después de la del HUD (`medirLaBarra`, que observa el rincón y se
creó antes). Esa escribe `--rincon-alto`, porque el rincón ha crecido con la
señal, y la primera lectura que viene detrás paga el estilo nuevo del HUD,
que el navegador tendría que rehacer igual antes de pintar. En el perfil, lo
único que corre entre la maquetación del cuadro y esa lectura es la llamada
del HUD, cuando llega a verse: escribir una variable son microsegundos.

**Tirar un material mientras se espera a la tarjeta**, la excepción de los
sitios: El Hierro montado, cuatro veces un material nuevo —con su propia llave
de programa, para que la tarjeta tenga que enlazarlo— pasado al `preparar` de
los sitios y tirado en el acto. Con el paquete de antes, **las cuatro dan
«Cannot read properties of undefined (reading 'isReady')»** desde el
temporizador y ninguna promesa se cumple; con el de después, las cuatro se
cumplen y no hay ningún error.

**`npm run carteles`**, con el árbol de esta rama: 773 de 773. Entre ellas,
dieciséis de la tecla que toca —sale, cabe y no pisa el cuadro, los mandos ni
los avisos— y dieciséis de la señal y el tutor, que no se pisan, en Taguato y
en Guyrami, en la tablet y en el teléfono tumbado, con el dedo y sin él. De
pie no hay vuelo que mirar: sale el cartel de girar la pantalla, y también
está bien. Y la tanda entera de vitest: 488
ficheros, 9.951 pruebas bien y 28 saltadas.

### Lo que queda de #190

- **Decodificar las fotos de una pieza fuera del hilo principal y los
  reescalados de las teselas en un `Worker`**, de la lista de #190: sin tocar.
- **El resto del cuadro largo al saltar encima de una isla vecina**, unos
  230 ms a ×4 (H23c), sin repartir; y **el otro programa de la isla vecina**,
  un `MeshBasicMaterial` que se compila al verla.
- **El primer cuadro tras saltar a crucero** queda en 133–154 ms a ×4 —y una
  carga de 203—, y lo que es guion dentro de él, por el paso del juego —el
  plan, la radio, el señalero, las luces de aviso, el dibujo—, sin nada mayor
  de 8 ms.
- **El montaje de Barajas**, del perfil de H23c: las plataformas y calles en
  polígono, 69 ms de mesa; partir lo largo, 41; y la basura, 43. Sin tocar.
- De H23a: medir el salto del vuelo largo en el navegador con la rejilla
  horneada, Barajas otra vez en el navegador sin vitest al lado, lo que queda
  de elegir el puesto y la comprobación de lo horneado en vitest, que es una
  decisión.

**Si #190 se puede cerrar**: de lo que pedía, está hecho o descartado con
medida todo menos las dos cosas del `Worker` —decodificar las fotos y los
reescalados—. Barajas arranca bastante antes, pero elegir el puesto y montar el
aeródromo siguen costando; las rejillas de los vecinos y de los saltos se
bajan horneadas; el programa del suelo de la isla vecina se compila antes;
`ponerElAroDelPapi` no era el aro (H23c); y la imagen al ponerse en crucero ya
no lleva las dos maquetaciones forzadas. Se puede cerrar abriendo una para lo
que queda: el `Worker`, el cuadro largo sobre la isla vecina y su otro
programa.

## Enmienda H247 (10-12-2026): la huella del pavimento, sin la franja del borde

Desde la enmienda H247 del ADR 0022, el borde del mapa fino se funde con lo de fuera en los dos kilómetros junto a
él, y eso hace que esa franja dependa de cómo se monte el campo: de salida, con su horizonte; de vecino, con el
horizonte de casa; y sin nada en las pruebas. La huella de la rejilla horneada leía el mapa de alturas entero, así
que la de un campo montado de vecino ya no era nunca la del fichero y la rejilla se hacía en el navegador sin avisar,
que es lo que esta decisión quería evitar. Lo vio `pavimento-de-los-vecinos.test.ts` en los diecinueve campos, en la
ronda de cierre y no en el encargo.

Ahora la huella lee solo los nudos que la franja no toca nunca, con uno de margen (`nudosDeLaFranja` en `Terrain`),
y la horneada solo vale si cae entera dentro de ellos. La versión del horneado pasa a 2 y los diecinueve ficheros se
han vuelto a hornear: fuera de la cabecera, las diecinueve rejillas salen idénticas byte a byte a las de antes, o sea
que fundir el borde no ha movido ni un centímetro de pavimento. La prueba monta además cada campo como lo monta el
juego de vecino, con el borde fundido con lo de fuera, y pide la misma huella.

## Enmienda H263 (13-12-2026): los dos tirones al saltar, repartidos, y dos cosas hechas antes (#198)

Lo que quedaba de #190 y pasó a #198: el cuadro largo al saltar encima de una isla vecina, sin repartir, y el otro
programa de esa isla; el primer cuadro tras saltar a crucero, con el guion «sin nada mayor de 8 ms» y lo demás sin
repartir; y el `Worker` de las fotos y los reescalados.

### Lo medido otra vez, y repartido

Desde H23c ha cambiado mucho —las ondas de montaña, las lenticulares, las calles de nubes, el bucle propio, lo
transparente en una pasada—, así que se midió antes de tocar nada. Una sonda nueva (`medir-saltos.mjs`, en el
directorio de trabajo del encargo), sobre la de H23c: la compilación con `NODE_ENV=development vite build`, servida
como ficheros quietos con las teselas, Chrome sin cabeza con la Intel —`ANGLE (Intel, Mesa Intel(R) Iris(R) Xe
Graphics (RPL-P), OpenGL 4.6)`—, un contexto nuevo por carga. El Hierro con `leccion=despegue`, catorce segundos
quieto a ×1, la CPU ×4 y el salto dentro de un `requestAnimationFrame`: **a crucero**, tres mil metros sobre la pista,
a 120 m/s y con el automático, el de H23c; y **encima de La Gomera**, a 3.500 m sobre su pista, con su rumbo. Se
cuentan los cuadros desde un segundo antes hasta tres después, con el perfil de V8 cada 0,2 ms —casado con
`performance.now` por una marca: un bucle ocupado con nombre—, las llamadas de WebGL cronometradas, los programas que
aparecen y se van, y lo que el navegador da del cuadro como `long-animation-frame`.

| ×4, `b8d9b3c9` | Cuadro largo | Cuadros de alrededor |
|---|---:|---:|
| A crucero | 187,5 · 151,6 · 151,0 ms | 12,0 · 11,5 · 11,7 ms |
| Encima de La Gomera | 307,0 · 321,4 · 289,5 ms | 11,7 · 11,4 · 11,3 ms |

El de crucero está donde lo dejó H23e (133–154). El de la isla vecina ha crecido desde los 230 de H23c, y el perfil
dice por qué. Repartidos, de la primera carga de cada uno —las otras dos dan lo mismo con diez milisegundos arriba o
abajo—:

**A crucero, 188 ms.**

- El fotograma del juego, 103: dos pasos del juego, 68, sin nada mayor de 10 —la radio, anunciar, el plan, las
  teclas, el piloto automático—; y el dibujo, 35, de los que casi 30 son **dos programas que se estrenan**: dos de
  Lambert con instancias —una con color por instancia— que desde el puesto no habían entrado nunca en el cuadro.
- **La maquetación del HUD, fuera del fotograma del juego**, 61: la llamada del `ResizeObserver` de la barra
  (`medirLaBarra`), 34, con tres `getBoundingClientRect` de 10 u 11 ms cada uno —el navegador la da como forzada
  entera, 33 de 35—, y el repartidor del HUD (`ui/reparto.ts`), 27, en su propio `requestAnimationFrame`, 24 de ellos
  forzados.
- Lo que no es guion —estilo, maquetación, el resto—, unos 20.

Eso es lo que H23e dejó «sin repartir»: no estaba en el paso del juego.

**Encima de La Gomera, 307 ms.**

- **El cambio de campo**, unos 105: al llegar a la isla de enfrente el juego monta allí su tráfico y su plan, y la
  radio lo pregunta en ese mismo fotograma. Si allí hay una sola calle (`unaSolaCalle`, una búsqueda de ruta de cada
  boca de la pista a cada puesto, con el grafo de sus calles armado de nuevo), 50; quién le tapa la salida a quién,
  15; elegir el puesto de salida en La Gomera por primera vez (`paresDeSalida`, desde el señalero), 22 a 25; montar
  el campo, 7.
- **Las ondas de montaña**, 36 a 51 (`prepararElEspectro`, en `flight/ondas.ts`), al cambiar de sitio. No entraba en
  el encargo.
- El dibujo, 33, de los que unos 18 son dos programas de `MeshBasicMaterial` —el «otro programa» de H23c, que eran
  dos—: de cosas que ya estaban en la escena y no habían entrado nunca en el cuadro, una de ellas con textura. Uno
  tiene la misma llave que otro que three suelta en el mismo salto —lo sueltan los dos saltos, cuatro programas cada
  vez—.
- La maquetación del HUD, 48 —la barra, 32; el repartidor, 16—.

No es la subida de la malla de la isla —`bufferData`, 1,3 MB en 1 ms— ni las fotos: en ninguno de los dos cuadros
hay `texImage2D`, y las teselas ya se decodifican y se reescalan fuera del hilo principal con `createImageBitmap`
desde el punto 166. Lo que queda de ese punto de #198 es la foto de una pieza de cada sitio, que se sube al llegar,
con el avión en el puesto (`subirLaFotoYa`, H9c), y no al saltar.

### Lo hecho

Dos cosas que se calculan siempre igual y se pueden hacer antes, sin cambiar lo que se ve.

**El suelo del tráfico de cada campo, uno por aeródromo y por pista en uso** (`SuelosDelTrafico`, en
`world/suelos-del-trafico.ts`). `sueloDelTrafico` arma el grafo de las calles y apunta sus cuentas la primera vez que
se le preguntan; el juego lo armaba otra vez cada vez que montaba el tráfico de un campo. Ahora se guarda uno por
aeródromo y por lo único que lee de la pista —el centro, el rumbo, el largo y el umbral desplazado— y el ancho; la
altura del sol se le sigue preguntando cada vez, que es lo único que cambia con la hora. Y el de cada vecino se arma,
y se le pregunta la calle única, **en un rato libre del navegador** (`requestIdleCallback`), un vecino por rato: al
arrancar y cada vez que a un vecino le llega su parte, que puede cambiarle la cabecera; si al llegar la cabecera es
otra, se arma entonces, como antes. Es la misma cuenta con los mismos datos, así que da lo mismo hacerla antes:
`suelos-del-trafico.test.ts` lo compara con uno recién armado en La Gomera, El Hierro y Tenerife Norte, por las dos
cabeceras, y mira que la misma pista en otro objeto —el juego le añade la senda— no lo vuelve a armar.

**Los programas de lo que aún no ha entrado en el cuadro, pedidos en un rato libre** (`compilarLoQueNoSeHaVisto`, en
`game.ts`). Es lo que H23c hizo con el suelo de la isla vecina, para todo lo demás: se recorre la escena, se apartan
las cosas que llevan un material sin programa todavía —three apunta en sus propiedades los programas de cada
material— y se le piden a three con `compile`, con las luces y la niebla de la escena, que es la llave del dibujo de
verdad. Lo ya compilado ni se toca. Se mira al arrancar y cada cinco segundos mientras se juega, porque hay cosas que
llegan después —la ciudad, los sitios con modelo—, y cuesta un recorrido de la escena.

### Lo medido después

Con la misma sonda, el paquete de `b8d9b3c9` y el de esta rama, alternando antes y después en cada vuelta y en orden
cambiado, tres vueltas de cada salto, el 13-12-2026 a medianoche, con otros bancos de navegador en la máquina antes y
después de la tanda —no a la vez: hay un candado— y una carga de 6 a 7.

| ×4 | Antes | Después |
|---|---:|---:|
| A crucero: cuadro largo | 169,4 · 169,4 · 176,4 ms | **171,3 · 153,0 · 139,7 ms** |
| · programas que se estrenan en él | 2 · 2 · 2 | **0 · 0 · 0** |
| · el dibujo, en el perfil | 36 · 31 · 27 ms | **16 · 14 · 10 ms** |
| · cuadros de alrededor | 11,8 · 12,5 · 14,6 ms | 14,4 · 12,1 · 13,9 ms |
| Encima de La Gomera: cuadro largo | 344,9 · 305,9 · 321,7 ms | **271,0 · 306,9 · 253,7 ms** |
| · la calle única, en el perfil | 53 · 52 · 55 ms | **0 · 0 · 0 ms** |
| · programas que se estrenan en él | 2 · 2 · 2 | **0 · 1 · 0** |
| · el dibujo, en el perfil | 32 · 24 · 25 ms | **16 · 16 · 14 ms** |
| · cuadros de alrededor | 14,0 · 13,9 · 12,6 ms | 11,8 · 13,0 · 12,5 ms |

Lo que se quitó se ha ido entero y en las seis cargas: la calle única ya no está en el cuadro de la isla vecina, y los
dos programas de cada salto tampoco. El programa que queda en una carga de La Gomera es otro, de puntos, que en las
otras dos no sale: algo que no tenía programa todavía en la última vuelta de mirar —son cada cinco segundos— o que se
crea en el mismo salto. En mediana, el cuadro largo baja **de 322 a 271 ms encima de La Gomera** y **de 169 a 153
a crucero**. El primero es lo que se esperaba —50 de la calle única y unos 15 de los programas, menos el ruido—; el
segundo, algo menos que los 15 a 25 que se le quitan al dibujo, porque en esta máquina dos cargas de lo mismo se
llevan veinte milisegundos en lo demás del cuadro —la maquetación del HUD, de 31 a 41—. Los cuadros de alrededor no
cambian: lo que se hace en ratos libres no se ve en la mediana.

**Que no cambia lo que se ve.** La calle única es la misma cuenta con los mismos datos, hecha antes; la prueba la
compara con la de un suelo recién armado. Y `compile` es lo que el dibujo haría con ese material la primera vez que
entrase en el cuadro, con la misma llave: no cambia el programa, cambia cuándo se pide.

**El banco de rendimiento**, con la Intel (`OGA_GPU=1 verificar-rendimiento.mjs tenerife-norte`), con esta rama:
todo dentro y sin un `✗` —a ×4, el puesto en 10,3 ms de mediana, en el aire 13,1, en crucero 10,6, en la nube 10,7 y
mirando a la bandada 11,9—, y ningún material recompilado en ninguno de los cinco sitios.

**Lo que no se ha comprobado.** El vuelo entero de Tenerife Norte a La Palma con el JAZ 60 —el que cambia de isla en
vuelo— se paró a los dos minutos, en la lista de antes de despegar, porque hacía falta la máquina para otra cosa: no
hay vuelo entero con esta rama. Tampoco han corrido las pruebas de vitest que tocan el tráfico y la radio
(`turno-de-pista`, `salida-tapada`, `secuencia-de-llegadas` y las demás que miran `ponerTrafico` o la calle única):
se quedaron esperando sitio en la máquina; solo `suelos-del-trafico.test.ts`, que pasa entera. Y no se ha medido
aparte lo que cuesta la primera vuelta de `compilarLoQueNoSeHaVisto` en el puesto, más allá de que el banco de
rendimiento no la ve.

### Lo que queda de #198

- **La maquetación del HUD en cada salto**, la parte más grande que queda en los dos: 45 a 60 ms a ×4. La llamada del
  `ResizeObserver` de la barra (`medirLaBarra`) lee una caja, escribe una variable de la hoja y lee la siguiente, y
  cada lectura detrás de una escritura rehace la maquetación del HUD entero: tres veces, de 10 a 13 ms cada una. No es
  un orden que se pueda cambiar sin más: el rincón se coloca con el alto de la barra (`.rincon`, `top`) y con el ancho
  de la columna (`right`), y `reservarArriba` lo mide después. Reordenarlo pide repasar regla a regla qué lee cada
  medida; leer todas las cajas antes de escribir quitaría dos de las tres. Y el repartidor (`ui/reparto.ts`), 15 a
  27 ms en su propio `requestAnimationFrame`, casi todo maquetación forzada.
- **Las ondas de montaña al cambiar de sitio** (`prepararElEspectro`, en `flight/ondas.ts`): 31 a 51 ms en el cuadro
  de la isla vecina. No entraba en este encargo.
- **El resto del cambio de campo**: elegir el puesto de salida del vecino la primera vez (`paresDeSalida`, desde el
  señalero), 22 a 39 ms; quién le tapa la salida a quién en el tráfico (`retenidos` → `quienTapaSuSalida`), 17 a
  27 ms, que con el suelo ya armado sigue buscando sus rutas; montar el campo, 7. Lo primero se puede preparar como la
  calle única —es el par puesto y espera del plan del vecino, y depende de la pista en uso y de la hora—; lo segundo
  depende de dónde están los demás en ese momento.
- **El segundo cuadro tras el salto**, que también es largo: 92 a 116 ms a crucero y 143 encima de La Gomera, sin
  perfilar.
- **Lo que se crea en el mismo salto** —las luces del vecino se montan al acercarse (`ponerLucesDelVecino`)— no
  puede tener el programa pedido antes, porque su material no existe hasta entonces. Si su llave ya la tiene otro, no
  cuesta nada; si no, como los puntos de una carga de La Gomera, se compila en el cuadro.
- **El `Worker` de las fotos y los reescalados**: en los cuadros de los dos saltos no hay ni una subida de foto
  —ningún `texImage2D`—, y las teselas ya se decodifican y reescalan fuera del hilo principal. Lo que queda es la foto
  de una pieza de cada sitio, que se sube al llegar con el avión en el puesto (`subirLaFotoYa`, H9c: unos 229 ms a ×4
  por foto, de ellos la decodificación del JPEG). Sacarla del hilo principal con `createImageBitmap` costaría unos
  ciento cincuenta megas más en la tablet con El Hierro y sus dos vecinas (H9c), y no toca los saltos.

## Enmienda de la tanda 131 (14-12-2026): la barra del HUD, medida entera antes de escribir (#198)

### Lo hecho

`medirLaBarra` (en `ui/hud.ts`) medía la barra, escribía su alto en la hoja, medía la columna de mandos, escribía sus
tres variables, medía las vistas y escribía las suyas. Cada medida detrás de una escritura le hacía al navegador
rehacer la maquetación del HUD entero. Ahora mide todo de una vez (`medir`) y escribe después (`escribirTodo`).

Eso solo vale si lo que se mide no lee lo que se escribe, y se ha mirado regla a regla en la hoja. Las variables
escritas (`--alto-de-la-barra`, `--columna-*`, `--vistas-*`) y las que se arman con ellas en `.hud` (`--franja`,
`--lee-izquierda`, `--lee-derecha`, `--debajo-del-rincon`, `--aparte-arriba`) las leen el rincón, el cuadro, el mapa,
el tutor y lo que se lee. Ninguna regla de la barra, la columna, las vistas o los botones de antes de arrancar lee
ninguna de ellas. La columna sí baja con el alto del rincón (`--rincon-alto`), pero ese lo escribe `reservarArriba`,
que sigue midiendo después, porque el rincón se coloca con lo escrito. `medir-antes-de-escribir.test.ts` lo comprueba
contra la hoja, siguiendo también las variables derivadas, y falla si una regla nueva de lo medido lee una de ellas.

### Lo medido

Con la sonda de los saltos (`medir-saltos.mjs`, de H263), la CPU ×4 y la Intel. Se compararon dos compilaciones de
desarrollo de la misma rama, sin y con el cambio, alternadas, en tres cargas de cada salto. Tres de las doce cargas
salieron con la máquina ocupada (la mediana de los cuadros de alrededor, al doble) y no se cuentan. En las otras, la
llamada del `ResizeObserver` de la barra en el cuadro largo:

| | Antes | Después |
|---|---|---|
| Lo que tarda | 40 a 58 ms (media 47) | 28 a 36 ms (media 31) |
| De ello, maquetación forzada | 32 a 49 ms (media 39) | 21 a 28 ms (media 24) |

Es un tercio menos, no los dos tercios que se esperaban de quitar dos de las tres lecturas. Lo que queda es la
maquetación del propio cuadro, que la primera medida tiene que hacer igual, y la de `reservarArriba` detrás de
escribir. El cuadro largo entero baila demasiado con la máquina compartida para decir más (a crucero, 152-188 ms
antes y 123-160 después).

### Lo que queda

- **`reservarArriba`**, que mide el rincón ya colocado con lo escrito: es la que queda forzada, y es de verdad
  posterior. Solo se quitaría sabiendo el sitio del rincón sin medirlo.
- **El repartidor** (`ui/reparto.ts`), de 14 a 21 ms forzados por salto en su propio `requestAnimationFrame`. Prueba
  sitios y mide cada prueba: es su forma de trabajar y no un orden que se pueda cambiar.
- Lo demás de «Lo que queda de #198» de H263 sigue como estaba.

## Enmienda H266 (14-12-2026): lo que queda del salto a La Gomera, en trozos y hecho antes (#198)

Lo que quedaba de #198 en el paso del juego, en el cuadro de saltar de El Hierro a encima de La Gomera: el espectro
de las ondas de montaña, elegir el puesto de salida de allí la primera vez y quién le tapa la salida a quién en el
tráfico.

### Lo medido antes, y repartido

Con la sonda de los saltos de H263, la compilación de desarrollo de `6575f701`, la CPU ×4 y la Intel, tres cargas de
cada salto, todas con los cuadros de alrededor por debajo de 15 ms:

| ×4, `6575f701` | Cuadro largo | Cuadros de alrededor |
|---|---:|---:|
| Encima de La Gomera | 219,1 · 236,1 · 254,1 ms | 12,2 · 12,1 · 12,0 ms |
| A crucero | 154,2 · 136,2 · 133,9 ms | 13,0 · 12,5 · 12,9 ms |

Repartido el de La Gomera, en las tres cargas:

- **Las ondas de montaña** (`prepararElEspectro`), 31 a 45 ms: muestrear el relieve con la ladera, 8; el máximo de
  alrededor de cada nudo, de 6 a 9; las dos medias de la base, de 4 a 12; la FFT, de 4 a 5; y lo de cada número de
  onda, de 6 a 8. Los demás trozos de la cuenta son de 1,7 a 2,6 ms en Node (H254 a H256), del orden de 7 a 10 a ×4.
- **Elegir el puesto de salida de La Gomera** (`mudarElPlanSiCambiaDeCampo` → `colocarSenalero` → `puestoDeSalida`
  → `parDeSalida`), 22 a 28: las búsquedas de ruta (`rodajesDesde` y las de cada puesto a cada espera), de 16 a 22, y
  lo que se remonta en cada espera (`pistaParaRemontar`), de 4,5 a 5,5.
- **Quién le tapa la salida a quién** (`retenidos` → `quienTapaSuSalida`), 16 a 18: trazar los caminos del primer
  tipo del tráfico de allí, 14 —la salida, 10; la llegada, 3—, y la forma de su circuito, 2.
- Montar el campo, 6; el dibujo, unos 13; y fuera del paso del juego la maquetación del HUD, unos 45, que no entraba.

A crucero no sale ninguna de las tres: es el testigo.

### Lo hecho

**El espectro de las ondas, en cinco trozos** (`prepararElEspectro`, en `flight/ondas.ts`). Era el primer trozo de
la cuenta, y el más caro: muestrear el relieve con la ladera, el máximo de alrededor de cada nudo, la base de la capa
con sus dos medias, la FFT del relieve y lo de cada número de onda, todo en el cuadro en que la cuenta empieza, que
al saltar es el del salto. Ahora cada pieza va en su paso del juego (`TROZOS_DEL_ESPECTRO`), la más cara de unos 8 a
12 ms a ×4, como un trozo de niveles. Es la misma cuenta en el mismo orden y con los mismos números: lo que pasa de
un trozo al siguiente vive en la obra (`suelo`, `base`) y en los búferes del relieve crudo y su espectro, que nadie
más toca hasta que la obra acaba o se tira por otra. La cuenta tarda cuatro cuadros más en estar lista —de 22 a 26
trozos sin inversión—, unos 70 ms a 60 cuadros por segundo, y mientras tanto se sigue leyendo el campo de antes,
como siempre. La prueba de lo que cuesta cuenta esos trozos con la constante y no con un dos fijo.

**Las rutas del puesto de salida de cada vecino, buscadas antes de llegar** (`prepararLaSalidaEn`, en
`world/plan-de-vuelo.ts`). Al mudarse el plan a la isla de enfrente, el señalero se coloca en el puesto de salida de
allí, que se elegía en ese fotograma: unas decenas de búsquedas de camino, de cada puesto a cada espera y la vuelta
desde donde se para quien aterriza. Ahora el juego se las pide a un plan gemelo, que no se ve, en un rato libre del
navegador, detrás del suelo del tráfico de ese vecino (`prepararLosSuelosDeLosVecinos`, en `game.ts`): al arrancar,
cada vez que a un vecino le llega su parte y cada vez que el plan se rehace.

No se guarda el par elegido sino las rutas, porque lo demás no es de la pista ni de la hora: lo que se remonta y las
vueltas de la entrada dependen de la pista que hace falta hoy (`pistaNecesariaHoy`), y esa cambia con el aire, el
viento del campo en que se está y lo que pesa el avión, que quema combustible por el camino. Eso se cuenta al llegar,
con el día de entonces, y con ello se elige como siempre (`elegirSalida`). Las rutas preparadas se usan solo si al
llegar son iguales la pista en uso, si se sale empujado (`deContacto`), los puestos posibles —que cambian con la hora,
y en una plataforma pequeña con el tráfico que hay aparcado— y las esperas; si no, se buscan entonces, como antes. Lo
que leen las búsquedas se ha mirado siguiendo las llamadas del plan: de lo que cambia, solo `deContacto` y, por los
puestos, la hora y el tráfico aparcado. `salida-preparada.test.ts` compara, en La Gomera, La Palma y Tenerife Sur, con
la avioneta, el turbohélice y el reactor de pasarela, el puesto, los pares que se miraron y la raya de un plan que se
muda con ellas contra uno que se muda sin ellas; con un día distinto al prepararlas y al llegar; y que con otra pista
o con otro `deContacto` no se usan.

**Quién le tapa la salida a quién** (`retenidos` → `quienTapaSuSalida`), no se ha tocado: depende de dónde estás tú
en ese instante.

Por qué no se puede hacer antes, con sus números. Los caminos de un tipo del tráfico se trazan la
primera vez que alguien los pregunta, y en el salto los pregunta la radio en el mismo fotograma en que se monta el
tráfico de La Gomera: son 14 de sus 16 a 19 ms. Se trazan con lo que el juego le da como tierra (`tierra`, en
`ponerTrafico`): los sitios que evitar —dónde está tu avión, dónde acaba tu raya y tu puesto—, tu raya entera, tu
puesto con tus alas y, en tierra, tu avión como ocupado. El tráfico aparca lejos de esos sitios (`lejosDe`, en
`world/suelo-del-trafico.ts`), así que el camino que sale depende de dónde estás tú en ese instante: hecho antes, desde
El Hierro, saldría con otro avión en otro sitio. Lo único que no depende de ti es la forma del circuito, unos 2 ms, y
no compensa una caché para eso.

### Lo medido después

Con la misma sonda, la compilación de `6575f701` y la de esta rama (`c017396e`), alternando antes y después en cada
vuelta y en orden cambiado, tres vueltas de cada salto, el 14-12-2026 a las 23 h, con una tirada de vitest de este
encargo corriendo al lado —en todas las cargas los cuadros de alrededor se quedan entre 11,8 y 13,7 ms—:

| ×4 | Antes | Después |
|---|---:|---:|
| Encima de La Gomera: cuadro largo | 234,5 · 236,1 · 253,3 ms | **185,3 · 184,6 · 168,2 ms** |
| · las ondas, en el perfil | 40,7 · 42,9 · 44,4 ms | **6,1 · 6,4 · 6,8 ms** |
| · elegir el puesto de salida | 23,2 · 23,8 · 23,1 ms | **7,2 · 7,8 · 7,0 ms** |
| · quién le tapa la salida a quién | 16,7 · 16,2 · 18,8 ms | 17,1 · 18,3 · 17,1 ms |
| · el segundo cuadro | 164,2 · 169,0 · 185,3 ms | 126,5 · 157,9 · 140,7 ms |
| · cuadros de alrededor | 11,8 · 11,8 · 12,1 ms | 12,0 · 11,9 · 12,3 ms |
| A crucero: cuadro largo | 139,2 · 135,8 · 136,6 ms | 136,0 · 136,2 · 137,1 ms |

En mediana, el cuadro largo encima de La Gomera baja **de 236 a 185 ms**, los 50 que se esperaban: unos 36 de las
ondas y unos 16 del puesto. A crucero no cambia, que es lo que tiene que pasar: allí no estaba ninguna de las dos. De
las ondas, en el cuadro del salto queda solo el primer trozo, muestrear el relieve; los otros cuatro caen en los
cuadros siguientes, y no alargan ninguno: del tercero al duodécimo tras el salto, el más largo pasa de 98 ms a 67. Del
puesto queda lo que depende del día, lo que se remonta en cada espera, de 5 a 6 ms. El segundo cuadro también baja, sin
perfilar.

**Que no cambia lo que se ve.** Las ondas son la misma cuenta en el mismo orden, y la prueba lo mira número a número
contra la hecha de una vez; solo cambia en qué cuadros se hace, y mientras dura se sigue leyendo el campo de antes,
como cuando cambia el viento. El puesto es el mismo, con la misma raya: las rutas son las mismas búsquedas con los
mismos datos, hechas antes, y lo que depende del día se cuenta al llegar, como siempre; la prueba lo compara con el de
un plan que no las tenía preparadas.

**El banco de rendimiento**, con la Intel (`OGA_GPU=1 verificar-rendimiento.mjs tenerife-norte`), con esta rama: todo
dentro y sin un `✗` —a ×4, el puesto en 10,2 ms de mediana, en el aire 11,9, en crucero 10,8, en la nube 10,9 y
mirando a la bandada 11,9—, y ningún material recompilado en ninguno de los cinco sitios.

**El vuelo entero** de Tenerife Norte a La Palma con el JAZ 60, el que cambia de isla en vuelo y se muda con las rutas
preparadas: 81 de 81, y 4 sin medir porque en ese vuelo no pasó lo que miran —ninguna historia contada, nadie en
la pista al llegar a la raya, nadie que parase al arrancar y nadie que se fuera al aire por la toma larga—. Acabó en
«apagar» a los 640 s, en el puesto de La Palma.

**Lo que no se ha comprobado.** Que en el vuelo entero el plan se mudase a La Palma con las rutas preparadas y no
buscándolas al llegar: el banco no lo cuenta, y la sonda de los saltos lo ve solo por el perfil —las búsquedas de ruta
ya no están en el cuadro—.

**Lo que cuesta el gemelo**, medido aparte en Node, sin estrangular, seis veces desde El Hierro: el de La Gomera, de
4,6 a 7,2 ms en un rato libre (23 la primera vez, sin compilar), y al llegar, elegir el puesto pasa de 5,7 a 11 ms a
1,3 a 2,6. El de La Palma, de 1,5 a 2,9 ms, y al llegar de 3,4 a 6,8 a 3,0 a 4,2: allí casi todo es lo que se remonta,
que se sigue contando al llegar.

### Lo que queda de #198

- **Quién le tapa la salida a quién**, de 16 a 19 ms en el cuadro de la isla vecina: depende de dónde estás tú al
  llegar, ver arriba.
- **Lo que se remonta en cada espera**, de 5 a 6 ms al elegir el puesto de llegada, porque depende del día.
- **El primer trozo de las ondas**, muestrear el relieve, de 6 a 7 ms: se podría partir por filas si hiciera falta.
- **Montar el campo**, unos 6 ms, y el dibujo, de 13 a 15.
- **La maquetación del HUD en cada salto**: `reservarArriba`, de 16 a 31 ms, y el repartidor, de 20 a 23, fuera del
  paso del juego (enmienda de la tanda 131).
- **El segundo cuadro tras el salto**, de 127 a 158 ms encima de La Gomera y de 101 a 119 a crucero, sin perfilar.
- **El `Worker` de las fotos** y el montaje de Barajas, como estaban.

## Enmienda H275 (18-12-2026): las fotos de una pieza y los mipmaps de las teselas, en un `Worker` (#198)

El primer punto de #198, sin tocar desde #190: decodificar las fotos de una pieza fuera del hilo principal y los
reescalados de las teselas en un `Worker`.

### Lo medido antes

Con la sonda de los saltos de H263, a la que se le ha añadido el arranque: el perfil de V8 desde que se abre la página
hasta el salto, las subidas de textura de más de un milisegundo con lo que se sube, y `drawImage`, `getImageData` y
`createImageBitmap` cronometrados en el hilo principal. La compilación de desarrollo de `5b9e3e60`, Chrome sin cabeza
con la Intel. El arranque va a ×1, como en la sonda —la CPU se estrangula a ×4 solo para el salto—. Los rangos son
de las veintiséis cargas de antes de todas las tiradas del encargo (cinco, alternadas con las versiones de después).

**Las fotos de una pieza, al arrancar.** En El Hierro llegan cinco: la de lejos, la de cerca y el horizonte, y la de
lejos de La Gomera y de La Palma. Cada una era un `<img>`, y Chrome no lo decodifica hasta que alguien lee sus
píxeles. Lo leían dos, los dos en el hilo principal:

- **La copia del color** (`drawImage` a 256 de lado y `getImageData`, para teñir las casas): de 34 a 64 ms por carga
  en seis llamadas, la mayor de 24. Se va en `getImageData`, que es donde el lienzo decodifica; `drawImage` solo
  apunta.
- **La subida** (`texSubImage2D` del `<img>`, en `subirLaFotoYa` o en el primer dibujo): de 298 a 433 ms por carga,
  351 de mediana; de 39 a 151 por foto, la mayor la de cerca de El Hierro, de 3.072 de lado. three pide la foto sin
  la conversión de color del navegador (`UNPACK_COLORSPACE_CONVERSION_WEBGL` a `NONE`, porque sRGB y su espacio de
  trabajo comparten primarios), y eso obliga a Chrome a decodificarla otra vez para subirla.

Cada foto que llega es una tarea de 60 a 116 ms a ×1 —el `onload` del `<img>`, la copia del color y, para las de
los vecinos y los anillos, `subirLaFotoYa` detrás—, y en el perfil del arranque salen como los cuadros largos de
después del primero: de 360 a 823 ms por carga en cuadros de más de 100 ms, 444 de mediana. Es al arrancar y con el
avión en el puesto, nunca en el salto: en el cuadro largo de los dos saltos no hay ni una subida de foto, como ya
vio H263.

**Las teselas.** El `Blob` se decodificaba fuera, con `createImageBitmap`, pero la cadena de mipmaps —ocho
reescalados por tesela, de 128 a 1— se hacía con `createImageBitmap` sobre la imagen anterior, y eso Chrome lo hace
en el hilo principal. Al arrancar, 819 llamadas, de 22 a 37 ms a ×1. En los tres segundos que siguen a saltar encima
de La Gomera, 489 llamadas y de 42 a 60 ms a ×4, repartidos entre cuadros: ninguno en el largo. A crucero no llega
ninguna tesela en esos tres segundos.

### Lo hecho

**Un `Worker` del revelado** (`world/revelador.ts`), que hace tres cosas:

- **La foto entera.** Se baja como `Blob`, y el `Worker` la decodifica sin conversión de color, sin premultiplicar y
  dada la vuelta (`imageOrientation: "flipY"`), que es lo que three le pedía a la subida del `<img>` —con una
  `ImageBitmap` la tarjeta no aplica `flipY`, así que la textura lleva `flipY = false`—. La subida sigue en el hilo
  principal, porque es three quien sube, pero ya sin decodificar: copiar la foto decodificada a la tarjeta.
- **La copia del color**, pedida pequeña al decodificar (`resizeWidth` de 256, calidad media) y leída en un lienzo
  del propio `Worker`.
- **La cadena de mipmaps de cada tesela**, con la misma función que en el hilo principal (`cadenaDeMipmaps`): las
  mismas llamadas a la misma primitiva del navegador, en otro hilo.

Lo que vuelve son `ImageBitmap`, que se pasan de hilo sin copiarse, y la copia del color. **La foto se cierra en
cuanto three la ha subido** (`onUpdate`), y si se tira antes, al tirarla; en su sitio, en la textura, se queda su
tamaño, que es lo que sigue ocupando en la tarjeta (ver abajo, el banco). Era lo que H9c le reprochaba a
`createImageBitmap`: dejar en memoria la foto decodificada, unos ciento cincuenta megas con El Hierro y sus dos
vecinas en la tableta. Ahora no queda ni eso ni el `<img>`. Es lo que ya se hacía con las teselas, y tiene la misma
consecuencia: si la tarjeta perdiera el contexto, three no tendría de dónde volver a subirla. El juego no recupera un
contexto perdido en nada más.

El `Worker` sale de las funciones de ese mismo fichero escritas en una cadena y servidas como `Blob`, no de un fichero
aparte: así no depende de cómo empaquete Vite un `Worker` —en desarrollo lo sirve como módulo, y Firefox 98 no los
conoce—, y las pruebas ejecutan esa misma cadena sin navegador.

**Donde no se puede, el camino de siempre**, en el hilo principal y sin tocar. Se mira por lo que el navegador
ofrece, no por su nombre: que haya `Worker`, y dentro de él `createImageBitmap`, un `OffscreenCanvas` con contexto
2D y que `flipY` dé de verdad la vuelta a un lienzo de prueba de dos píxeles, rojo arriba y azul abajo —si un
navegador aceptase la opción sin hacerla, el suelo saldría con el norte al sur—. Firefox 98 no tiene
`OffscreenCanvas` fuera de una preferencia: allí todo va como antes. Y si el `Worker` no sabe con una foto, o se cae
a medias, esa foto o esa tesela van por el camino de siempre. Un plazo de cinco segundos para que diga si puede, y
el de siempre para cada foto: no hay espera sin salida.

### Que no cambia lo que se ve

Medido en el navegador, con la Intel, subiendo como sube three r180 —`texStorage2D` en `SRGB8_ALPHA8` y
`texSubImage2D`— y leyendo la textura de vuelta (`comparar-pixeles.mjs`, en el directorio de trabajo del encargo),
con el `Worker` de verdad, la cadena de `fuenteDelObrero()`:

- **Las cinco fotos de El Hierro y sus vecinas: byte a byte iguales.** Cero bytes distintos de 21 a 44 millones por
  foto.
- **Los nueve niveles de una tesela, de 256 a 1: iguales.**
- **La copia del color no es la misma**: es otro reescalado. Sacada de la foto entera con el lienzo a la calidad de
  serie, como se hizo primero, se iba hasta 117 sobre 255 de la de antes, porque toma un píxel de cada doce y el
  `<img>` se reducía filtrando. Pedida pequeña al decodificar, a calidad media, se queda en 2 a 11 sobre 255 en el
  peor byte y de 0,04 a 0,26 de media, según la foto. Es la que tiñe las casas de la ciudad con el color del suelo
  de debajo: una diferencia de ese orden no se ve.

### Lo que se probó y no se queda: la foto ya en la tarjeta

La `ImageBitmap` que sale de un `Blob` vive en la memoria del proceso, y subirla sigue siendo copiar decenas de megas
desde el hilo principal. Se probó a dibujarla en el `Worker` en un `OffscreenCanvas` acelerado de su tamaño y pasar
ese lienzo a `ImageBitmap`, que ya está en la tarjeta: la subida pasa a ser una copia de textura a textura. Sale byte
a byte la misma textura, y la llamada de la subida baja a una décima de milisegundo. Pero la copia no desaparece: la
hace la tarjeta, y el primer dibujo con esas fotos la espera. Con la sonda y el perfil de los cuadros del arranque,
dos cargas de cada versión alternadas, ese dibujo (`render`) se iba de 208 a 251 ms en un solo cuadro, cuando
subiéndola tal cual la llegada de cada foto cuesta de 14 a 74 ms repartidos en cuadros distintos. Se queda la
segunda.

### Lo medido después

Con la misma sonda, alternando la compilación de antes y la de esta rama en cada vuelta y en orden cambiado, seis
cargas de la versión final, el 18-12-2026 a las 17:35, con la máquina compartida —otros trabajos de otros proyectos
le subían la carga a ocho y a diecisiete—. A ×1, en el arranque:

| ×1, El Hierro | Antes (26 cargas) | Después (6) |
|---|---:|---:|
| Subir las cinco fotos | 298 a 433 ms (mediana 351) | **140 a 186 ms (173)** |
| · por foto | 39 a 151 ms | **18 a 59 ms** |
| La copia del color (`getImageData`) | 34 a 64 ms | **0,6 a 1,4 ms** |
| Los mipmaps de las teselas (`createImageBitmap`) | 22 a 37 ms | **0** |
| Cuadros de más de 100 ms tras el primero | 2,5 por carga, hasta 342 ms | **1,3 por carga, hasta 162 ms** |
| · su suma por carga | 360 a 823 ms (444) | **120 a 252 ms (162)** |

Y en los tres segundos que siguen a saltar encima de La Gomera, a ×4, los mipmaps de las teselas pasan de 42 a 60 ms
de hilo principal a cero; su subida (`texSubImage3D`) sigue igual, de 20 a 35 ms, y el mensaje del `Worker` cuesta
de 0,3 a 3.

**El cuadro largo de los saltos no cambia**, y no tenía por qué: en él no había nada de esto. Encima de La Gomera,
203,4 · 207,2 · 202,8 ms antes y 202,9 · 207,4 · 203,6 después en esta tirada; a crucero, 139,7 · 155,1 · 155,8 y
199,7 · 158,4 · 157,9. Las cargas con la mediana de alrededor por encima de 15 ms no valen, y en esta tirada fueron
la mayoría, y las dos veces que se quiso repetir la tirada la máquina no tenía sitio para lanzarla. Contando solo
las que valen de todas las tiradas —las tres versiones de después hacen lo mismo en el salto—, encima de La Gomera
221,6 ms de mediana antes (ocho cargas) y 202,9 después (ocho); a crucero, 155,2 antes (cinco) y 154,6 en la única de
después que vale. Es ruido de la máquina, en los dos sentidos.

**El banco de rendimiento**, con la Intel (`OGA_GPU=1 verificar-rendimiento.mjs tenerife-norte`), una vez antes y
dos con el cambio: todo dentro y sin un `✗` las tres veces, y ningún material recompilado. Antes, a ×4, el puesto en
11,4 ms de mediana, en el aire 13,9, en crucero 12,0, en la nube 13,8 y mirando a la bandada 13,0. Con el cambio,
la primera vez, 21,1 · 16,0 · 15,1 · 13,3 · 21,5, con un vitest de otro encargo ocupando dos núcleos al lado
durante toda la tirada —también el ×1 subió, de 4,2 a 5,5 ms en el puesto, y en marcha este cambio no toca nada—;
la segunda, con la textura ya contada (ver abajo) y el mismo vitest al lado, 13,9 · 14,7 · 13,1 · 22,5 · 13,7. Lo
que se mueve entre tiradas es la máquina: en marcha no hay fotos que revelar, y las teselas que entran solo cambian
de hilo. El arranque que da el banco, 8,2 s antes y 8,7 y 7,4 con el cambio: tampoco se le puede pedir más a una
máquina compartida.

**Lo que el banco dejó de ver, y se ha arreglado.** El banco suma la memoria de texturas por lo que mide la imagen de
cada una, y una `ImageBitmap` cerrada mide cero por cero: con el cambio daba 85 MB donde antes daba 255, y no porque
la tarjeta tuviera ciento setenta megas menos —las fotos siguen en ella—, sino porque ya no las veía. Ahora la
textura se queda con el tamaño de su foto al cerrarla, y el banco vuelve a contarlas. Cambiar la imagen de una
textura no la vuelve a subir: eso solo lo hace `needsUpdate`, y la prueba lo mira.

**El humo y Firefox 98**, con la compilación de producción de esta rama: el humo de lo construido —los pilotos, el
hangar, el JAZ 25 y el JAZ 60 en Los Rodeos— sin un error y sin más peticiones caídas que las tres que corta su propia
navegación; y Firefox 98, que va por el camino de siempre, 19 de 19, con el despegue en Tenerife Norte en los tres
tamaños.

### Lo que no se ha comprobado

- **En una tableta de verdad**, ni en Safari, ni en un Firefox de los que ya tienen `OffscreenCanvas` (del 105 en
  adelante), que irían por el `Worker`: solo Chrome con la Intel, que va por el `Worker`, y Firefox 98, que no.
- **El vuelo largo**, que monta las fotos de cada tramo con la misma función (`cargarOrtofoto`): no se ha medido.
- **Perder el contexto de la tarjeta**: con la foto cerrada, three no tendría de dónde volver a subirla, como ya
  pasaba con las teselas. No se ha provocado.
- **Las casas teñidas con la copia del color nueva**: la diferencia está medida en números, no mirada en la ciudad.
- **El vitest entero**: solo las pruebas que tocan lo cambiado, y `navegador-viejo.test.ts`.

### Lo que queda de #198

- **La subida de las teselas**, de 22 a 31 ms a ×4 en los tres segundos que siguen a saltar encima de La Gomera,
  repartida y nunca en el cuadro largo: los mipmaps llegan del `Worker` como `ImageBitmap` en la memoria del
  proceso, y `texSubImage3D` los copia desde el hilo principal. Se podrían pasar por un lienzo como la foto, pero son
  nueve por tesela y doscientos cincuenta y seis kilobytes la mayor: no compensa sin medirlo antes.
- **Donde no hay `Worker` que pueda**, todo sigue como estaba: Firefox 98, y cualquier navegador sin
  `OffscreenCanvas` 2D.
- **Lo de antes de H275**, como lo dejó H266: quién le tapa la salida a quién (`retenidos`), de 16 a 19 ms; lo que se
  remonta en cada espera, de 5 a 6; el primer trozo de las ondas, de 6 a 7; montar el campo y el dibujo;
  `reservarArriba` y el repartidor del HUD; el segundo cuadro tras el salto, sin perfilar; y el montaje de Barajas.

## Enmienda H280 (18-12-2026): el segundo cuadro tras el salto, `reservarArriba` y el índice de las teselas (#198)

Lo que quedaba de #198 sin perfilar: el segundo cuadro tras saltar, que H266 dejó en 127 a 158 ms encima de La
Gomera y en 101 a 119 a crucero; y `reservarArriba` y el repartidor del HUD, que la tanda 131 dejó fuera.

### Lo medido antes, y repartido

Con la sonda de los saltos de H263, a la que se le ha añadido el árbol del perfil del cuadro que sigue al largo y lo
que se llevan en los dos las funciones del HUD. La compilación de desarrollo de `831929d3`, Chrome sin cabeza con la
Intel, la CPU ×4 en el salto, tres cargas de cada salto, con la máquina tranquila (carga 4 a 5, ningún otro
navegador). Los cuadros de alrededor salen de 16,2 a 17,6 ms en las seis, por encima de los 15 que se pedían, y con la
máquina así no hubo forma de bajar de ahí; H275 ya los tenía de 14,3 a 16,4.

«El segundo» es el que va detrás del largo. Encima de La Gomera el largo es el del salto mismo; a crucero es el
siguiente, porque la sonda salta después de que el juego haya dado su paso en ese cuadro, que dura unos 31 ms.

| ×4, `831929d3` | Cuadro largo | Segundo cuadro |
|---|---:|---:|
| Encima de La Gomera | 206,3 · 208,4 · 226,7 ms | 153,4 · 165,0 · 161,4 ms |
| A crucero | 140,2 · 140,8 · 159,2 ms | 115,6 · 119,6 · 107,6 ms |

**El segundo cuadro es un paso del juego, sin maquetación forzada** (el navegador lo da como `long-animation-frame`
con el paso entero dentro y cero de estilo forzado). Encima de La Gomera, 160 ms de media: el paso, 120; el dibujo,
14; el repartidor del HUD, 7. Del paso, lo que se repite en las tres cargas:

- **Las teselas** (`alPaso`), 15: elegir las nuevas, 9, de ello quitar las de El Hierro del índice que lee el
  sombreador, 7,6 —todo en `rehacer`—; y pedirlas, 5.
- La radio, 13,5; el cielo, 10,6 —los cúmulos se recolocan alrededor del ojo y las térmicas de las casillas nuevas se
  arman la primera vez que se miran, 8—; el plan, 8,5; el trozo de las ondas que toca, 7,7, que es el de H266.
- Lo demás, decenas de funciones de 2 a 6 ms. Con la CPU a ×4, el perfil reparte las pausas del freno entre lo que
  esté corriendo, y una función de una línea puede salir con 9 ms (`altoDelLienzo` lo hace): solo cuenta lo que se
  repite carga tras carga.

A crucero, 114 de media, el paso son 83 y no hay nada mayor de 8: la radio, el cielo, las teclas, el plan, la ruta.
Es el primer paso del avión en el aire después de catorce segundos en el puesto, y el código de volar arranca frío.

**El HUD, en el cuadro largo**, porque en el segundo no salta el `ResizeObserver` de la barra:

- La llamada del `ResizeObserver` de la barra, de 25,7 a 30,8 ms: `reservarArriba`, de 25 a 30, con dos pasadas de
  estilo y maquetación del HUD entero —la de medir lo de arriba detrás de escribir lo de la barra, de 13 a 14 ms, y la
  de medir el rincón (`escribirRincon`) detrás de escribir `--arriba-alto`, de 12 a 15—. Medir la barra, al
  principio, no cuesta nada: el `ResizeObserver` llama con el cuadro ya maquetado.
- El repartidor (`ui/reparto.ts`), de 17,5 a 26,4 ms en su `requestAnimationFrame`, casi todo forzado: su primera
  lectura paga la maquetación de lo que el paso del juego ha cambiado en ese cuadro, que el navegador haría igual
  antes de pintar. En el segundo cuadro, de 1,3 a 8,9.

### Lo hecho

**El índice de las teselas, sin buscar donde ya se sabe** (`IndiceDeCapas.rehacer`, en
`world/teselas-de-ortofoto.ts`). Cada celda del índice guarda la más fina de las teselas puestas que la cubre. Al
poner o quitar una, se buscaba nivel a nivel la más fina en todas sus celdas, aunque otra más fina las tapase; y al
saltar se quitan de golpe las gruesas de la isla de antes, miles de celdas cada una. Ahora una celda que tiene una
más fina que la que se pone o se quita se deja como está —esa sigue ganando—; al ponerla, en las demás gana ella; y al
quitarla, en las que eran suyas se busca solo por debajo de su nivel, porque por encima no había ninguna. Una tesela
fuera de los niveles de la rejilla va por la búsqueda entera, como siempre. Sale byte a byte lo mismo, filas tocadas
incluidas: la prueba lo compara con la búsqueda de antes en mil quinientos pasos al azar.

En Node, sin estrangular, quitar de la gruesa a la fina una pirámide de 1.014 teselas alrededor de El Hierro pasa de
91 ms de mediana a 7,4.

**Y se probó medir lo de arriba y el rincón enteros antes de escribir**, que no se ha juntado: ver «Lo medido
después» (`medirArriba` en `ui/hud.ts`, `medirElRincon` en `ui/escala.ts`, en la rama del encargo). `reservarArriba` medía lo de arriba, escribía `--arriba-alto`, medía el rincón, escribía su alto,
medía la tarjeta, escribía y medía el tutor. Lo medido solo lo leen esas variables en el `top` del rincón y del tutor
en cabina, que no les cambia ni el alto ni los lados, así que se mide todo y se escribe después. Y en la llamada del
`ResizeObserver` de la barra, lo de arriba se mide también antes de escribir lo de la barra si lo que se va a escribir
no lo mueve: de lo de la barra, solo lo leen el alto de la barra (el `top` del rincón), el ancho de la columna (su
`right`) y el fondo de la columna (el `top` del rincón en cabina, por `--franja`) —`LO_QUE_MUEVE_EL_RINCON`—. Si
cambia alguna, se mide otra vez después de escribir, como siempre. `medir-antes-de-escribir.test.ts` lo mira contra la
hoja como la tanda 131, siguiendo las variables que el HUD se arma con las escritas, y falla si una regla de lo que se
mide arriba lee otra o la lee en otra propiedad.

### Lo medido después

Con la misma sonda, la compilación de antes y la de esta rama alternadas en cada vuelta y en orden cambiado, tres
vueltas de cada salto, el 18-12-2026 a las 20:12. **Ninguna carga vale para el cuadro entero**: un vitest entero de
otro encargo y la CI de otro proyecto pusieron la carga entre 11 y 15, y los cuadros de alrededor salieron de 21,6 a
41,3 ms. Lo que sí se lee es lo que cada cambio quita o pone en el perfil, carga a carga:

| ×4, alternadas | Antes | Después |
|---|---:|---:|
| Segundo cuadro encima de La Gomera: el índice de las teselas (`rehacer`) | 10,7 · 11,7 · 13,4 ms | **3,1 · 5,1 · 1,2 ms** |
| · las teselas enteras (`alPaso`) | 21,9 · 22,6 · 31,1 ms | 17,6 · 19,8 · 22,9 ms |
| Cuadro largo a crucero: la llamada de la barra | 56,4 · 42,2 · 106,1 ms | **20,7 · 19,3 · 22,4 ms** |
| · y la del observador de la tarjeta (`medirse`) | menos de 1 ms | 20,4 · 17,3 · 18,3 ms |
| · las dos, estilo forzado (navegador), a crucero | 54 · 41 · 102 ms | 40 · 34 · 38 ms |
| · las dos, estilo forzado, encima de La Gomera | 71 · 35 · 42 ms | 79 · 39 · 61 ms |

**Lo de las teselas se ha ido**, y en las seis cargas: de 11 a 13 ms a 1 a 5 en el segundo cuadro encima de La
Gomera, con la máquina cargada.

**Lo del HUD, no: el número no llega a cero, y se sabe por qué.** En la llamada de la barra queda una pasada de las
dos, pero la otra no desaparece: se va al observador de la tarjeta (`medirse`, en `ui/senal.ts`), que llama justo
detrás en la misma vuelta del `ResizeObserver` y mide el rincón. Al saltar cambian a la vez lo de la barra (el
camino de «lo mueve», y se mide otra vez después de escribir) y `--arriba-alto`; cada cambio de una variable en la raíz
del HUD obliga a rehacer el estilo de todo lo que cuelga de ella antes de que nadie vuelva a medir, y esos dos cambios
van uno detrás de otro porque el segundo sale de medir lo que deja el primero. Antes los pagaba `reservarArriba`;
ahora, uno ella y otro la tarjeta. En el salto el trabajo es el mismo: las sumas del estilo forzado bailan en los dos
sentidos con la máquina así.

**Y por eso no se junta.** En el salto el trabajo es el mismo, y lo que ganaría fuera de él —cuando la tarjeta cambia
de tamaño en vuelo, a cada orden, cambian a la vez el alto del rincón, lo que ocupa sin la frase y a veces sus lados,
que se escribían y se medían uno detrás de otro— está razonado y no medido. Un cambio que no baja lo medido no entra a
cambio de una razón: queda descrito aquí para quien lo retome, con la comprobación contra la hoja que lo acompañaba.

**El banco de rendimiento**, con la Intel (`OGA_GPU=1 verificar-rendimiento.mjs tenerife-norte`), con la rama del
encargo —las teselas y el cambio del HUD— y con la máquina igual de cargada: todo dentro y sin un `✗`, y ningún material recompilado. A ×4, el puesto en 24,0 ms
de mediana, en el aire 22,3, en crucero 15,4, en la nube 16,1 y mirando a la bandada 17,3; arranque en 9,6 s. Son
más que los 10 a 14 de H266 y H275 por lo mismo que los cuadros de alrededor de la sonda.

**El vuelo entero** de Tenerife Norte a La Gomera con el JAZ 60 y la ruta a tiempo real (`OGA_RUTA=1`), con la rama
del encargo: 84 de 84, y 3 sin medir porque en ese vuelo no pasó lo que miran —nadie en la pista al llegar a la raya, nadie
que parase al arrancar y nadie que se fuera al aire por la toma larga—. Acabó en «apagar» a los 1.950 s, en el puesto
de La Gomera.

### Lo que no se ha comprobado

- **El cuadro largo y el segundo enteros, antes y después, con la máquina tranquila.** La única tirada alternada que
  hubo sitio para lanzar fue con la máquina cargada, y en ella no vale ninguna carga para el cuadro entero; lo que se
  ha leído es lo que cada cambio quita o pone en el perfil, carga a carga.
- **Lo que el cambio del HUD quitaría fuera del salto**, cuando la tarjeta cambia de tamaño y la barra no: está
  razonado pasada a pasada, no medido, y por eso no se ha juntado.
- **El vitest entero**, en el encargo: solo las pruebas que tocan lo cambiado (`escala`, `medir-antes-de-escribir`,
  `teselas-de-ortofoto`, `mundo-vecino`, `sitios-con-modelo` y `cruce-de-la-ventanilla`), 87 de 87. Lo juntado pasa
  por el vitest entero de la ronda de su tanda.
- **Una tableta de verdad, Safari y Firefox 98.**

### Lo que queda de #198

- **Las dos pasadas de estilo del HUD al saltar**, de 11 a 14 ms cada una a ×4 con la máquina tranquila: no es un
  orden que se pueda cambiar, porque `--arriba-alto` sale de medir lo que deja escrito lo de la barra. Cada una
  costaría menos si el HUD escribiese sus medidas en una caja más pequeña que su raíz —se rehace el estilo de todo lo
  que cuelga de donde se escribe—, y serían una si se supiese dónde cae el rincón sin medirlo.
- **El repartidor**, de 17 a 26 ms en el cuadro largo, que es sobre todo la maquetación del propio cuadro.
- **En el segundo cuadro**, la radio (13,5 ms encima de La Gomera), el cielo (las térmicas de las casillas nuevas,
  8, que se podrían armar antes para cada vecino como su suelo del tráfico) y el plan (8,5); y a crucero, el primer
  paso en el aire con el código frío, sin nada mayor de 8.
- Lo de antes, como lo dejó H275: quién le tapa la salida a quién (`retenidos`, de 17 a 23 ms en el cuadro de La
  Gomera, que sigue dependiendo de dónde está tu avión), lo que se remonta en cada espera, el primer trozo de las
  ondas, la subida de las teselas, y el montaje de Barajas.

## Enmienda H293 (19-12-2026): las térmicas de los vecinos y los caminos del tráfico, probados y sin juntar; las dos pasadas del HUD y la radio, medidas (#198)

Lo que quedaba de #198 en el salto a encima de La Gomera, por este orden: las térmicas de las casillas nuevas en el
segundo cuadro, quién le tapa la salida a quién (`retenidos`) en el cuadro del salto, medir los dos caminos que dejó
H280 para las dos pasadas de estilo del HUD y, si quedaba tiempo, la radio del segundo cuadro. **No se junta código**:
los dos cambios que se probaron no bajan lo medido, y lo del HUD se ha medido y no se ha hecho. Queda escrito por qué,
con los números.

### Lo medido antes

Con la sonda de los saltos de H263 con lo de H280, la compilación de desarrollo de `57c37461`, Chrome sin cabeza con
la Intel (`ANGLE (Intel, Mesa Intel(R) Iris(R) Xe Graphics (RPL-P), OpenGL 4.6)`), la CPU ×4 en el salto, dos cargas
de cada salto a las 10:15, con la carga de la máquina entre 7 y 9 y los cuadros de alrededor de 12,1 a 13,9 ms:

| ×4, `57c37461` | Cuadro largo | Segundo cuadro |
|---|---:|---:|
| Encima de La Gomera | 222,2 · 184,4 ms | 143,7 · 153,2 ms |
| A crucero | 153,5 · 151,8 ms | 116,6 · 113,9 ms |

Repartido, encima de La Gomera:

- **Las térmicas, en el segundo cuadro**: los cúmulos se recolocan alrededor del ojo (`recolocar`), 13,0 y 9,8 ms, y
  de ello armar las casillas nuevas (`Termicas.casilla`), 9,8 y 5,7. A crucero no sale: el ojo no cambia de isla.
- **Quién le tapa la salida a quién, en el cuadro largo**: 17,1 y 17,5 ms en `retenidos`, de ellos 13,3 y 14,2 de
  trazar los caminos de un tipo del tráfico de allí (`trazar`): la salida, 9,2 y 10,3; la llegada, 4,0 y 3,1; y la
  forma del circuito, 2,1. **Y no lo pide siempre la misma pregunta**: en una carga, `quienTapaSuSalida`, para el que
  va a llamar para aterrizar; en la otra, `quienDejaLaPistaPorSuRaya`, para el que va a empezar a rodar (sale con el
  nombre minificado; se sabe que es ella por la tirada de después, donde la primera ya no traza).
- **El HUD, en el cuadro largo**: `reservarArriba`, de 24,8 a 25,8 ms en los dos saltos.
- **La radio, en el segundo cuadro**: 8,3 y 13,2 ms.

### Lo que se probó

**Las térmicas de alrededor de cada vecino, armadas antes de llegar.** Cada casilla de térmicas se arma la primera
vez que alguien la mira, y armarla es preguntarle al suelo si hay agua y a qué cota está, que fuera del mapa de casa
va al mapa fino del vecino. Al saltar se arman de golpe las de catorce kilómetros alrededor del ojo. Se probó a
pedírselas a los cúmulos en un rato libre, un vecino por rato y con la misma llamada que hacen al recolocarse con el
ojo en su pista (`Cumulos.prepararEn`, y `prepararLasTermicasDeLosVecinos` en `game.ts`, cada vez que se ponen
térmicas nuevas). Una casilla sale siempre igual de su sitio, la semilla y el suelo: la prueba comparaba byte a byte
las bolas de las nubes con las casillas armadas antes y sin armar, con viento y sin él, y miraba que al llegar ya no
se le preguntaba nada al suelo (y que sin armar se le preguntaban más de mil cosas).

**Quién le tapa la salida a quién, sin trazar caminos cuando no rueda nadie.** Los dos casos en que
`quienTapaSuSalida` contesta algo son de uno que rueda hacia su doble raya, y al saltar allí no rueda nadie: se
contestaba «nadie» sin los caminos. Como los caminos de un tipo se guardan con la tierra del primero que los pide
—dónde estás tú, tu raya, tu puesto (H266)—, se apuntaba esa tierra y se trazaban después con ella, en un rato libre
o cuando alguien los pidiera (`apuntarCaminos`), y `dondeParan` los recorría por el orden en que se pidieron. La
prueba, con las calles de Los Rodeos, cambiaba tu raya entre apuntar y trazar —trazados con la nueva, el tipo espera
en otra doble raya: la prueba lo comprobaba— y salían las mismas dobles rayas que trazándolos en el momento.

Los dos están guardados como parches, con sus pruebas, junto al de H280 en la carpeta `persistente/` de las notas
del proyecto (`h293-termicas-de-los-vecinos.patch` y `h293-caminos-apuntados.patch`), para quien los retome.

### Lo medido después, y por qué no se junta

Con la misma sonda —con la medida del estilo de abajo añadida antes de cada salto—, `57c37461`, la compilación con
las térmicas y la de las térmicas con los caminos, alternadas en cada vuelta y en orden cambiado, tres vueltas de cada
salto, de 10:55 a 11:04. **Ninguna carga vale para el cuadro entero**: un vitest entero de otro trabajo y dos bancos
de otros trabajos pusieron la carga entre 8 y 11, y los cuadros de alrededor salieron de 15,9 a 23,5 ms. Lo que se lee
es lo que cada cambio quita o deja en el perfil, carga a carga:

| ×4, alternadas (v1 · v2 · v3) | `57c37461` | Con las térmicas | Con las térmicas y los caminos |
|---|---:|---:|---:|
| Segundo cuadro encima de La Gomera: armar casillas (`casilla`) | 11,0 · 9,7 · 6,1 ms | 7,5 · 7,1 · 4,7 ms | 9,3 · 7,4 · 6,0 ms |
| · recolocar los cúmulos (`recolocar`) | 13,6 · 11,6 · 9,1 ms | 11,5 · 9,6 · 8,5 ms | 11,4 · 9,8 · 12,3 ms |
| Cuadro largo encima de La Gomera: trazar caminos (`trazar`) | 15,7 · 15,5 · 18,4 ms | 16,4 · 16,8 · 14,1 ms | 18,2 · 14,6 · 14,1 ms |
| · `retenidos` entero | 20,2 · 19,3 · 20,4 ms | 20,8 · 20,9 · 18,3 ms | 28,2 · 19,7 · 19,4 ms |
| · `reservarArriba` | 29,1 · 24,7 · 22,1 ms | 31,1 · 27,2 · 29,1 ms | 32,2 · 48,5 · 28,9 ms |
| Encima de La Gomera: cuadro largo | 222,9 · 220,0 · 230,3 ms | 224,9 · 222,4 · 290,3 ms | 243,3 · 242,9 · 238,0 ms |
| · segundo cuadro | 169,1 · 141,6 · 174,1 ms | 193,2 · 167,3 · 161,2 ms | 223,6 · 185,4 · 212,2 ms |
| A crucero: cuadro largo | 176,5 · 170,9 · 155,8 ms | 226,3 · 156,7 · 139,1 ms | 190,8 · 180,4 · 158,6 ms |
| Cuadros de alrededor | 15,4 a 18,3 ms | 14,8 a 20,9 ms | 15,6 a 23,5 ms |

A crucero no sale ni lo uno ni lo otro, en ninguna de las tres: es el testigo.

**Las térmicas: el número no llega a cero.** Armar las casillas nuevas sigue en el segundo cuadro, de 4,7 a 9,3 ms
con el cambio contra 6,1 a 11,0 sin él: se mueve algo, dentro de lo que baila, y si las de La Gomera estuvieran
armadas ahí solo quedaría leerlas de un `Map`, menos de un milisegundo. Lo armado
antes no está cuando se salta, y no se sabe por qué: o el rato libre no llega antes del salto —la sonda corre sin
límite de cuadros, y sin un hueco entre cuadros `requestIdleCallback` solo llama al vencer su plazo, cinco segundos
por vecino—, o las térmicas se rehacen entre medias, o lo que se arma no es lo que se pide al llegar. No se ha
propuesto otro arreglo: lo siguiente es contarlo en la página, antes del salto, cuántas casillas de alrededor de la
pista de La Gomera hay armadas y cuándo corrió `prepararEn`.

**Los caminos: la hipótesis era falsa.** `trazar` sigue en el cuadro del salto, de 14,6 a 18,2 ms, porque la misma
vuelta de `retenidos` hace la otra pregunta: `quienDejaLaPistaPorSuRaya`, para el que va a empezar a rodar, necesita
la doble raya de su tipo para saber si tú o el que aterriza vais a pasar por ella, y la pide a `caminosDe`, que traza
lo apuntado allí mismo. Quitar la primera pregunta solo cambiaba quién paga. Hacer lo mismo con la segunda no es
contestar sin caminos: depende de dónde estás tú (`quienJuega`) y de cuándo llegas, y necesita la raya.

### Las dos pasadas de estilo del HUD: medidas, y sin tocar

H280 dejó dos caminos: escribir las medidas en una caja más pequeña que la raíz del HUD, o saber dónde cae el rincón
sin medirlo. Se ha medido lo que cuesta cada pasada según dónde se escribe: en la página, a ×4 y antes de cada salto,
escribir una variable y leer la caja del HUD, nueve veces, la mediana (`estiloDelHud`, en la sonda, guardada
allí mismo como `h293-medir-saltos.mjs`). El HUD tiene 1.219 elementos. En las dieciocho cargas:

| Dónde se escribe, ×4 | Mediana | De … a … |
|---|---:|---:|
| Nada: leer la caja sin escribir | 0 ms | 0 ms |
| En la raíz, una variable que no lee nadie | 14,8 ms | 12,5 a 17,7 ms |
| En la raíz, `--arriba-alto`, un píxel arriba y abajo | 8,8 ms | 7,9 a 11,4 ms (y una de 23,4) |
| En el rincón, una variable que no lee nadie | 0,2 ms | 0,1 a 0,5 ms |

**El coste es rehacer el estilo de todo lo que cuelga de donde se escribe, no la maquetación.** Mover el rincón un
píxel con `--arriba-alto` cuesta del mismo orden que escribir en la raíz una variable que no lee nadie —algo menos, y
no se sabe por qué: puede que el navegador trate distinto la primera vez que aparece una variable en la hoja de la
raíz—; escrita en el rincón, nada. Así que **escribir en una caja más pequeña sí bajaría cada pasada**, de diez o quince milisegundos a lo que
cueste el estilo de esa caja. No se ha hecho, porque no se puede sin tocar la hoja: las variables medidas no solo las
leen el rincón, la lámpara, el subtítulo y el tutor, sino que la propia raíz arma con ellas otras —`--aparte-arriba`,
`--franja`, `--lee-izquierda`, `--debajo-del-rincon`, en `.hud` y `.hud.hud--cabina`—, y una variable que se arma en
la raíz necesita las suyas en la raíz. Habría que bajar esas cuentas a quien las usa, regla a regla y en cada
disposición —cabina, teléfono, de pie—, y mirarlo en `npm run carteles`. Es el camino, con su número, para quien lo
retome.

**Saber dónde cae el rincón sin medirlo no baja nada por sí solo.** El `long-animation-frame` del cuadro largo dice
dónde va cada cosa (en las cuatro cargas de antes de las 10:15): el paso del juego, de 88 a 142 ms, sin nada forzado;
el `requestAnimationFrame` del repartidor, de 18 a 26, de ellos de 14 a 22 forzados —la maquetación de lo que el paso
ha cambiado, que el navegador haría igual—; la llamada del observador de la barra, 26, con 24 a 25 forzados, que son
las dos pasadas; la otra llamada de observador, de 6 a 7 sin forzar; y lo que le queda al navegador detrás de los
observadores, de 2 a 3 ms. No hay una tercera pasada del navegador con la que juntar la segunda: si `--arriba-alto` se
escribe sin medir después, la pasada que no se fuerza la hace el navegador antes de pintar, que es lo que H280 vio con
`medirse`. Serían una sola si lo de la barra, `--arriba-alto` y lo del rincón se escribieran de una vez sin medir
entre medias, y eso es saber sin maquetar dónde quedan lo de arriba y los lados del rincón después de escribir lo de la
barra: el rincón cuelga de su alto y se aparta lo ancha que es la columna. Sería repetir en el código las cuentas de la
hoja para cada disposición, y eso no se ha hecho.

### La radio del segundo cuadro

No es del salto. En el segundo cuadro, de 8,3 a 15,6 ms en las cuatro cargas de antes, **y lo mismo a crucero**, donde
no se cambia de campo; repartida en mirar por la ventanilla (de 3,2 a 3,7, la única que se repite en las cuatro),
vigilar el tráfico (4,0 y 4,1, en dos), oír el campo (de 2,0 a 9,5) y las aves (de 1,0 a 2,3). Con la CPU ×4 el perfil
reparte las pausas del freno entre lo que esté corriendo, y nada de eso pasa de 4 ms carga tras carga. No se ha tocado.

### El banco de rendimiento

Con la Intel (`OGA_GPU=1 verificar-rendimiento.mjs tenerife-norte`, en el puerto 5694), en el mismo turno que la
sonda y con la máquina igual de cargada, una tirada de cada: primero con los dos cambios probados (la copia fija de
`3aa62092`), a las 11:06, y después sin ellos (`57c37461`), a las 11:08. Las dos, todo dentro, sin un `✗` y sin un
material recompilado. A ×4, con los cambios y sin ellos: el puesto en 17,5 y 20,1 ms de mediana, en el aire 22,9 y
22,1, en crucero 16,4 y 14,8, en la nube 18,0 y 17,4, y mirando a la bandada 21,0 y 16,5; el arranque, en 8,7 y 9,5 s.
Lo que se mueve es la máquina: en marcha, ninguno de los dos cambios hace nada. Como no se junta ninguno, el banco solo
dice que lo probado no rompía nada.

### Lo que no se ha comprobado

- **El cuadro largo y el segundo enteros, antes y después, con la máquina tranquila**: la tirada alternada fue con la
  carga entre 8 y 11 y los cuadros de alrededor por encima de 15 ms. Lo que se ha leído es lo que cada cambio quita o
  deja en el perfil, que para no juntar basta: lo que se quería quitar sigue ahí.
- **Por qué las térmicas armadas antes no estaban al saltar**: ver arriba; sin instrumentarlo, no se sabe.
- **Las pruebas de los cambios probados**: la de las nubes pasó con las de las térmicas (32 de 32) en su primera
  versión; la de los caminos y las 32 que pasan por lo cambiado del tráfico no llegaron a correr enteras —esperaron
  el candado detrás de un vitest entero de otro trabajo— y se pararon al ver que no se juntaba.
- **Una caja más pequeña de verdad**: lo medido es lo que cuesta escribir donde nadie lee; lo que costaría con las
  cuentas de la hoja bajadas a quien las usa no se ha medido, porque no se ha hecho.

### Lo que queda de #198

- **Las térmicas de las casillas nuevas**, de 6 a 11 ms en el segundo cuadro encima de La Gomera: instrumentar
  primero por qué no estaban armadas; el parche está guardado.
- **Quién le tapa la salida a quién**, de 15 a 18 ms en el cuadro del salto: son las dos preguntas de `retenidos`, y
  la de quien va a empezar a rodar necesita la doble raya de su tipo, que depende de dónde estás tú.
- **Las dos pasadas de estilo del HUD**, de 9 a 17 ms cada una a ×4: bajar las cuentas de la hoja que se arman en la
  raíz a quien las usa y escribir las medidas más abajo.
- Lo de antes, como lo dejó H280: el repartidor, lo que se remonta en cada espera, el primer trozo de las ondas, la
  subida de las teselas y el montaje de Barajas. La radio del segundo cuadro no es del salto.

## Enmienda H297 (19-12-2026): las medidas del HUD, escritas en quien las lee (#198)

H293 midió lo que cuesta cada pasada de estilo del HUD según dónde se escribe la variable —14,8 ms de mediana en la
raíz, 0,2 en el rincón— y dejó el camino: escribir las medidas en cajas más pequeñas que la raíz, bajando a quien las
usa las cuentas que `.hud` arma con ellas. Es lo que se ha hecho, y **se junta**: en el cuadro del salto, la llamada
del observador de la barra pasa de 22 a 25 ms a 6 o menos, y su estilo forzado, de 21 a 24 ms a 3 o menos.

### Lo hecho

**Cada medida, en las cajas que la leen** (`ui/medidas-del-hud.ts`). Las seis de la barra (`--alto-de-la-barra`,
`--columna-ancho`, `--columna-izquierda`, `--columna-abajo`, `--vistas-derecha` y `--vistas-bajan`), `--arriba-alto`,
las cuatro del rincón (`--rincon-alto`, `--rincon-alto-mandos`, `--rincon-izquierda` y `--rincon-derecha`) y las tres
que ya se escribían solo al cambiar (`--subtitulo-alto`, `--torre-alto` y `--panel-alto`) iban a `.hud`. Ahora
`escribirMedidas` las escribe en las cajas que las leen: el rincón, el tutor, la lámpara, el subtítulo, el aviso, el
mapa, la elección de la llamada, el cuadro de instrumentos y la columna de mandos, y cada medida solo en las suyas. El
cuadro, con 745 de los 1.219 elementos del HUD, recibe solo `--columna-ancho`; la columna de mandos, solo las dos
alturas del rincón. La elección de la llamada se pone y se quita sola, así que al nacer recibe lo medido hasta
entonces (`ponerLasMedidas`). Lo que se mide, cuándo y en qué orden no ha cambiado: solo dónde se escribe.
`--vistas-abajo` se queda en el documento, porque la leen la tarjeta de quien habla y la siesta del pasaje, que no
viven en el HUD.

**Las cuentas de la hoja, en esas mismas cajas.** `--aparte-arriba`, `--debajo-del-rincon`, `--franja`,
`--lee-izquierda` y `--lee-derecha` se armaban en `.hud`, `.hud:not(.hud--cabina)` y `.hud.hud--cabina` con lo medido,
y una variable armada en la raíz lee allí las suyas, que ya no están. Ahora las dos primeras se arman en la lámpara y
el subtítulo, que son quienes las usan, y las tres de cabina, en las cinco cajas de lo que se lee (`.hud.hud--cabina
:is(.rincon, .tutor, .torre, …hint, …aviso-hud)`). Las cuatro reglas que arman `--lee-izquierda` llevan el mismo
selector, así que en cada disposición gana la misma que antes. Las fórmulas y las reglas que las usan no se han
tocado.

**Y la lista, comprobada contra la hoja** (`medidas-del-hud.test.ts`). Saca de la hoja, para cada medida, las cajas de
las reglas que la usan, directamente o por una cuenta que sale de ella, y tiene que dar la lista exacta. Falla también
si una cuenta con medidas se arma en la raíz, si una caja usa una cuenta que no se arma en ella o si el HUD escribe
una medida a mano. Un HUD de mentira prueba que cada medida va solo a quien la lee y que un lector que nace después
recibe lo medido.

### Lo medido

Con la sonda de los saltos de H293 (`h293-medir-saltos.mjs`), a la que se le ha añadido una medida: la misma variable,
un píxel arriba y abajo, **donde la escribe el juego** —antes en la raíz; después, en sus lectores—, y leer la caja
del HUD, nueve veces, la mediana. La sonda así queda junto a la de H293, en la carpeta `persistente/` de las notas del
proyecto (`h297-medir-saltos.mjs`), con la de las capturas de más abajo (`h297-capturas.mjs`). Las compilaciones de
desarrollo de `9cee292f` y de esta rama, alternadas en cada vuelta y en orden cambiado, tres vueltas de cada salto,
Chrome sin cabeza con la Intel (`ANGLE (Intel, Mesa Intel(R) Iris(R) Xe Graphics (RPL-P), OpenGL 4.6)`), la CPU ×4, de
13:20 a 13:25, con la carga de la máquina en 3,5 y los cuadros de alrededor de 11,2 a 12,4 ms en todas las cargas.

| ×4, alternadas (v1 · v2 · v3) | `9cee292f` | Con las medidas en quien las lee |
|---|---:|---:|
| Escribir lo de la barra (`--alto-de-la-barra`) y leer el HUD | 6,6 · 7,6 · 6,8 ms | **1,1 · 1,2 · 1,3 ms** |
| · `--rincon-alto` | 6,5 · 6,8 · 6,5 ms | **1,5 · 1,4 · 1,4 ms** |
| · `--columna-ancho`, que lee el cuadro | 6,5 · 6,7 · 6,6 ms | 3,7 · 3,9 · 3,7 ms |
| · una variable en la raíz que no lee nadie, el testigo | 10,8 · 10,9 · 10,4 ms | 10,5 · 11,2 · 10,7 ms |
| A crucero, cuadro largo: la llamada del observador de la barra | 24,7 · 23,1 · 22,4 ms | **6,0 · 5,7 · 5,0 ms** |
| · de ella, estilo y maquetación forzados | 23,5 · 22,3 · 21,3 ms | **2,7 · 2,1 · 2,2 ms** |
| · todo lo forzado en el cuadro | 45,7 · 36,5 · 32,6 ms | 18,8 · 18,3 · 16,7 ms |
| · el cuadro entero | 186,9 · 134,9 · 135,1 ms | 119,2 · 118,4 · 105,0 ms |
| Encima de La Gomera, cuadro largo: la llamada del observador de la barra | 22,4 · 23,0 · 23,4 ms | **5,1 · 5,0 · menos de 5 ms** |
| · de ella, estilo y maquetación forzados | 22,1 · 22,8 · 22,1 ms | **2,1 · 2,0 · —** |
| · todo lo forzado en el cuadro | 36,3 · 36,4 · 36,6 ms | 17,4 · 16,1 · 15,8 ms |
| · el cuadro entero | 186,0 · 167,0 · 184,4 ms | 151,3 · 148,0 · 166,9 ms |

En la tercera carga de después encima de La Gomera el navegador da una sola llamada de observador, de 5,7 ms con 0,5
forzados: la otra duró menos de 5 ms, que es lo que el `long-animation-frame` deja fuera, y `reservarArriba` se llevó
4,0 ms en el perfil.

**Las dos pasadas se han ido, en las seis cargas de después.** Lo que quedaba en la llamada de la barra eran ellas:
ahora cada una rehace el estilo de las cajas que leen lo escrito —la lámpara, el rincón, el tutor, el aviso, el
subtítulo y el mapa, de 1 a 66 elementos cada una, y el cuadro de instrumentos solo si cambia `--columna-ancho`— en
vez del de los 1.219, y `reservarArriba` baja de 18 a 24 ms a 4 o menos. El cuadro largo baja de 17 a 68 ms, carga a
carga: lo que se quita en la llamada de la barra, de 17 a 19, y lo que baila con la máquina así. Lo que se lee carga a
carga es la llamada y su estilo forzado, y eso baja en todas. Lo que queda forzado en el cuadro, de 16 a 19 ms, es el
`requestAnimationFrame` del repartidor (de 14 a 16 forzados, igual antes que después): la maquetación de lo que el
paso del juego ha cambiado, que el navegador haría igual antes de pintar. El otro observador (`medirse`, en
`ui/senal.ts`), de 5 a 6 ms sin forzar, tampoco cambia.

`--arriba-alto` no está en la tabla porque la sonda de H293, al medir lo que cuesta escribirla en la raíz, la dejaba
escrita allí, y en la compilación de después se contaba esa también. Arreglado eso —devolver la raíz a como estaba—,
otra tirada alternada, dos vueltas a crucero, de 13:27 a 13:30: escribir `--arriba-alto` donde la escribe el juego y
leer el HUD, **de 7,0 y 7,4 ms a 1,2 y 1,1**; la llamada de la barra en el cuadro largo, de 22,7 y 24,4 ms a 5,0 y
menos de 5 (no sale en el `long-animation-frame`); y `reservarArriba`, de 16,9 y 24,0 a 3,2 y 3,4.

**El banco de rendimiento**, con la Intel (`OGA_GPU=1 verificar-rendimiento.mjs tenerife-norte`, en el puerto 5694),
desde dos copias fijas —`9cee292f` y esta rama—, una detrás de otra a las 13:35 y a las 13:37, con la máquina igual:
las dos todo dentro, sin un `✗` y sin un material recompilado. A ×4, antes y después: el puesto en 11,0 y 9,9 ms de
mediana, en el aire 12,7 y 11,7, en crucero 11,1 y 10,5, en la nube 11,4 y 11,3, y mirando a la bandada 11,9 y 12,5;
el arranque, en 6,5 y 6,1 s. Y otra de cada en orden cambiado —después a las 13:58, antes a las 14:01—, igual de
limpias: el puesto en 9,8 y 9,8 ms, en el aire 11,9 y 11,8, en crucero 10,1 y 10,2, en la nube 10,7 y 10,7, y mirando
a la bandada 11,8 y 11,7; el arranque, en 6,1 y 6,0 s. Lo que se movía en la primera pareja era la máquina. En marcha
no se esperaba nada: las medidas solo se escriben cuando algo cambia de tamaño, que el banco no mide; dice que no se
ha roto nada.

### Que no cambia lo que se ve

**Las capturas**, con las dos compilaciones de la sonda y la Intel: Tenerife Norte con el JAZ 90 en Taguató y
Pettirossi con el JAZ 20 en Guyrami, en el puesto y sin arrancar —todo quieto—, en el teléfono apaisado (915 × 412),
la tablet (900 × 600) y el portátil (1.280 × 800), con el dedo y sin él, de fuera y en cabina: 24 maneras. En cada
una, la caja de cada elemento del HUD (de 1.219 a 1.613, a la centésima de píxel) y las clases de la raíz: **ninguna
se mueve**, en las 24. Y la foto del HUD sin el mundo detrás, píxel a píxel: lo que cambia son los bordes que laten
—la tarjeta de la orden, el botón de la baliza— y algún punto de las pantallas del cuadro, cogidos en otro momento de
su latido (de 1 a 50 de 255 en el canal que más cambia); nada de sitio. Y de pie, donde están las cuentas de
`--debajo-del-rincon` y la `--franja` de cabina que baja hasta la columna de mandos: 600 × 900 con ratón, y 565 × 641
y 400 × 780 con el dedo, de fuera y en cabina, otras 12 maneras, **ninguna caja se mueve**. De pie con ratón, la
columna de la cámara y la pausa pisa los botones de la barra y el rótulo del destino, igual antes que después: no es
de este cambio, y `carteles` no lo ve porque no mira ninguna pantalla de pie con ratón.

**`npm run carteles` entero**, desde la copia fija de esta rama y en el puerto 5694, de 13:38 a 13:56: **1.376 de
1.376**, sin tocar un umbral. Es el que enciende a la vez el aviso, la lámpara y el subtítulo con lo más largo que
llevan, en las diez pantallas y los dos juegos, de fuera, en cabina y con la pantalla en grande: lo que las capturas
de arriba, con todo quieto en el puesto, no ven.

### Lo que no se ha comprobado

- **Lo que gana fuera del salto**: cuando la instructora empieza o acaba una frase (`--subtitulo-alto`), se enciende
  la lámpara (`--torre-alto`) o la tarjeta de la orden cambia de tamaño (lo del rincón), que también rehacían el HUD
  entero. Van a las mismas cajas pequeñas que lo medido, pero en vuelo no se ha medido.
- **El cuadro del salto entero con la máquina tranquila**: la carga estaba en 3,5, con otro ayudante y una ronda de
  bancos esperando el navegador; lo que se lee carga a carga es la llamada de la barra y su estilo forzado.
- **El vitest entero**, en el encargo: solo las pruebas que pasan por lo cambiado (`medidas-del-hud`,
  `medir-antes-de-escribir`, `style`, `escala`, `navegador-viejo`, `telefono`, `cruce-de-la-ventanilla`,
  `lista-interrumpida` y `palanca-de-mando`), 90 de 90. Lo juntado pasa por el vitest entero de la ronda de su tanda.
- **El vuelo entero**, una tableta de verdad, Safari y Firefox 98 (que entiende `:is()`, como el resto de la hoja).

### Lo que queda de #198

- **El repartidor**, de 15 a 26 ms en el cuadro largo, casi todo forzado: es la maquetación del propio cuadro.
- **`--columna-ancho` en el cuadro de instrumentos**, de 3,7 a 4,1 ms cuando cambia, porque el cuadro son 745
  elementos; la lee solo con el dedo (`pointer: coarse`), para dejarle sitio a la columna de mandos a cada lado.
- Lo de antes, como lo dejó H293: las térmicas de las casillas nuevas en el segundo cuadro, quién le tapa la salida a
  quién (`retenidos`), lo que se remonta en cada espera, el primer trozo de las ondas, la subida de las teselas y el
  montaje de Barajas.
