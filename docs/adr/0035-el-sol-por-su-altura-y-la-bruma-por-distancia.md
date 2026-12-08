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
