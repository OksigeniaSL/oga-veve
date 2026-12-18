# 0035 — El sol por su altura y la bruma por distancia

Fecha: 2026-12-08
Estado: aceptado · H217 · módulos nuevos `world/luz-del-sol.ts` y
`world/niebla.ts`; `world/sky.ts` deja de elegir el color del sol por encima
del horizonte y cuenta la niebla del agua y del mar de la cúpula por distancia

## Contexto

Llegó al proyecto la Three.js Cinematic Skill (MIT, Michael Heina, `036ee2a`):
un recetario para que una escena de three.js parezca rodada con lente de cine,
afinado en un tráiler de sesenta y cuatro segundos. Trae una cadena de
posproducción entera —volumétricos, profundidad de campo, desenfoque de
movimiento, destellos anamórficos, grano, una gradación de película—, nubes
por trazado de rayos, un color del sol sacado de su altura, una atmósfera que
sustituye la niebla de three.js y un catálogo de veintisiete fallos reales con
su causa y su arreglo.

La pregunta no era si se ve bien —se ve muy bien en un tráiler renderizado
fotograma a fotograma en un portátil con una RTX—, sino qué de eso cabe en un
juego que tiene que ir a sesenta fotogramas en una tablet Android de gama media
y que enseña lo que es de verdad (reglas 4 y 6 de `AGENTS.md`).

Lo que hacía el juego antes de esto:

- **El color del sol**, a mano: seis paletas en seis alturas del sol (−18°,
  −12°, −6°, 0°, 12° y 60°), interpoladas en recta. Ese color es el del disco,
  el de la luz direccional, el del camino del sol en el agua y parte de la luz
  de las nubes.
- **La bruma**, `FogExp2` de three.js con un solo color para todo lo que no es
  cúpula ni agua (el del horizonte con un treinta por ciento del de debajo del
  sol), contada **por la profundidad en la vista** y no por la distancia. El
  agua y el mar de la cúpula sí tomaban el color del horizonte de su dirección
  —`nieblaEn` en `sky.ts`—, pero también por profundidad.
- **Gradación**, ninguna: sin posproducción ni tone mapping, del sombreador al
  lienzo de 8 bits con el MSAA del navegador.

## Decisión

Se adopta lo barato, y lo barato que además es verdad.

**1. El color del sol, de lo que deja pasar el aire** (`luz-del-sol.ts`). La
transmitancia de una atmósfera esférica —Rayleigh, Mie y ozono, con las
constantes de referencia de Bruneton (2017)— por el camino inclinado del sol,
y el color relativo al de mediodía que ya estaba elegido (`#fff4e2` a sesenta
grados), normalizado a su canal más alto. Es la manera de la skill
(`sunTransmittance` y `setSun` de su `core.js`), reescrita y con prueba propia.
Por encima del horizonte sustituye a la paleta; entre seis grados por debajo y
el horizonte se funde con la del crepúsculo, que es luz del cielo y no del
sol; por debajo, la paleta como estaba.

Lo que cambia, medido contra la paleta (sRGB):

| Sol a | Paleta | Aire |
|---|---|---|
| 0° | `#ff8c3a` | `#ff5502` |
| 5° | ~`#ffb26c` | `#ffb460` |
| 12° | `#ffd9a0` | `#ffd8a3` |
| 34° | ~`#ffe7c3` | `#ffefd5` |
| 60° | `#fff4e2` | `#fff4e2` |

A doce grados la paleta ya acertaba, que es lo que se esperaba de unos colores
elegidos mirando fotos. Fallaba en lo que una recta no puede hacer: a media
tarde seguía dando la luz de las cinco y media, porque el sol de verdad
blanquea deprisa en cuanto pasa de los veinte grados, y pegado al horizonte se
quedaba en naranja claro donde llega casi solo rojo.

**El disco no cruza dos veces el aire rasante.** La cúpula ya enrojecía el
disco y su halo en los últimos tres grados sobre el horizonte que se ve
(`aireRasante`), trozo a trozo, más el borde de abajo. Si además recibe el color
del aire contado hasta el horizonte, llega casi solo rojo, a la franja rasante
no le queda verde que quitar y lo que pinta el disco es el suelo de `conElSol`,
el mismo amarillo a un grado que a seis: lo cazó la prueba del ocaso de
`sky.test.ts`. Así que la cúpula recibe el color del aire contado hasta el borde
de su franja (`solDeLaCupula`) y la luz, el de la altura del sol. Por encima de
los tres grados son el mismo.

**La fuerza de la luz se queda a mano.** La de verdad, con el sol en el
horizonte, es un cuatro por ciento de la de mediodía; el ojo y cualquier cámara
lo compensan abriendo, y el juego no tiene esa adaptación. La `fuerza` de cada
paleta hace de exposición, y sacarla de la cuenta oscurecería el atardecer
entero sin enseñar nada. Por la misma razón el Mie no se multiplica por polvo
como en la skill: es gris, y con el color normalizado solo cambiaría la fuerza.

Cuesta en la CPU sesenta y cuatro pasos de una cuenta corta cada vez que se
pone la hora. En la tarjeta, nada: sigue siendo un color.

**2. La bruma por distancia y del color de su dirección** (`niebla.ts`). Se
sustituyen los cuatro trozos de niebla de three.js para todos los materiales,
como ya hacía `curvatura.ts` con la proyección:

- la distancia de verdad del ojo al punto, sacada de un rayo en los ejes del
  mundo que va del vértice al fragmento (lineal en la posición, así que se
  reparte bien por un triángulo grande; su largo no lo haría), y no la
  profundidad en la vista. Una montaña en el borde de la pantalla ya no sale
  menos velada que en el centro, ni se vela y se desvela al girar la cabeza;
- el color, entre el del horizonte lejos del sol y el de debajo del sol con el
  **mismo lóbulo con el que la cúpula pinta el horizonte** (`pow(haciaElSol,
  2.5)` en `cieloEn`), para que el monte lejano se funda con el cielo que tiene
  detrás. A mediodía los dos colores son el mismo.

El agua y el mar de la cúpula pasan a contar por distancia a la vez, para que la
costa y el mar de al lado se velen igual.

La skill propone para el color de su atmósfera un azul gris fijo lejos del sol,
`(0.60, 0.67, 0.75)`, y un lóbulo `sa²`. No se toman sus números: los del juego
son los del horizonte de cada hora en cada sitio, que es lo que hay detrás.

Coste en la tarjeta: un `vec3` más del vértice al fragmento, una matriz de tres
por tres por vértice y, por píxel, una longitud, un producto escalar, una
potencia y una mezcla. Ni pasadas ni texturas.

**3. Los dos fallos del catálogo, vigilados aunque no estén.**

- *Bloques negros* (un material que compila el trozo de niebla nuevo sin sus
  uniforms los tiene a cero y saca un NaN). Antes de esto el juego no
  sustituía los trozos de niebla y no podía pasarle. Con esto sí podría, y por
  eso el trozo está hecho para que **con todo a cero sea exactamente la niebla
  de antes**: los colores por dirección llevan un indicador de puestos, la
  dirección se mira solo si tiene largo y la potencia recibe un número
  recortado a [0, 1]. Los uniforms llegan a todas las plantillas de three con
  un `Float32Array` de valor, que three no copia al crear cada programa: todos
  los materiales leen el mismo. Las pruebas comprueban las tres cosas y que
  todo sombreador de three que pinta la niebla declare el rayo en el vértice.
- *Parpadeo de brillos de un píxel* (brillos HDR antes del resolve del MSAA,
  que la cadena de destellos convierte en rayas). Aquí no hay HDR, ni bloom,
  ni destellos: el lienzo es de 8 bits y cada fragmento se recorta a uno antes
  del resolve, así que el recorte a catorce de la skill no tendría nada que
  recortar. No se pone.

## Lo que no

- **La posproducción entera**: volumétricos, profundidad de campo, desenfoque
  de movimiento, destellos, rayos de sol, grano, viñeta y la gradación de su
  §3. Cada una es al menos una pasada a pantalla completa con un objetivo de
  render intermedio, que hoy no existe; en una tablet es pagar el relleno de
  píxeles entero otra vez, o varias.
- **La gradación «luz cálida, sombras frías»**, tampoco como trozo dentro de
  cada material, que no costaría una pasada. Es una mirada de película puesta
  encima, y lo que la produce en el mundo de verdad ya está en la escena: el
  sol, cálido cuando está bajo, alumbra las caras que mira, y las sombras las
  rellena el cielo, que es azul. Con el color del sol sacado del aire, eso sale
  solo y sin falsear nada. Pintar por encima un tinte cálido en las luces y
  frío en las sombras enseñaría un aspecto de cine, no un atardecer de
  Canarias o de Paraguay.
- **El aspecto de serie de la skill**: su atardecer dorado de doce o quince
  grados detrás del protagonista, los destellos anamórficos, el tono de tráiler.
  El cielo es el de cada sitio a su hora: el sol lo pone la astronomía
  (`cielo-de-noche.ts`) y su color, ahora, el aire.
- **La niebla por alturas con su textura de manchas, las sombras de las nubes
  en el suelo y las nubes por trazado de rayos**: texturas 3D, pasadas y
  trazado por píxel. Si algún día se quieren, se miden aparte.

## Medido

`verificar-rendimiento.mjs` con la tarjeta (`OGA_GPU=1`, la Intel Iris Xe del
portátil, la de los bancos) en Los Rodeos, el escenario más cargado que se mide,
con la CPU a uno y a cuatro (la tablet de gama media). Mediana del cuadro y
tiempo de la tarjeta por cuadro, antes → después, primera vuelta:

| Sitio | ×1 cuadro | ×1 tarjeta | ×4 cuadro | ×4 tarjeta |
|---|---|---|---|---|
| puesto | 3,8 → 3,6 ms | 1,75 → 1,78 ms | 13,9 → 14,9 ms | 3,54 → 2,99 ms |
| aire | 3,8 → 3,4 ms | 2,42 → 2,27 ms | 13,1 → 13,3 ms | 3,49 → 4,43 ms |
| crucero | 3,1 → 3,0 ms | 2,00 → 2,15 ms | 10,7 → 10,4 ms | 3,58 → 4,06 ms |
| nube | 3,2 → 3,2 ms | 2,53 → 2,75 ms | 11,2 → 11,7 ms | 4,71 → 4,92 ms |
| bandada | 3,1 → 3,1 ms | 1,44 → 1,52 ms | 13,1 → 12,3 ms | 3,72 → 3,31 ms |

Y una segunda vuelta, en orden cambiado —después primero, antes detrás— y con
el código final (el cumulonimbo y las luces ya por distancia), porque en esta
máquina corren otras cosas a la vez:

| Sitio | ×1 cuadro | ×1 tarjeta | ×4 cuadro | ×4 tarjeta |
|---|---|---|---|---|
| puesto | 3,6 → 3,5 ms | 1,81 → 1,73 ms | 14,1 → 12,9 ms | 3,73 → 3,97 ms |
| aire | 2,9 → 2,8 ms | 2,12 → 2,16 ms | 12,7 → 12,3 ms | 4,71 → 3,82 ms |
| crucero | 2,9 → 3,0 ms | 2,07 → 2,15 ms | 10,3 → 10,8 ms | 3,82 → 3,76 ms |
| nube | 3,1 → 3,0 ms | 2,56 → 2,64 ms | 11,0 → 11,2 ms | 4,35 → 4,98 ms |
| bandada | 2,8 → 2,7 ms | 1,48 → 1,50 ms | 12,2 → 12,3 ms | 3,56 → 3,78 ms |

El tiempo de la tarjeta con la CPU a uno, que es el que mide lo que cuesta un
sombreador, sube de media 0,05 ms por cuadro en las diez parejas, con parejas
que suben y que bajan hasta 0,15 ms: el ruido de la máquina es del triple que
lo medido. Con la CPU a cuatro la tarjeta espera a la CPU y su número baila un
milisegundo en los dos sentidos. Las medianas del cuadro no se mueven. **No
cuesta fotogramas**; todo dentro del tope de 33,3 ms a ×4.

Las fotos, antes y después, a mediodía (38° en diciembre), a las cuatro (11°),
con el sol a un grado y de noche, mirando hacia el sol y de espaldas, en tablet
(1024 × 600) y en teléfono tumbado (915 × 412), **con tres controladores**: la
Intel de los bancos, la NVIDIA RTX 4060 del portátil por PRIME —la que sacó
los bloques negros del ejemplo de la skill— y SwiftShader de verdad
(`--use-angle=swiftshader`). En ninguna sale un bloque negro, un NaN ni un error
de compilación. Lo que se ve:

- al atardecer, de espaldas al sol, el monte lejano se vela hacia el malva del
  horizonte que tiene detrás, y no hacia el rosado del treinta por ciento;
  hacia el sol, hacia el naranja de debajo del sol;
- en el borde de la pantalla, más bruma que antes —La Gomera, en el canto del
  teléfono, sale más velada—: es la misma que había en el centro a esa
  distancia, que es lo que tiene que ser;
- a mediodía, la luz algo más blanca, y de noche, lo mismo.


## Las pruebas

- `luz-del-sol.test.ts`: la integral contra la cuenta cerrada en vertical; la
  masa de aire rasante contra la función de Chapman (unas treinta y cinco
  veces); el sol de referencia sale tal cual; al bajar se pierde antes el azul
  que el verde y el verde antes que el rojo; **el color del sol de cada hora
  del juego es el de la transmitancia** —la que fallaba con las paletas: a
  treinta y cuatro grados daban `#ffe7c3`; probada contra el árbol de antes,
  falla—; la cúpula no cruza dos veces el aire rasante; y sin escalón al
  asomar.
- `niebla.test.ts`: distancia y no profundidad, en el terreno, el agua y el mar
  de la cúpula; sin uniforms, la niebla de siempre; hacia el sol el color de
  debajo del sol y de espaldas el de enfrente; el mismo lóbulo que la cúpula;
  los uniforms compartidos en todas las plantillas; y el rayo declarado en todo
  vértice que lo necesita.

## Enmienda H276 (18-12-2026): Tenerife entera en el resplandor, y la capa de nubes alumbrada por la ciudad de debajo (#179)

Va aquí porque es la luz del cielo de noche, la que cuentan `sky.ts` y sus
sombreadores. El resplandor de las ciudades (tandas 137 y 138) entró sin ADR:
su porqué está en la cabecera de `world/resplandor-de-ciudades.ts` y en los
comentarios de #179. Esta enmienda cuenta lo que le cambia la H276.

### Lo que había

- **Tenerife solo con sus municipios grandes**, once de treinta y uno. La luz
  de los demás —Güímar, Arico, Fasnia, Arafo, El Rosario, San Miguel, Santa
  Úrsula…— no estaba. El cenit del Teide salía bien en total (1,07 veces el
  natural, frente al 0,99 de Illumina), pero cargado en Santa Cruz, La Laguna
  y Candelaria: un 50 % del cielo del Teide entre las tres, cuando Aubé y
  otros (2020, su tabla 6) les dan un 15,6 %.
- **La cara de arriba de la capa de nubes, sin pintar.** La luz de la ciudad
  que cruza la capa rebotando sale por arriba encima de la propia ciudad, y
  `loQueDejaPasarLaCapa` lo decía y no la contaba. Desde el Teide o desde un
  avión sobre el mar de nubes, la capa salía igual de gris encima de Santa
  Cruz que encima del mar. Y la de abajo, vista desde debajo, tampoco llevaba
  la luz de la ciudad.

### Los municipios de Tenerife

Los treinta y un municipios, cada uno con su gente del padrón municipal a 1 de
enero de 2026 (cifras oficiales del INE, la tabla de la provincia de Santa Cruz
de Tenerife, el mismo padrón que los demás de España) y su sitio de
OpenStreetMap. Suman 969 563, que es la isla (`POBLACION_DE_TENERIFE`; el ISTAC
daba 966 469 un año antes). San Miguel de Abona va en Las Chafiras y Santiago
del Teide en Puerto de Santiago, donde vive su gente, como ya iban Arona,
Adeje y Granadilla.

Bajo la Ley del Cielo, los diecinueve que la tabla 6 de Aubé y otros pone
enteros en la zona que mira a La Palma: Adeje, Buenavista del Norte,
Garachico, La Guancha, Guía de Isora, Icod, La Matanza, La Orotava, el Puerto
de la Cruz, Los Realejos, San Juan de la Rambla, Santa Úrsula, Santiago del
Teide, El Sauzal, Los Silos, Tacoronte, El Tanque, Tegueste y La Victoria. Los
otros diez, fuera. **La Laguna y Arona**, que la tabla da como mixtos, siguen
fuera enteros: el artículo no dice qué parte de su gente queda dentro, y no se
ha encontrado quien lo diga. Repartirlas a ojo sobre el mapa de la zona sería
inventar el número.

### Y la calibración, que cambia

Con todos dentro, Walker tal cual se pasa también en los de fuera de la zona:
los doce de fuera dan 1,25 veces el natural en el cenit del Teide, y Aubé y
otros, 0,53. Es lo mismo que pasaba con los de dentro, aunque menos: municipio
a municipio, la razón entre Illumina y Walker tiene la mediana en 0,25 dentro
de la zona y en 0,50 fuera. Que Walker se pase también fuera de la ley dice que
buena parte de lo que se pasa no es el alumbrado, sino el sitio: el Teide mira
desde 2400 m, por encima de la inversión y con el aire limpio, y Walker midió
en los valles de California. La mitad que separa una zona de la otra sí puede
ser la ley. Con lo medido no se separa más, y el número va donde ya iba el de
la ley: en la luz por habitante de cada municipio, calibrada con la misma
tabla.

| Luz por habitante, frente a Walker | antes | ahora | de dónde |
| --- | --- | --- | --- |
| Tenerife, dentro de la zona | 0,27 | 0,26 | los 19 dan el 43,5 % de la tabla 6; antes, los 6 que había, el 34,0 % |
| Tenerife, fuera de la zona | 1 | 0,42 | los 12 dan el 53,6 % (`LUZ_FUERA_DE_LA_ZONA`) |
| La Palma | 0,014 | 0,025 | lo que falta hasta el 2 % del Roque, con las otras islas en una centésima |

Lo de La Palma cambia por lo de Tenerife: desde el Roque, las otras islas
aclaraban 1,5 centésimas y ahora una, y la cifra de La Palma es lo que queda
hasta el 2 % medido.

El cielo, en veces el natural del cenit:

| | medido | antes | ahora |
| --- | --- | --- | --- |
| Teide (2384 m), despejado | 0,99 (Illumina); de 0,50 a 1,23 según la noche | 1,07 | 0,99 |
| Teide, lo de dentro de la zona | 0,43 | 0,34 | 0,43 |
| Teide, lo de fuera | 0,53 | 0,70 | 0,53 |
| Teide, lo de las otras islas | 0,03 | 0,03 | 0,03 |
| Roque de los Muchachos (2152 m) | 0,02 | 0,020 | 0,020 |
| Centro de Santa Cruz, en el suelo | sin medida | 19,8 | 8,6 |
| Centro de La Laguna, en el suelo | sin medida | 19,2 | 8,7 |
| Los Rodeos, a 1500 m | sin medida | 12,4 | 6,0 |
| Santa Cruz de La Palma, en el suelo | sin medida | 0,07 | 0,10 |
| Gente de Canarias con el cenit por encima de diecisiete veces | España entera, 41,5 % (Falchi) | 41,6 % | 19,0 % |

**Lo que cuesta esta decisión, dicho:** el cielo de las propias ciudades de
Tenerife fuera de la zona baja a menos de la mitad. Santa Cruz y La Laguna
siguen sin Vía Láctea —por encima de cuatro veces el natural—, pero ya no
pasan de diecisiete, y la cuenta de Canarias contra el atlas de Falchi, que
cuadraba con España entera, se queda en la mitad. Esa cuenta nunca fue una
medida de Canarias, porque el atlas no da regiones, y la del Teide sí lo es;
se ha preferido la que está medida. No se ha encontrado nada medido dentro de
Santa Cruz o de La Laguna con que decidirlo. Si aparece, la luz de fuera de la
zona se vuelve a calibrar con las dos.

### La capa alumbrada por la ciudad de debajo

De noche, la capa de nubes lleva la luz de las ciudades que tiene debajo, en
las dos caras, con los mismos focos y la misma luz que el resplandor
(`luzEnLaCapa`):

- **La cara de abajo**, la que se ve desde debajo: `10,1` veces el cielo
  artificial del cenit despejado en ese sitio. Es lo que midieron Kyba, Ruhtz,
  Fischer y Hölker (2011, «Cloud coverage acts as an amplifier for ecological
  light pollution in urban ecosystems», *PLoS ONE* 6, e17307) dentro de
  Berlín: de noche y sin luna, el cielo cubierto, 10,1 veces el despejado, 16,5
  magnitudes por segundo de arco cuadrado. Lo que se ve ahí desde el suelo es
  la base de la nube alumbrada por las farolas.
- **La de arriba**, la que se ve desde el Teide o desde un avión encima: la
  luz que cruza la capa, frente a la que devuelve, `T/(1 − T)` de la de abajo.
  `T` es la aproximación de Eddington para una nube que no absorbe,
  `1/(1 + ¾·(1 − g)·τ)`, con el espesor óptico de Stephens (1978,
  `τ = 3·W/(2·ρ·r)`, 0,3 g/m³ de agua y gotas de diez micras: veinte en los
  450 m del estratocúmulo) y la asimetría de las gotas de Hansen y Travis
  (1974, 0,85). Sale 0,31; con los 800 m de una capa que llueve, 0,20. Es lo
  que refleja de día el estratocúmulo marino, entre seis y siete décimas.
- **Dentro de la nube**, el gris de dentro lleva lo mismo: la de abajo en la
  base y la de arriba en el techo.
- **De día, nada**: va con `encendidoSegunElSol`, como el resplandor.

| Sobre | cenit despejado | cara de abajo | cara de arriba | lo que suma la de arriba, sRGB |
| --- | --- | --- | --- | --- |
| Santa Cruz | 8,6 | 87 | 38 | 95, 61, 33 |
| La Orotava | 3,5 | 35 | 15 | 60, 37, 18 |
| Puerto de la Cruz | 3,1 | 32 | 14 | 57, 35, 17 |
| Güímar | 2,8 | 29 | 13 | 54, 33, 16 |
| Los Cristianos | 5,0 | 51 | 22 | 73, 46, 24 |
| Las Cañadas | 0,8 | 8 | 4 | 27, 14, 5 |
| El mar al norte de Anaga | 0,7 | 7 | 3 | 25, 13, 4 |
| Santa Cruz de La Palma | 0,1 | 1 | 0,4 | 4, 2, 1 |
| Las Palmas | 20 | 206 | 90 | 141, 94, 54 |

En veces el cielo natural del cenit, que en la cúpula es `0x03050c`; la última
columna es solo lo que suma la ciudad, sin la luz de la nube ni la niebla.
Encima de La Palma casi no se nota, y es lo que toca: la ley.

**Cómo lo pinta la tarjeta.** Recorrer las ciudades en cada píxel de cinco
láminas transparentes que tapan media pantalla no cabe en una tablet: ocho
ciudades serían un centenar de operaciones por píxel en cada lámina, y son
cinco. Así que la luz de la cara de abajo va en una rejilla de 64 × 64
casillas, en un solo canal de un byte y guardada en raíz para que lo débil
tenga escalones (`pintarLuzDeLaCapa`), que cubre 1,3 veces la capa alrededor
del ojo. Se pinta con los focos al poner la capa, al cambiarla, al cambiar de
sitio y cuando el ojo se ha ido un sexto de la capa: 1,4 ms en el portátil,
unos seis con la CPU a cuatro, cada doce kilómetros en Los Rodeos. En la
tarjeta, un acceso a la textura y una suma por píxel, con la fuerza de cada
lámina según la cara que se ve; y con la fuerza a cero —de día o sin capa— una
condición sobre un uniforme se lo salta. La rejilla no es un mapa de nadie: es
la misma cuenta que `cenitDesdeElSuelo`, comprobada casilla a casilla en las
pruebas.

### Lo que no

- **Lo que amplifica la capa lejos de la ciudad.** Kyba y otros miden 10,1
  dentro de Berlín y 2,8 a 32 km, en el campo, sobre un cielo que ya era medio
  natural; aquí va 10,1 en todas partes, con la caída de Walker. Lejos de las
  ciudades la capa sale algo más alumbrada de lo que toca, en una luz que ya
  casi no se ve.
- **Las ciudades por encima de la capa**: se suponen todas por debajo de la
  base, como en `loQueDejaPasarLaCapa`. Un pueblo de cumbre por encima del mar
  de nubes no alumbraría su cara de abajo.
- **La luz que la capa devuelve al suelo**, que alumbra las calles bajo un
  cielo cubierto: es la contaminación en el suelo, y no entraba.
- **La Laguna y Arona partidas por la zona**: ver arriba.

### Lo que cuesta

`OGA_GPU=1 OGA_HORA=23 OGA_FECHA=2026-12-08 node scripts/verificar-rendimiento.mjs
tenerife-norte`, con la Intel del portátil (`ANGLE (Intel, Mesa Intel(R) Iris(R)
Xe Graphics (RPL-P), OpenGL 4.6)`) y **con el mar de nubes puesto**:
`OGA_METAR="METAR GCXO 082300Z 03012KT 9999 BKN015 15/12 Q1020"`, la base a
unos 1080 m y el techo a 1530. Así el «aire», a 850 m, ve la cara de abajo; el
«crucero», a 3600 m, la de arriba; y la «nube» va dentro. Antes es una copia
fija del árbol sin el cambio (`4dfb86c3`), con los mismos enlaces. Mediana del
cuadro con la CPU a cuatro (la tablet de gama media, límite de 33,3 ms) y
tiempo de la tarjeta con la CPU a uno:

| Sitio | ×4 antes | ×4 después | tarjeta ×1 antes | tarjeta ×1 después |
| --- | --- | --- | --- | --- |
| puesto | 11,2 ms | 11,4 ms | 1,91 ms | 2,00 ms |
| aire | 13,1 ms | 13,5 ms | 2,38 ms | 2,35 ms |
| crucero | 12,2 ms | 14,0 ms | 3,24 ms | 3,72 ms |
| nube | 14,5 ms | 15,1 ms | 3,13 ms | 3,36 ms |

Todo dentro y sin `✗`. El crucero subía, así que se repitió solo con el
crucero y la nube, dos veces, cada vez el después primero y el antes detrás:

| Vuelta | crucero ×4 | nube ×4 | crucero, tarjeta ×1 | nube, tarjeta ×1 |
| --- | --- | --- | --- | --- |
| segunda, después | 15,4 ms | **46,3 ms ✗** | 6,35 ms | 7,17 ms |
| segunda, antes | 13,6 ms | 14,2 ms | 4,05 ms | 3,58 ms |
| tercera, después | 12,1 ms | 14,2 ms | 3,36 ms | 3,25 ms |
| tercera, antes | 11,8 ms | 14,2 ms | 3,46 ms | 2,95 ms |

La segunda vuelta del después salió con la tarjeta al doble en los dos sitios
y con la máquina a una carga de diez, con otros trabajos corriendo; la tercera,
con el mismo código, salió como el antes. No es el cambio: lo que añade por
píxel es un acceso a una textura de 64 × 64 y una suma, y lo que añade al
cuadro es una comparación, salvo al repintar la rejilla. Lo que se ve en las
tres vueltas juntas es lo que cuesta de verdad: **dentro del ruido**, que en
esta máquina es de medio milisegundo en la tarjeta y de uno o dos en el cuadro
a ×4.

### Lo que se ve

Con `scripts/ver-noche.mjs` y la Intel (`OGA_GPU=1`), el 8 de diciembre a las
23:00, sin luna, antes y después con el mismo parte:

- **Encima del mar de nubes al norte de Tenerife**, a 1900 m sobre el mar a
  unos tres kilómetros de la costa de Tacoronte, mirando al sur-suroeste, con
  la capa cerrada (`OVC015`): antes, la capa azul gris de siempre; después,
  teñida de malva tostado encima de La Laguna, Tacoronte y Santa Cruz.
- **Desde el Teide**, a 2500 m encima del observatorio, mirando al nordeste,
  con la capa cerrada: la capa del horizonte, hacia La Laguna y Santa Cruz,
  pasa del azul gris a un rosado apagado.
- **Desde el Roque**, a 2400 m, mirando al sureste, con el mar de nubes de La
  Palma (`BKN030`): igual que antes, que es lo que toca con la ley.

Y al mirarlo salió otra cosa, que ya pasaba antes: **las farolas se veían a
través del mar de nubes cerrado**. Las luces de la ciudad se suman y no
escriben profundidad, igual que las láminas de la capa, y su turno iba después
de la lámina de debajo del ojo. Ahora van antes, después del agua
(`TURNO_DE_LAS_LUCES`, en `material-de-luces.ts`), con las de rodadura, las de
los aeródromos lejanos y las de los faros, que son del suelo y se veían igual.
Las de los aviones no, que van por encima. Repetidas las fotos con eso, desde
encima de la costa norte y desde el Teide la capa cerrada ya no deja ver las
calles, y con la capa rota se ven por los huecos.

### Las pruebas

En `resplandor-de-ciudades.test.ts`: los treinta y un municipios suman la
gente de la isla en el padrón; los diecinueve de la tabla llevan la luz de la
ley y los doce de fuera la suya; el Teide, por zonas, como lo reparte Aubé,
a un 15 %, y entero, lo de Illumina; Güímar, el segundo que más aclara el
Teide, ya por encima de Santa Cruz y de La Laguna. Y la capa: sin ciudad
debajo, nada; de día, nada; con el doble de gente, el doble de luz; bajo la
ley, menos; la de abajo, 10,1 veces el cenit despejado, el mismo que cuentan
la cúpula y las estrellas; la de arriba, con lo que cruza la capa, menos
cuanto más gorda; encima de la ciudad más que encima del mar; y la rejilla
dice lo mismo que la cuenta, casilla a casilla, a un 5 %. Sobre el árbol de
antes fallan las trece nuevas: los once municipios, la ley que no llevaban,
el Teide por zonas (lo de dentro, 0,79 de lo que toca), Güímar que no estaba,
y las funciones de la capa, que no existían. Las de antes siguen pasando, y
las de `sky.test.ts`, `nubes.test.ts` y las demás que usan el cielo, sin tocar
ningún umbral.
