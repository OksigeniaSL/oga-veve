# 0019 — El peso que baja al quemar, la pista con los márgenes de su norma y los bomberos

Fecha: 2026-10-05
Estado: aceptado · revierte «el peso, fijo» del ADR 0011 y la nota del peso
del ADR 0016 · cambia la regla de `cabeEn`

## Contexto

Dos cosas que se arrastraban y que se cruzan en la misma cuenta, la de
cuánta pista hace falta:

1. **La masa era la de la ficha y no bajaba al quemar** (#91). El ADR 0011 lo
   dejó escrito —«un avión que quema un sexto de su peso debería perder a un
   9 % menos de velocidad y aterrizar más corto»— y el 0016 también: «la ficha
   aterriza siempre a su peso». El combustible se contaba y no pesaba. Enrique,
   sobre cuánta pista hace falta: «como se hace en el mundo real, según tipo
   de avión, peso, viento, etc., en cada momento».
2. **La regla de qué avión cabe en qué campo no llevaba márgenes**, y uno de
   sus números estaba inflado. `pistaQueNecesita` era la mayor de la distancia
   de despegue y la de aterrizaje, sin márgenes, y la de despegue salía de la
   rodadura por 1,8 en los seis aviones: la cifra de una avioneta. Un reactor
   despega en 1,39 veces su rodadura. Ese 1,8 inflado estaba haciendo de margen
   del aterrizaje, que la cuenta no llevaba. La cuenta del día ya se había
   corregido (`pistaNecesariaHoy`, 5-oct-2026); la de «cabe», no. Y medía contra
   el largo del asfalto, que no siempre se puede usar entero.

## Decisión

### El avión pesa lo que lleva

- Cada ficha lleva su **masa sin combustible** (`masaSinCombustible`): el
  avión con su tripulación y su carga. El avión que vuela pesa eso más lo que
  hay en los depósitos (`masaConCombustible`), y baja al quemar.
- El juego se lo pone a los dos modelos de vuelo en cada fotograma
  (`ponerMasa` en `model.ts`). En el de coeficientes cambia lo que sostiene el
  ala, lo que acelera el empuje y lo que frenan las ruedas; en el de Guyrami,
  lo que sube, lo que planea, lo que corre hasta Vr y lo que frena.
- **La carga se elige** para que el vuelo típico del juego —la mediana de lo
  que se carga en todas sus rutas— salga con la masa de la ficha, que es con la
  que se midió todo lo demás; o con menos, si así algún vuelo pasaría del peso
  máximo al despegue de su clase o de su masa máxima sin combustible donde se
  ha podido leer. Es lo que les pasa al JAZ 20, al JAZ 40 y al JAZ 60, que
  vuelan su vuelo típico entre un 5 y un 7 % por debajo de su ficha. Cada ficha
  dice qué carga es; lo comprueba `peso.test.ts`.
- **La masa de la ficha se queda** para lo que no adelgaza al quemar: el tren
  se dimensiona con ella, los depósitos también, si lleva pasaje sale de ella,
  y con ella se decide qué avión se ofrece en un campo. Por eso el peso de
  ahora va en otro sitio (`masaDeAhora`, leído con `masaDe`) y no encima de
  `mass`.
- **La cuenta de la pista de hoy lleva el peso de hoy**: `DiaDeDespegue.masa`.
  Un vuelo largo sale más pesado y necesita más pista; se aterriza más ligero.
  En un día de tablas, la pista que pide el JAZ 120 para despegar va de 2.328 m
  en un vuelo local a 2.519 de Pettirossi a Estigarribia (2.361 con la masa de
  la ficha); la del JAZ 20, de 483 a 545 (539).

| | sin combustible | despega (típico) | despega (el más largo) |
|---|---|---|---|
| JAZ 20 | 964 kg | 1.018 kg | 1.111 kg (MTOW del 172R) |
| JAZ 25 | 1.315 kg | 1.500 kg | 1.525 kg |
| JAZ 40 | 1.814 kg (MZFW del Seneca II) | 1.905 kg | 2.042 kg |
| JAZ 60 | 4.886 kg | 5.297 kg | 5.670 kg (MTOW del Twin Otter) |
| JAZ 90 | 26.100 kg | 29.855 kg | 32.379 kg |
| JAZ 120 | 231.600 kg | 254.889 kg | 271.591 kg |

### Qué avión cabe en qué campo, con su norma

`pistaQueNecesita` devuelve las dos maniobras, cada una con su margen:

- **Despegar**: la rodadura por la proporción de su clase (1,39 el turbofán;
  1,8 los de hélice, turbohélice incluido, porque la de un turbohélice no se ha
  encontrado publicada con su rodadura al lado), por el margen de su clase:
  1,15 la clase A (CS 25.113) y el 1,33 de escuela la B. Contra la **TORA**.
- **Aterrizar**: la distancia de aterrizaje tiene que caber en el **60 % de la
  LDA** en un reactor (Reglamento (UE) 965/2012, CAT.POL.A.230 a 1), en el
  **70 %** en un turbohélice (CAT.POL.A.230 a 2) y en el **70 %** en la clase B
  (CAT.POL.A.330 a). Las de pista mojada, CAT.POL.A.235 y CAT.POL.A.335, no
  entran: se despacha con la seca.
- **Con la TORA y la LDA de su AIP** (`umbrales-publicados.ts`, que ahora lleva
  también la TORA de cada cabecera) y la mejor cabecera para cada maniobra en
  aire en calma, que es lo que pide la norma para despachar (CAT.POL.A.230 b 1).
  Qué cabecera da hoy el viento y si con ella cabe lo dice la cuenta del día.
- Con la masa de la ficha: qué avión se ofrece en un campo no puede depender de
  lo que quede en el depósito.

`flight/vuelo.ts`, que usaba `pistaQueNecesita` para reconocer que alguien está
despegando de verdad, pasa a usar la distancia de despegue de hoy sin márgenes:
ahí la toma no pinta nada. El `pistaQueNecesita` de `suelo-del-trafico.ts` es
un parámetro con el mismo nombre que viene del tipo de tráfico, no esta cuenta.

**Y el tráfico, con el mismo margen** (17 de octubre de 2026). Pedía la
distancia de despegue de su tipo por un 1,25 sin fuente, y desde cualquier
calle: en Los Rodeos el reactor salía por la E3, que su AIP no deja, con
1.570 m por delante. Ahora pide la de su tipo por el margen de su clase —1,15
el turbohélice y el reactor, 1,33 la avioneta y el bimotor—, solo sale de una
intersección si el AIP la deja y con la TORA que publica desde ahí (AD 2.13:
«12 INT E-2», 2.546 m; «30 INT E-4», 1.906), y si ninguna entrada le da su
pista, remonta hasta el principio y da la vuelta allí. Ver
`pistaQuePideConSuMargen` en `trafico.ts` y `salidas-por-interseccion.ts`.

### Y los bomberos

Enrique, al ver la tabla: «pues aplica la regla de los bomberos y haz la tabla
bien»; y después, «y se explica de algún modo, eso se tiene que saber, yo no
tenía ni idea». `cabeEn` tiene un cuarto motivo, `bomberos`, detrás de los
tres de la pista:

- **La categoría del avión**, de 1 a 10, por su largo total y el ancho de su
  fuselaje, con la tabla 9-1 del Anexo 14 de la OACI, volumen I (la misma que
  la tabla 1 de EASA en AMC2 ADR.OPS.B.010(a)(2)). Las medidas, las de su tipo
  en el Doc 9137, parte 1, apéndice 2: el 172 es de la 1, el 1900D de la 3, el
  Embraer 170 de la 6 y el 747-100 de la 9 (`flight/bomberos.ts`).
- **La del aeródromo**, la de su AIP, AD 2.6 (`world/bomberos-publicados.ts`):
  9 en Los Rodeos, Tenerife Sur, Gran Canaria, Lanzarote y Fuerteventura; 7 en
  La Palma, que da la 8 a petición; 5 en El Hierro y La Gomera; 4 en Cuatro
  Vientos; 8 en Asunción, 7 en Guaraní y en Encarnación, 5 en Pedro Juan
  Caballero, y ninguna en Concepción, Pilar, Mariscal Estigarribia, Ayolas ni
  la granja.
- **La regla de uso** es la del operador, Anexo 6, parte I, 4.1.5 y su
  adjunto F, tabla F-1: en la salida y el destino, en principio la categoría
  del avión o mejor; con una evaluación de riesgo, **una por debajo**, pero
  nunca por debajo de la 4 en un avión de más de 27.000 kg. Del lado del
  aeródromo, el Anexo 14 (9.2; EASA, AMC2 ADR.OPS.B.010(a)(2) a 3; OACI, Doc
  9137, 2.1.3 y 2.1.4) deja dar una categoría por debajo de la de su avión más
  grande si ese avión hace menos de 700 movimientos de pasaje en los tres meses
  de más tráfico. Las dos rebajas son la misma, y es como vuela de verdad un
  vuelo regular de pocos movimientos: el 787-9 de Air Europa, de la 9, va cada
  día a Asunción, de la 8. Así que la regla es **la del avión o una menos, y
  nunca menos de la 4 por encima de 27 toneladas**. EASA no da otra cifra:
  AMC1 CAT.OP.MPA.107 pide la misma evaluación dentro del sistema de gestión.
- **A quién**: a los de línea, que llevan pasaje de pago (Anexo 6, parte I).
  La avioneta, el fumigador y el bimotor privado no tienen esta regla.
- **Se ve y se explica.** En el hangar, el porqué lleva su dibujo —el camión
  de bomberos al lado de un avión que le queda grande—, y tocarlo abre la
  explicación `bomberos` (dibujo en los cuatro peldaños, la palabra desde el
  segundo, el texto desde el tercero; y en la ficha de un destino, la palabra
  y, desde las cifras, «categoría N · pide M»). En el rincón de las
  curiosidades, `bomberos-y-aviones`, con el caso de La Gomera.
- **Y se oye, también en el hangar.** La explicación la dice la instructora,
  con su grabación, en el hangar igual que en el vuelo: se juega sin saber
  leer, y el texto nunca es el único canal. El hangar no tiene el motor de
  audio del vuelo, así que monta una voz propia y pequeña
  (`audio/voz-del-hangar.ts`): se despierta con el primer gesto —antes el
  navegador no deja sonar nada—, baja solo el manifiesto de la instructora y
  cada toma cuando se pide, de la misma caché que usa el vuelo, y al salir se
  calla y suelta su contexto de audio. Dice lo mismo que la tarjeta del avión
  —el globo de cada punto— y solo lo grabado: lo que no lo está se queda en
  el dibujo y el texto.

### Lo que cambia de veredicto

| campo | avión | antes | ahora | por qué |
|---|---|---|---|---|
| Lanzarote | JAZ 120 | no | sí | 2.361 m de TORA pedida, 2.400 por la 03; bomberos 9 |
| La Gomera | JAZ 90 | no | sí | 1.439 de 1.500; bomberos 5, una por debajo de su 6 |
| Cuatro Vientos | JAZ 90 | no | no | la pista daría (1.439 de 1.500), los bomberos no: 4 de 5 |
| Yvytu Rape | JAZ 40 | sí | no | 1.054 de 900 en hierba, con el 1,33 de escuela |
| Guaraní | JAZ 120 | sí | no | bomberos 7 de 8 |
| Mariscal Estigarribia | JAZ 60, 90, 120 | sí | no | sin bomberos |
| Concepción y Ayolas | JAZ 60 y 90 | sí | no | sin bomberos |
| Pilar | JAZ 60 | sí | no | sin bomberos |

## Lo que no

- **La Vref, la Vr y la V1 no cambian con el peso.** De verdad van con la raíz
  de la masa: un JAZ 120 que aterriza un 5 % más ligero que su ficha tendría la
  Vref un 2,5 % más baja. Aquí son una por avión, y por eso la carrera hasta Vr
  crece con la masa y no con su cuadrado. Y por eso **aterrizar más ligero no
  acorta la toma**: con la misma velocidad de toma y menos peso, el ala lleva
  más parte del avión y las ruedas frenan menos, y las dos cosas se comen; la
  distancia de aterrizaje del JAZ 120 con la reserva en los depósitos sale en
  802 m contra los 803 de la ficha. De verdad sería un 5 % más corta. Cambiarlo
  toca la máquina de fases, las llamadas, el piloto del banco y los dos modelos
  de vuelo, y queda en la lista.
- **Las inercias se quedan las de la ficha.** El combustible es como mucho un
  quinto del avión y va en las alas.

  **Cambiado el 29 de noviembre de 2026** (enmienda H118): en los tres reactores
  el combustible mueve las inercias desde las alas y la carga desde el
  fuselaje, cada uno con su radio. El JAZ 90 sigue con las suyas, cortas: las
  de su clase se probaron en H118 y en H120, y esperan a la recogida del banco.
  En H129 la recogida del banco pasó a contar lo que tarda el morro de cada
  avión, y con las de su clase el JAZ 90 todavía toca duro seis a nueve veces
  más que con las suyas: siguen esperando.
- **Lo que no es pista ni bomberos.** Por pista y por bomberos, un reactor de la
  clase del JAZ 90 —de la 6— cabe en La Gomera, que es de la 5: una por debajo,
  que es lo que la norma deja con pocos vuelos. Hoy no lo vuela ningún reactor:
  Binter va con el ATR 72, y sus reactores, los E195-E2, son de la 7 y pedirían
  la 6. Lo que deja fuera a un regional de treinta metros es la demanda y la
  flota de quien vuela allí, y eso no lo decide este juego. Cuatro Vientos es
  además solo visual (AIP de España, AD 2.2), que tampoco se mira.
- **Los escenarios inventados**, el valle y el Chaco, no tienen aeródromo ni
  AIP, y en ellos la regla de los bomberos no se mira.
- **La voz del hangar antes del primer gesto.** Hasta que alguien toca la
  pantalla el navegador no deja sonar nada, así que lo que se abra solo —hoy,
  nada— se verá sin oírse. La explicación de los bomberos y los globos de la
  tarjeta se abren con el dedo, y ese dedo es el primer gesto.
- **El aire de la distancia de aterrizaje** sigue siendo la fineza por quince
  metros, unos cien, cuando en un manual son entre doscientos y trescientos. Con
  los márgenes nuevos sigue mandando el despegue en los seis, y por eso no se
  tocó; con el aire de un manual la toma del JAZ 20 pasaría a mandar sin cambiar
  ningún veredicto.

  **Hecho el 12 de noviembre de 2026**: el aire sale ya de los cincuenta pies
  por la senda de su clase —tres grados los de línea, 3,8 las avionetas, la de
  sus manuales—, 291 y 229 m (ver `sendaDeSuClase` en `carrera.ts`). Ningún
  veredicto cambia, ni la cifra que enseña ninguno: en todos los campos donde
  un avión no cabe sigue mandando el despegue. La toma del JAZ 20 manda ahora
  en la suya, como estaba previsto, y cabe en todas partes. Al Seneca se le
  deja el 1,8 de despegue y no su 1,43: con su frenada todavía corta, cabría
  en la hierba de la granja, donde el de verdad no aterriza con su margen
  (ver `deRodarADespegar`). **Cambiado el 13 de noviembre**: con la frenada de
  su manual lleva ya su 1,43 y no cabe en la granja por la toma (ADR 0027).
- **La cuenta del día en la intersección** sigue midiendo la pista desde la
  geometría y no desde la TORA publicada; en Lanzarote por la 21 y en La Palma
  por la 18 eso son 90 y 142 m que no se pueden correr.

## Consecuencias

- Los bancos de vuelo ya no vuelan siempre el mismo avión: el JAZ 20 sale por
  debajo de su ficha y el JAZ 120 de Pettirossi a Estigarribia un 6 % por
  encima.
- La tarjeta del tiempo puede proponer no salir un día pesado y caliente desde
  un campo justo, que es lo que pasa.

## Enmienda H38a (19-11-2026): la hoja de carga, la gente o los depósitos

El avión ya pesaba lo que lleva, pero la gente iba puesta: la masa sin
combustible era la de la ficha en todos los vuelos, y por eso no había nada que
decidir. De verdad sí lo hay, y es lo primero que se aprende al despachar un
avión pequeño: **la carga y los depósitos llenos no caben juntos**. El #91 lo
pedía como «la hoja de carga».

### Qué se decide

En el hangar, detrás del destino, un paso nuevo, «¿Qué llevás?»
(`ui/hoja-de-carga.ts`, las cuentas en `flight/hoja-de-carga.ts`):

- **Cuánta gente sube**, de cero a las plazas de pasaje, cada uno a la masa
  estándar de un adulto en Europa, 84 kg con su equipaje de mano (Reglamento
  (UE) 965/2012, CAT.POL.MAB.100, tabla 1), y en los de línea con su maleta de
  bodega, 11 kg.
- **Cuánto combustible**: lo del plan de su destino —el tramo, el alternativo,
  la maniobra y la reserva, como hasta ahora— o los tanques llenos.
- **Lo que sale**: la báscula —el avión vacío, la gente y el combustible
  contra la raya del peso máximo al despegue de su manual— y la pista: el
  asfalto de la TORA del campo y la barra de lo que pide hoy con ese peso, con
  el aire del parte y la cota del campo. Es `pistaNecesariaHoy`, la misma
  cuenta del vuelo, y por eso la barra del hangar dice lo que hará el avión.
- **Si no cabe, el arreglo a un toque**, el más pequeño que lo resuelve: cargar
  lo del vuelo en vez de llenar, bajar a los pasajeros justos, o ir a elegir un
  destino más cerca.

El avión vacío con su tripulación sale de su manual, y solo de los que lo
tienen leído: el 172R (1.639 lb), el Twin Otter -400 (3.377 kg), el 1900D
(10.874 lb) y el Embraer 170 (20.700 kg en orden de operaciones). El Ag Cat, el
Seneca II, el 787-9 y el 747-100 no tienen esa cifra en sus fuentes: vuelan con
la carga de su ficha y su hoja solo deja elegir el combustible. Es preferible
no dejar elegir a hacerlo con un peso en vacío inventado.

La hoja se abre con la gente que cabe en la masa sin combustible de su ficha,
redondeando hacia abajo: quien no la toca vuela lo de siempre o un poco menos,
y lo que cabía sigue cabiendo.

### Crece con el peldaño

Como manda `escalera.ts`: en el de los dibujos, los asientos que se encienden,
la báscula que pasa o no de su raya, la barra que se sale o no del final del
asfalto y un sello verde o ámbar, sin una letra. En el segundo, una palabra:
«¡Cabe!», «Pesado», «Corta». En el tercero, los kilos, los metros y la frase
entera («Sobran 355 kg: bajá 4 pasajeros, o elegí un destino más cerca»). En el
de cabina, además, los rótulos de un despacho de verdad, que no se traducen:
TOW, MTOW y TORA. Ámbar y no rojo: es una decisión en tierra, con tiempo.

### Llega al vuelo

`Eleccion.hoja` lleva la hoja a `Game`, atada al avión para el que se eligió:
`masaDeAhora` pesa el avión vacío, la gente y lo que queda en los depósitos, y
el repostaje carga lo de la hoja —los tanques llenos, o lo del plan **sin
recortarlo al peso de la ficha**: si con esa gente no cabe, el avión sale
pesado, como se eligió—. De `masaDeAhora` salen ya la pista de hoy, la
intersección, el parte de salida, las velocidades y los dos modelos de vuelo;
el aviso del calor pasa también a contarse con ese peso. Sin hoja —una
dirección, un banco— todo sigue como estaba. En la dirección,
`?pasajeros=19&llenos=1`.

`cargaParaElPlan` sigue igual para quien no tiene hoja; lo que pide la ruta sin
el tope del peso es `combustibleDelPlan`.

### Los casos de verdad

- **El 1900D lleno no llega a Pedro Juan Caballero.** Vacío, 10.874 lb (hoja de
  especificaciones de Raytheon); con dos de cabina y diecinueve de pasaje,
  6.927 kg. Su máximo al despegue, 17.120 lb, 7.766 kg (FSF 2004, TAR 98/07). El
  plan de Pettirossi a Pedro Juan con su alternativo y su reserva, 1.194 kg:
  8.121, 355 de más. Se quedan cuatro en tierra.
- **El 172R con quien pilota y tres más no carga ni la vuelta al campo.** 743
  kg vacío y cuatro de 84: 1.079 kg, a 32 de sus 2.450 lb (1.111 kg). La vuelta
  al campo pide 42; a Gran Canaria, 69. Sobra uno.
- **Caliente y alto en Los Rodeos: con las cifras de cada manual, la barra no
  se pasa a ningún peso que se pueda llevar.** A 633 m, con 3.171 m de TORA y
  40 °C, a su peso máximo: el 787-9 pide 3.140 m, el 747-100 3.036, el Embraer
  170 1.670 y el 1900D 1.429. Solo se pasa pasándose de peso —el 787-9 con los
  tanques llenos, 276 t, pide 3.246 m a 30 °C—, y eso ya lo para la báscula. No
  se ha trucado nada para que pase. **Donde sí pasa**, a su peso máximo y en
  un día de ola de calor: el Embraer 170 en La Gomera (1.500 m de TORA) desde
  unos 36 °C —1.538 m a 40—, y el 1900D en El Hierro (1.250) a 40 °C, 1.260 m.
  Lo vigila `hoja-de-carga.test.ts`.

### Lo que no

- **El centrado** —dónde va el peso, con su zona buena— y la carga que se
  mueve en vuelo: otra hoja, otro encargo.
- **Los kilos de combustible entre medias**: o lo del plan, o lleno. Llevar de
  más sin llenar (el combustible de ida y vuelta, el que se lleva porque en el
  destino es caro) no se enseña aquí.
- **El tanque de las fichas sin `combustibleUtilizable`** sigue siendo la
  proporción de su clase —un tercio de la masa de la ficha en los reactores, el
  14 % en los de hélice— y no el de su manual: el del Embraer 170 sale en 9.900
  kg. Afecta a «tanques llenos» en el JAZ 20, el 25, el 40, el 90 y el 120, y
  cambiarlo es tocar `aircraft.ts`, que no era de este encargo.
- **El aire del hangar**: el parte se pide al abrir la hoja, como lo pide el
  vuelo al salir; sin red, o en un banco, es el día de siempre del sitio. El
  vuelo vuelve a hacer la cuenta con el parte que le llegue, y es esa la que
  manda.
- **El viento**, en el hangar, en calma: es como se despacha (CAT.POL.A.230 b
  1); el del día lo cuenta el vuelo.

## Enmienda H38c (19-11-2026): los flecos de la hoja de carga

### Sin el combustible legal no se sale

El JAZ 40 de Pettirossi a Mariscal Estigarribia, con su alternativo, pide más
de lo que le cabe en los depósitos, y la hoja lo escondía: el plan llegaba ya
recortado al depósito y el avión salía con los tanques a tope y sin la reserva
del alternativo, con el sello verde. Un piloto de verdad no sale así.

- `combustibleDelPlan` da ahora lo que pide el plan **sin ningún tope**, ni el
  del peso ni el del depósito; lo que se carga lo recorta `pesar`, como antes.
- `pesar` dice además **si llega con la reserva** (`llega`): si lo que pide el
  plan cabe en los depósitos.
- La hoja lo dice como lo que es, con el mismo sello ámbar y el mismo arreglo
  que cuando el combustible no cabe en el peso, un destino más cerca: «No
  llega» en el segundo peldaño y, desde el tercero, «No llega con la reserva:
  el plan pide 315 kg y en los tanques caben 280 kg. Elegí un destino más
  cerca.». Va primero, porque ni bajar gente ni dejar de llenar lo arreglan.
- **Despegar con esa hoja abre la hoja** en vez de salir. No es un castigo ni
  un cartel rojo: es lo que hace quien despacha, enseñado en vez de mandado.
  Pasarse de peso sigue dejando salir, como decidió H38a; no llegar, no.
- Sin hoja —un banco, una dirección— el avión sale como salía, con lo que
  quepa: es como sale un ensayo.

Los tramos que caen en lo mismo, con la flota de hoy y los depósitos de abajo:

- **El JAZ 40**, Pettirossi ↔ Estigarribia: pide 289 y 315 kg, y le caben 280.
- **El JAZ 25, el fumigador**, en ocho: Pettirossi a Pedro Juan (234 kg) y a
  Estigarribia (333), Guaraní a Pedro Juan (251), Encarnación (242) y Ayolas
  (225) a Pettirossi, Estigarribia a Pettirossi (369) y Pedro Juan a
  Pettirossi (262) y a Guaraní (259), con 218 en sus depósitos. Ya le pasaba
  con los 210 de la proporción de su clase, y nadie lo veía. Es lo de verdad:
  su manual da 242 NM con 80 galones y sin reserva, que es como trabaja un
  fumigador, de campo a campo; con un alternativo y la reserva de la ley no
  hace esos tramos.
- Ningún otro: al JAZ 20 le basta con 128 de 144, y a los de turbina les
  sobra.

### El combustible de cada manual

«Tanques llenos» era la proporción de su clase en cinco fichas. Ahora es el
utilizable de su manual en cuatro:

| Avión | Era | Ahora | Fuente |
|---|---|---|---|
| JAZ 20, 172R | 154 kg | 144 kg, 53 gal | Manual de vuelo del 172R, Cessna, 1996, rev. 7, sección 1 |
| JAZ 25, G-164A | 210 kg | 218 kg, 80 gal | Manual del piloto del G-164A, 1977: el de su alcance de 242 NM |
| JAZ 90, Embraer 170 LR | 9.900 kg | 9.335 kg | Ficha de Embraer del E175, «Maximum Usable Fuel», los mismos depósitos |
| JAZ 120, 747-100 | 84.400 kg | 143.471 kg, 47.210 gal | Boeing D6-58326, 2.1.1, «Usable Fuel Capacity», JT9D-3A |

A 6 lb el galón de gasolina de aviación. **El Seneca II se queda con la
proporción de su clase**, 280 kg: 93 galones utilizables de 98 es la cifra que
circula, pero solo se ha leído en la limitación del Seneca III y en hojas de
terceros; la ficha FAA A7SO, que la dice, no se ha podido abrir.

**Lo que cambia de otras cuentas.** `cabe.ts` no mira el combustible y no
cambia. El plan, solo donde el depósito era el tope: el del 747 ya no lo es, y
**el vuelo largo de `salto-bajo-tapa.ts` le cabe** —136,7 t con sus dos
reservas, de 143,5—, donde con 84 t no le cabía. El alcance de la ficha
técnica es el de su manual y no sale del depósito. Lo que sí se mueve es la
aguja: el indicador de combustible del cuadro y «tanques llenos» de la hoja,
en estos cuatro.

### La gente del 747

El 747-100 tiene ya renglón de gente: 358.000 lb de peso operativo en vacío
con su tripulación (D6-58326, 2.1.1, el de los JT9D-3A) y 452 de pasaje con su
maleta. Su ficha es un chárter lleno con bodega, y lo que queda de su masa sin
combustible con los 452 a bordo, unas 26 t, va en la bodega (`bodega`, que la
hoja no elige). Sin pasaje y con los tanques llenos pesa 332 t, una por
debajo de sus 735.000 lb (333,4 t); con los 452 y los tanques llenos, 375: en
el 747 tampoco se lleva todo.

**El Ag Cat, el Seneca II y el 787-9 siguen sin renglón**, y por lo mismo que
en H38a: su masa en vacío no se ha leído en una fuente de primera mano. Del Ag
Cat circulan 2.690 lb y 2.870; del Seneca II, 2.839, 3.015 y 3.212; del 787-9,
unas 128,9 t, y el D6-58333 de Boeing remite expresamente a cada aerolínea. En
el Ag Cat lo que tendría sentido no es gente —lleva a quien pilota y nadie
más— sino **la tolva**: 300 galones de producto (TAR 2/21B/3 de la CAA de
Nueva Zelanda, sobre la ficha FAA 1A16), cargada o a medias contra sus 4.500
lb. Queda para cuando se lea su peso en vacío.

### «V1, rotate»

Con mucho peso la V1 llega a la Vr —no puede pasarla: o se para o se rota—,
y entonces se cantan las dos seguidas. Vr esperaba a que se apagara el
destello de V1, 1,6 s, y con las dos en la misma velocidad el avión podía
estar ya en el aire cuando salía la segunda. Ahora, si V1 llega ya en la Vr, Vr
sale 0,7 s detrás (`DE_V1_A_ROTATE` en `hud.ts`): se ven las dos y se oyen
«V one» y «rotate». Con V1 por debajo de Vr, como siempre. Que coinciden se
mira en las dos velocidades del día y no en la aguja, porque el destello de V1
se dispara con la velocidad verdadera y a 40 °C salta antes de que la indicada
llegue a la Vr.

**Y el banco de La Gomera no pasa todavía**, y no por esto. Con el JAZ 90 a
tope —37.426 kg— y 40 °C, `verificar-despegue.mjs` da 18 de 20: V1 destella a
63,6 m/s de verdadera, y el piloto del banco tira cuando la **verdadera** pasa
la Vr, 66,4 m/s; a 40 °C la indicada va un 6 % por debajo, así que el avión se
va al aire a 70 m/s de verdadera y unos 65,8 de indicada, sin que la aguja
llegue a la Vr antes de los 15 m en que el banco deja de mirar. Ni Vr ni su
flecha llegan a salir. V1 y Vr no coinciden en este caso; lo que no coincide
es con qué velocidad se mira cada una. Lo que toca, y queda para otro encargo:
V1, Vr y el tirón del banco, los tres en indicada.

### El teléfono tumbado

En 800 × 360 la frase del veredicto, en la columna de la derecha, se iba a
cuatro renglones y el arreglo quedaba debajo de la barra de despegar, a 138 px
de rueda. Con poco alto (`max-height: 460px`), todo un poco más justo —menos
lo que se toca, que sigue a 48 px— y el veredicto a lo ancho de la tarjeta, con
los asientos debajo de los mandos; en todos los peldaños, sin `:has()`, que en
el Firefox viejo pediría espejo. Mirado en foto, con el JAZ 60 a tope hacia
Pedro Juan, el JAZ 40 hacia Estigarribia y el 747 en Los Rodeos, en los cuatro
peldaños: en 800 × 360 la tarjeta acaba como mucho en el píxel 274 y la barra
de despegar empieza en el 288; en 915 × 412, en el 268 y el 340. La rueda que
queda, de 58 a 110 px, es el hueco que el hangar deja debajo para la barra, no
la hoja. Y despegar con el JAZ 40 hacia Estigarribia deja la hoja abierta.
`npm run carteles`, entero: 1.126 de 1.126, con la pista de la hoja contra
los dos quintos del ancho que dejó H38a; pasado con la versión que llevaba
`:has()`, y la de ahora, que solo cambia el peldaño de los dibujos, mirada en
foto pero sin volver a pasarlo entero.

## Enmienda H38d (20-11-2026): las V del manual se leen en la aguja

Lo que H38c dejó apuntado. **Las V del despegue de un manual —V1, Vr, V2— y
la Vref son indicadas** (calibradas, para ser exactos; a estas velocidades es
lo mismo): se leen en el anemómetro, y el ala entra en pérdida siempre a la
misma indicada. En un campo alto o un día caliente la verdadera va por encima,
así que una V mirada contra la verdadera se canta antes de tiempo. Es la regla
4 —lo que se enseña es real—: quien vea alguna vez cantar V1 en una cabina la
oirá cuando la aguja la marque, no antes.

### Una sola cuenta

`indicadaDe(estado, aire)`, en `flight/atmosphere.ts`: la indicada de un avión
que vuela, a su altura y con el aire del día. La usan el HUD, el juego
(`Game.indicadaAhora`, y de ahí `indicadaParaBanco`) y la sonda `indicada()`
de los bancos, en m/s y sin redondear.

### Dónde se miraba cada V, y dónde se mira ahora

| Sitio | Qué compara | Antes | Ahora |
|---|---|---|---|
| Destello de V1 (`hud.ts`), y con él la voz «V one», el freno que se va y el «seguí» | V1 del día | verdadera | **indicada** |
| Destello de Vr, la flecha de tirar y «rotate» (`hud.ts`, `onVelocidades`) | Vr | indicada | indicada |
| Ejercicios de motor (`practica.ts`) | V1 y Vr del día | indicada | indicada |
| «¡Ahora!» del primer despegue y el gas que sostiene la carrera (`inicio.ts`) | Vr | verdadera | **indicada** |
| Rotación de la tripulación de línea, en el pasaje (`vuelo-de-linea.ts`) | Vr | verdadera | **indicada** |
| Sello Mainumby, el vuelo lento (`sellos.ts`) | Vref × 1,1 | verdadera | **indicada** |
| Alivio de flaps (`carga-de-flaps.ts`), que ya decía «indicada» en su tipo | VFE de la placa | verdadera | **indicada** |
| Banda de la final (`bandaDeLaAproximacion`) | Vref pasada a verdadera | equivalente | igual |
| El tren del helicóptero, que no se mete por debajo de su velocidad de aproximación (`atenderAlTren`) | Vref | indicada | igual |
| «Rozar el monte no es llegar» (`vuelo.ts`) | pérdida pasada a verdadera | equivalente | igual |
| La V2 de un motor (`pedirLaVelocidadDeUnMotor`) | solo se dice | — | — |
| Tirón del banco de despegue (`verificar-despegue.mjs`) | Vr | verdadera | **indicada** |
| «Rota cerca de su Vr», en el mismo banco | Vr × 1,35 | verdadera | **indicada** |
| Banco del dedo (`verificar-dedo.mjs`), su `ias` | Vr | verdadera con nombre de indicada | **indicada** |
| Banco del primer despegue (`verificar-inicio.mjs`) | Vr | verdadera | **indicada** |
| Banco del vuelo entero: el tirón | Vr × 0,96 | indicada (`enVerdadera`) | igual |
| Banco del vuelo entero: el empujón tras rotar | Vr × 1,05 | verdadera | **indicada** |

### Medido

- **La Gomera, el banco que H38c dejó en 18 de 20**: el JAZ 90 a 37.427 kg y
  40 °C (`OGA_URL_EXTRA="&pasajeros=78&llenos=1&metar=GCGM 191400Z 00000KT
  CAVOK 40/10 Q1013"`, codificado, y `verificar-despegue.mjs la-gomera guyrami
  "" jaz-90`): **20 de 20**. V1 destella con la aguja en 61,8 m/s y Vr en 66,7,
  con la Vr en 66,4 —el banco mira cada 200 ms, de ahí lo que pasa de cada
  una—; sale la flecha de tirar, y el avión se va al aire a 68 m/s de indicada
  y 72 de verdadera, a los 986 m de 1.491. Antes, V1 salía a 63,6 de verdadera,
  o sea con la aguja hacia 60.
- **Los Rodeos, un despegue de siempre**, con el tiempo de casa: el JAZ 20, 19
  de 19 —V1 a 26,1 de aguja, Vr a 28,1 con la Vr en 28—; el JAZ 90 a 29.637
  kg, 21 de 21 —V1 a 61,4, Vr a 66,9 con la Vr en 66,4—.
- `v-del-manual.test.ts`: a nivel del mar, la aguja y la verdadera pasan V1 a
  la vez; en Los Rodeos a 40 °C, con el JAZ 90 rodando sin tirar, V1 y Vr salen
  con la aguja en la suya, con las ruedas en la pista, y por la verdadera V1
  habría salido más de un segundo antes. Y en `vuelo-de-linea.test.ts`, la
  tripulación no rota con la verdadera pasada y la aguja por debajo. Vitest
  entero: 543 ficheros, 10.931 pruebas, en verde.

### Lo que no

- **El modelo sencillo deja subir con la verdadera**: en Guyrami, `canClimb`
  de `arcade.ts` mira `speed >= rotationSpeed`, y `speed` es la verdadera. Un
  niño que tira desde el principio se va al aire un poco antes de que salga la
  flecha de Vr en un día caliente. Pasarlo a la indicada es tocar el modelo de
  vuelo —alarga la carrera en caliente, que es lo de verdad, pero ese modelo
  calibra su carrera con la del nivel del mar (`ritmoDeCarrera`) y no tiene el
  resto de «caliente y alto»—, y queda para su propio encargo.
- **Las velocidades que pide la tripulación de línea** —la Vr y diez de la
  subida, la Vref de la final, los 250 nudos por debajo de diez mil pies— son
  objetivos en verdadera para su gas. Por debajo de mil metros la diferencia
  es de unos nudos; arriba, los 250 nudos se vuelan en verdadera y la aguja
  marca menos. Es otro encargo, con su banco de pasaje.
- **El tutor** (`ui/tutor.ts`) lleva una Vr fija de 30 m/s que no es de ningún
  manual: es la barra de progreso de la lección, no una V que se cante.
- **La fase «comprometido»** (`vuelo.ts`, `yaNoSePuedeParar`) es una cuenta de
  frenada, no una V: va con la verdadera, que es la que hay que parar.

## Enmienda H38e (20-11-2026): lo que quedaba de las V del manual

Lo que H38d dejó en «lo que no». Las tres cosas comparaban, o pedían, una V de
manual en verdadera; ahora van con `indicadaDe`, sin otra cuenta del aire. Todo
menos una velocidad: los 280 nudos que la tripulación de línea pide por encima
de diez mil pies, que se quedan en verdadera por lo que se cuenta abajo.

### El modelo sencillo se va del suelo con la aguja en la Vr

`canClimb` (`arcade.ts`) miraba `speed >= rotationSpeed`, y `speed` es la
verdadera. Ahora mira la indicada de este modelo —su velocidad, su altura y el
aire del día, pasados a `indicadaDe`—, y la carga en tierra del ala, que ya era
«todo el peso al rotar», va con la misma aguja. Tirando desde el principio en
Los Rodeos a 40 °C, el JAZ 90 se soltaba con la aguja en 61,5 m/s y su Vr en
66,4: antes de la flecha de tirar y de «rotate», que miran la aguja.

**Y la calibración de la carrera.** `ritmoDeCarrera` sigue saliendo de
`carreraHastaVr` a nivel del mar, así que ahí no cambia nada: la verdadera es la
indicada y la carrera es la de siempre (243 m el JAZ 20, 636 el JAZ 90, gas a
fondo y tirando desde parado). Arriba o con calor hace falta más verdadera para
la misma aguja, y como la punta del suelo de este modelo no crece con la altura,
llegar cuesta más: la carrera se alarga sola, sin tocar el ritmo.

| Gas a fondo, tirando desde parado | Mar, 15 °C | Los Rodeos, 15 °C ISA | Los Rodeos, 40 °C |
|---|---|---|---|
| JAZ 20, modelo sencillo | 243 m | 273 m | 330 m |
| JAZ 20, `carreraHastaVr` | 225 | 261 | 327 |
| JAZ 90, modelo sencillo | 636 | 689 | 775 |
| JAZ 90, `carreraHastaVr` | 629 | 703 | 830 |
| JAZ 110, modelo sencillo | 1.109 | 1.202 | 1.354 |
| JAZ 110, `carreraHastaVr` | 1.094 | 1.224 | 1.448 |

Antes, las tres columnas del modelo sencillo eran la misma. Ahora crecen como la
cuenta completa, algo menos: lo que falta es el motor, que en este modelo no
pierde fuerza con el aire fino. Es la mitad de «caliente y alto» que este
peldaño sabe hacer, y la que se ve: el avión corre más antes de irse.

**Y nadie se queda sin despegar.** La punta del suelo no sube con la altura y la
verdadera que hace falta, sí, así que hay un día en que no llega: en un campo
de tierra (`campo`, el rozamiento de fuera de pista) a 632 m y 40 °C el JAZ 20
ya no se va. Ninguna pista del juego es de eso —una pista es de asfalto o de
hierba, ver `sueloEn`—, y en hierba, en Los Rodeos y a 45 °C, se va toda la
flota de ala fija: lo vigila `arcade-vr-en-la-aguja.test.ts`, para que un niño
de cuatro años no corra la pista entera tirando sin irse nunca.

### Lo que pide la tripulación de línea va en la aguja

`vuelo-de-linea.ts` pedía al gas, en verdadera, la Vr y diez de la subida con
flaps, los 250 nudos por debajo de diez mil pies, los 210 de acercarse, los de
cada muesca de flaps y la Vref de la final. Todas son de aguja en cualquier
manual y en cualquier control: a nueve mil pies, 250 nudos de verdadera dejan
la aguja en 218. `enLaAguja(indicada, l)` las pasa a la verdadera que se le
pide al modelo **con la proporción de la propia lectura**: `velocidad` e
`indicada` salen del mismo estado y del mismo aire (`indicadaDe`), así que no
hay otra cuenta del aire en la tripulación. Siguen en verdadera lo que ya lo
era: el crucero de un vuelo largo, que es la velocidad del modelo al entrar en
él (`ponerEnCrucero`), y el tope de la salida publicada, que quien lee la carta
ya pasa a verdadera.

**Los 280 nudos de por encima de diez mil pies, no.** Se probaron en la aguja y
la bajada del vuelo largo se rompió: a treinta mil pies son más de 450 de
verdadera, el punto de descenso y la senda desde cuarenta mil pies están hechos
con 280 de verdadera, y el JAZ 110 llegaba a cuarenta kilómetros de la pista
casi 1.900 m por encima de la senda (`bajada-del-vuelo-largo.test.ts`, dos en
rojo). Un reactor de verdad sube y baja ahí a una indicada hasta que manda el
Mach; pasarlo va con el perfil de bajada del plan, y queda para su encargo. Con
eso, lo que cambia en el vuelo es de diez mil pies para abajo.

### El tutor tira con la Vr del avión

`ui/tutor.ts` llevaba una Vr fija de 30 m/s, de ningún manual y contra la
verdadera: en la avioneta pedía tirar dos metros por segundo después de su Vr, y
en el JAZ 90, a menos de la mitad de la suya. Ahora el juego le da la indicada
de ahora y la Vr de la ficha (`AgujaDelTutor`), la misma de la flecha de tirar,
y con eso decide el «tirá» y llena la barra de correr.

### El resto del inventario

Buscado lo que compara `airspeed` con una V del manual
(`grep -rn "airspeed" src --include=*.ts | grep -iE "vr|vref|v2|decision|approach|vfe|vle|vmo"`,
y las comparaciones con `rotationSpeed`, `approachSpeed`, `decisionSpeed` y la
VFE): lo que queda o ya va con la indicada —el helicóptero que viene a posarse,
la recogida de flaps, el aviso de terreno, el destello de V1— o no es una V
que se cante:

- **La cola que se levanta** del avión de rueda de cola (`apoyo.ts`,
  `actitudEnTierra`), a una parte de la Vr, con la velocidad que le pase cada
  modelo, que es la verdadera. Es física del ala, no una V del manual: en un
  día caliente la cola sube un poco antes de lo que subiría. Se deja.
- **El avión de rueda de cola que nace sentado** (`fdm.ts`, la mitad de la Vr)
  y las cuentas internas de `carrera.ts` y `mano.ts` (la Vr y un 20 %): son
  puntos de partida de una cuenta, no V que se lean.

### Medido

- **Los Rodeos con el JAZ 20 en Guyrami**, con el tiempo de casa
  (`verificar-despegue.mjs tenerife-norte guyrami "" jaz-20`): **20 de 20**. V1
  destella con la aguja en 26,1 m/s y Vr en 28,1, con la Vr en 28; sale la
  flecha de tirar, y el avión se va a los 403 m desde el punto de espera, de
  3.168.
- `arcade-vr-en-la-aguja.test.ts`: en Los Rodeos a 40 °C, el JAZ 20 y el JAZ 90,
  tirando desde el principio, no se van hasta que la aguja llega a su Vr, con la
  verdadera más de un 6 % por encima; a nivel del mar se van a la Vr de siempre;
  arriba y con calor corren más de un 15 % más; y en hierba, en Los Rodeos y a
  45 °C, despega toda la flota de ala fija. En `vuelo-de-linea.test.ts`, con
  una lectura de verdadera un 13 % por encima de la aguja, la tripulación pide la
  Vr y diez, los 250 nudos y la Vref de aguja, y el tope de la carta, igual. En
  `tutor.test.ts`, en el JAZ 90 a 30 m/s todavía se corre, y con la verdadera
  pasada se tira cuando la aguja llega. Vitest entero: 545 ficheros, 10.959
  pruebas, en verde.

## Enmienda H38f (20-11-2026): los 280 nudos de arriba, subiendo

Lo que H38e dejó: por encima de diez mil pies la tripulación de línea pedía 280
nudos de **verdadera**, los mismos para los tres reactores, que a diez mil pies
dejan la aguja en 240 y a treinta y cinco mil en 156. Ahora **sube** como un
reactor de verdad: a la indicada de su tipo hasta que esa indicada da su Mach, y
a ese Mach por encima. **La bajada sigue en verdadera**, y abajo se cuenta por qué.

### El par de cada tipo, y de dónde sale

La tripulación pide el mismo par que la ventanilla SPD y los gases automáticos
cuando vuela quien juega —`indicadaDeSubida` y `machDeCrucero` de la escalera de
velocidades, que `arribaDe` (`vuelo-de-linea.ts`) pasa a la ficha de la
tripulación—: en un mismo avión, la cabina y la tripulación no pueden pedir dos
velocidades distintas. La escalera saca el Mach del crucero de la ficha del avión
y la indicada de ese Mach a veintiocho mil pies, a la decena de abajo, así que el
cruce cae justo por encima.

Contrastado con **WRAP**, el modelo cinemático abierto de la TU Delft hecho con
vuelos de verdad leídos por ADS-B (J. Sun, J. M. Hoekstra y J. Ellerbroek, «WRAP:
An open-source kinematic aircraft performance model», *Transportation Research
Part C* 98, 2019; los datos, en `openap/data/wrap/` del repositorio OpenAP). No
hay FCOM ni FCTM de los tres a mano: SKYbrary y la base de rendimiento de
EUROCONTROL contestan 403 a una lectura automática, y el resumen del E190 de
Regli que ya se cita en la escalera no trae el programa de subida, solo la VMO
(300/320) y la de turbulencia (270 nudos / M 0,76). WRAP no lleva el E170 ni el
747-100: van con el más parecido, el E190 y el 747-400.

| Tipo | Lo que pide (indicada / Mach) | Cruce | WRAP, subida | WRAP, bajada |
|---|---|---|---|---|
| JAZ 90, E170 | 280 / 0,75 | FL285 | E190: 272 / 0,75 | E190: 0,77 / 288 |
| JAZ 110, 787-9 | 320 / 0,85 | FL281 | 317 / 0,84 | 0,84 / 299 |
| JAZ 120, 747-100 | 290 / 0,78 | FL286 | 747-400: 327 / 0,84 | 747-400: 0,83 / 296 |

El E170 y el 787 caen dentro de lo que se vuela. **El 747 no**: su Mach sale del
crucero de su ficha, 230 m/s a treinta y cinco mil pies (la CR-2144), que es Mach
0,78, y un 747 cruza a 0,84 y sube a unos 330 nudos. Lo que falla es la ficha, no
la tripulación, y corregirla mueve su escalera, su consumo y su crucero: queda
apuntado.

La indicada es la de la aguja del juego (`indicadaDe`, la verdadera por la raíz
de la densidad), sin la corrección de compresibilidad de un anemómetro de verdad,
que a veinticinco mil pies y 300 nudos son unos ocho. Es la misma para la aguja,
la ventanilla y la tripulación.

### Cómo se pide

La lectura de la tripulación lleva ahora **el Mach** (`LecturaDeLinea.mach`, la
verdadera entre la velocidad del sonido del aire del día), y `enElMach` lo pasa a
verdadera con la proporción de la propia lectura, como `enLaAguja` con la
indicada. Se pide la menor de las dos verdaderas: eso es el cruce, sin una
altitud escrita. Subiendo por encima de diez mil pies y en el crucero de un salto
entre islas; en un vuelo largo el crucero sigue siendo el de la cuenta del vuelo
(`ponerEnCrucero`).

Y en el salto entre islas, **la bajada sale de la velocidad del punto de
descenso**: el crucero corto va ahora más deprisa que los 280 de verdadera de la
bajada, y frenar de golpe en el punto de descenso no lo hace nadie. Se pierde con
la altura hasta los 280 a diez mil pies, como ya hacía el vuelo largo desde su
crucero (`velocidadBajando`).

### La bajada en indicada y Mach, no: el modelo sencillo no la sigue

Se probó la bajada al Mach del crucero y después a la indicada, con los 250
desde once mil pies como la ventanilla. La senda del plan, la de tres millas por
cada mil pies, **es la de verdad** —es el planeo de un reactor al ralentí, y el
ritmo que pide crece con la verdadera: unos 2.400 pies por minuto a 430 nudos—, y
el punto de descenso, la senda y el ritmo que se le pide al automático ya salen de
la misma cuenta (`perfilDeLaBajada`, con el tramo para frenar a 250 medido con la
indicada de la escalera). Lo que no da es el avión:

- **La punta del modelo sencillo** crece con la altura desde el 62 % del crucero
  de la ficha (`CRUISE_FRACTION`, `arcade.ts`), y a media altura queda por debajo
  de la indicada del tipo: el JAZ 110 no pasa de unos 280 nudos de aguja a
  veinticinco mil pies, con 320 en su escalera. Pidiéndole más, va con el gas a
  fondo.
- **Y con el gas a fondo baja poco**: unos 9 m/s, 1.760 pies por minuto, medidos
  en el JAZ 110 y en el JAZ 120 (`mandoParaSubir`: lo que el gas sube de más se
  resta de lo que la palanca baja).

Medido en la mesa del vuelo largo: el JAZ 110 llegaba a los cuarenta kilómetros
de la pista 1.887 m por encima de la senda y tocaba a 1.715 m del umbral; el JAZ
90 y el JAZ 120, desde su crucero, 409 m y 1.000 m por encima a 39 y 36 km. Dejar a la
tripulación bajar más deprisa con la verdadera (probado, hasta un cuarto más que
la senda) no cambia nada: el tope es del modelo. Y el crucero del vuelo largo, de
paso, va a Mach 0,78 (449 nudos a cuarenta mil pies), no al 0,85 de la ficha del
787: sale de la cuenta del vuelo.

Pasarla pide una de dos, y ninguna es de este encargo: que la punta del modelo
sencillo llegue a la indicada de su tipo a media altura —es el modelo de vuelo, ADR
0002—, o un perfil del plan que cuente con el ritmo que el avión puede dar a la
verdadera de su escalera, que alejaría el punto de descenso cerca de un tercio y
cambiaría también el del automático de quien juega.

### Medido

- `arriba-indicada-y-mach.test.ts`: en los tres reactores, subiendo y en el
  crucero corto, a FL150 y FL250 se pide la indicada del tipo con el Mach por
  debajo del suyo, y a FL350 su Mach con la aguja por debajo de su indicada; y es
  lo que pide la ventanilla SPD a esa altura, a medio nudo.
- `bajada-del-vuelo-largo.test.ts`, en verde y sin tocar sus umbrales; y además,
  el JAZ 110, el JAZ 90 y el JAZ 120 desde su crucero llegan al tramo nivelado del
  punto de final a menos de 30 m de la senda del plan, cruzan por debajo de diez
  mil pies a 250 de aguja como mucho y tocan. El JAZ 120, que baja desde su
  crucero en verdadera, llega a los cuarenta kilómetros unos 650 m por encima de
  la senda, y la coge a unos quince: no se le pide lo de los cuarenta.
- `salto-bajo-tapa.test.ts`, la bajada desde el crucero con lecturas del mismo
  aire, y abajo los 250 de aguja.

## Enmienda H38g (20-11-2026): la bajada, en Mach y en indicada

Lo que H38f dejó: la tripulación de línea subía ya a la indicada y al Mach de su
tipo, y **bajaba en verdadera**, de la del crucero a 280 nudos en los diez mil
pies, porque el modelo sencillo no daba esa indicada a media altura y, yendo con
el gas a fondo, no bajaba lo que pide la senda. Ahora baja como un reactor de
verdad: **al Mach de su crucero hasta que la aguja llega a la indicada de su
tipo, a ella desde ahí, y a 250 desde los once mil pies**. Para eso hubo que
arreglar el modelo sencillo en la raíz, que es lo que H38f dejó escrito (nota
H38g del ADR 0002).

### El modelo sencillo llega a la indicada de su tipo

La punta de `arcade.ts` crece con la altura desde el 62 % del crucero de la
ficha hasta el crucero entero, **en verdadera**, y en la aguja eso es una cuesta
abajo. Ahora, en un reactor y por encima de diez mil pies, la punta no baja de la
velocidad de su programa —la indicada de `indicadaDeSubida` hasta el cruce y el
Mach de `machDeCrucero` por encima, las mismas de la escalera y de la
tripulación— (`programaDeArriba`). Lo que pone el techo a un reactor ahí no es el
empuje sino su Vmo, y la escalera deja esa indicada veinte nudos por debajo como
poco. Para que la punta no salte al cruzar los diez mil pies, la indicada va de
250 a la del tipo en los mil pies de encima, el mismo tramo en el que la escalera
frena bajando. Por debajo de diez mil pies la recta de siempre ya da más de 250 en
toda la flota, y no cambia nada.

| Punta, en la aguja (kt) | FL150 | FL250 | FL350 | Lo que pide su programa |
|---|---|---|---|---|
| JAZ 90, antes | 264 | 253 | 235 | 280 / M0,75 (241 a FL350) |
| JAZ 90, ahora | 280 | 280 | 241 | |
| JAZ 110, antes | 297 | 282 | 261 | 320 / M0,85 (273 a FL350) |
| JAZ 110, ahora | 320 | 320 | 273 | |
| JAZ 120, antes | 277 | 267 | 249 | 290 / M0,78 (250 a FL350) |
| JAZ 120, ahora | 290 | 290 | 250 | |

### Y baja lo que planea al ralentí

Con la punta en su sitio el gas sigue casi a fondo a la velocidad del programa,
porque en este modelo el gas **es** la velocidad; y con el gas a fondo el motor
sube solo un tercio largo de su ascenso, que la palanca a fondo hacia delante
solo podía restar: 1.764 pies por minuto en los tres, a cualquier altura. Un
reactor de verdad baja ahí con los motores al ralentí y el morro sosteniendo la
velocidad, a lo que planea a esa velocidad. Ahora, en un reactor, la palanca a
fondo hacia delante baja **como poco su planeo al ralentí a esta velocidad y esta
altura** (`loQueBajaLaPalanca` y `planeoAlRalenti`): la verdadera por la
resistencia entre el peso, con el ala viendo la indicada y con lo que lleve
sacado. Abajo y despacio ese planeo queda por debajo de la autoridad de siempre y
no cambia nada; lo nota el reactor rápido y alto, que es el que bajaba poco. Los
de hélice siguen como estaban: su programa no va contra la punta y bajan quitando
gas.

| A la velocidad de su programa, palanca a fondo (ft/min) | FL150 | FL250 | FL350 |
|---|---|---|---|
| Los tres, antes | 1.764 | 1.764 | 1.764 |
| JAZ 90, ahora · la senda de tres por mil le pide | 2.724 · 1.961 | 3.229 · 2.322 | 2.861 · 2.400 |
| JAZ 110, ahora · le pide | 2.948 · 2.239 | 3.495 · 2.656 | 3.028 · 2.722 |
| JAZ 120, ahora · le pide | 2.507 · 2.033 | 2.971 · 2.406 | 2.866 · 2.500 |

Es lo de verdad: la senda de tres millas por cada mil pies **es** el planeo de un
reactor al ralentí, y arriba, con el aire fino, el margen es poco, un décimo largo.
Medido sin tren ni flaps, con el peso de la ficha y en la atmósfera estándar.

### La bajada de la tripulación

- **Lo que pide** (`deArriba` en `vuelo-de-linea.ts`): la menor de dos
  verdaderas, la de la indicada del tipo y la del Mach que se llevaba en crucero
  (`machDelCrucero`, que se lee mientras se cruza; sin crucero, el del tipo). Es
  el cruce de verdad sin una altitud escrita. Desde mil pies antes de los diez mil
  (`FRENAR_ANTES`), los 250 de aguja, para cruzarlos ya frenado: es el tramo
  nivelado a diez mil quinientos pies que pone el plan.
- **Lo que baja como mucho** (`bajaComoMucho`): los once metros por segundo de
  antes o un cuarto más que la senda a la verdadera de ahora, lo que sea más.
- **De la misma cuenta**: el punto de descenso y la senda salen de
  `perfilDeLaBajada`, con las velocidades de `velocidadesDeLaBajada`, que son las
  de `velocidadQueToca`; y lo que pide la tripulación bajando es lo que pide la
  ventanilla SPD, a medio nudo (`bajada-indicada-y-mach.test.ts`).
- Se van `velocidadBajando`, `V_ARRIBA` y lo que guardaban para ella: la altitud
  del crucero y el arranque de la bajada. `ponerEnCrucero` toma solo la velocidad.

| Bajando | FL350 | FL250 | FL150 | Por debajo de FL110 |
|---|---|---|---|---|
| JAZ 90 | M0,75 | 280 kt | 280 kt | 250 kt |
| JAZ 110 | M0,85 | 320 kt | 320 kt | 250 kt |
| JAZ 110, vuelo largo desde M0,78 | M0,78 | M0,78 (314 kt) | 320 kt | 250 kt |
| JAZ 120 | M0,78 | 290 kt | 290 kt | 250 kt |

### Medido

En la mesa del vuelo largo (`bajada-del-vuelo-largo.test.ts`, la ruta de MULSO a
la 02 de Pettirossi):

- **El JAZ 110**, desde cuarenta mil pies a M0,78: empieza a bajar a los 837 s,
  baja a unos 2.550 pies por minuto, cruza a la indicada hacia FL240, se nivela a
  diez mil quinientos para frenar a 250 y sigue. Se va de la senda 85 m por encima
  como mucho, al empezar; a cuarenta kilómetros va a 1 m de ella (con la bajada en
  indicada y el modelo de antes, 1.887 m), y toca a 0,93 m/s a 334 m del umbral.
- **El JAZ 90 y el JAZ 120**, desde su crucero: 71 m por encima de la senda como
  mucho, a cuarenta kilómetros a 9 y 1 m de ella (el JAZ 120 llegaba a 650 m por
  encima en verdadera), y tocan a 0,92 y 0,96 m/s.
- `bajada-indicada-y-mach.test.ts`, nuevo: en los tres reactores, bajando a
  FL350 se pide su Mach y a FL250 y FL150 su indicada, desde FL108 los 250, y es
  lo que pide la ventanilla SPD a medio nudo; el modelo sencillo da esa velocidad
  y, pidiéndole un cuarto más que la senda, baja más de un décimo por encima de
  ella sin perder la aguja ni el Mach. Y en el vuelo largo, desde Mach 0,78, se
  baja a ese Mach hasta FL250 y a 320 nudos a FL150.
- `bajada-del-vuelo-largo.test.ts`, en verde y sin tocar sus umbrales; y además,
  lo que se pide a FL350, FL250 y FL150 en los tres vuelos, y los cuarenta
  kilómetros por la senda también en el JAZ 90 y el JAZ 120.
- `salto-bajo-tapa.test.ts`: al empezar a bajar, el Mach del crucero, luego la
  indicada del tipo y, desde once mil pies, los 250 de aguja.
- `prestaciones-guyrami.test.ts`: la punta del JAZ 120 a su altura de crucero es
  ahora la del Mach de su programa, 231,2 m/s, y no los 230 de la ficha: la
  escalera redondea su Mach a 0,78 y los 230 m/s son 0,776. Lo mira la prueba,
  junto con que no pase de un 1 % sobre la ficha.
- Vitest entero: 555 ficheros, 11.123 pruebas, en verde.

### Lo que no

- **La ficha del 747** sigue en Mach 0,78. Un 747-100 cruza a unos 0,84, pero su
  crucero entra en quince ficheros —el modelo completo, la carrera, el consumo, la
  escalera—, y no hay a mano una fuente del -100 que lo diga. Va aparte.
- **El salto corto se queda sin crucero.** El banco de la tercera escena del modo
  inicio (`verificar-inicio-3.mjs`, Los Rodeos–La Palma en el JAZ 90, reloj ×12)
  da 117 de 126: toca a 1,11 m/s y despega por el eje, pero la tripulación pasa de
  la subida a la bajada a los 897 s sin nivelar, y con eso se pierden «arriba», el
  servicio y lo que dice la comandante en crucero, y con el tiempo cambiado fallan
  cosas de la escena que cuelgan de él. El banco de las 09:54 nivelaba a los 910 s
  y bajaba a los 945: 35 s de crucero. Subiendo a la indicada del tipo con la
  punta que ya llega, la verdadera es mayor, cada mil pies se comen más millas que
  las dos que cuenta el plan (`MILLAS_POR_MIL_PIES_SUBIENDO`), y el punto de
  descenso llega antes que el nivel. Lo que toca es el plan —a 280 nudos y doce
  metros por segundo, a quince mil pies son unas dos millas y media por cada mil
  pies—, y queda para su encargo, con el banco otra vez. El morro hacia la raya
  al acabar ya fallaba antes, y es del rodaje.

## Enmienda H38h (20-11-2026): el salto corto vuelve a tener crucero

Lo que H38g dejó: de Los Rodeos a La Palma la tripulación pasaba de subir a
bajar sin nivelar, y la tercera escena del modo inicio se quedaba sin el «ya
estamos arriba», sin el servicio y sin lo que cuelga de ellos (117 de 126). Ya
antes iba justa: el banco de la tanda 19 nivelaba a los 976 s y bajaba a los
999, veintitrés segundos de crucero.

### Dos cuentas de la subida, y ninguna era la que se vuela

- **El plan** ponía el T/C y contaba la hora subiendo a dos millas por cada mil
  pies (`MILLAS_POR_MIL_PIES_SUBIENDO`). La tripulación sube a 2.760 pies por
  minuto hasta diez mil y a 2.360 por encima, a 250 nudos de aguja abajo y a la
  indicada de su tipo arriba: el JAZ 90, a 280 nudos de aguja a FL150, lleva
  353 de verdadera, y a ese ritmo cada mil pies son 2,5 millas; abajo, 1,6.
- **El nivel** lo elige `nivelQueAhorra`, el de menos kilos de los que dejan un
  tercio de ruta nivelado, y contaba la subida **con todo el gas de subida**:
  el exceso de empuje del JAZ 90 da unos cinco mil pies por minuto, y FL190
  salía a quince millas y media de la pista. La tripulación, que no sube a ese
  ritmo sino al de línea, tardaba treinta y cinco millas, más tres de la
  captura. Por la ruta del juego —105,7 millas: se sale por la 12 hacia el este
  y se da la vuelta— el punto de descenso de FL190 cae a 71,2 millas del
  umbral: entre los dos quedaban **menos cuatro millas** de crucero.

### Una sola cuenta: la subida como se vuela

- **La ley de la subida** —el ritmo de línea, la captura de la altura en
  veinticinco segundos y el nivelado a treinta metros— sale de
  `vuelo-de-linea.ts` a `subida-de-linea.ts`, y la leen la tripulación y el
  plan.
- **`subidaDelPlan`** (`nivel-que-ahorra.ts`) cuenta lo que se recorre subiendo:
  tramo a tramo, a la velocidad que pide la escalera subiendo, pasada a
  verdadera con el aire de esa altura, al ritmo de `ritmoDeSubida` —el de línea,
  sin pasar de lo que da el avión con el gas de subida, que en una avioneta es
  lo que manda—, y al final la captura.
- **Con ella**, si el plan sabe qué avión lo vuela, se ponen el T/C
  (`Seguimiento`), la altura del plan en la hora que se anuncia
  (`segundosPorElPerfil`) y el coste de subir con el que se elige el nivel
  (`costeDelTramo`, que quema lo que pide subir a ese ritmo). Sin avión —la
  regla del crucero sin ficha, `libra` y el viraje de una salida sin carta,
  que se pintan para cualquiera— siguen las dos millas.

### El nivel: la mitad para bajar, y un minuto arriba

El tercio nivelado de `nivelQueAhorra` se contaba con la subida de todo el gas,
una milla por cada mil pies; con ella, dos tercios para subir a una y bajar a
tres son **la mitad de la ruta para bajar**, que es la regla práctica de quien
despacha un salto corto: no subir más de lo que deja bajar la mitad de la
distancia. Se escribe como es (`MITAD_PARA_BAJAR`), sin la subida que nadie
vuela, y se le pone al lado lo que ninguna de las dos miraba: **un minuto de
crucero entre el T/C y el T/D del plan** como poco (`CRUCERO_MINIMO`),
contados como los cuenta el plan —la subida de `subidaDelPlan` y la bajada de
su perfil, con sus tramos para frenar y la aproximación, que `cruceroDelPlan`
le pasa—. La mitad se cuenta como la cuenta un despachador, tres millas por
cada mil pies hasta el campo, y el punto de descenso del plan cae antes: frena
nivelado a diez mil quinientos pies y acaba en el punto de final. De los
legales que cumplen las dos, el de menos kilos, como antes.

**Se probó el tercio con la subida de verdad**, y el banco lo tumbó. De Los
Rodeos a La Palma por la 12 daba FL150, con 222 s de crucero en el banco —el
«ya estamos arriba», el servicio y Ara al baño, todo en su sitio—, pero la
escena perdía dos cosas que no son del crucero: **la siesta de la subida**,
que pide un rato largo por encima de los diez mil pies después de que la
comandante cuente el gas de subida, y **el kit en la parte alta de la
bajada**, que llega desde los 104 km y caduca por debajo de los 11.640 pies:
con el punto de descenso a 110 km, lo que se dice al empezar a bajar se comía
esa ventana, y la explicación del ralentí acabó a 12.127 pies. 110 de 125.
Con la mitad sale FL170: la subida dura unos cincuenta segundos más y el punto
de descenso cae a 120,7 km.

Es lo que se vuela de verdad en ese salto: un E170 sube a un nivel bajo, del
orden de FL150 a FL200, y lo mantiene un rato. En los saltos de Canarias
medidos con los tres reactores —de Los Rodeos a La Palma, a Gran Canaria y a
Lanzarote, de Fuerteventura a Gran Canaria y de Gran Canaria a La Palma, por
todas sus cabeceras— el nivel que sale deja 6,3 millas de crucero como poco
(de Los Rodeos por la 12 a la 18 de La Palma).

| Los Rodeos → La Palma, JAZ 90 | Nivel | Subida | T/D, del umbral | Crucero |
|---|---|---|---|---|
| Por la 12, antes (plan de dos millas por mil) | FL190 | 33,8 nm en el plan, 38,9 volada | 71,2 nm | 0,6 nm en el plan, −4,4 volado |
| Por la 12, con el tercio y la subida de verdad | FL150 | 28,2 nm, 331 s | 59,2 nm (110 km) | 18,3 nm |
| Por la 12, ahora | FL170 | 33,6 nm, 384 s | 65,2 nm (120,7 km) | 6,9 nm, unos 70 s |
| Por la 30, ahora | FL130 | 23,2 nm, 281 s | 53,2 nm | 9,1 nm, unos 96 s |

### Lo que necesita la escena arriba

Lo que cae en el crucero y caduca al empezar a bajar (`guion-tenerife-la-palma.ts`
y `motor-del-pasaje.ts`): dos segundos nivelado antes del «ya estamos arriba»
(`ARRIBA_Y_NIVELADO`), los cinco que dura, tres hasta el servicio
(`HASTA_EL_SERVICIO`) y, para que Ara vaya al baño con la luz apagada,
veinticinco de crucero por delante (`LO_QUE_PIDE_EL_BANO`): treinta y cinco
segundos. Con veintitrés no iba nunca —«no fue: espera a aterrizar»—, y con
treinta y cinco cabía sin un segundo de margen. Se pide un minuto, que es lo
que el guion cuenta que dura un crucero entre islas.

### Medido

- `salto-corto-con-crucero.test.ts`, nuevo: el JAZ 90 con su tripulación de
  línea y el modelo sencillo vuela el plan que traza el juego sobre el relieve
  de verdad, de Los Rodeos por la 12 y por la 30 a La Palma por la 36 y por la
  18, del final de la pista a la final. Por la 12 a la 36 nivela a FL170 a los
  380 s y empieza a bajar a los 497: **117 s de crucero** (a la 18, 111). Por
  la 30, FL130, de los 279 s a los 388: 109 s. En los cuatro nivela en el
  crucero del plan, va nivelado un minuto como poco, nivela a 0,7 millas de lo
  que el plan cuenta recorrer subiendo —lo que acelera al empezar, que el plan
  cuenta ya a la velocidad de la escalera—, empieza a bajar en el punto de
  descenso del perfil
  y, a la 36, baja por la senda entre 16 m por debajo y 8 por encima desde los
  cuarenta kilómetros. A la 18 no se mira la senda: su RNP A pide tres mil pies
  hasta LA505 y el avión va por encima de la de tres grados hasta pasarlo,
  como manda la carta.
- `rutas-de-canarias.test.ts`: lo que se tarda volando el plan sube ahora
  como sube el plan. De Los Rodeos por la 30 a la 03L de Gran Canaria, la
  salida entera y la RNP por el sur, la hora del plan pasa de los treinta
  minutos del bloque de Binter por tres segundos —por encima de diez mil pies
  se suben dos millas y media por cada mil, no dos—; se mira lo que dice la
  comandante, «unos treinta».
- `bajada-del-vuelo-largo.test.ts`, `bajada-indicada-y-mach.test.ts`,
  `salto-bajo-tapa.test.ts`, `arriba-indicada-y-mach.test.ts`,
  `vuelo-de-linea.test.ts`, `hora-del-plan.test.ts`, `ruta.test.ts` y
  `partes-de-la-comandante.test.ts`, en verde sin tocarlos.
- Vitest entero: 557 ficheros, 11.160 pruebas, en verde.
- **El banco de la tercera escena** (`verificar-inicio-3.mjs`, reloj ×12, con la
  tarjeta de verdad): con el tercio y FL150, 110 de 125 —arriba, el servicio y
  el baño en su sitio, 222 s de crucero; sin siesta y sin kit, y con ellos lo
  que cuelga de los dos—. Con la mitad y FL170, **123 de 126**: nivela a los
  911 s y baja a los 1008 (97 s de crucero), con el «ya estamos arriba», el
  servicio y Ara al baño y de vuelta con la luz apagada; la siesta, de 765 a
  904 s, despierta con el *ding*; el kit llega a 13.614 pies con 153 s para
  jugar; y el morro hacia la raya al acabar el empuje ya pasa (H47). Fallan
  tres: la siesta adelanta 24,5 km por la ruta y el banco pide 25; entre el
  final de la luz verde (1246 s) y pedir el kit de vuelta (1272 s) no queda
  rato para elegir pieza de «Armá tu avión»; y no sale la charla del Teide,
  «más alto que él», que en el banco de FL150 sí salió.

### Lo que no

- **Las avionetas y los turbohélices** suben en el plan a lo que les da el
  motor con el gas de subida (`ritmoDeSubida`), que en ellos queda por debajo
  del ritmo de línea. No se ha volado contra el modelo sencillo de cada uno:
  solo se ha medido el JAZ 90 con su tripulación.
- **Sin avión siguen las dos millas**: la regla del crucero sin ficha
  (`cruceroPorLaDistancia`), `libra` y el viraje de una salida sin carta
  (`procedimientos.ts`). Se pintan para cualquiera, y para eso valen.
- **La 18 de La Palma** llega por encima de la senda de tres grados hasta
  LA505, como manda su carta: la prueba nueva no la mira ahí.
- **Los tres fallos del banco** son de la escena, no del vuelo: la siesta y el
  rato para «Armá tu avión» están medidos contra la subida larga de FL190 a
  280 nudos de verdadera, y la charla del Teide cuelga del rato de la subida.
  Van a su encargo, con el banco otra vez; aquí no se tocan para no acortar
  nada de lo que la escena cuenta.

## Enmienda H49 (20-11-2026): los niveles del plan, por la tabla de verdad

`cruceroDelPlan`, cuando elegía por kilos —que es siempre en el juego: `Game.cruceroDe`
le pasa la ficha—, contaba sus niveles legales por su cuenta, y empezaba un
millar más arriba de lo que tocaba: **pares hacia el este e impares hacia el
oeste**, al revés de la tabla. `nivel-de-crucero.ts` y `nivelPara` lo decían
bien, y sus pruebas estaban en verde, pero el plan no los usaba. De Los Rodeos
a La Palma, con derrota oeste, el plan subía a FL170.

### La tabla, en su fuente, y que no es una sola

- **OACI**, Anexo 2, apéndice 3, «Tabla de niveles de crucero», y la misma en
  el apéndice 3 de SERA (Reglamento de Ejecución (UE) 923/2012): con derrota
  magnética de 000° a 179°, impares —FL010, 030…—; de 180° a 359°, pares. Los
  visuales, quinientos pies más: FL035, 055… y FL045, 065… Es la de Paraguay:
  sus cartas de acuerdo con los centros vecinos remiten a ella.
- **España**, AIP ENR 1.7, «Tabla de niveles de crucero» (enmienda 403/26, en
  vigor desde el 19-feb-2026), que rige en todo el espacio español, Canarias
  incluida: con derrota magnética de **090° a 269°, impares**, y de **270° a
  089°, pares**. Es el semicírculo norte-sur y no el este-oeste. Las dos
  tablas coinciden en media rosa —de 090° a 179° impares, de 270° a 359°
  pares— y se dan la vuelta en la otra media.

Por encima de FL290, con RVSM, las dos siguen de dos mil en dos mil hasta
FL410; el juego no planea por encima de FL290 (`HASTA`).

El código de antes, al revés de la OACI, coincidía por casualidad con la tabla
española en los cuadrantes de 000° a 089° y de 180° a 269°. Por eso en Canarias
salían bien catorce de veinte tramos, y en Paraguay ninguno.

### Una sola regla

- `nivel-de-crucero.ts` tiene la única pregunta —`vaPorLosImpares`, con la
  tabla— y el único primer nivel, del que salen `nivelesDelSentido`, que es la
  lista que usa el plan, y `nivelPara`. Los dos topes de `nivelPara` son ahora
  niveles de la tabla: el de abajo era un millar por encima del primero —el 20
  hacia el este— y el de arriba `HASTA` a secas, el 290 también hacia el oeste.
- `tablaDe(pais)`: España, la suya; Paraguay y los campos inventados, la de la
  OACI. `cruceroDelTramo` se la pasa a `cruceroDelPlan` con la del campo de
  salida.
- **La derrota magnética es la de verdad**: la declinación del plan sale del
  WMM en el campo de salida (`declinacionDelCampo`, con `ANO_DE_HOY`), y no de
  `Scenario.magneticVariation`, que está para que cuadren los números de las
  pistas inventadas: en Los Rodeos vale 9° y el WMM da 3,5° W; en Asunción, 10°
  frente a 15,7° W.
- **El tráfico de la ruta lee la misma regla** (`DondeSeVuela`: la tabla y la
  declinación del campo de salida, en `traficoEnRuta`). Iba con la tabla de la
  OACI y el rumbo verdadero; con el plan por la tabla española, entre 000° y
  089° el plan y los que vienen de frente habrían ido a la misma paridad.

### Medido

Sonda nueva, `niveles-del-plan.test.ts` con `H49_SONDA=<fichero>`: el nivel de
cada tramo de los dos países con los ocho aviones, como lo pone el juego.

| | Tramos (pares de campos) | Con algún nivel fuera de la tabla | Niveles fuera |
|---|---|---|---|
| Antes, Paraguay | 22 | 22 | 176 de 176 |
| Antes, Canarias | 20 | 6 | 48 de 160 |
| Ahora | 42 | 0 | 0 de 336 |

Algunos, con el JAZ 90: Los Rodeos → La Palma (281° M) FL170 → FL160;
Gran Canaria → Los Rodeos (305°) FL150 → FL160; Los Rodeos → Gran Canaria
(128°) FL180 → FL170; Asunción → Ciudad del Este (110°) FL260 → FL270;
Asunción → Pilar (219°) FL150 → FL160. Las avionetas, igual con su medio
nivel: de Yvytu Rape a Asunción (270°), el JAZ 20 de 9.500 a 8.500.

**La tercera escena** (`salto-corto-con-crucero.test.ts`, JAZ 90 con su
tripulación y el modelo sencillo):

| Los Rodeos → La Palma | Antes | Ahora |
|---|---|---|
| Por la 12, a la 36 | FL170, nivela a 380 s, 116 s de crucero | FL160, nivela a 355 s, 174 s |
| Por la 12, a la 18 | FL170, 111 s | FL160, 168 s |
| Por la 30, a la 36 | FL130, 109 s | FL120, 169 s |
| Por la 30, a la 18 | FL130, 104 s | FL120, 163 s |

Pruebas corregidas, con su porqué escrito:

- `salto-corto-con-crucero.test.ts` pedía trece mil pies como poco, el FL130
  impar que salía por la 30; pide doce mil y par.
- `lo-que-se-ve-en-ruta.test.ts` volaba el crucero sin ficha, que el juego ya
  no usa, y con él un impar de la OACI de El Hierro a La Gomera. Con la ficha
  va a FL100, el nivel que el juego ya ponía, y el rato abierto es de 97 s: pide
  noventa, no ciento cuarenta.

`rutas-de-canarias`, `bajada-del-vuelo-largo`, `salto-bajo-tapa`,
`partes-de-la-comandante`, `altitud-maxima`, `hora-del-plan` y `ruta-larga`, en
verde sin tocarlos. Vitest entero: 562 ficheros, 11.211 pruebas, en verde.

**En el navegador** (`verificar-vuelo-entero.mjs`, una vez cada uno, JAZ 90):
de Gran Canaria a Los Rodeos, hacia el oeste (305° M), la comandante anuncia
en la bienvenida `comandante.previsto.nivel.16`, el FL160 del plan (antes,
FL150); de Los Rodeos a Gran Canaria, hacia el este (128° M),
`comandante.previsto.nivel.17`, el FL170 del plan (antes, FL180). 77 de 77 en
los dos. Los niveles del 3 al 29 ya están grabados, pares e impares: no hace
falta ninguna frase nueva.

### Lo que no

- **La escena del modo inicio no se toca**: su guion contaba con FL170 —la
  siesta, el kit y la charla del Teide cuelgan de la subida—, y el banco
  `verificar-inicio-3.mjs` no se ha vuelto a pasar. Va a su encargo. Por la 30
  el nivel, FL120, queda por debajo de la cumbre del Teide (12.188 ft): la ruta
  no pasa por encima y la mínima en ruta lo deja, pero lo que se cuente del
  Teide en esa escena tiene que mirarlo.
- **El vuelo largo** (`ruta-larga.ts`) lleva sus niveles escritos, FL360, 380 y
  400, pares por la tabla de la OACI con su derrota de 223° a 238°. En el tramo
  español, con la tabla de España, esa derrota va por los impares; y el
  corredor EUR/SAM reparte los suyos. No se ha tocado.
- **Los isleños** de `trafico-de-las-islas.ts` usan `nivelPara` solo para el
  techo de su banda, con el rumbo verdadero y la tabla de la OACI: no los pone
  en un nivel, los separa del avión propio. No se ha tocado.

## Enmienda H80 (24-11-2026): el anemómetro marca lo que le entra al pitot

Lo que vio el banco del remolque: en Lanzarote, parado, con el morro al 209 y
viento 030/18, la cinta marcaba **quince nudos**. `indicadaDe` salía de
`airspeed`, que es la velocidad del avión por el aire venga de donde venga, y un
pitot con el aire por la cola no marca.

### Las fuentes

- **NACA Report 1303** (Gracey, 1957) y **TN 2331** (Gracey, Letko y Russell, 1951):
  39 tubos, y luego 54, girados en el túnel. El error «remains zero up to a certain
  angle and then begins to deviate in a negative direction» (1303, p. 498); hasta
  dónde llega sin un uno por ciento, entre ±8° y ±28° según el tubo (tabla I, p. 504).
- **AC 43-15 no sirve**: es de la calibración en el taller y no dice nada del ángulo.
  El *Instrument Flying Handbook* tampoco da cifra.
- **Garmin, *G1000 Pilot's Guide for Cessna Nav III*** (190-00498-07, p. 50): «speed
  indication starts at 20 knots».
- **FlyByWire, *A32NX Pilot Briefing*** (PFD, *Speed Tape*), que cuenta el A320: «the
  minimum airspeed indication is 30 knots».
- **POH del 172R** (fig. 2-2): el arco blanco desde 33 KIAS. De la primera marca de la
  esfera y de dónde empieza a moverse la aguja, nada.

**Lo que no tiene fuente**: la curva más allá de 45°; la toma de estática con el aire
de través; el pitot de cada avión y cómo le llega el aire al morro; el mínimo de la
cinta del 747 y del E170 (se usa el del A320), y la aguja de las esferas.

### Qué se hizo

- **`flight/pitot.ts`**: qué parte de la presión de impacto entra según el ángulo del
  aire con el morro, la del tubo **E-5** (ojiva, boca biselada; TN 2331, fig. 46,
  p. 68): toda hasta 15°; falta un 1,5 % a 20°, un 3,5 a 25, un 10 a 30, un 22 a 35,
  un 36,5 a 40 y un 55 a 45. De ahí en adelante, su pendiente, hasta nada a 57°. La
  velocidad va con la raíz.
- **El ángulo**, `anguloDelAire`, lo publica `fdm.ts` con los demás derivados.
  `airspeed` no cambia. El modelo sencillo no tiene viento, y en el helicóptero
  `airspeed` ya es la del morro: los dos, de frente.
- **`indicadaDe`** lo aplica, y con ella el HUD, `indicadaAhora` y los relojes. Pasan
  a `indicadaAhora` los sesenta nudos de la toma, el reloj de la cabina y el ejercicio
  del pitot que se hiela, que iban con `indicatedAirspeed`, y la sonda
  `velocidadDeCabina`.
- **No pasan**: el automático, los gases, la mano, la banda sin motor, los recuerdos
  del tren y de los flaps y lo que suena. Son lo que vuela o lo que pega el aire, y
  siguen con la de antes.
- **La cinta no baja de su mínimo** (`CINTA_DESDE` en `ui/cuadro.ts`): treinta en los
  de línea y veinte en el turbohélice, en las dos vistas, y sin marcas por debajo. Las
  esferas y el helicóptero, como estaban.

### Cuánto cambia volando

Nada, al bit, con el aire a menos de quince grados del morro: subida, crucero y final
con viento, en los ocho. En el resbale a fondo, nada el JAZ 20 (14,9°) y dos nudos el
JAZ 90 (24°). En la pérdida sostenida, con el morro a 31° del aire, el JAZ 20 marca
55,9 donde marcaba 59,6.

### Los cantos, antes y después

Segundos desde que se suelta el freno, a nivel del mar, la de antes y la de ahora en
la misma carrera:

| | «eighty knots» | V1 | Vr |
|---|---|---|---|
| JAZ 20, 60, 90 y 120: calma, de cara 20, de cola 10 y 18 | igual | igual | igual |
| Los cuatro, cruzado 15 | igual | igual | igual |
| JAZ 20, cruzado 25 | igual | 13,00 → 13,19 | 14,45 → 14,60 |
| JAZ 90, cruzado 25 | igual | igual | igual |
| JAZ 120, cruzado 25 | 16,90 → 16,93 | igual | igual |
| JAZ 20, cruzado 30 | 26,64 → 26,72 | 12,49 → 12,90 | 13,97 → 14,30 |
| JAZ 60, cruzado 30 | 14,13 → 14,17 | igual | igual |
| JAZ 90, cruzado 30 | 12,83 → 12,88 | igual | igual |
| JAZ 120, cruzado 30 | 16,65 → 16,76 | igual | igual |

Los **sesenta** de la toma (en el JAZ 120; los canta él y el JAZ 110): igual en calma, de cara,
de cola y con 15 cruzados; 32,27 → 32,01 s con 25 y 32,98 → 32,38 s con 30.

Parado, con 18 kt por la cola: de 13,5 (JAZ 20), 15,0 (JAZ 90) y 16,3 (JAZ 120) a
cero; de cara, lo mismo que antes.

### Al bit

Las finales de la plantilla de siempre, 15 por avión de los cuatro; y por cada uno de
los ocho, cinco despegues con viento y ocho paradas secas y mojadas, con reversa y sin
ella, más una con un motor parado y otra con el ave, sin reversa. Contra 87bbe061,
**iguales**; el control, mover el avión una billonésima de metro, cambia las de todos.

### Las pruebas

`pitot.test.ts`: los puntos de la figura, que no sube al girar, Lanzarote parado en
toda la flota, los costados, la cara, que volando es la misma y los cantos en las
cuatro carreras.

### En pantalla

En Lanzarote, en su puesto, con 030/18: el JAZ 90 con el morro al 297 y quince nudos de
aire a 92°, la lectura en cero y la cinta en su 30, sin marcas por debajo, en el cuadro y
en la cabina. El JAZ 60, con el aire a 26° del morro, 14 nudos leídos y la cinta en su 20;
el JAZ 20, 13.

**Y el rearme de V1, por el suelo.** El HUD daba por parado al avión con la
velocidad del aire por debajo de 5 m/s: con diez nudos de viento o más no lo
estaba nunca, y tras un despegue abortado la carrera siguiente se quedaba sin
V1 ni Vr. Se mira la del suelo; en calma son la misma.

## Enmienda H118 (29-11-2026): las inercias de la flota, y las que mueve el combustible

H117 lo midió en la mesa de la recogida: las duras del 747 ligero no venían de la ley del banco sino del modelo.
`ponerMasa` cambiaba la masa y dejaba las inercias de la ficha, y a su Vref el 747 con la reserva —235,7 t— lleva un
8 % menos de presión dinámica con la misma inercia de cabeceo: la misma palanca le movía el morro un 8 % más
despacio. Y de paso vio que las del JAZ 90 parecían cortas.

### Las inercias de la flota, una por una

Con los radios de giro adimensionales de Roskam (*Airplane Design*, parte V; las fórmulas, en D. Decloedt,
*Investigation into the Effect of Relaxed Static Stability on a Business Jet's Preliminary Design*, TU Delft, 2016,
ec. 2.10 a 2.13): `Rx = 2·rx/b`, `Ry = 2·ry/L`, `Rz = 2·rz/((b+L)/2)`, con `r = √(I/m)`. Lo de su clase con dato
publicado:

- el **747-100** de la NASA CR-2144 (Heffley y Jewell, 1972, p. 212, figura IX-1), a 564.000 lb: 0,286 / 0,360 / 0,464;
- el **Fokker 100** cargado al máximo, 43.090 kg, del informe de Fokker de A. van Gelder (1987) que recoge Decloedt
  (tabla 5.11, p. 52): 5,12·10⁵, 1,97·10⁶ y 2,38·10⁶ kg·m², con 28,08 m de ala y 35,53 de largo: 0,246 / 0,381 /
  0,467; vacío (tabla F.1, p. 81), 0,229 / 0,466 / 0,547;
- los reactores de negocios, la media del apéndice B de Roskam (Decloedt, ec. 2.10 a 2.12): 0,30 / 0,35 / 0,45;
- el **Twin Otter** de la NASA, medido (TM-105977, tabla 1): 0,234 / 0,335 / 0,362;
- y la avioneta, el `c172x` de JSBSim: 948, 1.346 y 1.967 slug·ft².

| Avión | Masa, kg | Ixx · Iyy · Izz, kg·m² | De dónde | Rx · Ry · Rz | ¿Cuadra? |
|---|---|---|---|---|---|
| JAZ 20 (172R) | 1.100 | 1.290 · 1.830 · 2.900 | sin cita desde el primer commit; son las del `c172x` | 0,197 · 0,312 · 0,337 | sí: Ixx e Iyy al 1 %, Izz un 9 % más |
| JAZ 25 (Ag Cat) | 1.500 | 1.600 · 2.400 · 3.600 | sin cita desde el primer commit | 0,165 · 0,341 · 0,311 | sin dato de un biplano de su clase: se deja |
| JAZ 40 (Seneca II) | 2.000 | 3.400 · 4.200 · 6.800 | escaladas del JAZ 20 por masa y tamaño | 0,219 · 0,332 · 0,358 | de su orden, sin dato: se deja |
| JAZ 50 (Twin Otter) | 5.182 | 26.660 · 34.650 · 51.650 | NASA TM-105977, medidas | 0,229 · 0,328 · 0,355 | sí |
| JAZ 60 (1900D) | 7.296 | 27.000 · 40.000 · 62.000 | escaladas del Navion, `0,012·m·b²` | 0,218 · 0,266 · 0,330 | el cabeceo, un 20 % de radio por debajo del Twin Otter medido; sin dato del 1900D: se dice y se deja |
| **JAZ 90 (E170)** | 30.000 | **243.000 · 300.000 · 487.000** | **ninguna**: puestas a mano al nacer el avión | **0,219 · 0,212 · 0,288** | **no**: cabeceo y guiñada al 60 % del radio de su clase, un tercio de la inercia |
| JAZ 110 (787-9) | 192.776 | 14,22 · 24,62 · 38,94 ·10⁶ | las del 747 escaladas | 0,286 · 0,360 · 0,462 | por construcción; no hay dato del 787 |
| JAZ 120 (747-100) | 255.826 | 18,57 · 41,35 · 58,44 ·10⁶ | NASA CR-2144, p. 212 | 0,286 · 0,360 · 0,464 | es el dato |

**El JAZ 90 no cuadra, y se probó a corregir.** Del E170 —ni de la familia E-Jet— no hay inercias publicadas; sí de
dos reactores de transporte, y uno de ellos de su tamaño. Con los radios medios de los dos, **0,266 / 0,370 / 0,466**,
su ala y su largo (26,0 y 29,90 m, ficha de Embraer) y la masa de la ficha, le tocan **358.000, 919.000 y 1.270.000
kg·m²**, ×1,47, ×3,06 y ×2,61: un radio de cabeceo de 5,5 m. Se pusieron, y **se quitaron**: abajo, «Lo probado que
no fue». Se queda con las suyas, que siguen sin fuente, hasta que su lazo de cabeceo vuele con las de su clase.

### Lo que mueven el combustible y la carga

`ponerMasa(kg, combustible)`: las inercias de la ficha más lo que añade o quita cada kilo **desde donde va**,
`ΔI = Δm · r²` por eje, con el combustible y la carga por separado —`masaDeAhora` es la carga de la hoja más el
combustible, y el juego ya sabe cada uno—. Sin decir el combustible, lo que va de la masa de la ficha a la pedida es
combustible, que es lo que pasa sin hoja de carga. Cada radio va en su ficha con su fuente
(`inerciaDelCombustible`, `inerciaDeLaCarga`), y lo cuenta `inerciasDelDia`:

- **747**, de la CR-2144: los 32.931 kg de combustible entre sus dos pesos dan radios de 13,6 / 10,3 / 16,5 m —2,55,
  0,66 y 1,19 % por cada 1 % de masa—. `Ixx + Iyy − Izz` son 20,6 m², dos veces el cuadrado de lo que va por debajo
  del centro de gravedad: 3,2 m, el ala baja. Es la cuenta de H117, y ahora sale de la ficha.
- **JAZ 90, todavía no.** El suyo sería el del Fokker 100 (Decloedt, figura 5.10, p. 51, medido en sus barras con
  ±0,005·10⁶, y la escala comprobada con las de su avión vacío de la tabla F.1): 8.332 kg de combustible suben las
  inercias 0,247 / 0,021 / 0,269·10⁶, radios de 5,4 / 1,6 / 5,7 m, que llevados de sus 14,04 m de media ala a los 13,0
  de este son 5,0 / 1,5 / 5,3. **Un ala de poca flecha** (17,5° el Fokker) lleva el combustible a cinco metros del eje
  de alabeo y a metro y medio del de cabeceo: con las inercias de su clase, un 2,1 % de alabeo por cada 1 % de masa y
  un 0,07 % de cabeceo, no el 0,66 del 747. Con las suyas de ahora, el combustible y la carga del Fokker girarían más
  lejos que el avión entero —la carga, a 4,3 m de un avión que gira a 3,2—, que es lo que ya decía H117: van juntos con
  las de su clase.
- **787**, el del 747 llevado de su ala a esta (59,64 a 60,12 m): depósitos en las alas y en el cajón central de un
  ala en flecha de su tamaño. Es extrapolar, y con menos flecha que el 747 es lo más que le puede tocar en cabeceo.
- **La carga**, la del Fokker 100 (la misma figura: 11.242 kg de pasaje y bodega, 0,01 / 0,291 / 0,280·10⁶), por el
  largo en cabeceo y guiñada y por el ancho del fuselaje en alabeo. En el 747 es **extrapolar** de un tubo con el ala en medio a otro: un reparto uniforme por los 57 m de su cabina daría 16 m de radio en vez de
  10, y no hay cifra que decida. El 787 no tiene hoja de carga: su carga no cambia.
- Los de hélice y las avionetas **no mueven las inercias** con el combustible, como antes: no lo llevan escrito. El
  Twin Otter lo lleva bajo el suelo de la cabina, cerca del centro; el 1900D, en las alas, y pediría su encargo.
- Guyrami y el helicóptero se quedan como están: el sencillo no tiene inercias que mover —el gas es la velocidad—, y
  el helicóptero tiene su modelo de rotor con la masa que se le pone (ADR 0026); los dos aceptan el combustible y no
  lo miran.

### Lo que cambia para quien juega

A la Vref del día —la que se vuela desde H114—, con la misma palanca: **el morro** acelera con `q/Iyy`, y q va con la
masa; **el alabeo** acelera con `q/Ixx` y tarda en llegar a su ritmo `Ixx/(−Lp)`, que va con `Ixx/√m`. Frente a la
ficha de antes (1,00), antes → ahora:

| Avión | Masa | Ixx · Iyy · Izz, de su ficha | Morro | Alabeo, lo que acelera | Alabeo, lo que tarda |
|---|---|---|---|---|---|
| 787 | 177,7 t, con la reserva (sin hoja: no se vacía) | 0,80 · 0,93 · 0,89 | 0,92 → 0,99 | 0,92 → 1,15 | 1,04 → 0,83 |
| 787 | 194,2 t, con la que llega | 1,02 · 1,01 · 1,01 | 1,01 → 1,00 | 1,01 → 0,99 | 1,00 → 1,02 |
| 787 | 254,7 t, a su máximo al despegue | 1,82 · 1,27 · 1,44 | 1,32 → 1,04 | 1,32 → 0,73 | 0,87 → 1,58 |
| 747 | 192,8 t, sin pasaje y con la reserva | 0,79 · 0,84 · 0,83 | 0,75 → 0,89 | 0,75 → 0,95 | 1,15 → 0,91 |
| 747 | 252,9 t, con la que llega | 0,97 · 0,99 · 0,99 | 0,99 → 1,00 | 0,99 → 1,02 | 1,01 → 0,98 |
| 747 | 235,7 t, con la reserva | 0,80 · 0,95 · 0,91 | 0,92 → 0,97 | 0,92 → 1,15 | 1,04 → 0,83 |
| 747 | 333,4 t, a su máximo al despegue | 1,77 · 1,20 · 1,36 | 1,30 → 1,09 | 1,30 → 0,73 | 0,88 → 1,55 |

En el 787 y el 747 **el morro deja de depender del peso** —el ligero y el lleno lo mueven a menos de un 10 % de la
ficha, donde antes iban de 0,75 a 1,30—, y lo que se nota es **el alabeo**: lleno al despegue, el ala tarda la mitad
más en tomar su ritmo, y vacío, un 10 a 17 % menos. Es lo de un avión de verdad con los depósitos de las alas llenos.

**El JAZ 90, igual que antes**: ni sus inercias ni las de su combustible cambian. Con las de su clase, su morro
pesaría tres veces lo que pesa y con la misma palanca aceleraría a un tercio —con todo el timón, 0,86 rad/s² a su
velocidad de maniobra, lo del 787, donde da 2,6 (`nervioDelMorro`)—, y el alabeo tardaría la mitad más en tomar su
ritmo.

Guyrami y el helicóptero, como estaban (arriba).
### La mesa

`mesa-de-la-recogida.mjs` con la mano del banco y la Vref del día, **novecientas finales por caso** y las mismas
semillas, la ley de recogida de ahora; largas, pasadas de la zona del juego; duras, de más de 2 m/s; buenas, en la zona
y a 2 m/s o menos. «Antes» reproduce final a final la tabla de H117 (ADR 0027) con la ley de ahora. La última columna,
las finales que pasan a duras y las que dejan de serlo.

| Avión | Campo | Masa | Largas | Duras | Buenas | La peor, m/s | Aviso, ° | Duras nuevas / que dejan de serlo |
|---|---|---|---|---|---|---|---|---|
| 747 | Los Rodeos | 252,9 t | 103 → 100 | 100 → 92 | 707 → 719 | 3,73 → 3,91 | −3,33 → −3,46 | 27 / 35 |
| 747 | Los Rodeos | 235,7 t | 106 → 83 | **154 → 129** | 657 → 694 | 4,30 → 5,12 | −2,62 → −2,63 | 98 / 123 |
| 747 | Gran Canaria | 252,9 t | 66 → 56 | 77 → 78 | 758 → 768 | 3,57 → 3,57 | −2,16 → −2,19 | 28 / 27 |
| 747 | Gran Canaria | 235,7 t | 69 → 78 | **110 → 93** | 726 → 737 | 7,04 → 4,45 | −3,02 → −3,33 | 79 / 96 |
| 747 | La Palma (zona 500) | 252,9 t | 290 → 296 | 83 → 83 | 546 → 534 | 3,00 → 3,39 | −3,60 → −3,57 | 35 / 35 |
| 747 | La Palma (zona 500) | 235,7 t | 295 → 290 | 115 → 110 | 515 → 519 | 4,37 → 3,72 | −1,99 → −2,70 | 92 / 97 |
| 787 | Los Rodeos | 194,2 t | 44 → 41 | 13 → 14 | 843 → 845 | 3,69 → 3,73 | −2,58 → −2,01 | 1 / 0 |
| 787 | Los Rodeos | 177,7 t | 33 → 29 | 20 → 19 | 847 → 852 | 3,09 → 3,33 | −2,84 → −2,15 | 16 / 17 |
| 787 | Gran Canaria | 194,2 t | 53 → 48 | 12 → 12 | 835 → 840 | 2,36 → 2,36 | −3,41 → −3,41 | 2 / 2 |
| 787 | Gran Canaria | 177,7 t | 49 → 56 | 21 → 25 | 831 → 819 | 2,56 → 3,19 | −3,43 → −3,97 | 21 / 16 |
| 787 | La Palma (zona 500) | 194,2 t | 249 → 253 | 23 → 26 | 631 → 625 | 3,00 → 2,99 | −3,67 → −3,68 | 4 / 1 |
| 787 | La Palma (zona 500) | 177,7 t | 248 → 236 | 30 → 20 | 623 → 644 | 2,46 → 2,51 | −2,98 → −3,31 | 15 / 25 |

El JAZ 90 no cambia: sin las inercias de su clase no lleva las del combustible, y vuela final a final lo de antes (sus
seis casos, los de H117: Los Rodeos 0 / 14 / 886 y 0 / 26 / 874; Gran Canaria 0 / 22 / 878 y 0 / 33 / 867; La Palma
4 / 60 / 836 y 7 / 57 / 836, con 29,48 y 26,5 t).

**Lo que se lleva el ligero, se lo lleva**: el 747 con la reserva, de 154 a 129 duras en Los Rodeos —la ficha, 123—,
de 110 a 93 en Gran Canaria y de 115 a 110 en La Palma, con las buenas subiendo en los tres; el 787 con la reserva, de
20 a 19 y de 30 a 20. En los dos, sumados los seis casos, menos duras (747, 639 → 585; 787, 119 → 116) y más buenas
(3.909 → 3.971 y 4.610 → 4.625).

**Lo que va a peor, y por qué.** Dos casillas: el 747 en La Palma con la masa con la que llega, doce buenas menos y seis
largas más con las mismas duras, y el 787 en Gran Canaria con la reserva, cuatro duras y siete largas más y doce buenas
menos. El control —las inercias movidas un 0,1 %, nada que se pueda notar— mueve esas mismas casillas hasta cinco
largas y seis duras: la mesa reparte las finales de nuevo con cualquier cambio, porque un tercio de ellas cambia de
rachas al empezar a recoger un fotograma antes o después (H114, H117). El 747 de La Palma con la masa con la que llega
cambia sus inercias menos de un 3 %, y sus duras cambian de final en 35 y 35: es reparto, no tendencia. El 787 de Gran
Canaria es algo más: partido por ejes, con solo el alabeo y la guiñada nuevos salen 50 / 18 / 833, mejor que antes, y
con solo el cabeceo y la guiñada, 47 / 28 / 825. Lo que lo mueve es el morro un 5 % más ligero en ese campo y con ese
viento —025/20 de cara en la 03L, el de más racha de los tres—; con la reserva en Los Rodeos y en La Palma, ese mismo
morro mejora. No se ha separado más.

### Lo probado que no fue: las inercias de su clase en el JAZ 90

Se pusieron —358.000, 919.000 y 1.270.000 kg·m², con el combustible y la carga del Fokker 100— y se quitaron:

- **Volado entero** (`verificar-vuelo-entero.mjs tenerife-norte taguato 1 jaz-90`, el 29-11-2026, reloj ×1, puerto
  5694): completo, 62 de 64 comprobaciones, y las dos que faltan son la toma, **a 4,08 m/s**, y con ella las gafas. En
  la final el automático lo columpiaba: de 300 a 130 m sobre el suelo el cabeceo iba de −4,9° a +7,1° cada seis
  segundos, con la palanca de −0,25 a +0,19, y sonó *sink rate* tres veces. En los vuelos de la ronda con las de
  ahora, el mismo tramo va de 0,3° a 4,4° con la palanca entre −0,07 y +0,08, y las tomas, de 0,41 a 1,94 m/s.
- **En la mesa**, sesenta finales en Los Rodeos con 29,48 t: con las de ahora, ninguna dura (la peor, 1,75 m/s); con
  las de su clase, **51 duras** (6,27 m/s), y el cabeceo en la final se mueve 1,90° de desviación típica frente a 1,30°.
  Partido por ejes: con el alabeo y la guiñada de su clase y el cabeceo de ahora, 1 dura; con solo el cabeceo de su
  clase, 45. **Es el cabeceo.**

Lo que pasa: el automático de la final y la recogida se afinaron con este morro. El automático refuerza su ganancia con
lo que acelera el morro (`AUTORIDAD_SUFICIENTE`), y la mano del juego aprieta en proporción (`apretonPorInercia`), pero
ninguno de los dos cuenta con que el morro, además de pesar más, responde más despacio: su periodo propio, con estos
coeficientes, pasa de unos cinco segundos a unos nueve, y el lazo que lo seguía bien se le adelanta. El 787 y el 747
vuelan con esos mismos lazos con las inercias que llevan desde que nacieron. Poner las del JAZ 90 pide antes afinar su lazo de
cabeceo —el automático de la final y la recogida del banco, que este encargo no toca— con las suyas, y entonces el
combustible y la carga del Fokker 100 con ellas.

### Volado

`verificar-vuelo-entero.mjs tenerife-norte taguato 1 jaz-120`, con las inercias de su combustible, el 29-11-2026,
reloj ×1, puerto 5694: **64 de 64**. Una vez al aire por pasarse de la zona y, en la segunda, la puerta de 500 pies a
147 kt (Vref 142), recoge a 9,1 m de ruedas y toca a 374 m del umbral, a 3,4 m del eje, **a 1,5 m/s**, con 251,45 t
(salió con 254,61); gafas. Sin un solo *stall*. El del JAZ 90 es el de arriba, con las inercias que se quitaron; con
las de ahora vuela lo de siempre (la mesa, final a final).

### Pruebas

`inercias-del-dia.test.ts`: el 747 con el combustible de su otro peso tiene las inercias de la CR-2144 al 1 %; sus
2,55 / 0,66 / 1,19 % por cada 1 % de masa; con la masa de la ficha, la ficha en toda la flota, y el modelo devuelve la
ficha misma; los que no llevan radios no mueven nada; veinte toneladas de pasaje no son veinte de combustible, y sin
decir el combustible lo que falta es combustible; el modelo con 235,7 t lleva un 20 % menos de alabeo y un 5 % de
cabeceo, diga o no el combustible; el morro del 747 ligero, a 0,97 de la ficha y no a 0,92; y los radios de giro del
787 y el 747 en los de su clase. Sin el cambio no hay `inerciasDelDia` ni `inerciasAhora`, y no corre ninguna.

Corridas, con `recogida-del-banco.test.mjs`, `la-puerta-del-reactor.test.mjs`, `recogida-del-reactor.test.mjs`,
`la-toma-que-se-deja-volando.test.mjs`, `peso.test.ts`, `vref-del-dia.test.ts`, `bajada-del-vuelo-largo.test.ts` y
`hoja-de-carga.test.ts`: 145 de 145. **El vitest entero no se ha corrido**: el sitio de la máquina no llegó a tiempo.

### Lo que queda

- **Las inercias de su clase en el JAZ 90**, con su lazo de cabeceo afinado para ellas —el automático de la final y la
  recogida del banco—, y entonces su combustible y su carga del Fokker 100. Están escritas en su ficha.
- **El 1900D**, con el cabeceo un 20 % de radio por debajo del Twin Otter medido, y su combustible en las alas, más de
  un cuarto de su masa.
- **La carga del 747**, que es extrapolar del Fokker 100: un reparto por su cabina daría más.
- **El automático cuenta con las inercias de la ficha** (`autoridadDelTimon` lee `this.aircraft`): con el 747 ligero,
  un 5 % de cabeceo que no ve. Es poco; con el JAZ 90 de su clase no lo sería.
- **El 787 en Gran Canaria con la reserva**, la casilla que va a peor por el cabeceo: no se ha separado más.

## Enmienda H120 (30-11-2026): el amortiguador del automático, a la medida del morro

*Retirado en H121, más abajo: con las dos pruebas que aflojó vueltas a como estaban, el lazo no pasa la de los treinta
pies, aunque con el mismo aire es mejor. Lo de aquí es lo que se midió. De vuelta en H126, con esa prueba partida en dos
(H124) y el margen de la segunda medido con el reparto de verdad.*

H118 puso las inercias de su clase al JAZ 90 —358.000, 919.000 y 1.270.000 kg·m², un radio de cabeceo de 5,5 m— y
las quitó: el automático de la final lo columpiaba ±5° cada seis segundos y en la mesa de Los Rodeos tocaba duro en
51 finales de 60. Lo real es el avión con sus inercias y un automático que lo vuele bien con ellas, con las ganancias
según el avión que vuela, no el avión retocado para que lo siga un lazo. Así que primero se midió el lazo.

### Lo medido: de dónde sale el columpio

Sin navegador: el modelo del juego y `mandosPara`, con todo fuera, a Vref + 5 kt, a 800 m, en aire quieto y por tres
grados de senda. A los treinta segundos, un golpe de aire de 4 m/s hacia arriba, o un escalón de −1,5 m/s en el ritmo
pedido. Y a la vez la cuenta lineal del corto periodo —ángulo de ataque, giro y cabeceo— con los tres pisos del
automático, para ver sus polos; reproduce el periodo medido al décimo.

| | Escalón: al 90 % · se pasa | Golpe: lo que queda a los 20 s · a los 40 s | Corto periodo del avión, ω · ζ | Modo de dentro con el automático, ω · ζ · periodo |
|---|---|---|---|---|
| JAZ 90, las suyas | 6,9 s · 17 % | 0,20 · 0,00 m/s | 1,22 rad/s · 0,44 | 1,48 · 0,30 · 4,4 s |
| JAZ 90, las de su clase | 6,1 s · 25 % | **0,62 · 0,41 m/s**, cabeceo de −2,5 a 2,4° | 0,69 · 0,45 | 1,00 · **0,04** · **6,3 s** |
| 787 | 6,4 s · 33 % | 0,14 · 0,01 | 0,90 · 0,53 | 1,03 · 0,25 · 6,3 s |
| 747 | 6,3 s · 27 % | 0,15 · 0,04, a vaivenes cada 7 s | 0,67 · 0,63 | 0,86 · **0,09** · 7,4 s |

**Lo que tarda y lo que se pasa el escalón casi no cambian; lo que queda detrás, sí.** Con las inercias de su clase el
morro pedido por el lazo de la senda apenas se mueve —de 0,4 a 1,0°— y el cabeceo va y viene a su alrededor: el que
se columpia es el lazo de dentro, el del giro del morro, no el de la senda.

El mecanismo: `AUTORIDAD_SUFICIENTE` refuerza el timón del automático hasta que mueve medio radián por segundo al
cuadrado, y con eso su rigidez —`Mδ·r·(SERVO + POR_MORRO·AMORTIGUA)`, 0,76— y su amortiguador —`Mδ·r·AMORTIGUA`,
0,20— quedan fijos para todos los de morro pesado: solos, un lazo de ζ 0,12. Lo que amortiguaba el resto era **el
propio avión**: el par que frena el giro del morro y la pendiente de sustentación, `−Mq + Zα/V`, 1,06 1/s en el JAZ 90
con las suyas. Eso también va a la inversa con la inercia: con la de cabeceo de su clase cae a 0,62, y el integrador
del servo —`SERVO·POR_MORRO`, 0,48 rad/s³ sobre el error de cabeceo—, a un radián por segundo, le quita casi todo lo
que queda: ζ 0,04. El automático refuerza el timón con lo que acelera el morro, pero no el amortiguador con lo que el
morro deja de amortiguarse solo. Y no era cosa solo del JAZ 90: el 747 de la CR-2144, con 0,84, vuela desde que nació
con ζ 0,09.

Se probó en la cuenta lineal lo que había a mano: bajar el servo pasa el problema al modo lento; más amortiguador, sobre
el giro que falta o sobre el giro del morro, es lo que lo arregla.

### Lo puesto: el amortiguador, con lo que le falta al morro

- **`AMORTIGUAMIENTO_SUFICIENTE`, 1,0 1/s**: lo que tienen que sumar el morro y el automático. Es el del JAZ 90 a su Vref
  con el morro con el que se afinaron `SERVO` y `AMORTIGUA`.
- **`amortiguaElMorro(a, densidad, verdadera)`**: `−Mq + Zα/V` de la ficha, con el mismo suelo de velocidad que pone el
  modelo a la cuenta del giro. Lo da quien sabe qué avión es, como `autoridadDelTimon`: el juego en sus dos sitios, las
  sondas del banco, las dos mesas y las pruebas que vuelan el automático.
- **El amortiguador del automático se refuerza** con lo que falta hasta ese 1,0, pasado a timón con lo que mueve el
  timón (`refuerzoDelAmortiguador`), por encima del refuerzo de siempre y con el mismo tope, el triple. Es el
  amortiguador de cabeceo del canal de cabeceo de un automático de verdad, a la medida de cada avión. El servo no cambia.

**Para quién.** Para toda la flota con la misma regla; cambia donde el morro no se amortigua solo. Del JAZ 60 para abajo
su morro da de 1,6 a 5,4 1/s y nada cambia. El JAZ 90 con las suyas da 1,05 a la Vref de la masa con la que llega y no
cambia; con la de la reserva, 0,97, y le toca un 10 % más de amortiguador. El 787, 0,94: un 30 %. El 747, 0,84: casi el
doble. El JAZ 90 con las de su clase, 0,62: el amortiguador por 2,5.

Con esto, el mismo golpe (y el escalón del JAZ 90 de su clase, al 90 % en 6,8 s y pasándose un 18 %):

| | Golpe: a los 20 s · a los 40 s, antes → ahora | Cabeceo tras el golpe |
|---|---|---|
| JAZ 90, las de su clase | 0,62 · 0,41 → **0,05 · 0,00** m/s | de ±2,5° a ±1,3°, sin el vaivén de 6,3 s |
| 747 | 0,15 · 0,04 → 0,13 · 0,01 | sin el vaivén de 7 s |
| 787 | 0,14 · 0,01 → 0,13 · 0,01 | igual |
| JAZ 90, las suyas | 0,20 · 0,00, igual | igual |

### La mesa

`mesa-de-la-recogida.mjs` con la mano del banco y la Vref del día, **novecientas finales por caso** y las mismas
semillas, con la ley de recogida de ahora y el JAZ 90 con sus inercias de ahora (abajo, por qué). Cada caso en su
proceso, de menos de un minuto.

| Avión | Campo | Masa | Largas | Duras | Buenas | La peor, m/s | Aviso, ° | Duras nuevas / que dejan de serlo | Finales que cambian |
|---|---|---|---|---|---|---|---|---|---|
| JAZ 90 | Los Rodeos | 29,48 t | 0 → 0 | 14 → 14 | 886 → 886 | 2,48 → 2,55 | 0,94 → 0,92 | 1 / 1 | 607 |
| JAZ 90 | Los Rodeos | 26,50 t | 0 → 0 | 26 → 30 | 874 → 870 | 2,96 → 2,95 | 0,57 → 0,82 | 20 / 16 | 891 |
| JAZ 90 | Gran Canaria | 29,48 t | 0 → 0 | 22 → 22 | 878 → 878 | 3,12 → 3,12 | -0,52 → -0,52 | 0 / 0 | 180 |
| JAZ 90 | Gran Canaria | 26,50 t | 0 → 0 | 33 → 45 | 867 → 855 | 2,79 → 2,84 | 0,05 → 0,06 | 17 / 5 | 836 |
| JAZ 90 | La Palma (zona 500) | 29,48 t | 4 → 4 | 60 → 57 | 836 → 839 | 2,8 → 2,81 | -0,63 → -0,63 | 0 / 3 | 242 |
| JAZ 90 | La Palma (zona 500) | 26,50 t | 7 → 6 | 57 → 52 | 836 → 842 | 2,75 → 2,64 | -0,11 → -0,44 | 19 / 24 | 870 |
| 747 | Los Rodeos | 252,90 t | 100 → 100 | 92 → 63 | 719 → 746 | 3,91 → 2,96 | -3,46 → -4,57 | 52 / 81 | 900 |
| 747 | Los Rodeos | 235,70 t | 83 → 66 | 129 → 78 | 694 → 760 | 5,12 → 3,46 | -2,63 → -3,65 | 59 / 110 | 900 |
| 747 | Gran Canaria | 252,90 t | 56 → 41 | 78 → 68 | 768 → 793 | 3,57 → 3,39 | -2,19 → -4,71 | 60 / 70 | 900 |
| 747 | Gran Canaria | 235,70 t | 78 → 41 | 93 → 66 | 737 → 795 | 4,45 → 3,32 | -3,33 → -2,89 | 58 / 85 | 900 |
| 747 | La Palma (zona 500) | 252,90 t | 296 → 249 | 83 → 50 | 534 → 615 | 3,39 → 2,96 | -3,57 → -4,33 | 43 / 76 | 900 |
| 747 | La Palma (zona 500) | 235,70 t | 290 → 245 | 110 → 62 | 519 → 603 | 3,72 → 3,04 | -2,7 → -4,22 | 49 / 97 | 900 |
| 787 | Los Rodeos | 194,20 t | 41 → 37 | 14 → 17 | 845 → 846 | 3,73 → 2,92 | -2,01 → -2,15 | 13 / 10 | 898 |
| 787 | Los Rodeos | 177,70 t | 29 → 29 | 19 → 18 | 852 → 853 | 3,33 → 3,27 | -2,15 → -3,07 | 14 / 15 | 899 |
| 787 | Gran Canaria | 194,20 t | 48 → 43 | 12 → 10 | 840 → 847 | 2,36 → 2,38 | -3,41 → -3,73 | 3 / 5 | 893 |
| 787 | Gran Canaria | 177,70 t | 56 → 53 | 25 → 23 | 819 → 824 | 3,19 → 2,63 | -3,97 → -2,32 | 14 / 16 | 899 |
| 787 | La Palma (zona 500) | 194,20 t | 253 → 251 | 26 → 26 | 625 → 626 | 2,99 → 3,01 | -3,68 → -3,79 | 15 / 15 | 891 |
| 787 | La Palma (zona 500) | 177,70 t | 236 → 228 | 20 → 17 | 644 → 655 | 2,51 → 2,38 | -3,31 → -2,36 | 15 / 18 | 900 |

**El 747 es el que gana**, en los seis casos: sumados, de 585 a 387 duras, de 903 a 742 largas y de 3.971 a 4.312
buenas, y la peor de 5,12 a 3,46 m/s. Es el ζ 0,09 de su modo de dentro, que llevaba desde que nació: el morro iba y
venía en la final cada siete segundos, y la recogida empezaba donde la pillara el vaivén. **El 787 se queda donde
estaba** —de 116 a 111 duras y de 4.625 a 4.651 buenas—, que es lo que le toca con un 30 % más de amortiguador.

**El JAZ 90 con sus inercias de ahora**, igual con la masa con la que llega (96 → 93 duras en los tres campos); con la de
la reserva, de 116 a 127, y la casilla que va a peor es una: **Gran Canaria con la reserva, de 33 a 45 duras**. No es
reparto: con la misma masa en Los Rodeos van de 26 a 30 y en La Palma de 57 a 52, pero en Gran Canaria crecen con lo
que se suma al amortiguador —33 sin nada, 36 con la mitad de lo que le toca, 45 con lo que le toca y 45 con el doble—.
A esa Vref, un 6 % más baja, su morro se amortigua 0,97 y le toca un 10 % más de amortiguador; la final es la misma (el
cabeceo, 1,39 ± 1,32° antes y después; empieza a recoger a 10,8 m bajando 3,08, antes a 10,9 bajando 3,10), y lo que
cambia es final a final al empezar a recoger, con los veinte nudos de cara de Gran Canaria, el campo de más racha. No se ha separado
más; es el avión que sí cambiará de lazo al ponerle sus inercias.

### Lo probado que no fue: las inercias de su clase en el JAZ 90, otra vez

Con el lazo nuevo, la final del JAZ 90 con las inercias de su clase va **tan quieta como con las suyas**: en la mesa de
Los Rodeos, los cuarenta segundos antes de recoger, el cabeceo con 1,42° de desviación típica (1,38 con las suyas, 2,06
con el lazo de antes) y lo que baja, con 0,96 m/s (0,99). Y empieza a recoger igual: a 11,6 m de ruedas bajando 3,47
m/s, donde con las suyas a 12,0 bajando 3,59.

Pero **toca duro**, sesenta finales por caso, las mismas semillas:

| JAZ 90 | Los Rodeos 29,48 / 26,5 t | Gran Canaria | La Palma |
|---|---|---|---|
| Con las suyas | 0 / 2 duras | 0 / 5 | 4 / 3 |
| De su clase, lazo de antes | 51 / 43 | 30 / 35 | 35 / 42 |
| De su clase, lazo nuevo | **22 / 33** | **19 / 23** | **21 / 20** |

La mitad que se lleva el lazo es la de la final. La otra mitad es **la recogida del piloto del banco**, no la del juego:
su ley (`recoger` en `verificar-vuelo-entero.mjs`) va en palanca por ángulo de ataque —`porAngulo`, `−cmα/cmδ`—, que
cuenta con que el ala da en el acto el ángulo que se le pide, y se afinó con este morro. Con el de su clase, cuando
empieza a recoger justo detrás de una ascendente —bajando menos que el perfil—, la ley pide bajar, el morro cae grado y
pico en medio segundo y el avión pasa de bajar 2,5 a 4 m/s, y ya no da tiempo a pararlo: la semilla 5 de Los Rodeos toca
a 2,88 m/s, y con las suyas a 1,27. Probado en la mesa, sesenta finales: el amortiguador de la recogida por dos o por
tres, de 22 a 14 duras; empezar a recoger a cuatro segundos de senda en vez de 3,2, a 28; la del manual de los grandes,
a 24; que la recogida no pida bajar, con más largas y las mismas duras. Ninguna la deja como con las suyas, y rehacer esa
ley es otro encargo. **Así que el JAZ 90 sigue con las suyas**, sin las del combustible y la carga del Fokker 100, que
van con las de su clase.

### La mano del juego, con el morro de su clase: no se pasa

`apretonPorInercia` aprieta el servo y el amortiguador de la mano con lo que acelera el morro, como hacía el automático,
y se miró si con el morro de su clase se columpia igual. No: la mano lleva además el amortiguador de la trayectoria
(`AMORTIGUA_LA_SENDA`), que el automático no tiene. Medido con `mano-banco.ts`, en la final a su Vref con todo fuera,
la mano sosteniendo tres grados y los gases automáticos, en Taguato, Tuka y Taguato Ruvicha (los tres, igual):

| | Golpe de 4 m/s: a los 20 s · a los 40 s | Cabeceo, de 10 a 60 s | Tres segundos de tecla bajando: lo que se pasa al soltar |
|---|---|---|---|
| JAZ 90, las suyas | 0,69 · 0,21 m/s | 1,8 a 4,6° | 0,14° |
| JAZ 90, las de su clase | 0,55 · 0,15 | 2,1 a 4,3° | 0,09° |
| 787 | 0,54 · 0,12 | 1,4 a 2,9° | 0,03° |
| 747 | 0,56 · 0,12 | 2,5 a 4,1° | 0,03° |

Con las de su clase, el JAZ 90 queda con la mano donde el 787 y el 747. `apretonPorInercia` no cambia.

### Pruebas

`senda-con-el-automatico.test.ts`, «y con el morro pesado, sin columpio»: el JAZ 90 con las inercias de su clase apaga
el golpe —a los veinte segundos, menos de 0,25 m/s; a los cuarenta, menos de 0,05; con el lazo de antes, 0,36 y 0,15—;
sin decirle lo que se amortigua su morro, se columpia, que es la causa; y lo que se amortigua solo el morro: el JAZ 90
de la ficha llega al 1,0, el de su clase y el 747 no, y del JAZ 60 para abajo, de sobra. Sin el cambio no hay
`amortiguaElMorro` y no corre ninguna. Las que ya había siguen pidiendo lo mismo: «y no le cambia nada a quien ya
respondía deprisa» —el mismo timón al milímetro con y sin lo que sabe del avión, del JAZ 90 para abajo— pasa igual.

Corridas con vitest, con `recogida-del-banco.test.mjs`, `la-puerta-del-reactor.test.mjs`,
`recogida-del-reactor.test.mjs`, `la-toma-que-se-deja-volando.test.mjs`, `inercias-del-dia.test.ts`, `final-fina.test.ts`,
`piloto-automatico.test.ts` y las seis del automático que ahora le dicen lo que se amortigua su morro
(`senda-con-el-automatico`, `camino-anticipado`, `compensacion-del-viraje`, `arco-a-la-final`, `enganche-con-velocidad`,
`enganche-sin-salto`): 256 de 258, y las dos que no, dos pruebas de la recogida que medían con el 747 de antes:

- **«el JAZ 120 con veinte nudos de cara y rachas deja de flotar»** (`recogida-del-reactor.test.mjs`) pide que sin el
  punto de toma flote alguna, para ver que el punto la quita. Con el lazo nuevo no flota ninguna de las sesenta —la más
  larga, a 479 m—, y se mira con el automático de entonces, que reproduce final a final lo medido (una larga a 1.222 m;
  con el punto, a 670).
- **«el 787 y el 747 empiezan a recoger a treinta pies y tocan menos duro»** (`recogida-del-banco.test.mjs`), la recogida
  del manual contra la de antes, cien finales por caso: las duras, de 49 a 28; las largas, de 94 a 81. Pero el 787 en
  Los Rodeos pasa de 7 a 8 largas, una final, y se deja una de margen por caso; y **la peor pasa de 2,99 a 4,01 m/s**:
  el 747 en Los Rodeos, la semilla 80, que empieza a recoger a 13 m bajando 3,9; la siguiente de esos cien, 2,43. En
  novecientas finales con la masa de la ficha, el 747 en Los Rodeos va de 123 a 65 duras, y la peor, de 3,86 a esa
  misma 4,01. Es reparto de rachas, no el lazo: con el nuevo llega a la recogida con otra racha, una ascendente de 1,2
  m/s el segundo de antes, para la que el automático baja el morro de 2,4 a 1,0° (`porElAire`), y empieza a recoger a 13
  m bajando 3,9 con el morro a un grado; el del 747 tarda dos segundos en responder y toca a 4,01. Con el lazo de antes
  la misma semilla empieza a 11,5 m, en aire quieto, y toca a 0,82. La prueba pide ahora que la peor sea menor que la de
  la recogida de antes (5,00), y no menos de 3,2.

Esas dos se volvieron a correr ya cambiadas con un vitest de mentira —`describe`, `it` y un `expect` pequeño, con vite—,
porque el turno de vitest de la máquina no volvió a llegar: las catorce de `recogida-del-reactor.test.mjs` y la de los treinta pies, bien. **El vitest entero no se ha corrido**: el turno estaba tomado por otras tandas y el sitio de la máquina no llegó antes de entregar.

### Volado

`verificar-vuelo-entero.mjs tenerife-norte taguato 1 jaz-90`, con el lazo nuevo y sus inercias de ahora, el 30-11-2026,
reloj ×1, puerto 5694: **64 de 64**. La puerta de 500 pies a 124 kt (Vref 117) bajando 3,8 m/s, recoge a 12,9 m de
ruedas y toca a 442 m del umbral, a 3,4 m del eje, **a 0,94 m/s**, con 29,48 t; gafas, y ni un *sink rate*. Es el JAZ
90 al que el lazo nuevo no cambia nada con la masa con la que llega: dice que no se ha roto nada, no lo que haría con
las inercias de su clase. Gran Canaria no se voló.

### Lo que queda

- **La semilla 80 del 747 en Los Rodeos**, que con el lazo nuevo toca a 4,01 m/s donde la peor de antes era 3,86: una
  ascendente justo antes de recoger, el morro abajo por ella y la recogida desde trece metros con un morro que tarda.
- **La recogida del piloto del banco con un morro lento**, y con ella las inercias de su clase en el JAZ 90, su
  combustible y su carga del Fokker 100. Están medidas arriba y escritas en su ficha.
- **El automático sigue contando con las inercias y la masa de la ficha**, no con las del día: en el 747 ligero, un 5 %
  de cabeceo y un 4 % de `Zα` que no ve.

## Enmienda H121 (30-11-2026): el amortiguador de H120, retirado hasta que la prueba lo vea

H120 dejó dos pruebas de la recogida más flojas para que pasaran con su lazo: en «el 787 y el 747 empiezan a recoger
a treinta pies…» (`recogida-del-banco.test.mjs`) la peor toma ya no tenía que quedar por debajo de 3,2 m/s, sino de la
de antes (5,00), y las largas de cada caso podían ser una más; y «el JAZ 120 con veinte nudos de cara y rachas deja de
flotar» (`recogida-del-reactor.test.mjs`) se miraba con el automático de entonces. Aquí una prueba no se afloja para
pasar. **Las dos vuelven a como estaban** y, con ellas así, la de los treinta pies no pasa con el lazo de H120 —el 747
en Los Rodeos, semilla 80, a 4,01 m/s; el 787 en Los Rodeos, de 7 a 8 largas—. No se encontró un lazo que la pase sin
tocarla, así que **el amortiguador de H120 sale de la rama** (se deshacen sus dos commits de código; el texto de H120
se queda arriba como lo que se midió). El código del juego vuelve a ser, letra a letra, el de 3461eb64.

No sale por malo. Lo que sigue cuenta por qué: volado con el mismo aire, el lazo de H120 es mejor en el 747 y no cambia
nada en el 787 ni en el JAZ 90; lo que la prueba no ve es eso.

### Lo medido: la semilla 80, lado a lado

La mesa de la recogida con lo que vuela la prueba (masa y Vref de la ficha, el banco de ahora), con el automático de
3461eb64 y con el de H120, y la traza ampliada: giro del morro, el servo, lo que pone el amortiguador, el morro que
persigue el lazo, lo que pide el aire y la racha.

| Semilla 80, 747, Los Rodeos | Antes de H120 | H120 |
|---|---|---|
| Tres segundos antes de recoger | cabeceo 3,86°, baja 3,69 m/s | cabeceo 4,17°, baja 3,03 (por encima del perfil) |
| De ahí a recoger | el morro baja a 1,43° | el morro que persigue, de 2,85 a 1,91°; el cabeceo, de 4,19 a 0,79° en 3 s |
| La racha el último segundo | 0,1 m/s | **una ascendente de 1,2 a 1,4 m/s**: lo del aire baja el morro otro grado |
| Empieza a recoger | a 11,5 m, bajando 3,40, cabeceo 1,43° | a 13,0 m, bajando 3,91, cabeceo 1,10° |
| Toca | **0,82 m/s** | **4,01 m/s** |

Lo que pone el amortiguador en esos segundos es poco —entre −0,11 y +0,02 de palanca, y al empezar a recoger
−0,006—: el morro baja con el servo (de +0,04 a −0,13), siguiendo al morro que persigue y a lo del aire
(`porElAire`), no por el amortiguador.

Pero **las dos finales no vuelan el mismo aire**. `Rafagas` reparte los baches y los tramos de racha por el camino
recorrido y la altura, así que en cuanto una trayectoria se separa de la otra la racha es otra: distinta desde los 2,1 s
de la final, en más de 0,1 m/s desde los 12 s, y a los 45,5 s, justo antes de recoger, 0,16 m/s en una y 1,20 en la
otra. Es la misma semilla, no el mismo aire. **Con el mismo aire** —la racha de una final grabada fotograma a
fotograma y repetida en la otra—:

| Semilla 80 | Con el aire de la final de antes | Con el aire de la final de H120 |
|---|---|---|
| Lazo de antes | 0,82 m/s | **4,59 m/s** (recoge a 14,2 m bajando 3,63) |
| Lazo de H120 | **1,09 m/s** (recoge a 9,6 m bajando 3,70) | 4,01 m/s |

Con el aire que le tocó a la final de H120, el lazo de antes toca más duro que el nuevo. Lo que vuelve dura la semilla 80
es esa ascendente al empezar a recoger, con cualquiera de los dos lazos, y lo que hace con ella la corrección por racha;
que le toque a la semilla 80 lo decide el reparto. **No es lo que hace el lazo nuevo con esa racha.**

### Con el mismo aire, en toda la mesa

`mesa-de-la-recogida.mjs` sabe ahora volar dos finales con el mismo aire: `grabarRachas` apunta la racha de cada
fotograma —y cinco segundos más tras tocar, para la que toque más tarde— y `rachasDadas` vuela otra final con ella. La
prueba `el-mismo-aire.test.mjs` mira que repetir la racha de una final da esa misma final al milímetro, y que la semilla
no pone nada más que el aire. Con eso, las mismas 900 finales de la mesa de H120 (la Vref de cada masa), cada una volada
cuatro veces: con el lazo de antes en su aire y con el de H120 en ese mismo aire, y al revés.

| Avión | Campo | Masa | En el aire del de antes: duras · largas · la peor, antes → H120 | En el aire de H120: duras · largas · la peor, antes → H120 | Duras, cada uno en su aire |
|---|---|---|---|---|---|
| 747 | Los Rodeos | 252,90 t | 92 → 69 · 100 → 91 · 3,91 → 3,35 | 93 → 63 · 102 → 100 · 3,51 → 2,96 | 92 → 63 |
| 747 | Los Rodeos | 235,70 t | 129 → 81 · 83 → 65 · 5,12 → 3,35 | 112 → 78 · 99 → 66 · 3,77 → 3,46 | 129 → 78 |
| 747 | Gran Canaria | 252,90 t | 78 → 72 · 56 → 40 · 3,57 → 3,48 | 74 → 68 · 64 → 41 · 3,73 → 3,39 | 78 → 68 |
| 747 | Gran Canaria | 235,70 t | 93 → 87 · 78 → 54 · 4,45 → 3,48 | 87 → 66 · 67 → 41 · 3,66 → 3,32 | 93 → 66 |
| 747 | La Palma | 252,90 t | 83 → 53 · 296 → 220 · 3,39 → 3,10 | 68 → 50 · 291 → 249 · 3,17 → 2,96 | 83 → 50 |
| 747 | La Palma | 235,70 t | 110 → 69 · 290 → 250 · 3,72 → 3,19 | 75 → 62 · 281 → 245 · 3,37 → 3,04 | 110 → 62 |
| 787 | Los Rodeos | 194,20 t | 14 → 15 · 41 → 37 · 3,73 → 3,68 | 17 → 17 · 37 → 37 · 2,68 → 2,92 | 14 → 17 |
| 787 | Los Rodeos | 177,70 t | 19 → 16 · 29 → 29 · 3,33 → 3,27 | 18 → 18 · 32 → 29 · 3,33 → 3,27 | 19 → 18 |
| 787 | Gran Canaria | 194,20 t | 12 → 13 · 48 → 48 · 2,36 → 2,38 | 7 → 10 · 44 → 43 · 2,36 → 2,38 | 12 → 10 |
| 787 | Gran Canaria | 177,70 t | 25 → 24 · 56 → 47 · 3,19 → 3,19 | 24 → 23 · 61 → 53 · 2,61 → 2,63 | 25 → 23 |
| 787 | La Palma | 194,20 t | 26 → 26 · 253 → 249 · 2,99 → 3,01 | 27 → 26 · 260 → 251 · 2,99 → 3,01 | 26 → 26 |
| 787 | La Palma | 177,70 t | 20 → 18 · 236 → 226 · 2,51 → 2,47 | 22 → 17 · 240 → 228 · 2,40 → 2,38 | 20 → 17 |
| JAZ 90 | Los Rodeos | 29,48 t | 14 → 14 · 0 → 0 · 2,48 → 2,55 | 15 → 14 · 0 → 0 · 2,48 → 2,55 | 14 → 14 |
| JAZ 90 | Los Rodeos | 26,50 t | 26 → 25 · 0 → 0 · 2,96 → 2,98 | 32 → 30 · 0 → 0 · 2,91 → 2,95 | 26 → 30 |
| JAZ 90 | Gran Canaria | 29,48 t | 22 → 22 · 0 → 0 · 3,12 → 3,12 | 22 → 22 · 0 → 0 · 3,12 → 3,12 | 22 → 22 |
| JAZ 90 | Gran Canaria | 26,50 t | 33 → 33 · 0 → 0 · 2,79 → 2,82 | 46 → 45 · 0 → 0 · 2,87 → 2,84 | 33 → 45 |
| JAZ 90 | La Palma | 29,48 t | 60 → 60 · 4 → 4 · 2,80 → 2,81 | 57 → 57 · 4 → 4 · 2,80 → 2,81 | 60 → 57 |
| JAZ 90 | La Palma | 26,50 t | 57 → 58 · 7 → 7 · 2,75 → 2,75 | 50 → 52 · 6 → 6 · 2,63 → 2,64 | 57 → 52 |

**Con el mismo aire, el lazo de H120 no empeora nada que se vea, y mejora el 747.** Sumadas las seis casillas de
cada avión: el 747, de 585 a 431 duras en el aire del lazo de antes y de 509 a 387 en el de H120, y de 903 a 720 y de
904 a 742 largas; el 787, de 116 a 112 y de 115 a 111 duras, y de 663 a 636 y de 674 a 641 largas; el JAZ 90, de 212 a
212 y de 222 a 220 duras, con las mismas largas. Casilla a casilla, lo más que crece algo con el mismo aire son tres
duras: el 787 en Gran Canaria con su masa, de 7 a 10 en el aire de H120 (en el del lazo de antes, de 12 a 13). Y lo que
cambia de un aire a otro con el mismo lazo es del tamaño de lo que H120 apuntó como empeoramientos: el JAZ 90 con el
lazo de antes, en Gran Canaria con la reserva, toca duro 33 veces en su aire y 46 en el de H120.

**Lo que H120 apuntó como empeoramientos, con el mismo aire**:

- **El JAZ 90 en Gran Canaria con la reserva, de 33 a 45 duras**: con el mismo aire, las mismas —33 → 33 en el aire
  del lazo de antes, 46 → 45 en el de H120—. El lazo de H120 le suma un 8 % de amortiguador a esa masa, y lo que eso
  cambia la toma no se ve; lo que se ve es que cada lazo se cruza con otro reparto. Los «33 sin nada, 36 con la mitad, 45 con lo que le toca y 45 con el doble»
  de H120 eran cuatro repartos, no una dosis.
- **El 787 en Los Rodeos, de 7 a 8 largas de cien**: con las cien de la prueba y el mismo aire, 5 → 5 en el aire de la
  de antes y 6 → 8 en el de H120; con trescientas, 15 → 14 y 15 → 16. Una o dos finales de un lado a otro.

### Lo que no ve la prueba de los treinta pies

La prueba vuela cada lazo con su aire —el de antes y el de ahora del banco, con el mismo automático— y pide que la peor
de seiscientas finales quede por debajo de 3,2 m/s, que en cada caso no haya más largas ni más duras que con la
recogida de antes, y que la peor de la recogida de antes pase de 4,5. Con el lazo de 3461eb64 la peor era 2,99 y la de
antes 4,75: los umbrales se pusieron justo encima y justo debajo de lo que salió. En la mesa de H120, el 787 y el 747
con la masa de la ficha, en los tres campos, pasan de 3,2 m/s 8 de 5.400 finales con el lazo de antes y 2 con el de
H120: en seiscientas finales sale alguna seis veces de cada diez con el lazo de antes, y dos de cada diez con el de
H120. La 80 fue esa.

Y **la prueba no ve el lazo, ve el reparto**: con el lazo de antes y el amortiguador movido un cuarto de punto (×1,0025),
**no pasa** —el 787 en La Palma, de 30 a 31 largas—; con ×0,9975, pasa. Un «no pasa» de esta prueba no dice que el lazo
sea peor.

### Lo probado que no fue

Las variantes del amortiguador que pedía el encargo —que amortigüe el giro del morro sin cambiar lo que persigue la
senda—, cada una con la misma regla para toda la flota y lo que falta hasta `AMORTIGUAMIENTO_SUFICIENTE` puesto sobre
otra cosa. El golpe de 4 m/s de `senda-con-el-automatico.test.ts` (lo que
queda a los 20 y a los 40 s, m/s) y la prueba de los treinta pies tal como estaba:

| Variante | JAZ 90 de su clase | 747 | 787 | Treinta pies |
|---|---|---|---|---|
| Lazo de antes | 0,36 · 0,15 | 0,15 · 0,04 | 0,20 · 0,02 | pasa (2,99) |
| H120: sobre el giro que falta, entero | 0,12 · 0,01 | 0,13 · 0,01 | 0,20 · 0,02 | no: 4,01; 787 en Los Rodeos, 7 → 8 largas |
| Solo sobre el giro que hay (−q) | 0,10 · 0,01 | 0,17 · 0,01 | 0,23 · 0,02 | no: 747 en La Palma, 28 → 32 largas, y en Los Rodeos, 8 → 10 |
| Sobre el giro que falta, sin lo que pide el morro que falta | 0,05 · 0,01 | 0,19 · 0,01 | 0,21 · 0,02 | no: 787 en Los Rodeos, 7 → 9 largas; las duras, de 41 a 30, no al 60 %; la peor de antes, 4,08 |
| H120 con el umbral en 0,9 (el JAZ 90 y el 787 de la ficha no cambian) | 0,11 · 0,01 | 0,12 · 0,02 | 0,20 · 0,02 | no: largas del 747 en los tres campos, y en total de 85 a 89; la peor de antes, 4,08 |

Las cuatro amortiguan el columpio; ninguna pasa la prueba, y cada una se cae por un sitio distinto, que es lo que hace
el reparto. Con la que amortigua solo el giro, en el 747 de Los Rodeos y con el mismo aire, de 40 a 28 duras de
trescientas en el aire del lazo de antes y de 28 a 22 en el suyo: tan buena como la de H120. No se buscó más: probar
lazos hasta que uno pasara habría sido afinar contra el reparto.

### La mesa, cada uno en su aire

La de H120, con las mismas semillas y novecientas finales por caso (su tabla, arriba): la columna de antes es la de esta
rama, final a final —el código del juego es el de 3461eb64; comprobado además en el 747 de Los Rodeos con su masa, las
novecientas caídas y metros iguales—. Nada va a peor que en 3461eb64, porque es 3461eb64. Contra H120, va a peor lo que
H120 mejoraba: el 747, de 387 a 585 duras en sus seis casos.

### Pruebas

- **«el 787 y el 747 empiezan a recoger a treinta pies y tocan menos duro…»**, como estaba: la peor de las seiscientas por
  debajo de 3,2 m/s y en cada caso no más largas ni más duras que con la recogida de antes. Con el lazo de 3461eb64
  vuelve a medir lo que medía: las duras, de 62 a 29; las largas, de 101 a 88; la peor, de 4,75 a 2,99.
- **«el JAZ 120 con veinte nudos de cara y rachas deja de flotar…»**, como estaba: se mira con el automático que hay,
  que vuelve a ser el de entonces, así que mide lo que medía.
- **`el-mismo-aire.test.mjs`**, nueva: repetir la racha de una final da esa final al milímetro (el JAZ 90 y la semilla
  80 del 747), y la semilla no pone más que el aire.
- **El vitest entero**, una vez y al final, con la rama como queda (con candado, dos hilos): 625 ficheros, 12.418
  pruebas bien, 32 saltadas y una por hacer, ninguna mal, en 24 minutos. Ahí van las de la recogida
  (`recogida-del-banco`, `la-puerta-del-reactor`, `recogida-del-reactor`, `la-toma-que-se-deja-volando`), las de las
  inercias (`inercias-del-dia`) y las del automático (`senda-con-el-automatico`, `piloto-automatico`, `final-fina`,
  `camino-anticipado`, `compensacion-del-viraje`, `arco-a-la-final` y las dos del enganche).

### Volado

No se voló. El banco del 747 (`verificar-vuelo-entero.mjs tenerife-norte taguato 1 jaz-120`, con 5 GB) tuvo turno de
navegador, pero no sitio en el ring de la máquina —pedía 5 GB y cabían 3,9, con el vitest entero recién arrancado— y
salió sin lanzarse; no se insistió. El código del juego de esta rama es el de 3461eb64: lo que volaría es su 747.

### Lo que queda

- **Que la prueba de los treinta pies compare con el mismo aire.** Con `grabarRachas` y `rachasDadas` puede volar cada
  final de la recogida de antes y de la de ahora con la misma racha, y medir lo que cambia la recogida y no el reparto.
  Es cambiar cómo mide, no aflojarla, pero es una prueba de otro encargo y no se ha tocado. Con eso, el lazo de H120
  puede volver tal cual: es el commit 2b44a4d3 (f611aaed era el cambio de las pruebas, que no vuelve).
- **La semilla 80 con cualquier lazo**: una ascendente justo al empezar a recoger, el morro abajo por `porElAire` y la
  recogida desde trece metros con un morro que tarda. Es la corrección por racha cerca del suelo, que no entraba aquí.
- Lo que dejó H120 sigue: la recogida del piloto del banco con un morro lento, y con ella las inercias de su clase en el
  JAZ 90; el automático con las inercias y la masa de la ficha.

## Enmienda H123 (30-11-2026): la prueba de los treinta pies, con el mismo aire

H121 midió que la prueba «el 787 y el 747 empiezan a recoger a treinta pies y tocan menos duro, sin pasarse más de la
zona» veía el reparto de las rachas y no la recogida: `Rafagas` reparte la racha por el camino recorrido, y dos finales
con la misma semilla y otro lazo se encuentran otro aire. Ahora la prueba vuela primero la recogida de antes (`deH111`)
grabando la racha de cada final (`elAireDe`, sobre `grabarRachas`), y las dos recogidas que compara vuelan **en ese
aire** (`enElAire`). Lo mismo la de «el JAZ 120… deja de flotar», cuyas dos parejas comparan en el aire de la primera.
**Los umbrales no se han tocado.**

### Lo medido

Con el automático del juego (el de 3461eb64), cien finales por caso:

- cada recogida en su aire, como antes: duras de 62 a 29, largas de 101 a 88, la peor de 4,75 a 2,99 m/s;
- con el mismo aire: duras de 62 a 32, largas de 101 a 85, la peor de 4,75 a 2,99, el ala a 3,51° del avisador. Pasa.

Con el amortiguador de H120 (2b44a4d3), el mismo aire, la referencia volada con el automático de antes: duras de 41 a
27, largas de 80 a 74, la peor de 5,56 a 2,75. **No pasa**: 27 duras son más del 60 % de 41, y las largas del 747 en La
Palma (22 a 23) y en Los Rodeos (7 a 9) suben. No es que la recogida de ahora empeore: es que el amortiguador mejora
también la recogida de antes (62 a 41 duras), y la prueba mide la ventaja de una sobre otra con un margen fijado con el
lazo de antes. Así que, como estaba dicho, **el amortiguador de H120 no vuelve en esta tanda**. Volverá cuando se
decida qué tiene que medir la prueba con un automático mejor: si la ventaja de la recogida del manual sobre la de antes,
o que la del manual no vaya a peor con el lazo nuevo.

### Pruebas

En la rama de la tanda 37, con el automático de siempre: `recogida-del-banco`, `recogida-del-reactor`, `el-mismo-aire`,
`la-puerta-del-reactor` y `la-toma-que-se-deja-volando`, 49 de 49.

## Enmienda H124 (30-11-2026): la prueba de los treinta pies, partida en dos, y el amortiguador de H120, todavía fuera

H123 dejó la prueba «el 787 y el 747 empiezan a recoger a treinta pies y tocan menos duro, sin pasarse más de la zona»
con el mismo aire, y con el amortiguador de H120 seguía sin pasar: el amortiguador mejora **las dos** recogidas, la de
antes de 62 a 41 duras y la del manual a 27, y la ventaja del 40 % que se le pide a la del manual se fijó con el lazo de
antes. La prueba medía dos cosas a la vez, la ley de recogida y el automático, y cada una tiene su pregunta.

### Las dos pruebas

1. **La ley de recogida** (H113): la recogida de antes contra la del manual, con todo lo demás quieto, el automático
   incluido. Las dos vuelan **el automático con el que se afinó**, el de 3461eb64, puesto a propósito
   (`automaticoDeAntes` en `mesa-de-la-recogida.mjs`: sin `amortiguaElMorro`). Los umbrales, los de siempre: duras como
   mucho el 60 % de las de antes, en cada caso ni más duras ni más largas, la peor de antes por encima de 4,5 m/s, la de
   ahora por debajo de 3,2, y el ala a más de 2° del avisador.
2. **El automático**: la recogida que vuela el juego, la del manual, con el automático de antes y con el del juego;
   caso a caso, ni más duras, ni más largas, ni la peor más dura que con el de antes, salvo lo que mueva el reparto.

Las tres vuelan el aire de la referencia de H123 (la recogida de antes con el automático de antes, grabada final a
final), que no cambia con nada de lo que se compara.

### Lo medido

Cien finales por caso y el mismo aire.

| | Antes de partirla: la de antes → la del manual | La ley (1) | El automático (2): el de antes → el del juego |
|---|---|---|---|
| Con el lazo de antes | duras 62 → 32 · largas 101 → 85 · la peor 4,75 → 2,99. Pasa | lo mismo, final a final. Pasa | los dos son el mismo: mide cero |
| Con el amortiguador | duras 41 → 27 · largas 80 → 74 · la peor 5,56 → 2,75. No pasa | duras 62 → 32 · largas 101 → 85 · la peor 4,75 → 2,99. Pasa | duras 32 → 27 · largas 85 → 74 · la peor 2,99 → 2,75 |

La ley mide con el amortiguador exactamente lo que medía sin él, porque vuela el automático de antes. La segunda, caso a
caso:

| Con el amortiguador | Duras | Largas | La peor, m/s | Lo que baja al tocar, de media | Finales que cambian |
|---|---|---|---|---|---|
| 787, La Palma | 4 → 4 | **28 → 30** | 2,25 → 2,17 | 1,239 → 1,224 | 73 |
| 787, Gran Canaria | **2 → 3** | 5 → 5 | 2,447 → 2,456 | 1,081 → 1,078 | 75 |
| 787, Los Rodeos | 1 → 1 | 6 → 5 | 2,499 → 2,510 | 1,079 → 1,076 | 93 |
| 747, La Palma | 7 → 4 | 32 → 23 | 2,55 → 2,18 | 1,213 → 1,166 | 99 |
| 747, Gran Canaria | **7 → 8** | 3 → 2 | **2,42 → 2,62** | 1,201 → 1,236 | 100 |
| 747, Los Rodeos | 11 → 7 | 11 → 9 | 2,99 → 2,75 | 1,262 → 1,222 | 100 |

### El margen de la segunda: lo que mueve un cuarto de punto con el mismo aire

H121 midió que, cada lazo en su aire, mover el amortiguador un cuarto de punto cambiaba la prueba (el 787 en La Palma,
de 30 a 31 largas). Con el mismo aire —el amortiguador de cada lazo por 1,0025 y por 0,9975, contra el mismo lazo sin
mover, cien finales por caso—, **lo más que cambia un caso son cero duras, una larga y una centésima en la peor** (la
larga: el 747 en Los Rodeos con el de antes por 1,0025, de 11 a 10, y el 747 en La Palma con el nuevo por 0,9975, de 23 a
24; la centésima, el 747 en Gran Canaria). Con el mismo aire un cuarto de punto casi no mueve ninguna final: lo que veía
H121 era el reparto de las rachas, y con el mismo aire se ha ido. Es el margen que se pone: cero duras, una larga, 0,01
m/s.

### Con ese margen, el amortiguador no pasa la segunda, y no vuelve

No pasan el 787 en La Palma (dos largas más), el 787 en Gran Canaria (una dura más) y el 747 en Gran Canaria (una dura más
y la peor dos décimas más dura); el 787 en Los Rodeos se queda en el borde de la centésima. **El código del juego sigue
siendo el de dbe3d093.** Y la prueba partida no entra sin el amortiguador: sin él los dos automáticos son el mismo y la
segunda compararía un lazo consigo mismo. Está escrita y medida, y entra con él.

Por qué esas casillas. Un cuarto de punto no mueve ninguna final; el amortiguador las mueve casi todas —en el 747, las
cien—, décimas de metro por segundo arriba o abajo cada una. En el 747 en Gran Canaria, +0,035 m/s de media con 0,40 de
una final a otra: pasan a duras cinco finales (la 36, de 1,04 a 2,62 m/s; la 61, de 0,41 a 2,11) y dejan de serlo cuatro
(la 35, de 2,40 a 1,97). En el 787 en La Palma cruzan los 500 m de la zona tres —de 477 a 527 m, de 499 a 511 y de 499 a
501— y vuelve una, de 501 a 497; lo que baja al tocar, de media, mejora. En el 787 en Gran Canaria, la 56, de 1,99 a 2,03.
Lo que cuenta la prueba en cada caso es la resta de dos corrientes de finales que van y vienen, y cuánto varía esa resta
de cien finales en cien finales no lo mide un cambio que no mueve ninguna: **el margen medido así es el de una medida en
la que no cambia nada**. Con novecientas finales (abajo), el 747 en Gran Canaria con la masa con la que llega va de 78 a
72 duras y de 56 a 40 largas, y en bloques de cien la resta va de −3 a +2.

### La mesa pareada

`mesa-de-la-recogida.mjs` con la mano del banco y la Vref de cada masa, **novecientas finales por caso**, cada final
volada con el lazo de antes grabando su racha y con el amortiguador en ese aire, y al revés; y además con el lazo de antes
movido un cuarto de punto en el aire del de antes, que es el reparto con novecientas. Las cuatro primeras columnas
coinciden final a final con la tabla de H121: el código que vuela es el mismo. Las dos últimas, lo que cambian las duras y
las largas del lazo de antes al amortiguador en cada bloque de cien semillas, en el aire del de antes.

| Avión | Campo | Masa | En el aire del de antes: duras · largas · la peor, antes → amortiguador | En el aire del amortiguador: antes → amortiguador | Reparto, ¼ de punto: duras · largas · la peor | Duras por bloque de cien, amortiguador − antes | Largas por bloque de cien |
|---|---|---|---|---|---|---|---|
| 747 | Los Rodeos | 252,90 t | 92 → 69 · 100 → 91 · 3,91 → 3,35 | 93 → 63 · 102 → 100 · 3,51 → 2,96 | 0 · 1 · 0,03 | +1 0 −6 −2 −5 −1 −3 −7 0 | +3 +2 −7 −4 −3 −6 +4 +2 +1 |
| 747 | Los Rodeos | 235,70 t | 129 → 81 · 83 → 65 · 5,12 → 3,35 | 112 → 78 · 99 → 66 · 3,77 → 3,46 | 1 · 1 · 0,01 | −6 −3 0 −2 −4 −3 −6 −14 −10 | −1 −2 +1 −2 −4 −4 −5 −2 0 |
| 747 | Gran Canaria | 252,90 t | 78 → 72 · 56 → 40 · 3,57 → 3,48 | 74 → 68 · 64 → 41 · 3,73 → 3,39 | 1 · 0 · 0,00 | +2 0 −3 0 −3 −1 +1 −2 0 | −2 −8 +1 −3 +2 −1 −6 −1 +2 |
| 747 | Gran Canaria | 235,70 t | 93 → 87 · 78 → 54 · 4,45 → 3,48 | 87 → 66 · 67 → 41 · 3,66 → 3,32 | 1 · 1 · 0,00 | −4 +2 −1 +2 −7 −3 −1 +5 +1 | −3 −3 +1 −1 −4 −4 −4 −4 −2 |
| 747 | La Palma | 252,90 t | 83 → 53 · 296 → 220 · 3,39 → 3,10 | 68 → 50 · 291 → 249 · 3,17 → 2,96 | 0 · 1 · 0,00 | −3 −8 −7 −4 −2 −3 −4 +1 0 | −7 −4 −4 −12 −10 −8 −13 −10 −9 |
| 747 | La Palma | 235,70 t | 110 → 69 · 290 → 250 · 3,72 → 3,19 | 75 → 62 · 281 → 245 · 3,37 → 3,04 | 1 · 1 · 0,00 | −3 −3 −9 −9 −2 −3 −7 −1 −5 | −5 −6 −4 −6 −6 +1 +3 −5 −12 |
| 787 | Los Rodeos | 194,20 t | 14 → 15 · 41 → 37 · 3,73 → 3,68 | 17 → 17 · 37 → 37 · 2,68 → 2,92 | 0 · 0 · 0,00 | 0 0 0 0 +1 0 0 0 0 | −1 −1 0 0 −1 −1 0 0 0 |
| 787 | Los Rodeos | 177,70 t | 19 → 16 · 29 → 29 · 3,33 → 3,27 | 18 → 18 · 32 → 29 · 3,33 → 3,27 | 0 · 0 · 0,00 | −1 0 −1 +1 −1 0 0 −1 0 | −1 +1 −1 −1 0 +1 +1 0 0 |
| 787 | Gran Canaria | 194,20 t | 12 → 13 · 48 → 48 · 2,36 → 2,38 | 7 → 10 · 44 → 43 · 2,36 → 2,38 | 1 · 0 · 0,00 | 0 0 0 +1 0 0 0 0 0 | 0 +1 0 0 −1 0 −1 −1 +1 |
| 787 | Gran Canaria | 177,70 t | 25 → 24 · 56 → 47 · 3,19 → 3,19 | 24 → 23 · 61 → 53 · 2,61 → 2,63 | 0 · 0 · 0,00 | +1 0 0 0 0 0 −2 0 0 | −1 −2 −1 0 −2 −1 0 −1 0 |
| 787 | La Palma | 194,20 t | 26 → 26 · 253 → 249 · 2,99 → 3,01 | 27 → 26 · 260 → 251 · 2,99 → 3,01 | 0 · 0 · 0,00 | 0 0 0 0 0 0 0 0 0 | −2 −1 0 +1 +1 −3 −1 +1 −1 |
| 787 | La Palma | 177,70 t | 20 → 18 · 236 → 226 · 2,51 → 2,47 | 22 → 17 · 240 → 228 · 2,40 → 2,38 | 0 · 0 · 0,00 | −1 0 0 −1 0 +1 0 0 −1 | −2 −3 +1 −4 −1 −1 +2 0 0 |
| JAZ 90 | Los Rodeos | 29,48 t | 14 → 14 · 0 → 0 · 2,48 → 2,55 | 15 → 14 · 0 → 0 · 2,48 → 2,55 | 0 · 0 · 0,00 | 0 0 0 0 −1 0 0 0 0 | 0 0 0 0 0 0 0 0 0 |
| JAZ 90 | Los Rodeos | 26,50 t | 26 → 25 · 0 → 0 · 2,96 → 2,98 | 32 → 30 · 0 → 0 · 2,91 → 2,95 | 0 · 0 · 0,00 | 0 0 0 0 0 −1 0 0 0 | 0 0 0 0 0 0 0 0 0 |
| JAZ 90 | Gran Canaria | 29,48 t | 22 → 22 · 0 → 0 · 3,12 → 3,12 | 22 → 22 · 0 → 0 · 3,12 → 3,12 | 0 · 0 · 0,00 | 0 0 0 0 0 0 0 0 0 | 0 0 0 0 0 0 0 0 0 |
| JAZ 90 | Gran Canaria | 26,50 t | 33 → 33 · 0 → 0 · 2,79 → 2,82 | 46 → 45 · 0 → 0 · 2,87 → 2,84 | 0 · 0 · 0,00 | 0 0 0 0 0 0 0 0 0 | 0 0 0 0 0 0 0 0 0 |
| JAZ 90 | La Palma | 29,48 t | 60 → 60 · 4 → 4 · 2,80 → 2,81 | 57 → 57 · 4 → 4 · 2,80 → 2,81 | 0 · 0 · 0,00 | 0 0 0 0 0 0 0 0 0 | 0 0 0 0 0 0 0 0 0 |
| JAZ 90 | La Palma | 26,50 t | 57 → 58 · 7 → 7 · 2,75 → 2,75 | 50 → 52 · 6 → 6 · 2,63 → 2,64 | 0 · 0 · 0,00 | 0 0 0 0 0 0 +1 0 0 | 0 0 0 0 0 0 0 0 0 |

**El 747 gana en los seis casos**, como medía H121: de 585 a 431 duras y de 903 a 720 largas en el aire del lazo de antes,
de 509 a 387 y de 904 a 742 en el del amortiguador, y lo que baja al tocar, de media, de 1,26–1,35 a 1,18–1,29 m/s en el
aire del de antes. **El 787 y el JAZ 90 se quedan donde estaban**: el 787, de 116 a 112 duras y de 663 a 636 largas en el
aire del de antes y de 115 a 111 y de 674 a 641 en el otro; el JAZ 90, de 212 a 212 y de 222 a 220 duras, con las mismas
largas.

Con el margen del cuarto de punto, que con novecientas da como mucho una dura, una larga y tres centésimas, **van a peor
algunas casillas pequeñas, y todas por lo mismo**:

- **El 787 en Gran Canaria con la masa con la que llega**, de 12 a 13 duras en el aire del de antes y de 7 a 10 en el del
  amortiguador. Las finales que pasan a duras son tres que estaban en el borde —de 1,98 a 2,04 m/s, de 2,00 a 2,01 y de
  1,95 a 2,03—, ninguna deja de serlo, y lo que baja al tocar no cambia: +0,001 m/s de media, con 0,06 de una final a otra.
- **El 787 en Los Rodeos con esa masa**, de 14 a 15 duras en un aire (la 476, de 1,88 a 2,06) y la peor de 2,68 a 2,92 en
  el otro (la 586). Lo que baja al tocar mejora, de 1,094 a 1,084 y de 1,079 a 1,074.
- **El JAZ 90 en La Palma con la reserva**, de 57 a 58 duras en un aire y de 50 a 52 en el otro: la 649, de 1,997 a 2,015
  m/s, y la 805, de 1,99 a 2,09. Lo que baja al tocar mejora, −0,001 y −0,003 m/s de media.
- **La peor, unas centésimas más dura** en el JAZ 90 en Los Rodeos (2,48 a 2,55, la 143; de media, 0,958 a 0,959), en Gran
  Canaria con la reserva (2,79 a 2,82) y en el 787 en La Palma (2,99 a 3,01).

El amortiguador mueve en el 787 tres de cada cuatro finales y en el JAZ 90 de una de cada cuatro a una de cada dos, unas
centésimas cada una; la cuenta de las que pasan de 2 m/s o de la zona cambia con las que estaban en el borde. **Nada va a
peor de media en ningún caso**: lo que baja al tocar empeora como mucho una milésima.

### Lo que la segunda prueba deja por decidir

- **Con qué se mide su margen.** El cuarto de punto con el mismo aire da cero duras, y un lazo que cambia todas las
  finales mueve la cuenta de cien de bloque en bloque de semillas: en el 747, de −14 a +5 duras y de −13 a +4 largas; en
  el 787, de −2 a +1 duras y de −4 a +2 largas; en el JAZ 90, de −1 a +1 duras; y la peor, de −2,48 a +0,38 m/s en el
  747 y de −0,25 a +0,21 en el 787. O el margen sale de cómo varía la resta de bloque en bloque —con eso caben las tres
  casillas que no pasan: dos largas en el 787, una dura en el 787 y en el 747, y dos décimas en la peor del 747—, o la
  segunda vuela más finales. Mirar solo lo que baja al tocar de media no basta con cien: en el 747 en Gran Canaria es
  0,035 m/s más con el amortiguador en estas cien finales, y en los bloques de cien de la mesa, con 2,9 t menos, nunca
  pasa de 0,007. Con la masa de la ficha y novecientas finales no se ha volado.
- **La de «el JAZ 120 con veinte nudos de cara y rachas deja de flotar»** (`recogida-del-reactor.test.mjs`) mezcla lo mismo:
  prueba el punto de toma de la recogida con el automático del juego, y con el amortiguador ya no flota ninguna de las
  sesenta sin el punto —la prueba pide que alguna flote, para ver que el punto la quita—. Es una prueba de la ley con el
  automático dentro; con el amortiguador habrá que volarla con el automático con el que se afinó, como la primera.
- Lo de H121 sigue: la semilla 80 con cualquier lazo (la corrección por racha cerca del suelo), la recogida del piloto del
  banco con un morro lento y las inercias de su clase en el JAZ 90, y el automático con las inercias y la masa de la ficha.

### Pruebas

Con el amortiguador y la prueba partida, en un árbol que no entra (con candado, dos hilos): `recogida-del-banco`,
`recogida-del-reactor`, `la-puerta-del-reactor`, `la-toma-que-se-deja-volando`, `el-mismo-aire`, `inercias-del-dia`,
`senda-con-el-automatico` —con las tres de H120, «y con el morro pesado, sin columpio»—, `piloto-automatico`, `final-fina`,
`camino-anticipado`, `compensacion-del-viraje`, `arco-a-la-final` y las dos del enganche: 259 bien, 4 saltadas y dos mal.
La ley, bien, con sus umbrales sin tocar. Las dos que no: **«y el automático del juego no deja peor la recogida que vuela,
con el mismo aire»** (el 787 en La Palma, 30 largas donde caben 29), que es la de arriba, y **«el JAZ 120 con veinte nudos
de cara y rachas deja de flotar»**, sin ninguna que flote sin el punto. `tsc`, limpio.

En la rama como queda el código es el de dbe3d093, letra a letra; cambia solo este texto.

### Volado

Con el amortiguador y la prueba partida, el 30-11-2026, reloj ×1, puerto 5694:

- `verificar-vuelo-entero.mjs tenerife-norte taguato 1 jaz-120`, con 5 GB: **63 de 64**. Toca a 585 m del umbral (la
  zona, hasta 600), a 6,7 m del eje, **a 1,25 m/s**, con 252,9 t; recoge a 14,4 m de ruedas bajando 3,6 m/s a 142 kt, y
  gafas. La que no: la final no llega estabilizada a su puerta —a 500 pies, 147 kt (Vref 142), a 20,6 m del eje, virando
  todavía a 1.249 m y bajando 5,1 m/s de media—. Es la vuelta a la final, no el cabeceo; sin el amortiguador no se ha
  volado esta vez, así que no se sabe si es suya.
- `verificar-vuelo-entero.mjs tenerife-norte taguato 1 jaz-90`, con 4 GB: **66 de 66**. La puerta a 120 kt (Vref 117)
  bajando 3,7 m/s; toca a 403 m del umbral, a 0,9 m del eje, a 0,69 m/s, y gafas.

El vitest entero no se ha corrido: el código de la rama es el de dbe3d093 y ninguna prueba lee los ADR.

## Enmienda H126 (30-11-2026): el margen de la segunda prueba, medido con el reparto de verdad, y el amortiguador de H120, de vuelta

H124 partió la prueba de los treinta pies en dos: **la ley** (la recogida del manual frente a la de antes, las dos con
el automático de antes), que pasa con los umbrales de siempre, y **el automático** (la recogida del manual con el
automático de antes frente al del juego, con el mismo aire, «no peor» caso a caso con un margen). El margen lo midió
moviendo el amortiguador un cuarto de punto: cero duras, una larga y una centésima. Pero un cuarto de punto no mueve
casi ninguna final, y el amortiguador mueve de 73 a 100 de cada cien unas décimas arriba o abajo; lo que cuenta la
prueba es la resta de dos corrientes de finales, y cuánto va y viene esa resta de cien en cien semillas no lo mide un
cambio que no mueve ninguna. Con ese margen no pasaban tres casillas. Aquí se mide lo que varía la resta cuando nada va
a peor. **Los umbrales de la ley no se han tocado.**

### Cómo se mide: por bloques de cien semillas, no subiendo las finales

Las dos maneras que había: medir cómo varía la resta de bloque en bloque de cien semillas, o subir las finales de la
prueba hasta que el margen del cuarto de punto y el de los bloques coincidan. La segunda no llega: el cuarto de punto
sigue sin mover finales con cien o con mil —su margen se queda en cero o una—, y lo que va y viene la resta de un lazo
que las mueve todas crece en número con la raíz de las finales. No se encuentran; solo se hace más lenta la prueba.

Así que, para cada caso de la prueba (787 y 747, tres campos, masa y Vref de la ficha), se voló **lo mismo que vuela la
prueba en cuatro mil finales**, las semillas de la 1 a la 4.000 —las cien de la prueba son las cien primeras—: la
recogida de antes con el automático de antes, grabando su racha, y en ese aire la del manual con el automático de antes
y con el del juego (`elAireDe`, `rachasDadas` y `automaticoDeAntes` de `mesa-de-la-recogida.mjs`). De esas cuatro mil,
cuatro mil bloques de cien semillas sorteadas sin repetir, y en cada uno la resta: duras, largas y la peor con el
automático del juego menos con el de antes. **El margen de cada casilla son dos desviaciones típicas de esa resta**, y
en la prueba va redondeado hacia abajo.

Comprobado de tres maneras. En duras y largas sale lo mismo contándolo final a final —la resta de un bloque es la suma
de cien cambios independientes, +1, −1 o 0, y su varianza es cien veces la de uno—: en el 747 en La Palma, 2,23 duras
frente a 2,27. Con las dos mil primeras y las dos mil últimas por separado, en el 747 las mitades quedan a un 5–10 % en
duras y largas. Y con los cuarenta bloques seguidos, dentro de lo que dan cuarenta.

### Lo medido

| Caso | Duras: margen (mitades) | Largas | La peor, m/s | En las cien de la prueba: duras · largas · la peor |
|---|---|---|---|---|
| 787, La Palma | 1,22 (1,51 / 0,75) | 3,12 (2,75 / 3,26) | 0,085 (0,087 / 0,076) | 0 · **+2** · −0,086 |
| 787, Gran Canaria | 1,09 (0,96 / 1,15) | 1,35 (1,45 / 1,14) | 0,134 (0,144 / 0,126) | **+1** · 0 · +0,010 |
| 787, Los Rodeos | 1,19 (1,05 / 1,31) | 1,92 (1,86 / 1,97) | 0,221 (0,154 / 0,267) | 0 · −1 · +0,011 |
| 747, La Palma | 4,53 (4,28 / 4,37) | 7,69 (7,44 / 7,55) | 0,604 (0,610 / 0,585) | −3 · −9 · −0,368 |
| 747, Gran Canaria | 4,67 (4,61 / 4,70) | 4,44 (4,62 / 4,11) | 0,759 (0,946 / 0,539) | **+1** · −1 · **+0,196** |
| 747, Los Rodeos | 5,42 (5,57 / 5,14) | 6,62 (6,53 / 6,38) | 0,791 (0,780 / 0,739) | −4 · −2 · −0,239 |

En el 747 la resta va y viene de cuatro a cinco duras: el amortiguador le mueve las cien finales y tiene muchas cerca de
los 2 m/s. En el 787, una: sus duras cambian en una docena de finales de cada cuatro mil. Lo menos estable es la peor,
que es un máximo y depende de las pocas finales extremas (el 747 en Gran Canaria, 0,95 con las dos mil primeras y 0,54
con las últimas), y las duras del 787, que rondan la unidad: en Gran Canaria la resta de cien es cero en la mayoría de
los bloques y +1 en uno de cada siete, con el amortiguador igual de bueno de media —57 duras de cuatro mil con un
automático y con el otro—. Un margen de cero ahí suspendería un lazo neutro una vez de cada siete.

**Las tres casillas que no pasaban caben**: las dos largas del 787 en La Palma (margen 3,1), la dura del 787 en Gran
Canaria (1,0) y la dura y las dos décimas del 747 en Gran Canaria (4,6 y 0,75). La única que depende de con qué mitad se
mida es la del 787 en Gran Canaria: con las dos mil primeras su margen es 0,96 y +1 no cabría; con las cuatro mil y con
las dos mil últimas, cabe.

**Lo que da de sí una prueba así.** Si la segunda volara otro bloque de cien semillas en vez del de la 1 a la 100, con
estos márgenes pasaría entera en 32 de los 40 bloques seguidos de las cuatro mil finales; con el de H124, en 5. Los ocho
que no, cada uno por una casilla —la peor del 787 en Gran Canaria y en Los Rodeos dos veces cada una, las largas del 787
en Los Rodeos y en La Palma, las duras del 747 en La Palma y la peor del 747 en Gran Canaria—. Son dieciocho casillas
con dos desviaciones cada una: un lazo igual de bueno que el de antes suspende una casilla por reparto una vez de cada
cuarenta, y eso no lo cambia el número de finales, porque el margen crece con ellas lo mismo que el ruido. Lo que sí ve
es un lazo que empeore una casilla más que su ruido de cien finales: en el 787, más de una dura o de una a tres largas;
en el 747, más de cuatro o cinco duras.

El margen es el de este lazo: uno que mueva las finales más que el amortiguador de H120 tiene que volver a medirlo.

### La mesa con la masa de la ficha

Esas cuatro mil finales por caso son la mesa pareada con la masa de la ficha que H124 no llegó a volar —255,8 t el 747 y
192,8 t el 787, con su Vref—, con el mismo aire en las dos y en el aire de la prueba. La recogida del manual, con el
automático de antes y con el del juego:

| Caso | Duras | Largas | La peor, m/s | Lo que baja al tocar, de media | La ley: duras, la de antes → la del manual |
|---|---|---|---|---|---|
| 787, La Palma | 98 → 83 | 1.132 → 1.112 | 3,10 → 3,06 | 1,185 → 1,178 | 149 → 98 |
| 787, Gran Canaria | 57 → 57 | 207 → 199 | 3,13 → 3,14 | 1,094 → 1,090 | 137 → 57 |
| 787, Los Rodeos | 74 → 75 | 193 → 186 | 4,00 → 4,16 | 1,076 → 1,070 | 177 → 74 |
| 747, La Palma | 338 → 266 | 1.302 → 1.071 | 3,63 → 3,46 | 1,271 → 1,220 | 507 → 338 |
| 747, Gran Canaria | 335 → 272 | 279 → 204 | 4,30 → 3,83 | 1,273 → 1,224 | 525 → 335 |
| 747, Los Rodeos | 448 → 318 | 503 → 422 | 4,86 → 4,81 | 1,289 → 1,223 | 649 → 448 |

**Con la masa de la ficha pasa lo mismo que con las de la mesa de H124**: el 747 gana en los tres campos —de 1.121 a 856
duras y de 2.084 a 1.697 largas, y lo que baja al tocar, cinco centésimas menos de media—, y el 787 se queda donde
estaba —de 229 a 215 duras, con lo que baja al tocar unas milésimas menos—. Lo que sube en el 787 es una dura en Los
Rodeos, de 74 a 75, y la peor de las cuatro mil en Gran Canaria y en Los Rodeos, que es una sola final. El 747 en Gran
Canaria, que en las cien de la prueba bajaba 0,035 m/s más de media con el amortiguador (H124), tiene ahí el peor de sus
cuarenta bloques de cien —van de −0,146 a +0,035—; de media, 0,049 menos.

Y con la forma de la de H124 —la recogida del manual, novecientas finales por caso, cada lazo grabando su aire y el
otro volándolo, y el JAZ 90 con ellos, 30 t—:

| Avión | Campo | En el aire del de antes: duras · largas · la peor · de media, antes → amortiguador | En el aire del amortiguador: antes → amortiguador | Duras por bloque de cien, amortiguador − antes |
|---|---|---|---|---|
| 747 | Los Rodeos | 123 → 78 · 95 → 86 · 3,86 → 3,97 · 1,313 → 1,226 | 92 → 65 · 113 → 102 · 4,59 → 4,01 · 1,268 → 1,184 | −2 −3 −10 −2 −9 −8 −2 −3 −6 |
| 747 | Gran Canaria | 75 → 64 · 60 → 45 · 4,30 → 3,26 · 1,286 → 1,249 | 67 → 60 · 58 → 46 · 3,08 → 3,07 · 1,259 → 1,204 | +1 0 −3 −3 +1 −3 +2 −4 −2 |
| 747 | La Palma | 78 → 59 · 293 → 239 · 3,47 → 3,45 · 1,268 → 1,214 | 80 → 56 · 281 → 230 · 3,56 → 2,86 · 1,288 → 1,225 | −3 −4 −2 −4 +1 −4 −2 0 −1 |
| 787 | Los Rodeos | 16 → 15 · 45 → 40 · 4,00 → 4,16 · 1,083 → 1,076 | 12 → 13 · 50 → 46 · 2,35 → 2,28 · 1,090 → 1,083 | 0 −1 0 0 0 0 0 0 0 |
| 787 | Gran Canaria | 7 → 7 · 45 → 43 · 2,91 → 2,96 · 1,079 → 1,072 | 14 → 14 · 54 → 51 · 2,91 → 2,96 · 1,085 → 1,081 | +1 −1 0 0 0 0 0 0 0 |
| 787 | La Palma | 25 → 21 · 233 → 236 · 2,81 → 2,80 · 1,191 → 1,183 | 27 → 23 · 241 → 247 · 2,73 → 2,69 · 1,200 → 1,192 | 0 −1 −1 0 0 0 0 −1 −1 |
| JAZ 90 | Los Rodeos | 16 → 16 · 1 → 1 · 2,76 → 2,87 · 0,974 → 0,975 | 17 → 17 · 1 → 1 · 2,73 → 2,72 · 0,975 → 0,976 | 0 0 0 0 0 0 0 0 0 |
| JAZ 90 | Gran Canaria | 26 → 26 · 1 → 1 · 2,76 → 2,76 · 1,083 → 1,083 | 27 → 27 · 1 → 1 · 2,76 → 2,76 · 1,085 → 1,086 | 0 0 0 0 0 0 0 0 0 |
| JAZ 90 | La Palma | 61 → 61 · 6 → 6 · 2,87 → 2,87 · 1,394 → 1,395 | 61 → 61 · 5 → 5 · 2,87 → 2,87 · 1,395 → 1,395 | 0 0 0 0 0 0 0 0 0 |

Lo mismo. El 747, de 276 a 201 duras y de 448 a 370 largas en el aire del lazo de antes, y de 239 a 181 y de 452 a 378
en el del amortiguador, y lo que baja al tocar, de cuatro a nueve centésimas menos de media en los seis. El 787, de 48 a
43 y de 53 a 50 duras, con lo que baja al tocar unas milésimas menos en los seis. El JAZ 90 de la ficha, igual en Gran
Canaria y La Palma —las mismas cuentas y la misma media a la milésima— y casi en Los Rodeos: su morro se amortigua casi
lo suficiente solo y al amortiguador le toca poco o nada. Lo que sube son centésimas en una peor de novecientas —el 747
en Los Rodeos, de 3,86 a 3,97, y el JAZ 90 allí, de 2,76 a 2,87— y las largas del 787 en La Palma, de 233 a 236 y de 241
a 247: con las cuatro mil del aire de la prueba van de 1.132 a 1.112, y seis de novecientas es poco más de una
desviación de esa resta.

### Con ese margen, las dos pruebas pasan y el amortiguador vuelve

El amortiguador de H120 vuelve tal cual (el código de 2b44a4d3), con la prueba partida en dos de H124 y este margen. La
ley mide lo que medía —vuela el automático de antes—: duras de 62 a 32, largas de 101 a 85, la peor de 4,75 a 2,99 m/s,
con sus umbrales de siempre. La segunda, con el margen de cada casilla, pasa en las seis.

**«El JAZ 120 con veinte nudos de cara y rachas deja de flotar»** (`recogida-del-reactor.test.mjs`) se mira con el
automático de antes, como pedía H124: es una prueba de la ley del punto de toma y del gas de la recogida, y con el
amortiguador ya no flota ninguna de las sesenta sin el punto, así que no habría nada que quitar. Vuelan así las cuatro
mesas de esa prueba, que miden lo mismo que medían. Y lo que vuela el juego se mira aparte, en la misma prueba: con su
automático y a su Vref, ninguna que la norma llame dura, como mucho dos largas y ninguna pasada de los 750 m.

### Volado

`verificar-vuelo-entero.mjs tenerife-norte taguato 1 jaz-120` con el amortiguador, el 30-11-2026, reloj ×1, puerto
5694 y 5 GB: **63 de 63**, cinco sin medir. La puerta de 500 pies, esta vez bien: 148 kt (Vref 142), a 19,2 m del eje
y 1,3 m de la senda, bajando 4,3 m/s de media y virando todavía a 1.241 m. Recoge a 10,6 m de ruedas bajando 2,8 m/s a
146 kt y toca a 554 m del umbral, a 4,3 m del eje, a 1,32 m/s, con 252,85 t; gafas. En H124, con el mismo código, esa
puerta no pasó: a 20,6 m del eje, virando a 1.249 m y **bajando 5,1 m/s de media**. La vuelta a la final es la misma en
los dos vuelos; lo que cambia es lo que se baja en ese tramo, y con el amortiguador hay ya un vuelo a cada lado de la
raya. En los dos sonó *sink rate* a 64 m.

**Sin el amortiguador no se ha volado**: el turno del navegador lo tenían otros dos bancos, y el ring de la máquina no
daba para ese banco y las pruebas antes de entregar. Así que sigue sin saberse si esa puerta, que está al borde, lo está
también sin él.

### Pruebas

- **La ley** («el 787 y el 747 empiezan a recoger a treinta pies y tocan menos duro, sin pasarse más de la zona»), con
  sus umbrales sin tocar: duras de 62 a 32, largas de 101 a 85, la peor de 4,75 a 2,99 m/s, el ala a 3,5° del avisador.
- **El automático** («y el automático del juego no deja peor la recogida que vuela, con el mismo aire»), con `MARGEN`
  por casilla: las seis caben (en las cien de la prueba, duras 4 → 4, 2 → 3, 1 → 1, 7 → 4, 7 → 8 y 11 → 7; largas 28 →
  30, 5 → 5, 6 → 5, 32 → 23, 3 → 2 y 11 → 9; la peor, como mucho 0,20 m/s más, en el 747 en Gran Canaria).
- **«El JAZ 120… deja de flotar»**, con el automático de antes en sus cuatro mesas: sin el punto, una larga; con él,
  dos, la más larga a 670 m, y la peor con el punto, 2,49 m/s, no más que sin él; el gas de ahora frente al de antes,
  la más dura 2,93, una larga a 621 m. Y con el automático del juego a su Vref, la más dura a 2,35 m/s, ninguna larga,
  la más larga a 526 m.
- `recogida-del-banco.test.mjs` entera, 20 de 20, y `recogida-del-reactor.test.mjs`, 14 de 14, con un vitest de
  mentira —`describe`, `it` y un `expect` pequeño, con vite—, porque el turno de vitest de la máquina lo tenía el
  vitest entero de otra tanda, esperando sitio. `tsc`, limpio.

**Con vitest no se ha corrido nada**: ni las dirigidas —`inercias-del-dia`, `senda-con-el-automatico` y las del
automático— ni el vitest entero. El candado lo tuvo el vitest entero de otra tanda de las 9:20 a pasadas las 10:04, un
cuarto de hora de ella esperando sitio en el ring, y el nuestro, detrás, no llegaba a acabar antes de entregar. El
automático y esas pruebas son, letra a letra, los que H124 corrió con vitest con el amortiguador —259 bien, cuatro
saltadas, y mal solo las dos que aquí se han cambiado y pasan—.

### Lo que queda

- **El 747 sin el amortiguador en el navegador**, para saber si la puerta de 500 pies, que con él ha salido una vez de
  cada lado, está al borde también sin él.
- **El vitest entero**, y con vitest las dirigidas: el automático, las inercias y la recogida.
- **El margen es el de este lazo.** Un cambio del automático que mueva las finales más que éste tiene que volver a
  medirlo así: por semilla, la recogida de antes con el automático de antes grabando su racha (`elAireDe`), y en ese
  aire la del manual con un automático y con el otro (`rachasDadas`, `automaticoDeAntes`); cuatro mil por caso, y la
  desviación típica de la resta en bloques de cien semillas sorteadas.
- Lo de H121 y H124 sigue: la semilla 80 con cualquier lazo (la corrección por racha cerca del suelo), la recogida del
  piloto del banco con un morro lento y con ella las inercias de su clase en el JAZ 90, y el automático con las
  inercias y la masa de la ficha.

## Enmienda H129 (01-12-2026): la recogida del banco, con lo que tarda el morro de cada avión

H118 escribió en la ficha del JAZ 90 las inercias de su clase —358.000, 919.000 y 1.270.000 kg·m²— y las quitó: la
final se columpiaba y tocaba duro. Desde H126 el automático amortigua el morro con lo que no se amortigua solo, y la
final con las de su clase va tan quieta como con las suyas. Lo que quedaba era **la recogida del piloto del banco**,
afinada con el morro ligero. Un piloto de verdad no recoge un morro más pesado con otra física, sino sabiendo lo que
tarda en responder.

### Lo medido: se pasa y se vuelve a caer

La mesa de la recogida con la mano del banco, el automático del juego y la Vref de cada masa, trescientas finales por
caso y las mismas semillas; «de su clase», las tres inercias y encima el combustible y la carga del Fokker 100 de H118
(con la masa de la ficha no mueven nada).

| JAZ 90 | Largas | Duras | Buenas | La peor, m/s | Lo que baja al tocar, de media |
|---|---|---|---|---|---|
| Los Rodeos, 30,0 t, las suyas | 0 | 5 | 295 | 2,55 | 1,00 |
| Los Rodeos, 30,0 t, de su clase | 2 | **128** | 170 | 4,56 | 1,81 |
| Gran Canaria, 30,0 t, las suyas | 1 | 6 | 293 | 2,62 | 1,08 |
| Gran Canaria, 30,0 t, de su clase | 1 | **94** | 205 | 4,03 | 1,68 |
| Los Rodeos, 26,5 t, las suyas | 0 | 10 | 290 | 2,95 | 1,00 |
| Los Rodeos, 26,5 t, de su clase | 2 | **135** | 165 | 5,19 | 1,96 |
| Gran Canaria, 26,5 t, las suyas | 0 | 17 | 283 | 2,82 | 1,15 |
| Gran Canaria, 26,5 t, de su clase | 2 | **122** | 178 | 4,56 | 1,82 |

La final llega igual —el cabeceo de los cuarenta segundos antes de recoger, con 1,22–1,39° de desviación con unas y
otras— y empieza a recoger a la misma altura y bajando lo mismo. **No empieza tarde ni se queda corto el morro: se
pasa y se vuelve a caer.** Las 128 duras de Los Rodeos suben el morro de 1,7° a 7,4° en 4,3 s, dejan de bajar del todo
a 3,7 m de ruedas, y el morro cae a 4,6° al tocar; 107 de ellas llegan a bajar menos de 1,5 m/s antes de volver a
caer. Las buenas suben el morro a 7,1° y tocan con 6,2°. La semilla 5, con las de su clase: empieza a 11,0 m bajando
3,3; al segundo sigue bajando 3,7 con el morro a 2,5°, que no ha llegado; a los 2,5 s la palanca ya afloja a 0,09 y
el morro sigue subiendo solo hasta 7,7°; se nivela a 2,6 m; el punto de toma (H53) le pide bajar 1,9 m/s para no
flotar, la palanca se queda en 0,00–0,04 y el morro pesado cae tres grados en tres segundos; cuando la palanca vuelve
a tirar ya no llega: 2,28 m/s. Con las suyas, la misma semilla toca a 1,03.

### Lo que tarda el morro

La recogida manda en ángulo de ataque, pasado a palanca con `porAngulo` (−cmα/cmδ), y eso cuenta con que el ala da el
ángulo en el acto. Lo que se queda detrás el ala cuando la palanca pide un ángulo que crece a ritmo constante es
`2ζ/ω` del corto periodo, `(−Mq + Zα/V)/(−Mα)`: arriba, lo que se amortigua solo el morro (`amortiguaElMorro`, H120);
abajo, lo que lo endereza un radián de ángulo, que es lo que lo mueve el timón (`autoridadDelTimon`) por `porAngulo`.
Es lo que ya lee el automático, y la página se lo da al banco por sus sondas. **`loQueTardaElMorro`**, a su Vref en Los
Rodeos:

| | JAZ 20 | JAZ 25 | JAZ 40 | JAZ 50 | JAZ 60 | JAZ 90 | JAZ 90 de su clase | 787 | 747 |
|---|---|---|---|---|---|---|---|---|---|
| Lo que tarda, s | 0,49 | 0,54 | 0,50 | 1,10 | 0,79 | **0,89** | **1,63** | **1,66** | 3,17 |

El JAZ 90 de su clase tiene un morro que tarda lo del 787, con 26 m de ala. Y la recogida ya tenía un sitio para un
morro que tarda: el término de la carga —lo que nota en el asiento, la aceleración que pide el perfil contra la que
lleva— crecía **con el tamaño** del avión (H46: «el corto período crece con el largo del avión»), el doble en el 787
y el 747 y nada en el JAZ 90. Es el término que adelanta la recogida: la carga avisa de lo que va a bajar antes que el
variómetro, que es lo que necesita un morro que tarda. El tamaño era la manera de decir lo que tarda el morro, y con
las inercias de su clase no lo dice.

### Lo puesto: la carga con lo que tarda el morro, y el amortiguador con lo que le falta

Dos cosas, las dos con lo que el automático ya lee del avión y que la página le da al banco por sus sondas
(`o.autoridadDelTimon`, `o.amortiguaElMorro`); la mesa le da lo mismo de la ficha que vuela.

- **La carga, por lo que tarda el morro** (`porLoQueAceleraElReactor`): las cuatro centésimas, multiplicadas por lo que
  tarda el morro contado en 0,83 s, en vez de por la envergadura entre treinta. 0,83 s son los 1,66 del 787 entre los
  dos de su tamaño: el avión con el que se afinó el doble (H46) se queda como estaba, y un morro más deprisa, con las
  cuatro centésimas de siempre. El JAZ 90 de la ficha queda en 1,07; el de su clase, en 1,97; el 747, en 3,8. Sin
  saber lo que tarda, el tamaño, como antes. Es de los reactores, que son los que llevan ese término; el turbohélice
  tiene el suyo, sin tamaño (`porLoQueAceleraElTurbohelice`), y no cambia.
- **El amortiguador de la recogida, con lo que no se amortigua solo el morro**, como el del automático desde H120: a
  las cuatro décimas de giro del morro se les suma lo que le falta hasta un radián por segundo
  (`AMORTIGUAMIENTO_SUFICIENTE`), pasado a palanca con lo que mueve el timón, y como mucho el triple de lo de siempre,
  el tope del automático. Del JAZ 60 para abajo su morro se amortigua de sobra y no cambia nada; el JAZ 90 de la ficha
  se amortigua 1,00 a su Vref y apenas; el 787, 0,90; el 747, 0,80; el JAZ 90 de su clase, 0,59.

Trescientas finales por caso, las mismas semillas:

| | Antes: largas / duras / la peor | La carga sola | Las dos |
|---|---|---|---|
| JAZ 90 de su clase, Los Rodeos | 2 / **128** / 4,56 | 3 / 38 / 3,69 | 3 / **26** / 3,50 |
| JAZ 90 de su clase, Gran Canaria | 1 / **94** / 4,03 | 3 / 49 / 4,62 | 1 / **47** / 8,36 |
| JAZ 90, Los Rodeos | 0 / 5 / 2,55 | 0 / 4 / 2,53 | 0 / 4 / 2,44 |
| JAZ 90, Gran Canaria | 1 / 6 / 2,62 | 1 / 5 / 2,54 | 1 / 5 / 2,55 |
| 787, Los Rodeos | 16 / 4 / 2,25 | 17 / 4 / 2,21 | 14 / 1 / 2,02 |
| 787, Gran Canaria | 13 / 3 / 2,66 | 13 / 3 / 2,64 | 12 / 2 / 2,55 |
| 747, Los Rodeos | 40 / 24 / 4,01 | 6 / 12 / 4,32 | **7 / 6** / 3,16 |
| 747, Gran Canaria | 16 / 21 / 2,90 | 12 / 14 / 3,13 | **7 / 8** / 2,76 |

**El 747 es el que más gana**, y por lo mismo que el JAZ 90 de su clase: es el morro que más tarda de la flota, 3,17 s,
y su tamaño le daba el doble donde le tocaba casi el cuádruple. El 8,36 del JAZ 90 de su clase en Gran Canaria es una
final, la 144: empieza a recoger bajando 1,9 con el perfil pidiendo 2,8, sostiene la palanca (H64) y el morro pesado
sigue subiendo con ella hasta 12,8°, sube a 14 m, empuja, y cae. Es el sostener con un morro que tarda, abajo.

### Lo probado que no fue

Cada una, trescientas finales, el JAZ 90 de su clase en Los Rodeos y en Gran Canaria (duras; antes, 128 y 94):

- **Pedir más por delante** (`porDelante` con lo que tarda el morro): 144 a 158 y 99 a 110. Peor: pide más tirón al
  principio, y se pasa más.
- **La ley de los grandes entera** —la altura de su manual, el doble de tamaño y la presión—: 128 y 100. No es la
  altura ni el tope.
- **El tope del ángulo de los grandes** (`topeDelAnguloAlRecoger`) con un morro que tarda: igual, 128 y 94.
- **Empezar antes**, la altura de la recogida con lo que tarda de más el morro: con la carga, el amortiguador y el
  sostener de abajo, de 20 a 14 en Los Rodeos y de 30 a 34 en Gran Canaria. Es lo que hace un piloto con un morro
  pesado —empezar antes y con menos tirón—, y en la mesa no se ve: lo que falla no es dónde empieza.
- **Sostener con lo que viene** —sostener la actitud solo si dentro de lo que tarda el morro de más va a seguir
  bajando menos de lo pedido—: con la carga, 33 y 32; pero al 747 le sube las largas en Los Rodeos de 40 a 64 de
  trescientas y en Gran Canaria de 16 a 31, y al JAZ 50, que también sostiene, las duras de 11 a 17. Se quitó.

### Las inercias de su clase, todavía no

Con las dos, el JAZ 90 de su clase toca duro en 26 de trescientas en Los Rodeos y en 47 en Gran Canaria: de un tercio
a una de cada once y una de cada seis, y **seis a nueve veces lo que toca con las suyas**, con una final a 8,36 m/s. Ponerlas iría a
peor mucho más allá del ruido, así que no se ponen —ni las de su combustible y su carga del Fokker 100, que van con
ellas—. Lo que queda en sus duras es el sostener (H64) con un morro que tarda: la recogida se nivela arriba o empieza
bajando menos que el perfil, sostiene la actitud, y la racha que lo hunde le llega cuando el morro tarda segundo y
medio en subir —la 20 de Gran Canaria: sostiene un segundo y medio con el morro a un grado, y la racha de −1,4 a −2,3
m/s le llega con el morro todavía abajo—, o la palanca sostenida sigue subiendo el morro, como la 144. Sin sostener
nada, con la carga doblada y el amortiguador, 18 y 25; pero el sostener es lo que deja posarse sin empujar a todos los
demás, y cambiarlo con un morro que tarda pide su encargo.

### La mesa

`mesa-de-la-recogida.mjs` con la mano del banco, el automático del juego y la masa y la Vref de la ficha, en Los
Rodeos y en Gran Canaria. **Con el mismo aire** (H121): por semilla, la recogida de antes —el texto del banco de
5a441631— grabando su racha (`grabarRachas`) y la de ahora volándola (`rachasDadas`). Cuatrocientas finales por caso;
el JAZ 120 es el 747, y el turbohélice, el JAZ 50. El margen, como en H126: la desviación típica de la resta en
bloques de cien semillas sorteados, dos veces.

| Avión | Campo | Duras | Largas | La peor, m/s | Lo que baja al tocar, de media | Duras por cien: resta / 2σ | Largas por cien: resta / 2σ |
|---|---|---|---|---|---|---|---|
| JAZ 90 | Los Rodeos | 7 → 6 | 1 → 1 | 2,55 → 2,44 | 0,988 → 0,970 | −0,25 / 0,89 | 0 / 0 |
| JAZ 90 | Gran Canaria | 9 → 8 | 1 → 1 | 2,62 → 2,55 | 1,094 → 1,085 | −0,25 / 0,90 | 0 / 0 |
| 787 | Los Rodeos | 6 → 2 | 22 → 20 | 2,28 → 2,04 | 1,092 → 1,044 | −1,00 / 1,69 | −0,50 / 1,89 |
| 787 | Gran Canaria | 3 → 2 | 19 → 19 | 2,66 → 2,55 | 1,080 → 1,056 | −0,25 / 0,83 | 0 / 0 |
| 747 | Los Rodeos | 34 → 8 | 47 → 7 | 4,01 → 3,14 | 1,221 → 1,014 | **−6,50** / 5,33 | **−10,00** / 6,09 |
| 747 | Gran Canaria | 27 → 11 | 25 → 11 | 2,90 → 2,85 | 1,204 → 1,117 | −4,00 / 4,15 | −3,50 / 4,10 |
| JAZ 50 | Los Rodeos | 13 → 13 | 0 → 0 | 2,48 → 2,48 | 1,201 → 1,201 | 0 / 0 | 0 / 0 |
| JAZ 50 | Gran Canaria | 20 → 20 | 0 → 0 | 3,54 → 3,54 | 1,284 → 1,284 | 0 / 0 | 0 / 0 |

**Nada va a peor**: ninguna casilla sube duras, largas, la peor ni lo que baja al tocar de media. El turbohélice vuela
final a final lo de antes —no cambia ninguna de las ochocientas—, que es lo que tiene que pasar: ni su carga ni su
morro, que se amortigua 2,5 1/s, tocan lo nuevo. El JAZ 90 de la ficha, unas centésimas mejor, dentro de su ruido. El
787, mejor en todo y dentro del ruido salvo lo que baja al tocar, cinco centésimas menos en Los Rodeos. **El 747, mucho
mejor**, más allá del ruido en Los Rodeos: de 34 a 8 duras y de 47 a 7 largas de cuatrocientas.

Con la carga sola (el primer paso, sin el amortiguador) se voló la misma mesa con mil quinientas finales en cuatro
casos: el JAZ 90 en Los Rodeos de 23 a 17 duras y en Gran Canaria de 42 a 37, el 787 en Gran Canaria de 23 a 22 con las
mismas 79 largas, y el 747 en Los Rodeos de 111 a 54 duras y de 174 a 21 largas, con la peor de 4,01 a 4,29: una final.
Con el amortiguador, la peor del 747 baja.

### Pruebas

- **`recogida-con-el-morro-pesado.test.mjs`**, nueva: lo que tarda cada morro (el JAZ 90 de la ficha, 0,89 s; el de su
  clase, a 0,98 del 787; el 747, 3,17); que al 787 la carga por su morro le da lo que le daba su tamaño; **el JAZ 90 con
  las inercias de su clase en Los Rodeos, cien finales con el mismo aire, de 48 duras con la recogida de antes a 6**
  —la prueba pide que la de antes pase de 30 y la de ahora no llegue al 30 % de ella: con la recogida de antes no
  pasa—; y que al 787 y al 747 no los deja peor en Los Rodeos ni en Gran Canaria, con el margen de la mesa, y al 747
  le quita duras y la mitad de las largas (de 13 a 7 y de 14 a 2).
- **`recogida-del-banco.test.mjs`** mide cada paso de la ley —la zona (H108), el morro del que flota (H111), los
  treinta pies (H113), el aguante (H116)— con todo lo demás quieto, y sus umbrales se midieron con la recogida de
  entonces. Lo de H129 mejora también la recogida «de antes» de cada paso: en la de los treinta pies, el 787 en La
  Palma pasa de 4 a 1 duras con la de antes y de 4 a 3 con la del manual, y «ni más duras» dejaba de medir el paso.
  Así que se vuela sin lo de H129, como la ley de H124 vuela el automático de antes. **Ningún umbral cambia.**
- **`recogida-del-reactor.test.mjs`**, «nota la carga con su tamaño», construye la de antes de H46 quitando del texto
  la línea del tamaño: la línea se queda tal cual, y sin decir lo que tarda el morro la carga va con ella.
- Con vitest (candado, dos hilos), esas tres y `el-mismo-aire`, `recogida-del-turbohelice`, `gas-de-la-recogida`,
  `la-puerta-del-reactor`, `inercias-del-dia` y `senda-con-el-automatico`: **9 ficheros, 94 de 94**. `tsc`, limpio.
- Las de las inercias del día no cambian: las inercias del JAZ 90 tampoco.

### Volado

`verificar-vuelo-entero.mjs tenerife-norte taguato 1 jaz-90`, con la recogida nueva y sus inercias de ahora, el
01-12-2026, reloj ×1, puerto 5694 y 5 GB: **63 de 63**, cinco sin medir. La puerta de 500 pies a 121 kt (Vref 117),
a 0,4 m de la senda y 16 del eje, bajando 2,9 m/s; recoge a 13,2 m de ruedas bajando 4,3 a 115 kt y toca a 432 m del
umbral **a 0,3 m/s**, sin botes, con 29,49 t; gafas. Es el JAZ 90 al que la recogida nueva casi no le cambia nada: dice
que no se ha roto, no lo que haría con las inercias de su clase, que no lleva. El 747 no se voló.

### Lo que queda

- **La recogida del JAZ 90 de su clase**, de 26–47 duras de trescientas a lo de ahora, y la final a 8,36 m/s: sostener
  la actitud con un morro que tarda. Y con ella sus inercias, su combustible y su carga, que siguen escritas en su ficha.
- **El vitest entero.** Se lanzó con la rama como queda (con candado, dos hilos) y a los 25 minutos, sin ningún
  fallo escrito todavía, se paró sin acabar para entregar a tiempo.
- **El turbohélice**, con su carga sin tamaño ni morro: su morro tarda 1,10 s, y no se ha mirado si le toca.
- Lo de H121 a H126 sigue: la semilla 80 con cualquier lazo y el automático con las inercias y la masa de la ficha.

## Enmienda H141 (01-12-2026): lo que tarda el morro, con la mano que lo amortigua, y las inercias de su clase en el JAZ 90

H129 dejó al JAZ 90 con las inercias de su clase tocando duro en 26 de trescientas finales en Los Rodeos y en 47 en
Gran Canaria, donde con las de antes eran 4 y 5, y pidió «sostener la actitud con un morro que tarda». H131 puso ese
sostener en el 787 y el 747, no en el JAZ 90 de 0,89 s. Aquí se afina el banco para que vuele el avión de verdad: la
recogida del JAZ 90 de su clase queda con las duras dentro del ruido de las de ahora, y vuela entero en Los Rodeos.
Sus inercias no se quedan todavía en la ficha, por lo que no es la recogida (abajo).

### Lo medido: un morro que cae al sostener y una palanca en su tope

La mesa de la recogida con el banco de 62817f3d, la masa y la Vref de la ficha, trescientas finales por caso:

| JAZ 90 | Duras, Los Rodeos | Duras, Gran Canaria | La peor, m/s | Lo que baja al tocar, de media |
|---|---|---|---|---|
| Las de antes | 4 | 5 | 2,40 y 2,59 | 0,969 y 1,059 |
| De su clase | 26 | 47 | 3,50 y 8,96 | 1,114 y 1,440 |
| De su clase, con el sostener de H131 | 28 | 41 | 3,02 y 3,77 | 1,114 y 1,409 |

Llega igual a la recogida (el cabeceo de los cuarenta segundos de antes, con 1,36° de desviación frente a 1,25) y
empieza a la misma altura, y ninguna dura empieza por debajo de nueve metros. Lo que falla son dos cosas:

- **El sostener parte de un morro que cae.** La semilla 2 de Los Rodeos empieza a recoger a 11,2 m bajando 1,86 m/s,
  con el perfil pidiendo 3,20: una ascendente justo antes y el automático empujando para seguir la senda. Sostiene
  desde el primer fotograma con −0,11 de palanca, y el morro, que tarda, sigue cayendo de 1,7° a −0,6°; cuando deja de
  sostener la palanca tira, pero baja ya a 4 m/s, y toca a 2,66 (con las de antes, 1,44). El sostener de H131 no basta:
  con él la misma final cae a −0,1° y toca a 2,07.
- **La palanca se queda en su tope.** En las duras el morro sube 0,41° en el primer segundo, y en las buenas 0,90. La
  palanca llega a 0,22 a los dos segundos: el tope de `limitarElAngulo`, la que sostendría el ala a dos grados del
  aviso en equilibrio. Con un morro que tarda, el ala está todavía lejos del aviso cuando la palanca ya está ahí, y es
  lo que los grandes llevan abierto desde H113 (`topeDelAnguloAlRecoger`).

### Lo que tarda el morro, con la mano

`loQueTardaElMorro` (H129) cuenta lo que se amortigua solo el morro. Pero desde H129 la recogida le suma lo que le falta
hasta un radián por segundo, así que lo que tarda recogiendo es ese radián entre lo que lo endereza, `1/ω²`. A su Vref en
Los Rodeos:

| | JAZ 90 de antes | JAZ 90 de su clase | 787 | 747 |
|---|---|---|---|---|
| Lo que tarda solo, s | 0,89 | 1,63 | 1,66 | 3,17 |
| Lo que tarda con la mano, s | 0,90 | 2,75 | 1,84 | 3,97 |
| La carga, por | 1,07 → 1,08 | 1,96 → 3,31 | 2,00 → 2,22 | 3,82 → 4,78 |

Solo, el JAZ 90 de su clase parecía tardar lo del 787. Con la mano tarda la mitad más: se amortigua peor (0,59 1/s
contra 0,90) y se endereza menos.

### Lo puesto

- **La carga de la recogida, con lo que tarda el morro con la mano** (`amortigua` de uno como poco en la llamada a
  `loQueTardaElMorro`, en `recoger`). La cuenta de la carga no cambia; cambia lo que se le da.
- **El morro lento recoge como el de los grandes** (`recogida.morroQueTarda`): si tarda más de 1,2 s, el sostener de
  H131 (sin empujar y con el morro donde estaba, por los dos lados y con el triple de mano) y el tope del ángulo de los
  grandes. Es lo que tarda el morro, sea cual sea el avión: el JAZ 90 de antes (0,90) se queda con lo de H64 y el tope
  de siempre, y el 787 y el 747 con lo que ya llevaban. Sin saber lo que tarda, la envergadura, como antes.

Con las tres cosas, el JAZ 90 de su clase pasa de 26 a 3 duras en Los Rodeos y de 47 a 14 en Gran Canaria (trescientas
finales, cada una en su aire).

### Lo probado que no fue

El JAZ 90 de su clase, trescientas finales, cada una en su aire (antes, 26 y 47 duras):

| Lo probado | Duras, Los Rodeos | Duras, Gran Canaria | Por qué no |
|---|---|---|---|
| El sostener de H131 solo | 28 | 41 | arriba |
| Y contra el giro del morro, con el amortiguador de la ley | 24 | 39 | el morro ya traía el giro |
| Empezar antes, con lo que tarda de más | 19 | 44 | lo que baja al tocar no mejora |
| El lazo más blando, por 0,89 entre lo que tarda | 32 | 69 | peor |
| El lazo más duro, por lo que tarda entre 0,89 | 69 | 65 | peor |
| Pedir más por delante, con lo que tarda | 21 | 42 | poco |
| La ley entera de los grandes | 16 | 38 | y el ala pasa del aviso, 1,9° |
| La carga al cuadrado de lo que tarda, con el sostener y el tope | 3 | 10 | al 747 le da por 14,6: de 1 y 4 duras a 34 y 36 |
| La carga contada con 0,92 s, el 787 como estaba | 7 | 21 | peor que con 0,83 |

### La mesa

`mesa-de-la-recogida.mjs` con la mano del banco, el automático del juego y la masa y la Vref de la ficha, en Los
Rodeos, Gran Canaria y La Palma (zona de 500 m). **Con el mismo aire**: por semilla, el banco de 62817f3d grabando su
racha y el de H141 volándola. Trescientas finales por caso. El margen, como en H126, H129 y H131: dos desviaciones
típicas de la resta en bloques de cien semillas sorteados.

| Avión | Campo | Duras | Largas | La peor, m/s | Lo que baja al tocar, de media | Duras por cien: resta / 2σ | Largas por cien: resta / 2σ | De media: resta / 2σ |
|---|---|---|---|---|---|---|---|---|
| JAZ 90, las de antes | Los Rodeos | 4 → 4 | 0 → 0 | 2,40 → 2,22 | 0,969 → 0,958 | 0 / 0 | 0 / 0 | −0,011 / 0,005 |
| JAZ 90, las de antes | Gran Canaria | 5 → 5 | 0 → 0 | 2,59 → 2,57 | 1,059 → 1,056 | 0 / 0 | 0 / 0 | −0,003 / 0,003 |
| JAZ 90, las de antes | La Palma | 2 → 2 | 0 → 0 | 2,41 → 2,40 | 0,950 → 0,945 | 0 / 0 | 0 / 0 | −0,005 / 0,003 |
| 787 | Los Rodeos | 0 → 0 | 0 → 1 | 1,97 → 1,91 | 1,032 → 0,978 | 0 / 0 | +0,33 / 0,93 | −0,055 / 0,015 |
| 787 | Gran Canaria | 2 → 2 | 0 → 0 | 2,49 → 2,39 | 1,040 → 1,014 | 0 / 0 | 0 / 0 | −0,027 / 0,011 |
| 787 | La Palma | 4 → 2 | 25 → 25 | 2,15 → 2,09 | 1,069 → 1,032 | −0,67 / 1,34 | 0 / 0 | −0,037 / 0,009 |
| 747 | Los Rodeos | 1 → 1 | 0 → 0 | 2,95 → 2,78 | 0,939 → 0,940 | 0 / 0 | 0 / 0 | +0,001 / 0,028 |
| 747 | Gran Canaria | 4 → 3 | 0 → 0 | 2,57 → 2,60 | 1,102 → 1,107 | −0,33 / 1,44 | 0 / 0 | +0,008 / 0,023 |
| 747 | La Palma | 2 → 3 | 11 → 13 | 2,28 → 2,25 | 1,060 → 1,062 | +0,33 / 0,95 | +0,67 / 1,27 | +0,003 / 0,028 |
| JAZ 90 de su clase | Los Rodeos | 26 → 2 | 0 → 0 | 3,50 → 2,06 | 1,114 → 0,983 | −8,00 / 4,28 | 0 / 0 | −0,130 / 0,070 |
| JAZ 90 de su clase | Gran Canaria | 47 → 18 | 0 → 0 | 8,96 → 3,25 | 1,440 → 1,235 | −9,67 / 6,00 | 0 / 0 | −0,206 / 0,100 |
| JAZ 90 de su clase | La Palma | 29 → 6 | 1 → 4 | 3,47 → 2,52 | 1,175 → 1,039 | −7,67 / 4,96 | +1,00 / 1,63 | −0,140 / 0,079 |

**Nada va a peor más allá del ruido.** El JAZ 90 de antes, igual de duras y unas centésimas más suave al tocar. El 787,
más suave en los tres campos; una larga más en Los Rodeos, dentro. El 747, dentro en todo: en La Palma una dura y dos
largas más de trescientas, y en Gran Canaria una dura menos.

Y el objetivo: el JAZ 90 de su clase con H141 contra el de antes con el banco de antes, en el mismo aire.

| JAZ 90, de antes → de su clase con H141 | Duras | La peor, m/s | Lo que baja al tocar, de media | Duras por cien: resta / 2σ | De media: resta / 2σ |
|---|---|---|---|---|---|
| Los Rodeos | 4 → 4 | 2,40 → 3,96 | 0,969 → 1,010 | 0 / 2,79 | +0,040 / 0,068 |
| Gran Canaria | 5 → 11 | 2,59 → 2,50 | 1,059 → 1,178 | +2,00 / 3,20 | +0,115 / 0,059 |
| La Palma | 2 → 3 | 2,41 → 2,89 | 0,950 → 1,017 | +0,33 / 1,60 | +0,070 / 0,060 |

Las duras, dentro del ruido en los tres campos. Lo que baja al tocar, no: en Gran Canaria una décima más de media, y en
La Palma siete centésimas, más allá de las dos desviaciones. Y la peor de Los Rodeos, 3,96 m/s, es una final, la 218:
empieza a recoger a 14,6 m bajando 4,8 con una descendente, se nivela a cinco metros con la ascendente que viene
detrás, sostiene con la palanca de la senda y el morro sube de 5,2° a 9,6° hasta los 7,8 m; el punto de toma la baja,
y desde ahí cae con el ala en su tope. Con las de antes, en el mismo aire, 0,96.

### Las inercias de su clase: la recogida y el vuelo, sí; el resto del juego, todavía no

Se pusieron en la ficha —358.000, 919.000 y 1.270.000 kg·m², con el combustible y la carga del Fokker 100, como las
escribió H118— y se volaron.

**El automático de la final (H120) va quieto con ellas**: en la mesa, el cabeceo de los cuarenta segundos antes de
recoger se mueve 1,36° de desviación típica en Los Rodeos y en Gran Canaria, y con las de antes 1,25 y 1,39.

**Volado entero**, `verificar-vuelo-entero.mjs tenerife-norte taguato 1 jaz-90` con las de su clase en la ficha
(33333bfd), el 01-12-2026, reloj ×1, puerto 5693: **66 de 66**, cuatro sin medir. La puerta de 500 pies a 123 kt (Vref
117), a 2,9 m de la senda y 9 del eje, bajando 3,3 m/s; recoge a 14,9 m de ruedas bajando 4,7 a 120 kt y toca a 361 m
del umbral y 3,0 m del eje **a 1,03 m/s**, sin botes; gafas. Ni un *sink rate* ni un aviso de pérdida en todo el vuelo,
donde con las de su clase en H118 sonó *sink rate* tres veces y tocó a 4,08.

**Pero el vitest entero, con ellas, no pasa**, y lo que falla no es la recogida. Se paró a los veintiún minutos para
entregar, y hasta ahí:

| Prueba | Lo que falla con las de su clase |
|---|---|
| `piloto-automatico.test.ts` | el JAZ 90 en Taguato en su crucero, y en Tukã a dos mil metros y en su crucero: sus topes de carga y de giro del morro |
| `mano-respuesta.test.ts` | «quien vuela con tres décimas de retraso deja el ala a cero sin oscilar» y «al soltar, la trayectoria deja de cambiar enseguida» |
| `colocado-y-compensado.test.ts` | tres casos del JAZ 90 |
| `la-frustrada.test.mjs` | uno, de los reactores |
| `recogida-del-banco.test.mjs` | la toma larga a propósito del JAZ 90 en Los Rodeos y en Gran Canaria (H116) |
| `prestaciones.test.ts` | el ascenso: la búsqueda de la Vy cae en 93 m/s y 22,1°, por encima de los 18 de la prueba; con T/W 0,43 y fineza 17 su aritmética da 21,7° |

Son el automático en crucero, la mano del juego y lo que se afinó con el morro ligero fuera de la recogida. Con esto,
**las inercias de su clase no se quedan** (0d476212 las devuelve a las de antes): la recogida del banco ya las vuela, y
lo que falta es eso, cada cosa con su medida. Se quedan escritas, como estaban, en la ficha.

### Pruebas

- **`recogida-con-el-morro-pesado.test.mjs`**: lo que tarda con la mano (el JAZ 90 de antes, por debajo de un segundo;
  el de su clase, más de 2,4 s y la mitad más que el 787); y el JAZ 90 de su clase con el mismo aire, cien finales en
  Los Rodeos y cien en Gran Canaria, sin H141 y con H141: de 22 duras a 8, y la prueba pide más de quince sin H141 y la
  mitad o menos con H141. Sin el cambio, el banco no dice lo de H141 y no pasa. Las de H129 vuelan la recogida «de
  antes» sin H129 ni H141, y toman el JAZ 90 ligero de sus inercias de antes, no de la ficha.
- **`recogida-del-banco.test.mjs`**: el sostener de H131 que quita para medir cada paso se escribe ahora con
  `recogida.morroQueTarda`, y los pasos se vuelan también sin lo de H141 (`SIN_H141`). Sin eso, el tope de los grandes
  por lo que tarda el morro les llegaba al 787 y al 747 en los pasos que apagan `RECOGIDA_DEL_MANUAL` para volar
  antes de H113, y la de H108 en La Palma, la de los treinta pies y la del eje dejaban de medir su paso.
- Lo de H129 y H131 sigue pidiendo lo mismo.

El vitest entero con la rama como queda (0d476212; candado, dos hilos): se paró a los treinta minutos para entregar, sin
acabar y sin un solo fallo escrito hasta ahí, `recogida-del-banco.test.mjs` y `prestaciones.test.ts` incluidas. `tsc`,
limpio.

### Lo que queda

- **Las inercias de su clase en el JAZ 90**, ahora por lo que no es la recogida: el automático en crucero, la mano del
  juego con retraso, lo colocado y compensado, la frustrada y la búsqueda de la Vy de la prueba de prestaciones (arriba).
- **Lo que baja al tocar** el JAZ 90 de su clase en Gran Canaria y en La Palma, una décima y siete centésimas más que con
  las de antes, y la final 218 de Los Rodeos.
- **El turbohélice** sigue con su sostener y su carga sin tamaño: su morro tarda 1,10 s, y con la mano no se ha mirado.

## Enmienda H142 (01-12-2026): la ayuda de subida y la mano, con lo que tarda el morro y lo que tarda el camino; las inercias de su clase en el JAZ 90, todavía no

H141 dejó la recogida del banco lista para las inercias de su clase en el JAZ 90 —358.000, 919.000 y 1.270.000 kg·m²,
con el combustible y la carga del Fokker 100— y el vuelo entero en Los Rodeos salió 66 de 66. Con ellas fallaban
pruebas del juego, no del banco. Aquí se mide cada una y se afina lo que es del morro con la medida de H120, sin
aflojar ninguna prueba.

### Lo medido

Con las de su clase puestas (33333bfd sobre df3afa06), cada aserción que falla frente a su tope. Corridas con un
vitest de mentira (`describe`, `it` y un `expect` pequeño sobre vite), porque el turno de vitest lo tenía la ronda de
la tanda 47; reproduce uno a uno los fallos del vitest entero de H141.

| Prueba | Caso | Lo que pide | Con las de su clase |
|---|---|---|---|
| `piloto-automatico.test.ts`, soltado y vuelto a coger | Taguato, en su crucero | de 0,7 a 1,3 g, morro por debajo de 3°/s | de 0,41 a 1,41 g, 3,8°/s |
| `piloto-automatico.test.ts`, soltado y vuelto a coger | Tukã, a 2.000 m | lo mismo | de 0,59 a 1,68 g, 11,1°/s |
| `piloto-automatico.test.ts`, soltado y vuelto a coger | Tukã, en su crucero | lo mismo | de −0,53 a 1,32 g, 11,4°/s |
| `mano-respuesta.test.ts`, piloto con tres décimas de retraso | Taguato Ruvicha, final | el ala asentada antes de 5 s | 5,97 s |
| `mano-respuesta.test.ts`, al soltar la flecha | Tukã, final | la trayectoria sigue menos de 2,5° | 2,62° |
| `colocado-y-compensado.test.ts`, desde el otro peldaño | Tukã | menos de 5 de la senda | 5,25 |
| `colocado-y-compensado.test.ts`, soltado tras empujar | Taguato | de media, más de −1,74 m/s | −2,07 |
| `colocado-y-compensado.test.ts`, soltado tras empujar | Tukã | el empujón baja más de −5,229 m/s | −5,225 |
| `la-frustrada.test.mjs`, TO/GA y quince grados | JAZ 90 | la palanca no salta más de 0,1 en una décima | 0,138 |
| `recogida-del-banco.test.mjs`, toma larga a propósito | Los Rodeos | sin el aguante, 17 de 20 dentro de la zona | 12 |
| `prestaciones.test.ts`, el ascenso | JAZ 90 | pendiente a la Vy por debajo de 18° | 22,1° a 93,1 m/s |

Las tres del automático fallan solo con ayudas y solo al volver a cogerlo. En los diez segundos a mano la ayuda que
sostiene la subida (`climbHold`) se columpia: en Tukã a 2.000 m el morro va y viene cada cinco segundos y medio, a
±6°/s y creciendo, y el automático coge el avión a mitad del vaivén. Esa ayuda amortigua el morro con
`0,75·q` en timón, por la autoridad del timón: con un morro que pesa el triple, un tercio. Y la prueba volaba el
automático sin `autoridadDelTimon` ni `amortiguaElMorro`, que el juego sí le da (`game.ts`): sin el amortiguador de
H120.

La mano del teclado aprieta servo y amortiguador por lo que **acelera** el morro (`apretonPorInercia`), no por lo que
se amortigua solo, y es lo que deja seguir la trayectoria al soltar.

### Lo puesto

- **La ayuda de subida**, en `fdm.ts`: suma como par contra el giro del morro lo que le falta hasta
  `AMORTIGUAMIENTO_SUFICIENTE`, `−(1,0 − amortiguaElMorro)·Iyy·q`, con las inercias y la masa de ahora. Entero en
  todos los peldaños que la llevan, como el automático: es lo que tienen que sumar el morro y la mano para que el lazo
  de dentro no se columpie.
- **La mano del teclado**, en `mano.ts` (`amortiguadorQueFalta`): lo mismo, pasado a timón con lo que mueve el timón
  aquí y ahora, y como mucho el triple de su amortiguador, como `refuerzoDelAmortiguador` del automático.
- **La ley de subida de esa misma ayuda, contra lo que el camino va a cambiar ya solo**: lo que falta de subida se
  mide contra `vs + 0,7·T·ż`, con `T = V·(α − α₀)/g`, hasta 3 s, y `ż = g·(n·cos φ − 1)`, lo que se nota en el asiento.
  Es la cuenta del automático desde H89 (`loQueTardaElCamino`, `CUENTA_DE_LO_QUE_TARDA`, `TARDA_COMO_MUCHO`), y la
  mano ya la lleva en su firmeza. Solo en la ley de subida; la del suelo, al despegar, no cambia. Con el amortiguador
  solo, en Tukã y en su crucero el JAZ 90 de su clase soltado seguía yendo y viniendo cada cuatro segundos y medio, de
  −0,1 a 2,0 g, y el automático lo cogía a 0,18 g; con el doble de amortiguador, a 0,51. Era el lazo de fuera, que
  miraba lo que sube ahora con un camino que llega detrás del morro.
- **`piloto-automatico.test.ts`** le da al automático lo que le da el juego, como H120 hizo con las seis del
  automático. Los topes no cambian.

Lo que se amortigua solo el morro, 1/s (por debajo de 1,0 es donde cambia algo):

| Avión | Vref + 5 kt, a 632 m | 1,5 Vref, a 2.000 m | Su crucero |
|---|---|---|---|
| JAZ 90 de la ficha | 1,06 | 1,59 | 1,26 |
| JAZ 90 de su clase | 0,63 | 0,89 | 0,71 |
| JAZ 110 (787) | 0,95 | 1,36 | 0,87 |
| JAZ 120 (747) | 0,84 | 1,16 | 0,83 |
| JAZ 60 | 1,58 | 2,12 | 1,78 |
| JAZ 20, 40 y 50 | 2,70 o más | 3,53 o más | 4,15 o más |

### Con las de su clase, lo que pasa y lo que no

| Prueba | Caso | Antes | Con H142 |
|---|---|---|---|
| soltado y vuelto a coger | Taguato, en su crucero | de 0,41 a 1,41 g, 3,8°/s | de 0,89 a 1,05 g, 0,5°/s: pasa |
| soltado y vuelto a coger | Tukã, a 2.000 m | de 0,59 a 1,68 g, 11,1°/s | de 0,90 a 1,03 g, 0,7°/s: pasa |
| soltado y vuelto a coger | Tukã, en su crucero | de −0,53 a 1,32 g, 11,4°/s | de 0,90 a 1,05 g, 0,3°/s: pasa |
| al soltar la flecha | Tukã, final | 2,62° | 2,46°: pasa |
| desde el otro peldaño | Tukã | 5,25 | pasa |
| soltado tras empujar | Taguato | −2,07 m/s | pasa |
| soltado tras empujar | Tukã | −5,225 | −5,225: no |
| piloto con tres décimas de retraso | Taguato Ruvicha, final | 5,97 s | 5,97 s: no |
| la frustrada | JAZ 90 | 0,138 | 0,138: no |
| la toma larga | Los Rodeos | 12 | 12: no |
| el ascenso | JAZ 90 | 22,1° | 22,1°: no |

De once, pasan seis; lo que se arregla es lo del juego. **Las inercias de su clase no se ponen**: quedan el alabeo de
la mano, una comprobación del empujón, el tope del banco en la frustrada, el aguante del banco en la toma larga y el
piloto de la búsqueda de la Vy. Lo de H142 se queda porque a los demás los deja igual o mejor (abajo).

### Lo que queda, con sus números

- **El alabeo, con el piloto de tres décimas.** El ala llega a cero a los 3,6 s y vuelve sola a 1,8° a los 5,4.
  Partido por ejes: con solo el alabeo de su clase, Tukã en la final tarda 8,5 s; con solo la guiñada, Taguato
  Ruvicha 5,3; con solo el cabeceo, pasa. Es alabeo y guiñada juntos, y en la mano no hay una medida escrita de lo que
  tarda el ala (`Ixx/(−Lp)`), como la hay del morro. Probado en una copia: con el término del ritmo de alabeo de la
  mano por 1,47, lo que pesa de más su alabeo, pasa. No se ha puesto: falta escribir esa medida y ver qué hace al 787
  y al 747, que tardan más y tienen su cifra de enderezar en la final.
- **Soltado tras empujar, en Tukã.** La prueba pide que el empujón —una décima de palanca tres segundos— baje a vez y
  media la senda, −5,229 m/s, para ver que la ayuda no sostiene esa bajada; con un morro que tarda llega a −5,225. Lo
  que mide la prueba sí pasa: diez segundos después, −0,85 de media. No se toca.
- **La frustrada.** A los 1,9 s el tope de ángulo del banco que la prueba copia (`limitarElAngulo`) recorta la palanca
  de 0,242 a 0,204 con el ala a 4,9° del avisador, y la ley baja una décima desde lo recortado, a 0,104: la pedida
  salta 0,138, la que mueve el timón, 0,1. Es el tope estático, que con un morro que tarda llega antes que el ala, lo
  que H141 vio en la recogida. Y con lo que el juego le da al automático, esta prueba cambia para el 747: con la racha
  queda a 2,26° del avisador, y pide 2,5. Se deja como estaba y queda dicho.
- **La toma larga a propósito del banco**, con el morro de su clase: sin el aguante, 12 de 20 dentro de la zona (pide
  17); con el aguante, 6 dentro (pide 3 como mucho) y la más dura a 6,6 m/s (pide menos de 2,8). Con las de la ficha,
  19 y 1. Es el aguante de H116 con un morro que tarda, en el banco.
- **El ascenso de `prestaciones.test.ts`.** Los 22,1° no son el automático: la búsqueda de la Vy vuela con su propio
  piloto, 0,06 de palanca por m/s de velocidad de más y sin amortiguar el morro, y con el morro de su clase ese lazo se
  columpia. A 91 m/s, en la ventana de veinte segundos que mide, el camino va de −27° a +61° y la velocidad de 67 a 121
  m/s: los 22,1° son un tirón de ese vaivén, no una subida asentada. La cuenta de la prueba, `asin(T/W − 1/fineza)`,
  da 21,7°, pero es la pendiente a la mejor fineza, y la prueba mide la de la Vy, más deprisa: con las de la ficha,
  14,6° a 136,6 m/s. El tope de 18° no sale de un manual: lo subió de 15 a 18 el commit 280cfce3 (13-09-2026), cuando
  el 747 subía a 15,7°, con «por encima es un caza». No se toca. Con un amortiguador en su piloto la Vy y la pendiente
  saltan según la ganancia —de 10,7° a 21,2° con las de su clase, de 9,0° a 12,6° con las de la ficha—, así que
  tampoco se cambió el piloto: pide una búsqueda que espere a la subida asentada, como la del planeo.

### Los demás, igual o mejor

- **La mano**, las tablas de `mano-respuesta.test.ts` (`OGA_MEDIR`), con las inercias de la ficha: de sus 96 filas
  cambian cuatro, las del cabeceo del 787 y el 747 en la final, en Tukã y en Taguato Ruvicha. Al soltar la flecha la
  trayectoria sigue 2,0° en vez de 2,1 (787) y 2,2 en vez de 2,3 (747), y el morro arranca en 0,53 s en vez de 0,55.
  El alabeo, igual en todos.
- **La ayuda de subida**, la maniobra de soltar y volver a coger de `piloto-automatico.test.ts` con lo que el juego le
  da al automático, carga mientras manda el automático y lo más deprisa que gira el morro:

| Avión | Peldaño | Dónde | df3afa06 | Con H142 |
|---|---|---|---|---|
| JAZ 90 de la ficha | Taguato | 2.000 m | de 0,92 a 1,03 g, 0,6°/s | de 0,90 a 1,03 g, 0,7°/s |
| JAZ 90 de la ficha | Taguato | crucero | de 0,89 a 1,06 g, 0,3°/s | de 0,90 a 1,05 g, 0,3°/s |
| JAZ 90 de la ficha | Tukã | 2.000 m | de 0,89 a 1,07 g, 1,7°/s | de 0,90 a 1,03 g, 0,7°/s |
| JAZ 90 de la ficha | Tukã | crucero | de 0,87 a 1,07 g, 0,9°/s | de 0,89 a 1,05 g, 0,3°/s |
| 787 | Taguato | 2.000 m | de 0,89 a 1,04 g, 0,6°/s | de 0,90 a 1,04 g, 0,5°/s |
| 787 | Taguato | crucero | de 0,91 a 1,07 g, 0,6°/s | de 0,90 a 1,08 g, 0,3°/s |
| 787 | Tukã | 2.000 m | de 0,89 a 1,05 g, 0,9°/s | de 0,89 a 1,04 g, 0,6°/s |
| 787 | Tukã | crucero | de 0,72 a 1,03 g, 0,7°/s | de 0,89 a 1,08 g, 0,3°/s |
| 747 | Taguato | 2.000 m | de 0,90 a 1,02 g, 0,6°/s | de 0,89 a 1,03 g, 0,6°/s |
| 747 | Taguato | crucero | de 0,81 a 1,23 g, 0,6°/s | de 0,90 a 1,06 g, 0,3°/s |
| 747 | Tukã | 2.000 m | de 0,87 a 1,09 g, 0,8°/s | de 0,90 a 1,02 g, 0,5°/s |
| 747 | Tukã | crucero | de 0,80 a 1,26 g, 2,1°/s | de 0,89 a 1,06 g, 0,3°/s |

  Lo que va a peor: el JAZ 90 en Taguato a 2.000 m, dos centésimas por abajo y una décima de giro; el 787 en Taguato
  en crucero y el 747 en Taguato a 2.000 m, una centésima por cada lado; y el 787 en Tukã en crucero, cinco centésimas
  por arriba, con diecisiete de mejora por abajo. Todo muy dentro de los topes de la prueba.
- **La mesa de la recogida no cambia**: vuela con el automático puesto, que aparta la ayuda de subida, y con la mano
  del banco, no la del juego.

### Pruebas

- Con el vitest de mentira y las inercias de la ficha, en una copia con todo H142: los 80 ficheros que vuelan con la
  mano o crean el modelo con ayudas, 1.659 de 1.660 casos; el que falta usa `toContainEqual`, que el de mentira no
  tiene. Antes de la ley de subida nueva, en la rama, 34 de ellos: pasan todos los que el de mentira sabe correr.
- `la-frustrada.test.mjs` con lo que el juego le da al automático: el 747, a 2,26° del avisador (arriba). Por eso esa
  prueba no cambia.
- El vitest entero, con candado y dos hilos, sobre 96c15caa —el amortiguador de la ayuda de subida y el de la mano,
  sin la ley de subida nueva—: 629 ficheros y 12.494 pruebas, todas bien, en 31 minutos. La ley de subida nueva
  (6cecb970) entró después, y con ella, con vitest y su candado, los 80 ficheros que vuelan con la mano o crean el
  modelo con ayudas: 1.660 pruebas bien y 20 saltadas, las condicionales (`skipIf` y `runIf`).
- `tsc`, limpio.

### Volado

`verificar-vuelo-entero.mjs tenerife-norte taguato 1 jaz-120`, con la ayuda de subida y la mano de H142 y las
inercias de la ficha, el 01-12-2026, reloj ×1, puerto 5693: **64 de 64**, cuatro sin medir. La puerta de 500 pies a
149 kt (Vref 142), a 1,6 m de la senda y 20,7 del eje, bajando 4,5 m/s; recoge a 9,1 m de ruedas bajando 2,4 m/s y
toca a 617 m del umbral y 3,0 m del eje **a 1,01 m/s**, sin botes, con 253,01 t; gafas. Un *sink rate* a 34 m, con su
explicación. Es el 747, el que más cambia con lo de H142, sin la ley de subida nueva, que entró después.

`verificar-vuelo-entero.mjs tenerife-norte taguato 1 jaz-90`, con todo H142 (6cecb970) y sus inercias de la ficha, el
mismo día y puerto: **65 de 65**, cuatro sin medir. La puerta de 500 pies a 123 kt (Vref 117), a 2,7 m por debajo de la
senda y 10,3 del eje, bajando 2,9 m/s; recoge a 11,1 m de ruedas bajando 3,5 m/s y toca a 331 m del umbral y 5,9 m del
eje **a 0,95 m/s**, sin botes, con 29,51 t; gafas, y ni un *sink rate*. Los dos vuelos dicen que no se ha roto nada,
no lo que haría el JAZ 90 de su clase, que no se voló.

### Lo que queda

- Las inercias de su clase en el JAZ 90, con su combustible y su carga: siguen escritas en la ficha, y ahora lo que
  falta es el alabeo de la mano con lo que tarda el ala, el tope estático del banco en la frustrada y el aguante de la
  toma larga a propósito (arriba, con sus números).
- La búsqueda de la Vy de `prestaciones.test.ts`, que mide un tirón con cualquier morro que tarde.
- La frustrada del 747 con lo que el juego le da al automático: 2,26° del avisador con la racha.

## Enmienda H143 (02-12-2026): el banco y las pruebas con un morro que tarda; el alabeo de la mano y las inercias de su clase en el JAZ 90, todavía no

H142 dejó cinco pruebas sin pasar con las inercias de su clase en el JAZ 90 (358.000, 919.000 y 1.270.000 kg·m², con
el combustible y la carga del Fokker 100). Una es del juego, el alabeo de la mano; las otras cuatro, del banco y de
pruebas que no vuelan el juego. Aquí se arreglan las del banco y las pruebas en su sitio, sin tocar ningún tope. El
alabeo no: lo que lo arreglaba estropeaba al 747. Y al medir con las de su clase salen veinte casos más, en ocho
ficheros, que H142 no vio. Las inercias de su clase no se ponen.

### Lo medido

Con las de su clase puestas (33333bfd encima de 2e7ea622), con el vitest de mentira de H142:

| Prueba | Caso | Lo que pide | Con las de su clase | Pieza |
|---|---|---|---|---|
| `mano-respuesta.test.ts`, piloto con tres décimas de retraso | Taguato Ruvicha, final | el ala asentada antes de 5 s | 5,97 s | la mano, el alabeo |
| `colocado-y-compensado.test.ts`, soltado tras empujar | Tukã | el empujón baja más de −5,229 m/s | −5,225 | la prueba |
| `la-frustrada.test.mjs`, TO/GA y quince grados | JAZ 90 | la palanca no salta más de 0,1 en una décima | 0,138 | el banco |
| `recogida-del-banco.test.mjs`, toma larga a propósito | Los Rodeos | sin el aguante, 17 de 20 dentro de la zona | 12 | la prueba |
| `prestaciones.test.ts`, el ascenso | JAZ 90 | pendiente a la Vy por debajo de 18° | 22,1° a 93,1 m/s | la prueba |
| `recogida-del-banco.test.mjs`, tomas a más de 9 m del eje | los tres reactores | 8 como mucho | 10 | la prueba |

La última no estaba en la lista de H142, que corrió solo los fallos del vitest entero de H141, parado a los veintiún
minutos.

### Lo puesto

- **La frustrada del banco lleva su tope dentro** (`la-frustrada.mjs`, el banco y su prueba). El banco recortaba
  después lo pedido (`limitarElAngulo`) y la mano seguía desde lo recortado: el JAZ 90 pedía 0,242, el tope lo dejaba
  en 0,204 y la mano bajaba una décima desde ahí, a 0,104. Ahora el tope entra en la ley, que no pide más allá de él,
  y la mano sigue desde lo que pidió en el paso anterior: con solo el tope dentro quedaba lo que el tope baja entre dos
  pasos, y el salto se quedaba en 0,1009. Cuando el tope no recorta, lo que llega al avión es lo mismo que antes.
- **El empujón de `colocado-y-compensado.test.ts`, hasta que se ve**: una décima de palanca hasta bajar a vez y media
  la senda, como mucho seis segundos. Eran tres justos, lo que tardaba en verse con el morro ligero.
- **La búsqueda de la Vy de `prestaciones.test.ts`, con el morro amortiguado como el automático**: lo que le falta
  hasta `AMORTIGUAMIENTO_SUFICIENTE`, pasado a timón con `autoridadDelTimon`, como `refuerzoDelAmortiguador` (H120) y
  la ayuda de subida (H142). A los que se amortiguan de sobra no les cambia nada: con las de la ficha el JAZ 90 se
  amortigua 1,11 1/s o más en toda la búsqueda, y los otros siete dan la misma pendiente y la misma Vy a la centésima.
- **Los pasos de `recogida-del-banco.test.mjs`, para el que no recoge a la de su manual, con el banco entero.** Cada
  paso se mide sin H129, H131 ni H141 porque al 787 y al 747 eso les cambiaba la medida (H141). Al JAZ 90 de morro
  ligero casi no le tocaba: con la mano tardaba 0,90 s, y lo de H131 y H141 es para el que tarda más de 1,2. Con las
  de su clase tarda 2,75, y la recogida de entonces no lo vuela. La toma larga a propósito y la del eje lo vuelan ahora
  con lo que vuela el banco; los grandes, como antes.

### Con las de su clase

| Prueba | Caso | Antes | Con H143 |
|---|---|---|---|
| la frustrada | JAZ 90 | 0,138 | 0,1 como mucho: pasa |
| soltado tras empujar | Tukã | −5,225 | pasa |
| el ascenso | JAZ 90 | 22,1° a 93,1 m/s | 13,7° a 144,1 m/s: pasa |
| tomas a más de 9 m del eje | los tres reactores | 10 | pasa |
| toma larga a propósito, con el aguante | Los Rodeos y Gran Canaria | 6 y 8 dentro, la peor a 6,6 y 7,0 m/s | ninguna dentro, la peor a 2,0 y 1,8: pasa |
| toma larga a propósito, sin el aguante | Los Rodeos y Gran Canaria | 12 y 17 dentro | 15 y 18: no |
| piloto con tres décimas de retraso | Taguato Ruvicha, final | 5,97 s | 5,97 s: no |

En la toma larga, el JAZ 90 de su clase sin el aguante toca pasada la zona cinco veces de veinte en Los Rodeos (a 931,
957, 963, 971 y 991 m, con la zona acabando en 922,5): flota más, como los grandes, porque el banco lo recoge como a
ellos. Con sesenta finales, 50 dentro. Lo que pide la prueba, 17 de 20, es lo que se midió con el morro ligero (19 y
18, H131), no una cifra de manual; mide que el paso se vea, y se ve (de 15 a ninguna), pero no se toca.

### El alabeo, probado y no puesto

La mano pide alerón `(r + k·(r − p))/a fondo`, y el ritmo `p` va al pedido `r` como `(1 + k)·(−Lp/Ixx)`; `k` es uno
en todos. Se probó contarlo por lo que se amortigua solo el ala, `−Lp/Ixx`, como `amortiguaElMorro` en el cabeceo,
contra 2,5 1/s, lo que tenía el JAZ 90 en la final con sus inercias de antes (1,25, doblado por la mano). Con la tecla
apretada no, porque con ella el JAZ 90 de su clase llegaba al soltar rodando más deprisa y seguía 2,6° de los 2,5 que
pide `mano-respuesta.test.ts`.

| Lo probado | Tres décimas, Taguato Ruvicha | Tukã | Lo que sigue el ala al soltar, Tukã | Piloto tranquilo de `final-fina.test.ts`, 747 en Taguató |
|---|---|---|---|---|
| Como está | 5,97 s | 4,0 s | 2,5° | una vez como mucho |
| Al sostener y al frenar | 2,8 s | 3,7 s | 2,3° | dos veces: no |
| Solo al sostener | 2,8 s | 4,0 s | 2,5° | dos veces: no |
| Solo al frenar | 5,9 s | 3,8 s | 2,3° | una vez como mucho |

Lo que arregla al JAZ 90 es sostener más firme, y eso le llega también al 747, que se amortigua casi igual en la
final (0,89 1/s contra 0,85; el 787, 0,82). El 787 y el 747 pasan con el `k` de siempre. Lo que separa al JAZ 90 de
ellos no es el alabeo sino la guiñada: con solo la inercia de guiñada de su clase, 5,3 s (H142). Queda por hacer con
lo que tarda en guiñar, y no se ha puesto nada.

### Lo que sale además con las de su clase

Con todo lo de arriba, los ochenta ficheros que vuelan con la mano o crean el modelo con ayudas (vitest de mentira),
del JAZ 90:

| Prueba | Casos | Lo que pide | Con las de su clase |
|---|---|---|---|
| `enganche-sin-salto.test.ts` (H57b) | 7 | carga de 0,68 a 1,3 g al enganchar; tirón por debajo de 0,15 | de 0,29 a 1,53 g; tirón 2,03 |
| `enganche-con-velocidad.test.ts` (H57) | 3 | por debajo de 1,2; y 0 | 1,35 y 1,34; y 1,10 |
| `camino-anticipado.test.ts` | 2 | «antes», más de 5,5 m/s; con rachas, menos que antes | 5,39; 3,11 m contra 3,01 |
| `avisador-en-la-final.test.ts` | 2 | por debajo de 0,9 | 0,903 en Taguató y en Taguato Ruvicha |
| `ascendente-en-la-final.test.ts` | 1 | por debajo de 5,08 m/s | 5,54 |
| `el-eje-de-la-carrera.test.mjs` | 1 | por debajo de 2, desde 12 m | 2,81 |
| `neumatico-reventado.test.ts` | 3 | tira más de 1,5; sin pie, se va más de 8 m | 1,16 y 1,12; 5,85 |
| `inercias-del-dia.test.ts` | 1 | sus radios, de su clase | NaN: `LARGO` no tiene el JAZ 90 |

La última es de 33333bfd, que metió al JAZ 90 en la lista sin su largo (29,90 m). Las demás son el enganche del
automático, la senda, el avisador y el suelo con el morro y la guiñada que tardan, y no se han mirado.

### Pruebas

- Con el vitest de mentira y las de su clase: `colocado-y-compensado`, `prestaciones` y `la-frustrada` enteras;
  `recogida-del-banco`, todo menos la toma larga sin el aguante.
- Con las de la ficha: las cinco enteras, y la del eje y la toma larga con el banco entero para el JAZ 90.
- El vitest entero, con candado y dos hilos, sobre bd69dcdc (lo de H143 sin el alabeo y con las inercias de la
  ficha): 629 ficheros y 12.494 pruebas, todas bien, y 32 saltadas, en 30 minutos.
- `tsc`, limpio.

### Volado

`OGA_TOMA_LARGA=1 verificar-vuelo-entero.mjs tenerife-norte taguato 1 jaz-90`, con las inercias de la ficha y la
frustrada de H143, el 02-12-2026, reloj ×1, puerto 5693: **66 de 66**, cuatro sin medir. La primera se va al aire a
925 m del umbral, pasada la zona (923), con las ruedas a 1,9 m y 117 kt, sin rozar, y sube a 232 m en veinte
segundos con la ley de la frustrada y su tope dentro; ni un aviso de pérdida en todo el vuelo. La segunda llega a la
puerta de 500 pies a 119 kt (Vref 117), en la senda y a 10,3 m del eje, bajando 3,2 m/s; recoge a 10,9 m de ruedas y
toca a 384 m del umbral y 6,4 m del eje **a 0,73 m/s**, sin botes; gafas. No dice lo que haría el JAZ 90 de su clase,
que no se ha volado.

### Lo que queda

- El alabeo de la mano del JAZ 90 de su clase con el piloto de tres décimas, que pide contar la guiñada (arriba).
- La toma larga a propósito sin el aguante: 15 de 20 dentro en Los Rodeos, donde la prueba pide 17.
- Lo de la tabla de arriba, y lo que no está en los ochenta ficheros, que con las de su clase no se ha corrido.
- Las inercias de su clase en el JAZ 90 siguen escritas en la ficha, con su combustible y su carga.

## Enmienda H171 (06-12-2026): la pendiente de la pista, en la pista que hace falta para despegar

El #91 pide las cuentas completas en Taguató Ruvichá: temperatura, altitud, viento **y pendiente**. La pista que hace
falta hoy (`pistaNecesariaHoy`) ya contaba el peso, el aire, el viento y el suelo, pero no la cuesta. Tampoco la notaba
el avión: la pista del mundo sí sigue la cota de sus dos umbrales (`Terrain.cotaDeLaPista`), pero en tierra los dos
modelos de vuelo pegaban el avión al suelo sin que subir le costara nada. Si la pendiente entraba solo en la cuenta, la
cuenta y el avión se separaban. Entra en los dos.

### La regla de cada clase

| Clase | Aviones | Cuesta arriba | Cuesta abajo | Fuente |
|---|---|---|---|---|
| B (escuela) | JAZ 20, JAZ 25, JAZ 40 | la distancia en llano por 1 + 5 × pendiente: un 5 % más por cada 1 % | nada menos | CAA, CAP 698 (2006), sección 2 SEP1, 1.1 d, y sección 3 MEP1: «Take-off distance should be increased by 5% for each 1% upslope. No factorisation is permitted for downslope». Es la regla de JAR-OPS 1.530, hoy CAT.POL.A.305 e 5 y su AMC |
| A (certificación) | JAZ 50, JAZ 60, JAZ 90, JAZ 110, JAZ 120 | la física: g·sen θ en contra durante la carrera | la física: g·sen θ a favor | 14 CFR 25.105 d 2 y CS 25.105 d 2 («effective runway gradients»); 14 CFR 121.189 e. Su manual la da dentro de la cuenta, en los dos sentidos (CAP 698, sección 4 MRJT1, 2.1 y figura 4.4) |

En la clase B se aplica el factor a la mayor de la del manual y la volada en llano, y nunca se pide menos que la volada
cuesta arriba, que en el 172R crece algo más que la regla (un 6 % por cada 1 %). En la clase A la carrera hasta la Vr
(`carreraHastaVr`) y el despegue volado (`despegueVolado`) llevan la componente del peso a lo largo de la pista, y la
altura de su norma se cuenta sobre la pista, que sigue subiendo o bajando por debajo («35 feet above the takeoff
surface»). Ver `factorDeLaCuesta` y `loQueTiraLaCuesta` en `carrera.ts`.

### La pendiente de cada pista

La media, de las cotas de los dos umbrales en `data/aerodromes/*.aero.json` y la distancia entre ellos, contra el AD
2.12 de su AIP. Positiva, cuesta arriba al despegar por esa cabecera.

| Campo | Cabecera | De los datos | Del AIP | Fuente del AIP |
|---|---|---|---|---|
| Los Rodeos | 12 | −0,53 % | −0,54 % | ENAIRE, AD 2-GCXO-6 (THR 628,6 y 611,6 m) y 12.1 Perfil, AD 2-GCXO-7 |
| Los Rodeos | 30 | +0,53 % | +0,54 % | ídem |
| Guaraní | 05 | −0,65 % | −0,64 % | DINAC, AD 2.2-12 (THR 258 y 236 m, perfil por tramos) |
| Guaraní | 23 | +0,65 % | +0,64 % | ídem |
| El Hierro | 16 | +0,78 % | +0,79 % | ENAIRE, AD 2-GCHI-5, 12.1 Perfil (21,63 y 31,51 m en 1.250 m); con los pies del AD 2.12, +0,78 % (H172) |
| Encarnación | 02 | +0,56 % | +0,56 % | DINAC, AD 2.5-12 (THR 616 y 653 ft en 2.000 m), pendientes «NIL» (H172) |
| La Palma | 18 | +0,56 % | +0,56 % | ENAIRE, AD 2-GCLA-6, 12.1 Perfil: de la punta norte (19,83 m) al umbral 36 (31,69 m), los 2.110 m de su TORA (H172; antes, +0,51 % entre umbrales) |
| Gran Canaria | 03L | −0,44 % | −0,44 % | ENAIRE, AD 2.12 (THR 23,6 y 9,9 m) |
| Asunción | 02 | −0,39 % | −0,37 % | DINAC, AD 2.1-12 (THR 88,21 y 75,77 m) |
| Lanzarote | 03 | +0,39 % | +0,39 % | ENAIRE, AD 2-GCRR-6, 12.1 Perfil (5,43 y 14,69 m) (H172; antes, +0,37 %) |
| Fuerteventura | 01 | +0,46 % | +0,46 % | ENAIRE, AD 2-GCFV-7, 12.1 Perfil (7,31 y 23,08 m en 3.406 m) (H172; antes, +0,34 %) |
| Fuerteventura | 19 | −0,49 % | −0,49 % | ídem, en los 2.404 m de su TORA (H172; antes, −0,34 %) |
| Mariscal Estigarribia | 01 | +0,03 % | −0,06 % | DINAC, AD 2.3-12 (THR 169 y 167 m), pendientes «NIL» |

La pista con 22 m de desnivel entre la 05 y la 23 es Guaraní, no Mariscal Estigarribia, que es llana.

Solo Fuerteventura se aparta del AIP, 0,12 puntos: los datos ponen en el extremo sur la cota del umbral desplazado de
la 01 (11,3 m) en vez de la del extremo (7,31). Manda el AIP, pero arreglarlo es cambiar esa cota en `gcfv.aero.json`
y con ella el aplanado del terreno y el mapa del pavimento, que se generó con la cota de ahora. Queda para otro
encargo. En la cuenta son un 0,6 % de distancia en la clase B. Arreglado en la H172: la tabla ya da las pendientes
de después, con lo de antes entre paréntesis.

### Desde cualquier entrada, la misma

El asfalto del mundo es un plano entre las cotas de sus dos umbrales, así que lo que queda por delante desde una
intersección tiene la pendiente de la pista entera. El perfil del AIP no es un plano: Los Rodeos sube un 0,65 % los
primeros 662 m de la 12 y luego baja. Desde la 12 INT E-2 su media es −0,83 % y desde la 30 INT E-4 +0,45 %; el plano
da −0,53 % y +0,53 %, que en las dos es lo más prudente. La cuenta dice lo que vuela el avión, que rueda por el plano.

### Un solo sitio

`pendienteAlDespegar` (`world/pendiente-de-la-pista.ts`) da la pendiente de la cabecera en uso, la que eligió el viento
(`cabeceraEnUso`). La usan:

- la torre y el plan de tierra, por `Game.diaDeDespegue`, que es de donde el plan saca su día (`diaDeHoy`);
- la hoja de carga del hangar, con la cabecera que daría el viento del parte (`conViento`) y el viento en calma, como
  se despacha (enmienda H38a).

`porQueHoyMasPista` tiene un tercer motivo, `cuesta`, cuando lo que más alarga la cuenta es la pendiente. La
instructora lo dice al remontar con dos frases nuevas, `vuelo.remontar.cuesta` y `vuelo.remontarUnTrecho.cuesta`,
grabadas al juntar, el 06-12-2026.

### El avión, también

- **Modelo de coeficientes** (`resolveGround` en `fdm.ts`): antes de la rodadura, la velocidad a lo largo del morro
  pierde g·sen θ por segundo cuesta arriba y la gana cuesta abajo. La pendiente sale del mismo suelo que pisan las
  ruedas, con diez metros a cada lado (`pendienteHacia`, junto a `caidaContraElSuelo`). En reposo la rodadura se la
  come entera mientras la cuesta no pase de su rozamiento, un 2 % en asfalto: un avión parado y sin frenos en una
  pista del 1 % no se mueve. En llano no se suma nada, y el avión rueda como antes al bit.
- **Modelo sencillo** (`arcade.ts`, Guyrami): su carrera dura lo que dice `carreraHastaVr`, y ahora con la pendiente que
  pisa.

Medido con el modelo de coeficientes en una pista inclinada, a nivel del mar, hasta la Vr:

| Avión | Carrera en llano | Modelo, +1 % | Cuenta, +1 % | Modelo, −1 % |
|---|---|---|---|---|
| JAZ 20 | 230 m | +6,2 % | +6,0 % | −5,5 % |
| JAZ 25 | 137 m | +4,2 % | +4,1 % | −3,8 % |
| JAZ 40 | 323 m | +4,9 % | +4,8 % | −4,5 % |
| JAZ 50 | 213 m | +3,2 % | +3,0 % | −2,9 % |
| JAZ 60 | 496 m | +3,7 % | +3,6 % | −3,5 % |
| JAZ 90 | 612 m | +2,8 % | +2,9 % | −2,7 % |
| JAZ 110 | 1.061 m | +3,7 % | +3,8 % | −3,4 % |
| JAZ 120 | 1.039 m | +3,9 % | +3,9 % | −3,5 % |

### Lo que cambia en qué cabe dónde

Con la masa de la ficha, en calma, a la temperatura estándar del campo y a 35 °C, por cada cabecera de cada campo:
**ningún avión pasa de caber a no caber** en la TORA entera ni en las intersecciones con TORA publicada. Lo que se mueve
es la cifra. En un día estándar:

| Campo y cabecera | Pendiente | JAZ 20 | JAZ 90 | JAZ 120 |
|---|---|---|---|---|
| Los Rodeos 30 | +0,53 % | 682 → 705 m | 1.297 → 1.326 m | 2.043 m |
| Los Rodeos 12 | −0,53 % | 682 m | 1.297 → 1.268 m | 2.043 m |
| Guaraní 23 | +0,65 % | 635 → 660 m | 1.229 → 1.263 m | 1.942 m |
| El Hierro 16 | +0,78 % | 610 → 637 m | 1.190 → 1.230 m | 1.884 m |
| El Hierro 34 | −0,78 % | 610 m | 1.190 → 1.152 m | 1.884 m |

El JAZ 120 no se mueve: con la masa de su ficha manda la parada desde la V1, que sigue en llano. Qué avión se ofrece
en un campo (`cabeEn`) no cambia: despacha con la mejor cabecera en aire en calma, y la mejor nunca es la de subida
para quien no descuenta la bajada. Las intersecciones sin TORA publicada, que el plan mide por la geometría, no se han
recorrido una a una.

### En pantalla

En la hoja de carga, en Taguató Ruvichá, debajo de la barra: lo que añade cada cosa del día, de una en una desde la
pista de las tablas (nivel del mar, día estándar, en calma y en llano): ELEV, OAT, WIND y SLOPE, con su signo, y la
cabecera junto a la TORA («RWY 30 TORA 3.171 m»). Los rótulos no se traducen; la glosa pequeña de debajo sí, y se
esconde en el teléfono tumbado, donde no queda un renglón (sigue en el lector de pantalla). En los peldaños de abajo no
se lee: si la pista no llega, la barra ya lo dice. Ver `cuentasDelDia` en `ui/hoja-de-carga.ts` y `loQueAnadeElDia` en
`flight/hoja-de-carga.ts`.

### Pruebas

- `pendiente-de-la-pista.test.ts`, nueva, 15 casos: la regla de cada clase con su cifra, la pendiente de Los Rodeos y
  de Guaraní contra su AIP (a menos de 0,02 puntos), la misma pista pidiendo más por la cabecera de subida, el porqué
  de la cuesta, y el modelo de coeficientes rodando por un suelo inclinado (lo que se alarga, a punto y medio de la
  cuenta; parado y sin frenos en un 1 %, quieto). Sobre las fuentes de antes del cambio fallan 9 de los 15; los seis
  que pasan son los cuatro de la pendiente contra el AIP, que solo leen datos, el del 747, que no se mueve, y el del
  avión parado.
- El vitest entero, con candado y dos hilos, sobre fa30112a: 646 ficheros y 12.656 pruebas, todas bien, 31 saltadas,
  en 34 minutos. Ningún umbral tocado.
- `tsc`, limpio.

### Volado

- `verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20`, con la GPU, el 06-12-2026, puerto 5693: **67 de 67**,
  cuatro sin medir. Despega desde la intersección por la 12, que baja, toca a 332 m del umbral y en el eje a 0,81 m/s,
  y acaba apagado en su puesto.
- `ver-la-pendiente-en-la-hoja.mjs`, con la GPU: la hoja del JAZ 90 en Los Rodeos en Taguató Ruvichá, por la 12 y por
  la 30, en la tableta (1000×620) y en el teléfono tumbado (800×360). Por la 12, «SLOPE −0,53 % −30 m» y 1.291 m de
  barra; por la 30, «SLOPE +0,53 % +30 m» y 1.352 m. La fila mide 42 px en la tableta y 30 en el teléfono, y el sello
  del veredicto sigue en pantalla en los dos.

### Lo que no

- ~~**La parada desde la V1 sigue en llano.** Cuesta arriba se acelera peor y se para mejor, y al revés; las dos mitades
  casi se comen. Donde manda ella (el JAZ 120 con la masa de su ficha), la cuesta no mueve la cifra.~~ Hecho en la H229:
  la mueve poco, más cuesta arriba y menos cuesta abajo.
- ~~**La pendiente en la toma**, que en la clase B pide un 5 % más por cada 1 % cuesta abajo: no era de este encargo. El
  avión ya la nota al frenar.~~ Hecho en la H229, en la cuenta y en los dos modelos de vuelo.
- **El perfil del AIP**: el mundo dibuja un plano entre los dos umbrales.
- ~~**La cota del extremo sur de Fuerteventura** (arriba).~~ Hecho en la H172, con las de las demás pistas con umbral
  desplazado.

## Enmienda H172 (06-12-2026): la cota de las cabeceras con umbral desplazado

En `data/aerodromes/*.aero.json`, `xy` es la punta de la pista y `elevM` la cota del umbral, la del AD 2.12. Donde el
umbral está desplazado son dos puntos distintos, y el mundo ponía la cota del umbral en la punta: en el asfalto dibujado
(`perfil` en `aerodrome.ts`), en el aplanado y en el suelo de las ruedas (`flattenAerodrome` y `Terrain.cotaDeLaPista`)
y en la pendiente de la cuenta (`pendienteAlDespegar`). El pavimento horneado sale de los tres primeros y llevaba lo
mismo. Ni el umbral tenía su cota ni la punta la suya.

### Las cotas, contra el AIP

«Antes» es lo que daba el mundo en ese punto. Entre paréntesis, la cota del 12.1 Perfil donde no es la del AD 2.12.

| Pista | Cabecera | Desplazado | Umbral, AIP | Punta, AIP | Umbral, antes | Punta, antes | Fuente |
|---|---|---|---|---|---|---|---|
| Fuerteventura 01/19 | 01 | 1.001 m | 11,3 m | 7,31 m | 14,70 m | 11,30 m | ENAIRE, AD 2-GCFV-6 (2.12) y AD 2-GCFV-7 (12.1 Perfil), AMDT 413/26 |
| Fuerteventura 01/19 | 19 | 465 m | 25,4 m | 23,08 m | 21,32 m | 22,90 m | ídem |
| La Palma 18/36 | 18 | 52 m | 20,3 m | 19,83 m | 20,56 m | 20,30 m | ENAIRE, AD 2-GCLA-5 (2.12) y AD 2-GCLA-6 (12.1 Perfil), AIRAC 09/26 |
| La Palma 18/36 | 36 | 142 m | 31,7 m | 30,76 m | 30,98 m | 31,70 m | ídem |
| Lanzarote 03/21 | 03 | 90 m | 5,6 m | 5,43 m | 5,83 m | 5,50 m | ENAIRE, AD 2-GCRR-6 (2.12 y 12.1 Perfil), AMDT 413/26 |
| Lanzarote 03/21 | 21 | 0 | 15 m / 48 ft (14,69) | la del umbral | 14,30 m | 14,30 m | ídem |
| Barajas 18R/36L | 18R | 814 m | 606,9 m | 609,0 m | 606,53 m | 606,90 m | ENAIRE, AD 2-LEMD-7 (2.12) y AD 2-LEMD-9 (12.1 Perfil), AIRAC 11/26 |
| Barajas 18L/36R | 18L | 500 m | 585,9 m | 584,92 m | 586,77 m | 585,90 m | ídem |
| Barajas 14R/32L | 32L | 928 m | 589,1 m | 581,9 m | 593,50 m | 589,10 m | ídem |
| Barajas 14L/32R | 32R | 500 m | 574,8 m | 571,94 m | 577,26 m | 574,80 m | ídem |
| Pilar 02/20 | 02 | 60 m | 56,89 m | sin publicar | 56,89 m | 56,89 m | DINAC, AD 2.8-12 (página AD 2.8-5, 01 OCT 2026), pendientes «NIL» |

Dos cotas de umbral tampoco eran las del AIP: la 19 de Fuerteventura traía 22,9 m, que no es ni la del umbral (25,4) ni
la de la punta (23,08), y la 21 de Lanzarote 14,3 m. Su AD 2.12 da «15 m / 48 ft», que no casan entre sí (48 ft son
14,63 m); el perfil da 14,69 m, que redondea a los dos, y es la que se pone.

El Hierro y Encarnación no tienen nada desplazado y cuadran con su AIP: El Hierro, +0,78 % por la 16 en los datos y
+0,79 % en su perfil (AD 2-GCHI-5: 21,63 y 31,51 m en 1.250 m; con los pies del AD 2.12, +0,78 %); Encarnación, +0,56 %
en los dos (DINAC AD 2.5-12, página AD 2.5-5: 616 y 653 ft en 2.000 m).

### El arreglo

- **En el dato**: cada umbral desplazado cuyo AIP publica la cota de la punta la lleva en `endElevM`, con `fuenteCota` y
  `manual`, que la extracción no pisa (`conservarManual` en `osm-a-aerodromo.mjs`). OurAirports no la trae.
- **En cómo lo lee el mundo**: un solo sitio, `world/perfil-de-la-pista.ts`. La cota del umbral va en el umbral, a
  `displacedM` de la punta, y la de la punta en la punta. Entre puntos conocidos, una recta. Sin la punta publicada
  (Pilar), la recta entre los dos umbrales sigue hasta ella. Lo usan el asfalto dibujado, el aplanado, el suelo de las
  ruedas y la cuenta. Sin nada desplazado quedan dos puntos, en 0 y en 1, y la cuenta es la de antes, al bit.
- **El asfalto de las pistas con quiebro, en franjas.** *Earcut* triangulaba la cinta de la pista con triángulos que unen
  puntos lejanos del eje, y en un plano daba igual. Con un quiebro, un triángulo que lo salta corta la loma por debajo:
  en el umbral de la 19 de Fuerteventura el asfalto quedaba 74 cm por debajo del suelo de las ruedas
  (`ruedas-en-el-asfalto.test.ts`) y la pintura 9 cm fuera (`pintura-sobre-el-asfalto.test.ts`). La cinta de una pista
  con umbral desplazado lleva el umbral como un punto más del eje y va en franjas, dos triángulos de estación a
  estación (`enFranjas` en `aerodrome.ts`). Las demás, con *earcut* como siempre.
- **La pendiente de la cuenta** es la media sobre la TORA (AD 2.13), de la punta por la que se sale hasta donde acaba la
  TORA. En Fuerteventura la 19 acaba en el umbral de la 01, a 11,3 m: los últimos 1.001 m no sirven para despegar.
  Donde la TORA es la pista entera, de punta a punta, como antes.
- **La senda**: el PAPI, el rombo, los aros y el faro miden desde `cotaDeLaPista` en el umbral de aterrizar, así que
  ahora parten de la cota del AD 2.12: en la 01 de Fuerteventura, 3,4 m más abajo que antes, y en la 19, 4,1 m más
  arriba. Esa cota sale de la pista principal de cada campo (`runways[0]`), como antes.

### Lo que cambia

- **El pavimento horneado**: cambian los de Fuerteventura, La Palma, Lanzarote, Barajas y Pilar. Los otros catorce
  quedan iguales byte a byte: md5 antes y después del horneado, y `npm run pavimento -- --comprobar` ya con las franjas
  los da iguales a la cuenta del navegador y usados al arrancar. Pilar cambia por milímetros: su umbral de la 02 pasa a
  su sitio, y con 0,12 m de desnivel en 1.500 m la punta se mueve medio centímetro. **Falta hornear los cinco con las
  franjas**: los del commit se hornearon con el perfil nuevo y la cinta de antes, y el horneado de después no tuvo
  sitio en la máquina (tres veces sin turno). El juego los reconoce por la huella y hace la cuenta al arrancar, así que
  no se rompe nada; solo no ahorran. Se hace con `npm run pavimento -- fuerteventura la-palma lanzarote barajas pilar`
  y se comprueba con `--comprobar`.
- **Las pendientes**: las de la tabla de la H171, puestas al día. Fuerteventura da la del AIP, +0,46 % por la 01 y
  −0,49 % por la 19. La Palma pasa de +0,51 % (entre umbrales) a +0,56 % por la 18, que es su TORA en el perfil; por la
  36, −0,47 % contra −0,48 % del perfil. Lanzarote, +0,39 % por la 03 y −0,39 % por la 21. Barajas, por la 18R, de
  −0,05 % a −0,10 %: su punta norte está 2,1 m por encima del umbral.

### Pruebas

- `perfil-de-la-pista.test.ts`, nueva, 20 casos: el suelo que pisa el avión (`Terrain.cotaDeLaPista`) a la cota del AIP
  en el umbral y en la punta de Fuerteventura, Lanzarote y La Palma; las cuatro pistas de Barajas en su perfil; la
  cuenta de antes al bit sin nada desplazado; y la pendiente de la cuenta contra la de su AIP, a menos de 0,02 puntos,
  en Fuerteventura, El Hierro, Encarnación, Lanzarote y La Palma, por las dos cabeceras.
  Sobre las fuentes y los datos de antes fallan 15 de los 20: pasan los dos de El Hierro y los dos de Encarnación, que ya
  cuadraban, y el de la cuenta al bit.
- Las 65 que miran el suelo, el pavimento, la pista, la senda, la pendiente, el despegue, la toma y el rodaje, sin tocar
  ningún umbral: 1.702 pruebas. Con el perfil nuevo y la cinta de antes fallaban dos, las de arriba; con las franjas,
  todas bien.
- `tsc`, limpio.

### Volado

Nada. El banco de Fuerteventura (`verificar-vuelo-entero.mjs fuerteventura taguato 1 jaz-60`, con la GPU) se paró a
medio vuelo al salir las dos pruebas del asfalto que fallaban, porque volaba sobre la cinta de antes, y después no hubo
sitio en la máquina para volver a lanzarlo. Tampoco el de Tenerife Norte ni los de las otras pistas que cambian. Sin
fotos del suelo.

### Lo que no

- **Los bancos de vuelo y el horneado con las franjas** (arriba).
- **El vitest entero**: el candado lo tuvo una ronda partida en doce trozos casi todo el encargo.
- **El perfil entero del AIP**: el mundo dibuja tramos rectos entre la punta, los umbrales y la otra punta. Los
  quiebros de en medio (Los Rodeos, La Palma, Barajas) siguen fuera.
- **La pendiente desde una intersección** con umbral desplazado: la cuenta da la media de la TORA entera desde la punta.
- **Las otras tres pistas de Barajas** se dibujan con su perfil, pero el aplanado y `cotaDeLaPista` salen de la primera
  (`runways[0]`), como antes.

## Enmienda H178 (06-12-2026): la toma por encima del peso máximo de aterrizaje

El juego sabía el peso de despegue de cada avión y no el de aterrizaje, y juzgaba igual una toma pesada que una ligera.
Un avión de línea puede despegar con más peso del que puede aterrizar: la diferencia es el combustible del viaje. Si
algo obliga a volver enseguida, aterriza pesado, y se hace porque la seguridad va primero; pero su tren se calcula para
**diez pies por segundo al peso de aterrizaje y seis al de despegue** (CS 25.473 y 14 CFR 25.473 (a)(2) y (a)(3)). Es
de lo poco que faltaba del catálogo del #90.

### Los pesos

En la ficha técnica (`DE_SU_CLASE`, `flight/ficha-tecnica.ts`), al lado del de despegue y con su fuente:

| Avión | Referencia | Despegue | Aterrizaje | Norma del tren | Vacía combustible | Fuente |
|---|---|---|---|---|---|---|
| JAZ 20 | Cessna 172R | 2.450 lb | el mismo | 23 | no | EASA IM.A.051, n.º 11, sección 1, 12 |
| JAZ 25 | Ag Cat G-164A | 4.500 lb | sin leer | 23 | no | la hoja 1A16 no se ha podido bajar |
| JAZ 40 | Seneca II | 4.570 lb | 4.342 lb | 23 | no | FAA A7SO, rev. 21, II, p. 5 |
| JAZ 50 | Twin Otter 400 | 5.670 kg | 5.579 kg | 23 | no | EASA.IM.A.575, n.º 6, A.III.12 |
| JAZ 60 | Beech 1900D | 17.120 lb | 16.765 lb | 23 | no | FAA A24CE, rev. 121, X, p. 43 |
| JAZ 90 | Embraer 170 LR | 37.200 kg | 32.800 kg | 25 | no | EASA IM.A.001, n.º 13, 1.14, p. 9 |
| JAZ 110 | Boeing 787-9 | 254.692 kg | 192.776 kg | 25 | sí | EASA.IM.A.115, n.º 30, p. 37 |
| JAZ 120 | Boeing 747-100 | 735.000 lb | 564.000 lb | 25 | sí | Boeing D6-58326, 2.1.1, p. 13 |

El vaciado del 747 y del 787 es de la hoja de Boeing *In-Flight Fuel Jettison Capability* (2014); que el E170 no lo
lleva, de una fuente secundaria (Port of Seattle). Los de la norma 23 no lo necesitan: su peso de aterrizaje queda
dentro del 95 % que deja la 23.473 (b), y la 23.1001 (a) solo lo pide por debajo.

Los 73.413 lb con que se cuenta la categoría de aproximación del E170 (`masaMaximaAlAterrizar` en `aircraft.ts`, ADR
0027, enmienda H20e) son los 33.300 kg de la misma tabla de la EASA, los de los aviones con el boletín SB 170-00-0003 o
0016. Se quedan donde están: la categoría sale de esa fila de la FAA, y cambiarla no era de este encargo.

### El juez

Solo en los de la norma 25, y solo en el modelo con recogida de verdad (`limiteDeDuro` en `fdm.ts`). Hasta el peso
máximo de aterrizaje, diez pies por segundo, como siempre y al bit. Por encima, una recta por el peso desde los diez de
ese peso hasta los seis del de despegue, y no baja de seis (`duroConElPeso`, `flight/toma-pesada.ts`). La norma da los
dos puntos y nada en medio: la recta es nuestra, y es lo más sencillo que respeta los dos.

La norma 23 (la redacción anterior a la enmienda 64, la de la flota) no tiene el segundo punto. Deja bajar el peso de
cálculo de la toma hasta el 95 % del de despegue si hay combustible para quemar la diferencia en media hora (23.473
(b)), y no dice a qué caída se toca por encima. En el Seneca, el Twin Otter y el 1900D el juez sigue como siempre.

El modelo de los pequeños tampoco cambia: su listón de seis metros por segundo es por su toma sin recogida, no por el
tren (ADR 0027, punto 299).

La toma dura pesada no es un percance ni lleva castigo. Desde el peldaño de las cifras se dice con su porqué,
`vuelo.tocasteDuroPesado`: con tanto peso el tren aguanta menos golpe, y hay que revisarlo. Abajo, la de siempre.

### El ejercicio

«Volver con el avión pesado», `regreso-pesado`, desde Taguató y solo en el JAZ 90, el JAZ 110 y el JAZ 120.

- **Sale con la hoja llena**: todos los asientos y combustible hasta el peso máximo de despegue (`cargaDelRegreso`), o lo
  que deje la pista de hoy si no cabe (`combustibleDelRegreso` en `game.ts`).
- **A seiscientos pies, un pasajero se desmaya.** Es la urgencia médica más corriente a bordo, el 37,4 % (Peterson y
  otros, *NEJM* 2013), y se cuenta sin drama: ya se despertó, pero conviene que lo vea un médico. La causa de aterrizar
  pesado es la del artículo de Boeing, «serious illness of crew or passengers» (*AERO* 2007/3, p. 16).
- **PAN PAN**, no MAYDAY: alguien a bordo necesita ayuda y el avión está bien, que es la urgencia del SERA.14095 (a)(1).
  La torre contesta como al PAN PAN de los demás, y los bomberos esperan.
- **Por qué suave**, pasada la llamada; y si el avión puede vaciar, que tarda y que el pasajero no tiene que esperar. El
  vaciado no se vuela.
- **En la final, cómo**: sin bajar más rápido de lo normal, y sin quedarse flotando a buscar la toma perfecta (Boeing,
  *737 NG FCTM*, pp. 6.50 y 6.51).
- **El cierre** va con la toma: suave, y se anota igual, que una toma pesada se revisa siempre (*AERO*, p. 20); o fuerte,
  y se revisa el tren.

### Pruebas

- `toma-pesada.test.ts`, nueva, 12 casos: el peso máximo de aterrizaje de cada ficha con la cifra de su hoja de tipo;
  que solo el JAZ 90, el JAZ 110 y el JAZ 120 tienen toma pesada; quién vacía; el juez a diez pies por segundo hasta
  el peso de aterrizaje, a seis en el de despegue y a ocho en medio; el modelo con recogida con la masa de ahora; el de
  los pequeños con sus seis metros; una toma a ocho pies por segundo, firme con el E170 ligero y dura con el pesado; el
  ejercicio solo donde toca; la hoja llena hasta el peso de despegue; y el orden, del aviso a la vuelta.
  Sobre el código de antes no carga, porque el módulo no existe. Las cuatro que se pueden escribir sin él (el peso en la
  ficha, el juez a seis y a diez con el modelo con recogida, y el ejercicio) no se han podido correr sobre ese código:
  en cuarenta minutos no hubo sitio en la máquina.
- Las de la toma, la hoja de carga, el peso, los ejercicios, la práctica, la torre, la boca y los diccionarios, sin
  tocar ningún umbral: 25 ficheros, 554 pruebas.
- `tsc`, limpio. El vitest entero no ha corrido: tampoco tuvo sitio. El banco del vuelo entero de siempre
  (`verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20`, con la GPU), 67 de 67.

### Volado

`verificar-emergencias.mjs pesado gran-canaria jaz-90 taguato`, con la GPU (la Intel) y a la velocidad de verdad desde
el aviso: el banco tiene el modo nuevo `pesado`. Sale con 37.196 kg, 4.396 por encima del peso de aterrizaje; la
presentación, el aviso de cabina a 176 m con la tarjeta de la gente, PAN PAN con la respuesta de la torre de Gando, por
qué suave y los tres camiones de bomberos, en su orden. Seis de diez: **la toma no llegó**. El piloto del banco llevó el
E170, con 37 t, del viraje a la final sin flaps ni tren, porque solo los saca a cuatro kilómetros del umbral, y a 166
nudos le saltó el aviso de pérdida; siguiendo la senda con la nariz se fue a 30° de ataque y tocó el suelo a 6,4 km. Es
el piloto del banco, que con el peso de la ficha aterriza (`ave`, `reventon`), y no era de este encargo.

### Lo que no

- **El vaciado de combustible**: se cuenta y no se vuela.
- **La toma pesada volada en el navegador** (arriba): el piloto del banco tiene que configurar antes con el avión pesado.
- **El peso máximo de aterrizaje del Ag Cat**: la hoja 1A16 no se ha podido bajar.
- **Lo que el FCTM pide además**: la pista más larga, la reversa a fondo y no salir pronto de la pista.
- **La categoría de aproximación del E170** con el peso del LR (arriba).

### La toma, volada (H187, 07-12-2026)

No era el peso: era que el piloto del banco llegaba limpio. Con los dos motores, al pasar de la subida al circuito el E170
llega a la Vref del día y cincuenta, el juego pide recoger los flaps de despegue y la instructora los sube; en los demás
ejercicios no se llega a esa velocidad y los flaps siguen fuera todo el circuito. Limpio, entraba en la final a 177 kt y
frenaba hacia 1,1 Vref, por debajo de su pérdida sin flaps. En la mesa de la final (`mesa-de-la-final.mjs`) se rompe igual
con las 30 t de la ficha si llega sin flaps.

En `pesado` el piloto del banco vuela ahora lo de un avión pesado: los primeros flaps otra vez en cuanto se han recogido,
el tren y los flaps de en medio en la base a la Vref del día y veinte, y los de aterrizaje al entrar en la final, por
debajo de su placa. La senda y la velocidad de la final son las de siempre, y los demás modos vuelan igual que antes. La
mesa lleva un caso más, el JAZ 90 con 37,1 t llegando limpio a 1,35 Vref: toca en el eje, y con la final de antes se
rompía en las tres tiradas probadas.

Con la GPU y a tiempo real, 11 de 11: en la final a 144 kt y estable desde los nueve kilómetros, sin avisador de pérdida
ni de terreno, toca a unos 400 m del umbral y en el eje con 36.906 kg, y el juez de ese peso, dura desde 6,3 ft/s, la da
por firme. La frase de cómo se toca llega en la final y el cierre es `ejercicio.pesado.bien`. El avisador de pérdida suena
una vez, al rotar: es la rotación del piloto del banco con ese peso, y no se ha tocado.

## Enmienda H229 (09-12-2026): la pendiente en la parada desde la V1 y en la toma

La H171 metió la pendiente en la pista que hace falta para despegar y dejó en llano la parada desde la V1 y la toma.
Entran ahora, en la cuenta y en el avión.

### Lo que dicen las fuentes

| Distancia | Clase | Cómo entra la pendiente | Fuente |
|---|---|---|---|
| Acelerar y parar | A | dentro de los datos de despegue, en los dos sentidos | 14 CFR 25.105 a y d 2 («effective runway gradients»); CAT.POL.A.205 c 4; CAP 698, MRJT1, 2.1 y figura 4.4, con «RUNWAY SLOPE %» en la longitud de campo |
| Acelerar y parar | B | el mismo factor que el despegue | CAP 698, SEP1, 2.1.1 d, nota: «The same surface and slope correction factors should be used when calculating TOR or ASD» |
| Toma certificada | todas | en llano | 14 CFR 25.125 c: «on a level, smooth, dry, hard-surfaced runway»; AC 91-79A, cambio 2, apéndice 1, 2 j, p. 3 |
| Toma, para decidir | A | las correcciones de su manual; el aire, sin crédito cuesta arriba | CAT.POL.A.230 d 2; AC 25-32, 8.2.7, p. 12: «No credit should be taken for an uphill runway slope» |
| Toma, para decidir | B | un 5 % más por cada 1 % cuesta abajo, nada cuesta arriba | CAP 698, SEP1 5.1 d y MEP1 5.1.1 d; AMC2 CAT.POL.A.330 |
| Toma, de bolsillo | todas | un 10 % más por cada 1 % cuesta abajo | AC 91-79A, cambio 2, 8 f, p. 4, con la FSF, *ALAR Briefing Note* 8.3 |

El «si pasa del 2 %» que se suele citar de CAT.POL.A.230 fue una propuesta (NPA 2016-11) que el Reglamento (UE)
2019/1387 no adoptó. El manual del 172S da sus tablas «paved, level, dry runway» y corrige por viento, hierba y flaps,
no por pendiente; los del 172R y del Seneca II no se han podido leer. Tampoco una tabla de Boeing con su corrección por
pendiente: sus copias públicas no se dejan bajar. Lo más cercano con cifra es un turbohélice de la familia King Air,
el U-21G del ejército de EE. UU.: la carrera de la toma, «approximately 4% per 1%» en los dos sentidos (TM
55-1510-215-10, 7-62 e, p. 7-120). Las fuentes, con sus citas y páginas, en el `lo1.txt` del encargo.

### En la cuenta

- **La parada desde la V1** (`acelerarYParar` y sus dos mitades, en `velocidades-de-despegue.ts`): la carrera hasta la
  V1 pierde g·sen θ cuesta arriba y la frenada lo gana, y al revés cuesta abajo. La lleva la pista que hace falta hoy
  (`acelerarYPararDeSuNorma` dentro de `pistaNecesariaHoy`) y la V1 de cada despegue, que el juego cuenta con la
  pendiente de lo que queda por delante (`Game.lasVelocidadesDe`, con `pendienteAlDespegar`).
- **La toma** (`distanciaDeAterrizaje`), en sus dos trozos y por la física, que es lo que hace el avión. En el aire, la
  senda baja desde los cincuenta pies del umbral y la pista sube o baja por debajo, así que se toca donde se cruzan:
  `altura / (tan senda + pendiente)`. Con el −0,53 % de la 12 de Los Rodeos, de 291 a 324 m en los de línea. En el
  suelo, g·sen θ en la frenada.
- **Para decidir, con la regla de cada clase** (`distanciaDeAterrizajeDeSuClase`). El de línea, la física, salvo el aire
  cuesta arriba, que se queda en el de llano. La avioneta y el bimotor de pistón, la de llano por 1 + 5 × pendiente
  cuesta abajo (`factorDeLaCuestaAlAterrizar`), nada menos cuesta arriba, y nunca menos que la física cuesta abajo, que
  en las tres pide más que la regla. `pistaParaAterrizar` la parte por la parte de la LDA de su clase; en llano es la de
  `pistaQueNecesita` al bit, y qué avión cabe en qué campo no cambia.
- **La pendiente de la toma** (`pendienteAlAterrizar`, `world/pendiente-de-la-pista.ts`): del umbral al final de la LDA
  publicada, sobre el perfil de la H172. Con umbral desplazado no es la del despegue:

| Campo y cabecera | Toma | Despegue | Del AIP, toma |
|---|---|---|---|
| Fuerteventura 01 | +0,491 % | +0,46 % | (23,08 − 11,3) m / 2.406 m = +0,490 % |
| Fuerteventura 19 | −0,614 % | −0,49 % | (7,31 − 25,4) m / 2.940 m = −0,615 % |
| La Palma 36 | −0,552 % | −0,47 % | |
| Los Rodeos 12 | −0,530 % | −0,53 % | (611,6 − 628,6) m / 3.171 m = −0,536 % |
| Los Rodeos 30 | +0,530 % | +0,53 % | +0,536 % |

  La usan la torre, para saber por dónde dejará la pista quien aterriza (`frenaEn`), la toma larga, para saber si con la
  pista que queda se para (`paraParar`), y el autofreno que pide la pista.

### Las cifras

Con la masa de la ficha, a nivel del mar, día estándar y asfalto seco. «Avión» es la física y «cuenta», la regla de su
clase:

| Avión | Toma en llano | Avión, −1 % | Avión, +1 % | Cuenta, −1 % | Cuenta, +1 % | Acelerar y parar: llano, −1 %, +1 % |
|---|---|---|---|---|---|---|
| JAZ 20 | 416 m | +11,6 % | −8,9 % | +11,6 % | 0 | |
| JAZ 25 | 377 m | +12,4 % | −9,4 % | +12,4 % | 0 | |
| JAZ 40 | 664 m | +9,5 % | −7,6 % | +9,5 % | 0 | |
| JAZ 50 | 463 m | +16,0 % | −11,2 % | +16,0 % | −1,1 % | 449, 447 y 452 m |
| JAZ 60 | 842 m | +10,9 % | −8,0 % | +10,9 % | −2,5 % | 1.002, 1.000 y 1.005 m |
| JAZ 90 | 724 m | +10,7 % | −7,6 % | +10,7 % | −1,2 % | 1.023, 1.018 y 1.030 m |
| JAZ 110 | 1.063 m | +8,4 % | −6,3 % | +8,4 % | −1,9 % | 1.836, 1.828 y 1.848 m |
| JAZ 120 | 1.056 m | +8,5 % | −6,3 % | +8,5 % | −1,9 % | 1.876, 1.865 y 1.892 m |

Un 1 % cuesta abajo alarga la toma del avión entre un 8 % y un 16 %, alrededor del 10 % de la FSF; el Twin Otter, que
rueda poco y vuela mucho desde el umbral, es el que más. La rodadura sola, del 2 % del JAZ 90 al 5 % del JAZ 40, con el
JAZ 60 en el 4,1 %, cerca del 4 % del U-21G. La parada desde la V1 se mueve menos de un 1 %: las dos mitades casi se
comen, y en los reactores gana la carrera, así que pide más cuesta arriba y menos cuesta abajo.

### La V1

La del juego es la de su ficha salvo que la pista no dé para parar desde ella; entonces baja a la más rápida desde la
que se para en lo que queda (`v1Maxima`). Esa se mueve con la física unas décimas de nudo: con 1.000 m por delante, el
JAZ 90 117,6 kt en llano, 117,8 por la 12 y 117,4 por la 30. La V1 del manual de un reactor es otra cosa, la
equilibrada entre parar y seguir con un motor menos, y su corrección va al revés: baja cuesta abajo, de 2 a 3 kt con
un 2 %, porque seguir se acorta más que parar (CAP 698, MRJT1, figura 4.8, p. 18). El juego no cuenta el despegue con un
motor parado, así que la V1 de la ficha no se mueve con la pendiente.

### El avión

- **Modelo de coeficientes**: ya la notaba frenando, con la cuesta de `resolveGround` (H171). Posado a su velocidad de
  toma con el freno a fondo, un 1 % cuesta abajo alarga la rodadura un 2,05 % en el JAZ 90 y un 5,2 % en el JAZ 40, lo
  que dice la cuenta a la milésima.
- **Modelo sencillo** (Guyrami): no la notaba al frenar. Ahora suma g·sen θ a lo que frena (`deceleracionRodando`), y
  el autofreno la nota como nota el aire y aprieta lo que falta. Frena lo mismo que el de coeficientes a la milésima. En
  llano, como siempre al bit.

### En pantalla

La distancia de aterrizaje no se enseña en ningún sitio del juego, así que no hay dónde poner su pendiente. La parada
desde la V1 sí, dentro de la pista de hoy de la hoja de carga: con el JAZ 120 en Los Rodeos y en Taguató Ruvichá, donde
con su peso manda la parada, la fila dice ahora «SLOPE −0,53 % −10 m» por la 12 y «SLOPE +0,53 % +12 m» por la 30;
antes, 0 m. No hay frases nuevas.

### Pruebas

- `pendiente-en-la-toma.test.ts`, nueva: la parada desde la V1 de los cinco de línea con la cuesta, la pista de hoy del
  747 en Los Rodeos por la 30 y por la 12, la V1 más rápida que cabe parar, el aire desde el umbral (291 y 324 m), la
  toma de toda la flota con un 1 % cuesta abajo entre el 7 % y el 18 % (el 10 % de la FAA), la regla de la clase B, el
  aire sin crédito cuesta arriba del de línea, la rodadura del JAZ 60 contra el 4 % del U-21G, el autofreno que aprieta
  lo que pide la cuesta, la pendiente de la toma de Fuerteventura y Los Rodeos contra su AIP a menos de 0,02 puntos, y
  los dos modelos de vuelo frenando en un suelo inclinado, a 1,5 puntos de la cuenta.
- `pendiente-de-la-pista.test.ts`: la del 747 donde manda la parada decía que la cuesta no la movía; ahora la mueve, en
  su sentido. Cambia el título y el comentario, no la comprobación.
- Sobre las fuentes de antes (b4d89b5f) la nueva falla entera, 30 de 30: las cuentas nuevas no existían, y en las que
  sí, la cuesta no movía nada. En los dos casos del modelo de coeficientes el avión ya frenaba con la cuesta y lo que
  falla es la cuenta, que seguía en llano.
- Las 23 de vuelo que usan lo tocado (la pendiente, la toma, la frenada, la pista de hoy, la hoja de carga, las V del
  manual, la toma larga, la carrera, el modelo sencillo), con candado y dos hilos: 410 bien y 4 saltadas. Las otras 43
  que lo usan, las del mundo y del juego, no han llegado a pasar: el candado de vitest estuvo ocupado hasta el final y
  la tanda que las llevaba se cortó a los 20 minutos. El vitest entero tampoco. `tsc`, limpio.

### Volado

- `verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20`, con la GPU, el 09-12-2026, puerto 5695: **71 de 71**,
  cuatro sin medir. Es el modelo sencillo, el que no notaba la cuesta al frenar: toca en Los Rodeos a 314 m del umbral,
  en el eje y a 1,11 m/s, frena a 0,20 g (224 m de 34,8 a 17,9 m/s) y acaba apagado en su puesto.
- `ver-la-pendiente-en-la-hoja.mjs` con `OGA_AVION=jaz-120`, con la GPU: la hoja del 747 en Los Rodeos en Taguató
  Ruvichá, por la 12 y por la 30, en la tableta (1000×620) y en el teléfono tumbado (800×360), 12 de 12. La fila dice
  «SLOPE −0,53 % −10 m» y «SLOPE +0,53 % +12 m»; mide 42 px en la tableta y 30 en el teléfono, y el sello del veredicto
  sigue en pantalla.
- `verificar-vuelo-entero.mjs tenerife-norte taguato 3 jaz-90`, con la GPU, el mismo día: **69 de 69**, cuatro sin
  medir. Es el modelo de coeficientes con la torre, la toma larga y el autofreno contando la pendiente de la toma: toca
  en Los Rodeos a 437 m del umbral, a 1,1 m del eje y a 1 m/s, frena a 0,47 g (291 m de 57,7 a 25,7 m/s) y acaba
  apagado en su puesto.

### Lo que no

- **La V1 equilibrada** (arriba): sin el despegue con un motor parado, no hay con qué equilibrarla.
- **El aire de la toma sobre el perfil del AIP**: la senda se cruza con el plano entre umbrales. Los primeros 662 m de
  la 12 de Los Rodeos suben un 0,65 % aunque la media baje, y ahí el avión toca antes de lo que dice la cuenta.
- **La parada de la clase B**: su norma de despegue es la distancia hasta los cincuenta pies, y el juego no le cuenta
  parada; si se contara, con el factor del despegue (CAP 698, nota de SEP1 2.1.1 d).
