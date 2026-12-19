# 0037 — Las misiones de servicio: la carga frágil y el reloj que no empuja

Fecha: 2026-12-19
Estado: aceptado · recoge las decisiones de H278 y H279, que solo estaban en
el código, y añade la enmienda H291, el traslado con reloj

## Contexto

El issue #29 pide «el avión del pueblo»: misiones en las que se vuela para ser
útil y no para ser hábil, con la geografía paraguaya de protagonista. Hasta la
tanda 140 sus decisiones se fueron escribiendo en los comentarios de
`src/content/missions.ts` y `src/missions/`, sin un ADR que las juntara. Este
lo es, y empieza por resumir lo que ya estaba, para que la enmienda H291 tenga
dónde apoyarse.

## Lo que ya estaba

- **La carga frágil (H278).** Lo que se lleva tiene un estado que se ve
  dibujado: entera, golpeada o rota. Lo deciden la toma (`touchdownSinkRate`:
  suave hasta 1 m/s, golpe por encima de 2, rota por encima de 3,05, los diez
  pies por segundo de la CS-25.473) y los tirones (`loadFactor`: medio g de
  apartamiento, el de la turbulencia moderada). No castiga: la misión se cumple
  igual. Ver `missions/carga.ts`.
- **«La creciente», de Asunción a Pilar (H278)**, con la radio como carga
  frágil.
- **«La niebla», de Asunción a Encarnación y a Ayolas (H279)**: el destino
  cerrado y el desvío al alternativo, que es lo que cumple la misión.
- **El traslado, de Concepción a Asunción (H279)**: una persona al hospital,
  sin carga frágil —una persona no llega «rota»— y sin `gentle`.

Las tres misiones de servicio hablan igual: la instructora en los tres
peldaños de abajo y la voz de tierra paraguaya en el de cabina, con la
tarjeta dibujada en los cuatro. Ver `decirDeLaMision` en `game.ts`.

## Enmienda H291: el traslado con reloj

La versión avanzada del traslado del issue: un transporte urgente en el que la
urgencia y la mano suave tiran para lados opuestos, que es el dilema de un
piloto sanitario. Es `SANGRE_A_CONCEPCION`, «Sangre para Concepción».

### Qué se lleva, y por dónde

**Sangre, en una nevera, del banco de la capital al hospital de Concepción.**
El issue daba a elegir entre sangre y un órgano. La sangre se cuenta sin miedo
a quien tiene cuatro años —se dona, se guarda en frío y se lleva a quien la
necesita— y su camino de verdad es ése: de la capital a los hospitales del
interior. Un órgano viaja al revés, del donante al centro de trasplante, y su
carga frágil acabaría en un dibujo que no se puede enseñar.

**La ruta es la del traslado de H279, en el sentido de la sangre**: Silvio
Pettirossi a Concepción, doscientos kilómetros casi por el meridiano. Los dos
campos ya están en el juego, Asunción trae Concepción como destino y el juego
le pone de alternativo **Pedro Juan Caballero, a 185 km** (`elAlterno`, entre
los campos que se montan con ese vuelo: Yvytu Rape, Concepción, Pedro Juan y
Pilar). Caben el JAZ 20, el JAZ 25 y el JAZ 40; los demás no caben en los
1.862 m de Concepción y la misión no se les ofrece.

### La urgencia se gana como se gana de verdad

No volando a lo loco. Con tres cosas, que la misión dice en este orden:

1. **La prioridad del control.** Un vuelo sanitario lo dice en la casilla 18
   del plan de vuelo: `STS/HOSP`, «for a medical flight declared by medical
   authorities», o `STS/MEDEVAC`, «for a life critical medical emergency
   evacuation» (OACI, Doc 4444, PANS-ATM, apéndice 2). Aquí va **HOSP**: lo
   declara el sistema de salud y no va nadie a bordo con la vida en riesgo.
   El indicador **pide** trato especial y no lo garantiza: la OACI no fija
   cuánta prioridad da cada uno, y donde está escrito —la orden de control de
   la FAA, JO 7110.65, párrafo 2-1-4— la da a quien se identifica por radio
   como `MEDEVAC`, y a HOSP cuando lo pide de viva voz. Por eso la instructora
   dice que «la torre sabe que vamos con apuro», y no que nos deja pasar
   primero; y la voz de cabina, «HOSP en el plan». No se encontró a tiempo la
   publicación de la DINAC que lo concrete para el Paraguay; el plan de vuelo
   paraguayo es el de la OACI.
2. **La ruta directa.** No hay puntos por el camino: despegar y aterrizar en
   Concepción, con la flecha derecha a ella.
3. **No perder tiempo en tierra.** El frío corre desde que empieza la misión,
   en tierra igual que en el aire.

**Pendiente: la prioridad en la radio del juego.** El plan de vuelo del juego
no lleva la casilla 18, el indicativo no añade nada y la torre no ordena a
nadie por la prioridad sanitaria (ver el ADR 0029, «quién va primero»). Hoy la
cuenta la instructora; que la dé la radio es trabajo aparte.

### El reloj es el frío de la nevera, y se carga como el combustible

La nevera sale con **frío para el plan entero**, con la misma cuenta que el
combustible (`cargaParaElPlan`): el tramo al destino y el del alternativo a su
crucero, la maniobra de media hora y los cuarenta y cinco minutos de reserva
(OACI, Anexo 6, parte I, 4.3.6.3). Es `tiempoDelPlan` en
`flight/combustible.ts`. Los servicios de sangre cargan la nevera para el
tiempo de transporte previsto con su margen; aquí ese margen se planea como se
planea el del combustible, que es lo que el juego ya enseña.

Así **una frustrada y un desvío caben dentro**, porque para eso se planean:

| Avión | Frío al salir | El vuelo derecho | Con una frustrada y el desvío a Pedro Juan |
|---|---|---|---|
| JAZ 20 | 182 min | ~71 min, quedan 2 copos | ~132 min, queda 1 copo y 50 min |
| JAZ 25 | 192 min | ~76 min, quedan 2 copos | ~142 min, queda 1 copo y 50 min |
| JAZ 40 | 141 min | ~49 min, quedan 2 copos | ~91 min, queda 1 copo y 50 min |

Los cincuenta minutos de la última columna no son casualidad: son la maniobra
y la reserva menos el rodaje y la frustrada. Lo que no cabe es quedarse dos
horas parado o dar vueltas sin ir a ninguna parte, que es justo lo que se
quiere enseñar. Las cifras las comprueba `missions/nevera.test.ts`.

**Y una frustrada se felicita como en todas** (`vuelo.frustrada`: «¡Bien
hecho! Te fuiste al aire»), sin nada de la nevera encima: el reloj no dice
nada al irse al aire, porque no hay nada que decir.

**Quedarse sin frío no castiga.** La misión se cumple igual; la instructora lo
cuenta una vez y en calma —esa sangre vuelve al banco y sale otra— y se vuelve
a intentar.

### Cómo se ve y se oye en cada peldaño

El reloj sigue la escalera (`flight/escalera.ts`): el dibujo en los cuatro y
los números donde se abren las cifras.

| Peldaño | Se ve | Se oye |
|---|---|---|
| Guyrami (dibujo) | La nevera junto a los puntos del progreso, con **tres copos azul hielo** que se van de a uno, cada tercio del frío; el que se fue queda como un punto apagado en su sitio. La flecha a Concepción. Las tarjetas, solo dibujo. | La instructora: la presentación, el «derecho a Concepción» al despegar y el cierre; y una vez por vuelo, la toma suave, el golpe, la nevera rajada y el frío que se acaba. |
| Tukã (palabra) | Lo mismo, y una palabra en la tarjeta: «¡A Concepción!», «Concepción», «¡Llegó!». | Igual. |
| Taguato (cifra) | Lo mismo con la frase entera en la tarjeta, y **los minutos de frío** al lado de la nevera: «2 h 41», «38 min». Sin segundos y en el color del dibujo. | Igual. |
| Taguato Ruvicha (cabina) | Lo mismo, con los minutos; lo de la voz de tierra, escrito en la tira de la radio. | La voz de tierra por el interfono, con su registro: «Vuelo sanitario a Concepción, HOSP en el plan». Nadie explica la nevera: se ve. |

Nada de rojo, de parpadeo, de música ni de sacudida cuando se va un copo: el
frío se va despacio, como se va de verdad. La sacudida es del golpe, como con
la radio.

### La mano suave, como en «La creciente»

La nevera es una cosa, y es la carga frágil (`QueSeLleva = "nevera"`), con los
umbrales de siempre: golpeada, ladeada y con la tapa abollada; rota, rajada de
arriba abajo; y con la toma suave, brilla. Lo de dentro no se dibuja nunca. El
frente lleva una gota, la del cartel de donar sangre, y no una cruz: la cruz
roja es un emblema protegido, no un dibujo. Sin `gentle`: la misión no castiga.

### Las frases

Nueve, sin grabar, al final del guion y sin renumerar
(`scripts/frases-para-grabar.mjs`, `DE_LA_SANGRE` y `DE_LA_NEVERA`): seis de la
misión —la instructora y la voz de tierra— y tres de la nevera, que esperan su
toma en `ESPERAN_SU_TOMA` de `audio/por-grabar.test.ts`. El golpe es el de
siempre, `vuelo.carga.golpe`, que ya valía para cualquier carga.

### Lo medido en el vuelo entero

`OGA_MISION=sangre-a-concepcion node scripts/verificar-vuelo-entero.mjs
pettirossi taguato 12 jaz-20 concepcion`, en el puerto 5693. El banco despega
de verdad y pasa a la final de Concepción, así que el trayecto no se vuela y
el frío apenas se mueve:

- 76 de 76 comprobaciones, 6 sin medir. La misión, 2 de 2 y cumplida: la
  presentación a los 0 s, «derecho a Concepción» a los 186,5 s, ya en el
  aire, y el cierre a los 556,6 s, en tierra.
- **La nevera, con 182 minutos de frío**, los del JAZ 20 con Pedro Juan de
  alternativo: Concepción estaba montada y el plan salió entero.
- Hubo **una frustrada** por toma larga, felicitada (`vuelo.frustrada`, y el
  galón de la frustrada), y la misión se cumplió en la segunda.
- La toma, firme a 1,43 m/s: entre la suave y el golpe, así que la nevera
  llegó entera y sin celebrarlo, como tenía que ser.
- En el HUD, al acabar: entera, los tres copos y **«2 h 52»**, que es lo que
  queda de 182 minutos con 9,3 minutos de misión. El reloj se paró al
  entregar: rodando hasta el puesto ya no bajó.
- **Y destapó un fallo**: la nevera se cargaba cuando Concepción se terminaba
  de montar, con el avión ya rodando, y el tiempo en tierra de antes no
  contaba. Se arregló descontándolo al cargarla (`neveraDesde` en
  `game.ts`).

Y otra vez, ya con el arreglo y en Guyrami, el peldaño sin cifras: 79 de 79
comprobaciones, 7 sin medir, y la misión cumplida, otra vez tras una frustrada
por toma larga. Esta vez Concepción estaba montada desde el principio y la
nevera se cargó a los 0 s, con sus 182 minutos. Se llevó **un golpe en el
aire** a los 382 s —un tirón de medio g, con baches en el parte del día y la
frustrada por medio— y llegó golpeada; la toma, firme a 1,14 m/s. En el HUD,
**los tres copos y ningún número**, que es lo que pide el peldaño.

### Lo que no hace

- **Aterrizar en el alternativo no cumple la misión**, como en las demás de
  servicio salvo «La niebla». La nevera tiene frío para ese desvío, y el
  desvío se felicita, pero la misión se queda abierta. Que la sangre siga por
  carretera desde Pedro Juan sería una misión con dos finales, y no entra aquí.
- **El banco del vuelo entero no vuela el trayecto**: sube y pasa a la final
  del destino, así que el frío apenas se mueve en él. El reloj se comprueba
  sin navegador.
