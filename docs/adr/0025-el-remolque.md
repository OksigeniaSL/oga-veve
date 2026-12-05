# ADR 0025 — El remolque: se sale empujado de un puesto de contacto

**Fecha**: 2026-11-10 · **Estado**: aceptada; hecho también en el tráfico · **Corrige**: [ADR 0023](0023-el-vuelo-largo-por-capitulos-y-con-saltos.md), «No hay remolque»

## Contexto

Hasta hoy, en todo el juego, los aviones salían de los puestos de frente. Lo decían los comentarios del vuelo de línea,
de la megafonía y del primer capítulo del viaje largo, y el ADR 0023 lo dejaba escrito: «los puestos del juego son de
salir de frente, y el T5 también. Queda dicho y sin hacer».

Y no es lo que pasa. Un avión de línea que embarca pegado a la terminal aparca **con el morro hacia el edificio**, y de
ahí no sale solo: desde la cabina no se ve lo que hay detrás, y para ir marcha atrás con las reversas —el «powerback», que
existe y casi ningún aeropuerto deja usar— el chorro iría contra la terminal, la pasarela y la gente de tierra. Le empuja un
tractor hasta la calle de rodaje. Es de lo primero que ve
quien se sube a un avión, y quien lo aprenda aquí tiene que reconocerlo ese día (AGENTS.md, regla 4). El dueño lo quiere
en todo el juego. Esta es la primera mitad: los vuelos de pasaje, en los que el avión lo lleva su tripulación y Ara mira
por la ventanilla. La segunda —quien juega pilotando un avión de línea, y el tráfico— queda para otro encargo, con las
piezas comunes ya hechas.

## Decisión

### Qué puesto es de remolque, y hacia dónde mira el avión

- **Los de contacto, y solo con un avión de línea** (`saleConRemolque` en `world/remolque.ts`). Un puesto es de contacto
  si, con el avión puesto en él, el morro queda pegado a un edificio sin meterse: entre cinco y cincuenta metros de la
  pared más cercana —lo que alcanza una pasarela desde su rótula, más el trozo de plataforma hasta la fachada—. El avión
  se pone con su centro en el punto del puesto, así que el morro queda a medio largo; el largo sale de la batalla,
  multiplicada por dos y medio, que es lo que dan los de verdad con un par de metros de error. (Desde el 16-11-2026,
  con la rueda de morro en el punto y desde la puerta, hasta setenta y nueve metros: ver «La rueda de morro en el punto del
  puesto».) Una avioneta en la
  plataforma de aviación general sigue saliendo de frente: cada aparato hace lo que hace ese aparato.
- **Y solo en un campo que embarca por pasarela** (`edificiosDePasarela`, `Aerodrome.pasarelas`): ver «Los campos con
  pasarelas», más abajo. La regla de los cincuenta metros sola tomaba por pasarela cualquier edificio junto a una
  plataforma.
- **Con el morro al edificio** (`rumboEnElPuesto`): en el eje de la raya del puesto, que es la línea de entrada, si esa
  raya sale del puesto alejándose de la pared; si no, mirando a la pared más cercana.
- **Con pasaje, el plan elige puestos de contacto** (`PlanDeVuelo.deContacto`): para salir, el que menos se rueda entre
  ellos; para llegar, el más cercano rodando de los que, además, dejan las alas lejos de toda pared. Un avión de pasaje
  embarca y desembarca en la terminal. Si el campo no tiene ninguno para ese avión, se elige como siempre. Quien vuela su
  propio avión sigue con la regla de la avioneta, la de `puestosCandidatos`: eso es la segunda mitad. El T5 del primer
  capítulo ya venía pedido, y es de contacto.

### Por dónde va el empuje

`trayectoriaDelEmpuje`: el tren principal dibuja una recta hacia atrás por la raya del puesto, un arco y otra recta, que
es lo que hace un avión empujado, que no derrapa.

- **La calle** es donde la raya tuerce más de cuarenta grados respecto a la salida del puesto, buscando hasta un largo
  de avión y un tercio, y nunca menos de cuarenta metros; o, si la raya sale de espaldas y sigue recta por la
  plataforma, hasta donde acaba esa recta, con un tope de ciento veinte metros (ver «El empuje hasta la calle», más
  abajo). El morro acaba mirando hacia donde sigue la raya desde ahí, y el avión se queda en el eje de la calle, por
  detrás del cruce: luego rueda hacia delante y pasa por él.
- **El giro**, con la rueda de morro a cuarenta y cinco grados: un radio igual a la batalla en el tren principal, 25,8 m
  en el JAZ 110 y 11,5 en el JAZ 90. Si la calle está demasiado cerca, se cierra hasta los setenta grados, que un
  tractor sin barra hace y que queda dentro del tope con el pasador quitado; si ni así cabe, se empieza a girar desde el
  puesto. Ocho metros rectos al final, para dejar la rueda de morro derecha.
- **Si la raya sigue recta** más allá de ese alcance —un puesto que da a una calle de frente—, se empuja hasta dejar
  libre el puesto y se gira noventa grados, con el morro hacia el lado al que la raya tuerce después. Lo demás lo rueda
  el avión. Media vuelta —más de ciento cincuenta grados— no se empuja nunca.
- **A paso de persona**: un metro por segundo, acelerando y frenando a 0,12 m/s², que es lo que anda quien va al lado con
  el cable y lo que no se nota como tirón en el asiento. En el T5 son 62 metros y algo más de un minuto; en Los Rodeos,
  unos 40.

### El tractor, la persona y el orden

- **El tractor es uno sin barra** (*towbarless*): un chasis bajo con una cuna detrás que abraza la rueda de morro y la
  levanta, la cabina en una esquina y la baliza ámbar encima. Es el que más se usa hoy para empujar aviones de línea en
  los aeropuertos grandes —el Goldhofer AST, el TLD TPX—: no hace falta una barra para cada tipo de avión, se engancha y
  se suelta sin bajarse nadie a la rueda, y sirve igual para el fuselaje ancho que para el regional. De dos tamaños: de
  nueve metros por cuatro y pico con el JAZ 110, y de seis y medio por tres con el JAZ 90 (`tractorPara`). Se eligió uno
  solo y no también el de barra, que con los regionales también se usa, para que lo que se aprende sea una sola cosa.
- **La persona de tierra**, con chaleco, casco blanco y cascos de oír, enchufada al avión por un cable junto a la rueda
  de morro, camina al lado, a la izquierda del avión, que es el lado de la comandante. Al final quita el pasador de la
  rueda de morro —el que deja la dirección en manos del tractor—, se aparta hacia la punta del ala izquierda, fuera de
  lo que barre el ala al echar a rodar —media envergadura y ocho metros—, lo enseña en alto con su cinta roja y saluda.
  Ese saludo es lo que devuelve el avión a sus pilotos. Saluda **a la altura de la ventanilla de Ara**
  (`Remolque.saludaA`), que es como lo ve el pasaje de verdad desde las ventanillas de delante del ala: en el primer
  banco, puesta a la altura de la cabina de mando, a cuarenta metros a un lado no entraba en lo que se ve por el
  cristal.
- **El orden es el de un vuelo de verdad** (`VueloDeLinea`, tramo `empujando`): puertas cerradas y toboganes armados →
  baliza encendida, tres segundos antes de que el tractor eche a andar → empuje, **con los motores arrancando empujando**
  —trece segundos después de encender la baliza, ya lejos de la pasarela y de la gente del puesto—, que es como se hace
  con un reactor en los aeropuertos grandes y lo que deja los motores asentados para cuando se suelta el tractor →
  parado, freno de aparcamiento → se suelta (baja la rueda, fuera el cable, fuera el pasador) → el tractor se aparta,
  primero hacia delante y luego hacia el lado del puesto, hasta quedar fuera del ala con holgura → la persona va a su
  sitio, enseña el pasador y saluda → rodaje. La tripulación no rueda hasta ese saludo.
- **Mientras empuja, el avión va donde lo lleva el tractor** (`Game.empujarElAvion`), por la trayectoria y a su paso, y
  no por sus motores ni sus frenos: no son ellos los que lo mueven.
- **La llegada no cambia de forma**: de frente hasta el puesto, con el señalero, y motores fuera. Lo nuevo es que, con
  pasaje, el puesto es de contacto, así que se entra con el morro al edificio.

### Lo que se ve y lo que se oye

- **Desde la ventanilla de Ara se nota que se va hacia atrás**: la terminal se aleja hacia delante. Y de noche, en
  Barajas, se tiene que leer igual: lo que tiene que verse va sin luz (`MeshBasicMaterial`), como los bastones del
  señalero —la baliza y los faros del tractor, que de verdad se encienden; las bandas reflectantes del chaleco y del
  casco, que de verdad brillan con los focos del avión; la cinta roja del pasador—; el chaleco, el casco y la pintura
  del tractor devuelven algo de luz, como lo pintado de alta visibilidad con los focos de la plataforma; y la persona va
  a una vez y seis décimas su tamaño, la escala de la bici de la granja. Lo que se conserva es el significado, no la
  escala.
- **Cuatro frases**, en dos charlas que solo salen si se sale empujado (`flight/charlas-del-remolque.ts`): Ara se da
  cuenta de que van hacia atrás y pregunta quién empuja, y la tripulante, a su lado, se lo cuenta; al final, Ara
  pregunta por la cinta roja del que saluda, y la tripulante le explica el pasador. Charlas y no momentos del guion
  porque, si se sale de frente, no hay nada que contar. Con calma: no es un aviso, es lo que pasa en cualquier
  aeropuerto cada pocos minutos.
- **Los motores se nombran cuando se oyen**, también empujando (`motoresYaEnMarcha`), no al acabar de empujar.

## Consecuencias

- El primer capítulo y «Viajá con Jazlyn» empiezan con el avión mirando al edificio, y su rodaje empieza un par de minutos
  más tarde: lo que dura el remolque, que es lo que dura de verdad. La salida de Los Rodeos de «Viajá con Jazlyn» es ahora
  un puesto de contacto, no el de la punta de la plataforma.
- Los guiones sin remolque no cambian: las charlas no salen y el tramo `empujando` no existe para ellos.
- Los bancos del primer capítulo y de «Viajá con Jazlyn» miran el empuje: que va hacia atrás, el orden, que acaba con el
  morro hacia la raya, que el tractor y la persona quedan fuera del ala y que nadie atraviesa nada. El del tercer
  capítulo mira que se llega de frente a un puesto de contacto.

## La segunda mitad: quien juega pilotando un avión de línea

### Qué aviones se empujan

- **Los que embarcan por pasarela** (`vaALaPasarela` en `flight/velocidades-en-tierra.ts`): los tres reactores. El
  JAZ 90 vuela como un E-170, el JAZ 110 «Tijereta» como un 787-9 y el JAZ 120 «Yvága» como un 747; los tres aparcan
  con el morro pegado a la terminal y los saca un tractor. (El encargo los nombraba al revés: el 787 es el JAZ 110 y el
  JAZ 120 es el cuatrimotor; se empujan los dos.)
- **El JAZ 60 no.** Vuela como un Beech 1900D: diecinueve plazas y una puerta con su propia escalerilla detrás del ala,
  a un metro del suelo, que ninguna pasarela alcanza. Embarca a pie en la plataforma y sale por sus medios. Sigue siendo
  «de línea» para rodar y para ir a un puesto de la terminal (`esDeLinea`), pero no es de pasarela. Las avionetas,
  tampoco: salen de frente de la plataforma de aviación general.
- `saleConRemolque` y los puestos de contacto del plan usan ya este criterio, también en los vuelos de pasaje, que solo
  usan reactores y no cambian.

### De dónde sale y adónde llega

- **Con un reactor, fuera del modo inicio, el plan elige puestos de contacto** (`PlanDeVuelo.deContacto` con
  `Game.quienJuegaSaleEmpujado`): para salir, el de contacto con el que menos se rueda hasta la cabecera, que es el
  criterio de `puestoDeSalida` y su queja de los quince minutos de rodaje; para llegar, el de contacto más cercano
  rodando donde quepan las alas. Se llega de frente, con el señalero. Las escenas del modo inicio guían el arranque
  paso a paso y no saben de tractores: con ellas, como antes.
- **Del puesto al que se llegó también se sale empujado** (`salirEmpujadoDeDondeSeLlego`): con el morro al edificio, la
  llave abre el tramo siguiente con los motores parados y engancha el tractor donde está el avión. Si no hay por dónde
  empujar, arranca como siempre.

### Cómo lo pide quien juega, y qué hace mientras

En una cabina de verdad se pide a tierra «remolque y puesta en marcha», se suelta el freno cuando lo pide la persona
de tierra, se arrancan los motores con su permiso empujando, y al acabar se pone el freno, se suelta el tractor y la
persona enseña el pasador. En el juego es **el mismo gesto que arrancar, en el mismo sitio**: la tarjeta de la fase de
arrancar y la llave del motor, sin otra máquina de fases (`tarjetaDelRemolque`, `pedirElRemolque`, `atenderAlRemolque`).

1. **En el puesto, primero la baliza**: la tarjeta de la fase es la baliza —la cúpula roja con sus rayos— con la tecla
   de la baliza, la coma, al lado, y su interruptor se ofrece con un latido (ver «El interruptor de la baliza»). La
   instructora: «Prendé la baliza: avisa a los de tierra que nos vamos a mover»; corta, que la tarjeta no puede pasar de
   dos líneas sin pisar el cuadro en una pantalla de 900 × 600. Tocar la tarjeta la enciende, igual que el interruptor o la tecla. La llave, sin baliza, suena a «así no» y
   no pide nada: **el tractor no empuja un avión con la baliza apagada**, como en cualquier aeropuerto.
2. **Con la baliza encendida**, la tarjeta pasa a ser el tractor —el avión visto desde arriba, el tractor en el morro
   y la flecha hacia atrás— con la tecla de la llave al lado, y se toca. La instructora: «Pedí el tractor: nos empuja
   para atrás hasta la calle». Si no se toca nada no pasa nada: el avión sigue enganchado y la tarjeta, puesta.
   **Al tocarla** (o con la llave), a los tres segundos —los mismos que la tripulación—, el tractor empuja; de Taguató
   para arriba, con el permiso de la torre por la radio. Si se apaga
   la baliza antes de que eche a andar, no echa a andar y vuelve la tarjeta de la baliza. Del freno de aparcamiento no
   hay mando en el juego: se suelta y se pone solo, a su hora.
3. **Empujando, vuelve la llave**: «El tractor nos lleva para atrás, porque desde la cabina no se ve lo que hay detrás.
   Mientras tanto, arrancá los motores». En el peldaño de cabina, la tarjeta de siempre, «Arrancá el motor», sin la voz
   de la instructora: lo dice la persona de tierra por el interfono (ver «La radio de tierra»).
4. **Si al acabar de empujar los motores siguen parados, el tractor espera** enganchado y con el freno puesto
   (`Remolque.esperaLosMotores`), con la tarjeta de la llave delante. Es lo de verdad: la persona de tierra sigue
   enchufada mientras se arranca, mirando los motores desde fuera, y no suelta hasta que la cabina le dice que están en
   marcha. La tripulación los arranca empujando y nunca llega a esperar.
5. **Con los motores en marcha y el tractor enganchado**, la fase se calla (`elRemolqueLlevaLaSalida`), como con el
   señalero en la llegada: diría «soltá el freno y andá», y eso no toca todavía. Queda el dibujo del tractor, sin tecla.
6. **El saludo**: la tarjeta del pasador con su cinta roja y, en los tres peldaños de abajo, la instructora: «Mirá a la
   izquierda: te enseña el pasador con su cinta roja y te saluda. Sin él, la rueda de adelante vuelve a ser tuya: ya
   podés rodar». En el de cabina, el dibujo, detrás del «Desconecto» de la persona de tierra.
7. **Libre**: vuelve la tarjeta de la fase, con su voz —«Soltá el freno y andá despacito»—, y se rueda hacia delante.

Hasta el saludo **el avión no se mueve más que con el tractor** (`empujarElAvion`): enganchado en el puesto, empujado,
y con el freno puesto al acabar. Lo que se toque del gas no lo mueve. Y el coche del sígame no sale mientras el tractor
está enganchado: iría por la raya, que va por detrás del avión.

### El interruptor de la baliza

La baliza era del motor: se encendía al arrancar, se apagaba al parar y, en el puesto, al pedir el tractor. Ahora tiene
**interruptor** (`flight/baliza.ts`), con su botón en la fila de los mandos que gobiernan el avión sin pilotarlo —el
piloto automático y el cartel del cinturón—, con el mismo dibujo que su tarjeta, y su tecla, la coma, que está en el
mismo sitio en el teclado español y en el americano. En todos los aviones, que todos la llevan.

- **En un reactor de verdad va en el panel del techo**, que el juego no tiene. Se pone con los otros interruptores de
  la pantalla: se simplifica dónde se ve, no lo que hace.
- **Y en la cabina en 3D, la primera de la fila de mandos del tablero**, a la izquierda del contacto, con el mismo
  dibujo: la fila se lee en el orden en que se usa, la baliza antes de arrancar y antes de que eche a andar el
  tractor. En los siete aviones, que la llevan todos; en la avioneta va de verdad en el tablero, y en el reactor es
  la misma simplificación que en la pantalla, que el techo desde el asiento no se alcanza. Sale del modelo
  (`modelos/comun.py`), como los otros mandos, y la comprueba `npm run botones`.
- **Lo mueven quien juega y el motor.** El motor, en sus dos cambios: al arrancar la enciende si no lo estaba y al
  parar la apaga, que es la señal para que la gente de tierra se acerque. Entre medias manda quien la mueve: apagada a
  mano con los motores en marcha, se queda apagada. Así, quien no la toca la tiene como antes, y nadie se queda
  volando sin ella por no saber que existe.
- **Donde manda es en el puesto de contacto**: sin ella el tractor no empuja, y es lo único que se le exige a quien
  juega. Arrancar sin remolque no la pide: la enciende el arranque. Pedirla también ahí pondría un paso más en cada
  salida de cada vuelo, en todos los peldaños, por algo que el juego ya enseña aquí con su porqué.
- **No es una espera sin salida**: la misma tarjeta que la pide la enciende con un toque, y el botón late mientras
  falta.
- **En el pasaje la mueve la tripulación**, como los motores: el botón no se enseña.
- **Y en un teléfono apaisado no tapa nada.** En la fila de arriba van la tarjeta de la fase, a la izquierda, y el
  piloto automático, el cinturón, la baliza, la radio, el volumen y el menú, a la derecha. Con la radio hablando no
  caben las dos frases: la tarjeta llega al 46 % del ancho y la radio al 36 %, y los botones se metían por debajo de la
  tarjeta, que se quedaba con sus toques. Pasaba en cada salida empujada mientras la megafonía decía lo de los
  toboganes. Mientras habla la radio, la tarjeta se queda en su dibujo —sigue latiendo y se toca— y la frase vuelve al
  callarse. Cede la tarjeta y no la radio porque la tarjeta tiene además el dibujo y la voz, y la radio no tiene otro
  canal que se vea. La frase se esconde solo a la vista: es el nombre del botón para un lector de pantalla.

### La radio de tierra

En una cabina de verdad, salir empujado son dos conversaciones: por la radio con el control, que da el permiso, y por
el cable del interfono con la persona de tierra, que lleva el tractor. El juego las tiene las dos, cada una donde toca.

- **El permiso, por la radio**, al pedir el tractor: la torre del campo, con su voz y tu indicativo delante, dice
  «pushback and start-up approved» (Doc 4444, 12.3.4.7, con la puesta en marcha, que es como se da cuando se piden las
  dos a la vez), y se escribe en la tira de la radio. Una vez por salida: apagar la baliza y volver a pedirlo no lo
  repite. **Y antes, la autorización de la ruta** —«cleared to Tenerife Sur»—, que es lo primero que se recibe en el
  puesto: se daba al arrancar, y saliendo empujado eso es al acabar el empuje, así que llegaba después del permiso y en
  el mismo instante que el «Desconecto» de la persona de tierra. De Taguató para arriba, como «cleared to», que es el otro permiso que se recibe en el puesto: la fraseología
  en inglés no enseña nada a los cuatro años. La da la torre y no una dependencia de rodadura aparte, que el juego no
  tiene: se simplifica quién habla, no lo que se dice. En un campo sin torre o con AFIS no se dice, que un AFIS no
  autoriza.
- **La persona de tierra, por el interfono**, solo en el peldaño de cabina. En los de abajo lo cuenta la instructora, y
  dos voces contando lo mismo es una de más. Tres frases, en los tres momentos en que habla de verdad: al echar a andar,
  «Cabina, tierra: empezamos a empujar. Ya pueden arrancar los motores» —y entonces la tarjeta de arrancar sale sin la
  voz de la instructora, que diría lo mismo—; al parar, «Pongan el freno de aparcamiento, por favor»; y al soltar,
  «Desconecto. Miren mi señal a la izquierda», justo antes de que salga a enseñar el pasador. Le habla de ustedes a la
  cabina, que son dos, así que la frase vale igual en Asunción que en las islas. Va por la misma boca que la torre —un
  suceso, una voz: no se pisan— y con su efecto de auriculares, y se escribe en la tira, que es el canal de quien no oye.
  **La tira va por turnos** (`Hud.radio`): la voz ya decía una frase detrás de otra, pero la tira escribía la última al
  llegar, y dos que llegaban juntas se quedaban en una. Ahora la nueva espera a que la de antes lleve dos segundos y
  medio a la vista, y las que se juntan salen en orden. Vale para toda la radio, no solo para esto.
- **Con su voz y su habla**, como la torre y la tripulación: **Celso**, técnico de rampa paraguayo, y **Airam**,
  canario, diseñadas para esto como Derlis e Idaira. Airam se eligió entre tres muestras por ser la más distinta de
  Yeray, la torre de las islas, que habla en la misma salida: medidas con huellas de voz, la propuesta salía a 0,85 de
  Yeray, que es ya la misma persona, y la elegida a 0,78, una voz más joven y más aguda. Las claves son `tierra.*` y
  `tierra.canario.*`.

### Lo que se mide en cada campo

`world/remolque-en-cada-campo.test.ts` recorre los diecinueve escenarios con aeródromo con los tres reactores: elige el
puesto de salida como el juego, y si es de contacto traza el empuje y mira que vaya hacia atrás, que el morro no entre
en ningún edificio, que acabe a menos de un largo de avión de la raya y que el cruce con la calle quede por delante del
morro, que rodando hacia delante se pase por él. Con la regla de los cincuenta metros sola salía empujado en 47 de las
57 combinaciones, también en campos sin una sola pasarela. Desde «Los campos con pasarelas», en 25: los nueve campos
que las tienen, con los tres reactores, menos el JAZ 90 en Fuerteventura y en Guaraní, cuyos puestos no son de
contacto.

**Todos acaban con el cruce por delante del morro.** Hubo cinco que no: tres eran puestos de una pasarela que no
existe —La Gomera con los dos grandes y Cuatro Vientos con el JAZ 90— y los otros dos, Barajas fuera del T5 con los
dos grandes. Allí la raya sale del puesto de lado, a lo largo de la fachada y sin torcer en lo que se busca la calle,
y el empuje la trataba como una que sale recta hacia atrás: giraba noventa grados hacia el lado al que tuerce
después, y el avión se quedaba de espaldas a la raya, con el cruce a treinta metros detrás del morro. Ahora, si la
raya sale a más de cincuenta grados de lo contrario al morro —los mismos que en `rumboEnElPuesto`—, la calle es la
propia raya y el morro acaba mirando hacia donde va: el cruce, a sesenta y cuatro metros por delante. Se gira desde
el puesto con el radio más cerrado, que la raya pasa por él.

### El empuje hasta la calle (16-11-2026)

Desde que los puestos están donde para la rueda de morro (#191), el pasaje de «Viajá con Jazlyn» sale de Los Rodeos
del 23, en la esquina oeste de la terminal, y no del centro de la línea de entrada del 25, que era a veintiséis metros
de la Z. Del 23 a la Z no hay calle de plataforma en OpenStreetMap: la raya va recta de espaldas noventa y seis metros
y tuerce hacia el sur por la Z. Con la calle buscada a un largo de avión, eso era una raya que sale de frente: el
tractor giraba noventa grados a los veintinueve metros, dejaba el avión atravesado a la raya y, al soltarlo, la
tripulación giraba 78° en sus primeros treinta metros rodando. El banco del vuelo de Ara lo pilló: pide menos de 30.

Lo de verdad es que el tractor lleva el avión hasta la calle por la que va a rodar y lo deja mirando por ella. Así
que, si la raya sale de espaldas y sigue recta por la plataforma —tramos que no tuercen más de cinco grados—, la calle
se busca hasta donde acaba esa recta, y como mucho a ciento veinte metros, dos minutos a paso de persona. Desde el 23
son cien metros con un giro de 140°, y el avión acaba en la plataforma con el cruce de la Z a 39 m por delante del
morro: suelta y rueda recto hasta ella.

Para ese giro, **el tope de lo que se empuja sube de 120° a 150°**. Media vuelta sigue sin empujarse, pero un puesto
en esquina o en espiga sale a su calle con más de un cuarto de vuelta, y con el tope en 120 se quedaba a medio girar:
medido en `remolque-en-cada-campo.test.ts`, el morro acababa 54° torcido respecto a la calle en Gran Canaria con los
dos grandes y 45° en Barajas con el JAZ 90; ahora, 11 en los tres. En Los Rodeos con el JAZ 90, de 90° a 140°, 101 m
de empuje y 3° de torcido. Los demás campos y aviones, igual que antes.

**El tráfico sigue con el empuje corto**, el de buscar la calle a un largo de avión (`porLaPlataforma: false` en
`trayectoriaDelEmpuje`). Con el largo, en Los Rodeos por la 12, llegando quien juega en el JAZ 110 detrás del sígame,
el reactor del tráfico que salía empujado a los cuarenta segundos se le quedaba de frente 34 s, con el coche del sígame
metido en él (`de-frente-en-la-calle.test.ts`): lo que reserva el camino del que sale todavía no espera a que quepa un
empuje que acaba en la calle. Darle al tráfico el mismo empuje pide primero que la torre no autorice ese empuje con alguien
rodando por esa calle hacia él; queda por hacer.

### Los campos con pasarelas

Lo que separa de verdad un puesto de contacto es la pasarela, y eso no lo trae ningún fichero de aeródromo:
OpenStreetMap tiene la etiqueta (`aeroway=jet_bridge`), pero preguntado el 10-11-2026 alrededor de cada campo solo la
tenían dibujada Pettirossi (seis), Lanzarote (seis) y Fuerteventura (trece); Gran Canaria y los dos de Tenerife, que
las tienen, ninguna. Reextraer no lo arreglaba. Así que va escrito a mano en el fichero de cada campo, con la cita,
como `salidasPorInterseccion`, y la extracción lo conserva:

| Campo | De dónde sale |
| --- | --- |
| Barajas | Aena; el capítulo 1 sale de una, en el T5 de la T1 |
| Gran Canaria | Aena, licitación LPA 001/2024 (TED 040893-2024): las pasarelas T1, T9, T10 y T11 |
| Tenerife Norte | Aena, nota de prensa del 09-05-2017: seis pasarelas nuevas |
| Tenerife Sur | Aena, nota de prensa del 29-05-2017: mantenimiento de sus pasarelas |
| Lanzarote | OpenStreetMap: seis |
| Fuerteventura | OpenStreetMap: trece |
| La Palma | Aena, nota de prensa del 26-07-2012: dos, en los extremos norte y sur del edificio |
| Pettirossi | DINAC: cuatro mangas en el ala sur y dos en el ala norte; OpenStreetMap trae las seis |
| Guaraní | DINAC, licitación 425264 de la DNCP (julio de 2023): el lote 2 es el mantenimiento de las «mangas telescópicas JBT y Jetway del AIG»; no dice cuántas |

Sin el dato, el campo no tiene pasarelas: `edificiosDePasarela` le da cero edificios a `esPuestoDeContacto`, y ni quien
juega ni el tráfico salen empujados. Guaraní estuvo así un día, por falta de fuente: ni la DINAC en su web ni
OpenStreetMap ni las enciclopedias las mencionan, y las nombra una licitación de su mantenimiento. Allí salen
empujados los dos grandes; el JAZ 90 aparca en un puesto más lejos de la fachada de lo que alcanza una pasarela.
En La Palma hay dos y el juego da por contacto cualquier puesto a menos de cincuenta metros de la fachada; afinar
puesto a puesto pediría saber dónde está cada pasarela, y solo tres campos lo traen.

## El tráfico

### Qué aviones, y de dónde a dónde

- **El reactor del tráfico, y solo él** (`pasarelaDelTrafico` en `world/trafico.ts`): es el que embarca por pasarela,
  con el mismo criterio que `vaALaPasarela` para quien juega. Se empuja con la batalla del modelo con que se dibuja, el
  JAZ 90 (11,5 m), que es la que se ve girar. (Desde el 17-11-2026, a la medida con que se dibuja, 14,9 m: ver «El
  reactor del tráfico, a su tamaño».) El turbohélice regional embarca a pie con su escalerilla y sale por sus
  medios; la avioneta y el bimotor, de la plataforma de aviación general. No cambian.
- **Sale de un puesto de contacto y llega a uno**, si el campo tiene alguno para su largo, igual que el plan de quien
  juega. Llega por la raya del puesto, los últimos veinticinco metros en su eje, con el morro al edificio
  (`alPuestoPorSuRaya` en `world/suelo-del-trafico.ts`): el buscador remataba en recta desde el último nudo y el avión se
  quedaba mirando hacia donde viniera.
- **El camino de salida empieza por el empuje** (`empujado`): las posturas de `trayectoriaDelEmpuje` cada cuatro metros,
  de espaldas, y desde donde se para, hacia delante hasta el primer punto de la raya pasado el cruce que le queda por
  delante del morro —con doce metros rectos antes si le queda de lado—. La doble raya, el eje y el remonte se cuentan
  con esos metros. Así lo que reserva un camino por delante ve también por dónde va a pasar empujado.
- **En Barajas el asfalto de los datos no llega a la fachada**, y el buscador recortaba el remate al puesto: el avión
  salía de un nudo de la plataforma. Para un puesto de contacto el remate se queda si lo demás va por asfalto.

### El orden, y quién lo mueve

`empujar` en `world/trafico.ts`, con la clase `Remolque` y el dibujo `DibujoDelRemolque` de quien juega: en el puesto,
enganchado y sin baliza, con los motores parados; con permiso para rodar —retenido por la torre, no—, un tractor libre
y la calle libre, la baliza; a los tres segundos, el empuje, a paso de persona; los motores se arrancan empujando, así
que el tractor no espera a nadie; freno, se suelta, la persona enseña el pasador y saluda, y desde ese saludo rueda por
su camino. Mientras tanto la postura es la del remolque, con el morro hacia donde miraba, y no rueda ni cede por sí
mismo: lo mueve el tractor. Sus luces: sin baliza en el puesto, con ella y sin foco de rodaje desde que se pide el
empuje.

### Mientras empuja, la calle es suya

- **Lo que barre** (`zonaDelEmpuje`): una línea por el eje, del tractor a la cola en el sitio donde para. Para el resto
  del tráfico entra en lo que mira `cedeALosOtros`, como un avión más en cada punto: no se acercan a la separación de ala.
- **Y para quien juega**: va en `tramosQueTienen` marcada `empuja`, y tu raya se corta antes **venga por donde venga**
  (`dondeSeAcerca` en `world/tramo-de-frente.ts`), no solo de frente como con el que rueda. Esperas como esperas a otro
  avión. En casa la instructora no dice «viene de frente», que no es verdad: dice lo que pasa, que a ese avión lo saca
  un tractor para atrás y que su luz roja avisa que arranca los motores (`vuelo.dasPasoEmpujado`); en cabina, la torre
  dice «give way to departing traffic», que vale para los dos.
- **No se empieza con alguien dentro ni a punto de pasar** (`calleLibreParaEmpujar`): tú dentro de la zona o por donde
  vas a pasar en los próximos segundos, o uno del tráfico dentro o rodando hacia ella en los próximos ciento veinte
  metros. El que está parado no cuenta, que si espera por éste se esperarían los dos para siempre. Es lo que mira el
  control de tierra antes de autorizar un remolque.
- Enganchado, no entra en el reparto de tramos de frente (`repartirLosTramos`): no rueda, y lo que reserva es lo que
  barre.

### Dos tractores a la vez, como mucho

`TRACTORES_A_LA_VEZ`: cada tractor es un vehículo y una persona con sus mallas y sus materiales, y el juego tiene que ir
a sesenta fotogramas en una tableta de gama media (AGENTS.md, regla 6). En los campos del juego no suele haber más de un
reactor del tráfico saliendo a la vez; un tercero espera enganchado en su puesto a que se suelte uno, que es lo que pasa
en un aeropuerto cuando faltan tractores. El dibujo existe solo de la baliza al saludo, y se suelta al acabar o al
retirar el avión.

**Lo que cuesta uno, medido** en la escena de Los Rodeos con la tarjeta de verdad: con las piezas sueltas, treinta y una
mallas y diecisiete materiales, de 202 llamadas de dibujo a 231 con un tractor a la vista, un 14 % más. Las piezas
quietas del tractor y de la persona se juntan ahora en una por material (`juntarPorMaterial` en
`world/tractor-de-remolque.ts`), con las mismas cajas y los mismos vértices: dieciocho mallas, y 218 llamadas, un 8 %.
Lo que se mueve —brazos, piernas, el pasador, el cable— sigue suelto, y la baliza lleva su propio material, que es el
que destella. No se ha medido en fotogramas con dos tractores en pantalla, que eso pide una tableta.

### Cada puesto, de un avión

Los caminos del tráfico se trazaban una vez por tipo, para todos: dos reactores salían del mismo puesto, y en el banco
de Los Rodeos un turbohélice de la frecuencia esperaba en el mismo puesto del que acababan de empujar al reactor, que se
quedaba en la calle sin poder pasarle al lado. En un aeropuerto cada puesto es de un avión.

- **Qué puesto tiene cada uno** (`puestosDelTrafico`): el que sale, el de su salida hasta que lo deja —empujado o
  rodando, una envergadura más allá—; el que llega, el del final de su llegada, desde que se le dibuja hasta que se
  retira.
- **Uno nuevo coge uno libre** (`caminosConSuPuesto`): si el que le tocan los caminos de su tipo es de otro, o está tan
  al lado que las alas se tocarían con el margen de la clave C en un puesto (4,5 m, `MARGEN_EN_EL_PUESTO`), se le trazan
  los suyos sin esos puestos. Solo se paga la búsqueda cuando hay choque. Y lo mismo al volver a elegir la salida de la
  pista al tomar tierra (`rehacerLaLlegada`).
- **Contra el sitio de verdad**: donde el buscador recorta el remate al asfalto, el camino acaba en el último nudo de la
  plataforma, y dos puestos distintos acababan en el mismo sitio; se mira dónde acaba el camino, no el puesto pedido.
- **Los reactores, en los de contacto; los demás, en cualquiera**, y nadie en el tuyo: el tráfico ya se apartaba de
  donde estás y de tu doble raya, y ahora también del puesto de tu plan.
- **Si no queda ninguno libre**, como antes: un avión sin camino no puede aterrizar. `trafico-empujado.test.ts` pone en
  cada campo un avión por cada tres puestos dibujados, hasta seis, y mira que no compartan puesto ni se toquen las alas.
  Uno por cada tres porque en El Hierro los nueve puestos están a once metros unos de otros, en tres grupos, y un ATR de
  veintisiete metros ocupa un grupo entero.

### Lo medido

- `world/trafico-empujado.test.ts`: en cada campo con calles, el reactor del tráfico sale empujado de un puesto de
  contacto en Pettirossi, Los Rodeos (46 m de empuje), La Palma, Tenerife Sur, Gran Canaria, Lanzarote y Barajas
  (25 m) —en La Gomera también, hasta «Los campos con pasarelas»; ahora, en los campos sin ellas, el test mira que no
  haya tractor—; de culo, sin morro en ninguna pared, con la doble raya por detrás del empuje y rodando hacia delante
  al soltarse. Y llega con el morro al edificio. En Los Rodeos, con el tráfico entero: espera a que pases, empuja, la
  zona corta tu raya y rueda después.
- `scripts/ver-remolque-del-trafico.mjs`, en el navegador y con la tarjeta de verdad: en Los Rodeos, 52,6 m de culo en
  unos veintiséis segundos de reloj con el juego a cuatro veces, nada hacia delante con el tractor, el tractor 13,7 m
  por delante del centro del avión, la calle reservada todo el empuje, nada dentro de un edificio y, suelto, 43,7 m
  rodados hacia delante.

## La rueda de morro en el punto del puesto (16-11-2026)

Desde #191 cada puesto sale de OpenStreetMap en el punto donde para la rueda de morro, que es lo que marca
`aeroway=parking_position` y lo que pintan en el suelo la línea de entrada y su marca de parada. El juego seguía
poniendo en ese punto el centro del avión —su centro de gravedad, que es su referencia de posición—, y lo de este ADR
contaba desde ahí: «el avión se pone con su centro en el punto del puesto, así que el morro queda a medio largo». Lo
vio H19a: contado desde la rueda de morro, el 23 de Los Rodeos quedaba más lejos de la terminal de lo que alcanzaba la
pasarela.

**Lo medido.** Lo que va la rueda de morro por delante del centro sale de la ficha —la batalla menos lo que van las
principales por detrás del centro— y `rueda-de-morro.test.ts` lo compara con cada `.glb`, a menos de quince
centímetros: 1,3 m el JAZ 20, 2,4 el JAZ 40, 3,8 el JAZ 50, 6,6 el JAZ 60, **10,1 el JAZ 90, 24,0 el JAZ 110 y 23,7
el JAZ 120**; en el biplano, de rueda de cola, sus principales, a 0,2. En el tráfico, contado desde el centro de la
caja de su modelo a su envergadura: 13,2 m el reactor —el JAZ 90 a una vez y tres décimas—, 10,4 el turbohélice, 3,0
el bimotor y 3,2 la avioneta. Hasta hoy la rueda de morro quedaba todo eso **más allá** del punto: al salir, siempre;
al llegar, lo mismo menos los dos metros y medio a los que el señalero cruza los bastones, y la tripulación paraba el
centro a tres metros del final de la raya. Con el morro al edificio, eso era la rueda de morro de los grandes
veinticuatro metros más cerca de la fachada que la marca de parada.

**Lo que cambia** (`world/rueda-de-morro.ts`):

- **En un puesto de contacto, con la rueda de morro en el punto** y el morro al edificio (`prepararElRemolque`); el
  centro, tanto como va la rueda, por detrás. El empuje empieza ahí: es la misma calle y el mismo final, con menos
  metros de empuje.
- **Y el que sale de frente, en el sitio del que llegó** (`Game.startPosition`, `desdeLaRueda` en el tráfico): el
  punto es donde para la rueda de morro entrando, y el avión ocupa desde ahí hacia la calle. Mirando hacia donde sale,
  su centro queda donde lo dejó la llegada: el mismo hueco, dado la vuelta, con la rueda de morro sobre la raya. Se
  probó primero con la rueda de morro en el punto también mirando hacia fuera, y la cola se iba por detrás del puesto,
  donde no hay sitio: contando puntos del fuselaje y de las alas dentro de un edificio, en El Hierro de ninguno a
  treinta y tantos con los dos grandes, y en Pilar de cinco a veinticuatro con el JAZ 90.
- **Lo que para en el punto es la rueda de morro**: el señalero mide desde ella, y la tripulación del pasaje deja de
  raya lo que va la rueda por delante del centro (`FichaDeLinea.ruedaDeMorro`).
- **El tráfico, igual**: su camino de llegada acaba con la rueda en el punto (`conLaRuedaAlFinal`), el de salida
  empieza con ella ahí (`desdeLaRueda`, y en `empujado` con el morro al edificio), y el puesto que tiene cada uno es
  donde está su rueda de morro (`puestoDe` en `trafico.ts`).
- **El tractor engancha la rueda de morro de verdad** (`MedidasDelAvion.rueda`): la ponía a una batalla del centro,
  como si el centro fuera el tren principal, y la cuna quedaba metro y medio por delante de la rueda en el JAZ 90.
- **La pasarela se cuenta desde la puerta y el morro desde su punta** (`esPuestoDeContacto`, con `MorroDelAvion`):
  la puerta delantera, medida en el `.glb`, va 0,9 m por delante de la rueda de morro en el JAZ 90, 0,8 por detrás en
  el JAZ 110 y 2,7 por detrás en el JAZ 120; la punta, 5,6, 5,5 y 7,9 por delante. Y **lo que alcanza la pasarela pasa
  de cincuenta metros desde el morro a setenta y nueve desde la puerta**. En OpenStreetMap los puestos de pasarela quedan
  lejos de la fachada dibujada —entre la rótula y la terminal suele ir un pasillo fijo—: en La Palma, que tiene dos
  pasarelas, los siete puestos más cercanos a la terminal tienen la rueda de morro entre 51 y 58 m de ella, y con
  cincuenta no quedaba ninguno; el 23 de Los Rodeos, a 57; el T5 de la T1 de Barajas, del que sale el primer
  capítulo, a 78, con la puerta del JAZ 110 a 78,7. Con ochenta, el JAZ 120 entra en Barajas en un puesto cuyo empuje
  acaba a sesenta y nueve metros de la raya (`remolque-en-cada-campo.test.ts`): queda en setenta y nueve, y ese puesto,
  por mirar.

## El reactor del tráfico, a su tamaño, y el puesto del que se sale (17-11-2026)

**El reactor del tráfico se empuja con el tamaño con que se dibuja.** Es el JAZ 90 a la envergadura de su tipo,
34 m, una vez y tres décimas su tamaño, y lo de «El tráfico» de arriba le daba la batalla de la ficha del JAZ 90,
11,5 m: el dibujo giraba con un radio que no era el suyo, y `zonaDelEmpuje` le ponía la cola a medio largo sacado de
esa batalla, 14,4 m del centro, con la del dibujo a 20,6. La rueda de morro ya iba a su tamaño (13,2 m, ver «La rueda
de morro en el punto del puesto»); ahora también la batalla y la cola (`CUERPO_DEL_TRAFICO` en
`world/rueda-de-morro.ts`): **14,9 m de batalla y 20,6 m de cola**, medidas en el `.glb` a su envergadura por
`rueda-de-morro.test.ts`, como la rueda. Con eso se empuja (`pasarelaDelTrafico`), gira, se elige el tractor —el
pequeño, igual que antes— y se reserva la calle. Lo que se usa para aparcarlo y apartarse de él ya era a su tamaño:
la envergadura del tipo y su morro. Los metros de empuje medidos en «Lo medido» de «El tráfico» —46 m en Los
Rodeos, 52,6 m y el tractor a 13,7 m del centro en el navegador— son de antes, con la batalla de la ficha, y no se
han vuelto a medir.

**El que llega a un puesto del que no se puede salir, sin decidir todavía.** En El Hierro, por la 34, el que llegaba
aparcaba en el 3A, del que `salida` ya no saca a nadie (`valeParaSalir`: de él se va a la pista por encima de ella);
con el banco de mesa, contigo en cuatro de los nueve puestos. Mirado puesto a puesto con lo mismo que pide la salida,
por la 34 no tiene salida por la calle **ningún puesto del grupo del 3** —3, 3A y el de en medio— ni el 2A; por la 16
la tienen todos menos el 1. Se probó que el que llega eligiera, si lo hay, uno del que se pueda volver a salir: deja
de aparcar en el 3A, pero en El Hierro caben tres turbohélices, uno por grupo, y por la 34 solo dos grupos tienen
salida. Con dos que salen y uno que llega, el que llega cogía el sitio del segundo que sale, y ése acababa en el
mismo puesto que el primero, con las alas metidas (`trafico-empujado.test.ts`, «cada puesto es de un avión»). Antes
de cambiarlo hay que decidir qué pasa con el tercero: que no salga, que espere, o que el grupo del 3 tenga salida
por la calle si de verdad la tiene, que es lo primero que habría que mirar en el AIP.

## La rueda de morro en vilo (17-11-2026)

Desde «La rueda de morro en el punto del puesto» la cuna del tractor está justo debajo de la rueda de morro, y el juego
no la levantaba: la pala, a doce centímetros del suelo, atravesaba el neumático. Un tractor sin barra no empuja la rueda
por el asfalto: la abraza y la sube sobre su pala, y el avión va con la rueda de morro en vilo, apoyado en las
principales.

**Lo que cambia** (`world/remolque.ts`, `world/tractor-de-remolque.ts`):

- **La rueda va en vilo mientras el tractor la tiene**: quince centímetros (`LEVANTA_LA_RUEDA`) enganchado, empujando y
  frenado; la cuna la sube en la segunda mitad del enganche, ya abrazada, y la baja en la primera mitad de la suelta, que
  es lo que el tractor la sigue teniendo (`Remolque.ruedaEnVilo`, `enganchado`). El de rueda de cola no lleva nada en
  vilo (`MedidasDelAvion.sinVilo`).
- **El avión dibujado cabecea sobre las principales**: el de quien juega (`Game.conLaRuedaEnVilo`) y el del tráfico
  mientras tiene el tractor dibujado (`colocar` en `trafico.ts`), con `morroEnVilo`: el cabeceo que sube la rueda de
  morro lo que levanta la pala, y lo que sube la referencia para que las principales no bajen al girar. Es la
  presentación, como la inclinación con el suelo de `pendiente-bajo-el-tren.ts`: el modelo de vuelo no se toca. Las
  principales no se mueven (`remolque.test.ts` lo mide en la cuenta), y `verificar-ruedas` y el vuelo entero miden el
  punto más bajo del avión, que siguen siendo ellas. En el JAZ 90 son 0,75° de morro arriba.
- **La pala sube y baja con la rueda**, con su cara de arriba a lo que la levanta, y sin rueda que llevar no se dibuja.
  Va aparte de lo que se junta por material: el dibujo del remolque pasa de dieciocho llamadas de dibujo a diecinueve.
- **La rueda, en medio de la cuna** (`CUNA_DEL_TRACTOR`): el tractor se ponía con la rueda a un metro de su trasera,
  que en el de seis metros y medio caía en medio de la pala, en el de nueve, medio metro fuera de él, y en el pequeño de
  tres, el de la vuelta a la raya, dentro del chasis.

## El Hierro: de cada puesto se sale (17-11-2026)

Lo que quedó sin decidir en «El reactor del tráfico, a su tamaño, y el puesto del que se sale»: por la 34, del grupo
del 3 —3, 3A y el de en medio— y del 2A no salía nadie, y por la 16, del 1. Mirado en el AIP (AD 2-GCHI, AIRAC AMDT
05/26, WEF 11-JUN-26):

- **PDC 1-2, la tabla de los puestos**: los seis puestos publicados, 1, 1A, 2, 2A, 3 y 3A, con salida «A». En la
  misma tabla de Tenerife Norte (AD 2-GCXO PDC 1.2, AIRAC AMDT 07/26), «R» es retroceso —su nota (1): *Salida
  retroceso (Power-back previa autorización)*— y «A», salida autónoma. En El Hierro **se sale por sus medios**, sin
  tractor: lo que ya hacía el juego, porque en El Hierro no hay pasarelas.
- **PDC 1-1, el plano de estacionamiento**: en cada grupo, la línea de entrada es una sola y va de una calle a la
  otra —de la D a la C por el 3A y el 3, de la C a la B por el 2 y el 2A, de la B a la A por el 1A y el 1—, con los
  dos puestos del grupo sobre ella, que son incompatibles entre sí. OpenStreetMap la corta en cada puesto: dibuja la
  entrada desde cada calle hasta el primer puesto que encuentra y deja sin dibujar el trozo entre los dos.

**Lo que se hizo: el que sale prueba más bocas si las primeras no le sirven** (`salida` en
`world/suelo-del-trafico.ts`). Por la 34 se probaban solo las seis bocas más cercanas a la cabecera, y a ninguna de
ellas se llega del grupo del 3 ni del 2A sin pisar la pista: la ruta más corta va por las rayas de rodaje pintadas
sobre ella, que en OpenStreetMap son calles. A la C y a la D sí se llega, por la línea de entrada de su grupo, que es la
salida autónoma que publica el AIP. Ahora, si ninguna de las seis sirve, las demás: entra por la de su grupo y remonta,
que es lo que se hace en un campo sin calle paralela. Por la 16, lo mismo con el 1, que sale por la A.

Puesto a puesto, con un turbohélice y los demás puestos ocupados, salen ahora los nueve por las dos cabeceras. Con eso
**ya no hay puesto del que no se pueda salir**, y lo que H21c probó y deshizo —que el que llega no aparque donde no
podrá salir— no hace falta: el que llega puede aparcar en cualquiera.

**Lo que se probó y no se quedó: los tres trozos que faltan.** Se pusieron a mano en `gchi.aero.json`, con su fuente,
del 3A al 3, del 2A al 2 y del 1A al 1. Son de verdad, pero las líneas de los tres grupos se tocan en los cruces de la
C y la B, y enteras hacen una sola calle por la plataforma, de la D a la A, que pasa por encima de todos los puestos:

- el que salía del grupo del 2 por la 34 iba a la A por encima del 1A y del 1, estuvieras o no aparcado en uno de
  ellos —el buscador del que sale no mira quién está aparcado; se probó a que no pasara a menos de seis metros del
  punto de un puesto ocupado, y con eso salía bien—;
- y el plan de quien juega también la usaba: en `rodar-por-el-asfalto.test.ts`, el JAZ 90 por la 34 entraba desde la B
  rodando 1.069 m de pista, más de lo que deja la prueba; y en `remontar-por-tipo.test.ts` el JAZ 40 de una tarde de
  calor, que remonta, salía por la intersección.

Con alguien aparcado no se pasa por encima de él, y con los puestos libres quizá sí: es una decisión sobre por dónde
se rueda en El Hierro, no un dato que falte, y se deja para tomarla con calma. Los tres trozos, en el plano del
fichero, son de un puesto al otro por el de en medio: del 3A (107,9, −25,8) al 3 (118,2, −44,9) por (112,9, −35); del
2A (136,7, −80,6) al 2 (147,6, −101,5) por (142,2, −91,1); y del 1A (169,6, −144,2) al 1 (180,4, −165,3) por
(175, −154,8).

**Sin pasar por el navegador** (17-11-2026, H22a): la rueda en vilo, el tráfico de Los Rodeos y la salida de El
Hierro se midieron con vitest y con el banco de mesa, pero no con la tarjeta de verdad. El candado del navegador
estuvo ocupado por otros bancos hasta pasado el tope de esa tanda, y quedan por correr `verificar-ruedas`, el vuelo
entero de Los Rodeos con el JAZ 90, las llegadas de El Hierro, `npm run rodaje` y una foto del tractor enganchado, de
lado y de cerca.

## La raya para la rueda de morro, y el señalero mirando a la llegada (17-11-2026)

Desde «La rueda de morro en el punto del puesto» el señalero mide desde la rueda de morro, y el vuelo entero del
JAZ 50 en Los Rodeos (`verificar-vuelo-entero.mjs tenerife-norte taguato 1 jaz-50`) se quedó en 56 de 57: «seña al
apagar: adelante · gestos: despacio, alto, derecha, adelante · a 7 m de su sitio, a 0,00 m/s, tras 20 s
esperando». El avión paraba donde paraba antes —el centro en (−635, −513), y el 15-11 en (−636, −513)— y lo que había
cambiado era desde dónde se medía. Pero lo que lo dejaba ahí era el juego, por dos sitios, y no el banco:

- **La velocidad que sugiere la raya llegaba a cero con el centro en el punto.** El avance por la raya es el del
  centro del avión, así que quien rueda a lo que pide la raya —el banco rueda a eso, `o.rodaje()`— se quedaba con la
  rueda de morro más allá. Rodando la vuelta entera a lo que pide (`parar-en-el-puesto.test.ts`): **2,5 m pasada con
  el JAZ 50** en Los Rodeos, 8,8 con el JAZ 90, 8,9 con el JAZ 90 en Pettirossi y 22,4 con el JAZ 120 en Gando. El
  banco, con el freno suelto por debajo de lo que pide más metro y medio, se pasaba del final de la raya, buscaba el
  final, que ya le quedaba detrás, y paraba girado con el morro hacia el oeste.
- **Y el señalero no miraba a la llegada.** Del puesto de Los Rodeos (−632, −510) se sale hacia el oeste, y la raya
  de vuelta entra por el sur, por su último tramo recto de ciento diecisiete metros. Al empezar se le coloca para una
  llegada contraria a la salida —entrando hacia el este— y al volver solo se le daba la vuelta si la llegada venía
  por detrás; una de costado lo dejaba así. Lo que le faltaba al avión lo medía de oeste a este y lo desviado, de
  norte a sur: a un avión que entra por el sur derecho al punto le da el alto a veinticinco metros, todavía en la
  calle (la prueba); en el banco el avión venía un poco al oeste y se le juntaba al punto, y el alto salió en su
  sitio. Lo que no salió fue lo de después: parado y girado hacia el oeste —es lo que da «7 m» con la rueda 3,8 m por
  delante del centro, y en la traza el centro se mueve hacia el oeste los últimos dos segundos—, la rueda de morro
  quedaba al oeste del punto, que para él era antes de llegar. Antes, contando desde el centro, eran 3 m, y daba
  «frenos» por casualidad.

**Lo que cambia:**

- **Yendo a un puesto, la raya frena para dejar el centro antes del final tanto como va la rueda por delante**
  (`antesDelPuesto` en `plan-de-vuelo.ts`), con la frenada del perfil. Rodando a lo que pide, la rueda de morro queda
  a menos de diez centímetros del punto en los cinco casos de la prueba. Lo dibujado no cambia: la raya sigue acabando
  en el punto, que es donde acaba la línea de entrada y la rueda la sigue hasta su marca de parada.
- **El señalero se recoloca si la llegada viene a más de treinta grados de donde mira** (`Senalero.miraA`, desde
  `senaleroAlPuestoDeLlegada`), y no solo si viene por detrás. Treinta grados es más que lo que se tuerce el último
  tramo de una raya rehecha desde otro sitio de la misma calle, que es lo que el listón generoso quería evitar
  —recolocarlo le reinicia la postura—, y menos que una llegada de costado. Lo comprueba `senalero.test.ts`.

**Los demás caminos que paran en un puesto:**

- **El JAZ 90 con señalero**, igual que el JAZ 50: rueda a la misma raya. Con el centro en el punto, la rueda de morro
  le quedaba 8,8 m pasada, a un metro del «te lo pasaste» (`SE_PASO_DEL_PUESTO`, diez).
- **El pasaje de Ara con la tripulación**, ya bien desde «La rueda de morro en el punto del puesto»: la tripulación
  no rueda a lo que sugiere la raya, sino a lo suyo, y ya descontaba lo que va la rueda (`hastaLaRueda` en
  `VueloDeLinea`).
- **El helicóptero** no aparca en un puesto: vuela sin plan y se posa en su helipuerto (ADR 0026, paso 3), así que ni
  raya ni señalero.
- **El tráfico**, desde «La rueda de morro en el punto del puesto».

**Lo que no se ha tocado:** el tope de rodaje de los peldaños donde el juego lleva la velocidad toma la de rodaje,
nueve metros por segundo, cuando la sugerida es cero (`vista.velocidadSugerida || RODAJE` en `tope-de-rodaje.ts`). Con
la raya pidiendo cero desde que la rueda llega al punto, eso pasa ahora en el punto y no tantos metros después, que
es donde la rueda ya estaba pasada; el avión no lo para el tope, lo para quien juega con el freno, y el alto del
señalero lo pide.

**Y el banco, que se arrastraba.** Con las dos cosas arregladas, el vuelo entero del JAZ 50 pasó la seña («cortar ·
gestos: adelante, despacio, alto, frenos, calzos, cortar · a −3 m de su sitio») y el del JAZ 90 también («a −8 m»), pero
el centro del JAZ 50 paró otra vez en (−634, −513): el banco solo frena por encima de lo que pide la raya más metro y
medio, y por debajo de eso el avión seguía al ralentí siete metros más allá de donde la raya llegaba a cero. El
señalero lo da por llegado igual —pasarse también es haber llegado, ver `gestoDeSenalero`—, así que la seña pasaba
por lo segundo sin medir lo primero. Ahora el banco frena cuando la raya pide parar, que es lo que hace quien ve el
alto con el freno dibujado.

**Lo medido** (navegador, 17-11-2026, puerto 5688), `verificar-vuelo-entero.mjs tenerife-norte taguato 1 …`:

| | Antes (H21d) | Con la raya y el señalero | Y el banco frenando donde para la raya |
|---|---|---|---|
| `jaz-50` | 56 de 57: la seña al apagar, «adelante», a 7 m | 56 de 57: la seña pasa, «cortar» a −3 m; falla la toma, a 2,6 m/s | 57 de 57: «cortar» a −1 m, y la toma a 1,38 m/s |
| `jaz-90` | — | 62 de 63: «cortar» a −8 m; falla la toma, a 2,26 m/s | — |

La toma que falla no es de esto: llega a la puerta de los quinientos pies con los flaps de aterrizar, y con ellos la
ayuda que sostiene la subida es la misma de antes (nota H22b del ADR 0002); las ráfagas de Los Rodeos son al azar
(`rafagas.ts`), y la misma comprobación daba 1,72 m/s con el JAZ 50 en H21d y 3,94 el 15-11, y 2,24 con el JAZ 90 en
H21c. El vuelo de Ara (`OGA_GPU=1 verificar-inicio-3.mjs`), que mira al señalero desde el suelo hasta parar el
avión: 126 de 126. El JAZ 90 no se ha vuelto a correr con el banco frenando: con él se arrastraba ocho metros.

## Donde la raya pide parar, otro tramo, la barra del biplano y el banco de la salida tapada (17-11-2026, H23b)

Cuatro flecos que quedaron vistos en las tandas de H21 y H22, y sin arreglar.

### El tope de rodaje con la sugerida en cero

Lo que dejó escrito «La raya para la rueda de morro…» en «Lo que no se ha tocado»: el tope de rodaje de los peldaños
donde el juego lleva la velocidad —Guyrami y Tukã— tomaba la de rodaje, nueve metros por segundo y su holgura, cuando
la sugerida era cero (`vista.velocidadSugerida || RODAJE` en `flight/tope-de-rodaje.ts`). Como si cero fuera «el plan
no dice nada», y el plan siempre dice algo: sin raya, la de crucero (`velocidadAqui` en `plan-de-vuelo.ts`). **Cero es
la raya pidiendo parar**, y sale de cuatro sitios:

- **la doble raya del punto de espera**, que es el final de la raya de salida: con la roja, la raya acaba ahí;
- **el puesto**, que desde H22b para el centro antes del final tanto como va la rueda de morro (`antesDelPuesto`);
- **detrás del de delante**, en la cola o con uno parado en tu raya (`hastaElDeDelante`);
- **antes de la calle de otro que viene de frente** y la tiene (`antesDelTramo`), que es lo que hace el control de
  tierra con un cruce.

La torre no para la raya de otra manera: su roja es la doble raya.

**Quién tiene que moverse desde un cero, y lo mueve otro.** Se miraron uno a uno:

- **del puesto se sale** desde el principio de la raya, que no vale cero: el perfil frena hacia atrás desde el final y
  hacia delante desde el primer punto, pero el primero se queda con lo de su curva;
- **empujado**, el avión va donde lo pone el tractor (`empujarElAvion` en `game.ts`), y la raya empieza en el puesto,
  así que al soltarle está en mitad de ella;
- **el tractor de la vuelta a la raya**, lo mismo;
- **el sígame** rueda delante por su cuenta, y el avión, a la raya;
- **con la verde**, el tope se suelta antes de mirar la sugerida, salvo en Guyrami hasta alinearse
  (`entraConElJuego`), y ahí la verde rehace la raya hacia la pista: un fotograma con la de antes, el del cambio;
- **el back-taxi** no acaba en su media vuelta: la raya sigue seiscientos metros pista abajo, y la bandera se baja
  al acabar la vuelta, así que lo que el tope ve en la vuelta no es el final;
- **la cola y la calle de otro** se sueltan solas: el de delante avanza, el otro deja su calle, y la red de la cola
  que no avanza (`paciencia`) rehace la raya.

**Lo que cambia:**

- **El tope toma la sugerida tal cual**: cero es cero, el gas se cierra y la mano frena.
- **Y donde la raya pide parar, el pie en el freno** (`FRENO_QUE_AYUDA`), aunque ya no se mueva. La mano que
  conduce frenaba solo pasado un cinco por ciento del tope, y con tope cero eso es a cinco centímetros por segundo; al
  ralentí, con el modelo de Tukã, el avión se arrastraba a tres, y en algo más de tres minutos esperando la verde se
  ponía casi seis metros más allá de la doble raya. Quien espera en un punto de espera de verdad tiene el pie en el freno.

**Lo medido** (`tope-donde-para-la-raya.test.ts`): la raya rodada con el gas a fondo, como lo deja un crío que no lo
suelta, con el modelo de vuelo de cada peldaño y el tope del juego, en Los Rodeos.

| | Antes | Ahora |
|---|---|---|
| Tukã, JAZ 20, cuatro minutos en la doble raya sin la verde | la cruza 35,1 m, y el plan le rehace la raya una y otra vez | se para en ella, a 0,0 m, y ahí se queda |
| Tukã, JAZ 50, al puesto | se pasa 29,1 m del final de la raya, y en quince minutos no se da por llegado | la rueda de morro, a 1,0 m del punto |
| Tukã, JAZ 90, al puesto | se pasa 25,3 m del final de la raya | la rueda de morro, en el punto |
| Guyrami, los mismos tres | lo mismo que ahora | la doble raya a 0,0 m; la rueda de morro, a 0,2 m del punto con los dos |

En Guyrami no cambia nada en estos tres: el modelo sencillo llega al final frenando con el perfil y se queda a
centímetros de él, sin pisar el cero de la sugerida. Donde sí lo pisaría es en un cero de golpe —uno que se mete en tu
raya justo delante, que pone `hastaElDeDelante` en cero de un fotograma a otro—, y eso no se ha medido.

Del puesto se sale en los dos peldaños —pasa de un metro por segundo antes de diez segundos— y con la verde se sigue a
la pista. **El aviso de «más despacio»** (`AvisoDeVelocidad.toca`, en `game.ts`) no tenía el mismo cero: con la sugerida
en cero no se rearma por ir por debajo del setenta por ciento —nunca se va por debajo de cero—, sino parado, que es lo
que es bajar claramente donde la raya pide parar.

**Lo que no se ha tocado:** en «en el puesto», ya llegado, el plan quita la raya y la sugerida vuelve a ser la de
crucero, así que en Guyrami y en Tukã el gas a fondo saca al avión del puesto hasta que la fase vuelve a «a la
plataforma» y la raya se rehace hacia el mismo puesto. No es un cero, y lo que va ahí es apagar: se deja apuntado.
(Hecho en H23d: ver «Quieto en el puesto, y el biplano gira con su barra».)

### Otro tramo, con el tráfico de su campo

`empezarOtroTramo` en `game.ts` reiniciaba la torre (`turno.reiniciar`, ver el ADR 0029) y dejaba el tráfico dibujado:
el que se vio al llegar seguía en el campo, con matrículas que la frecuencia nueva ya no nombraba —lo que `resetFlight`
ya había arreglado para sí con `Trafico.vaciar`—. Un vuelo nuevo es otra frecuencia y otra gente, la del campo de ahora,
empezando. Ahora los dos caminos pasan por una sola cosa, `laTorreYSuTraficoDeCero`, que reinicia el turno y vacía el
dibujo, y no por dos copias de la que una se quedó sin la mitad. `torre-de-cada-vuelo.test.ts` mira el texto de
`game.ts`, que no se monta sin el navegador, y `roja-de-verdad.test.ts` ya probaba que turno y dibujo vaciados no dejan
a nadie del vuelo de antes.

### El de rueda de cola, con barra a sus principales

`morroDe` le da al biplano sus principales, que son sus ruedas de delante, y la vuelta a la raya le enganchaba el tractor
de cuna ahí: bajo el motor, entre las dos ruedas, abrazando nada. **Un avión de rueda de cola se remolca hacia delante
con una barra al tren principal**, y hacia atrás por la rueda de cola: «Aircraft equipped with tail wheels are generally
towed forward by attaching the tow bar to the main landing gear. In most cases, it is permissible to tow the aircraft in
reverse by attaching the tow bar to the tail wheel axle» (FAA-H-8083-30, *Aviation Maintenance Technician Handbook —
General*, «Ground Operations and Servicing», «Towing of Aircraft»). Se leyó en una reproducción del capítulo
(aircraftsystemstech.com, «Aircraft Towing»), porque el PDF de la FAA no se dejó bajar desde aquí; no se ha cotejado con
el manual del Ag Cat. La vuelta a la raya lleva al avión hacia delante, así que lo que toca es la barra:

- **El tractor, delante de la hélice**: con un metro entre la punta del morro —el cono— y su trasera, y una barra en uve
  de ella a las dos principales, a su media vía, 1,4 m, la del dibujo (`barraAlTrenDe` en `world/rueda-de-morro.ts`,
  `MedidasDelAvion.barra` en `remolque.ts`). La barra va quieta respecto al tractor, que el remolque lleva alineado con el
  avión como a la cuna, y se junta con lo negro: ninguna llamada de dibujo más.
- **Nada en vilo**, como ya hacía `sinVilo`, y **sin cable de interfono**: un fumigador no lleva toma en el tren. La
  persona de tierra va al lado del tractor, no de las principales, que en el biplano quedan debajo del ala.

Lo comprueba `vuelta-a-la-raya.test.ts` con el biplano en la mesa, mirando a tres lados: mientras lo tiene enganchado,
la trasera del tractor a la largura de la barra por delante de las principales y sobre su eje, más allá de la punta del
morro; nada en vilo en ningún momento; y el avión, al soltarlo, sobre la raya y mirando hacia donde sigue. Y en los cinco
campos de verdad de esa misma prueba, el biplano llega a la raya igual que el JAZ 20 y el JAZ 90.
`rueda-de-morro.test.ts` mira que la media vía de la barra cae dentro de las ruedas del `.glb`.

**Lo que no se ha hecho:** el giro del remolque sigue saliendo de la batalla (`remolqueALaRaya`), como si las
principales se dirigieran y la de cola fuera el eje fijo. En el de rueda de cola es al revés —las principales no
derrapan y la de cola va loca—, y con barra el radio sale de la largura de la barra: 1,7 m con la de 4,6 a setenta
grados, contra los 2,0 de ahora. Lo dibujado gira un palmo más abierto de lo que giraría; no se ha cambiado. (Hecho en
H23d: ver «El biplano remolcado gira con su barra».)

### El banco de la salida tapada

En `salida-tapada.test.ts`, que es también el banco de mesa de la torre (`RODEOS=1`, `COMPARAR=1`; ver el ADR 0029):

- **«Parado a tu lado» es con las alas a menos del margen**: tu semiala, la suya y los 7,5 m de la clave C
  (`MARGEN_ENTRE_ALAS`, ahora exportado de `plan-de-vuelo.ts`). Era media separación de tierra —que ya lleva tu
  semiala, la del reactor y el margen— más su semiala y otro margen, o el sesenta por ciento de la separación del
  reactor con el JAZ 120 si era más: un listón que no era de nadie, y que contaba como tapón al reactor que esperaba su
  turno en Los Rodeos con trece metros entre puntas de ala.
- **Y el tráfico del banco ve lo que le da el juego** (`ponerTrafico` en `game.ts`): tu puesto —el de tu plan y el que
  tienes, con tus alas—, tu avión y tu raya por donde no salir de la pista, y todo eso también después de llegar a tu
  puesto, cuando el banco dejaba de darle nada, como si te hubieras ido.

**Lo medido** con el banco de mesa de Los Rodeos con el JAZ 90 (`RODEOS=1`, las mismas cuarenta y ocho llegadas que en
el ADR 0029): «parado a tu lado», de uno —el reactor a 43,2 m, con trece metros entre puntas de ala— a ninguno; lo
demás, igual que en la última columna de H22a: ninguna salida sin despegar, nueve frustradas —por la pista ocupada a la
decisión, por uno del tráfico que aterrizaba delante—, nunca dos en la pista y siempre se llega al puesto. Y la prueba
de El Hierro sin la regla sigue viendo el fallo con el listón nuevo: sigue habiendo uno parado con las alas a menos del
margen. Las demás de `salida-tapada.test.ts`, las de El Hierro, Encarnación y los AFIS, pasan.

### Sin pasar por el navegador

Todo lo de H23b se midió con vitest y con bancos de mesa: el candado del navegador lo tenía una ronda de cierre de
varias horas. Quedan por correr, con la tarjeta de verdad: el vuelo entero en Los Rodeos en Guyrami con el JAZ 50 y en
Tukã con el JAZ 90, que es donde el tope cambia; `verificar-verde-sin-volante`, que suelta el freno con la verde y el
gas a fondo en Guyrami; un vuelo entero de La Gomera a Los Rodeos, cuyo tramo de vuelta mira ahora también que el
tráfico de la llegada no se queda dibujado; y la vuelta a la raya con el biplano y con el JAZ 20, con sus fotos, para
ver la barra y que la cuna sigue en su sitio.

## Quieto en el puesto, y el biplano gira con su barra (17-11-2026, H23d)

Los dos flecos que H23b dejó apuntados en «Lo que no se ha tocado» y «Lo que no se ha hecho».

### El avión que se iba del puesto

Lo de verdad: llegado al puesto, el avión se para, se pone el freno de aparcamiento y se apaga, y no se vuelve a mover
hasta la salida siguiente. En el juego, al pasar a «en el puesto» el plan quita la raya (`alCambiarDeFase`, destino
nulo), y **sin raya la sugerida era la de crucero** (`CRUCERO` en `velocidadAqui`), como si el avión anduviera rodando
por ahí sin plan. En Guyrami y en Tukã, donde el tope de rodaje cierra el gas a lo que sugiere el plan, eso abría el tope
a lo más que rueda el avión: con el gas a fondo, el que no lo suelta salía del puesto, la fase volvía a «a la
plataforma» y la raya se rehacía hacia ese mismo puesto.

La raíz es lo que sugiere el plan, y se arregla ahí, no en el tope:

- **Al llegar, la raya se va pero el puesto se queda**: su punto y por dónde se entra en él, del `ultimoPaso` al final,
  que es lo mismo con que se planta el señalero (`llegadaAlPuesto` y `entradaDelPuesto` en `plan-de-vuelo.ts`). Lo quita
  la raya siguiente —la de volver a él, la de otro tramo, la de mudarse—, porque `ponerRuta` lo borra siempre.
- **Y ya en el puesto la sugerida es lo que queda hasta su punto, y en él, cero** (`velocidadEnElPuesto`). Lo que queda
  se mide como lo mide el señalero: desde la rueda de morro y a lo largo de la raya de entrada. A menos de cinco metros
  del punto, o pasado, él pide frenos, calzos y cortar motores —es su `YA_EN_SU_SITIO`, ahora exportado de
  `flight/senalero.ts`—, y aquí es cero: el tope cierra el gas y pone el pie en el freno, como ya hacía desde H23b con
  cualquier cero. Más lejos —la máquina de fases da «en el puesto» parado a hasta cuarenta y cinco metros de él
  (`LLEGADA`)—, él sigue llamando «adelante», y un cero dejaría al avión clavado con el señalero llamándole. Ahí se deja
  llegar, con la frenada del perfil y a paso de giro como mucho; al moverse, la fase vuelve a «a la plataforma» y la
  raya lo lleva al punto, como antes.

Lo demás que mira la sugerida en el puesto no lo nota o lo agradece: el «más despacio» y el «frená» de la pista no
hablan en esa fase, la barra de rodaje marca cero donde marcaba la de crucero, y el banco del vuelo entero pasa a
apagar en cuanto ve «en el puesto», con el gas cerrado y el freno a fondo.

**La salida siguiente no cambia**: otro tramo (`empezarOtroTramo`, `otroTramoDesde`), el empuje desde donde se llegó y
la vuelta a la raya ponen una raya nueva, y con ella el puesto de llegada se olvida. **El vuelo de Ara tampoco**: la
tripulación no rueda a la sugerida (`VueloDeLinea`), y en «en el puesto» ya está aparcada con el freno a fondo.

**Donde la velocidad no la lleva el juego** —de Taguató para arriba— no se impone nada: el gas a fondo saca al avión del
puesto, que es lo que haría. Lo que pasa entonces ya estaba: el señalero deja los frenos y cruza los bastones en cuanto
el avión pasa del metro y medio por segundo con la rueda de morro en su sitio o pasada (`SE_MUEVE_OTRA_VEZ`, «alto»);
a los diez metros pasado y a más de dos por segundo, la instructora dice «te pasaste, frená y volvé», con la tarjeta del
alto —o la del freno si el señalero no se ve— y la tecla del freno (`teLoPasaste`, `SE_PASO_DEL_PUESTO` en `game.ts`);
y la fase vuelve a «a la plataforma» con la raya rehecha hacia el mismo puesto. Se ve la consecuencia y se vuelve a
intentar.

**Lo medido** (`tope-donde-para-la-raya.test.ts`, «ya en el puesto…», con `MEDIR=<fichero>`): en Los Rodeos, llegado al
puesto con el gas a fondo en Guyrami y en Tukã y a lo que pide la raya en Taguató, y desde ahí un minuto con el gas a
fondo, con el modelo de vuelo de cada peldaño, el tope del juego y el señalero plantado como lo planta el juego.

| Un minuto a fondo en el puesto | Antes (la sugerida, la de crucero) | Ahora |
|---|---|---|
| Guyrami, JAZ 50 | se aparta hasta 9,4 m, la rueda de morro llega a 9,1 m pasada, y vuelve 25 veces a «a la plataforma»; el señalero, del alto a los frenos y a «adelante» una y otra vez | quieto, a 0,00 m; la rueda, a 0,2 m del punto; frenos, calzos y cortar motores |
| Guyrami, JAZ 90 | hasta 59 m y 7,3 m/s, 15 vueltas a «a la plataforma» | quieto; la rueda, a 0,25 m |
| Tukã, JAZ 50 | hasta 5,9 m, la rueda 6,9 m pasada, 20 vueltas | quieto; la rueda, 1,0 m pasada, donde llegó |
| Tukã, JAZ 90 | hasta 59 m y 7,4 m/s, 15 vueltas | quieto; la rueda, en el punto |
| Guyrami y Tukã, JAZ 50 parado a 20 m antes, en «en el puesto» | llega, y sigue yendo y viniendo: 28 y 22 vueltas, la rueda hasta 2,8 m pasada | el señalero le llama «adelante» y llega con la rueda a 0,1 m del punto —en Tukã, 0,1 pasada—, y frenos, calzos y cortar |
| Taguató, JAZ 50 y JAZ 90 | lo mismo que ahora | se va, que es lo suyo: el señalero cruza los bastones, se da lo que hace sonar «te pasaste», y la raya vuelve hacia el puesto |

Y apagado y con otro tramo desde ahí (`otroTramoDesde`), del puesto se sale en los cuatro casos de Guyrami y Tukã:
arranca antes de diez segundos y rueda por la raya nueva hacia la doble raya. La prueba sin el arreglo —la sugerida
otra vez en `CRUCERO`— falla en los seis casos de Guyrami y Tukã, así que la prueba ve lo que mira.

### El biplano remolcado gira con su barra

H23b dejó la barra a las principales del de rueda de cola, y el giro del remolque (`remolqueALaRaya` en
`world/vuelta-a-la-raya.ts`) seguía saliendo de la batalla, que en él va de las principales a la de cola: como si las
principales se dirigieran y la de cola fuera el eje fijo. Es al revés. Remolcado hacia delante por el tren principal y
con la rueda de cola desbloqueada —«Any time an aircraft equipped with a tail wheel is towed, the tail wheel must be
unlocked», FAA-H-8083-30, «Towing of Aircraft», la misma cita de H23b—, lo que no derrapa son las principales, la de
cola va loca y lo que tira de lado es el tractor en la punta de la barra. Es la cuenta de la rueda de morro con la barra
en el sitio de la batalla: el radio en las principales es la barra entre la tangente de lo más que se tuerce el tractor
respecto a ella, y como tope se queda el de la cuna, setenta grados (`DIRECCION_MAXIMA`), que no es cifra del manual
del Ag Cat ni se ha cotejado con él.

- **`remolqueALaRaya` toma la barra** cuando la hay (`barraAlTrenDe(avion)?.largo`, desde `pensarLaVuelta` en `game.ts`)
  y gira con ella: 4,6 m / tan 70° = **1,67 m**, contra los 1,97 de la batalla de 5,4. La distancia a la que mira por
  delante sale de la misma cuenta, y en el biplano se queda en sus cinco metros de suelo. Lo que se sigue de raya
  pasado el punto (`loQueSeSigue`) sigue con la batalla, que es lo que tarda el avión entero en enderezarse.
- **Los de rueda de morro no cambian**: sin barra, la batalla, como siempre.

Lo comprueba `vuelta-a-la-raya.test.ts`: el radio del biplano es el de su barra, ningún tramo gira más cerrado, el que
da la vuelta gira más cerrado de lo que dejaba la batalla, y el JAZ 20 sigue con la suya; y en los cinco campos de
verdad, el biplano llega a la raya con la barra. Lo dibujado sigue llevando el tractor alineado con el avión, como en la
cuna: en el giro más cerrado un tractor de verdad iría torcido respecto a la barra, y eso no se dibuja.

### Sin pasar por el navegador

Todo con vitest; el candado del navegador lo tenía una ronda de cierre. Quedan por correr, con la tarjeta de verdad, para
ver que nada se ha roto: el vuelo entero en Los Rodeos en Guyrami con el JAZ 50 y en Tukã con el JAZ 90
(`verificar-vuelo-entero.mjs tenerife-norte guyrami 1 jaz-50` y `… tuka 1 jaz-90`), con la seña de cortar motores y el
tramo siguiente; el vuelo de Ara (`OGA_GPU=1 verificar-inicio-3.mjs`), que para con la tripulación; y la vuelta a la
raya con el biplano (`ver-vuelta-a-la-raya.mjs vuelta-a-la-raya tenerife-norte jaz-25 guyrami`), con sus fotos. Ningún
banco de navegador deja el gas a fondo ya en el puesto —el del vuelo entero pasa a apagar con el gas cerrado en cuanto
llega—, así que eso, el caso que se arregla, solo lo ha visto la mesa.

## Enmienda (21-11-2026, H51): el banco de quien juega mide con la regla del juego, y por la 12

### El caso

La mini-ronda de la tanda 20 pasó `ver-remolque-de-quien-juega.mjs` (JAZ 90, Los Rodeos) sobre main en d04d8889, y
cayó en los dos peldaños: «no empieza con el morro al edificio», con el morro a 21,4 m y 67° de desvío, y un empuje de
99 m y 125°. En la H47b y la H48 el mismo banco había dado 27,9 m, −9°, 152 m y 114°. Se tomó por una regresión de algo
entre 590a69b4 y d04d8889.

### No era una regresión: era el viento

- **Bisect con vitest** (una prueba que monta el plan del JAZ 90 en Los Rodeos con el viento de siempre y mide el
  puesto, el rumbo y el empuje como el banco): los cinco commits que probó el bisect entre 590a69b4 y d04d8889, y el
  propio 590a69b4, dan lo mismo que d04d8889 —el puesto 24, rumbo 76°, 21,4 m, −66,8°, 99 m y 125°—, idéntico a lo que
  midió la mini-ronda. El bisect acaba señalando el primer commit de la tanda porque el «bueno» tampoco lo era.
- **Con el navegador, sobre una copia de 590a69b4** y sin `OGA_VIENTO`: 21,4 m, −66,8°, 99,1 m y 125,5°. Lo mismo.
- **La H47b y la H48 pasaron el banco con el viento del 300** (`OGA_VIENTO`, ver el ADR 0029, enmiendas H47b y H48):
  por la 30, desde el 13. Su 152 m y 114° es justo la fila del 13 por la 30 en el barrido de la H47b. La mini-ronda lo
  pasó con el viento de siempre, el alisio del 040, que da la 12 y el puesto 24, el de salida por la 12 desde la H41c
  (ver el ADR 0029, enmienda H47). Las dos tiradas de este banco que constan después de eso fueron por la 30.

### Lo que fallaba es la regla del banco

El banco medía el morro **desde el centro del avión, contra cualquier edificio, con cincuenta metros de tope**. El juego
decide de otra manera: si el puesto es de contacto, **desde la rueda de morro y contra la terminal**, con lo que alcanza
una pasarela (`esPuestoDeContacto`, hasta 79 m de la fachada dibujada); y el morro va a la pared de la terminal o, si la
raya del puesto se aparta de ella menos de cincuenta grados, por la raya (`rumboEnElPuesto`). En el 13 las dos reglas
coinciden. En el 24 no: a un lado del avión está el tejado alargado (`kind: "roof"`) que sale del extremo oeste de la
terminal, a 34 m de la rueda de morro, y es lo más cercano al centro del avión; la terminal queda a 62 m. Con su regla,
el juego pone el morro a 22° de la terminal, en la raya del puesto, y el banco leía 67° contra el tejado.

### Decisión

El banco mide con la regla del juego: `comoMiraALaTerminal`, en `world/remolque.ts`, da desde la rueda de morro y
contra los edificios de pasarela lo que queda de la punta del morro a la pared, lo que se aparta el morro de mirarla y
si el puesto es de contacto, y `alEdificioParaBanco` lo añade como `terminal`. El banco exige un puesto de contacto con
el morro a menos de cincuenta grados de la terminal, y sigue escribiendo lo de antes entre paréntesis. Sigue viendo un
fallo: un avión que empezara fuera de un puesto de contacto, o mirando a otro lado, cae.

La prueba es `sale-mirando-a-la-terminal.test.ts`: el viento de siempre da la 12; por la 12 y por la 30 el JAZ 90 sale
del puesto del plan de contacto y con el morro a la terminal, con la regla del juego; y por la 12 lo más cercano al
centro del avión no es la terminal, que es por lo que la regla de antes del banco no valía ahí.

Lo que esto no decide es si el 24 de verdad se ocupa mirando al tejado. Si ese tejado es un dique de pasarelas, el
avión tendría que mirarlo a él, y entonces lo que cambia es `edificiosDePasarela`, no el banco. No se ha podido mirar.

Con el banco nuevo, por la 12 y con la tarjeta Intel, en los dos peldaños: el morro a 56,3 m de la terminal y −22°, de
contacto (y, entre paréntesis, 21,4 m y −67° contra el tejado), 99 de 99 m empujado, giro de 125°, y **todo en orden**.

### El remolque del tráfico: quien juega estaba en lo que barre

`ver-remolque-del-trafico.mjs`, que no se había pasado en las rondas recientes, cayó en la misma mini-ronda: EC-PSH en
su puesto y el tractor que no sale en los cuatrocientos segundos del banco, con `recorrido` 0. No le faltaba el
permiso —`conPermiso` es el de aterrizar, y no cuenta para el que sale— ni era el mismo cambio: con el código de
590a69b4 pasa igual.

El banco ponía a quien juega en el JAZ 20. Con el viento de siempre, su puesto de salida (−652,6, −553,0) queda en lo
que barre el empuje del 23, que es el puesto al que se va EC-PSH con la avioneta ahí, y el control de tierra no
autoriza un empuje que barre a nadie (`calleLibreParaEmpujar`, que mira la avioneta aparcada contra la zona con la
separación de ala). En el juego eso se resuelve solo: quien juega rueda, pasa, y el tractor sale. En el banco quien
juega no rueda nunca. Medido con la cuenta de tráfico de verdad: con el JAZ 20 aparcado, sin tractor; con su raya
reservada o sin ella, igual; sin nadie, EC-PSH se va al 24 y empuja en el primer paso; con el JAZ 90 en el 24, se va
al 17 y empuja en el primer paso.

**Decisión: se arregla el banco.** Quien juega va en el JAZ 90 (`OGA_AVION` para otro), y el banco sigue mirando lo
mismo: que salga el tractor, que empuje de culo, que no vaya hacia delante con él, que el tractor quede delante de la
rueda de morro, que la calle quede reservada, que nada caiga dentro de un edificio y que ruede hacia delante después.
Cualquiera de esas cosas que falle, cae. Lo mira `empuja-con-quien-juega-en-su-puesto.test.ts`: con el JAZ 90 en el
24, desde el 17 y enseguida; sin nadie, también; y con el JAZ 20 aparcado, espera.

### Lo medido

- **Vitest entero**, una vez, con el código terminado: 567 de 567 ficheros, 11.278 pruebas en verde, 31 saltadas y una
  pendiente, ninguna en rojo, en 1.459 s con dos hilos.
- **El remolque de quien juega**, por la 12 y con la tarjeta Intel: todo en orden en los dos peldaños (arriba).
- **El remolque del tráfico**, con quien juega en el JAZ 90 y la tarjeta Intel: **bien**. EC-PSH en el 17, el tractor
  enganchado al anunciarlo, 22 s con él, 36,9 m de culo y nada hacia delante, el tractor a 15,4 m por delante del
  centro, la calle reservada los 22 s, nada dentro de un edificio y 42,1 m rodados después.
- **Sin pasar por el navegador**: el banco del rodaje (`npm run rodaje`) y el despegue de Los Rodeos con el JAZ 90
  desde el 24 (`verificar-despegue.mjs tenerife-norte guyrami "" jaz-90`). El candado del navegador lo tuvieron otros
  bancos hasta el final del tope de esta tanda.

## Enmienda (21-11-2026, H59): el tejado del 24 es el pasillo de las pasarelas, y el avión no lo mira

La H51 dejó abierto si el 24 de Los Rodeos se ocupa mirando al tejado alargado que sale del extremo oeste de la
terminal. Se ha mirado en tres fuentes.

### Lo que dicen

- **El AIP de España**, AD 2-GCXO PDC 1.1 (plano de estacionamiento y atraque, WEF 29-OCT-26, AIRAC AMDT 10/26) y PDC
  1.2 (características de los puestos, WEF 06-AUG-26), de aip.enaire.es: el 24 está en 28°29'13.9"N 16°20'52.29"W,
  admite hasta un B744, es incompatible con el 23 y el 25 —un puesto ancho que se parte en dos estrechos—, sale en
  retroceso y **tiene pasarela**, la observación (2), como el 22, el 23 y el 25. En el plano, la pasarela de esos tres
  sale en diagonal de la esquina oeste de la terminal y acaba junto al 24 y el 25, con sus cabezas dibujadas; la línea
  de entrada del 24 llega del suroeste.
- **La ortofoto PNOA** de máxima actualidad del IGN (WMS `OI.OrthoimageCoverage`, CC BY 4.0, scne.es): del extremo
  oeste de la terminal sale un pasillo cubierto y elevado, de unos sesenta metros, hacia el oeste-suroeste; en su punta,
  una rotonda de la que salen dos pasarelas móviles, una hacia el sur, recogida a unos once metros al noroeste del punto
  del 24, y otra hacia el suroeste, junto al 25. Los números pintados en la foto son de antes de la renumeración, y las
  rayas no se leen bien.
- **OpenStreetMap** (API 0.6, el 21-11-2026): el tejado es la vía 1243723094, `building=roof` y `layer=1`, y a lo largo
  de él van cuatro tramos `bridge=yes`, `layer=1` (1243723096, 1425729449, 1425729451 y 1425729450): un pasillo en alto.
  El 24 tiene su nodo (11560035671), a dos metros del punto del AIP, y su **línea de entrada** (la vía 1425730831), que
  llega del suroeste y cuyo último tramo, hasta la parada y un poco más, va a 61°. Medido sobre el plano del AIP, la
  línea del 24 va a unos 60°.

### Lo que es

No es un dique de puertas, ni una marquesina: es **el pasillo fijo de las dos pasarelas** que sirven el 23, el 24 y el
25. Y el avión no lo mira. Entra por su raya pintada a 61°, con el morro hacia el extremo oeste de la terminal, cuya
pared más cercana queda a 53,6°, y el pasillo le queda a la izquierda, con la rotonda a unos 38 m de la rueda de morro y
70° del morro: la pasarela móvil sale de la rotonda hasta la puerta de delante. Así se llega a un avión que no mira al
edificio del que sale su pasarela.

**Decisión: `edificiosDePasarela` se queda como está**, con las terminales solas. Con el tejado dentro, la pared más
cercana del 24 sería el pasillo, a 34 m y al 353°, y el avión se pondría mirándolo, setenta grados fuera de su raya. El
24 del juego está donde el de verdad (a 2,1 m del punto del AIP), es de contacto como el de verdad y mira a la terminal
como el de verdad.

### Lo que no cuadra, y se queda sin tocar

**El rumbo, por quince grados.** El juego pone el JAZ 90 a 76° —la raya de su ruta hasta la Z, que sale hacia el oeste,
se aparta 22° de la pared y gana—, y la raya pintada va a 61°. El juego no tiene las líneas de entrada: `puestosDeOsm`
las lee para no contar dos veces un puesto y quedarse con su punta, y las tira. Ponerlas en la ficha y que
`rumboEnElPuesto` prefiera la pintada a la de la ruta mueve el rumbo y el empuje de todos los puestos que la tengan, en
cada campo, y pide su banco del remolque y el del tráfico; no cabía en esta tanda. Queda en «Lo que queda».

Y en la captura del puesto se ve otra cosa que no cuadra: el pasillo se pinta como un bloque que llega al suelo, y es un
pasillo en alto (`layer=1`), sobre pilares. Tampoco se ha tocado.

### Lo medido

- **El remolque de quien juega**, por la 12 y con la tarjeta Intel, en los dos peldaños: **todo en orden**, lo mismo que
  en la H51: el morro a 56,3 m de la terminal y −22°, de contacto (y, entre paréntesis, 21,4 m y −67° contra el
  tejado), 99 de 99 m empujado y giro de 125°. En la captura del puesto, el pasillo queda a la izquierda del avión y la
  terminal delante, como en el puesto de verdad.

## Enmienda (21-11-2026, H60): la raya pintada de cada puesto, guardada; el rumbo por ella, todavía no

### El caso

Lo que dejó la H59 sin tocar: en el puesto 24 de Los Rodeos el juego pone el JAZ 90 a 76°, por la raya de su ruta
hasta la Z, y la raya de entrada pintada va a 61° (OpenStreetMap, la vía 1425730831; unos 60° sobre el plano del AIP,
AD 2-GCXO PDC 1.1). En un puesto de contacto el avión se aparca sobre su línea de entrada, con el morro a la pasarela.
La ruta va hacia donde vaya la calle, no hacia donde está pintado el puesto.

### Lo que entra: cada puesto guarda su línea de entrada

`entrada` en `parkingPositions`, de fuera hacia la parada y acabando en el punto del puesto. Sale de `entradasDeOsm`
(`scripts/puestos-de-osm.mjs`): la vía de `parking_position` que pasa por el puesto —su lado largo, si sigue unos
metros más allá de la parada, como la del 24; y empalmada con los tramos de su mismo `ref`—, o, si no la hay, la única
`taxilane` o `taxiway` que acaba en él. La extracción entera la guarda sola, y `scripts/lineas-de-entrada.mjs` la
añade a una ficha sin rehacer su geometría: una consulta solo de puestos y calles del campo, y en la ficha solo cambia
`entrada`; ningún puesto se mueve, se quita ni se añade, y repetirla sobre lo mismo no cambia nada. Las fichas que no
se rehicieron con `puestosDeOsm` (#191) traen puestos en el centro de su línea de entrada; llevan la línea hasta ellos,
que es la raya sobre la que están.

Sacadas de OpenStreetMap el 21-11-2026 para los nueve campos con pasarelas:

| Campo | Puestos | Con línea | De ellos, en mitad de la suya |
|---|---|---|---|
| Los Rodeos (GCXO) | 16 | 16 | 0 |
| Tenerife Sur (GCTS) | 65 | 62 | 0 |
| La Palma (GCLA) | 18 | 15 | 15 |
| Lanzarote (GCRR) | 55 | 28 | 18 |
| Gran Canaria (GCLP) | 82 | 77 | 77 |
| Silvio Pettirossi (SGAS) | 62 | 16 | 10 |
| Barajas (LEMD) | 425 | 333 | 330 |
| Fuerteventura (GCFV) y Guaraní (SGES) | 4 y 4 | 0 | — |

Fuerteventura y Guaraní tienen los puestos puestos a mano y ningún `parking_position` en OpenStreetMap. De los que se
quedan sin línea, unos son nodos sin vía ni calle que acabe en ellos y otros, puestos de la ficha que ya no están donde
estaban en OpenStreetMap. La del 24 va a 61,5° en sus últimos quince metros. Lo miran `puestos-de-osm.test.mjs` (cómo
se saca cada línea) y `lineas-de-entrada.test.ts` (que Los Rodeos las tiene todas, que la del 24 va a 61° ± 3° y que
el aeródromo desplazado se las lleva).

### Lo que no entra: el rumbo por la raya pintada

Se probó, y se ha deshecho. `rumboEnElPuesto` preferiría la línea pintada —el rumbo de sus últimos quince metros, si
mira hacia el edificio— a la ruta. En el 24, con el JAZ 90 y por la 12, va muy bien: a 61°, con el morro a 56,3 m de la
terminal y −8° (antes −22°), 119 de 119 m empujado, giro de 140° y −1° en los primeros treinta metros rodando; y en el
banco del tráfico EC-PSH sale del 17 a 337°, el rumbo de su raya pintada, con todo en orden. Pero el barrido de la
H47b, con el JAZ 90 y por cada cabecera:

- de 234 puestos de contacto, 198 tienen raya pintada y **118 cambian de rumbo** con ella: 15 menos de 5°, 32 de 5° a
  15°, 35 de 15° a 30°, 30 de 30° a 60° y 6 más; la mediana, 20°;
- y, con los tres reactores, los empujes que acaban sobre la raya y mirando por ella **bajan de 539 a 496 de 678**, y
  los del puesto que elige el plan **de 41 a 26 de 42**: el 13 de Los Rodeos por la 30, el 7 de La Palma por la 36, el
  H43 y el J8 de Tenerife Sur y el del plan de Pettirossi por la 02, con el morro de 53° a 90° fuera de la raya o
  a 15–35 m de ella.

Ningún umbral sobre lo que se aparta la pintada de lo de antes lo salva: dejándola solo hasta 10°, ya caen seis
empujes que estaban bien; hasta 15°, que es lo del 24, 532 de 678. Es la regla del empuje: `trayectoriaDelEmpuje`
sigue la ruta, que sale del puesto por el grafo y no por la línea de entrada, y supone el avión en su eje. Con el avión
sobre la raya pintada, la ruta le sale de lado, y el empuje lo deja atravesado.

**Decisión: el rumbo en el puesto sigue siendo el de la ruta** hasta que el empuje sepa salir por la raya pintada:
de espaldas por la línea de entrada hasta donde se junta con la calle, y desde ahí la ruta. La línea ya está en la
ficha para eso.

### Lo medido

- **El barrido**, antes (sobre una copia de db8dd3cd) y con lo que entra: 539 de 678 sobre la raya, 41 de 42 del
  puesto del plan, igual: ningún empuje cambia. Con el rumbo por la raya pintada, 496 y 26 (arriba).
- **El remolque de quien juega**, con el rumbo por la raya pintada, por la 12 y con la tarjeta Intel: todo en orden en
  los dos peldaños (arriba). Sin él, el código del remolque es el de db8dd3cd, el que voló la H59; no se ha vuelto
  a volar.
- **El remolque del tráfico**, con el rumbo por la raya pintada y la tarjeta Intel: bien. EC-PSH en el 17, 22 s con el
  tractor, 36,9 m de culo y nada hacia delante, el tractor a 15,4 m por delante del centro, la calle reservada los 22
  s, nada dentro de un edificio y 41,5 m rodados después.
- **Vitest entero**, una vez y con el código terminado (y el barrido dentro): 572 de 572 ficheros, 11.469 pruebas en
  verde, 29 saltadas y una pendiente, ninguna en rojo, en 1.164 s con dos hilos.
- **El banco del rodaje** (`npm run rodaje`), con el código terminado: 6 de 6.

## Enmienda (21-11-2026, H60b): el empuje sale por la raya pintada, y el avión aparca sobre ella cuando así llega a la calle

### El caso

Lo que dejó la H60: el avión se aparcaba con el rumbo de la ruta del plan, que sale del puesto por el grafo, y no con
el de su línea de entrada pintada. Con el rumbo de la pintada y el empuje siguiendo la ruta, el barrido de la H47b
bajaba de 539 a 496 de 678 y del puesto del plan de 41 a 26 de 42: `trayectoriaDelEmpuje` daba por hecho que el avión
estaba en el eje de la ruta. En un aeropuerto de verdad el avión aparca sobre su raya de entrada, y el tractor lo empuja
de espaldas por esa misma recta —la línea de retroceso, que suele ser su prolongación— hasta la calle, donde lo gira
para que salga mirando por ella.

### Decisión

`empujeDesdeElPuesto`, en `world/remolque.ts`, decide cómo queda el avión en el puesto y por dónde lo saca el tractor,
y lo usan el juego (`prepararElRemolque`) y el tráfico (`empujado`):

1. **El rumbo de la pintada**: el de sus últimos quince metros hasta la parada (`rumboDeLaEntrada`), si mira al
   edificio —a menos de los cincuenta grados de siempre de su pared más cercana—. `rumboEnElPuesto` lo acepta con un
   argumento nuevo, `entrada`, y `entradaDelPuesto` la saca de la ficha para el puesto que hay a menos de cinco metros.
2. **El tractor, de espaldas por su prolongación hasta la ruta** (`rayaDeRetroceso`): la recta del avión hacia atrás
   hasta el primer punto de la ruta, pasados cinco metros del puesto, que cae en ella, a menos de `SIGUE_LA_RAYA`; si
   cae a menos de tres metros de un punto de la ruta, ese punto.
3. **Allí empieza la calle.** Si la ruta sigue desde ahí casi recta —menos de `ESQUINA_QUE_SE_SIGUE`, diez grados—, el
   tractor la sigue y `trayectoriaDelEmpuje` hace lo de siempre. Si hace esquina, la calle es la ruta desde la esquina,
   seguida mientras tuerce hacia el mismo lado y hasta `MIRA_LA_CALLE` —la curva entera, como en la H47b—, y el
   tractor gira el avión a ella con la recta, el arco y la recta de siempre (`rectaArcoRecta`).
4. **Y la pintada se queda si así el empuje sale bien**: el avión va de culo en todo él y sin girar más de lo que da
   la rueda a `DIRECCION_MAXIMA` (`vaDeCulo`), acaba sobre la ruta y mirando por ella (`quedaSobreLaRaya`, la medida
   del barrido: a menos de 3 m de su eje y de 5° de su dirección) y con el morro hacia donde sigue la raya desde el
   cruce (`miraALaCalle`, la medida de `empuje-hasta-la-calle.test.ts`). Si la prolongación no encuentra la ruta, o el
   empuje no cumple alguna de las tres, el avión se pone como antes: con el morro al edificio y la cola por la ruta. Es
   lo que deja el barrido igual o mejor puesto a puesto, y no un umbral.
5. **El tráfico, siempre sobre la pintada** (`siempreLaPintada`): entra en el puesto por ella (`alPuestoPorSuRaya`), sin
   saber todavía por dónde saldrá, y de donde aparca sale. Su empuje es el corto, que no acaba en la calle, y lo demás
   lo rueda; si la prolongación no encuentra su camino, el tractor sigue el camino desde el avión sobre la pintada,
   como lo probó la H60.

No cambia nada del empuje cuando el puesto no tiene raya pintada, ni de la H41b a la H47b.

### La esquina, que vio el banco

La primera versión seguía la ruta entera desde donde la encuentra la prolongación, con `trayectoriaDelEmpuje`. El
barrido salía igual, 539 y 41, pero el banco de quien juega cayó en los dos peldaños: **«empujando no va de culo»,
−0,86** contra el morro (pide menos de −0,9). En el 24 de Los Rodeos la prolongación de la pintada llega a la Z a 124 m
y a 40° de ella, y la Z tuerce al oeste veinticinco metros más allá. Con más de `RECTA_DE_LA_PLATAFORMA` hasta la
esquina, el empuje seguía la raya con sus quiebros (`siguiendoLaRaya`), que dobla con la cuerda de seis metros los
quiebros pequeños de la H47b, y empezaba a girar antes de la esquina, cortándola: el morro saltaba dieciocho grados en
medio metro, con el avión de lado. El barrido no lo ve, porque mira dónde acaba el avión y no cómo llega. De ahí el
punto 3 y el `vaDeCulo` del punto 4.

### Por qué no sale siempre por la pintada

En 202 de los 280 empujes del barrido cuya pintada se aparta más de un grado de la ruta, **la prolongación de la
pintada no encuentra la ruta**: la línea de entrada llega de una calle por la que el plan no va. El 13 de Los Rodeos
por la 30, el del plan, es de esos: su pintada llega del sur-suroeste, cruzando la plataforma, y deja el avión a 18°;
la ruta sale recta hacia el sur, con el avión a 358°, y las dos rectas se separan 20° desde el puesto sin volver a
juntarse. En otros 39 la encuentra y el empuje no sale bien, y se queda como antes. Lo correcto de verdad sería que la
ruta de salida empezara por la línea de entrada, de espaldas, hasta su calle; eso es del rodaje (`reiniciarDesde`,
`parDeSalida`), cambia qué puesto elige el plan en cada campo y queda en «Lo que queda».

### El 24 de Los Rodeos

Por la 12, con el JAZ 90, el del plan: el avión queda **a 61°**, el rumbo de su raya pintada y el del AIP (antes 76°,
el de la ruta). El tractor lo empuja de espaldas por la prolongación de la pintada, a 241°, sobre la plataforma hacia
la Z, y lo gira a la derecha para dejarlo en ella mirando al sur-suroeste, por donde sigue la ruta: **119 m empujado,
giro de 140° con radio 11,5 m y el morro a 201°** (antes, 99 m y 125° siguiendo la ruta). Lo mira
`lineas-de-entrada.test.ts`: el rumbo a 61° ± 3°, los primeros cincuenta metros del empuje en el eje de la pintada y
sin girar, y el final sobre la ruta. Con el JAZ 110 y el JAZ 120 el empuje por la pintada no cumple el punto 4, y se
quedan como antes: 89 m y 125°.

### Lo medido

- **El barrido** (`OGA_BARRIDO_DEL_EMPUJE=1`), antes —main en 75f1e9f3— y después:

  | | Antes | Después |
  |---|---|---|
  | Sobre la raya y mirando por ella | 539 de 678 | 539 de 678 |
  | Del puesto que elige el plan | 41 de 42 | 41 de 42 |
  | Con raya pintada que mira al edificio y se aparta más de 1° de la ruta | — | 280 |
  | De esos, aparcados sobre la pintada | 0 | 39 |

  Fila a fila, ningún empuje cambia de bien a mal ni de mal a bien. Por campo, los que van sobre la pintada contra los
  que no (con la pintada apartada al menos un grado): Pettirossi 15 y 18, Los Rodeos 12 y 24, La Palma 15 y 33,
  Gran Canaria 6 y 51, Tenerife Sur 3 y 24, Lanzarote 1 y 16, Barajas 0 y 75. De los del plan, va sobre la pintada
  apartándose de la ruta el 24 de Los Rodeos por la 12 con el JAZ 90 (15°); los demás del plan con pintada coinciden
  con la ruta a menos de un grado (el 6 de Pettirossi, el 10 de La Palma, el T13 de Gran Canaria, el de Lanzarote por
  la 21) o se quedan como antes. El 560 de Barajas, que sale de lado, sigue siendo el que queda mal.
- **Vitest de lo tocado**: los siete ficheros del remolque, el empuje hasta la calle, las líneas de entrada, la
  terminal y el tráfico empujado, 156 pruebas en verde. `empuja-con-quien-juega-en-su-puesto.test.ts` cambia: con el
  JAZ 20 aparcado junto al 23, el reactor del tráfico, ahora sobre la pintada del 23 a 47° y no a los 78° de su camino,
  empuja hacia el suroeste y no barre el sitio del JAZ 20, que le queda al noroeste; antes esperaba (H51).
- **Vitest entero**, una vez, con el código terminado y el barrido dentro: 573 de 573 ficheros, 11.482 pruebas en
  verde, 29 saltadas y una pendiente, ninguna en rojo, en 1.748 s con dos hilos y los bancos del navegador volando al
  lado.
- **El remolque de quien juega**, por la 12 y con la tarjeta Intel, en los dos peldaños: **todo en orden**. Desde el
  24 a 61°, el morro a 56,3 m de la terminal y −8° (antes −22°), de contacto; −1,00 contra el morro empujando, **119
  de 119 m empujado, giro de 140° con radio 11,5 m, rumbo al acabar 201° y 0° en los primeros treinta metros
  rodando**; nada dentro de un edificio y la terminal de 61,9 a 156,5 m. En la captura del saludo el avión está en la
  Z mirando al sur-suroeste, con la raya verde por delante, y en la de rodando, ya en la R hacia el oeste. La primera
  versión (85d35f1b) cayó aquí: −0,86 en los dos peldaños, con 167 m y −132° (ver «La esquina, que vio el banco»).
- **El remolque de quien juega con el viento del 300** (`OGA_VIENTO=300/10`), desde el 13 por la 30, con la tarjeta
  Intel: **todo en orden** en los dos peldaños, y lo mismo que en la H47b: la pintada del 13 no encuentra la ruta y el
  avión se pone como antes; −0,99 contra el morro, 152 de 152 m empujado, giro de 114°, rumbo al acabar 112°, y 11° en
  Guyrami y 0° en el de cabina en los primeros treinta metros rodando.
- **El remolque del tráfico**, con quien juega en el JAZ 90 y la tarjeta Intel: **bien**. EC-PSH en el 17 a 337°, el
  rumbo de su raya pintada (se aparta un grado de su camino), el tractor enganchado al anunciarlo, 22 s con él, 36,9 m
  de culo y nada hacia delante, el tractor a 15,4 m por delante del centro, la calle reservada los 22 s, nada dentro de
  un edificio y 41,9 m rodados después.
- **El banco del rodaje** (`npm run rodaje`): **no se voló**. Estaba en la cola detrás de los otros tres, y el
  candado del navegador lo tuvo la ronda de cierre hasta el final del tope de esta tanda.
- **El banco de quien juega espera lo que tarda el empuje**: el frenado, hasta una vez y media su largo en segundos, y
  no tres minutos fijos (`ver-remolque-de-quien-juega.mjs`). Con la primera versión el empuje del 24 era de 167 m, y
  un empuje largo que acaba bien no es un fallo.

## Enmienda (21-11-2026, H60c): la ruta de salida empieza por la raya de entrada del puesto

### El caso

Lo que dejó la H60b: el avión aparca sobre su raya pintada y sale de espaldas por ella solo si su prolongación
encuentra la ruta del plan y el empuje por ella va de culo, acaba sobre la ruta y acaba mirando por ella. De los 280
empujes del barrido cuya pintada se aparta más de un grado de la ruta, en 202 la prolongación no encontraba la ruta
—la línea de entrada llega de una calle por la que el plan no sale, como la del 13 de Los Rodeos por la 30— y en 39
la encontraba y el empuje no cumplía las tres. En esos 241 el avión se ponía con el rumbo de la ruta, y no sobre su
raya. La ruta salía del puesto hacia la calle más cercana (`enganches` en `rodaje.ts`), y no hacia la calle a la que
llega su línea de entrada. En un aeropuerto de verdad el tractor saca el avión de espaldas por la línea de retroceso,
que suele ser la prolongación de la de entrada, hasta la calle, y la ruta de rodaje empieza ahí.

### Decisión

Se cambia el punto de partida de la ruta, no la red:

1. **El enganche del puesto, por detrás** (`deEspaldas` en `rodajesDesde`, `enganchePorDetras`). Desde un puesto de
   contacto del que se sale empujado —con pasaje, un avión de pasarela— y con raya pintada que mira al edificio
   (`rumboDeLaPintada`, la misma regla con la que se aparca el avión), la ruta engancha el puesto en el primer tramo
   de calle que cruza la prolongación de la línea de entrada, pasados cinco metros y como mucho a los 220 m de siempre,
   y busca su camino desde ahí hacia un lado o hacia el otro. La recta hasta él tiene que ir por pavimento y, lejos de
   sus puntas, por la plataforma (`porPavimento`, el mismo filtro de cualquier enganche): por donde no hay plataforma
   no se empuja. Si no la encuentra, la ruta de siempre.
2. **Y solo si el tractor saca bien el avión por ella** (`saleBienDeEspaldas` en `plan-de-vuelo.ts`): con la ruta
   como se pinta (`alisarRuta`), el empuje de `empujeDesdeElPuesto` tiene que dejar el avión sobre su raya pintada, que
   es cuando cumple las tres de la H60b. Si no, la ruta de siempre, con lo que pasaba antes. Así ningún empuje que salía
   bien sale peor: lo que no mejora se queda como estaba, fila a fila. Lo usan `reiniciar`, `reiniciarDesde` y la
   elección del par de salida (`paresDeSalida`), que pregunta por cada puesto con cada punto de espera y lo guarda por
   puesto y por los primeros quinientos metros de la ruta.
3. **El empuje por la pintada, también con el cruce donde la raya deja la recta** (`rayaDeRetroceso` con
   `hastaQueLoDeja`). Con la ruta por la propia prolongación, la prolongación la encuentra a los cinco metros y la
   esquina de la calle queda al final de la recta; con más de `RECTA_DE_LA_PLATAFORMA` hasta ella,
   `trayectoriaDelEmpuje` la corta como en «La esquina, que vio el banco». Se prueba primero lo de la H60b y, si no
   cumple, con el cruce en el último punto de la ruta que va por el eje. **No salva ningún empuje del barrido**: sin
   este segundo intento sale igual fila a fila (medido después del vitest entero, quitándolo y volviéndolo a poner).
   Lo que de verdad hace falta en el 24 es el punto 2 (ver «Los que siguen sin salir por la pintada»). Se queda porque
   ya voló en los bancos y en el vitest entero; si nadie le encuentra un caso, se puede quitar.

No cambia nada del tráfico (`siempreLaPintada`), ni del avión que sale de donde aparcó al llegar (`otroTramoDesde`,
que engancha desde donde está), ni de los puestos sin raya pintada o de los aviones que salen de frente.

### Los que siguen sin salir por la pintada

De los 280, 52: en 38 la prolongación sigue sin dar con la ruta y en 14 el empuje por ella no cumple las tres. Mirados
uno a uno con la ruta de espaldas:

- **Barajas, el 312, el 380 a 386, el 560 y el 562** (35 de los 52): la prolongación cruza una calle a pocos metros
  del punto del puesto —a 7 m la WI-6 desde el 312, a 6 m la JI-6 desde el 382, a 4 m la EB-2 desde el 562—, y con
  quince metros de empuje el tractor no tiene dónde girar el avión. Ese empuje **no existe en la realidad**: la calle
  pasa entre la rueda de morro y el tren principal, por debajo del avión, porque esos puestos son de las fichas de
  antes de #191 y están en mitad de su línea de entrada (ver «Lo que queda»). Casi todos salen además de lado, a lo
  largo de la fachada.
- **El 24 de Los Rodeos por la 12, con el JAZ 110 y el JAZ 120**: la prolongación llega a la Z a 124 m, como con el
  JAZ 90, pero el giro de estos dos a la Z, que tuerce al oeste veinticinco metros más allá, no sale de culo ni con la
  esquina de la H60b ni con la de ahora; con la ruta por la prolongación, el primer intento gira 2,9 veces lo que da
  la rueda. No es un empuje imposible —en el AIP el 24 es un puesto de empuje como los demás—: es la regla del giro
  del empuje la que no lo sabe hacer, y se quedan como antes, a 89 m y 125°. El JAZ 90 también se queda como en la
  H60b, con su ruta de antes y sobre la pintada: 119 m y 140°.
- **El 22 y el 23 de Los Rodeos, el 5 de La Palma por la 36 y el M02 de Gran Canaria por la 02**: la prolongación sí
  encuentra calle (la Z a 106 m desde el 23, la R a 145 m desde el 22, una sin nombre a 48 m desde el 5, la J a 61 m
  desde el M02), pero la ruta desde ella sigue recta más allá de lo que el empuje busca, o tuerce donde el empuje no la
  alcanza, y el avión acaba fuera de ella. Tampoco son imposibles; se quedan como antes, bien en el barrido.

### Lo medido

- **El barrido** (`OGA_BARRIDO_DEL_EMPUJE=1`), antes —main en e2e081e9— y después:

  | | Antes | Después |
  |---|---|---|
  | Sobre la raya y mirando por ella | 539 de 678 | **589 de 678** |
  | Del puesto que elige el plan | 41 de 42 | 41 de 42 |
  | Aparcados sobre su raya pintada, de los 572 con ella | 283 | 475 |
  | De los 280 cuya pintada se apartaba más de 1° de la ruta, sobre ella | 39 | **228** |
  | — de los 202 cuya prolongación no encontraba la ruta | 0 | 164 |
  | — de los 39 cuyo empuje no cumplía las tres | 0 | 25 |
  | Del puesto que elige el plan, sobre su raya pintada | 13 de 42 | 19 de 42 |

  Fila a fila, **ninguno pasa de bien a mal** y 50 pasan de mal a bien; ninguno de los que iban sobre su pintada la
  deja. Por campo, de los 241 que no iban sobre ella y ahora sí contra los que siguen sin ir: Gran Canaria 48 y 3,
  Barajas 40 y 35, La Palma 30 y 3, Tenerife Sur 24 y 0, Pettirossi 18 y 0, Lanzarote 16 y 0 y Los Rodeos 13 y 11.
  La primera versión, sin `saleBienDeEspaldas`, daba 585 y 41, pero con seis empujes que pasaban de bien a mal —el 5
  de La Palma por la 36 y el M02 de Gran Canaria por la 02, con los tres reactores— y el 24 de Los Rodeos por la 12 de
  vuelta a los 167 m y −132° de «La esquina, que vio el banco», que el barrido daba por bueno.
- **El puesto del que se sale cambia** en tres campos, siempre con la misma doble raya
  (`puesto-de-salida-de-cada-campo.json`, ocho claves, todas con pasaje): en **Los Rodeos por la 30**, el JAZ 90 y el
  JAZ 110 salen del **12** y no del 13, sobre su pintada, 161 m y 108° con el JAZ 90 (el 13 iba con el rumbo de la ruta,
  152 m y 114°, y ahora también iría sobre la suya); en **La Palma por la 36**, los tres reactores del **6A** y no del
  7, sobre su pintada, 53 m y 100° (el 7 iba a 37° de ella, con 118 m y 115°); y en **Gran Canaria por la 02**, del
  **M02** y no del M01, que se queda como antes (el M01 iría ahora sobre su pintada, con un rodaje que pierde con el del
  M02). Por la 12 de Los Rodeos se sigue saliendo del 24.
- **Elegir la salida** de Barajas con pasaje, en el portátil, con otras pruebas y un banco del navegador al lado: 446
  y 372 ms sin la ruta de espaldas, 442 y 419 ms con ella, en dos tiradas de cada. El empuje de cada puesto se mira una
  vez por cada forma de salir de él, no por cada punto de espera.
- **Vitest de lo tocado**, antes del entero: el remolque, el remolque en cada campo, las líneas de entrada, la
  terminal, el tráfico empujado, el empuje hasta la calle, el rodaje, el rodar por el asfalto, las salidas de Barajas y
  sin saltos, el aeródromo desplazado y las salidas a un puesto, en verde; `puesto-de-salida-de-cada-campo.test.ts`, en
  rojo por las ocho claves de arriba, y rehecho con `OGA_REHACER_SALIDAS=1` después de mirarlas.
- **Vitest entero**, una vez, con el código terminado y el barrido dentro: 573 de 573 ficheros, 11.482 pruebas en
  verde, 29 saltadas y una pendiente, ninguna en rojo, en 1.631 s con dos hilos y los bancos del navegador volando al
  lado. El barrido de dentro, el mismo: 589 de 678 y 41 de 42. Dentro van las pruebas del rodaje de Los Rodeos de
  la H41b a la H41d —`trafico-que-da-la-vuelta`, `de-frente-en-la-calle`, `salida-tapada`, `remontar-por-tipo` y
  `rodar-por-el-asfalto`—, en verde: no ponen pasaje, y la ruta de espaldas no les llega.
- **El remolque de quien juega**, por la 12 y con la tarjeta Intel, en los dos peldaños: **todo en orden**, y lo
  mismo que en la H60b. Desde el 24 a 61°, el morro a 56,3 m de la terminal y −8°; −1,00 contra el morro empujando,
  119 de 119 m empujado, giro de 140° con radio 11,5 m, rumbo al acabar 201° y 0° en los primeros treinta metros
  rodando; nada dentro de un edificio y la terminal de 61,9 a 156,5 m.
- **El remolque de quien juega con el viento del 300** (`OGA_VIENTO=300/10`), con la tarjeta Intel: **todo en orden**
  en los dos peldaños. Sale ahora del **12** y no del 13, sobre su pintada y a 13° de rumbo, con el morro a 71,4 m de la
  terminal y −43° de su pared más cercana; −1,00 contra el morro, **161 de 161 m empujado por la prolongación de la
  pintada, giro de 108° con radio 11,5 m**, rumbo al acabar 112° —el mismo que desde el 13 en la H60b—, y 11° en Guyrami
  y 0° en el de cabina en los primeros treinta metros rodando; nada dentro de un edificio y la terminal de 77,0 a
  208,1 m. En la captura del empuje el avión va de culo por la raya verde, y en la del saludo está en la calle mirando
  al este, con la raya por delante.
- **El remolque del tráfico**, con quien juega en el JAZ 90 y la tarjeta Intel: **bien**. EC-PSH en el 17 a 337°, 22 s
  con el tractor, 36,9 m de culo y nada hacia delante, el tractor a 15,4 m por delante del centro, la calle reservada
  los 22 s, nada dentro de un edificio y 42,7 m rodados después.
- **El banco del rodaje** (`npm run rodaje`): **6 de 6**. Guyrami, de 8 m del eje a 0,6 m; Tukã, 1 m; Taguato, 1,6 m;
  Taguato Ruvicha, 10,1 m (sin ayuda, recto); de 18 m, Tukã 4,3 y Taguato 8,9; y Guyrami con el mando suelto llega al
  punto de espera sin pisar fuera del asfalto.

## Enmienda (22-11-2026, H60d): los empujes que la H60c dejó sin salida

### El caso

Lo que dejó la H60c: los puestos 312, 380 a 386, 560 y 562 de Barajas, 35 empujes del barrido que no salían bien; el
24 de Los Rodeos con el JAZ 110 y el JAZ 120, que se aparcaban con el rumbo de la ruta, a 76°, y no sobre su raya
pintada, a 61°, con 89 m de empuje y 125° de giro; y `hastaQueLoDeja`, el segundo intento de `rayaDeRetroceso`, que no
salvaba ningún empuje.

### Barajas: los puestos están mal puestos, y el AIP dice dónde van

La ficha de Barajas es de antes de #191: cada puesto que OpenStreetMap dibuja como una vía de `parking_position` sale
en la media de sus vértices. Las de estos siete van de una calle de la plataforma a la terminal cruzando otra calle por
el camino, y la media cae pasada esa otra calle:

- el **312** (vía 87196775) sale de la W-6, cruza la WI-6 y acaba suelta a 24 m de la terminal; el puesto de la ficha
  queda 7 m pasada la WI-6;
- el **380, 382, 384 y 386** (vías 87196899, 87196562, 87196916 y 87196764) salen de la J-6, cruzan la JI-6 y acaban a
  13–19 m de la terminal; la ficha los pone 5–12 m pasada la JI-6;
- el **560 y el 562** (vías 87200995 y 87201000) salen de la EC-2, cruzan la EB-2 y acaban a 37 m de la terminal; la
  ficha los pone 3–4 m pasada la EB-2.

El 381, el 383 y el 385 no existen, ni en la ficha ni en OpenStreetMap.

**El AIP pone cada uno en la punta suelta de su vía** (AD 2-LEMD PDC 2.3, WEF 25-DEC-25, y PDC 2.5, WEF 01-OCT-26, de
aip.enaire.es): las coordenadas publicadas, proyectadas a la ficha, caen a 0,1–0,2 m de esa punta en el 380 al 386 y en
el 562, y a 3 m en el 312 y el 560; el puesto de la ficha está a 54–59 m del publicado en el 312 y el 380 al 386, y a 89
m en el 560 y el 562. Es lo que dice la wiki de OpenStreetMap —«the last node of the way should be where the nose wheel
is parked»— y lo que lee `puestosDeOsm` con la regla de #191. **Ninguno es imposible en la realidad**: los siete salen
en retroceso («R») y son de contacto con la terminal, la observación (1): «PRKG 300 a 312, 330 a 394 y 500 a 586». El
AIP da también hacia dónde queda el morro al acabar el retroceso, «APROAR»: al norte el 312, el 560 y el 562, y al sur
el 380 al 386.

**El parche, sin meter** (`h60d-puestos-a-su-parada.patch`, fuera del repositorio). `lineas-de-entrada.mjs` lleva a su
parada el puesto que está en mitad de su línea cuando otra calle cruza esa línea antes de llegar a él, con la línea
entera, y quita la copia si allí ya había uno con su `ref`; los demás puestos del centro de su línea se quedan. Es una
regla de los datos, sin nombrar campo ni puesto: con lo que OpenStreetMap traía el 21-11-2026, mueve 49 puestos de
Barajas (de los 330 que están en mitad de su línea; entre ellos los siete, el 308, el 310, el 374, el 378, 28 del 540 al
578 por la EB-2 y la EB-6, y una copia del 175, que se quita) y uno sin `ref` de Lanzarote; en La Palma y Gran Canaria,
ninguno. Pettirossi no se pudo pasar: la respuesta guardada de Overpass vino vacía. Con el parche:

| | Main | Con el parche |
|---|---|---|
| Empujes del barrido | 678 | 904 |
| Sobre la raya y mirando por ella | 589 | 814 |
| Del puesto que elige el plan | 41 de 42 | **42 de 42** |
| De los 678 de antes, de mal a bien | — | 16: el 382, el 384 y el 386, con los tres reactores, sobre su pintada |
| De los 678 de antes, de bien a mal | — | **3: el 560**, con el JAZ 90 por las dos y con el JAZ 110 por la 18 |
| Nuevos (puestos que pasan a ser de contacto) | — | 226: 212 bien y 14 no (el 373, el 376 y el 560 y el 562 con el JAZ 120) |

No se mete porque el 560 empeora fila a fila. En su sitio de verdad su raya pintada va al oeste, hacia la terminal que
tiene a 53 m, y la pared más cercana le queda al sur, a 37 m: noventa grados fuera, y `rumboDeLaPintada`, que pide la
pintada a menos de cincuenta grados de la pared más cercana, no la acepta. El avión se pone mirando al sur y la ruta del
plan le sale a lo largo de la fachada. Lo mismo pasa con el 312 (la terminal a 29 m por delante y la pared más cercana
al norte, a 24 m) y con el 562 (a 50 m por delante y al norte a 37 m), que ya salían mal. Los «bien» de antes del 560
eran de un puesto que no existe: con la EB-2 a 2,8 m por detrás de la rueda de morro, debajo del avión. Lo que falta
para meterlo es que el avión sepa aparcarse sobre una pintada que llega a una esquina de la terminal, con otra pared al
lado más cerca que la de delante. Y también hay que rehacer `puesto-de-salida-de-cada-campo.json` en Barajas, que con el
parche cambia de puesto (con el JAZ 90 por la 36, al menos: la prueba para en el primero).

Con los 440 puestos del centro de su línea de los cuatro campos llevados a su parada —rehacer las fichas con
`puestosDeOsm`, lo de «Lo que queda»—, el barrido sale con 1.060 empujes, 824 bien y **27 de 42 del plan**: 37 mal en La
Palma y 73 en Gran Canaria. Eso pide su tanda.

### El 24 de Los Rodeos con el JAZ 110 y el JAZ 120

**Caben, y salen en retroceso.** AD 2-GCXO PDC 1.2 (WEF 06-AUG-26), la fila del 24: «24 – 282913.9N 0162052.29W R
B744 – INCOMP. 23, 25 (1) (2)». El B744 es el mayor de la tabla; el JAZ 120, de la clase del 747-400, y el JAZ 110, de
la del 787, caben. El 22, el 23 y el 25 admiten hasta el B3XM. La ortofoto PNOA y OpenStreetMap son los que miró la H59:
las dos pasarelas del pasillo, una recogida junto al 24, el nodo 11560035671 y la línea de entrada 1425730831. El plan
hace bien en mandarlos ahí; lo que fallaba era el empuje.

**Lo que fallaba: el cruce, seis metros más allá.** Con la ruta de siempre, la prolongación de la pintada encuentra la
Z a 124 m, como con el JAZ 90, y el empuje gira a ella con la recta, el arco y la recta de la H60b. Pero la ruta de un
avión grande se alisa con su radio de giro, y la esquina de la Z es una curva más ancha: el cruce, que sigue la curva
entera mientras tuerce hacia el mismo lado, acababa seis metros más allá, y la Z tuerce al oeste a diecisiete metros de
él. Con el morro puesto por la Z, la raya de los treinta metros que siguen al cruce ya se iba más de cinco grados
(`miraALaCalle`), y la pintada no se quedaba. De culo y acabando sobre la raya, sí salía.

**Decisión:** si lo de siempre no cumple, se prueba con el cruce donde la prolongación encuentra la raya y la calle con
el rumbo que lleva allí (`porLaRecta`, en `empujeDesdeElPuesto`). En el 24 por la 12, el JAZ 110 y el JAZ 120 quedan **a
61°, sobre su pintada, con 98 m de empuje y 142° de giro con radio 25,8 y 25,6 m**, y acaban en la Z a 1,1 m de su eje y
mirando por ella. Con el JAZ 90 no cambia nada: 119 m y 140°. En el barrido cambia también el M02 de Gran Canaria con la
pista a 201°, con los tres: se aparca sobre su pintada, 8° de la ruta, con 67 m y 121° con el JAZ 90 (antes 62 m y 116°,
con el rumbo de la ruta). `lineas-de-entrada.test.ts` mira los tres en el 24; los primeros veinte metros de empuje en el
eje de la pintada, porque con una batalla de veintiséis metros el arco empieza a los veinticinco.

### `hastaQueLoDeja`, quitado

Sin él, el barrido sale igual fila a fila: con los datos de main (los cinco empujes que cambian son los del 24 y el M02,
que con él tampoco salían por la pintada) y con los de Barajas del parche, los 904 empujes idénticos. No tenía prueba
propia. Lo que se pierde es un segundo intento para la ruta que sale de espaldas por la propia prolongación
(`deEspaldas`) cuando su recta hasta la esquina pasa de `RECTA_DE_LA_PLATAFORMA`; hoy no hay ninguna en los nueve
campos, y si la hubiera, `saleBienDeEspaldas` deja la ruta de antes (la H60c, punto 2): ningún empuje sale peor, el
avión se aparca con el rumbo de la ruta.

### Lo medido

- **El barrido** (`OGA_BARRIDO_DEL_EMPUJE=1`), antes —main en 32807b80— y después:

  | | Antes | Después |
  |---|---|---|
  | Sobre la raya y mirando por ella | 589 de 678 | 589 de 678 |
  | Del puesto que elige el plan | 41 de 42 | 41 de 42 |
  | Aparcados sobre su raya pintada, de los 572 con ella | 475 | 480 |

  Fila a fila, ninguno cambia de bien a mal ni de mal a bien; cinco pasan a la pintada (el 24 con el JAZ 110 y el JAZ
  120, el M02 con los tres). Con el parche de Barajas, la tabla de arriba.
- **Vitest de lo tocado**: el barrido, el puesto de salida de cada campo, las líneas de entrada, el remolque, el
  remolque en cada campo, el empuje con quien juega en su puesto, la salida mirando a la terminal, el tráfico empujado y
  el tractor, 181 pruebas en verde. El puesto de salida de cada campo no cambia.
- **Vitest entero**, una vez, con el código terminado y el barrido dentro: 573 de 573 ficheros, 11.484 pruebas en
  verde, 29 saltadas y una pendiente, ninguna en rojo, en 1.623 s con dos hilos y los bancos del navegador volando al
  lado. El barrido de dentro, el mismo: 589 de 678 y 41 de 42.
- **El remolque de quien juega**, por la 12 y con la tarjeta Intel, en los dos peldaños: **todo en orden**, y lo mismo
  que en la H60c: desde el 24 a 61°, −1,00 contra el morro, 119 de 119 m empujado, giro de 140° con radio 11,5 m, rumbo
  al acabar 201° y 0° en los primeros treinta metros rodando; nada dentro de un edificio. En la captura del empuje el
  avión va de culo por la raya verde, con el tractor en el morro, y en la del saludo está en la Z mirando al
  sur-suroeste, con el tractor apartado y la raya por delante.
- **El remolque de quien juega con el viento del 300** (`OGA_VIENTO=300/10`), con la tarjeta Intel: **todo en orden**
  en los dos peldaños. Desde el 12, sobre su pintada; 161 de 161 m empujado, giro de 108° con radio 11,5 m, rumbo al
  acabar 112°, y 11° en Guyrami y 0° en el de cabina en los primeros treinta metros rodando; nada dentro de un edificio.
  En la captura del empuje va de culo por la raya verde, y en la del saludo está en la calle con la raya por delante y
  el tractor apartado.
- **El remolque del tráfico**, con quien juega en el JAZ 90 y la tarjeta Intel: **bien**. EC-PSH en el 17 a 337°, 22 s
  con el tractor, 36,9 m de culo y nada hacia delante, el tractor a 15,4 m por delante del centro, la calle reservada
  los 22 s, nada dentro de un edificio y 41,1 m rodados después.
- **El banco del rodaje** (`npm run rodaje`): **6 de 6**. Guyrami, de 8 m del eje a 0,6 m; Tukã, 1 m; Taguato, 1,6 m;
  Taguato Ruvicha, 10,2 m (sin ayuda, recto); de 18 m, Tukã 4,3 y Taguato 8,8; y Guyrami con el mando suelto llega al
  punto de espera sin pisar fuera del asfalto.
- **El remolque de quien juega con el JAZ 120 desde el 24** (`OGA_AVION=jaz-120 OGA_TRAMO=guyrami`), por la 12 y con
  la tarjeta Intel: **todo en orden**. El morro a 54,0 m de la terminal y −8°, de contacto; −1,00 contra el morro, **98
  de 98 m empujado, giro de 142° con radio 25,6 m, rumbo al acabar 203°** y −3° en los primeros treinta metros rodando;
  nada dentro de un edificio y la terminal de 61,9 a 128,5 m. En la captura del empuje el 747 va de culo por la
  prolongación de su pintada, a 070 en el PFD, y en la del saludo está en la Z, con sus letreros a los lados, mirando
  al sur-suroeste con la raya por delante y el tractor apartado. Solo el peldaño de Guyrami: el otro no cabía en el
  tope.

## Enmienda (22-11-2026, H60e): los puestos de Barajas, a su parada, y la raya que llega a una esquina

### El caso

Lo que dejó la H60d: el parche que lleva a su parada los puestos de las fichas de antes de #191 cuando otra calle cruza
su línea de entrada antes de llegar a ellos —el 312, el 380 al 386, el 560 y el 562 de Barajas, a 54–89 m de donde los
pone el AIP (AD 2-LEMD PDC 2.3, WEF 25-DEC-25, y PDC 2.5, WEF 01-OCT-26)— no se metió porque el 560 empeoraba fila a
fila. En su sitio de verdad su raya pintada va al oeste, a la fachada que tiene a 53 m, y la pared más cercana es la del
ala, a 37 m al sur: `rumboDeLaPintada`, que pedía la raya a menos de cincuenta grados de la pared más cercana, la daba por
ir de lado, y el avión se ponía mirando al ala y salía a lo largo de la fachada. Al 312 y al 562 les pasaba lo mismo.

### Decisión

1. **El parche de la H60d, tal cual** (`scripts/lineas-de-entrada.mjs`, regla de los datos sin nombrar campo ni puesto):
   mueve 48 puestos de Barajas y uno sin `ref` de Lanzarote, y quita una copia del 175.
2. **La raya mira al edificio si llega de frente a la pared más cercana o a la pared a la que va** (`paredDeDelante`,
   en `rumboDeLaPintada`). La pared a la que va es la primera que corta la prolongación de la raya hacia delante, a
   menos de `ALCANCE_DE_LA_PASARELA` —más allá no hay pasarela que la una al avión—, y de frente es lo de siempre:
   menos de cincuenta grados de su perpendicular. `rumboEnElPuesto`, con el que aparca el tráfico, usa la misma regla.
   Es lo de un puesto en una esquina de la terminal: la pasarela sale de la pared que el avión tiene delante, no de la
   del ala de al lado.
3. **Las dos paredes, no solo la de delante.** Con solo la de delante se perdían dos puestos que ya aparcaban sobre su
   raya: el 23 de Los Rodeos, cuya raya va de frente a la fachada que tiene a 57 m y corta antes un chaflán de once
   metros que le queda a 62°, y el T7 de Barajas, cuya raya pasa rozando la esquina de su pared más cercana, a 41 m, y
   corta de lado, a 78°, la de detrás. La pared a la que va es el tramo del polígono que corta, y una fachada dibujada
   tiene chaflanes y quiebros. Con las dos, ningún puesto deja de aceptar su raya.

De los 544 puestos con raya pintada de los nueve campos, la aceptan ahora seis más y ninguno menos: el 312, el 373, el
376, el 560 y el 562 de Barajas —todos «R» y de contacto en el AIP— y el 1 de Pettirossi. La fachada que tienen delante
les queda a 29, 31, 37, 53 y 49 m en Barajas, y la pared más cercana, de lado o de espaldas a la raya. El 1 de Pettirossi
va a un tramo de cinco metros y medio a 73 m, con la pared más cercana a 55° de su raya; no se ha mirado contra el AIP
de la DINAC.

### El puesto del que se sale en Barajas, contra el AIP

`puesto-de-salida-de-cada-campo.json` cambia en tres claves, todas por la 36 y con pasaje
(`OGA_REHACER_SALIDAS=1`, después de mirarlas):

| Avión, por la 36 | Antes | Ahora | En el AIP (PDC 2.5, WEF 01-OCT-26) |
|---|---|---|---|
| JAZ 90 | el 329 | el **540** | a 0,3 m del publicado; salida «R», APROAR N, de contacto |
| JAZ 110 | el 560, en mitad de su línea (a 89 m del publicado) | el **578** | a 0,2 m; «R», APROAR N, de contacto |
| JAZ 120 | el otro 329 de la ficha, que lo tiene dos veces | el **578** | ídem |

Los dos son de las rampas R-22 y R-20, de los de «PRKG 300 a 312, 330 a 394 y 500 a 586» de la observación (1), y
salen en retroceso; con el JAZ 90 el empuje del 540 es de 126 m y 115° de giro y acaba con el morro al norte, el APROAR
del AIP, y con el JAZ 110 y el JAZ 120 el del 578 va por su raya pintada, 90 m y 91°. **Por la 18 no cambia nada, y no está bien**: los tres salen del 329, y en
el AIP (PDC 2.3, WEF 25-DEC-25) el 329 es de la rampa R-12, de salida autónoma («A»), APROAR W, y no está entre los de
contacto; el punto de la ficha queda a 32 m al norte del publicado. El juego lo da por puesto de contacto porque está a
menos de lo que alcanza una pasarela de la terminal, que es la única regla que tiene (`esPuestoDeContacto`). Queda en
«Lo que queda».

### Lo medido

- **El barrido** (`OGA_BARRIDO_DEL_EMPUJE=1`), antes —main en 3fed5100, que en el empuje es el código de la H60d, y su
  tabla—, con el parche solo —la tabla de la H60d— y con el parche y la regla:

  | | Antes | Con el parche solo | Con los dos |
  |---|---|---|---|
  | Empujes | 678 | 904 | 904 |
  | Sobre la raya y mirando por ella | 589 | 814 | **848** |
  | Del puesto que elige el plan | 41 de 42 | 42 de 42 | **42 de 42** |
  | De los 678 de antes, de mal a bien | — | 16 | **33** |
  | De los 678 de antes, de bien a mal | — | 3 (el 560) | **0** |
  | Nuevos (puestos que pasan a ser de contacto) | — | 226: 212 bien y 14 no | 226, **todos bien** |
  | Salen de lado | 84 | 81 | 45 |
  | Aparcados sobre su raya pintada, de los que la tienen | 480 de 572 | 693 de 798 | 729 de 798 |

  Los 33 que pasan de mal a bien: el 382, el 384 y el 386 con los tres reactores (los de la H60d); el 312 y el 562 con
  el JAZ 90 y el JAZ 110 por las dos cabeceras y el 312 con el JAZ 120; el 560 con el JAZ 110 por la 36, el del plan de
  antes; y el 1 de Pettirossi con los tres por las dos. Contra el parche solo, 34 de mal a bien y ninguno al revés: los
  tres del 560 que el parche estropeaba, y los 14 nuevos que salían mal (el 373, el 376 y el 560 y el 562 con el JAZ
  120). Siguen mal en Barajas el 306, el 330 y el 370 (13 filas), como antes.
- **Vitest de lo tocado**, antes del entero: las líneas de entrada (con las tres pruebas nuevas: la terminal en L, la
  raya de espaldas y los de Barajas y el 23 de Los Rodeos), el remolque, el remolque en cada campo, el empuje con quien
  juega en su puesto, la salida mirando a la terminal, el tráfico empujado, el tractor, el puesto de salida de cada
  campo, las salidas de Barajas, del tráfico, a un puesto y sin saltos, los puestos de línea y en el pavimento, parar
  en el puesto, el aeródromo desplazado y el rodar por el asfalto: 18 ficheros, 339 pruebas en verde y una saltada.
- **Vitest entero**, una vez, con el código terminado y el barrido dentro: 574 de 574 ficheros, 11.504 pruebas en
  verde, 30 saltadas y una pendiente, ninguna en rojo, en 1.183 s con dos hilos y los bancos del navegador volando al
  lado. El barrido de dentro, el mismo: 848 de 904 y 42 de 42.
- **El remolque de quien juega en Barajas** (`OGA_ESCENARIO=barajas`, que sale por la 36L), con el JAZ 90, la tarjeta
  Intel y solo el peldaño de Guyrami: **todo en orden**. Desde el 540, de contacto, con el morro a 56,5 m de la
  terminal; −1,00 contra el morro, **126 de 126 m empujado, giro de 115° con radio 11,5 m, rumbo al acabar 360°** —el
  APROAR N del AIP— y 14° en los primeros treinta metros rodando; nada dentro de un edificio y la terminal de 62,1 a
  163,3 m. En la captura del saludo el avión está en la calle mirando al norte, con el tractor apartado, el señalero
  saludando y la raya verde por delante; en la de cabina, la raya amarilla y la verde por delante del morro a 359.
- **El remolque de quien juega**, por la 12 y con la tarjeta Intel, en los dos peldaños: **todo en orden**, lo mismo
  que en la H60d: desde el 24 a 61°, −1,00 contra el morro, 119 de 119 m empujado, giro de 140° con radio 11,5 m, rumbo
  al acabar 201° y 0° en los primeros treinta metros rodando; nada dentro de un edificio. En la captura del saludo está
  en la Z mirando al sur-suroeste, con el tractor apartado y la raya por delante.
- **El remolque de quien juega con el viento del 300** (`OGA_VIENTO=300/10`), con la tarjeta Intel: **todo en orden**
  en los dos peldaños. Desde el 12, sobre su pintada; 161 de 161 m empujado, giro de 108° con radio 11,5 m, rumbo al
  acabar 112°, y 11° en Guyrami y 0° en el de cabina en los primeros treinta metros rodando; nada dentro de un edificio.
  En la captura del saludo está en la calle con la raya por delante y el tractor apartado.
- **El remolque del tráfico**, con quien juega en el JAZ 90 y la tarjeta Intel: **bien**. EC-PSH en el 17 a 337°, 22 s
  con el tractor, 36,9 m de culo y nada hacia delante, el tractor a 15,4 m por delante del centro, la calle reservada
  los 22 s, nada dentro de un edificio y 42,4 m rodados después.
- **El banco del rodaje** (`npm run rodaje`): **6 de 6**. Guyrami, de 8 m del eje a 0,6 m; Tukã, 1 m; Taguato, 1,6 m;
  Taguato Ruvicha, 10,1 m (sin ayuda, recto); de 18 m, Tukã 4,3 y Taguato 8,8; y Guyrami con el mando suelto llega al
  punto de espera sin pisar fuera del asfalto.

## Enmienda (22-11-2026, H60f): cada puesto sabe de qué tipo es y cómo se sale, del AIP

### El caso

Lo que dejó la H60e: por la 18 de Barajas el plan sacaba a los tres reactores empujados del 329, que en el AIP (AD 2-LEMD
PDC 2.3, WEF 25-DEC-25) es de la rampa R-12, de salida autónoma («A») y no está entre los de contacto, y su punto de la
ficha caía a 32 m del publicado. El juego daba por de contacto cualquier puesto a lo que alcanza una pasarela de la
terminal (`esPuestoDeContacto`), y no sabía de ninguno si se sale de él con tractor o por sus medios, ni qué avión cabe.

### Lo que publica el AIP, puesto a puesto

Las cartas PDC de la parte AD 2 (aip.enaire.es) traen la tabla «Características de los puestos de estacionamiento»:
coordenadas, salida («R» retroceso, «A» autónoma, «A-R» o «A/R» las dos), mayor avión (designador de tipo de la OACI),
hacia dónde queda el morro y observaciones, con las incompatibilidades. Si el puesto tiene pasarela lo dice una
observación —la (2) en Los Rodeos, la (4) en Gran Canaria— o una lista —la observación (1) de cada carta de Barajas:
«T-1 a T-35 y 70 a 74», «PRKG 300 a 312, 330 a 394 y 500 a 586»—. Tenerife Sur, Lanzarote, La Palma, Fuerteventura y
El Hierro no lo dicen; Barajas no publica mayor avión. La Gomera y Cuatro Vientos no tienen carta PDC.

| Campo | Hojas (WEF) | Puestos en la carta | De la ficha, casados por `ref` |
|---|---|---|---|
| Los Rodeos (GCXO) | PDC 1.2 (06-AUG-26) | 45 | 15 de 16 |
| Barajas (LEMD) | PDC 1.3 a 1.7 (29-OCT-26), 2.3 (25-DEC-25), 2.4 a 2.6 (01-OCT-26) | 409 | 409 de 424 |
| Gran Canaria (GCLP) | PDC 1.3 a 1.5 (09-JUL-26) | 84 | 81 de 82 |
| Tenerife Sur (GCTS) | PDC 1.3 (16-APR-26) y 1.4 (05-SEP-24) | 56 | 56 de 65 |
| Lanzarote (GCRR) | PDC 1 (01-OCT-26) | 31 | 27 de 55 |
| La Palma (GCLA) | PDC 1.2 (15-MAY-25) | 19 | 16 de 18 |
| Fuerteventura (GCFV) | PDC 1.2 y 1.3 (07-AUG-25) | 55 | 0 de 4 (los de la ficha son a mano) |
| El Hierro (GCHI) | PDC 1 (11-JUN-26) | 6 | 6 de 9 |

Se leen con `pdftotext -layout` y `scripts/puestos-del-aip.mjs extraer`, y la tabla entera, cada puesto con su hoja,
va en `data/aerodromes/aip/<campo>.pdc.json`; `juntar` pone a cada puesto de la ficha `aip` —salida, mayor avión,
contacto y hoja— y a la ficha `aipPuestos`, con las hojas y su fecha. Las filas sin salida —los puestos de prueba de
motores de Barajas, los helipuertos de Fuerteventura, los de aviación general de Lanzarote— no se leen. En un campo
cuyo AIP dice cuáles son de contacto, el puesto de la ficha que no está en la carta no lo es (`contacto: false`, salida
`null`): en Barajas el lavadero, los cuatro de prueba de motores, el 403, dos copias del 177 y siete sin `ref`; en Los
Rodeos y Gran Canaria, uno sin `ref` en cada uno.

**Pettirossi.** La DINAC publica en AD 2.1-14.2 (07 AUG 2025, AMDT AIRAC 01) el plano de estacionamiento de la
plataforma 1 con las coordenadas de las seis puertas, «GATE 1» a «GATE 6», y nada más: ni salida, ni mayor avión. Las
cuatro primeras caen a 4–8 m de los puestos 1 a 4 de la ficha; el 5 y el 6, a 23 y 25 m. Se queda como estaba: sin la
salida y el mayor avión no hay nada que el plan pueda usar, y mover el 6 —del que sale el plan por la 20— pide su
barrido. Ver «Lo que queda».

### Decisión

1. **El plan solo saca empujado de un puesto que el AIP no desmiente** (`valeParaElEmpuje`, en
   `world/puestos-del-aip.ts`): de contacto si la carta lo dice, de salida con tractor («R» o «AR») y que admita el
   avión. La regla de la pared se queda —es la que sabe dónde está la pasarela en el dibujo—, y el AIP quita lo que ella
   deja pasar y no es así. Sin el dato, manda la pared, como antes.
2. **Nadie va a un puesto que no lo admite** (`admite`, en `puestosEnElAsfalto`): el mayor avión de cada puesto, por
   envergadura, que es lo que da la letra de clave de la OACI. Un puesto de helicóptero no admite ningún avión. Si en un
   campo no lo admite ninguno, todos, como antes: el avión tiene que tener dónde estar.
3. **De un puesto «A» se sale por sus medios** (`saleConRemolque`, con lo del AIP): el tractor no se engancha y el
   avión rueda hacia delante, como la avioneta; y lo mismo en uno que la carta no da por de contacto. El tráfico usa la
   misma regla, sin envergadura, que la suya no se sabe allí.
4. **Si el AIP publica un mayor avión que lo admite, cabe** (`puestosDeLinea`): ese número ya cuenta las paredes, las
   pasarelas y el puesto de al lado. Sin esto, en Los Rodeos el JAZ 110 —que solo cabe en los de B744, el 12 y el 24,
   con el tejado del pasillo de las pasarelas a un ala (H59)— se iba a la regla de la avioneta.
5. **El plan no elige un puesto del que se sale de lado** (`saleDeLado`, en `parDeSalida`): si del elegido se sale
   empujado y la raya sale del puesto a más de cincuenta grados de la cola (`rayaDeLado`), prueba el siguiente de la
   lista, hasta ocho; si ninguno, el primero. Por la 18 de Barajas, sin el 329, el siguiente era el 330, que sale así:
   quince metros de empuje con el avión atravesado (era de los «siguen mal» de la H60e, y lo sigue siendo).
6. **El puesto lejos de su punto publicado, a él por su raya** (`juntar`): la regla de la H60e —el puesto va a su
   parada— con el AIP como fuente de la parada. A más de diez metros (`LEJOS`), el puesto va al punto publicado, con su
   línea de entrada cortada o alargada hasta él; si el punto publicado no cae en su raya ni en su prolongación (tres
   metros), la ficha y el AIP no dicen el mismo puesto, y no se mueve. Dos copias con su `ref` en el mismo punto se
   quedan en una.

| Campo | A su punto publicado | Lejos y fuera de su raya, sin mover | Copias quitadas |
|---|---|---|---|
| Barajas | 327, de 12 a 124 m (mediana 45) | 14: el T27, el T31, el 626 al 628, el 120 al 124A y el LAV2 | 9 |
| Gran Canaria | 76, de 10 a 36 m | — | — |
| Tenerife Sur | 1, el S41, 14 m | — | — |
| Los Rodeos | — | 1, el 13, a 11 m al lado de su raya | — |

**La Palma y Lanzarote, sin mover** (`--sin-mover`): con ellos movidos —los 16 de La Palma, de 29 a 98 m, y 8 de
Lanzarote— salían de lado diez filas de La Palma y tres del T6 de Lanzarote que salían bien, y tres del plan en La
Palma. Llevan lo del AIP y siguen donde estaban. Ver «Lo que queda».

### Los puestos que cambian

**De tipo**, con el JAZ 90 —los de contacto de los que el plan lo puede sacar empujado—: en Los Rodeos dejan de serlo
el 17 («A», ATR 72, sin pasarela) y uno sin `ref`; en Gran Canaria, diez —el T13, el T12A, el T10, del M01 al M04, el
N02 y el N03 sin pasarela en la carta, y uno sin `ref`—; en Barajas, seis —del 320 al 329, de la R-12, que la carta no
da por de contacto— y pasan a serlo 36 que estaban en el centro de su línea y ahora están en su parada. Con el JAZ 110 y
el JAZ 120, además, los que no los admiten: en Los Rodeos se quedan el 12 y el 24 (el JAZ 120, solo el 24: al 12 ya no
llegaba por la regla de la pared), en La Palma el 6A y el 4A (A339), en Tenerife Sur tres de nueve, en Gran Canaria dos de 23 y en
Lanzarote ocho de catorce. **De sitio**, 404: los de la tabla de arriba.

**El puesto del que se sale con pasaje**, el de `puesto-de-salida-de-cada-campo.json`, rehecho con
`OGA_REHACER_SALIDAS=1` después de mirarlo (58 de sus 418 claves cambian; 19 con pasaje):

| Campo, avión y pista | Antes | Ahora | En el AIP |
|---|---|---|---|
| Barajas, JAZ 90, 36 | 540 | **516** | «R», de contacto, APROAR S (PDC 2.4) |
| Barajas, JAZ 110 y 120, 36 | 578 | **508** | «R», de contacto, APROAR S (PDC 2.4) |
| Barajas, JAZ 90 y 110, 18 | 329 | **332** | «R», de contacto, APROAR N (PDC 2.3) |
| Barajas, JAZ 120, 18 | 329 | **334** | ídem |
| Gran Canaria, los tres, 03 | T13 (sin pasarela) | **T12** | «R», B744, pasarela (PDC 1.4) |
| Gran Canaria, JAZ 90, 21 | M02 (ATR 72, sin pasarela) | **T01** | «R», C17, pasarela |
| Gran Canaria, JAZ 110 y 120, 21 | M02 | **T12** | ídem que arriba |
| Los Rodeos, JAZ 120, 30 | uno sin `ref`, junto al 12 | **24** | «R», B744, pasarela (PDC 1.2) |
| Tenerife Sur, JAZ 110 y 120, 07 | H43 (B763) | **R42** | «R», B77W |
| Lanzarote, JAZ 110 y 120, 03 | T2 (B763) | **T1** | «R», B744 |
| La Palma, JAZ 110 y 120, 18 | 10 (A321) | **6A** | «R», A339 |

En Barajas por la 36 el puesto cambia porque el 516 y el 508 estaban en el centro de su línea, a 59 m de su parada y
demasiado lejos de la terminal para ser de contacto; en su sitio lo son, y se rueda menos desde ellos.

### Lo medido

- **El barrido** (`OGA_BARRIDO_DEL_EMPUJE=1`), antes —main en 0ef15dda— y después:

  | | Antes | Con el AIP, sin el punto 5 y con La Palma y Lanzarote movidos | Después |
  |---|---|---|---|
  | Empujes | 904 | 890 | **878** |
  | Sobre la raya y mirando por ella | 848 | 780 | **782** |
  | Del puesto que elige el plan | 42 de 42 | 36 de 42 | **42 de 42** |
  | Salen de lado | 45 | 95 | 75 |
  | Aparcados sobre su raya pintada, de los que la tienen | 729 de 798 | 663 de 754 | 662 de 740 |

  Fila a fila, contra antes: **6 de bien a mal**, las del N01 de Gran Canaria con los tres por las dos cabeceras, y 4 de
  mal a bien, el 306 de Barajas con el JAZ 110 y el JAZ 120. El N01 es de contacto y «R» en el AIP (PDC 1.3), pero su
  punto publicado queda a 36 m del de la ficha, que estaba en el centro de su línea: los «bien» de antes eran de un
  puesto que no está ahí, como el 560 de la H60d. Desde su sitio la raya sale de lado, y el plan no lo elige. Salen 252
  filas —los puestos que el AIP no da por de contacto, de salida autónoma o que no admiten el avión, y las copias— y
  entran 226, de los puestos que pasan a ser de contacto en su parada: 180 bien y 46 no, todos en Barajas (el 538, el
  539, el 548, el 579 y del 582 al 585). Siguen mal el 330 y el 370 de Barajas.
- **Vitest de lo tocado**: el barrido, la prueba nueva (`puestos-del-aip.test.ts`), los puestos de línea, el empuje con
  quien juega en su puesto —el reactor del tráfico de Los Rodeos sale ahora empujado del 14 y no del 17—, las líneas de
  entrada y la salida de Barajas: 6 ficheros, 74 pruebas en verde; y antes, con 22 ficheros de lo tocado, 455 en verde y
  11 en rojo que son las de arriba y el puesto de salida de cada campo, rehecho.
- **Vitest entero**, una vez, con el código terminado y el barrido dentro: 578 de 578 ficheros, 11.550 pruebas en
  verde, 30 saltadas y una pendiente, ninguna en rojo, en 1.281 s con dos hilos y los bancos del navegador volando al
  lado. El barrido de dentro, el mismo: 782 de 878 y 42 de 42.
- **El remolque de quien juega**, por la 12 y con la tarjeta Intel, en los dos peldaños: **todo en orden**, lo mismo
  que en la H60e: desde el 24 —«R», B744 y pasarela—, −1,00 contra el morro, 119 de 119 m empujado, giro de 140° con
  radio 11,5 m, rumbo al acabar 201° y 0° en los primeros treinta metros rodando; nada dentro de un edificio. En la
  captura del empuje va de culo por la raya verde con la persona de tierra en el morro, y en la del saludo está en la Z
  mirando al sur-suroeste, con el tractor apartado y la raya por delante.
- **El remolque de quien juega con el viento del 300** (`OGA_VIENTO=300/10`), con la tarjeta Intel: **todo en orden**
  en los dos peldaños, lo mismo que en la H60e. Desde el 12, sobre su pintada; 161 de 161 m empujado, giro de 108° con
  radio 11,5 m, rumbo al acabar 112°, y 11° en Guyrami y 0° en el de cabina en los primeros treinta metros rodando;
  nada dentro de un edificio. En la captura del saludo está en la calle con la raya por delante y el tractor apartado.
- **El remolque de quien juega en Barajas** (`OGA_ESCENARIO=barajas`, por la 36L), con el JAZ 90, la tarjeta Intel y
  solo el peldaño de Guyrami: **todo en orden**. Ahora desde el 516, de contacto, con el morro a 50,6 m de la terminal y
  de frente a ella; −1,00 contra el morro, **122 de 122 m empujado, giro de 91° con radio 11,5 m, rumbo al acabar 181°**
  —el APROAR S del AIP— y 13° en los primeros treinta metros rodando; nada dentro de un edificio y la terminal de 56,2 a
  174,9 m. En la captura del puesto el avión mira a los pilares de la T4 con la baliza por encender, y en la del saludo
  está en la calle mirando al sur, con el tractor apartado, el señalero saludando y la raya verde por delante.
- **No se volvió a mirar** el remolque del tráfico en el navegador: en el vitest, el reactor del tráfico de Los Rodeos
  sale ahora empujado del 14, con el tractor antes de cinco segundos; el banco del tráfico (`ver-remolque-del-trafico`)
  mira el 17, y hay que mirarlo con el 14.

## Enmienda (22-11-2026, H65): el tráfico tampoco sale de un puesto con la raya de lado

### El caso

Con el AIP de la H60f, el reactor del tráfico de Los Rodeos —EC-PSH, con quien juega en el JAZ 90 en el 24— dejó el 17,
«A» en la carta, y se fue al 14. La H60f lo miró solo en vitest. En el navegador, `ver-remolque-del-trafico.mjs` dio
**«no va de culo (17,7 m)»**. El 14 es «R», de pasarela y B3XM en la carta (PDC 1.2), y lo que falla no es el AIP sino
la raya: la del camino sale del puesto hacia el oeste, a lo largo de la fachada, a unos 77° de la cola. Sin calle por
detrás, el empuje corto del tráfico (`trayectoriaDelEmpuje` sin la plataforma) ponía la calle a 34 m por la raya, de
lado, y giraba el avión 103° con la rueda de morro al tope de los setenta —radio 5,4 m en el tren principal— en 17,8 m
de empuje: casi un giro en el sitio, con la cola barriendo hacia el este, que es lo que un avión empujado no hace.

### Decisión

**La regla del punto 5 de la H60f vale también para el tráfico.** El plan de quien juega ya no elegía un puesto del que
se sale de lado (`saleDeLado`); el tráfico no lo miraba. Ahora `salida`, en `suelo-del-trafico.ts`, no da por buena la
ruta de un puesto de contacto del que el tractor lo sacaría con la raya a más de cincuenta grados de la cola
(`rayaDeLado`), con el avión como lo aparca el tráfico —sobre su pintada, siempre— y la raya hasta su doble raya; el
buscador pasa al siguiente puesto. Si ninguno la da de otra manera, como antes: un avión sin salida no despega. El
empuje del tráfico y la comprobación salen de la misma cuenta (`empujeDelTrafico`). Nada propio del 14: con la regla,
EC-PSH sale del 13 —«R», de pasarela y B3XM en la misma carta—, sobre su pintada a 18°, con un empuje de 37 m, giro de
90° y radio 14,9 m, el de la rueda a 45°.

### Lo medido

- **El remolque del tráfico** (`OGA_GPU=1 node scripts/ver-remolque-del-trafico.mjs`), con la tarjeta Intel: **bien**.
  Antes, desde el 14: 17,7 m de culo en 17 s con el tractor. Ahora, desde el 13: 22 s con el tractor, **36,9 m de
  culo**, 0,00 m hacia delante, el tractor a 15,4 m por delante del centro, la calle reservada los 22 s, nada dentro de
  un edificio y, suelto, 40,9 m rodados hacia delante. En la captura del puesto el avión mira a la terminal con el
  tractor en el morro; en la del empuje va de espaldas por la plataforma, y en la del final rueda solo.
- **`empuja-con-quien-juega-en-su-puesto.test.ts`**: el puesto que espera es el 13 (−317,5), y el tractor sigue saliendo
  antes de cinco segundos.
- **Vitest entero**, una vez, con el código terminado: 578 de 578 ficheros, 11.549 pruebas en verde, 31 saltadas y una
  pendiente, ninguna en rojo, en 1.484 s con dos hilos y los bancos del navegador volando al lado.
- **El remolque de quien juega**, por la 12 y con la tarjeta Intel, en los dos peldaños: **todo en orden**, lo mismo que
  en la H60f: desde el 24, −1,00 contra el morro, 119 de 119 m empujado, giro de 140° con radio 11,5 m, rumbo al acabar
  201° y 0° en los primeros treinta metros rodando; nada dentro de un edificio.
- **El remolque de quien juega con el viento del 300** (`OGA_VIENTO=300/10`), con la tarjeta Intel: **todo en orden** en
  los dos peldaños, lo mismo que en la H60f: desde el 12, 161 de 161 m empujado, giro de 108° con radio 11,5 m, rumbo al
  acabar 112°, y 11° en Guyrami y 0° en el de cabina en los primeros treinta metros rodando; nada dentro de un edificio.
- **El remolque de quien juega en Barajas** (`OGA_ESCENARIO=barajas`), con el JAZ 90 y la tarjeta Intel, ahora en los
  dos peldaños: **el empuje, en orden en los dos**, lo mismo que en la H60f —desde el 516, −1,00 contra el morro, 122 de
  122 m, giro de 91° con radio 11,5 m, rumbo al acabar 181°, 14° en Guyrami y 0° en el de cabina en los primeros treinta
  metros, nada dentro de un edificio—. **Y un rojo en el peldaño de cabina**, «la radio de tierra, fuera de orden (2, 0,
  1, 3, 4)»: en la tira no está el «cleared to» de la ruta de quien juega, y el `/cleared to/` del banco cogió el «runway
  three six left, cleared to land» de un avión del tráfico que aterrizaba (EC-HEQ), metido entre el empujar y el freno.
  Esta enmienda solo toca de qué puesto sale el tráfico, y no la radio de quien juega, pero que no venga de ella no
  está comprobado: la H60f pasó Barajas solo en Guyrami, y en el de cabina no hay tirada de antes con la que
  compararlo. Ver «Lo que queda».
- **`npm run rodaje`**: 6 de 6.

## Enmienda (22-11-2026, H66): en Barajas no hay ruta que autorizar, y el banco busca la tuya

### El caso

El rojo que dejó la H65: `OGA_GPU=1 OGA_ESCENARIO=barajas node scripts/ver-remolque-de-quien-juega.mjs`, en el peldaño
de cabina, daba **«la radio de tierra, fuera de orden (2, 0, 1, 3, 4)»**. En la tira no estaba el «cleared to» de la ruta
de quien juega, y el `/cleared to/` del banco cogía el «runway three six left, cleared to land» de EC-HEQ, que aterrizaba
entre el empujar y el freno.

### Ya pasaba antes

El mismo banco, solo en el de cabina y con la tarjeta Intel, sobre dos copias fijas:

- **La tanda 22 publicada** (3028690a): **«en cabina falta algo de la radio de tierra (−1, 0, 1, 2, 3)»**. La tira tiene
  el permiso de empujar, las tres frases de la persona de tierra y, del tráfico, un «rodando a la cabecera» y un «hold
  short»; ningún «cleared to», ni tuyo ni de otros. Es el mismo hueco: la H65 lo vio «fuera de orden» porque esa vez
  aterrizaba alguien y su «cleared to land» lo rellenaba.
- **Antes de la H60e** (8a1c7a0d): **«la radio de tierra, fuera de orden (4, 0, 1, 2, 3)»**. El mismo hueco, y esta vez
  el «cleared to land» de EC-TFF, que aterrizaba después del «Desconecto», lo cogía al final.

En las dos se sale del mismo puesto que en la H60d —36 m de empuje y 91° de giro—, y en las dos falta lo mismo. No empieza
en ningún commit de estas tandas: la regla que calla la ruta es de cuando la torre empezó a decir a dónde se va
(99e3e1a7, septiembre), y Barajas entró después y sin destino (4998d27a, noviembre). Hasta la H65 el banco de Barajas
solo se había volado en Guyrami, donde la radio de tierra no habla.

### Qué era

**No hay ruta.** El mundo de Barajas no tiene destinos —`MADRID_BARAJAS` no lleva `destino`: es el del capítulo de la
noche de Madrid, fuera del hangar, y Asunción no se monta como vecino—, así que el juego no monta ningún campo más y su
despegue es una vuelta al campo (`rutaDelVuelo`: de `barajas` a `barajas`). `autorizarLaRuta` sale sin decir nada con
`this.vecinos.length === 0 || this.destinoId === this.salidaId`, que es la regla general: en una vuelta al campo la torre
no nombra límite. La comandante dice lo mismo en la misma tira: «Hoy damos una vuelta por los alrededores y volvemos acá
mismo». En Los Rodeos, sin destino pedido, `destinoDeSalida` da el vecino más cercano, Tenerife Sur, y por eso allí sale
«cleared to Tenerife Sur» antes del empuje.

Las otras dos explicaciones no son: el campo tiene torre y no es AFIS (el «pushback and start-up approved», que mira lo
mismo, sí se dice), y `autorizarLaRuta` no mira de qué puesto se sale, así que los puestos del AIP de la H60e y la H60f
no tocan esto.

### Decisión

**El juego no se toca.** Callar la ruta en una vuelta al campo es la regla de todos los campos, y en Barajas se cumple.

**El banco** (`ver-remolque-de-quien-juega.mjs`):

1. **Lo de la torre, solo si es para ti**: el «cleared to» y el «pushback» cuentan si la tira lleva tu matrícula delante
   —la escribe delante de lo que la torre te dice a ti— o tu indicativo dicho dentro (`__oga.indicativo()`). Lo de la
   persona de tierra va por el cable y es solo tuyo, como antes.
2. **La ruta, solo si se va a otro campo** (`__oga.rutaDelVuelo()`): con destino, la ruta primero y después el resto, como
   siempre; en una vuelta al campo, el permiso de empujar primero, y es un fallo que la torre te dé una ruta.
3. Escribe la ruta del vuelo y tu matrícula, para que la próxima vez se vea a la primera.

### Lo medido

- **El remolque de quien juega en Barajas** (`OGA_ESCENARIO=barajas`), con el JAZ 90, la tarjeta Intel y el banco nuevo,
  en los dos peldaños: **todo en orden**. La ruta, de `barajas` a `barajas`, vuelta al campo; en Guyrami, nada de la radio
  de tierra; en el de cabina, «pushback and start-up approved» con ZP-ARI delante, el «empezamos a empujar», el freno y el
  «Desconecto», en su orden y una vez cada uno, y ningún «cleared to» tuyo. El empuje, lo mismo que en la H65: desde el
  516, −1,00 contra el morro, 122 de 122 m, giro de 91° con radio 11,5 m, rumbo al acabar 181°, 13° en Guyrami y 0° en el
  de cabina en los primeros treinta metros, nada dentro de un edificio.
- **El remolque de quien juega en Los Rodeos por la 12**, con el banco nuevo, la tarjeta Intel y solo el peldaño de
  cabina: **la radio, en orden**: la ruta, de `tenerife-norte` a `tenerife-sur`; «cleared to Tenerife Sur» y «pushback
  and start-up approved», los dos con ZP-ARI delante, el «empezamos a empujar», el freno y el «Desconecto», una vez cada
  uno. El empuje, 119 de 119 m, giro de 140° con radio 11,5 m y rumbo al acabar 201°, como en la H65,
  pero con la máquina cargada —carga media de 64 en el minuto— tardó más de los 180 s que espera el banco, y el banco dio
  tres rojos de reloj: «no acaba de empujar», «sin motores el tractor no espera (empujando)» y «en cabina los motores
  arrancaron empujando sin pedirlo», que es la tecla del final pulsada a destiempo. No se pudo repetir.
- **Por la 30** (`OGA_VIENTO=300/10`): **no se voló**. Esperó turno de navegador 24 minutos detrás de una ronda de
  cierre y se cortó al llegar el tope de tiempo del encargo.

### Lo que queda

- **Un avión de línea que sale de Barajas lleva su autorización de ruta** —de «Madrid Autorizaciones», antes de pedir el
  empuje— y no hace vueltas al campo: Barajas no es un campo para volar suelto (`MADRID_BARAJAS`). El banco lo vuela así
  porque es la única forma de sacar a quien juega empujado de un puesto de Barajas. Darle a ese despegue su ruta pide un
  destino que el juego no monta como vecino —Asunción, el del capítulo— y no se ha hecho.
- **La voz de la torre y de la persona de tierra de Barajas es la paraguaya**: `hablaDe` da «canario» a los OACI que
  empiezan por GC y «paraguayo» a todo lo demás, así que LEMD sale con la torre de Asunción y con Celso. Una de Madrid
  pide grabar sus frases.
- **El tráfico de Barajas aterriza por la 36L**, porque el juego opera una sola pista por campo; en la configuración norte
  el AIP da las llegadas por la 32L y la 32R (AD 2-LEMD, 2.20), y la 36L es de salidas.

## Enmienda (24-11-2026, H75): La Palma y Lanzarote, a su punto publicado, y se aparca sobre la línea publicada

### El caso

Lo que dejó la H60f: La Palma y Lanzarote llevaban lo del AIP sin moverse. Llevados los dieciséis puestos de La Palma y
los ocho de Lanzarote a su punto, salían de lado diez filas de La Palma y las del T6 de Lanzarote.

### Por qué salían de lado

No era el APROAR, ni la raya de la calle, ni metros que falten en OpenStreetMap. Eran dos cosas distintas:

- **En La Palma, la regla de la pared.** El avión solo se aparcaba sobre su raya pintada si la raya iba de frente a una
  pared (`rumboDeLaPintada`). Las líneas de La Palma van todas paralelas, de la R al este (91°), y pasan por los dos lados
  de la terminal. Con los puestos a 29–98 m de su sitio, en mitad de la plataforma, la pared más cercana les quedaba casi
  delante y la regla acertaba de casualidad; en su punto, el 10 la tiene a 56° a la derecha, el 11 a 86°, y el 4 y el 4A a
  84° y 77° a la izquierda. Con la raya rechazada, el avión se ponía mirando de lado a la esquina de la terminal y la ruta,
  que sale por la línea, le quedaba de lado. La carta (AD 2-GCLA PDC 1.1, WEF 02-OCT-25) dibuja los de retroceso mirando
  al este, y la casilla 20 lo dice: «the entry line into the parking stand will be followed».
- **En Lanzarote, la ficha.** El T6 no tenía raya. La línea estaba, pero apuntada aparte, como otro puesto sin nombre a 65 m
  de su punto, en el centro de ella: es lo de las fichas de antes de #191, y había catorce. Trece llegan, por la otra
  mitad, al punto publicado de un puesto que la ficha trae como nodo y sin línea —nueve acaban a menos de un metro de él;
  el T2 y el T3 paran 22 y 15 m antes del final de la suya—, y la del 7, a su nodo. Además, el juego usaba esas copias como puestos, sin nada del
  AIP: por la 21, con pasaje, el JAZ 110 y el JAZ 120 salían de la copia del 9, que es de ATR 72, y sin él, de la del 16
  (B39M) por la 21 y de la del 23 (B752) por la 03.
- **Y el mayor avión del T6 no se leía.** «A21N/B3XM» —con la marca de cambio de la enmienda en medio— y «A333/AS32» se
  quedaban sin dato, y el T6, que es de A21N, admitía al JAZ 110 y al JAZ 120.

### Decisión

1. **La raya publicada vale sin mirar la pared** (`seEntraPorSuRaya`, `LineaDeEntrada.publicada`): si la carta da el puesto
   de salida con tractor («R» o «AR») y el puesto está en su punto publicado, se aparca sobre su línea. Las paredes eran la
   manera de saber, sin otro dato, si una raya dibujada era la de entrar de frente; la carta lo dice. Vale para el avión de
   quien juega, la ruta de salida y el tráfico, en los seis campos con puntos casados.
2. **El que no está en su punto, no** (`aip.lejos`): un puesto que no se pudo llevar al suyo porque no cae en su raya lleva
   a cuántos metros queda, y para él manda la pared, como antes. Son los 14 de Barajas, el 13 de Los Rodeos y el 7 de
   Lanzarote.
3. **La línea sin nombre es del puesto a cuyo punto llega** (`casar`, en `scripts/puestos-del-aip.mjs`): un puesto sin `ref`
   en el centro de su línea, si la otra mitad llega al punto publicado de uno que la ficha trae sin línea, es una copia: se
   le da la línea, se lleva al publicado y la copia se quita. Y el que se llama de otra manera que la carta y está donde la
   carta pone uno que la ficha no tiene es ese: el segundo «23» de Lanzarote es el 22, el «2» de La Palma el H2 (de
   helicóptero), y el 403 de Barajas, que no está en la carta, el 402. El que no tiene ni nombre ni línea, a menos de veinte
   metros de uno de la carta, se quita: uno de La Palma, a seis metros del eje de la R, del que salían las avionetas, y diez
   de Lanzarote.
4. **El ancho entre dos incompatibles, con la paralela a las de ellos** (`lineaEntreIncompatibles`, `entradaDeducida`): el
   T7 de Lanzarote (A343, «INCOMP. T3, T4») no tiene línea en OpenStreetMap, y la carta (AD 2-GCRR PDC 1-1) la dibuja en
   medio de las del T3 y el T4 y paralela. Solo si los incompatibles con línea quedan a los dos lados y sus líneas son
   paralelas; sale el T7 y ninguno más.
5. **Una pasarela llega por delante o por la izquierda** (`leLlegaLaPasarela`): en un puesto publicado con su línea, si la
   carta no dice cuáles tienen pasarela, el plan no da por de contacto el que tiene la terminal a la derecha o detrás. Es
   el 11 de La Palma, que en su punto queda a 78 m de la esquina y el plan pasaba a elegir por la 18; la carta dibuja las
   pasarelas delante de la terminal, y el 11 queda al norte de ella.
6. **El mayor avión con varios tipos** se lee y admite el que más (`admite`); el helicóptero que va con él no cuenta.
7. **`--sin-mover` se quita**: ya no hay campo que lo use.

El APROAR no hace falta para esto, y el empuje sigue sin usarlo: La Palma no lo publica. Ver «Lo que queda».

### Lo que va a su punto

| Campo | Puestos casados con la carta | En su punto | Sin mover, y por qué |
|---|---|---|---|
| La Palma | 17 (16 y el H2) | **17**: de 21 a 98 m movidos, todos por su raya, y el 12 y el 14 (autónomos, sin raya), a su punto de la plataforma | ninguno |
| Lanzarote | 27 | **26**: 14 movidos, de 2 a 22 m, y los demás ya estaban a menos de diez | el **7**: el AIP lo publica en 285705.90N 0133627.65W, a 136 m de su fila, junto a la terminal y fuera de su línea. Con 0133622.65W caería a 0,7 m del final de su línea y a 3 m del nodo de OpenStreetMap, así que parece una errata de cinco segundos. No se usa: se queda en el nodo, con su línea |
| Barajas | 401 | 387, con el 402 (35 m), que la ficha llamaba 403 | los 14 de la H60f |

### El barrido y el plan

Los tres reactores, las dos cabeceras y cada puesto de contacto, antes —main en 809545a4— y después:

| | Antes | Después |
|---|---|---|
| Empujes | 878 | **846** |
| Sobre la raya y mirando por ella | 782 | **775** |
| No | 96 | **71** |
| Salen de lado | 75 | **56** |
| Del puesto que elige el plan | 42 de 42 | **42 de 42** |
| Sobre su raya pintada | 662 | **711** |

Con los puestos movidos y nada más, La Palma y Lanzarote daban 64 de 90 y 26 de lado; antes, 76 de 88; ahora, 56 de 56.

Por campo:

| Campo | Antes: bien de empujes · de lado | Después | De bien a mal | De mal a bien | Salen |
|---|---|---|---|---|---|
| La Palma | 26 de 26 · 0 | **26 de 26** · 0 | 0 | 0 | 0 |
| Lanzarote | 50 de 62 · 6 | **30 de 30** · 0 | 0 | 6 | 32 |
| Tenerife Sur | 23 de 30 · 7 | **30 de 30** · 0 | 0 | 7 | 0 |
| Gran Canaria | 26 de 34 · 8 | **32 de 34** · 2 | 0 | 6 | 0 |
| Barajas | 595 de 650 · 40 | 595 de 650 · 40 | 0 | 0 | 0 |
| Los Rodeos | 17 de 18 · 1 | 17 de 18 · 1 | 0 | 0 | 0 |
| Pettirossi | 45 de 58 · 13 | 45 de 58 · 13 | 0 | 0 | 0 |

**Ninguna fila de bien a mal.** Las 32 que salen son de Lanzarote: las de las copias sin nombre, 20, y las doce del JAZ 110 y
del JAZ 120 desde el T5, el T6 y el 10, que son de A21N (seis de ellas ya iban mal). Las que pasan a bien: en Lanzarote el T5, el
T6, el T7 y el 10; en Tenerife Sur el R42, el H43 y el J8; en Gran Canaria el N01, el de la H60f. En Lanzarote los empujes
de 150 a 296 m por la 03 pasan a 89–134, salvo el T2, 268 m. Las que siguen mal en Barajas (55) son de ocho puestos que no
tienen línea en OpenStreetMap —el 330, el 538, el 539, el 548, el 579, el 582, el 583 y el 585— y de dos que la tienen y
cuyo empuje se hace de frente, el 370 y el 584; en Gran Canaria, las del N11, sin línea.

**El plan cambia de puesto** en siete de las 42: en La Palma, el JAZ 90 por la 36 del 6A al 8; en Lanzarote, por la 21, de
la copia del 9 al T7 con el JAZ 110 y el JAZ 120 y al 10 con el JAZ 90 —el 10, «R», A21N/B3XM, de la T2, con la terminal
delante—; y en Gran Canaria por la 21, los tres al N01 —«R», de pasarela (PDC 1.3)—, del que hasta aquí la raya salía de
lado. De las 418 claves de `puesto-de-salida-de-cada-campo.json`, rehecho con `OGA_REHACER_SALIDAS=1` después de mirarlo,
cambian 49: 15 con pasaje —las siete, y las ocho del mismo puesto en su sitio nuevo— y 34 sin él, 16 de La Palma, 13 de
Lanzarote y 5 de Barajas (el 403, que es el 402). Sin pasaje, el JAZ 110 y el JAZ 120 salen en Lanzarote del 14 y del T1,
los de B744.

### Lo medido

- **La mesa**: el barrido de antes y el de después, con la medida de la prueba (`comoAcaba`), fuera de vitest; el de antes
  es el publicado (878, 782, 75 y 662).
- **Las paredes**, con la misma mesa: el morro, la cola y las puntas de las alas en cada medio metro de cada empuje contra
  todos los edificios de la ficha. Antes se metían en uno cinco filas —el J8 de Tenerife Sur por la 07 con los tres, y el T6
  de Lanzarote por la 21 con el JAZ 110 y el JAZ 120—, y nueve más pasaban a menos de siete metros; después, en La Palma,
  Lanzarote, Tenerife Sur y Gran Canaria no se mete ninguna, y lo más cerca que pasan es a 6,1 m, el morro del JAZ 90 parado en
  el 4 de La Palma, de una torre de iluminación. En Barajas, Los Rodeos y Pettirossi, igual que antes, fila a fila.
- **Pruebas nuevas**: cada puesto de los seis campos, a diez metros o menos de su punto publicado o con `lejos` dicho; las
  catorce líneas de Lanzarote y el T7; el 2 de La Palma; el 11 sin pasarela; la raya publicada y `leLlegaLaPasarela` con
  terminales de mentira; y, en La Palma, Lanzarote y Tenerife Sur, cada puesto de contacto con los tres reactores por las dos
  cabeceras, sobre su raya, sin que salga de lado y acabando en la del plan. Y los que ya había, con el plan que no elige lo
  que el AIP desmiente, en los seis campos.
- **Vitest entero**, una vez, con el código terminado y el barrido dentro: 584 de 584 ficheros, 11.645 pruebas en verde,
  31 saltadas y una pendiente, ninguna en rojo, en 1.364 s con dos hilos. El barrido de dentro, el mismo: 775 de 846 y 42
  de 42.
- **En planta**, dibujados los empujes de La Palma y Lanzarote sobre la ficha, con el avión en el puesto y al acabar: los de
  La Palma, sobre su línea mirando al este y hasta la R; los de Lanzarote, hasta la calle de la plataforma, salvo el T2 de
  la 03.
- **No se voló el navegador**: los bancos del remolque de quien juega —por la 12 y la 30 de Los Rodeos, y los de La Palma y
  Lanzarote— estuvieron cincuenta minutos en cola detrás de otros y no les tocó turno. En Los Rodeos los dieciocho empujes
  del barrido salen igual, fila a fila, y no cambia ninguna de sus claves del puesto de salida.

### Lo que queda

**El T2 de Lanzarote por la 03**, del que sale el JAZ 90: 268 m de empuje por la C hasta la R (290 antes). La línea del T2
cae donde la calle de la plataforma y la C se juntan: la ruta por la línea tuerce a la C a nueve metros de llegar a la
calle, el empuje por ella no acaba mirando por la raya (`no-acaba-en-ella`), y el plan se queda con la ruta de siempre, que
sale derecha a la C; el tractor la sigue entera, como antes. El AIP lo da con el morro al NE al acabar, en la calle de la
plataforma: es el caso para usar el APROAR. **El APROAR**: lo publican Lanzarote y Barajas y el empuje no lo usa; medido
con los puestos de contacto de después, el morro acaba hacia donde dice el AIP en 17 de las 30 filas de Lanzarote que lo
tienen (17 de 42 antes, con las copias y los de A21N) y en 301 de las 638 de Barajas. Usarlo pide que la ruta elija el lado
de la calle. Los ocho puestos de Barajas sin línea en OpenStreetMap, el 370 y el 584, y Pettirossi. Y la longitud del 7 de
Lanzarote, por si el AIP la corrige.

## Enmienda (24-11-2026, H76): el APROAR que publica el AIP, en el empuje

### El caso

Lo que dejaron la H60f y la H75: las cartas PDC de ENAIRE dan, puesto a puesto, el APROAR —hacia dónde queda el morro al
acabar el retroceso—, y el empuje elegía el lado por el camino más corto a la pista en uso. El AIP de Lanzarote lo dice con
todas las letras: «towed push-back manoeuvres will be accomplished according to AD 2-GCRR PDC, unless GMC advises
otherwise» (AD 2-GCRR, casilla 20). Lo cumplían de casualidad 17 de las 30 filas de Lanzarote y 313 de las 650 de Barajas.

### Lo que publican las cartas

| Campo | Puestos con salida en retroceso y APROAR | Con varios |
|---|---|---|
| Lanzarote (PDC 1, WEF 01-OCT-26) | 14 | — |
| Barajas (PDC 1.3 a 1.7, WEF 29-OCT-26; 2.3, WEF 25-DEC-25; 2.4 a 2.6, WEF 01-OCT-26) | 266 | 21 |
| Fuerteventura (PDC 1.2 y 1.3) | 23, pero los cuatro de la ficha son a mano y no casan | — |
| Tenerife Sur (PDC 1.3 y 1.4) | 4 —AG21, G20, J22 y R19—, ninguno de los de contacto del juego | — |

Los Rodeos, Gran Canaria y La Palma no lo dan, y El Hierro es de salida autónoma: en esos, como hoy.

**Las condiciones**, de las observaciones de Barajas, leídas hoy en las cartas en vigor: «NE/SW», «E/W», «S/E» y «E/W/S»
dejan elegir —el 580 y el 582, «E/W/S», y el 145, «NE/SW/SE», no los leía el guion, que solo entendía dos—; en el 163, el
165 y los LAV, la (5) y la (6) de la PDC 1.7 lo dan según la pista en uso: «en Configuración Norte, aproar al S sobre A6 y
en Configuración Sur aproar al E sobre A5». Las demás dicen hasta dónde se remolca —la (2), la (3), la (4), la (8) y la (9)
de la PDC 1.7, y la (3) y la (4) de la PDC 2.7, solo si se aproa al sur desde el 580 o el 582— y no el lado: no se usan.

### Por qué no se cumplía

De las 350 filas que no: en 282 —11 de Lanzarote y 271 de Barajas— el empuje acababa en su calle con el morro al otro lado;
en 16 —una, el T2 de Lanzarote—, al otro lado y después de más de ciento cincuenta metros, por una calle que no es la suya;
en 13, en otra calle; y en 39 de Barajas salía de lado o atravesado, de un puesto del que el tractor no sabía sacarlo.

### Decisión

1. **La ficha lleva el APROAR** de cada puesto (`aip.aproar`, y `aip.aproarPorPista` donde depende de ella), de
   `scripts/puestos-del-aip.mjs`. `aproarDe` lo da en rumbos para la pista en uso, y `cumpleElAproar` dice si un morro lo
   cumple: a menos de sesenta grados, que la carta lo da con ocho puntos cardinales y la calle de Lanzarote va al 028 y al
   208 con el NE y el SW publicados.
2. **La ruta de salida sale hacia él** (`rutasHaciaElAproar` en el plan, `rodajesConSentido` en `rodaje.ts`): de espaldas
   por la raya pintada hasta la primera calle que encuentra, y por ella en el sentido publicado —de los dos que tiene, el
   que queda a menos de noventa grados—; con varios, por el que menos se rueda. El empuje, que deja el avión mirando hacia
   donde va la raya, acaba así con el morro hacia el APROAR, sin regla nueva en él. Se queda si el tractor lo saca bien: lo
   de la H60b —de culo, sobre la raya y mirando por ella— y el morro donde toca.
3. **Y no da la vuelta para ahorrar camino.** El buscador de rutas anda por nudos, y saliendo hacia un lado daba media
   vuelta en el primer cruce y volvía por la misma calle. `rodajesConSentido` anda por tramos con su sentido, y no tuerce
   más de ciento veinte grados de uno a otro: si la pista en uso queda del otro lado, la vuelta se da por las calles. Se
   corre solo para los puestos que lo publican.
4. **Recalculada, la raya sigue hacia donde mira el avión** (`enLaCalle`). El JAZ 110 y el JAZ 120 acaban el empuje a
   treinta y siete metros de la raya que traían del puesto, más de los veinticinco con los que el plan la rehace; por lo más
   corto les saldría por la cola en cuanto la pista quede al otro lado. Solo a lo que llega un empuje del puesto: más allá,
   el que se sale de la raya la recupera por lo más corto, como todos.
5. **Sin raya pintada, perpendicular a la pared**, y si no, por la calle más cercana: con APROAR publicado se prueban las
   tres, por ese orden, y se queda la primera por la que el tractor lo saca bien. Arregla cuatro puestos de Barajas que
   salían mal: el 548, el 579 y el 582, sin línea, y el 370, que se empujaba de frente o 281 m por la S-4.
6. **La línea pintada es pavimento** (`pintadaHasta`): en el dique de la T4 de Barajas la ficha deja un hueco entre la línea
   del puesto y su calle, y de diez puestos con su línea y su APROAR —el 520, el 522, el 524 al 526, del 528 al 530, el 532
   y el 533— no salía ninguna ruta. Entre la punta de la línea y el puesto no hace falta que el dibujo tenga el asfalto.
7. **El tráfico, igual** (`haciaSuAproar` en `suelo-del-trafico.ts`): del puesto que elige, con su empuje corto, hacia su
   APROAR, si así sale bien. El puesto se elige como antes. En Lanzarote el reactor sale por la 03 del T2, que acababa al 204
   y ahora al 027, y por la 21 del 10, del 027 al 208; en Barajas ya lo cumplía por las dos (el 502 y el 508, al S).
8. **La radio de tierra no cambia.** «Pushback and start-up approved» y las tres frases de la persona de tierra no dicen
   hacia dónde: no hay lado que pueda contradecir al que se hace, y no hace falta frase nueva.

### El APROAR, el barrido y el plan

Los tres reactores, las dos cabeceras y cada puesto de contacto, antes —main en 7823fa29— y después:

| Campo | APROAR, antes | Después | Bien de empujes, antes | Después | De lado | Plan |
|---|---|---|---|---|---|---|
| Lanzarote | 17 de 30 | **30 de 30** | 30 de 30 | 30 de 30 | 0 → 0 | 6 de 6 → 6 de 6 |
| Barajas | 313 de 650 | **674 de 710** | 595 de 650 | **674 de 710** | 40 → **24** | 6 de 6 → 6 de 6 |
| Tenerife Sur, Los Rodeos, Gran Canaria, La Palma, Pettirossi | no lo hay | — | 30 de 30, 17 de 18, 32 de 34, 26 de 26, 45 de 58 | igual, fila a fila | 0, 1, 2, 0, 13 → igual | 30 de 30 → 30 de 30 |
| **Todos** | 330 de 680 | **704 de 740** | 775 de 846 | **854 de 906** | 56 → **40** | 42 de 42 → **42 de 42** |

**Ninguna fila de bien a mal**; 19 de mal a bien, todas de Barajas, y 60 que entran, las de los diez puestos del punto 6,
todas bien. Sobre su raya pintada, 711 → 780. Ocho empujes de más de ciento cincuenta metros pasan a menos y ninguno al
revés; los de Lanzarote van de 88 a 134 m, y el T2 de Lanzarote por la 03, de 268 m por la C a **113 m, con el morro al 028** en la calle de la
plataforma.

**Los que no lo cumplen**: siete puestos de Barajas, 36 filas, los mismos que ya salían mal o sin su lado.

| Puesto | APROAR | Por qué |
|---|---|---|
| 330 | N | sin línea en OpenStreetMap; la pared que tiene delante le queda al norte, y de espaldas a ella no hay calle |
| 538, 539 | W | sin línea; su calle, la EB-7, queda a 107 m de espaldas y la ficha no tiene asfalto entre medias |
| 583, 586 | N | sin línea, en la esquina del dique; de espaldas a la pared no llegan a la EA-2 |
| 585, por la 36 | N | sin línea; ídem. Por la 18 sí, por la calle más cercana, y atravesado como antes |
| 584, por la 36 | N | con línea, pero la EA-2 acaba a cinco metros al norte de ella y la ruta tuerce a la GATE-11: no hay recta en la que dejarlo |

El plan no elige ninguno. Se quedan como estaban.

**El plan cambia de puesto** en ocho de las 42: en Lanzarote, por la 03, el JAZ 90 del T2 al T3; por la 21, del 10 al 9, y
el JAZ 110 y el JAZ 120 del T7 al T1 —los tres con el APROAR del AIP, que desde el de antes obligaba a rodar más—; en
Barajas, por la 36 el JAZ 90 del 516 al 532, y por la 18 los tres, del 332 y el 334 al 520, que son de los diez del punto 6.

### Lo medido

- **La mesa**: el barrido de antes y el de después, con la medida de la prueba (`comoAcaba`), fuera de vitest; el de antes
  es el publicado en la H75 (846, 775, 56 y 711).
- **Las paredes**, con la misma mesa: el morro, la cola y las puntas de las alas en cada medio metro de cada empuje contra
  todos los edificios de la ficha. En Lanzarote y Tenerife Sur no se mete ninguno ni antes ni después, y lo más cerca que
  pasan es lo mismo, 19,5 y 11,4 m. En Barajas, de las 650 de antes, se meten las mismas
  siete —las seis del 330 y el 585 con el JAZ 110 por la 36, que no cambian— y a menos de cinco metros pasan las mismas
  doce. De las 60 que entran, ninguna: lo más cerca, el 524 y el 525, a 5,7 y 9,3 m de una torre de iluminación con el JAZ
  120, que es el morro parado en su punto.
- **Recalculada al acabar el empuje** (`recalcularDesde` en la postura final): las 30 filas de Lanzarote y las 224 de
  Barajas con el JAZ 110, ninguna sale por detrás del morro. Sin mirar que la calle quede por delante, del T5 de Lanzarote por la 21 la raya volvía
  117 m hacia la cola.
- **Elegir la salida** cuesta lo mismo: Barajas con el JAZ 90, de 1,0–1,3 s a 1,05–1,25 s en esta máquina; con APROAR y ruta
  a cada doble raya no se corre ya el buscador de siempre, que es lo que se ahorra.
- **Pruebas nuevas** (`aproar.test.ts`): el APROAR en rumbos, con varios, según la pista y sin él; la ficha contra la carta,
  puesto a puesto; el buscador con sentido en una calle de mentira, con rodeo y sin él; Lanzarote entero, los tres reactores
  por las dos cabeceras; el T2 por la 03; Barajas con el JAZ 90, con los siete que no; la raya recalculada; y el tráfico.
- **`puesto-de-salida-de-cada-campo.json`**, rehecho después de mirarlo: cambian 8 de sus 418 claves, las ocho del plan de
  arriba, todas con pasaje.
- **Vitest entero**, una vez, con el código terminado y el barrido dentro: 588 de 588 ficheros, 11.732
  pruebas en verde, 31 saltadas y una pendiente, ninguna en rojo, en 1.276 s con dos hilos. El barrido de dentro, el mismo:
  854 de 906 y 42 de 42.
- **En planta**, dibujados los empujes de Lanzarote sobre la ficha con el JAZ 90 por las dos cabeceras: el T1 y el T2 acaban
  en la calle de la plataforma mirando al NE y el T3, el T5 y el 9 al SW, y la raya sale por delante del morro.
- **No se voló el navegador**: los bancos del remolque de quien juega —Lanzarote, y la 12 y la 30 de Los Rodeos— esperaron
  turno una hora detrás de otros. En Los Rodeos, que no publica APROAR, los dieciocho empujes del barrido salen igual, fila
  a fila, y no cambia ninguna de sus claves del puesto de salida.

### Lo que queda

**El T2 de Lanzarote por la 03, por la C.** Con el APROAR, el T2 sale por la calle de la plataforma al NE y baja a la R por
la B: 2.316 m hasta la doble raya, por los 1.761 de la C. La C cruza la calle de la plataforma ocho metros al suroeste de la
línea del T2, y por el lado del NE se llega a ella por un empalme que tuerce 152°, que no se toma. Un tractor de verdad lo
empujaría unos metros más, hasta pasar la C, y saldría por ella: pide que la ruta empiece donde el empuje deja el avión y
no donde la línea del puesto cruza la calle. El plan, por eso, saca al JAZ 90 por la 03 del T3. El reactor del tráfico sigue
saliendo del T2, con 2.412 m por los 1.856 de antes. Es también lo del 584 de Barajas.

**Las restricciones de rodaje de la plataforma de Lanzarote** (AD 2-GCRR, casilla 20): con más de 52 m de envergadura no se
rueda por la plataforma entre las puertas B y C, ni por la B con más de 50, y por la 21 el JAZ 110 y el JAZ 120 (59,6 y 60,1 m)
salen del T1 hacia la B, como antes del T7. La ruta no sabe de envergaduras por calle.

**Hasta dónde se remolca**, donde Barajas lo dice: el 580 y el 582 si aproan al sur —el juego los aproa al oeste—, y el T34
y el T35, el 109, el 110, el 135, el 140 y el 243, que el juego no da por de contacto. El lado se cumple; los metros serían
los del empuje de siempre. Y el 534, el 536 y el 537, sin ruta de salida, como antes: no salen en el barrido.

**Fuerteventura** lo publica en 23 puestos, y los cuatro de su ficha son a mano: pide traer los de OpenStreetMap o los del
AIP. Y los siete de Barajas de la tabla, sin línea en OpenStreetMap o con la calle que se acaba.

**El segundo tramo**, saliendo empujado del puesto al que se llegó (`salirEmpujadoDeDondeSeLlego`): la ruta se traza desde
donde está el avión y no desde el puesto (`otroTramoDesde`), así que no lleva el APROAR, como no llevaba la salida por la
raya pintada de la H60c.

## Enmienda (24-11-2026, H79): la ruta empieza donde acaba el empuje

### El caso

Lo que dejó la H76. El T2 de Lanzarote por la 03: la ruta se trazaba desde donde la línea del puesto cruza la calle de la
plataforma, con el morro al NE, y la C, que cruza esa calle por detrás, ya había quedado atrás. Se bajaba a la R por la B:
2.316 m por los 1.761 de la C; el tráfico, 2.412 por 1.856. Y además: el segundo tramo no llevaba el APROAR, y la ruta no
sabía de las restricciones de rodaje del AIP.

### Decisión

1. **El tractor empuja más allá del cruce si así se llega antes** (`pasandoElCruce` en `rodaje.ts`). De la ruta de espaldas
   por el puesto se mira la calle hacia atrás del cruce, hasta cien metros y mientras siga en la misma recta; si en ese trozo
   hay un ramal, se busca la ruta desde el fondo de él, en el sentido en el que se sale (`rodajesConSentido`). Si la ruta
   toma el ramal, la de salida es: por la línea del puesto a la calle, por ella hacia atrás hasta treinta y dos metros antes
   del ramal, y desde ahí hacia delante. Solo si se llega antes: se empuja a paso de persona y se rueda a quince nudos, así
   que cada metro de más que se empuja tiene que ahorrar siete y medio de rodaje. Y solo si el tractor lo saca bien: las
   tres de la H60b y, si lo publica, el APROAR.
2. **La ruta da ahí la vuelta en seco** (`Ruta.vuelveEn`), y **el empuje la lee en la raya** (`dondeVuelve` en
   `remolque.ts`): donde la raya vuelve por donde vino, hasta tres metros más allá lleva el tractor el avión. Con eso les
   sirve a todos sin saber nada más: quien juega, el pasaje, el tráfico, los bancos y las pruebas. El plan la pinta en dos
   trozos (`comoSePinta`), que alisada entera la vuelta saldría en redondo.
3. **Y al acabar el empuje, la raya empieza en el avión** (`acabaElEmpuje`), en cualquier puesto: por delante del morro y
   por la que traía, desde el primer sitio en su eje. Hasta aquí seguía empezando en el puesto, y los dos grandes, que acaban
   a treinta y siete metros del cruce, la tenían que volver a trazar al echar a rodar. Si el empuje acaba de frente, a
   medio camino, se queda como estaba.
4. **El tráfico, igual** (`haciaSuAproar`): la misma ruta y el mismo empuje, que aquí no es el corto: del T2 por la 03 son
   157 m, por los 37 de antes, y acaba en la calle de la plataforma, antes de la C.
5. **El segundo tramo sale del puesto al que se llegó** (`salirEmpujadoDeDondeSeLlego`, `puestoEn`): la raya se traza desde
   el punto del puesto, como la primera salida, con su raya pintada y su APROAR. Si de ahí no sale, desde donde está el
   avión, como antes. El avión no se mueve: se empuja desde donde paró la rueda de morro, a un par de metros.
6. **Las restricciones de rodaje van en la ficha** (`restriccionesDeRodaje`), con la frase del AIP, y el buscador las toma
   como un paso en el que no cabe el ala (`construirGrafo`): encarecido, no prohibido. Se puede salir a la calle de la
   plataforma desde el puesto y llegar a él por ella hasta la puerta más cercana; lo que no se toma es entera. Leídas en
   el AD 2-GCRR, casilla 20 (AIRAC AMDT 10/26, WEF 29-OCT-26): la A —«Taxiing on the apron between gates A and B, and
   between gates B and C, is prohibited for aircraft with a wingspan greater than 52 m. Taxiing on apron via gate B is
   prohibited for aircraft with a wingspan greater than 50 m»— y la B, el acceso a la plataforma de aviación general con
   más de 15 m. La misma casilla, en los aviones que exceden el aeródromo, dice por dónde se sale: del T1 y del T7 por la C y
   del 14 por la A. Así salen ahora el JAZ 110 y el JAZ 120 (59,6 y 60,1 m).
7. **`?puesto=T2`, solo en desarrollo**, y `OGA_PUESTO` en el banco del remolque: el plan elige el que menos rueda, y a los
   demás solo se llegaba aterrizando.

### Hasta dónde se remolca

No cambia nada, y por qué. La carta lo dice en nueve puestos y **el juego no empuja de ninguno de ellos así**:

- **El 580 y el 582** (PDC 2.7, observaciones 3 y 4): solo «en caso de retroceso aproando al sur, por TWY M23 hasta TWY
  EB2» o EA2. El APROAR es «E/W/S», y el juego los deja al oeste sobre la M-23 por las dos cabeceras, que es por donde menos
  se rueda; al sur no hay calle en el primer cruce. No hay metros que cumplir.
- **El T34 y el T35** (PDC 1.7, observación 8, «remolcar por I12 hasta la altura de T-33 y desenganchar»): son de contacto
  en la carta y a 24 m de la terminal, y la regla de la pared los da por buenos; lo que les falta es **la plataforma**: del
  T12 al T35, ninguno está en el asfalto que trae la ficha (`puestosEnElAsfalto`), y el juego no los usa. La H76
  decía que no los daba por de contacto; es esto. Y es un remolque hacia delante, con el morro al norte, no un empuje.
- **El 109, el 110, el 135, el 140 y el 243**: no son de pasarela en la carta, y de ellos no se sale empujado.

### El barrido, el plan y los metros

Los tres reactores, las dos cabeceras y cada puesto de contacto, antes —main en a11c4e8a— y después. Los metros, los de la
ruta entera, del puesto a la doble raya, con lo empujado dentro:

| Campo | Empujes | Bien, antes → después | De lado | En un edificio | APROAR | Metros de media, antes → después |
|---|---|---|---|---|---|---|
| Los Rodeos | 18 | 17 → 17 | 1 → 1 | 0 → 0 | — | 1.707 → 1.707 |
| La Palma | 26 | 26 → 26 | 0 → 0 | 0 → 0 | — | 407 → 407 |
| Gran Canaria | 34 | 32 → 32 | 2 → 2 | 0 → 0 | — | 1.811 → 1.811 |
| Tenerife Sur | 30 | 30 → 30 | 0 → 0 | 0 → 0 | no en los de contacto | 1.894 → 1.894 |
| Lanzarote | 30 | 30 → 30 | 0 → 0 | 0 → 0 | 30 → 30 de 30 | 1.567 → **1.535** |
| Barajas | 710 | 674 → 674 | 24 → 24 | 7 → 7 | 674 → 674 de 710 | 3.781 → **3.774** |
| Pettirossi | 58 | 45 → 45 | 13 → 13 | 0 → 0 | — | 1.901 → 1.901 |
| **Todos** | 906 | **854 → 854** | 40 → 40 | 7 → 7 | 704 → 704 de 740 | |

**Ninguna fila de bien a mal.** Cambian doce: diez ruedan menos y dos, dieciocho metros más.

| Puesto | Avión y pista | Empuje, m | Ruta, m | Por dónde |
|---|---|---|---|---|
| Lanzarote, T2 | JAZ 90, 03 | 113 → 161 | 2.316 → **1.859** | de la B a la C |
| Lanzarote, 8 | JAZ 90, 21 | 92 → 113 | 1.435 → **878** | de la C a la B, que le quedaba detrás |
| Lanzarote, T1 | JAZ 110 y 120, 21 | 115 → 113 | 1.190 → 1.208 | de la B a la C: lo manda el AIP |
| Barajas, 348 | los tres, 36 | 80–86 → 117–138 | 2.090–2.332 → **1.246–1.676** | por la R-4, que cruza detrás |
| Barajas, 348 | los tres, 18 | 80–86 → 117–138 | 5.422 → **4.526** | ídem |
| Barajas, 560 | JAZ 110 y 120, 36 | 87 → 113 | 2.234 → **1.936** | por la G-14 |

Los 1.859 del T2 son los 1.761 de la C más lo que se empuja de más y se vuelve a rodar. El 558 y el 559 de Barajas, y el
560 por la 18, también podían pasar el cruce, pero empujaban de 26 a 80 m más para ahorrar de 134 a 251 de ruta: se tarda
más, y se quedan como estaban.

**Los metros de cada salida del plan** (42 de 42 bien; los mismos puestos):

| Campo y pista | JAZ 90 | JAZ 110 | JAZ 120 |
|---|---|---|---|
| Los Rodeos, 12 | 24, 597 | 24, 1.018 | 24, 1.018 |
| Los Rodeos, 30 | 12, 2.061 | 12, 2.256 | 24, 2.684 |
| La Palma, 18 | 10, 444 | 6A, 618 | 6A, 618 |
| La Palma, 36 | 8, 233 | 6A, 176 | 6A, 176 |
| Tenerife Sur, 07 | H43, 999 | R42, 1.225 | R42, 1.225 |
| Tenerife Sur, 25 | J8, 2.367 | J8, 2.468 | J8, 2.468 |
| Gran Canaria, 03 | T12, 2.074 | T12, 2.074 | T12, 2.074 |
| Gran Canaria, 21 | N01, 856 | N01, 989 | N01, 989 |
| Lanzarote, 03 | T3, 1.810 | T1, 1.809 | T1, 1.809 |
| Lanzarote, 21 | 9, 842 | T1, 1.190 → **1.208** | T1, 1.190 → **1.208** |
| Barajas, 36 | 532, 509 | 508, 633 | 508, 633 |
| Barajas, 18 | 520, 4.936 | 520, 4.936 | 520, 4.936 |
| Pettirossi, 02 | 4, 1.564 | 4, 1.564 | 4, 1.564 |
| Pettirossi, 20 | 6, 1.853 | 6, 1.853 | 6, 1.853 |

Solo cambian los dos del T1 de Lanzarote por la 21, por la C en vez de por la B. El reactor del tráfico, en los dieciocho
casos —los nueve campos con pasarelas y las dos cabeceras—, solo cambia en Lanzarote por la 03: del T2, **2.412 → 1.926 m**.

### Lo medido

- **La mesa**: el barrido de antes y el de después, con la medida de la prueba (`comoAcaba`), fuera de vitest; el de antes
  es el publicado en la H76 (906, 854, 40, 780 y 704 de 740).
- **Las paredes**, con la misma mesa: el morro, la cola y las puntas de las alas en cada medio metro de cada empuje contra
  todos los edificios de la ficha. Se meten las mismas siete filas de Barajas —las seis del 330 y el 585—, a menos de cinco
  metros pasan las mismas, y en los puestos que cambian lo más cerca es lo mismo: el morro parado en su punto.
- **Elegir la salida** cuesta lo mismo: Barajas, de 1,15–1,42 s a 1,12–1,25 s en esta máquina.
- **En planta**, dibujados el T2, el T1 y el 8 de Lanzarote, y el 348 y el 560 de Barajas: el avión queda en la calle, antes
  del ramal, y la raya sale de él hacia delante y lo toma. El JAZ 110 en el T1 acaba al 032, con la calle al 028: la C está a
  37 m y, con su radio, la raya empieza a torcer hacia ella antes.
- **Pruebas nuevas** (`empieza-donde-acaba-el-empuje.test.ts`, 18): la ruta que pasa el cruce en una calle de mentira, y
  cuándo no; el empuje de una raya que da la vuelta, y que un paso atrás del dibujo no lo es; el T2 por la 03, con la raya
  que empieza en el avión al acabar y por la que se avanza; las treinta filas de Lanzarote, con la raya desde el avión; el
  reactor del tráfico; el segundo tramo, con los tres reactores por las dos cabeceras; y las restricciones, con el T1 y el
  T7 por la C saliendo y llegando. El `aproar.test.ts` del T2 se abre a los 161 m.
- **`puesto-de-salida-de-cada-campo.json`** no cambia.
- **Vitest entero**, con el código terminado y en tres partes (`--shard`), que en una sola pasada, con el barrido dentro, el
  proceso llegó a los 2 GB de su tope a los catorce minutos y el núcleo lo cerró: 590 ficheros, 11.775 pruebas en verde, 32
  saltadas y una pendiente, en 1.437 s con dos hilos. En rojo, una: la de `torre-de-cada-vuelo.test.ts`, que busca
  `empezarOtroTramo()` por su firma y ahora lleva el puesto; arreglada, y vuelta a pasar con sus dos ficheros. El barrido no
  va en ella: es el de la mesa.
- **La raya, al acabar el empuje** (`acabaElEmpuje`), con la misma mesa y sin Barajas: de las filas en las que el avión acaba a
  más de veinticinco metros de la raya, en Los Rodeos quedan 3 de 7, en La Palma 3 de 9, en Pettirossi 10 de 37, y en Gran
  Canaria, Tenerife Sur y Lanzarote ninguna de 8, 13 y 8; ninguna raya sale más larga.
- **El remolque de quien juega desde el T2 de Lanzarote** (`OGA_ESCENARIO=lanzarote OGA_PUESTO=T2`), por la 03, con el JAZ 90,
  la tarjeta Intel y solo el peldaño de Guyrami: **todo en orden**. −1,00 contra el morro, **161 de 161 m empujado, giro de 91°
  con radio 11,5 m, rumbo al acabar 28°** y 7° en los primeros treinta metros rodando; nada dentro de un edificio. En la
  captura del saludo el avión está en la calle de la plataforma mirando al NE, con el tractor y el señalero a un lado, y la
  raya sale del morro y tuerce a la derecha hacia la C; en la de después rueda ya por ella, con la C en la tarjeta y el sígame
  delante.
- **No se volaron** el de Lanzarote con su puesto de siempre ni el de la 12 de Los Rodeos: el turno de navegador llegó con
  diez minutos. En Los Rodeos los dieciocho empujes del barrido salen igual, fila a fila. El segundo tramo está mirado en el
  plan y en el texto de `game.ts`, y no en pantalla.

### Lo que queda

**Fuerteventura**: publica 23 puestos con APROAR (PDC 1.2 y 1.3) y los cuatro de su ficha son a mano. Traer los del AIP o los
de OpenStreetMap cambia de dónde se sale y se llega en todo el campo y pide su barrido y sus bancos: es otra tanda.

**La plataforma de la T1–T3 de Barajas**: sin ella el juego no usa del T12 al T35, y con ella vendría lo de «hasta la altura
de T-33», que es un remolque hacia delante y el empuje no lo sabe hacer. Ver «Hasta dónde se remolca».

**El empuje largo del tráfico en el T2 por la 03**: 157 m por la calle de la plataforma, por detrás del T1. Los metros van en
su camino, como los de todos, así que los demás los ven; pero la torre no espera a que quepa para darlo, que es lo del
«empuje largo por la plataforma para el tráfico» de abajo. Aquí es uno solo, y no está visto en el navegador.

**El 584 de Barajas**, que la H76 ponía junto al T2: su calle, la EA-2, acaba a cinco metros al norte de su línea, y no hay
recta hacia atrás por la que pasar el cruce. Sigue igual, y el plan no lo elige.

## Enmienda (24-11-2026, H81): el empuje acaba sobre pavimento

### El caso

Por la 36 de Barajas el plan saca al JAZ 90 del 532 desde la H76, y en el juego el empuje acababa con el avión en la
hierba, entre la plataforma de la T4S y la EA-6. Esa hierba no existe. Nadie lo miraba: un empuje se juzgaba por la raya
(H47b), por el morro (H76) y por las paredes, y no por lo que pisan las ruedas.

### Lo que pisaban

Los tres reactores, las dos cabeceras y cada puesto de contacto. Las tres ruedas —la de morro y la pata de fuera de cada
lado, a la media vía del dibujo— contra el pavimento **dibujado**, sin holgura, en cada pose del empuje; y en los primeros
cien metros rodando, con la rueda de morro siguiendo la raya y el tren detrás:

| Campo | | Empujes | Pisan fuera | Metros · el peor | Al acabar | Rodando |
|---|---|---|---|---|---|---|
| Los Rodeos | antes de H76 · antes de H81 | 18 · 18 | 13 · 13 | 389, 44 · 389, 44 | 3 · 3 | 3, 96 m · 3, 96 m |
| | **ahora** | 18 | **0** | 0 | **0** | **0** |
| La Palma | antes de H76 · antes de H81 | 26 · 26 | 0 · 0 | 0 | 0 | 1, 3 m · 1, 10 m |
| | **ahora** | 26 | 0 | 0 | 0 | 1, 10 m |
| Gran Canaria | los tres | 34 | 0 | 0 | 0 | 0 |
| Lanzarote | los tres | 30 | 0 | 0 | 0 | 0 |
| Tenerife Sur | antes de H76 · antes de H81 | 30 · 30 | 6 · 6 | 190, 35 · 190, 35 | 0 · 0 | 0 |
| | **ahora** | 30 | **0** | 0 | 0 | 0 |
| Pettirossi | antes de H76 · antes de H81 | 58 · 58 | 2 · 2 | 49, 25 · 49, 25 | 0 · 0 | 2, 35 m · 2, 35 m |
| | **ahora** | 58 | 1 | 0,5 | 0 | **0** |
| Barajas | antes de H76 · antes de H81 | 650 · 710 | 126 · 180 | 4.072, 122 · 6.990, 122 | 66 · 64 | 92, 1.920 m · 97, 1.977 m |
| | **ahora** | 842 | **7** | **200, 49** | **7** | 27, 397 m |
| **Todos** | antes de H76 · antes de H81 | 846 · 906 | 147 · 201 | 4.700 · 7.618 | 69 · 67 | 98, 2.054 m · 103, 2.118 m |
| | **ahora** | 1.038 | **8** | **201** | **7** | 28, 406 m |

«Antes de H76» es 7823fa29; «antes de H81», main en d379eb02. **De las 42 salidas del plan, 34 iban enteras sobre pavimento
antes de H76 y 31 antes de H81** —en Barajas, 3 y ninguna—; ahora, las 42, con el medio metro de holgura de la regla.

### Las causas

1. **La plataforma de la T4 y la T4S, a tiras.** OpenStreetMap dibuja una franja por cada fila de puestos —veinticuatro
   `aeroway=apron` en vías—, y ni una relación: no faltaba leerlas ahí. Entre la franja y su calle, de veinte a sesenta y
   tres metros sin dibujar. Lo que se veía entre medias lo ponía `plataformas-cosidas.ts`, con la envolvente convexa de la
   franja y de lo que sus esquinas caen sobre las calles a menos de cincuenta metros; en el oeste de la T4S, la esquina del
   sur llegaba a la EA-2 y la del norte se quedaba a sesenta y tres metros de la EA-6, dos más de los que alcanza, y la envolvente dejaba un
   triángulo de hierba de la una a la otra: el de debajo del 532. Las cartas AD 2-LEMD PDC 2.1 (WEF 01-OCT-26) y PDC 1.1 (WEF
   29-OCT-26) dibujan el borde del pavimento y las isletas de hierba, y ahí dentro no hay ni lo uno ni lo otro.
2. **La plataforma de la T1–T3, sin leer.** Esa sí son relaciones `multipolygon`, seis: R-1, R-2 y de la R-4 a la R-7
   (18864812 a 18864817), dieciocho anillos. El extractor sabía coserlas (`anillos`) y la consulta no se las daba: pedía
   `out tags geom`, y el nivel `tags` de Overpass es «solo el identificador y las etiquetas», sin los miembros. Salían sin un
   anillo y sin avisar. Pedido con `out body geom`, vienen con su geometría.
3. **Los Rodeos, hasta la R.** OpenStreetMap acaba la plataforma comercial en su límite (ABL), a dieciséis metros del borde
   dibujado de la R. La carta (AD 2-GCXO PDC 1.1, WEF 29-OCT-26) no dibuja borde entre ella y la calle, de la R2 a la R7.
4. **Tenerife Sur, entre dos islas.** El R40 entra por entre las del H39 y el H38, con doce metros de nada; la carta (AD
   2-GCTS PDC 1.1, WEF 11-JUN-26) dibuja el «límite de plataforma» seguido.
5. **Pettirossi, el pico de un cruce.** El JAZ 110 y el JAZ 120 empujados del 6 por la 20 tuercen de la L a la paralela, y el
   juego dibuja las dos calles de veintitrés metros y el cruce en pico: las principales lo cortaban.

### Decisión

1. **Se leen las relaciones**: el extractor pide `out body geom` (`anillos`, en `scripts/anillos-de-osm.mjs`), y
   `scripts/plataformas-de-osm.mjs` añade a una ficha las que le falten sin rehacerla. Barajas, las dieciocho.
2. **Lo que la carta dibuja y OpenStreetMap no, va en la ficha, marcado** (`plataformasDeducidas`), con la carta y de dónde sale
   su contorno: los ejes de las calles de plataforma y los puestos, que son de OpenStreetMap. Es deducido, y lo dice. Las cinco
   de Barajas —la T4, 67 ha con sus franjas dentro; sus puestos PE; la T4S, 78 ha; la T1–T3, del T1 al T35, y su dique sur—, la
   franja de Los Rodeos (3,8 ha, con los tres metros que solapa) y la de Tenerife Sur del G9 al H43 (3,8 ha). Las isletas de la carta —las de la J-4 y la U-4, la
   de los PE, las de detrás de la EA-5, la EA-6, la M-27 y la N-10— y el recinto de la torre norte siguen siendo hierba, y una
   prueba lo mira. En la punta de la J-6, la de la W-6 y la esquina de la EA-5, el borde es el de la carta, llevado a la ficha
   por los cruces de las calles. La de Pettirossi, el abocinado de la L (710 m²), es la única sin carta: el Anexo 14, volumen
   I, 3.9, recomienda abocinar los cruces para que las ruedas no se salgan al girar, y lo dice en su fuente.
3. **Se juntan con las de OpenStreetMap al cargar el campo** (`conPlataformasCosidas`), y la franja que ya une a su calle una
   deducida no se cose con la envolvente. Lo mismo se dibuja, se rueda y se hornea: Barajas, Los Rodeos, Tenerife Sur y
   Pettirossi, horneados.
4. **Un empuje que saca una rueda del pavimento no es bueno** (`ruedas-en-el-empuje.ts`), con medio metro de holgura, que es a
   lo que se simplifica el borde. El plan busca primero la ruta cuyo empuje va entero sobre pavimento, y solo si no la hay la que
   saca una rueda por el borde —menos de lo que mide el avión entre ejes—; y si del puesto elegido se sale pisando fuera, elige
   otro, como con el que sale de lado (`saleMal`). El barrido lo cuenta aparte y no lo da por bueno.
5. **Y a la calle se llega atravesado** (`enganchesAtravesados`). Con la plataforma abierta, del 500, el 501 y el 502 el enganche
   más cercano era la curva de la EA-5 a la GATE-12, casi por la tangente: el tractor no encontraba dónde torcer y seguía de
   espaldas por ella hasta la isleta, doscientos metros. Cuando por las maneras de la H76 no sale sobre pavimento, se prueba la
   calle a la que la recta llega a más de cincuenta grados: donde antes, y a dieciséis y treinta y dos metros más por ella. Con
   eso salen además, con su APROAR, los seis puestos de las esquinas de la T4S que la H76 dejó: el 538, el 539 y del 583 al 586.
6. **El banco lo mira** (`ver-remolque-de-quien-juega.mjs`): falla si empujando pisa fuera alguna rueda, o al acabar.

### El barrido, el APROAR, los choques y el plan

| Campo | Empujes | Bien, antes → ahora | De lado | En un edificio | APROAR, antes → ahora | Metros de media |
|---|---|---|---|---|---|---|
| Los Rodeos | 18 | 17 → **18** | 1 → **0** | 0 → 0 | — | 1.707 → 1.710 |
| La Palma, Gran Canaria, Lanzarote | 26, 34, 30 | 26, 32, 30 → igual, fila a fila | 0, 2, 0 → igual | 0 → 0 | Lanzarote, 30 → 30 de 30 | igual |
| Tenerife Sur | 30 | 30 → 30 | 0 → 0 | 0 → 0 | — | 1.894 → 1.894 |
| Pettirossi | 58 | 45 → 45 | 13 → 13 | 0 → 0 | — | 1.901 → 1.901 |
| Barajas | 710 → 842 | 674 → **836** | 24 → **6** | 7 → **6** | 674 de 710 → **828 de 842** | 3.774 → 3.985, con las que entran |
| **Todos** | 906 → 1.038 | 854 → **1.017** | 40 → **21** | 7 → **6** | 704 de 740 → **858 de 872** | |

«Bien» es la medida de la H47b, sin mirar el pavimento. **Mirándolo, 659 de 906 antes y 1.009 de 1.038 ahora.** De las 906 que
había, ninguna sale; **de bien a mal, ninguna; de mal a bien, 31** —una de Los Rodeos, el 22, y 30 de Barajas—, y ninguna
pierde su APROAR. Las 132 que entran son de Barajas y están todas bien: el 534, el 536 y el 537 de la T4S, que no tenían ruta;
del 70 al 74; y, de la T1–T3, el T12 y del T22 al T35. Sobre su raya pintada, 780 → 866.

**El plan**, 42 de 42. Cambian tres salidas, las de Barajas por la 18: del 520, 4.936 m, al **332** el JAZ 90 y el JAZ 110, 4.054,
y al **334** el JAZ 120, 4.116; son los de antes de la H76, a los que ahora se vuelve por la plataforma. Por la 36, el 532 (509 m)
y el 508, los mismos.

**Los que todavía pisan fuera**, 7 filas de dos puestos de Barajas, que el plan no elige: el **501 por la 18**, que sigue por la GATE-12 como antes (5 m el JAZ 90 y 49 los dos grandes; antes, 60 y 46), y el **537**, de los que entran, con el JAZ 110 y el JAZ 120, que giran en la esquina de la EA-6 y la N-10 y dejan las principales 25 m de empuje por la isleta. Y medio metro el JAZ 120 del 6 de Pettirossi.

### Lo medido

- **La mesa**: los tres barridos con la medida de la prueba (`comoAcaba`), fuera de vitest; los de antes dan lo publicado en la
  H76 (846 y 775; 906, 854, 40, 780 y 704 de 740).
- **En planta**, sobre la ficha montada: los campos que cambian enteros, y los empujes del 300, el 388, el 394, del 500 al 502, el
  532, el 537, del 583 al 586, el 74 y el T30.
- **Pruebas nuevas** (`empuje-sobre-pavimento.test.ts`): las ruedas y su media vía contra los tres `.glb`; los metros fuera y la
  holgura; el empuje que elige el plan en cada campo, con los tres y por las dos cabeceras; el 532 y del 500 al 502; que es
  plataforma lo que lo es y sigue siendo hierba cada isleta de la carta; que cada deducida dice su carta y toca su calle; las seis
  relaciones; y que sin la plataforma, el plan, entre el 532 y el 545, no sale por la hierba. El del plan de
  `empuje-hasta-la-calle.test.ts` mira también las ruedas, y `aproar.test.ts` baja de siete puestos que no a tres.
- **`puesto-de-salida-de-cada-campo.json`**, rehecho después de mirarlo: cambian 8 de sus 418 claves, todas de Barajas: las tres
  del plan por la 18 y cinco sin pasaje por la 36, que salían de puestos sin nombre puestos sobre la EA-5 y la N-10.
- **Elegir la salida** en Barajas, de 2,0–2,7 s a 2,1–2,9 s en esta máquina cargada: hay 22 puestos de contacto más.
- **El reactor del tráfico**, en los dieciocho casos, sobre pavimento antes y ahora; por la 18 de Barajas sale del 520 y no del 508.
- **Vitest, por carpetas** y con el código terminado: `src/world` entero, 194 ficheros en dos partes, 4.255 en verde, 3 saltadas y
  una en rojo, de las nuevas —la de la ficha sin plataforma, que pedía un empuje del 532 que ya no hay—, arreglada y comprobada en
  la mesa; y lo que no es de `src/world` ni de `src/flight`, 124 ficheros y 2.464 en verde. **`src/flight` no está entero**: el
  turno llegó a las 8.32 y, de los 51 ficheros que tocan el mundo, en doce minutos no acabó; llevaba una en rojo, sin saber
  cuál. Hay que pasarlo antes de publicar.
- **El remolque de quien juega en Barajas**, por la 36 y con la tarjeta Intel, en el peldaño de Guyrami, del 532 con el JAZ 90:
  **todo en orden**. 126 de 126 m, giro de 107°, rumbo al acabar 197°, −2° en los primeros treinta metros rodando, y **las ruedas,
  0,0 m fuera del pavimento empujando y ninguna de las tres al acabar**. En las capturas el avión está entero sobre el hormigón al
  acabar, con el tractor y el señalero en la plataforma, y rueda por la GATE-13 con las ruedas en la calle.
- **Por la 18 no se puede**: Barajas no cambia de cabecera (`sinCambioDeCabecera`, la 18R no publica TORA), y con
  `OGA_VIENTO=180/12` volvió a salir por la 36, del 532, con lo mismo. La T4, del 332, se mira en planta y en el barrido y no en
  pantalla. El peldaño de cabina no se voló: se paró recién empezado, que el vitest había cogido su turno a la vez.

### Lo que queda

**El 330** de Barajas, sin línea en OpenStreetMap, sale de lado como antes y se mete en el edificio con los tres; y **el 537 y el
T30** acaban mirando al S y al W, y la carta los da al W y al N. El plan no los elige.

**Las plataformas de los puestos remotos de la T1–T3** (10 a 67, 75 a 162, 200 a 264) se cosen a su calle con la envolvente, como
las demás: la carta las dibuja con sus isletas, y ninguna es de contacto. **Y la R-24**, los 700 a 722 junto a la T4S, no está en
OpenStreetMap ni se usa.

**El T34 y el T35**, con la plataforma leída, entran como puestos de contacto: la carta los da a remolcar por la I-12 «hasta la
altura de T-33», hacia delante, y el juego los empuja al N por ella. Ver la H79.

## Enmienda (24-11-2026, H83): Pettirossi, sus puertas en el punto que publica la DINAC

### El caso

Lo que dejaron la H60f y la H81 en Silvio Pettirossi: los puestos de las seis puertas repetidos —cada uno en su nodo de
OpenStreetMap y otra vez, sin nombre, en el centro de su línea de entrada, como en las fichas de antes de #191— y 13 de los 58
empujes del barrido mal. Por la 02 el plan sacaba a los tres reactores de una de las copias, la de la línea de la 2.

### La fuente, leída otra vez

El AIP Paraguay de la DINAC en vigor a 24 de noviembre de 2026 es la AMDT AIRAC 02/2026, con efecto el 1 de octubre, en el
paquete `AMDT_AIRAC_02_2026.rar` que enlaza dinac.gov.py. Su **AD 2.1-14.2, «Plano de estacionamiento y atraque de
aeronaves», es del 01 OCT 2026** —la H60f leyó la del 07 AUG 2025— y da lo mismo: la tabla de las seis puertas y sus coordenadas.

| | Publicado | A cuánto queda el puesto de la ficha, y cómo |
|---|---|---|
| GATE 1 | S 25°14'33,59" W 057°30'51,45" | 7,6 m; 3,6 a la izquierda de su línea |
| GATE 2 | S 25°14'34,69" W 057°30'53,68" | 4,7 m; 2,5 a la derecha |
| GATE 3 | S 25°14'32,46" W 057°30'55,43" | 4,6 m; 4,0 a la derecha |
| GATE 4 | S 25°14'30,50" W 057°30'54,41" | 3,7 m; 2,7 a la izquierda |
| GATE 5 | S 25°14'27,84" W 057°30'53,17" | **23,5 m; 23,1 a la izquierda** |
| GATE 6 | S 25°14'26,52" W 057°30'53,57" | **25,4 m; 21,6 a la izquierda** |

**No publica la salida, el mayor avión ni el APROAR**, ni en esa hoja ni en el AD 2.1-8, el 2.1-9 o el 2.1-20, que solo dice
que el remolque o el retroceso se piden en 121.9 o 118.1. Sí dibuja **una pasarela en cada una de las seis puertas** y en ningún
otro sitio. La hoja es un dibujo sin texto: la tabla está leída de la página ampliada y pasada a mano a `aip/sgas.pdc.json`.

**La 5 y la 6 no son donde para la rueda de morro.** La DINAC da puertas, y las de la 5 y la 6 caen a 4,3 y 4,8 m del codo de su
pasarela en OpenStreetMap (`aeroway=jet_bridge`). En una ortofoto, mirada para esto y sin guardar, hay un reactor parado en la
5 con el morro en el puesto de la ficha, sobre su línea, y los dos puntos publicados quedan en el arranque de la pasarela.
Las de la 2 a la 5 van por lo pintado; la de la 6 no: la pintada, y la que dibuja la hoja, dan la vuelta por el norte y llegan
de cara al sur; la de OpenStreetMap va recta desde la L.

### Decisión

1. **Las seis puertas, con lo del AIP y la regla de la H75** (`juntar`): la 1, la 2, la 3 y la 4 están en su punto —a menos de los
   diez metros de `LEJOS`, que es lo que da por estar en él—; la 5 y la 6 no caen en su línea ni en su prolongación, así que no se
   mueven y lo dicen (`lejos`, 23 y 25): para ellas sigue la pared.
2. **De contacto, las seis y ninguna más** (`CONTACTO`): la hoja dibuja la pasarela. Los demás puestos de la ficha no lo son,
   como en Barajas o Los Rodeos. La salida y el mayor avión van sin dato, y con ellos manda la regla de siempre.
3. **Se entra por su raya si la carta lo da por de pasarela y no dice la salida** (`seEntraPorSuRaya`). Es lo que una pasarela
   dice sola: se embarca con el avión parado sobre su línea, con el morro hacia dentro, y de ahí no se sale hacia delante. En
   España no cambia nada: ahí los que no tienen salida son los que no están en la carta.
4. **Sin copias** (`copiasDeUnNodo`, en `scripts/lineas-de-entrada.mjs`): el puesto sin nombre que es el centro de una vía sin
   `ref` que pasa por un nodo con nombre, si la ficha trae ese nodo, es él otra vez, y se quita. Son seis, los de las seis
   puertas: 62 puestos → 56. Y `puestosDeOsm` ya no los vuelve a sacar: daba por línea de un nodo solo la de su mismo `ref`, y en
   Pettirossi las vías no llevan ninguno.
5. **Un reactor de línea, sin pasaje, también a un puesto de la carta** (`puestosDeLinea`), si publica alguno en el que quepa. Al
   quitar las copias, el JAZ 110 y el JAZ 120 se iban por la 20 de la 6 al centro de un ramal que lleva a la 5. De las 418 claves
   del puesto de salida cambian ocho, todas de Pettirossi (abajo).

### Los 13, uno a uno

| Puesto | Avión y pista | Por qué salía mal | Ahora |
|---|---|---|---|
| La 2 | los tres, 02 y 20 (6) | la regla de la pared: su línea entra a 100° con la terminal a la izquierda —la pared más cercana, a 43 m y a 85° del morro— y sin fachada delante; el avión se ponía mirando a la esquina y la raya le salía de lado | **los 6 bien**: sobre su línea, de 162 a 173 m hasta la calle de la plataforma, al 213 por la 02 y al 011 por la 20 |
| Copia de la 2, en (391, −302) | los tres, 20 (3) | no es un puesto: el centro de la línea de la 2, con la misma pared | quitada; de ella salía el plan por la 02 |
| Copia de la 1, en (478, −346) | el JAZ 90 y el JAZ 110, 02 y 20 (4) | no es un puesto, y ni siquiera está sobre la línea de la 1: la media de sus vértices cae a dos metros, sin línea propia | quitada |

### El barrido, el plan y los metros

Los tres reactores, las dos cabeceras y cada puesto de contacto, antes —main en 477c30ff— y después:

| Campo | Empujes | Bien | De lado | En un edificio | Pisan fuera | APROAR | Metros de media |
|---|---|---|---|---|---|---|---|
| Pettirossi | 58 → **36** | 45 → **36** | 13 → **0** | 0 → 0 | 1 (0,5 m) → 1 (0,5 m) | — | 1.901 → 1.926 |
| Los Rodeos | 18 | 18 → 18 | 0 | 0 | 0 | — | 1.710 |
| La Palma | 26 | 26 → 26 | 0 | 0 | 0 | — | 407 |
| Gran Canaria | 34 | 32 → 32 | 2 | 0 | 0 | — | 1.811 |
| Tenerife Sur | 30 | 30 → 30 | 0 | 0 | 0 | — | 1.894 |
| Lanzarote | 30 | 30 → 30 | 0 | 0 | 0 | 30 de 30 | 1.535 |
| Barajas | 842 | 836 → 836 | 6 | 6 | 7 (200 m) | 828 de 842 | 3.985 |
| **Todos** | 1.038 → **1.016** | 1.017 → **1.008** | 21 → **8** | 6 → 6 | 8 → 8 | 858 de 872 | |

**Ninguna fila de bien a mal.** Seis de mal a bien, las de la 2. Las 22 que salen de Pettirossi son las de cuatro copias, quince que iban
bien y siete que no. De las 36 que se quedan, treinta salen igual, y las seis de la 2 ruedan 7 m más por la 20 y 114 más por la
02: antes salían hacia la J de lado, y ahora van a la calle de la plataforma. Sobre su raya pintada, las 36 (antes, 42 de 58). En los demás
campos, los 980 empujes iguales, fila a fila.

**El plan, 42 de 42.** Cambian tres: por la 02, los tres reactores, de la copia de la 2 (1.564 m) a la **3 (1.716 m, con 103–109 m
de empuje y el morro al 193)**. Por la 20 siguen en la 6 (1.853 m).

`puesto-de-salida-de-cada-campo.json`: 8 de sus 418 claves, todas de Pettirossi: las tres del plan por la 02, y sin pasaje el JAZ 90, el
JAZ 110 y el JAZ 120 por la 02 —de la plataforma 2, que la DINAC rotula «zona militar», y de la copia, a la 3 y a la 2—, y el JAZ 60
y el JAZ 90 por la 20, de la copia de la 6 al ramal de al lado y a la 6. Las avionetas y el JAZ 50, igual.

**El pavimento**: la ficha montada da las mismas 22 plataformas, punto a punto, y la huella sale de ellas: las rejillas no cambian.

### Lo medido

- **La mesa**: los dos barridos con la medida de la prueba (`comoAcaba`), fuera de vitest; el de antes da lo publicado en la H81
  (58, 45 y 13 en Pettirossi; 842, 836 y 6 en Barajas).
- **En planta**, sobre la ficha montada: los empujes de la 2 por las dos cabeceras, el de la 3 y el de la 6.
- **El reactor del tráfico**: por la 02 salía de una copia y sale de la 1; por la 20, de la 6, como antes; 37 m de empuje, sobre
  pavimento.
- **Las rejillas**: `npm run pavimento -- pettirossi --comprobar`, igual byte a byte (huella 086e4af7a1095b25), y el juego la usó al
  arrancar. No se hornea nada: los demás campos no cambian de ficha.
- **Pruebas nuevas**: la línea sin `ref` que acaba en un nodo (`puestos-de-osm.test.mjs`); se entra por su raya en un puesto de
  pasarela sin salida publicada; las seis puertas, en su punto o con `lejos`, una vez cada una y ninguna más de contacto; nada en
  la línea de una puerta; la 2 sobre su línea; y Pettirossi en las dos que recorren los campos del AIP, la de cada puesto de
  contacto por su raya y la del puesto que elige el plan.
- **Vitest, por partes** y con el código terminado: `src/world` entero, 194 ficheros; lo que no es de `src/world` ni de
  `src/flight`, 124 ficheros y 2.466 pruebas; una octava parte del total (75 ficheros, 1.697 pruebas), que coge parte de
  `src/flight`; y, de los 23 ficheros de `src/flight` que tocan el plan, el tráfico o Pettirossi, unas 350 pruebas en verde antes
  de cortarlos por tiempo, sin acabar. Ninguna en rojo. **El resto de `src/flight` no se pasó**: el turno llegó tarde. Hay que
  pasarlo antes de publicar.
- **El remolque de quien juega en Pettirossi**, con el JAZ 90, la tarjeta Intel y solo el peldaño de Guyrami: **todo en orden** por
  las dos. **Por la 02, de la 3**: −1,00 contra el morro, 109 de 109 m empujado, giro de 90° con radio 11,5 m, rumbo al acabar 193°
  y 0° en los primeros treinta metros rodando; el morro, parado, a 24,3 m de la terminal y a 5° de ella. **Por la 20, de la 6**: −0,99,
  247 de 247 m, giro de 102°, rumbo al acabar 12° y 1°. En los dos, 0,0 m fuera del pavimento, ninguna rueda al acabar y nada dentro
  de un edificio. En las capturas de la 02 el avión está de cara a la terminal, con el señalero delante, al acabar en la calle de la
  plataforma con la raya por delante y el tractor apartado, y rueda detrás del sígame hacia la J; en las de la 20, en la B, con sus
  letreros a los lados y la raya derecha por ella. No se voló el peldaño de cabina ni la 2, de la que el plan no sale.

### Lo que queda

**La línea de la 6**, que en OpenStreetMap no es la pintada: con la de la hoja —por el norte, de cara al sur, con la pasarela a la
izquierda— el plan por la 20 no saldría recto por la L, con 231–247 m de empuje. La hoja la dibuja sin cotas; pide dibujarla en
OpenStreetMap o deducirla, y su barrido. Y su medio metro fuera del pavimento, el del JAZ 120, es de ahí.

**Los 50 puestos sin nombre**, que siguen en el centro de su vía: siete son ramales que llevan a las puertas —por la regla 5 de
`puestosDeOsm` no son puesto de nadie—, y 43 de las plataformas del sur, con la parada en la punta de su línea y no en el medio.
Rehechos con `puestosDeOsm` quedan 38, y las avionetas se quedan sin sitio en la plataforma 1: la regla de «lejos de toda pared»
las manda a una puerta con pasarela, y quitándoles las puertas, a la zona militar, de 451 m a la C hoy a 1.520, y 2.874 el JAZ 40.
Probado y no metido. El AIP (AD 2.1-20) las manda a la «zona de estacionamiento temporal» con señalero, a los hangares y, si no
caben, a la plataforma norte, sin coordenadas: falta ese sitio.

## Enmienda (24-11-2026, H85): Fuerteventura, con los puestos que publica el AIP

### El caso

Lo que dejaron la H76 y la H79: el AIP publica los puestos de Fuerteventura y la ficha llevaba cuatro a mano, en las
cabeceras de la L1, la L3 y la L4. De ahí salían y ahí llegaban todos —la avioneta y el JAZ 120, el mismo «2», en
mitad de la L3—, y no había un solo puesto de pasarela: en Fuerteventura los reactores no salían empujados y el campo no
tenía ni una fila en el barrido.

### De dónde sale cada puesto

- **El punto**, la salida y el mayor avión: las cartas AD 2-GCFV PDC 1.2 y 1.3 (WEF 07-AUG-25), 56 puestos, en
  `data/aerodromes/aip/gcfv.pdc.json`. Vueltas a leer el 24-11-2026, con lo que el guion no entendía: «R (1)», «ATR72»,
  «CL-600», el mayor avión por envergadura («24 m», «15 m»), la salida partida en dos renglones («Push-Back R /» y «A (4)»
  debajo: el 52 y el 53 son «AR»), y la fila sin rampa, la del 51B. Barajas y Lanzarote, leídas otra vez con el guion de
  ahora, salen iguales byte a byte.
- **La línea**: la que dibuja AD 2-GCFV PDC 1.1 (WEF 11-JUN-26), recta y perpendicular a la calle de enfrente, con el morro
  hacia donde dice la tabla; del eje de esa calle, que es de OpenStreetMap, a la parada. La carta casa con las coordenadas de
  la tabla: ajustada a las 33 líneas rectas, 2,65 m por punto de página —es 1:7.500—, a menos de 1,5 m, salvo el 21C (2,7 m)
  y el 22B, que está dibujado 8,6 m más al sur de lo que dice la tabla; manda la tabla. El 18B, el 19B y el 23 van sesgados 4,0°, 4,0° y
  4,6°, medidos en la carta. El 14B y el 51B no son rectos, y van sin línea. Van marcadas `entradaDeducida`.
- **OpenStreetMap, no.** La consulta única a Overpass de hoy contestó un 502 —«at capacity»— y no se repitió. La ficha es
  del 24-09-2026, con cero `parking_position` en este campo. Si un día los trae, `poner` sobra.
- **Por dónde se sale y se llega**: la casilla 20.5 del AD 2, «Apron taxiing routes» (AMDT 408/26, 09-JUL-26): «PRKG from 11
  to 18: assigned stand - TWY A1 - L2», y así cada uno, según la pista para llegar.
- **De contacto**: la carta no lo dice (`contacto: null`) y manda la regla de la pared; los de la plataforma de carga y
  aviación general, no, que la carta dibuja las pasarelas en la terminal.

### El APROAR de Fuerteventura no es el de los demás

Lo publica en los 56, y no es hacia dónde queda el morro al acabar el empuje. Lo llevan también los de salida
autónoma, del 31 al 47, al W, y del 33B al 36B, al E: los primeros entran de la T y siguen de frente a la A1 o la A2, los segundos entran de la A1
y salen «direct TWY T3» (casilla 20.5). Y en los de retroceso da al W, la terminal, con la calle de detrás de norte a sur: ahí
no puede acabar ningún empuje. Es **hacia dónde mira el avión en el puesto**, y así va en la ficha (`aip.morro`). Puesto en
`aip.aproar` como en Lanzarote, no lo cumplía nadie y mandaba a todos al sur de casualidad: la A1 va al 181,7° y el W queda
a 88,3° de ahí, dos menos de los noventa con los que se elige el sentido.

Hacia dónde acaba el empuje sale de la ruta publicada: por la A que nombra, hacia su L. Los veinticuatro de retroceso de la plataforma
comercial, al S (`aip.aproar`).

### Decisión

1. **Los puestos de la ficha, los de la carta** (`puestos-del-aip.mjs poner GCFV`, `DE_LA_CARTA`), marcados `manual`: los
   cuatro de antes se van. Es una manera de poner un campo que OpenStreetMap no trae; la regla de los demás, `juntar`, no cambia.
2. **Se sale y se llega por las calles que publica** (`aip.salePor`, `aip.llegaPor`, `aipPuestos.callesDePlataforma`;
   `grafoPorSusCalles` en `rodaje.ts`): las de la plataforma que no nombra su ruta pesan como un paso en el que no cabe el
   ala, encarecido y no prohibido, que es como trata el juego todo lo del AIP. La paralela y las de la pista no cambian.
3. **Del puesto, a la calle que toca** (`saleEn`, `llegaEn`): del 45 se sale de frente a la A3, con el morro al W, y a él se
   llega por detrás, de la T5. Y se entra **por la raya pintada** (`llegaPorSuRaya`), dejando la calle donde la raya sale de
   ella: con noventa metros de plataforma por delante, se entraba en diagonal.
4. **Si la L que manda queda detrás de la línea, se empuja más allá** aunque no ahorre (`pasandoElCruce`, H79): el 18, el 18B,
   el 23B y el 24, de 141 a 156 m. Y si queda delante, pero a menos de treinta y dos metros, lo que falta: el 17 tiene la L2 a
   veintidós, y el avión acababa con el morro al 172, a medio torcer.
5. **Cada avión a su plataforma** (`aip.uso`): las avionetas, a los diez de la de carga y aviación general que dan su mayor avión
   por envergadura; el 51, el 51B, el 52 y el 53, que lo dan por tipo, son de carga y ambulancia, y el pasaje no va a ninguno. El
   tráfico, igual, y a un puesto que lo admite: sin eso, el turbohélice, de veintisiete metros de ala, salía del 60, que es de quince.
6. **«B747» es el 747-400**, 64,44 m: es la familia, y el -8, de letra F, «can only be parked on TWY T4, never on the apron»
   (casilla 20.7). Solo lo escribe así Fuerteventura; con los 59,64 m del clásico el JAZ 110 no cabía en ninguno por medio metro.
7. **Las restricciones de rodaje** (casilla 20.4): la A4, hasta la letra C; la E2 y la E9, hasta la D. Las que van por tipo
   («A330, A343… not authorized to taxi by TWY L5 and A5») no caben en una envergadura, y no van.

### El barrido, el plan y los metros

| | Antes | Ahora |
|---|---|---|
| Empujes | 0 | **58** —38 del JAZ 90, 10 del JAZ 110 y 10 del JAZ 120— |
| Sobre la raya y mirando por ella | — | **58** |
| De lado · en un edificio | — | 0 · 0 |
| Pisan fuera del pavimento · al acabar · rodando | — | 0 · 0 · 0 |
| Sobre su raya | — | 58 |
| El morro hacia su salida · por sus calles | — | 58 · 58 |
| Del puesto que elige el plan | — | **6 de 6** |

Son 19 puestos: del 15 al 27, con sus B y sus C. Los empujes, de 80 a 156 m; el morro acaba entre el 177 y el 182, menos en
el 23, al 141: su raya llega a la A2 justo donde nace la L3, y acaba mirando por ella. La plataforma es una pieza y no hace falta
ninguna deducida. Las rejillas, iguales byte a byte: los puestos no son pavimento.

**De dónde se sale**, y lo que se rueda hasta la doble raya:

| Quien juega | Pista | Antes | Ahora |
|---|---|---|---|
| JAZ 20, 25 y 40 | 01 | 2, 2.133 m | **53B**, 1.484 |
| | 19 | 2, 1.547 | **56**, 3.169 |
| JAZ 50 y 60 | 01 | 2, 2.133 | **45**, 2.245, por la A3 y la L4 |
| | 19 | 2, 1.547 | **34B**, 1.121, directo a la T3 |
| JAZ 90 | 01 | 2, 2.133, sin tractor | **26**, 2.232, empujado 98 m |
| | 19 | 2, 1.547, sin tractor | **17**, 1.521, empujado 101 m |
| JAZ 110 y 120 | 01 | 2, 2.133, sin tractor | **26**, 2.232, empujados 92 y 93 m |
| | 19 | 2, 1.547, sin tractor | **15**, 1.624, empujados 92 m |

**Y a dónde se llega**, desde la salida de pista por la que se la deja:

| Quien juega | Por dónde deja la pista | Antes | Ahora |
|---|---|---|---|
| JAZ 20, 25 y 40 | la 01 por la E6 · la 19 por la E7 | 2, 417 m · 1, 1.548 | **56**, 2.075 · **56**, 1.164 |
| JAZ 50 y 60 | la 01 por la E6 · la 19 por la E7 | 2, 417 · 1, 1.548 | **36**, 187 · **47**, 1.699 |
| JAZ 90 | la 01 por la E5 · la 19 por la E7 | 2, 694 · 1, 1.548 | **15**, 489 · **27**, 1.818 |
| JAZ 110 y 120 | la 01 por la E4 · la 19 por la E7 | 2, 1.199 · 1, 1.548 | **15**, 895 · **27**, 1.818 |

**El tráfico**, sin nadie más en tierra:

| | Sale por la 01 · por la 19 | Llega por la 01 · por la 19 |
|---|---|---|
| Avioneta y bimotor, antes | 1, 1.861 m · 3, 849 | 3, 565 · 3, 564 |
| ahora | **60**, 1.347 · **53B**, 3.164 | **53B**, 2.230 · 53B, 2.230 |
| Turbohélice, antes | 1, 1.854 · 3, 842 | 3, 557 · 1, 1.943 |
| ahora | **47**, 2.089 · **31**, 1.700 | **35B**, 989 · **47**, 2.067 |
| Reactor, antes | 1, 1.851 · 3, 839, sin tractor | 3, 554 · 1, 1.940 |
| ahora | **27**, 2.150 · **15**, 1.630, empujado 37 m con el morro al 182 | **19**, 505 · **27**, 2.209 |

Las avionetas ruedan más por la 19: la aviación general está en el extremo sur y la 19 empieza en el norte. Es donde está.

### Los demás campos

Las 1.038 filas de los otros siete, 842 de ellas de Barajas, iguales una a una contra main (2e8cbfe7) —medidas antes de las reglas
del tráfico y de la llegada, que no tocan el empuje—, y de las 418 claves de `puesto-de-salida-de-cada-campo.json` solo cambian
las 22 de Fuerteventura: ninguna regla nueva se corre sin su dato en la ficha, y solo la de Fuerteventura lo lleva.

### Lo medido

- **La mesa**: los barridos con la medida de la prueba (`comoAcaba`), fuera de vitest, y las mesas de salidas, llegadas y tráfico.
- **Elegir la salida** en Fuerteventura, en esta máquina: el JAZ 90, de 22–40 ms a 53–138; las avionetas, lo mismo.
- **En planta**: el campo entero contra la carta, y los empujes del 15, el 17, el 18, el 23, el 24 y el 26.
- **Pruebas nuevas** (`fuerteventura-del-aip.test.ts`, 25): los 56 puestos, su línea y su morro contra la carta; el APROAR que no lo
  es; por dónde se sale y se llega; cada puesto de contacto con los tres reactores por las dos cabeceras; el 18; las avionetas, el
  tráfico y los autónomos; las llegadas por su raya; las restricciones, y las reglas en un campo de mentira. Y
  `puestos-del-aip.test.ts` mira también este campo.
- **Vitest, por partes** y con el código terminado: `src/world` entero en tres, 195 ficheros, 4.286 en verde y 3 saltadas, y lo
  que no es de `src/world` ni de `src/flight`, 124 ficheros y 2.468 en verde. De `src/flight`, no
  entero: la primera de cuatro partes, 69 ficheros y 1.329 en verde, 14 saltadas y una pendiente, y los 72 que tocan el plan, el
  tráfico, los escenarios o `game.ts`, 1.626 en verde y 9 saltadas. Ninguna en rojo.
- **El remolque de quien juega en Fuerteventura**, con el JAZ 90, la tarjeta Intel y el peldaño de Guyrami: **todo en orden por las dos
  cabeceras**. Por la 01 (`OGA_VIENTO=020/10`) desde el 26, 98 de 98 m, giro de 91°, rumbo al acabar 181° y 1° en los primeros
  treinta metros rodando; por la 19 (`190/10`) desde el 17, 101 de 101 m, 90°, 181° y −4°. Las ruedas, 0,0 m fuera del pavimento
  empujando y ninguna al acabar, y nada dentro de un edificio. En las capturas el avión está con el morro a la terminal, con la
  persona de tierra en el morro; al acabar, en el eje de la A3 —o de la A1— mirando al sur, con el tractor y el señalero
  apartados y la raya por delante; y rodando, detrás del sígame, toma la L4 y la L2.
- **La rejilla** (`npm run pavimento -- --comprobar`): Fuerteventura, igual byte a byte, con el código terminado; las de los demás
  campos, también, en una pasada de antes del último arreglo, que no toca el pavimento.

### Lo que queda

**Cuáles tienen pasarela**: la carta dibuja nueve, junto al 15, el 18, el 19, el 20, el 21, el 22, el 24, el 25 y el 26, y la ficha
trae diez torretas de OpenStreetMap, una entre el 16 y el 17. La tabla no lo dice, y con la regla de la pared entran además el 16,
el 17, el 23 y el 27, y el 21B, el 21C y el 22B, que son de ATR 72. Hecho en la H87.

**El 23**, con el morro al 141 al acabar: para dejarlo recto antes de la L3 el tractor tendría que meterse por la A2 hacia el
norte desde su nacimiento, y la ruta no tiene recta de la que tirar.

**Las llegadas del tráfico** eligen el puesto por cercanía y después van por sus calles: el turbohélice que deja la 01 por la E6
va al 35B, 989 m por la L1 y la A1, con el 36 a doscientos por la T3. Hecho en la H95.

**Los puestos de helicóptero**, del H1 al H8, no se leen: la carta no les da salida. Y las restricciones por tipo de la L5, la A5,
la E3, la E4, la E7 y la E8.

## Enmienda (24-11-2026, H87): los puestos con pasarela de verdad, donde el AIP no lo dice

### El caso

En Tenerife Sur el JAZ 90 empezaba por la 07 en el H43, que el juego daba por de contacto solo porque tiene la terminal a
lo que alcanza una pasarela: le queda a 45 m y **a 55° del morro**, y el banco del remolque lo daba en rojo («no empieza en un
puesto de contacto con el morro a la terminal»). En la ortofoto del H37 al H43 no hay pasarela: los aviones aparcan de morro y
del edificio les llega un camino pintado de azul. La carta no dice cuáles la tienen, y tampoco en La Palma, Lanzarote ni
Fuerteventura (`contacto: null` en 142 puestos). Que se salga empujado es otra cosa, y eso sí lo publica.

### De dónde sale cada uno

- **El AIP** (AD 2 y cartas PDC de los cuatro, leídos otra vez el 24-11-2026): ninguno lo dice de cada puesto. La casilla 9 del AD 2
  da «visual guidance docking system» en Fuerteventura; la 20, en qué puestos hay que usar los 400 Hz y el aire de tierra. En
  Tenerife Sur la guía de atraque es de once (PDC 1.1), que son los once de los 400 Hz (casilla 20.5), y la hoja de la guía manda no
  pasar de la pasarela («The pilot must not overshoot the boarding bridge», PDC 1.5). En Lanzarote los 400 Hz con aire son del T1 al
  T7; en Fuerteventura, de once. En La Palma no distinguen: la guía es de ocho puestos y los 400 Hz de siete, y pasarelas hay dos.
- **La ortofoto** (PNOA de máxima actualidad del IGN, por su WMS, 20 cm por píxel; once recortes sueltos y nueve consultas de fecha):
  Tenerife Sur, 2024-02; La Palma, 2024-07; Lanzarote, 2024-04; Fuerteventura, 2024-07, que es lo que da la capa de mosaico del
  servicio. Dibujados encima los puestos y las líneas de la ficha.
- **Donde las dos hablan, casan**: los once de Tenerife Sur y los siete de Lanzarote son los mismos en las dos, y en Fuerteventura
  los once de «400 Hz - A/C» tienen pasarela en la foto, todos. Las trece que se ven allí son las trece `jet_bridge` de OpenStreetMap.

| Campo | Con pasarela | Cómo se sabe | Sin ella |
|---|---|---|---|
| Tenerife Sur | **11**: G2, G4, G6, G9, G10, J1, J3, J5, J7, J8 y R5A | se ven diez; el R5A es el hueco del J5. Y la carta: guía de atraque, 400 Hz y aire | 54 |
| La Palma | **3**: 5, 9 y 4A | se ven dos, la del 5 y la del 9, a la izquierda de cada uno; la del 5 sirve al 4A, que es incompatible con él: su rayado rojo baja por delante del morro del 5 hasta el borde del 4A, en línea con su puerta | 14 |
| Lanzarote | **7**: T1 a T7 | se ven seis; la del T3 le queda al T7 a la izquierda, a 40 m de la puerta. Y la carta: 400 Hz y aire | 24 |
| Fuerteventura | **12**: 15, 18, 18B, 19, 19B, 20, 21, 22, 23, 23B, 25 y 26 | se ven en nueve huecos; los «B» son los de su par. Y la carta: 400 Hz | 30, y los 14 de carga y aviación general, que ya lo decían |

Puesto a puesto, con de dónde sale, en `data/aerodromes/aip/pasarelas.json`; en la ficha, `aip.pasarela`, aparte de `contacto`, que es
lo que dice la carta, y en `aipPuestos.pasarelas` la fuente y el mes de la foto. **Ninguno se quedó sin distinguir.** El menos directo es
el 4A de La Palma, que es por el rayado y no por haber visto la pasarela puesta en él; y en Fuerteventura el 16 y el 17 tienen torreta
y 400 Hz en la carta, y en la foto, sin pasarela y con un camino pintado hasta el avión. La lectura de la carta que dejó la H85 daba la del
24: es la torreta que hay entre el 23 y él, y sus dos pasarelas son del 23.

### La nave que faltaba

De las diez pasarelas de Tenerife Sur, ocho salen de una nave de 400 m, del G10 al J1, que **en la ficha no estaba**: la terminal eran las
dos piezas del oeste, y el J5 tenía la pared más cercana a 198 m. En el juego ahí no había edificio. Las dos consultas a Overpass de
hoy no contestaron (502), así que va trazada a mano sobre la ortofoto, en `buildings`, con `manual` y su fuente. Las avionetas siguen
saliendo de donde salían.

### Decisión

1. **Con el dato, el dato** (`tienePasarela`, `esDeContacto`): lo que dice la carta y, si no lo dice, la foto. No se mira hacia dónde queda la
   pared: en Gran Canaria los once de la T y el N01 tienen la más cercana de 65° a 73° del morro, que es la del dique del que sale la suya.
2. **Y con la terminal dibujada a su alcance**, como desde la H60f: es la que tiene delante quien juega. En los otros campos quince puestos
   de Barajas, dos de Los Rodeos —el 11 y el 25, a 81 y 82 m— y el T10 de Gran Canaria son de contacto en la carta y la regla de la
   pared no los alcanza: se quedan como estaban, fuera de este encargo.
3. **Sin el dato, la distancia, que le llegue una (H75) y que el morro mire a la terminal**: los cincuenta grados del banco, que ahora están
   en un solo sitio (`MIRA_A_LA_TERMINAL`). Mirado en los nueve campos con pasarelas, no quita ni pone ninguno: ya no queda ninguno sin
   dato que la distancia dé por bueno. Es para el campo que llegue sin él, y al H43 lo habría quitado.
4. **Empujar no es ser de pasarela** (`saleConRemolque`, `sacaBienPorSuRaya`). Hasta aquí era lo mismo: con la terminal a su alcance, tractor;
   lejos, por sus medios, aunque la carta lo diera «R»; y de un «A», nunca. Ahora, donde se sabe que no tiene pasarela y la carta lo da de
   salida con tractor, empuja el tractor por su raya publicada, esté donde esté la terminal, si lo saca bien por ella y sin pisar fuera del
   pavimento; si no, por sus medios, como antes. La ruta del plan empieza donde el tractor lo deja (`seEmpujaDe`). De ningún «A» sale uno.
   Donde lo dice la carta —Los Rodeos, Gran Canaria, Barajas—, igual que hasta ahora.
5. **El tráfico y las llegadas, la misma regla.** A los de contacto va el tráfico por `esDeContacto`, y de un «R» sin pasarela sale empujado. Y
   al llegar cabe en el que tiene pasarela en la foto y publica un mayor avión que lo admite, como al salir (H60f): con las alas medidas
   alrededor de la rueda de morro no cabía en ninguno de los tres de La Palma, y se llegaba al 6.
6. **Y a uno que el tráfico no tenga ni le toque las alas** (`conTusAlasLibres`): con tres en La Palma, y dos de ellos el mismo hueco, ya no
   vale el más cercano sin mirar. Si no queda ninguno, a un remoto libre, que es a donde se manda a un avión sin pasarela; y si tampoco, al suyo.
7. **El banco pide lo que hace el juego** (`comoMiraALaTerminal`, `mira`): de contacto con el dato, y el morro a la terminal o, donde se
   sabe, sobre su raya. Del puesto a mano (`OGA_PUESTO`) no pide que sea de contacto.

### El barrido, el plan y los metros

| Campo | Antes: bien de empujes · de lado | Ahora | APROAR | Fuera del pavimento · en un edificio |
|---|---|---|---|---|
| Tenerife Sur | 30 de 30 · 0 | **46 de 46** · 0 | no lo publica la tabla | 0 · 0 |
| La Palma | 26 de 26 · 0 | **10 de 10** · 0 | no lo publica | 0 · 0 |
| Lanzarote | 30 de 30 · 0 | **22 de 22** · 0 | 30 de 30 → 22 de 22 | 0 · 0 |
| Fuerteventura | 58 de 58 · 0 | **40 de 40** · 0 | 58 de 58 → 40 de 40 | 0 · 0 |
| Los Rodeos, Gran Canaria, Pettirossi | 18 de 18, 32 de 34 y 36 de 36 | iguales fila a fila | iguales | iguales |
| Barajas | 836 de 842 | iguales fila a fila | iguales | iguales |

En los cuatro, 170 filas en común, **ninguna de bien a mal** y ninguna que cambie de empuje ni de metros; salen 62, las de los 23 puestos
sin pasarela, y entran 36, las de los ocho de la nave de Tenerife Sur, todas bien. Del puesto que elige el plan, 48 de 48, sobre su raya
y sobre pavimento; desaparecen los 9,5 m que el JAZ 120 rodaba fuera saliendo del 6A de La Palma por la 36.

**El puesto del que se sale** (`puesto-de-salida-de-cada-campo.json`: cambian 14 de sus 418 filas, las de aquí y ninguna más):

| Campo, avión y pista | Antes | Ahora |
|---|---|---|
| Tenerife Sur, JAZ 90, 07 · 25 | H43, 999 m · J8, 2.367 | **G10**, 1.197 · **J1**, 1.965 |
| Tenerife Sur, JAZ 110 y 120, 07 · 25 | R42, 1.225 · J8, 2.468 | **J8**, 1.527 · **J1**, 2.065 |
| La Palma, JAZ 90, 36 · 18 | 8, 233 · 10, 444 | **9**, 287 · **9**, 498 |
| La Palma, JAZ 110 y 120, 36 · 18 | 6A, 176 · 6A, 618 | **4A**, 165 · **4A**, 704 |
| Lanzarote, JAZ 90, 21 | 9 (ATR 72, a pie), 842 | **T2**, 1.113 |
| Fuerteventura, JAZ 90, 19 | 17, 1.521 | **18B**, 1.568 |

Por la 07 de Tenerife Sur se ruedan 198 y 302 m más y por la 25, 402 y 403 menos: es donde están las pasarelas. En Lanzarote por la 03 y
en Fuerteventura por la 01, y los dos grandes por las dos, igual que antes.

**A dónde se llega**, de las salidas de pista y con las dos cabeceras:

| Campo | Antes | Ahora |
|---|---|---|
| Tenerife Sur, JAZ 90 | G9 o H43 | **G10** o **J1** |
| Tenerife Sur, JAZ 110 y 120 | J22 o R42, sin pasarela los dos | **J1** o **J8** |
| La Palma, JAZ 90 | 6A u 8, sin pasarela los dos | **5** o **9** |
| La Palma, JAZ 110 y 120 | 11, sin pasarela | **4A** |
| Lanzarote, JAZ 90 | 10 (a pie) o T2 | **T6** o T2 |
| Fuerteventura, JAZ 90, por la 19 | 17 o 27 | **18B** o **26** |
| Fuerteventura, JAZ 110 y 120, por la 01 · por la 19 | 15 o 27 | 15, **23B** o 19B · 15 o **26** |

**El reactor del tráfico**, sin nadie más en tierra —los demás tipos, iguales—:

| Campo | Sale: antes → ahora | Llega: antes → ahora |
|---|---|---|
| Tenerife Sur, 07 · 25 | H43, 1.243 m → **G10**, 1.449 · G9, 2.409 → **J1**, 1.943 | J8, 1.744 → **J1**, 1.374 · lo mismo |
| La Palma, 36 · 18 | 5 → 5 · 11, 444 → **9**, 524 | 11, 538 → **9**, 618 · 8, 211 → **9**, 216 |
| Lanzarote, 03 · 21 | T2 → T2 · 10, 985 → **T6**, 1.470 | 10, 848 → **T6**, 995 · T2 → T2 |
| Fuerteventura, 01 · 19 | 27, 2.150 → **25**, 2.278 · 15 → 15 | 19 → 19 · 27, 2.209 → **26**, 2.281 |

**Los «R» sin pasarela**, con el JAZ 90 y por las dos cabeceras: salen empujados y bien por su raya los once de La Palma, los ocho de
Lanzarote con raya —con los «A/R», que siguen saliendo con tractor—, los doce de Fuerteventura y diez de los dieciocho de Tenerife Sur.

### Lo medido

- **La mesa**: los barridos de los ocho campos con la medida de la prueba (`comoAcaba`), con los tres reactores y las dos cabeceras, antes
  —main en 5803e971— y después, y las mesas de salidas, llegadas y tráfico. Las llegadas y el tráfico de Los Rodeos, Gran Canaria y
  Pettirossi, iguales línea a línea; los de Barajas no se pasaron por esa mesa.
- **Pruebas nuevas** (`puestos-con-pasarela.test.ts`, 33): cada puesto con su dato, su fuente y su fecha; los de contacto del plan, que son los
  que la tienen y no otros; de dónde se sale, a dónde se llega y el tráfico, en los cuatro campos; los «R» con tractor y los «A» sin él; el
  H43; la nave; y la regla con terminales de mentira. Cambian su cuenta `aproar`, `empieza-donde-acaba-el-empuje`, `puestos-del-aip` y
  `fuerteventura-del-aip`, y `trafico-empujado` mira la raya: en el J1 la terminal queda a la izquierda.
- **Vitest, por partes** y con el código terminado: `src/world` entero en tres, 196 ficheros, 4.325 en verde y 3 saltadas —tres pruebas
  que contaban lo de antes se arreglaron y se pasaron otra vez—; de `src/flight`, los 35 que tocan el plan, el tráfico o los escenarios, 529 en
  verde y 9 saltadas; y lo que no es de `src/world` ni de `src/flight`, 124 ficheros y 2.471 en verde. Ninguna en rojo. El resto de `src/flight`,
  no.
- **El remolque de quien juega**, con el JAZ 90 y la tarjeta Intel (Iris Xe), **todo en orden**:
  - Tenerife Sur por la 07, en los dos peldaños, desde el **G10**: morro a 38 m de la terminal y a 8° de mirarla, de contacto; 99 de 99 m
    empujado, giro de 99° con radio 11,5 m, rumbo al acabar 248°, y 1° y 0° en los primeros treinta metros. En las capturas, la terminal de
    frente con las dos torretas a los lados del morro; al acabar, en la calle mirando al umbral de la 07, con el tractor y el señalero apartados.
  - La Palma por la 36, en Guyrami, desde el **9**: morro a 12 m de la torreta, a 55° de ella y sobre su raya, de contacto; 100 de 100 m,
    giro de 92°, rumbo al acabar 180°. En la captura mira a la terminal entre las dos torretas.
  - El **H43** de Tenerife Sur a mano (`OGA_PUESTO=H43`), en Guyrami: no es de contacto, la terminal a 55° del morro y sobre su raya, y sale
    empujado, 113 de 113 m, giro de 91°, rumbo al acabar 248°. En la captura, delante del morro no hay terminal: queda a la derecha.
  - Lanzarote por la 21 (`210/10`), en Guyrami, desde el **T2**: morro a 47 m de la terminal y a 0° de mirarla, de contacto; 113 de 113 m,
    giro de 91°, rumbo al acabar 28°, el NE que publica la carta.
  - En todas, ni una rueda fuera del pavimento, empujando ni al acabar, y nada dentro de un edificio.
  - **No se volaron** Fuerteventura por la 19 (18B), Tenerife Sur por la 25 (J1) ni los dos grandes: no cabían en el tiempo del encargo.

### Lo que queda

**Las dos puntas de la plataforma de Tenerife Sur**: del S41 al G48 y el R19 y el G20, «R» sin pasarela, de los que el tractor no saca bien a
nadie —la ficha no tiene pavimento detrás, o la ruta sale de lado—. El plan no pone a nadie ahí, y si alguien llega sale por sus medios,
como antes. La plataforma cosida de la H81 va del G9 al H43. Hecho en la H88.

**El APROAR de Tenerife Sur**: la casilla 20.3 manda empujar «nosing to the threshold in use» y, del R19, G20, AG21 y J22, al umbral de la 25. La
tabla no lo da por puestos y el plan no lo usa. Hecho en la H88.

**Las pasarelas no se dibujan**, ni las torretas de la nave de Tenerife Sur. Y en los demás campos, los puestos que la carta da de contacto y la
pared no alcanza (punto 2) y las llegadas, que siguen midiendo las alas alrededor de la rueda de morro.

**La avioneta y el bimotor del tráfico en La Palma** salen del 5 y llegan a él por la 36, que es de pasarela: no tienen plataforma de
aviación general en la carta. Era así. Hecho en la H95.

## Enmienda (24-11-2026, H88): Tenerife Sur, la plataforma entera y el APROAR que publica

### El caso

Lo que dejó la H87. Con el JAZ 90 en el G10, delante del morro había treinta metros de foto de satélite entre la losa y la
terminal, y a la izquierda la losa acababa en diagonal: en la realidad es hormigón y vía de servicio. En las dos puntas —del S41
al G48, y el R19 y el G20— faltaba pavimento en la ficha y de ellas el tractor no sacaba bien a nadie: 32 de los 64 empujes
de los puestos de retroceso sin pasarela. Y el APROAR de la casilla 20.3 del AD 2-GCTS no se usaba.

### De dónde sale cada trozo

OpenStreetMap dibuja la plataforma en quince islas, una por fila de puestos, con huecos entre ellas y hasta la calle; lo que el
juego veía entre medias lo ponían la envolvente de `plataformas-cosidas.ts` y la deducida de la H81, del G9 al H43. Si hoy trae
una relación entera no se sabe: la consulta única a Overpass contestó un 502 —«at capacity»— y no se repitió. Es **una pieza de
52 vértices y 42,3 ha** en `plataformasDeducidas`, que sustituye a la de la H81 y dice de dónde sale cada lado:

| Lado | De dónde |
|---|---|
| Que es una sola, y de hormigón | La carta AD 2-GCTS PDC 1.1 (WEF 11-JUN-26): el límite de plataforma, seguido de la R19 al D1; PCN 85/R/A/W/T, 76 en la punta este y 72 en la oeste |
| El borde del hormigón, al oeste y al este | Ortofoto PNOA de máxima actualidad (Instituto Geográfico Nacional, CC BY 4.0; foto de 2024-02), por su WMS, a 15, 20, 25 y 50 cm por píxel |
| Al norte, la vía de servicio, de los hangares del oeste a la terminal de carga | La misma foto. Es asfalto y está entre la plataforma y los edificios; donde hay edificio, hasta su pared en la ficha, que es la que se ve |
| La fachada | Los tres polígonos de la terminal de la ficha, los dos de OpenStreetMap y la nave de la H87 |
| Al sur, el asfalto por el que se entra a la segunda línea y las seis puertas D | La misma foto, hasta el eje de la T, que es de OpenStreetMap |

Quedan fuera el seto del pie de la torre, el aparcamiento de empleados, el margen asfaltado de la esquina oeste y las isletas de
tierra de la D1 y de la D6. De los edificios, dentro solo caen los que están sobre la plataforma: los postes de los focos y los
núcleos de las pasarelas y las escaleras. Las islas de OpenStreetMap siguen en la ficha, dentro, y ya no hay ninguna que coser.

### Lo que publica la casilla 20.3

AD 2-GCTS (AIRAC AMDT 10/26, WEF 29-OCT-26), leída entera:

- **20.3.2.1, salidas, A**: «Pushback is obligatory in front stands and shall be performed such that the aircraft remains nosing to
  the threshold in use and leaving apron gates "D" free», salvo por operación o seguridad o con límites al arranque de motores; y
  «**Pushbacks on parking stands R19, G20, AG21, and J22 shall be performed nosing to THR 25**», los cuatro que la tabla da al E.
- **Por pista**: es eso, el umbral en uso. **Por puesto**: los cuatro; y los pares incompatibles a la vez —J1 y G2, G9 y G10, G10 y
  H37—, que son de dos aviones maniobrando. **Por envergadura** no hay ninguna del APROAR; de rodaje, la U1, la U2 y la
  U3 de la aviación general, 22 m, que en la ficha no son calles (desde la H97, sí).
- **20.3.3, rodaje**: la D1 —al entrar dejando la 25 por la B1 o la B2, y al salir a la 07—, la B1 y la B6, hasta la letra D, que son 52 m: el
  JAZ 110 y el JAZ 120 no caben. La B2, al entrar en pista, 51 m de envergadura y 50 de largo, y «runway exit without restrictions»; y la
  B5, por tipo, A340-600 y B777-300.
- **20.3.2.1, B**: los de salida autónoma salen también hacia el umbral en uso, y «through the first available apron gate».

### Decisión

1. **La ficha lleva el APROAR de los veintinueve de retroceso** (`APROAR_DE_LA_CASILLA` en `puestos-del-aip.mjs`): `E/W`, y según la
   pista, W por la 07 y E por la 25 —los umbrales quedan a 248,6 y 68,6—; los cuatro de la tabla, E siempre. Con eso lo toman sin regla
   nueva el plan de quien juega, la llegada y el segundo tramo y el tráfico. Y en `aipPuestos`, la cita y **las puertas que hay que
   dejar libres** (`puertasLibres`, de la D1 a la D6).
2. **Un empuje que pasa una rueda por una puerta de esas no es bueno** (`seMetePorUnaPuerta`). Solo donde la ficha lo dice.
3. **El R19 y el G20, a la recta de la calle** (`porLaRectaDeSuCalle` en `rodaje.ts`). Su línea baja a la curva por la que la calle de
   plataforma se va a la D6, casi por la tangente; con el pavimento entero, el tractor la seguía de espaldas por la puerta hasta la
   T —243 y 202 m—, y por la 07 la ruta que quedaba iba por la pista. Ahora tuerce antes, sobre la losa, donde la línea cruza la
   prolongación de la recta de la calle, y la ruta empieza ahí (`vuelveEn`, H79): **167 y 138 m, al 069, en la calle y por delante de
   la D6**, y a la cabecera en uso por la T. Solo con `puertasLibres` y donde ninguna otra manera vale.
4. **La D1, la B1 y la B6, hasta 52 m** (`restriccionesDeRodaje`, H79): los dos grandes salían por la 07 por la D1, y ahora por la D2, o la D4
   desde el J1 y el J3, de dieciséis a diecinueve metros más. La B2 no va: la ficha no sabe de sentidos y encarecería también salir
   por ella, y ellos entran por la B0 y la B7.

### El barrido, el plan y los metros

Los tres reactores y las dos cabeceras, antes —main en a78e8c56— y ahora. «Bien» es por su raya, sobre la del plan y mirando por ella:

| Tenerife Sur | | Empujes | Bien | De lado | APROAR | Pisan fuera | Al acabar | En un edificio | Por una puerta D |
|---|---|---|---|---|---|---|---|---|---|
| Con pasarela | antes | 46 | 46 | 0 | 46, de casualidad | 0 | 0 | 0 | 0 |
| | **ahora** | 46 | 46 | 0 | **46** | 0 | 0 | 0 | 0 |
| De retroceso, sin ella | antes | 64 | 46 | 18 | 55 | 30, 779 m, el peor 54 | 15 | 2 | — |
| | **ahora** | 64 | **64** | **0** | **64** | **0** | **0** | **0** | **0** |

Bien en todo, **78 de 110 antes y 110 de 110 ahora**. Los dos que se metían en un poste eran los dos grandes en el R47. De las 46 con
pasarela ninguna cambia de empuje, y de metros, las doce de los dos grandes por la 07. Los empujes sin pasarela van de 89 a 168 m.

| Rodaje hasta la doble raya | 07, antes → ahora | 25, antes → ahora |
|---|---|---|
| JAZ 90 | G10, 1.197 m → igual | J1, 1.965 → igual |
| JAZ 110 y 120 | J8, 1.527, por la D1 → **1.546, por la D2** | J1, 2.065 → igual |
| JAZ 20, 25, 40 y 50 | **E63, 165 → E62, 186** | E49, 270 → igual |
| JAZ 60 | E68, 561 → igual | E49, 671 → igual |
| Reactor del tráfico | G10, 1.449 → igual | J1, 1.943 → igual |
| Los demás del tráfico, y las llegadas | iguales, menos la más larga de los dos grandes al J8: 1.516 → 1.535 | lo mismo |
| Del R19, el JAZ 90 | sin tractor, 2.030 → **2.208**, empujado 167 | sin tractor, 1.635 → **1.734**, empujado 168 |
| Del G20 | sin tractor, 2.016 → **2.177**, empujado 138 | sin tractor, 1.597 → **1.703**, empujado 139 |
| Del G48 | sin tractor, 1.101 → **818**, empujado 95 | sin tractor, 2.727 → **2.796**, empujado 95 |

Las avionetas se enganchan a la calle por la recta más corta, y con el asfalto de delante de la T hay otras seis más a mano en el
E63: son las cuatro filas que cambian de las 418 de `puesto-de-salida-de-cada-campo.json`.

**Los demás campos**, iguales: las 160 filas de los otros seis y las 842 de Barajas, una a una; las llegadas y el tráfico, línea a línea
—los de Barajas no se pasaron por esa mesa—; y sus claves del puesto de salida.

**El peso**: la ficha, de 165.468 a 171.511 bytes, y en gzip, de 17.850 a 19.061.

### Lo medido

- **La mesa**: los barridos de los ocho campos con la medida de la prueba (`comoAcaba`) y la de los puestos sin pasarela de la H87, con
  los tres reactores y las dos cabeceras, y las de salidas, llegadas y tráfico, antes y después. De los de sin pasarela, además, los
  metros fuera, lo que queda fuera al acabar y el cuerpo del avión contra los edificios en cada pose.
- **En planta**, sobre la ortofoto: el contorno entero con los edificios, las calles y las rayas de la ficha, y los empujes del R19, el G20,
  el S41, el G48 y, con el JAZ 120, el R47.
- **La rejilla**, horneada otra vez: de 12.960 a 11.280 bytes, y en gzip, de 7.048 a 5.804; `npm run pavimento -- --comprobar`, con los
  diecinueve campos iguales byte a byte.
- **Pruebas nuevas** (`tenerife-sur-entera.test.ts`, 34): la pieza única, sus fuentes y las islas dentro; catorce sitios que son pavimento
  y siete que no; que no tapa edificios; que del morro de cada puesto de delante de la terminal a su pared es todo losa; el APROAR
  de los veintinueve, con las dos pistas; los 110 empujes; el R19 y el G20; las calles de letra D; el reactor del tráfico; y la recta de la
  calle en un campo de mentira. Cambian lo que contaban `aproar`, `puestos-con-pasarela`, `empuje-sobre-pavimento` y el puesto de salida de cada campo.
- **Vitest, en partes y no entero**: `src/world` en ocho, de las que pasaron cinco, 125 ficheros y 2.686 pruebas en verde, 3 saltadas y
  una en rojo, `puestos-en-el-pavimento` en Tenerife Sur, que leía la rejilla de antes de hornear; con la nueva, los 65 puestos
  elegibles tienen asfalto, mirado con la misma cuenta fuera de vitest. Las tres primeras partes son de antes del punto 4, y los cinco
  ficheros de este cambio pasaron enteros también antes de él; lo del punto 4 está mirado en la mesa. Las otras tres partes de `src/world`
  y los 35 ficheros de `src/flight` que tocan el plan, el tráfico o los escenarios no tuvieron sitio en la máquina: hay que pasarlos
  antes de publicar, y con ellos `tenerife-sur-entera`.
- **El remolque de quien juega**, con el JAZ 90, la tarjeta Intel (Iris Xe) y el peldaño de Guyrami:
  - Por la 07, desde el **G10**: todo en orden. Morro a 38 m de la terminal y a 8° de mirarla; 99 de 99 m, rumbo al acabar 248°. En las
    capturas la losa llega a la fachada, por debajo de las dos torretas, y a la izquierda ya no acaba en diagonal.
  - Por la 25 (`250/10`), desde el **J1**: todo en orden. 132 de 132 m, rumbo al acabar 65°. Delante del morro, el patio entre la terminal y
    la torre es de la foto: está al otro lado de la vía de servicio y no es plataforma.
  - El **G48** a mano por la 07: todo en orden, empujado 95 de 95 m, 248°; en el puesto, al acabar y rodando, todo losa.
  - El **R19** a mano por la 25: empujado 168 de 168 m, 70°, en la recta de la calle de plataforma con la D6 delante. El banco daba un
    fallo, «la terminal no se aleja»: queda a 307 m al oeste, y el empuje va hacia allí. Es del banco, que lo pedía de todos: ahora, solo
    del de contacto. No se volvió a volar con eso.
  - En los cuatro, ni una rueda fuera del pavimento, empujando ni al acabar, y nada dentro de un edificio. No se voló el peldaño de cabina.

### Lo que queda

**«Through the first available apron gate»**: el plan rueda por la calle de plataforma hasta la D1 o la D6 y baja ahí, y el AIP manda
bajar por la primera puerta que se encuentra. Miden casi lo mismo, que la T va en paralelo; pide que la ruta de salida sepa de puertas.
Hecho en la H95.

**«Leaving apron gates D free» es aquí no pasar por ellas**. Un avión parado en la calle de plataforma delante de la boca de una, como
el J1 por la 07 ante la D5, sigue pareciendo bien: el tractor no sabe de cuánto más empujar para no taparla.

**Los de salida autónoma**, la segunda línea, del E49 al E70: en el AIP entran de la T de frente y salen hacia delante, por la calle de
plataforma y hacia el umbral en uso; las avionetas del juego salen de ellos a la T, como antes. Hecho en la H95.

**La B2 de entrada y la B5**, ver «Lo que publica la casilla 20.3». **Dos maniobras a la vez** en el J1 y el G2, el
G9 y el G10, y el G10 y el H37: el tráfico y quien juega no se esperan por eso. Hecho en la H97.

**El R40 y el H47** están pintados y no están en la carta: sin salida publicada no llevan APROAR ni tractor.

## Enmienda (25-11-2026, H90): los bancos que arrancaban con la tecla medían un planeo

**La llave que en un puesto de pasarela no arranca** hasta la baliza y el tractor se la encontraron también los bancos. Doce
arrancaban con la tecla y seguían sin mirar; y colocar el avión en el aire quita el tractor, pero el motor se queda como
estaba. Con un reactor en el 3 o el 6 de Pettirossi, el T12 de Gran Canaria o el 24 de Los Rodeos, que es donde nacen,
`engineOn` era falso y el N1 cero mientras medían. Así estaban, con lo que traen por defecto, `verificar-crucero`,
`verificar-cambio-de-peldano` con el JAZ 120, `verificar-despresurizacion`, `medir-sacudidas`, `verificar-mirada`,
`ver-pasaje` y `verificar-planeo`, que además salía en rojo, 6 de 9: quitaba el combustible a un motor ya parado. No lo estaban
`verificar-lo-nombrado` y `verificar-turbulencia`, que van con el JAZ 60; `verificar-combustible`, que sale del 1 de
Guaraní por sus medios; ni `verificar-cabecera` y `verificar-escalones`, que ya lo ponían en marcha a mano en el aire.

**El motor de los bancos**, en `scripts/motor-del-banco.mjs` y de una sola manera: a mano donde solo hace falta tenerlo en
marcha; con las teclas de quien juega —la baliza, la llave del tractor y, empujando, la llave— en el que mira la llave, que
es el del combustible; y vigilado cada quinto de segundo en el aire, con una comprobación que falla si se paró o si no se
llegó a volar. A mano lleva una tecla que no hace nada: la «i» era también el primer gesto de la página, el que despierta el
audio y baja el pack de voz.

## Enmienda (25-11-2026, H95): por la primera puerta, la segunda línea por delante, y a qué puesto va el que llega

### El caso

Lo que dejaron la H85, la H87 y la H88. En Tenerife Sur la salida rodaba por dentro de la plataforma hasta la D1 o la D6, y el AIP
manda dejarla por la primera puerta que se encuentra; de la segunda línea, que entra de la T y sale hacia delante, las avionetas del
juego salían dando la vuelta, a la T. El tráfico que llega elegía el puesto entre los ocho más cercanos en línea recta, por lo corto, y
después iba por las calles publicadas. Y la avioneta y el bimotor de La Palma salían de un puesto de pasarela.

### Lo que publica el AIP, leído otra vez el 25-11-2026

Los AD 2 y las PDC de los dos, bajados otra vez de ENAIRE: los AD 2, iguales byte a byte a los del 24.

- **AD 2-GCTS, casilla 20.3.2.1 (AIRAC AMDT 10/26, WEF 29-OCT-26), salidas**: «After push-back or autonomous departure, aircraft shall
  proceed to the threshold in use through the **first available apron gate**, unless there are operational or safety reasons to the
  contrary (compliance with CTOT, improvements to the take-off sequence, request for opposite runway, inner apron taxiway occupied due
  to push-backs or aircraft, etc.)». Y la letra B: «Autonomous exits (…) **Departure shall be performed nosing to the threshold in use**
  may be modified if there are operational or safety reasons to the contrary».
- **20.3.2.2, llegadas**: «All fixed-wing aircraft shall always access the apron or parking stand with "FOLLOW ME" vehicle guidance, from
  the **appropriate apron gate** for PRKG R19 to G48, and from the **parking stand centre line** for PRKG E49 to E70». De los primeros no
  dice cuál, y se entra por la que menos se rueda, como hasta aquí.
- **PDC 1.1 (WEF 11-JUN-26)**: la segunda línea, dibujada de la T a la parada. **PDC 1.3 (WEF 16-APR-26)**: del E49 al E70, salida «A».
- **AD 2-GCLA (AIRAC AMDT 09/26, WEF 01-OCT-26) y PDC 1.1 y 1.2**: **no publican dónde aparca la aviación general**. La casilla 2 la
  restringe a pedir permiso con 24 h; la PDC 1.2 da diecinueve puestos y ninguno como de aviación general: catorce
  de retroceso, tres de ellos con pasarela en la foto (H87); dos de salida autónoma, el 12 y el 14; y tres de helicóptero.

### Decisión

1. **La primera puerta es una regla, y no una tabla** (`aipPuestos.primeraPuerta`, la calle y las seis puertas; `porLaPrimeraPuerta` en
   `rodaje.ts`). La ruta se traza como siempre; si rodando por la INNER se salta una puerta que le quedaba por delante, se traza otra vez con
   las demás encarecidas (`grafoPorSusCalles`, H85). Que le quede por delante es que su ramal empiece a más de 32 m de donde la línea del puesto
   cruza la calle, los de la H79: a menos, el tractor deja el avión con el morro en la boca. Y «available»: la de letra D no le cabe a los dos
   grandes (H88), y si por la primera hay un avión parado y por la otra no, por la otra.
2. **Es la misma en todas partes**: el plan, por su raya, por su APROAR o por sus medios; el tráfico; y la raya recalculada, que sigue por
   la puerta que llevaba si no se la ha pasado, y si no, por la primera que le quede. Sin eso, empujado del J8, que va a la D2, al recalcular saltaría a la D3.
3. **La segunda línea, por delante** (`saleDeFrente`): los veintidós llevan `salePor: ["INNER"]` y `llegaPor` la T. Se sale recto por la
   prolongación de la raya hasta la calle —la recta del puesto de la H60c, andada hacia delante— y se tuerce hacia el umbral en uso; por sus medios, la puerta vale desde veinte metros por delante, y del E64 por la 25 se toma la D2. Se llega
   de la T por la raya (H85). Y quien se aparta de la raya antes de llegar a la INNER sigue hacia delante, y no a la T, que le queda a la espalda.
4. **El puesto del que llega, por lo que se rueda** (`alQueMenosSeRueda`): elegida la salida de pista como antes, entre los suyos que en
   línea recta quedan a menos de lo que se rueda hasta el elegido, que son los únicos que pueden ganarle, y por las calles de la
   casilla 20 donde las hay. Ni por encima de nadie, ni recortado, ni a uno de contacto sin raya —el N11 de Gran Canaria—, si el elegido no lo era; y al
   reactor, los que admiten su ala.
5. **La raya pintada es pavimento** aunque el dibujo le deje una rendija (H76): en Fuerteventura, de nueve a once metros y medio entre la T y la
   plataforma, y por ella el tráfico no llegaba por la T a ninguno del 31 al 47. En la ortofoto es asfalto seguido.
6. **La avioneta y el bimotor, mejor sin pasarela** (`mejorNoDe`), donde se sabe cuáles la tienen y la carta no da una plataforma de aviación
   general: entre los que tienen a mano, uno de la carta que los admita y no la tenga. En La Palma, el 7; en Los Rodeos, donde pasaba lo mismo con
   el 13 y el 25, el 15 y el 26. En la T4 de Barajas los que tienen a mano son todos de pasarela, y siguen: buscarles uno lejos los mandaba a rodar cuatro kilómetros.
7. **El pavimento con cajas, también con margen** (`enElPavimentoDe`): casi todo lo que costaba elegir la llegada del tráfico era preguntar por
   el asfalto cada cinco metros contra todas las calles.

### Metros y calles, puesto a puesto

La puerta y los metros hasta la doble raya, antes —82b20507— y ahora. Los de retroceso, con los reactores que caben:

| Puesto | JAZ 90, 07 | JAZ 90, 25 | JAZ 110 y 120, 07 | JAZ 110 y 120, 25 |
|---|---|---|---|---|
| G48 | D1, 818 | D6, 2.796 → **D2, 2.806** | — | — |
| R47 | D1, 870 | D6, 2.802 → **D2, 2.812** | D1, 1.087 | D6, 2.902 → **D2, 2.913** |
| H46 | D1, 882 | D6, 2.762 → **D2, 2.772** | — | — |
| S41 | D1, 1.063 | D6, 2.681 → **D3, 2.692** | D2, 1.298 | D6, 2.781 → **D3, 2.793** |
| R45 | D1, 934 | D6, 2.721 → **D3, 2.732** | D1, 1.150 | D6, 2.821 → **D3, 2.833** |
| H44 | D1, 936 | D6, 2.706 → **D3, 2.717** | — | — |
| H43 | D1, 999 | D6, 2.652 → **D3, 2.664** | — | — |
| R42 | D1, 1.008 | D6, 2.651 → **D3, 2.662** | D2, 1.244 | D6, 2.751 → **D3, 2.763** |
| H39 | D1, 1.047 → **D2, 1.066** | D6, 2.587 → **D3, 2.599** | — | — |
| H38 | D1, 1.105 → **D2, 1.124** | D6, 2.535 → **D3, 2.546** | — | — |
| H37 | D1, 1.162 → **D2, 1.181** | D6, 2.478 → **D3, 2.490** | — | — |
| G10 | D1, 1.197 → **D2, 1.216** | D6, 2.426 → **D4, 2.431** | — | — |
| G9 | D1, 1.237 → **D2, 1.256** | D6, 2.385 → **D4, 2.391** | — | — |
| J8 | D1, 1.310 → **D2, 1.329** | D6, 2.367 → **D4, 2.373** | D2, 1.546 | D6, 2.468 → **D4, 2.473** |
| J7 | D1, 1.408 → **D3, 1.428** | D6, 2.250 → **D4, 2.256** | D2, 1.643 → **D3, 1.645** | D6, 2.351 → **D4, 2.356** |
| G6 | D1, 1.461 → **D3, 1.482** | D6, 2.193 → **D5, 2.197** | — | — |
| J5 | D1, 1.520 → **D3, 1.541** | D6, 2.142 → **D5, 2.146** | D2, 1.756 → **D3, 1.757** | D6, 2.242 → **D5, 2.246** |
| R5A | D1, 1.474 → **D3, 1.494** | D6, 2.235 → **D5, 2.239** | D2, 1.709 → **D3, 1.711** | D6, 2.335 → **D5, 2.339** |
| G4 | D1, 1.568 → **D4, 1.585** | D6, 2.076 → **D5, 2.080** | — | — |
| J3 | D1, 1.633 → **D4, 1.649** | D6, 2.028 → **D5, 2.032** | D4, 1.866 | D6, 2.128 → **D5, 2.132** |
| G2 | D1, 1.684 → **D4, 1.700** | D6, 1.965 | — | — |
| J1 | D1, 1.726 → **D4, 1.742** | D6, 1.965 | D4, 1.958 | D6, 2.065 |
| G25 | D1, 1.801 → **D5, 1.822** | D6, 1.842 | — | — |
| J24 | D1, 1.859 → **D5, 1.880** | D6, 1.788 | D4, 2.091 → **D5, 2.097** | D6, 1.889 |
| G23 | D1, 1.927 → **D5, 1.949** | D6, 1.720 | — | — |
| J22 | D6, 2.137 | D6, 1.663 | D6, 2.353 | D6, 1.763 |
| AG21 | D6, 2.086 | D6, 1.612 | — | — |
| R19 | D6, 2.208 | D6, 1.734 | D6, 2.424 | D6, 1.835 |
| G20 | D6, 2.177 | D6, 1.703 | — | — |

De los 110, cambian de puerta **63**; se ruedan de 0 a 22 m más, 6 de media. Los cuatro del este, con el morro a la 25 por las dos
cabeceras, bajan por la D6, que les queda delante. La segunda línea —«T» es salir hacia atrás, a la paralela—:

| Puesto | JAZ 20 a 50, 07 | 25 | JAZ 60, 07 | 25 |
|---|---|---|---|---|
| E70 | T, 466 → **D1, 597** | T, 1.662 → **D2, 1.739** | T, 476 → **D1, 597** | T, 2.063 → **D2, 2.139** |
| E69 | T, 427 → **D1, 637** | T, 1.623 → **D2, 1.699** | T, 512 → **D1, 637** | T, 2.023 → **D2, 2.100** |
| E68 | T, 327 → **D1, 677** | T, 1.523 → **D2, 1.659** | T, 561 → **D1, 677** | T, 1.924 → **D2, 2.060** |
| E67 | T, 299 → **D1, 717** | T, 1.495 → **D2, 1.619** | T, 660 → **D1, 717** | T, 1.896 → **D2, 2.019** |
| E66 | T, 280 → **D1, 757** | T, 1.476 → **D2, 1.578** | T, 700 → **D1, 757** | T, 1.877 → **D2, 1.979** |
| E65 | T, 275 → **D1, 797** | T, 1.462 → **D2, 1.538** | T, 733 → **D1, 797** | T, 1.863 → **D2, 1.939** |
| E64 | T, 198 → **D1, 837** | T, 1.369 → **D2, 1.499** | D1, 837 | T, 1.770 → **D2, 1.900** |
| E63 | T, 190 → **D2, 352** | T, 1.260 → **D3, 1.338** | D2, 924 → **D2, 1.018** | T, 1.661 → **D3, 1.739** |
| E62 | T, 186 → **D2, 397** | T, 1.215 → **D3, 1.294** | T, 938 → **D2, 1.063** | T, 1.616 → **D3, 1.694** |
| E61 | T, 280 → **D2, 442** | T, 1.171 → **D3, 1.248** | T, 1.032 → **D2, 1.107** | T, 1.571 → **D3, 1.649** |
| E60 | T, 324 → **D2, 486** | D3, 1.113 → **D3, 1.204** | T, 1.076 → **D2, 1.152** | D3, 1.513 → **D3, 1.604** |
| E59 | D3, 453 → **D3, 549** | T, 974 → **D4, 1.051** | D3, 1.205 → **D3, 1.301** | T, 1.375 → **D4, 1.451** |
| E58 | T, 511 → **D3, 594** | T, 929 → **D4, 1.005** | T, 1.263 → **D3, 1.346** | T, 1.330 → **D4, 1.406** |
| E57 | T, 556 → **D3, 638** | D4, 871 → **D4, 960** | T, 1.308 → **D3, 1.390** | D4, 1.272 → **D4, 1.361** |
| E56 | D4, 690 → **D4, 781** | T, 738 → **D5, 812** | D4, 1.442 → **D4, 1.533** | T, 1.138 → **D5, 1.213** |
| E55 | T, 747 → **D4, 826** | T, 693 → **D5, 768** | T, 1.499 → **D4, 1.578** | T, 1.094 → **D5, 1.168** |
| E54 | T, 792 → **D4, 871** | D5, 630 → **D5, 723** | T, 1.544 → **D4, 1.623** | D5, 1.031 → **D5, 1.123** |
| E53 | D5, 922 → **D5, 1.019** | T, 509 → **D6, 576** | D5, 1.674 → **D5, 1.771** | T, 910 → **D6, 976** |
| E52 | T, 983 → **D5, 1.065** | T, 463 → **D6, 532** | T, 1.735 → **D5, 1.817** | T, 697 → **D6, 933** |
| E51 | T, 1.029 → **D5, 1.110** | T, 419 → **D6, 486** | T, 1.781 → **D5, 1.862** | T, 653 → **D6, 887** |
| E50 | T, 1.074 → **D5, 1.155** | T, 311 → **D6, 442** | T, 1.826 → **D5, 1.907** | T, 544 → **D6, 675** |
| E49 | T, 1.118 → **D5, 1.200** | T, 270 → **D6, 397** | T, 1.870 → **D5, 1.952** | T, 671 → **D6, 631** |

Se ruedan de 57 a 136 m más, que es salir por donde se sale —el E64 del JAZ 60 por la 07 ya salía así—, y otra cosa donde cambia el punto de espera: del E60 al E69 por la 07
las ligeras tenían enfrente, por la T, el de la boca de media pista, y del E64 al E69 van ahora a la B2 (de 210 a 639 m más); y por la 25, del E49 al E52, el
JAZ 60 pasa con uno u otro el tope de setecientos metros del plan (`elegirSalida`): de 40 m menos a 236 más.

**De dónde sale quien juega** (cambian cinco de las 418 filas de `puesto-de-salida-de-cada-campo.json`):

| Avión | 07 | 25 |
|---|---|---|
| JAZ 20, 25, 40 y 50 | E62, 186 m → **E63**, 352, por la D2 | E49, 270 → E49, **397**, por la D6 |
| JAZ 60 | E68, 561 → E68, **677**, por la D1 | E49, 671 → E49, **631**, por la D6 y otra boca |
| JAZ 90 | G10, 1.197, por la D1 → G10, **1.216, por la D2** | J1, 1.965 → igual |
| JAZ 110 y 120 | J8, 1.546, por la D2 → igual | J1, 2.065 → igual |

**El tráfico de Tenerife Sur**: la avioneta, el bimotor y el turbohélice salen del E70 y del E49, 738 m → **866** por la 07 y 1.525 → **1.652** por la
25; el reactor, del G10, 1.449 → **1.459**, por la D2, y del J1 igual. Llegan al E70 y al E49 por su raya, de 58 a 62 m más.

### A qué puesto va el que llega

Mirado en los diecinueve campos con calles, las dos cabeceras, los cuatro tipos y dejando de correr cada 150 m: **2.416 casos**. La boca no cambia en ninguno.

| | Casos | Antes → ahora |
|---|---|---|
| Otro puesto, por lo que se rueda: 4 campos | **336** | 335 ruedan menos y uno, más |
| — Fuerteventura | 75 | turbohélice que deja la 01 por la E6, **35B, 989 m → 36, 324**; por la 19, 35B, 576 → 36, 323; avionetas, 53B, 2.230 → 60, 2.108; reactor, 19, 1.010 → 18B, 521 |
| — Gran Canaria | 33 | P34, 714 → P28, 551; reactor, T01, 648 → N01, 602 |
| — Tenerife Sur | 12 | E58, 1.158 → E63, 836; reactor, J7, 1.259 → G10, 1.185 |
| — Barajas | 216 | reactor, 508, 1.738 → 332, 1.471; los demás, 185,−52, 1.606 → 420, 1.330; y 534 → 526 y 530 → 526, de 3 a 9 m |
| El mismo puesto, por su raya | 144 | Tenerife Sur, 115, de 58 a 62 m más; Fuerteventura, 29, de 19 a 59 |
| Otro, sin pasarela | 96 | Los Rodeos, 82, de 13 a 48 m más; La Palma, 14, 19 m más |
| Iguales | 1.840 | |

**El que rueda más por cambiar de puesto** es uno: el turbohélice de Fuerteventura que por la 01 deja de correr a 1.850 m, pasada la boca de la E4 y delante de ella, volvía
doscientos metros por la pista hasta la E5 y cruzaba la plataforma al 33, 472 m; ahora sale por la E4 hacia delante y va por la T al 31, 1.086. Los demás que ruedan más no
eligen otro: van por donde manda la casilla, o dejan la pasarela.

**La Palma**, la avioneta y el bimotor por la 36: salen del 5, a 145 m de la doble raya → del **7**, a 163; la avioneta llega al 5, 207 m → al **7**, 226; el bimotor,
al 8, igual. Por la 18 salen del 16 y llegan a él, igual que antes.

### El barrido, el plan y los demás campos

- **Tenerife Sur, 110 de 110**: 46 con pasarela y 64 sin ella, bien, sobre su raya, hacia su APROAR y sin pisar fuera, sin acabar fuera, sin meterse por una puerta D ni en un
  edificio; del plan, 6 de 6. Los empujes no cambian.
- **Los demás campos**, iguales: las 160 filas del barrido de los otros seis y las 842 de Barajas, una a una; las 396 filas del puesto de salida que no son de aquí, las salidas del tráfico menos las de Los Rodeos y La Palma de arriba, y el plan, que no mira puertas sin el dato.
- **La llegada del tráfico**, en las 4.832 llamadas de la mesa —con dos medias alas—: la suma de la más lenta de cada campo, tipo y pista, de 8.184 a **2.106 ms**; la peor, en
  Barajas, de 588 a 195. **Elegir la salida** en Tenerife Sur, de 34–123 ms a 37–148: son dos trazados por puesto.
- **El peso**: la ficha, de 171.511 a 176.081 bytes, y en gzip, de 19.061 a 20.094.

### Lo medido

- **La mesa**, antes y después, con la medida de las pruebas: los barridos de Tenerife Sur, las salidas puesto a puesto, las salidas y llegadas del tráfico en los diecinueve
  campos, y el puesto de salida de todos.
- **La ortofoto** (PNOA de máxima actualidad, por su WMS, a 50 cm por píxel), de la T de Fuerteventura: tres recortes.
- **Pruebas nuevas** (`primera-puerta.test.ts`, 37): lo que lleva la ficha y que ningún otro campo lo lleva; las 110 salidas de los puestos de retroceso,
  cada una por la primera puerta, medida en la ficha y no en el buscador; once puestos con su puerta y sus metros; la raya recalculada; la segunda línea, por
  delante, con todos los aviones que caben y por las dos cabeceras; la llegada a ella por su raya, quien juega y el tráfico; el puesto del que llega en
  Fuerteventura, Gran Canaria, Tenerife Sur, Lanzarote y Barajas; la avioneta y el bimotor en La Palma y en Los Rodeos; la regla en un campo de mentira —la primera, la que
  queda en la boca, la que no cabe, la ocupada—; y que el pavimento con cajas y margen contesta lo mismo. Cambian `tenerife-sur-entera`, que pedía la D1 del JAZ 90, y
  `suelo-del-trafico`, que mira la raya pintada.
- **Vitest entero, por partes** de 2 GB y con el código terminado: `src/world` en cuatro, 200 ficheros, 4.466 en verde y 3 saltadas; `src/flight` en
  tres —los 35 que tocan el plan, el tráfico o los escenarios, y los otros 242 en dos—, 5.246 en verde, 29 saltadas y una pendiente; y lo demás, 125 ficheros y 2.479 en
  verde. Ninguna en rojo.
- **Navegador, no**: no había turno. Queda dicho abajo.

### Lo que queda

**En el navegador**, sin volar, con `OGA_PUERTO=5686 OGA_GPU=1 OGA_ESCENARIO=tenerife-sur`: `node scripts/ver-remolque-de-quien-juega.mjs carpeta` por la 07 (del G10, y que ruede por la
D2) y con `OGA_VIENTO=250/10` por la 25 (del J1); con `OGA_PUESTO=J7`, por la D3. Y la avioneta, que sale del E63 hacia delante y vuelve por la raya de
uno de la segunda línea: `OGA_PUERTO=5686 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs tenerife-sur guyrami 12 jaz-20`. Y
`npm run pavimento -- --comprobar`, que tiene que salir igual: la ficha no toca el pavimento.

**La rendija de Fuerteventura**: es asfalto y en la ficha no está, ni en la rejilla horneada: quien juega y llega por la T a uno del 31 al 47 rueda por su raya de ocho a doce metros sin
pavimento, desde la H85. El contorno, leído en la foto, es [-196,4, 470], [-213, -63,2], [-222,4, -405] por el
borde de la plataforma y [-197,1, -405], [-192,6, -248,1], [-188,9, -138,1], [-181,9, 142,7], [-180,6, 191,7], [-172,9, 470] por el eje de la T; pide hornear la rejilla, que es en el navegador.
En la ficha desde la H97; falta hornear.

**«Leaving apron gates D free»** sigue siendo no pasar por ellas. **El R45 y el R47 de los dos grandes, por la 07**, bajan por la D1, que no les cabe: no tienen otra por delante. Hecho en la H97. **Del R42 y el S41**, por la D2, que
tienen en la boca.

**Los AG1 a AG5**, la plataforma de aviación general de Tenerife Sur («GA APN», PDC 1.1): sus calles, la U1, la U2 y la U3, no están en la ficha, y las avionetas del juego aparcan en la segunda línea. Hecho en la H97.

**La T4 de Barajas**: la avioneta y el bimotor del tráfico siguen yendo a una pasarela, y el turbohélice, en todos. En La Palma el 7 es de retroceso y salen de él por sus medios; los dos de salida
autónoma, el 12 y el 14, quedan al norte, a trescientos metros más. Hecho en la H97.

## Enmienda (25-11-2026, H97): los flecos de las plataformas

### El caso

Lo que dejaron escrito la H85, la H88 y la H95. Entre la T y la plataforma de Fuerteventura faltaba asfalto, y quien llega a uno del 31 al 47 lo cruza. La
aviación general de Tenerife Sur no tenía calles, y las avionetas aparcaban en la segunda línea, entre los A320. Los dos grandes del R45 y del R47 bajaban por la 07
por la D1, que no les cabe. En La Palma, la avioneta y el bimotor salían por sus medios del 7, que es de retroceso. Y de dos puestos de al lado que el AIP
no deja maniobrar a la vez, se maniobraba a la vez.

### Lo que publica el AIP

Los AD 2 y las PDC de los tres campos, leídos del 24 y el 25-11-2026.

- **AD 2-GCFV PDC 1.1 (WEF 11-JUN-26)**: el límite de plataforma, al oeste de la T a una decena de metros, y la raya de cada puesto del 31 al 47 naciendo en el eje de
  la T y cruzando ese hueco. Que es asfalto, en la ortofoto (PNOA de máxima actualidad, foto de 2024-07).
- **AD 2-GCTS PDC 1.1 (WEF 11-JUN-26)**: «GA APN», con tres calles de la de plataforma a los puestos, la U1, la U2 y la U3, «22 MAX WINGSPAN»; y en la luz de la
  plataforma, «balizas reflectantes en el lado oeste». **PDC 1.3 (WEF 16-APR-26)**: del AG1 al AG5, salida «A», «(3) Aviación General», con 15, 20, 22, 20 y 18 m de
  envergadura. **Casilla 20.3.3** (AIRAC AMDT 10/26, WEF 29-OCT-26): «Taxiways for general aviation (TWY U1, U2 and U3) are limited to aircraft with maximum wingspan of 22 m».
- **Los R45 y R47**: PDC 1.4, mayor avión B77W: los dos grandes pueden ocuparlos. **Casilla 20.3.3**: «D1: (…) Exit to RWY 07: D except B-767», y ellos son de letra E.
  **Casilla 20.3.2.1 A**: el morro al umbral en uso, «except when: there are operational or safety reasons for push-backs without nosing to the threshold in use».
  Y la 20.8 saca por la 07 a los de letra F del S41 «via D2».
- **AD 2-GCLA PDC 1.2 (WEF 15-MAY-25)**: catorce puestos «R» y, de avión, dos «A», el 12 y el 14, que la PDC 1.1 dibuja de paso, entrando de la R y saliendo a ella.
  Dónde aparca la aviación general no lo publica (H95).
- **Casilla 20.3.2.1, A1**: «Simultaneous arrival/departure manoeuvres from adjacent stands J1 and G2, G9 and G10 and G10 and H37 are incompatible», y lo mismo al llegar, la 20.3.2.2.

### Decisión

1. **El asfalto de Fuerteventura, en la ficha** (`plataformasDeducidas`, H81), con su contorno y su fuente. Sobra la excepción de la H95 —«la raya pintada es
   pavimento»— en `publicadaHasta` y en `suelo-del-trafico.test.ts`, y se quita: sin ella, las 4.832 llegadas del tráfico y las salidas salen iguales.
   La de `enganchePorDetras` (`pintadaHasta`, H76) no es de aquí: es el hueco de detrás del 518 de Barajas, y se queda.
2. **La U1, la U2 y la U3, calles de la ficha**, trazadas sobre la raya pintada en la ortofoto, y con ellas los trozos por los que se entra y se sale de cada puesto,
   que en OpenStreetMap son líneas de puesto. Son **solo una raya en la losa** (`soloPintada`): se rueda por ellas y se pinta su eje, y no tienen asfalto ni balizas
   azules suyas. Y **solo se engancha a ellas quien está encima** (`SOBRE_LA_RAYA`): al G48, al R47, al H46 y a los dos que no están en la carta, la U3 les quedaba
   más cerca que la calle de plataforma, y salían por ella. No hacía falta hornear Tenerife Sur: lo dibujado es lo mismo.
3. **Los cinco puestos, de paso** (`DE_PASO`): se entra por la calle lejana y se sale hacia delante por la cercana. Lo dice la parada, que está a 17 m de una y a 35 de la
   otra, con el avión detrás; y en la ortofoto hay una avioneta en el AG1 y un helicóptero en el AG5, puestos así. OpenStreetMap los daba por doce: «AG4» y
   «AG4 (U2)» son las dos líneas del mismo.
4. **Son de aviación general** (`uso`), con la regla de la H85: las avionetas, a ellos, y los de línea y el turbohélice, a los demás. Los JAZ 50 y 60 caben en alguno y no van.
   La envergadura se lee ahora de la tabla, que la parte en dos renglones; hasta aquí salía sin dato y en los cinco cabía todo.
5. **Si hacia su APROAR no queda más puerta que una por la que no cabe, hacia el otro lado y por otra** (`rutasHaciaElAproar`): la excepción que publica la casilla, y solo
   donde la ficha trae puertas y restricción. Los dos grandes del R45 y del R47 por la 07 salen empujados con el morro a la 25 y bajan por la primera de ese lado.
6. **Quien se va por sus medios, en La Palma, del 12 o del 14** (`aipPuestos.porSusMedios`, `dePorSusMedios`): las avionetas, el JAZ 50 y el JAZ 60 de quien juega, y la avioneta y el
   bimotor del tráfico, que llegan también a ellos; con los dos cogidos, a otro, como antes. Va en la ficha y no es regla de todos: ver «Lo que queda».
7. **Los de al lado, de uno en uno** (`aipPuestos.nuncaALaVez`). La torre retiene el empuje del tráfico en `calleLibreParaEmpujar`, mirando lo que barre contra los que
   ruedan; ahí se mira también si en el puesto de al lado maniobra alguien —otro empujado o entrando, o tú, desde que pides el tractor hasta que el avión es
   tuyo, o en tus últimos ciento cincuenta metros—. Y al revés: si pides el empuje con el de al lado maniobrando, la torre te lo retiene (`maniobraAlLadoDe`),
   suena que se ha pedido, se dice a quién se espera con lo que ya está grabado —«give way to departing traffic», o la instructora contando el tractor— y
   echa a andar solo en cuanto acaba. Con un tope de tres minutos, que un empuje dura uno y pico. El permiso, «pushback and start-up approved», se oye entonces y no antes.

### Metros, antes y después

| | Antes | Ahora |
|---|---|---|
| Fuerteventura, por la raya del 31 al 47, sin pavimento | de 8 a 12 m en los trece | **0** |
| JAZ 20, 25 y 40 por la 07 | E63, 352 m, por la D2 | **AG3**, 461, por la U3 y la D2 |
| JAZ 20, 25 y 40 por la 25 | E49, 397, por la D6 | **AG3**, 1.633, por la U3 y la D2 |
| JAZ 50 | E63, 352 · E49, 397 | igual |
| JAZ 60 por la 07 · la 25 | E68, 677 · E49, 631 | **E69**, 637 · igual |
| Reactores del plan | G10, 1.216 · J1, 1.965 · J8, 1.546 · J1, 2.065 | iguales |
| Avioneta y bimotor del tráfico, 07 · 25 | E70, 866 · E49, 1.652 | **AG1**, 977 · **AG3**, 2.888 |
| y llegando, desde la salida por la que dejan la pista | E70, 790 · E63, 836 · E49, de 1.047 a 1.697 | **AG1**, 932 · **AG3**, 1.183 · **AG3**, de 2.412 a 3.062 |
| Turbohélice y reactor del tráfico | | iguales |
| JAZ 110 y 120, R47 por la 07 | D1, 1.087 | **D2**, 1.307, con el morro a la 25 |
| R45 por la 07 | D1, 1.150 | **D3**, 1.829: la D2 la tiene en la boca (H95) |
| La Palma, JAZ 20, 25 y 40 por la 36 · la 18 | 11, 352 · 16, 216 | **12**, 430 · **14**, 224 |
| JAZ 50 y 60 | 8, 182 · 15, 265 | **12**, 430 · **12**, 315 |
| Avioneta y bimotor del tráfico, saliendo | 7, 163 · 16, 248 | **12**, 436 · **14**, 256 |
| y llegando | 7, 226 · 8, 221 · 16, 372 | **12**, 499 · 12, 333 · **14**, 380 |

Las avionetas ruedan más por la 25 de Tenerife Sur: la aviación general está en la punta oeste y la 25 empieza en la este. Es donde está, como en Fuerteventura (H85). Quien juega llega
al AG1 por la D1 y al AG3 por las demás, de 656 m dejando la pista por la B3 a 3.010 por la B7. El JAZ 60 cambia del E68 al E69, que le queda más cerca,
porque los cinco de aviación general ya no están entre los suyos. De las 418 filas de `puesto-de-salida-de-cada-campo.json` cambian 18: ocho de aquí y diez de La Palma.

### El barrido, el plan y los demás campos

- **Tenerife Sur, 110 de 110** sobre su raya, sin pisar fuera, sin acabar fuera y sin meterse por una puerta D ni en un edificio; hacia su APROAR, 106, y los otros cuatro
  —los dos grandes del R45 y del R47 por la 07— hacia el otro, por lo de arriba. De ellos ya no rueda ninguno por la D1. Del plan, 6 de 6.
- **Los demás campos**, iguales una a una: las 40 con pasarela de Fuerteventura, las 10 de La Palma y las de sin ella de los dos, las 110 de Los Rodeos, Gran Canaria,
  Lanzarote y Pettirossi, y las 842 de Barajas.
- **El tráfico**, en los diecinueve campos, las dos cabeceras, los cuatro tipos y dejando de correr cada 150 m: cambian la avioneta y el bimotor de Tenerife Sur y de
  La Palma, y nada más. La suma de la más lenta de cada campo, de 2.159 a 2.257 ms, que es lo mismo; la peor, en Barajas, 191 y 201.
- **Elegir la salida** en Tenerife Sur: las avionetas, de 46–148 ms a 25–111, que son cinco puestos; los demás, igual.
- **El peso**: la ficha de Tenerife Sur, de 176.081 a 181.810 bytes, y en gzip, 20.178; la de Fuerteventura, 103.854 y 10.486.

### Lo medido

- **La mesa**, antes —6ae1c99c— y después: los barridos con la medida de la prueba, los de sin pasarela, las salidas puesto a puesto de Tenerife Sur, las salidas y llegadas
  del tráfico en los diecinueve campos y el puesto de salida de todos.
- **En planta**, sobre la ortofoto a 20 cm por píxel: las cinco salidas y las cinco llegadas de los AG, del tráfico y de quien juega, van por la raya pintada.
- **Pruebas nuevas** (`flecos-de-las-plataformas.test.ts`, 25): el asfalto de Fuerteventura, con él y sin él; los cinco AG, sus calles, sus balizas y la salida y la llegada
  de cada uno; los de al lado, que no se enganchan a la U3; los dos de La Palma, con los demás campos sin ellos; y las tres parejas, con el tráfico
  esperándote a ti, y tú a él. Cambian lo que contaban `primera-puerta`, `tenerife-sur-entera`, `empuje-sobre-pavimento`, `suelo-del-trafico` y el puesto de salida de cada campo.
- **Vitest entero, por partes** de 2 GB: `src/world` en cuatro, 201 ficheros, 4.493 en verde y 3 saltadas; `src/flight` en tres —los 35 que tocan el plan, el tráfico o los escenarios,
  y los otros 242 en dos—, 5.246 en verde, 29 saltadas y una pendiente; y lo demás, 125 ficheros y 2.480 en verde. Ninguna en rojo. El plano (`src/ui/mapa.ts`), que no dibuja
  asfalto donde la calle es solo una raya, se tocó entre medias, y lo suyo está en la última parte.
- **Navegador, no**: no había turno. Queda dicho abajo.

### Lo que queda

**Hornear Fuerteventura**: `OGA_PUERTO=5688 npm run pavimento -- fuerteventura`, que cambia `data/aerodromes/gcfv.pavimento.bin` y nada más. Mientras tanto la rejilla es vieja, el
juego lo ve por la huella y hace la cuenta al arrancar: el asfalto ya se pisa, y lo que falta es lo que se ahorra. Después, `npm run pavimento -- --comprobar`: los
demás campos tienen que salir iguales, Tenerife Sur también.

**En el navegador**, sin volar: `OGA_PUERTO=5688 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs tenerife-sur guyrami 12 jaz-20`, la avioneta del AG3 por la U3, y de vuelta por la U1 o la U2;
`OGA_PUERTO=5688 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs la-palma guyrami 12 jaz-20`, del 12; con `OGA_PUERTO=5688 OGA_GPU=1 OGA_ESCENARIO=tenerife-sur OGA_AVION=jaz-110`,
`OGA_PUESTO=R47 node scripts/ver-remolque-de-quien-juega.mjs carpeta` por la 07, empujado con el morro a la 25 y por la D2; y con `OGA_ESCENARIO=fuerteventura OGA_AVION=jaz-60`, la llegada a
uno del 31 al 47. La espera del empuje de quien juega pide un reactor del tráfico saliendo del G9 o del H37 contigo en el G10: no hay banco que lo monte.

**El que entra** en un puesto de al lado no espera al que empujan: el otro no empuja con él entrando, pero si ya empuja, el que llega sigue hasta donde lo para lo que barre. Y de
pasaje, la tripulación no espera: el vuelo lleva su guion.

**Los Rodeos tiene lo mismo que La Palma**: el 17 y el 19, de AT72 y de salida autónoma, y los demás «R»; las avionetas, los dos turbohélices de quien juega y el tráfico salen por
sus medios del 15, el 25 y el 26. Es una línea en `POR_SUS_MEDIOS`, y no va porque mueve el puesto del que se sale en el campo en el que más se prueba y pide sus bancos. En Barajas pasa en
la T4. **El turbohélice del tráfico de La Palma** sigue saliendo del 5 y del 16. **Hecho en la H103** el 17 y el 19; y los otros ocho
de salida autónoma de Los Rodeos, del 28 al 38, que la ficha no traía, **en la H164**.

**«Leaving apron gates D free»**, como en la H95. **El R45**, por la D3: el tractor podría dejarlo antes de la D2 empujando más largo hacia el oeste.

**El color**: el asfalto de Fuerteventura se dibuja con el gris de las plataformas y no con el de las calles, como las demás.

## Enmienda (25-11-2026, H99): los pilotos de los bancos, la mano y el radio

Solo bancos: el juego no cambia. Ni el AIP ni el modelo de vuelo tienen que ver con esto; lo que se mide es cómo vuela quien mide.

### La final con un motor del JAZ 90: la mano, y no el rumbo

Se mecía ±25 m y tocaba de 2 a 29 m del eje, según la vez. Con `OGA_TRAZA_FINA=fichero`, `verificar-emergencias` escribe la final cada
medio segundo: el desvío, la traza y el rumbo, la inclinación pedida y la que hay, el alerón, el pie, el gas pedido y el que da el motor, y
el aire. Volada en Gran Canaria con el banco como estaba:

| a, m | eje, m | pide | alabeo | alerón |
|---|---|---|---|---|
| −1.570 | −13 | −7,5° | +4,2° | −0,34 |
| −1.515 | −6 | −10,2° | +7,0° | −0,49 |
| −1.462 | +2 | −13,0° | +5,7° | −0,50 |
| −1.351 | +21 | −16,1° | −2,8° | −0,35 |
| −1.240 | +39 | −15,0° | −8,8° | −0,16 |
| −1.005 | +57 | −7,0° | −10,2° | +0,08 |
| −400 | +3 | +9,9° | +3,4° | +0,18 |
| 14 | −25 | +2,3° | +5,6° | −0,09 |

**El que se mece es el lazo del alabeo.** Llevaba 1,6 de alerón por radián que falta, y eso es un ritmo distinto en cada avión: lo que falta se
cierra a 1,6 veces lo que rueda por unidad de alerón. La avioneta, con las ayudas de Taguató, rueda 43 °/s y trae el ala en ocho décimas; el
JAZ 90 rueda 12 y tarda tres segundos, lo que tarda una racha en volver a ladearlo. En los últimos cuatro kilómetros, la inclinación estuvo a
6,6° de la pedida de media cuadrática. El lazo de fuera corregía bien, y lo que pedía llegaba cuatro segundos tarde.

**Y quien lo empuja sin racha ninguna es el gas.** El lazo del gas no cuenta los cinco segundos que tarda el motor y va y viene entre 0 y 0,97 cada
cuarenta; con uno parado, cada vaivén es guiñada, el pie va detrás con ±0,9° de derrape, y el derrape ladea el avión lo que la mano floja no
le quita. En la mesa, sin rachas, ±14 m con un motor y 0,2 al tocar con los dos; con el gas quieto, 0,7 con uno. El modelo no cambió: la mesa
lo hace igual con el de hoy, y las seis tiradas guardadas —2,5; 10,4; 10,7; 20,2; 20,9 y 29,0 m—, y los 21,6 de esta traza, son la misma distribución.

**La mano es un tiempo** (es la H34g del banco del vuelo entero, que aquí no había llegado): en la final, el alerón que trae el ala en seis décimas
con lo que rueda cada avión a su velocidad y con la amortiguación de su peldaño, y nunca menos de 1,6: 8 en el JAZ 90, 5 en el 50, 3 en
el 40, 2,3 en la avioneta. Y lo de fuera, a su paso: el rumbo pide 2,5 de inclinación en vez de 1,4, y se mira seis segundos por delante en
vez de ochocientos metros, que al JAZ 90 le son doce y a la avioneta veinticinco. Al gas no se le ha tocado: con la mano firme ya no llega al eje, y
amansarlo a secas, en la mesa, dejaba al avión sin velocidad y lo hacía tocar antes del umbral.

**La mesa** (`scripts/mesa-de-la-final.mjs`) vuela ese mismo texto con el modelo, las ayudas y las rachas del juego, el viento de Gando y el aire
calibrado con la traza. El desvío al tocar, media y peor:

| | antes | ahora |
|---|---|---|
| JAZ 90, un motor, 48 finales | 12,1 y 68,4 | **1,1 y 3,2** |
| JAZ 90, dos motores | 9,9 y 36,9 | 0,5 y 1,4 |
| JAZ 90, un motor, Ruvicha | 20,1 y 99,0 | 1,7 y 5,2 |
| JAZ 90, cruzado 12 a 60° | 13,1 y 26,7 | 1,2 y 3,2 |
| JAZ 110 y JAZ 120, un motor | 19,2 y 51,4; 23,7 y 56,0 | 1,2 y 3,5; 1,7 y 5,6 |
| JAZ 60, un motor | 4,5 y 10,5 | 0,9 y 2,5 |
| JAZ 50, un motor | 14,1 y 62,7 | 0,6 y 1,8 |
| JAZ 40, un motor; con el tren de nariz | 3,7 y 9,7; 3,6 y 16,6 | 0,8 y 2,0; 0,6 y 2,8 |
| JAZ 20 | 4,4 y 15,6 | 0,5 y 1,6 |

Lo que se hunde al tocar y dónde toca no cambian. `la-final-con-un-motor.test.mjs` lo deja en la integración, con la mano de antes en rojo.

**Volada cuatro veces en Gran Canaria**, la primera con el banco como estaba y las tres seguidas con él como queda:

| | antes | ahora | ahora | ahora |
|---|---|---|---|---|
| al tocar, m del eje | −21,5 | +0,7 | −0,4 | −0,4 |
| lo más lejos en los dos últimos kilómetros | 57,5 | 7,0 | 8,0 | 7,6 |
| lo más lejos en tierra, hasta parar | 21,6 | 1,2 | 1,0 | 3,8 |
| la inclinación, de la pedida, media cuadrática | 6,6° | 1,1° | 1,2° | 0,9° |
| rachas de lado, media cuadrática, m/s | 1,4 | 1,8 | 1,1 | 1,1 |
| comprobaciones | 11 de 12 | 12 de 12 | 12 de 12 | 12 de 12 |


### El JAZ 50 en Cuatro Vientos: el radio se aprendía sin virar

**Qué medía**: lo que el avión tira de lado con **el alerón en su tope**. En el modelo completo eso es entrando y saliendo del viraje, con el ala a
medio camino; asentado, el alerón anda por la mitad. **Qué tiene que medir**: lo que tira con **la inclinación en su tope y el ala ya asentada** —se
mueve a menos de 4 °/s—, y llevado a los treinta grados de la base, que es donde se usa; los virajes de antes se vuelan a veinticinco.
El JAZ 50, que vira en unos 400 m, lo aprendía de 545 a 1.974 según la tirada; el JAZ 110, de 3.560 a 8.449 los 1.330 suyos. **En Guyrami se queda
como estaba**: allí el alerón ya es la inclinación y sigue en su tope todo el viraje. Con el tope de un tercio de los de hélice cuenta desde quince
grados, que es un radio de más y del lado seguro; la mesa no vuela ese modelo, y sin medirlo no se toca.

**Y de ese error vivían los reactores.** Con el radio de verdad a secas, el JAZ 90 llegaba a la puerta fuera del eje en 4 de 20 finales en Taguató y en
9 de 20 en Tukã: el viraje empezaba tan tarde que no quedaba sitio para la captura. El radio de antes era, de media, el doble, así que ese doble se
dice: **el viraje a final se planea con la mitad de lo que el avión sostiene** (`MARGEN_DEL_VIRAJE`), un arco de doce a quince grados.
En la mesa del arco, con cuatro o cinco vientos, fuera del eje en la puerta y metros de media:

| | antes | ahora |
|---|---|---|
| JAZ 50 a 227 m, Tukã | 10 de 25, 66 m | **0 de 25, 3,3 m** |
| JAZ 50 a 227 m, Taguató | 2 de 25, 20 m | **0 de 25, 4,1 m** |
| JAZ 50 a 302 m, Tukã | 1 de 24, 7,3 m | 0 de 24, 1,7 m |
| JAZ 90, Taguató y Tukã | 0 y 0 de 25; 14,8 y 14,0 m | 0 y 0 de 25; 15,8 y 14,3 m |
| JAZ 110, Taguató y Tukã | 0 y 0 de 24; 27,4 y 24,5 m | 0 y 0; 26,8 y 24,7 m |
| JAZ 120, Taguató y Tukã | 0 y 0 de 24; 26,7 y 20,1 m | 0 y 0; 26,5 y 20,1 m |
| JAZ 60, Taguató y Tukã | 0 y 0 de 24; 14,2 y 12,5 m | 0 y 0; 13,9 y 12,7 m |
| JAZ 40 y JAZ 20, Taguató | 0 y 0 de 24; 5,8 y 2,5 m | 0 y 0; 5,7 y 2,6 m |

**La mesa del arco no volaba a los reactores con su alerón**: pedía la flota por un nombre que ya no existe (`FLEET`, que es `AIRCRAFT`), el banco se quedaba con
el tercio de los de hélice y no lo decía. Ahora lleva el de cada uno, y las pruebas de la H89 siguen en verde. El informe de la puerta dice con qué
radio se viró y de cuántas medidas sale.

### Los bancos que aún arrancaban con la tecla

| Banco | Cómo estaba | Ahora |
|---|---|---|
| `ver-frenos-de-tierra` | no arrancaba: la final, la toma y el despegue «con gas a fondo» eran un planeo | en marcha tras lo del puesto, vigilado, y con código de salida |
| `verificar-teclas-que-tocan` | 2.500 ft con el gas a 0,6 y las hélices paradas | en marcha, vigilado en las cuatro cargas |
| `verificar-quien-habla` | la tecla, sin mirar | la llave en su orden; no vuela: mira que arrancó |
| `probar-arranque` | la tecla, y lo que saliera, sin verde ni rojo | la llave en su orden, con el tractor; en rojo si no arranca o no se mueve |
| `verificar-radar` | los de 14.000 y 24.000 ft, planeando | en marcha, vigilado, con el gas que lo sostiene, y arriba en rojo si baja de 20.000 |
| `verificar-rendimiento` | «en crucero», con el automático y sin motor | en marcha en lo que se mide en el aire, vigilado; el helicóptero del faro, fuera |
| `medir-mundo` | parado | parado: no mide un vuelo, compara dos compilaciones, y en una compilación no está el `/src` que pide la vigilancia |

`verificar-crucero` ya lo pone a mano y ya falla con el N1 por debajo de 20: se queda.

**La prueba de que ven, en cada tirada**: los cuatro que vuelan piden lo vigilado con `prueba`, y al acabar, con lo suyo ya apuntado, se le para el motor
nueve décimas en el aire: si la vigilancia no lo cuenta, en rojo. Y con `OGA_MOTOR_PARADO=1` el módulo común no lo pone ni con la llave, y cada banco
tiene que salir en rojo entero.

**Volados**: `verificar-teclas-que-tocan`, 16 de 16, con el N1 en 78 en las cuatro cargas y la vigilancia viendo el motor parado a propósito en las cuatro;
`verificar-radar`, 20 de 21, con el JAZ 90 a 24.000 ft al cabo de los doscientos segundos, el N1 de 16 a 93 en 189 muestras y de 45 a 80 en 63 con el
JAZ 60, y la vigilancia viéndolo en los dos; y `ver-frenos-de-tierra` con el JAZ 90, con el N1 de 80 a 100 en 103 muestras de la final, la toma y el
despegue, y también visto. El rojo del radar no era del motor: el JAZ 60 lleva TCAS II desde que es un 1900D (13-11) y el banco le seguía
pidiendo que no diera la maniobra; ahora lo pregunta por el equipo que lleva cada avión.

### Lo que queda

- **Volados en la ronda de cierre de la tanda 28**, sobre su copia congelada: `verificar-quien-habla`, 6 de 6, con la llave;
  `verificar-rendimiento`, en verde, con el N1 de 26 a 100 en unas 370 muestras volando en Yvytu Rape, Pettirossi y Los Rodeos, y el
  motor parado a propósito visto en los tres; `verificar-radar`, 21 de 21; y el vuelo entero del JAZ 50 en Cuatro Vientos, 61 de 61.
  **`probar-arranque` salió 3 de 4, y el rojo era del banco**: pedía el motor parado al empezar en las dos lecciones, y «vuelta» sale
  de la pista con él en marcha a propósito (`engineOn = !rodando` al reiniciar, en `game.ts`), que es como está un avión en la cabecera:
  nadie arranca allí. Ahora, en la pista, mira que empiece en marcha, y pide la llave solo donde se empieza parado: 4 de 4.
- **En rojo con `OGA_MOTOR_PARADO=1`, los seis, y los seis lo ven** (26-11, sobre lo publicado de la tanda 28):
  - `verificar-radar`, 19 de 21: «MOTOR PARADO en 188 de 188 muestras volando» en el JAZ 90 y en 63 de 63 en el JAZ 60;
  - `verificar-rendimiento`, en Los Rodeos: 159 de 159;
  - `verificar-teclas-que-tocan`, en las cuatro cargas: tablet, al recargar, 915×412 y 780×360. Pica en 4,4 GB, y con un tope
    de 4 GB lo mata su propio OOM al acabar la primera carga: necesita 6;
  - `ver-frenos-de-tierra`, con el JAZ 90: 78 de 78;
  - `probar-arranque`, 2 de 4: en «despegue» la llave no arranca y con gas no se mueve; en «vuelta» sale en verde, que es lo
    suyo, porque empieza en la pista con el motor que pone el juego y no el banco;
  - `verificar-quien-habla`, 4 de 6: no arranca, y sin motor la torre no habla.

  El vuelo entero no está entre los seis: arranca con su propia secuencia de la llave, no con el módulo común, y el
  interruptor no le llega. Con él, Cuatro Vientos sale como siempre, 61 de 61.

- **El lazo del gas** de este piloto sigue yendo y viniendo con el reactor: con la mano firme no llega al eje, y se nota en la velocidad, ±3,5 nudos, y en lo que
  se hunde al tocar, 2,7 m/s de media en la mesa. Amansarlo pide contar lo que tarda el motor, como el del vuelo entero.
- **Los que colocan el avión en el aire para una foto** siguen con el motor parado: carteles, paneles, ventanilla, estrellas, PAPI, la lluvia, el mar y el cielo y
  las luces de noche. Ninguno mide un vuelo.

## Enmienda (26-11-2026, H103): Los Rodeos por sus medios, el R45 por la D2, y el turbohélice de La Palma, que se queda

### El caso

Lo que dejó escrito la H97. En Los Rodeos las avionetas y los dos turbohélices de quien juega, y la avioneta y el bimotor del
tráfico, salían por sus medios del 15, del 25 y del 26, que son de retroceso. En La Palma el turbohélice del tráfico
seguía saliendo así del 5 y del 16. El que entra en un puesto de pareja no esperaba al que empujan en el de al lado. Y los dos grandes
del R45 de Tenerife Sur bajaban por la 07 por la D3, quinientos metros más que por la D2.

### Lo que publica el AIP, leído el 26-11-2026

Los AD 2 de Los Rodeos, La Palma y Tenerife Sur y las PDC de los dos primeros, bajados otra vez de ENAIRE.

- **AD 2-GCXO PDC 1.2 (WEF 06-AUG-26)**: del 2 al 16 y del 20 al 27, más el 29, el 31 y el 33, «R»; **el 17 y el 19, «A» y de AT72**; del 28 al 38, «A» o «A-R»; y siete de aviación general, del AG1 al AG7, «A», de CN35, G150 y PA34.
  La PDC 1.3, la observación (1): «Push-back exit (Power-back prior clearance)». La PDC 1.1 (WEF 29-OCT-26) dibuja dos plataformas de
  aviación general, la APN GA 1 y la APN GA 2.
- **AD 2-GCXO, casilla 20.1.2 (AMDT 413/26, 26-NOV-26)**: C, «Manoeuvres in the autonomous exit parking positions to TWY R (PRKG 28, 30,
  32 and 34), to TWY F (PRKG 17 and 19), to TWY Z (PRKG 35, 36, 37 and 38) and to TWY Y (PRKG AG1, AG2 and AG3)»; E, «Aircraft exiting
  PRKG 17 and 19, following ATC clearance, enter TWY R via TWY F at F1 point»; H, el power-back, para turbohélices de hasta un AT72, con
  permiso en el momento; I y J, de la GA 1 se sale por la Y, y de la GA 2, con tractor hasta la W. La 20.1.3 F: a los dos se entra con
  el «FOLLOW ME» esperando en el F1. Y la 20.1.4: la F, hasta 28 m de envergadura.
- **AD 2-GCLA, casilla 20.1.3.1 (AIRAC AMDT 09/26, WEF 01-OCT-26)**: el power-back pide permiso de la dirección del aeropuerto, por
  escrito y con antelación. La PDC 1.2 (WEF 15-MAY-25), igual que en la H97: el 12, de B753, y el 14, de A339, son los «A».
- **AD 2-GCTS, casilla 20.3.2.1 (AIRAC AMDT 10/26, WEF 29-OCT-26)**: A, el empuje «nosing to the threshold in use and leaving apron
  gates "D" free», salvo «operational or safety reasons»; A1, con dos empujes a la vez hacia el mismo lado, «one aircraft (…) performs a
  long pushback and the other performs a short pushback». El empuje largo es una maniobra publicada, y lo que pide es dejar libres las
  puertas.

**Lo de la H97 es cierto en lo que trae la ficha, y no en todo el campo.** De los quince puestos de Los Rodeos que hay en la ficha, el
17 y el 19 son «A» y los otros trece «R», como en La Palma. Pero Los Rodeos sí publica dónde aparca la aviación general, y del 28 al 38
deja salir por sus medios: nada de eso está en la ficha, que viene de OpenStreetMap y no los trae. Ver «Lo que queda».

### Decisión

1. **Los Rodeos, por sus medios del 17 y del 19** (`POR_SUS_MEDIOS`, la línea de la H97), y **por la F**: la casilla los saca a la R
   por ella y en el F1, y a ellos se entra de ella. Va en la ficha como `salePor` y `llegaPor` de los dos, y la F como calle de
   plataforma (`callesDePlataforma`), con lo que el plan y el tráfico ya hacían en Fuerteventura (H85). Sin eso, por la 30 el 19 salía
   recto al sur, entre el 15 y el 16, que tienen el morro hacia él, y se llegaba a él por el mismo sitio.
2. **El tráfico llega a su puesto enganchado a la calle que publica** (`publicadaHasta`, con `llegaEn`), como quien juega, si su raya
   no da en la calle por detrás: la del 19 sale de la punta de la F y se curva hasta la parada. En los demás campos con calles
   publicadas no cambia ninguna llegada.
3. **El turbohélice del tráfico, todavía no** (`suyosPorAla`). Por qué sale del 5 y del 16: embarca a pie y en el tráfico sale sin
   tractor (`pasarelaDelTrafico`), y la regla de la H97 deja los de por sus medios a quien tiene el ala por debajo de la letra B. Lo real
   es el 12 o el 14, los «A», que lo admiten: salir por sus medios de un «R» es el power-back, que en La Palma se pide por escrito. Se
   probó, y el vitest lo tumbó: con el ATR en el 12, el coche que lleva al JAZ 110 al 11 le pasaba a 15 m, por debajo del ala. Y es que
   el 12 es incompatible con el 10, el 11, el 13, el 14 y el 15 (PDC 1.2), y el tráfico no sabe de incompatibles fuera de las tres
   parejas de Tenerife Sur. Ver «Lo que queda». La regla es una para todos los campos, y en Los Rodeos el turbohélice del tráfico sigue
   en el 25 y el 13.
4. **El que entra en un puesto de pareja espera en la calle** a que acabe el empuje del de al lado: **hecho en la H98**
   (`antesDelDeAlLado`, ADR 0029), con su prueba en `la-luz-que-no-sale.test.ts`. No se toca.
5. **El ramal que se abre en curva suave es un ramal** (`pasandoElCruce`, `EL_RAMAL_SE_ABRE`). La D2 sale de la INNER ocho metros y
   medio por detrás de donde la cruza la línea del R45, y su primer punto aún cae dentro del ancho de la calle: la regla de la H79
   —empujar un poco más para dejar el ramal por delante— no la veía, y los dos grandes, con el morro a la 25 (H97), bajaban por la D3.
   Ahora el tractor los deja en la INNER a cuarenta metros del cruce, con la D2 a treinta y dos por delante y la D1 a trescientos por
   detrás, libres las dos, y bajan por ella.

### Metros, antes y después

**Quien juega en Los Rodeos** —el puesto, lo que se rueda hasta la primera doble raya y, de ahí, lo que queda hasta el eje—:

| Avión | Por la 12 | Por la 30 |
|---|---|---|
| JAZ 20, 25 y 40 | 26, 135 m a la Z1 y 1.245 al eje → **19, 329 a la R4** y 1.244 | 15, 1.211 a la E4 y 745 → **19, 1.349** y 745 |
| JAZ 50 | 25, 122 a la Z1 y 1.245 → **19, 329 a la R4** y 1.244 | 15, 1.211 → **19, 1.349** |
| JAZ 60 | 25, 122 a la Z1 y 1.245 → **19, 329 a la R4** y 1.244 | 15, 2.104 a la E5 y 939 → **19, 2.242** y 939 |
| JAZ 90, 110 y 120 | iguales: 24 y 25 | iguales: 12, 15 y 24 |

Hasta el eje, 193 m más por la 12 y 138 por la 30: por la 12 el 26 quedaba más al oeste, hacia la cabecera, y por la 30 el 15 bajaba
recto a la R; del 19 se va primero hacia el oeste, a la F, y se baja por ella al F1. Del 17 no sale nadie solo: el 19 se rueda menos por las dos cabeceras, y al 17 va el segundo.

**El tráfico de Los Rodeos**, lo que se rueda hasta la doble raya al salir y del umbral al puesto al llegar (dejando de correr lo antes posible):

| | Por la 12 | Por la 30 |
|---|---|---|
| Avioneta y bimotor, saliendo | 26, 1.033 → **19, 1.226** | 15, 2.304 → **19, 2.441** |
| y llegando | 26, 877 → **19, 1.070** | 15, 1.453 → **19, 1.590** |
| Turbohélice y reactor | iguales: 25 y 13; 24 y 13, empujado | iguales |

Dejando de correr cada 150 m, cambian todas las llegadas de la avioneta y el bimotor, y todas al 19 por la F. Con el turbohélice a los
suyos —lo que se probó y no entra—, el de La Palma salía del 12, 429 m, y del 14, 248, y llegaba al 14. **El R45 de Tenerife Sur por la 07**,
el JAZ 110 y el JAZ 120: D3, 1.829 m → **D2, 1.307**.

De las 418 filas de `puesto-de-salida-de-cada-campo.json` cambian diez, todas de Los Rodeos: el JAZ 20, 25, 40, 50 y 60 por las dos cabeceras.

### El barrido, el plan y los demás campos

- **Los empujes de contacto**, en Los Rodeos, La Palma, Gran Canaria, Lanzarote, Tenerife Sur, Barajas, Pettirossi y Fuerteventura, con los tres
  reactores y por las dos cabeceras: 1.048, iguales uno a uno, y los 48 del plan. Lo que salía mal antes sigue igual, en Barajas.
- **Los de retroceso sin pasarela**, en los seis campos que los tienen: iguales, salvo los dos del R45 por la 07, que empujan 121 m en vez de 109,
  acaban con el morro a la 25 como en la H97, no sacan ninguna rueda del pavimento y ruedan 1.307 por la D2 en vez de 1.829 por la D3.
- **El puesto de salida y la ruta** de quien juega, y la salida y la llegada del tráfico: en los otros diecisiete campos, ninguno cambia.

### Lo medido

- **La mesa**, antes —ef0f25e4— y después, con node y sin vitest: el puesto de salida y los metros de cada avión de quien juega y de cada tipo
  del tráfico en los diecinueve campos y por las dos cabeceras, y las llegadas del tráfico dejando de correr cada 150 m: 2.188 casos, de los
  que cambian los de Los Rodeos, y ninguno más; con el turbohélice a los suyos, también 22 de La Palma.
- **Pruebas nuevas** (`salida-autonoma-de-los-rodeos.test.ts`, 8): la ficha, con su fuente, su calle y los trece «R»; las avionetas y los dos
  turbohélices, del 19 por las dos cabeceras, por la F hasta el F1 y sin pisar fuera; los reactores, como antes; y la avioneta y el bimotor del
  tráfico, saliendo y llegando por la F desde cada sitio en el que dejan de correr, y con los dos cogidos, a otro. Y en `primera-puerta.test.ts`,
  el R45 de los dos grandes, empujado de cuarenta metros hacia el oeste y por la D2; su barrido de los 110 mide la primera puerta, tras un
  empuje largo, con un metro de holgura, que el tractor lo deja a treinta y dos justos medidos por la calle. Cambian `flecos-de-las-plataformas`,
  que daba La Palma por el único campo con ellos; `empuja-con-quien-juega-en-su-puesto`, cuyo JAZ 20 ya no está junto al 23; y el puesto de
  salida de cada campo.
- **Vitest, por partes** de 2 GB, con la máquina compartida: `src/world` en cuatro, 205 ficheros, 4.550 en verde y 3 saltadas; `src/flight`, de
  tres partes, las dos primeras, 184 ficheros, 3.278 en verde, 14 saltadas y una pendiente, con un rojo que es de esto y se arregló:
  `circuito-con-plan-a-otra-isla`, cuya cuenta de control —con la regla de antes la torre soltaba salidas delante— ya no veía el fallo
  con la avioneta del tráfico saliendo del 19, y mira ahora cada minuto en vez de cada dos (2 de 2). Las pruebas nuevas, también en
  `--pool=forks`. Dos rojos más salieron con el turbohélice a los suyos, y se fueron con él: `de-frente-en-la-calle` en La Palma y
  `empuja-con-quien-juega-en-su-puesto`, este por el 19 (ver arriba). **Sin correr**: la tercera parte de `src/flight` (93 ficheros) se cortó a los
  doce minutos por el tope de las dos horas, con el candado repartido con otra tanda entera de la máquina, y lo demás (126 ficheros, `src`
  fuera de `world` y `flight` y las pruebas de `scripts`) no llegó a empezar.
- **Navegador, no**: el vitest entero, con la máquina compartida, se comió el tiempo. Queda dicho abajo.

### Lo que queda

**La aviación general de Los Rodeos** (hecho en la H105, salvo la GA 2): la GA 1, del AG1 al AG3, de salida autónoma por la Y, y la GA 2, del AG4 al AG7, con tractor hasta la W
(casilla 20.1.2 I y J; la W, de 12 m hasta los AG, y la Y, de 17 m pasado el AG1). Ahí aparcan de verdad las avionetas, y no en el 19, que es
de AT72. Pide poner los siete en la ficha desde la carta —sus coordenadas están en la PDC 1.2—, con sus líneas y sus calles, como los AG de
Tenerife Sur (H97), y la noche, que la GA 2 la cierra salvo el N4 y el N5. Y del 28 al 38, los de salida autónoma a la R y a la Z, que la
ficha tampoco trae: **hecho en la H164**.

**El turbohélice del tráfico a los de salida autónoma**, en La Palma y en Los Rodeos: pide poner en la ficha las incompatibilidades de la
PDC —«INCOMP. 10 (2), 11, 13, 14 (3), 15 (3)» en el 12 de La Palma— y que el tráfico no coja un puesto incompatible con el que tiene, o va a
tener, otro, como hace la H97 con las tres parejas de Tenerife Sur. Con eso, el cambio es una línea en `suyosPorAla`.

**El power-back** de los turbohélices, que Los Rodeos da en el momento (20.1.2 H): de los «R» de AT72 que trae la ficha, el 15, el 16, el 20 y el 21,
un ATR puede salir de espaldas con sus motores. El juego no lo hace: el turbohélice de quien juega sale del 19 hacia delante. **Hecho en la
H165** para los turbohélices de quien juega, cuando les toca un «R» con la (1); el del tráfico sigue saliendo de ellos hacia delante: ver
el «Lo que queda» de la H165.

**En el navegador**, que son los que salen de otro puesto con esto: `OGA_PUERTO=5693 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs tenerife-norte
guyrami 3 jaz-20` y `tenerife-norte taguato 1 jaz-50`, del 19 por la F; y `OGA_PUERTO=5693 OGA_GPU=1 OGA_ESCENARIO=tenerife-norte node
scripts/ver-remolque-del-trafico.mjs carpeta`, con la avioneta y el bimotor del tráfico en el 19 y el 17. Y el R45 de los dos grandes, con
`OGA_ESCENARIO=tenerife-sur OGA_AVION=jaz-110 OGA_PUESTO=R45 node scripts/ver-remolque-de-quien-juega.mjs carpeta`, por la 07: el empuje largo por la INNER.

**El que entra con el de al lado empujando, siendo tú**: la H98 retiene al tráfico que llega; a quien juega, que entra por su raya, no lo
para ni la torre ni el señalero mientras empujan al de al lado. Solo pasa en las tres parejas de Tenerife Sur. **Hecho en la H148.**

## Enmienda (27-11-2026, H105): la aviación general de Los Rodeos, en la ficha, y las avionetas saliendo de ella

### El caso

Lo que dejó escrito la H103. Los Rodeos publica dónde aparca la aviación general y la ficha no lo traía, porque OpenStreetMap no
tiene esos puestos; así que desde la H103 la avioneta de quien juega y la avioneta y el bimotor del tráfico salían del 19, que es de
AT72, y llegaban a él. Menos malo que el 26 de antes, pero no lo real: las avionetas aparcan en la aviación general.

### Lo que publica el AIP, leído el 26-11-2026

Las mismas hojas que la H103, bajadas de ENAIRE ese día.

- **AD 2-GCXO PDC 1.2 (WEF 06-AUG-26)**: del AG1 al AG7, salida «A», con su punto; el mayor avión, CN35 en el AG1, G150 en el AG2 y el
  AG3, PA34 del AG4 al AG7. Observaciones: el AG1, «(7)», que la PDC 1.3 explica —«Maximum total length permitted for a jet engine on
  AG1 is 20.22 m (Falcon 900 aircraft)»—; el AG7, «INCOMP. N5», y el N5, de helicóptero (EC35, «HEL. INCOMP. AG7»), lo mismo al revés, que la
  casilla 20.3.2 del AD 2 repite en su tabla de puestos de helicóptero.
  Ya estaban en `aip/gcxo.pdc.json`, que la H60f extrajo entero.
- **AD 2-GCXO PDC 1.1 (WEF 29-OCT-26)**: la APN GA 1, del AG1 al AG3, y la APN GA 2, del AG4 al AG7 con el N5 y el N4, en la punta
  oeste; la Y llega de la R a la primera por el Y1 y la W a la segunda por el W1.
- **AD 2-GCXO, casilla 20.1.2 (AMDT 413/26, 26-NOV-26)**: C, «Manoeuvres in the autonomous exit parking positions (…) to TWY Y (PRKG
  AG1, AG2 and AG3)»; I, «The exit from the parking positions of the General Aviation 1 (APN AG 1) apron shall be carried out via TWY Y
  to access TWY R», y «between sunrise and during the application of LVP», así, con el «FOLLOW ME»; J, «The exit from the parking positions of the General Aviation 2 (APN
  GA 2) apron shall be carried out by towing to the centre line of TWY W».
- **Casilla 20.1.4**: «TWY W is limited to a MAX WINGSPAN of 26 m, MAX WINGSPAN 14 m for access to the Aeroclub hangar, and MAX
  WINGSPAN 12 m for access to General Aviation parking stands AG4 to AG7»; «TWY Y is limited to a MAX SPAN 26 m up to PRKG AG1 and to a
  MAX SPAN 17 m in the rest of its length». Y **la noche**: «The use of the General Aviation apron 2 shall be restricted from sunset
  to sunrise, as well as when LVP are in force, with the exception of PRKG N4 and N5», que son los dos de helicóptero (20.3.2: «these
  stands may be used during night operations or under Low Visibility Conditions»). De la GA 1 de noche no dice que se cierre; la 22.5,
  la de los VFR nocturnos, pide que el avión que vaya a volar de noche esté en la plataforma comercial antes de que oscurezca, y que el
  que llega de noche aparque en ella.
- **AD 2.8**: la GA 1, de hormigón, PCN 70; la GA 2, de asfalto, PCN 6. La W, de 20 m de ancho, y la Y, de 15.

### Decisión

1. **Los siete, en la ficha, en su punto publicado** (`GENERAL_DE_LA_CARTA` en `scripts/puestos-del-aip.mjs`), de aviación general
   (`uso`), con `manual`, y rehechos cada vez que se junta. Receta: `node scripts/puestos-del-aip.mjs juntar GCXO`, que sale igual se
   junte las veces que se junte. Caen dentro de la plataforma que ya traía la ficha de OpenStreetMap, así que **no hay que hornear el
   pavimento**: no cambia ninguna malla.
2. **La GA 1 sale y llega por la Y** (`salePor` y `llegaPor`, como el 17 y el 19 por la F), y las líneas de sus tres puestos son la
   raya blanca pintada en la losa, en la ortofoto PNOA de máxima actualidad (foto de 2024, vista el 26-11-2026 a 20 cm por píxel): nacen
   donde la Y llega a la losa, que es donde acaba la Y de OpenStreetMap, y van a la parada. La del AG2 y la del AG3 siguen la pintada al
   metro. **La del AG1, no del todo**: la pintada sigue hacia el oeste, da una vuelta de unos seis metros de radio y deja el avión
   mirando al sureste, a la salida; aquí va por el camino corto, del Y1 a la parada. Al arrancar en él, el juego pone el avión con el morro
   a la Y, como lo deja la pintada (rumbo 171, en la foto desde encima); el que llega aparca mirando al noroeste, por la raya, y da la
   vuelta al salir, como en el 17 y el 19. Ver «Lo que queda».
3. **La Y y la W, con su nombre** (`calles` de `GENERAL_DE_LA_CARTA`): en OpenStreetMap son calles sin nombre, tres trozos de la Y
   —el tronco y las dos curvas a la R— y cuatro de la W, y se les pone por el primer punto de cada uno. Son **calles de plataforma**
   (`callesDePlataforma`, con la F): solo rueda por ellas quien sale de un puesto que las nombra.
4. **Y la raya de cada puesto de la GA 1, también como raya de la Y** (`conLasCalles`), solo pintada (`soloPintada`), como las de la
   aviación general de Tenerife Sur (H97): se rueda por ella y no tiene asfalto ni balizas suyas. Sin ella, la ruta del tráfico
   desde el AG3 iba recta por la losa hasta donde acaba la Y, setenta metros en diagonal y por encima del AG2: lo que no es calle
   no se engancha, y la Y de OpenStreetMap acaba en el borde de la losa. Se vio en planta, sobre la ortofoto, antes de cerrar.
5. **La GA 2, en la ficha y sin nadie** (`conTractorHasta`, `deAviacionGeneral`): se deja remolcado hasta el eje de la W, y el juego no
   remolca avionetas. Ni el plan de quien juega ni el tráfico la eligen, ni para salir ni para llegar, ni con la GA 1 cogida. Van sin
   línea: en la foto las dos avionetas del AG4 y el AG5 tienen el morro hacia la calle, metidas de espaldas, y una línea de entrar de
   frente sería falsa.
6. **El 17 y el 19 se quedan para los turbohélices** (`porSusMedios`): el JAZ 50 y el JAZ 60 de quien juega salen del 19 como en la
   H103. El turbohélice y el reactor del tráfico, a los de la plataforma comercial, como estaban.

### Metros, antes y después

**Quien juega en Los Rodeos** —el puesto, lo que se rueda hasta la primera doble raya y, de ahí, lo que queda hasta el eje—:

| Avión | Por la 12 | Por la 30 |
|---|---|---|
| JAZ 20, 25 y 40 | 19, 329 m a la R4 y 1.244 al eje → **AG1, 198 a la de la E2 y 771** | 19, 1.349 a la E4 y 745 → **AG1, 2.036** y 745 |
| JAZ 50 y 60 | iguales: 19 | iguales: 19 |
| JAZ 90, 110 y 120 | iguales: 24 y 25 | iguales: 12, 15 y 24 |

Hasta el eje, por la 12 604 m menos y por la 30 687 más: la aviación general está en la punta oeste, a la vista de la cabecera 12, y
la 30 empieza en la este. Es donde está, como en Tenerife Sur (H97).

**El tráfico de Los Rodeos**, lo que se rueda hasta la doble raya al salir y del umbral al puesto al llegar:

| | Por la 12 | Por la 30 |
|---|---|---|
| Avioneta y bimotor, saliendo | 19, 1.226 → **AG1, 405** | 19, 2.441 → **AG3, 3.213** |
| y llegando, según dónde dejan de correr | 19, 810, 1.070 y 1.590 → **AG1**, 1.498, 520 y 2.278 | 19, 810, 871, 1.070 y 1.590 → **AG1**, 1.498, 1.558, 520 y 2.278 |
| Turbohélice y reactor | iguales | iguales |

De las 418 filas de `puesto-de-salida-de-cada-campo.json` cambian seis, todas de Los Rodeos: el JAZ 20, 25 y 40 por las dos cabeceras.

### El barrido, el plan y los demás campos

- **La mesa**, antes —be0fe04a— y después, con node y sin vitest: el puesto de salida y los metros de cada avión de quien juega y de
  cada tipo del tráfico en los diecinueve campos y por las dos cabeceras, y las llegadas del tráfico dejando de correr cada 150 m:
  2.188 casos. Cambian 90, todos de Los Rodeos: los seis de las tres avionetas de quien juega, los cuatro de la salida de la avioneta
  y el bimotor y sus ochenta llegadas. Los turbohélices y los reactores, de quien juega y del tráfico, iguales.
- **Los empujes de contacto**, en Los Rodeos, La Palma, Gran Canaria, Lanzarote, Tenerife Sur, Barajas, Pettirossi y Fuerteventura,
  con los tres reactores y por las dos cabeceras: 1.048, iguales uno a uno, y los 48 del plan.
- **Las salidas y las llegadas de la GA 1**, en planta sobre la ortofoto: la de quien juega, del AG1 por su raya y por la Y; las del
  tráfico, del AG1 y del AG3 por la suya, y la llegada al AG1 por la suya. Ninguna pisa fuera del pavimento.
- **Nadie llega a un AG que no lo admite**: quien juega, con los ocho aviones, por las dos cabeceras y desde cada doble raya, va al
  AG1 con las tres avionetas y a ninguno con los demás; el tráfico, con los cuatro tipos, la avioneta y el bimotor a la GA 1 y el
  turbohélice y el reactor a ninguno. A la GA 2 no va nadie, tampoco con la GA 1 cogida.
- **La receta**: `juntar` de La Palma, Gran Canaria, Lanzarote, Tenerife Sur y El Hierro sale igual que estaba, y la de Los Rodeos
  sale igual se junte las veces que se junte.

### Lo medido

- **Pruebas nuevas** (`aviacion-general-de-los-rodeos.test.ts`, 8): la ficha, con los siete en su punto publicado, su mayor avión, su
  fuente, la Y y la W y las rayas de la GA 1 sobre pavimento; las tres avionetas de quien juega, de la GA 1 por la Y por las dos
  cabeceras y sin pisar fuera; los turbohélices, del 19; quien juega no llega a un AG que no lo admite, ni a la GA 2; el tráfico, de
  la GA 1 por la Y, y los demás tipos a ningún AG; la raya de los puestos sin rótulo de calle; y con la GA 1 cogida, a ninguno de la
  GA 2. En `--pool=threads` y en `--pool=forks`. La del rótulo se vio fallar sin el arreglo. Cambian `salida-autonoma-de-los-rodeos`
  —las avionetas y el tráfico se van de ella, quedan los turbohélices, y las calles de plataforma son tres—,
  `empuja-con-quien-juega-en-su-puesto`, que solo cambia de nombre porque el JAZ 20 está en el AG1, y seis filas del puesto de salida
  de cada campo. Y dos que el vitest entero vio caer y eran de esto: `lineas-de-entrada`, que pedía raya a todos los puestos de Los
  Rodeos, y la GA 2 no la tiene (ver «Decisión»); y `trafico-en-tu-calle`, que con la avioneta del tráfico aparcada en el AG1 veía
  pasar a diecisiete metros la ruta al AG3. Mide las rutas de un avión de veintiocho metros de ala, que no va al AG3, que es de G150:
  ahora solo a los puestos que lo admiten.
- **El rótulo de la Y** (`llevaRotulo` en `aerodrome.ts`): la raya del AG3 mide 105 m, y `letreros` le pintaba una Y a los cien,
  junto a la parada, que en la ortofoto no está. Se vio en la foto desde encima. Ninguna calle `soloPintada` lleva rótulo ya; las de
  Tenerife Sur no llegaban a los cien metros, y no cambian.
- **Vitest entero, por partes** de 2 GB, en `--pool=threads`: `src/world` en cuatro, 207 ficheros, 4.559 en verde y 3 saltadas, con los
  dos rojos de arriba arreglados y vueltos a correr; `src/flight` en tres, 277 ficheros, 5.247 en verde, 29 saltadas y una pendiente; y
  lo demás, 127 ficheros, 2.498 en verde. Ninguno sin correr.
- **El pavimento**: `OGA_PUERTO=5693 npm run pavimento -- --comprobar tenerife-norte`, igual byte a byte a la cuenta del navegador, y
  el juego la usó al arrancar. No hay que hornear: los puestos caen en la plataforma que ya estaba, y las rayas solo pintadas no son
  asfalto.
- **Navegador**, con la Intel (ANGLE, Mesa Intel Iris Xe): `OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs tenerife-norte guyrami 3
  jaz-20`, 63 de 63 comprobaciones y 2 sin medir. La avioneta arranca en el AG1, rueda 183 m por su raya y por la Y hasta la doble raya
  de la E2, en 44 s, despega por la 12, vuelve y aparca en el AG1, a un metro de su punto, con el señalero delante. Y desde encima, con
  la cámara puesta sobre ella al arrancar: en el AG1, sobre su raya y con el morro a la Y, en la losa y lejos de los edificios; la raya
  del AG2 y la del AG3, pintadas al lado. En esa foto salió la Y pintada junto al AG3 que se quitó (ver arriba), y en la de después ya
  no está.
  Y `tenerife-norte taguato 1 jaz-50`, que con esto no cambia de puesto: 59 de 59 y 3 sin medir, del 19 a la doble raya en 46 s y
  325 m, y de vuelta al 19, a dos metros. `ver-remolque-del-trafico.mjs` no se corrió: el reactor del tráfico empuja como antes, y la
  avioneta y el bimotor, que son lo que cambia, no llevan tractor.

### Lo que queda

**La GA 2 con tractor hasta la W** (casilla 20.1.2 J): el remolque de una avioneta, hacia delante y hasta el eje de la W, con la barra
al tren de morro; con él, del AG4 al AG7 —PA34, que admiten el JAZ 20 y el JAZ 40, y no el JAZ 25, de 12,5 m, que la W tampoco deja
pasar de 12— salen las avionetas de quien juega y del tráfico, y se les pone su línea. Hasta entonces la GA 2 está en la ficha, en su
punto, y no va nadie. Con ella, **el «INCOMP. N5» del AG7** (PDC 1.2): no se maniobra en el AG7 con un helicóptero en el N5, ni al
revés; hoy no va nadie a ninguno de los dos. **Hecho en la H153 para quien juega al salir**, con el tractor de cuna y no con la
barra; el tráfico y la llegada, no: ver su «Lo que queda». El N5 sigue sin estar en la ficha.

**La noche**: la GA 2 se cierra de la puesta a la salida del sol, salvo el N4 y el N5 (20.1.4), y quien vuela VFR de noche sale de la
plataforma comercial y llega a ella (22.5). El plan y el tráfico no saben de la hora: de noche, la avioneta sigue saliendo del AG1.
**Hecho en la H154**, para quien juega y para el tráfico; las LVP y el N4 y el N5, no.

**La vuelta del AG1**, pintada en la losa: la línea va por el camino corto, y el que llega aparca mirando al noroeste en vez de al
sureste, y da la vuelta al salir. Lo mismo en la del AG2 y la del AG3, que en la pintada también acaban en una vuelta alrededor de la
parada. Pide que el plan sepa salir hacia delante de un puesto cuya raya acaba mirando a la salida, como hace con los de paso (H97).
**Hecho en la H149** el AG1. Las vueltas del AG2 y del AG3 son de salir, no de llegar: **hechas en la H150**.

**La Y más allá del AG1 hasta 17 m** (20.1.4): no la pisa nadie que no quepa, porque solo van a la GA 1 las avionetas, pero no está en
`restriccionesDeRodaje`. **Hecho en la H150**, con los 26 m hasta el AG1.

**El tráfico en la GA 1, en el navegador**: la avioneta y el bimotor saliendo del AG1 y del AG3 y llegando al AG1 se han visto en planta
y en las pruebas, no en el juego. **Visto en la H152**, con la avioneta: el bimotor no vuela en Los Rodeos.

**Del 28 al 38, los de salida autónoma a la R y a la Z** (casilla 20.1.2 C, F y G; PDC 1.2, observaciones (4), (5) y (6)): siguen sin
estar en la ficha. **Hecho en la H164**, con el 29, el 31 y el 33, que son «R»; del 2 al 10 y el 27, no.

## Enmienda (27-11-2026, H106): los puestos que no se usan a la vez, en la ficha y respetados

### El caso

Lo que dejaron escrito la H97 y la H103. La tabla de puestos de cada PDC dice cuáles no se usan a la vez —en La Palma, el 12,
«INCOMP. 10 (2), 11, 13, 14 (3), 15 (3)»; en Los Rodeos, el AG7 con el N5—, y la ficha solo sabía de las tres parejas de Tenerife Sur
que no se maniobran a la vez, que la H97 puso a mano de la casilla 20. Así que el turbohélice del tráfico de La Palma seguía saliendo del 5 y
del 16, que son de retroceso, porque mandarlo a los suyos lo ponía junto a uno incompatible (H103); y el tráfico cogía un puesto al lado de
otro que la tabla no deja usar con él, con tal de que las alas no se tocaran.

### Lo que publica el AIP

Las PDC que ya estaban extraídas (H60f, H85, H97, H103), leídas otra vez de los textos bajados de ENAIRE esos días, con sus notas.

- **La observación «INCOMP.»**, en la tabla de características de los puestos de estacionamiento de ocho campos: Los Rodeos (PDC 1.2, WEF
  06-AUG-26), La Palma (PDC 1.2, WEF 15-MAY-25), Tenerife Sur (PDC 1.3 y 1.4), El Hierro (PDC 1, WEF 11-JUN-26), Gran Canaria (PDC 1.3, WEF
  09-JUL-26), Lanzarote (PDC 1, WEF 01-OCT-26), Barajas (PDC 1.3 a 1.7 y 2.3 a 2.6) y Fuerteventura (PDC 1.2 y 1.3, WEF 07-AUG-25). Casi
  siempre es un puesto ancho sobre dos estrechos: el 3 de Los Rodeos, de B744, sobre el 2 y el 4, de B3XM; el R42 de Tenerife Sur, de
  B77W, sobre el H39 y el H43.
- **Sus notas**, que son las llamadas que lleva detrás. En La Palma, **(2)** «For an aircraft of the B757 family to enter PRKG 12, there can
  be no aircraft parked on PRKG 10» y **(3)** «For an aircraft of the B757 family to exit PRKG 12 towards gates A or B, there can be no
  aircraft parked on PRKG 14 or 15»: el 12 con el 10, el 14 y el 15, solo con un B757 en el 12; con el 11 y el 13 va sin nota, siempre.
  La (1) es la guía de atraque, y la (4), que no se vira en tierra con un avión de ala fija al lado: es de los helicópteros del 13 y el 15. En
  Barajas, el 574, «INCOMP. 573; y si hay un B762, B763 o B764 estacionado en PRKG 576: INCOMP. 576», y el 576 lo mismo al revés: el 574 con
  el 576, solo con un 767 en el 576. Las demás llamadas de esas observaciones son de otra cosa —en Los Rodeos, el power-back y por dónde se
  sale; en Tenerife Sur, el power-back; en Fuerteventura, la guía de atraque, las ambulancias y los helicópteros de rueda; en Barajas, el
  APROAR por configuración, la salida con LVP y el 259 hacia el este— y no la limitan.
- **La celda partida en dos o tres renglones**: en Fuerteventura del 18 al 23B —«400 Hz - A/C» en el de la fila e «INCOMP. 18B, 19B (2)»
  debajo—, en el G6 y el J5 de Tenerife Sur, en los T de Barajas, del T6 al T21, y el 577, y en Gran Canaria (PDC 1.3 a 1.5, WEF 09-JUL-26,
  bajadas otra vez de ENAIRE el 27-11-2026: la misma edición), del L01 al L08, del M01 al N12, del P58 al P66 y los T12, T12A y del T21 al
  T23. La extracción leía solo el renglón de la fila, y esas cincuenta y cuatro observaciones no estaban en `aip/*.pdc.json`. En el P60
  la carta escribe «NCOMP.». Y el T21B de Gran Canaria: «INCOMP. T21, T22, T23, LH01, (14) T20 Y // AND B748», donde la (14) es «Not
  allowed: A306, B753, DC87»: con el T20, solo si hay un B748, que es lo único que se lee ahí.

### Decisión

1. **La extracción lee los renglones de debajo** (`filasDe`), hasta la fila siguiente: el que solo trae un «INCOMP.» en su columna es de
   esa fila. Se volvieron a extraer Fuerteventura, Tenerife Sur, Barajas y Gran Canaria: cambian esas cincuenta y cuatro observaciones y
   nada más, y la fecha de lectura se queda la que era, que las hojas son las mismas (`leidoDeAntes`). Los Rodeos, La Palma, Lanzarote y
   El Hierro salen iguales.
2. **Las parejas, en la ficha** (`aipPuestos.incompatibles`, `incompatiblesDe` en `scripts/puestos-del-aip.mjs`): de la observación de cada
   puesto —«504-507-508» es una lista, no un tramo; «2. 4», el 2 y el 4—, cada pareja una vez, por su `ref` en la ficha. Si en alguna de
   sus dos filas va sin nota que la limite, va siempre (`parejas`); si en todas va con ella, con la nota (`soloCon`: el puesto, los
   designadores y su texto). Las notas que limitan están escritas en la receta con su cita (`NOTAS_QUE_LIMITAN`, `CONDICIONADAS`), como
   el APROAR de la casilla; son cuatro: las dos de La Palma, la del 574 y el 576 de Barajas y la del T21B de Gran Canaria. Receta: `node scripts/puestos-del-aip.mjs juntar GCXO GCLA GCTS GCHI GCLP GCRR LEMD` y `poner GCFV`, que
   salen igual se hagan las veces que se hagan; no toca más que la línea de `aipPuestos`. **No hay que hornear nada**: ni puestos ni
   calles cambian, y el pavimento no los mira.
3. **`nuncaALaVezCon` las devuelve todas**: las tres de la casilla de Tenerife Sur, como estaban, y las de la tabla, que si no se puede
   estar a la vez en dos puestos, tampoco maniobrar. Y **`incompatiblesCon`, solo las de la tabla**: las tres de la casilla son de moverse,
   no de estar, y con un avión en el G9 se aparca en el G10.
4. **El tráfico no coge un puesto incompatible con uno que tiene, o va a tener, otro** (`candidatosPara`, `conUnoOcupado`), ni para salir
   ni para llegar: los de los demás del tráfico, desde que se les asigna hasta que lo dejan, y el tuyo. Antes uno compatible de los que no
   son suyos que uno suyo junto a otro; si ni así, como antes, que un puesto hace falta. Y lo mismo al ponerle a uno nuevo los caminos del
   tipo (`caminosConSuPuesto`). **En el empuje**, ya lo hacía la H97 con `nuncaALaVezCon`: el tráfico no empuja con alguien maniobrando en uno
   incompatible, ni entra en el suyo con otro empujando al lado (H98), y tu empuje espera igual (`maniobraAlLadoDe`).
5. **Las que una nota deja para un tipo no van** (`soloCon`): ni el tráfico ni la flota de quien juega lleva designador de la OACI —van
   por su envergadura—, y ninguno es un B757, un 767 ni un 747-8. Con el A320 del tráfico en el 12, el 10 se da, que es lo que dice la nota.
6. **El turbohélice del tráfico de La Palma, todavía no** (`suyosPorAla`, la línea de la H103). Se puso, y salía del 12 por la 36 —429 m
   hasta la doble raya, del 5 y 137 antes— y del 14 por la 18 —248, del 16 y 240—, y llegaba al 14 o al 12. Pero el vitest entero lo
   volvió a tumbar donde la H103: `de-frente-en-la-calle`, en La Palma por la 36, el JAZ 110 vuelve al 11 y el coche del sígame pasa a
   15,4 m del ATR, que sale del 12. Esa prueba no le da al tráfico tu puesto (`tuPuesto`), que el juego sí le da; dándoselo, La Palma
   sigue fallando igual y cae un caso de Guaraní que pasaba. Así que no es solo lo que no sabía el tráfico, y no se sabe qué más:
   hay que mirarlo con la traza de esa prueba antes de razonar otra. La línea se queda como estaba, y el turbohélice, en el 5 y el 16.
7. **Quien juega no llega a un puesto incompatible con uno del tráfico** (`sinIncompatiblesDelTrafico` en `plan-de-vuelo.ts`): de los suyos,
   los que la tabla deja usar con los puestos que tiene el tráfico; si no queda ninguno, todos, como con las alas. Y eso pasa: en La
   Palma el JAZ 50 y el JAZ 60 solo tienen el 12, y el JAZ 110 y el JAZ 120, el 11. Ver «Lo que queda».

### Metros, antes y después

**Con el tráfico solo, y quien juega sin tráfico, no cambia nada**: lo de la tabla solo cuenta cuando hay alguien en un puesto. La mesa
de la H105 —el puesto y los metros de cada avión de quien juega y de cada tipo del tráfico, en los diecinueve campos, por las dos
cabeceras, saliendo y llegando desde cada sitio en el que dejan de correr— cambiaba en 22 casos con el turbohélice de La Palma a los
suyos, todos de él (arriba), y en ninguno más; con lo que entra, en ninguno de los 2.188. De las 418 filas de
`puesto-de-salida-de-cada-campo.json` no cambia ninguna.

**Con alguien en un puesto incompatible con el suyo**, que es lo que cambia de verdad: en los campos con ellas, por las dos cabeceras y con
los cuatro tipos, el puesto al que va cada uno saliendo y llegando solo, y otra vez con un avión en cada uno de los incompatibles de ese
puesto que está en la ficha. 73 casos:

| | Antes | Ahora |
|---|---|---|
| Acaba en uno incompatible con el ocupado | **24**: 15 en La Palma —la avioneta y el bimotor en el 12 con uno en el 11 o el 13, y en el 14 con uno en el 15; el turbohélice en el 15 con uno en el 14—, 5 en Gran Canaria —en el L07 con uno en el P64— y 4 en Barajas —en el 422 con uno en el 421, y en el 526 con uno en el 525— | **0** |
| Los Rodeos, El Hierro, Fuerteventura | 0 | 0 |

En La Palma ahora van al otro de los suyos —con uno en el 11 o el 13, al 14; con uno en el 15 o el 16, al 12—, y el turbohélice, con uno
en el 14, al 12 en vez de al 15; en Gran Canaria, del L07
al P66; en Barajas, del 422 al 329 y del 526 al 530. Tenerife Sur y Lanzarote no tienen ningún caso: el puesto de cada tipo no es de los
que traen incompatibles. En Barajas, por la 18, la avioneta, el bimotor y el turbohélice con uno en el 519 no salen de ningún puesto de la
ficha, antes y ahora: no es de esto, y queda sin mirar. **Hecho en la H168**: salían de un nodo sin nombre de OpenStreetMap junto a
la EA-5, que la ficha traía como puesto y ningún AIP publica; la receta lo quita, con otros seis como él.

### El barrido, el plan y los demás campos

- **La mesa**, antes —4c96454d— y después, con node y sin vitest: el puesto de salida y los metros de cada avión de quien juega y de cada
  tipo del tráfico en los diecinueve campos y por las dos cabeceras, y las llegadas del tráfico dejando de correr cada 150 m: 2.188 casos.
  Con el turbohélice a los suyos cambiaban 22, todos de él; con lo que entra, **ninguno**.
- **Los empujes de contacto**, en Los Rodeos, La Palma, Gran Canaria, Lanzarote, Tenerife Sur, Barajas, Pettirossi y Fuerteventura, con
  los tres reactores y por las dos cabeceras: 1.048, iguales uno a uno —1.040 bien y 8 de lado, los de Barajas y Gran Canaria de siempre—,
  y los 48 del plan.
- **Los de retroceso sin pasarela**, en los seis campos que los tienen, con los tres reactores: iguales uno a uno, sin pisar fuera.

### Lo medido

- **La receta**: `extraer` de Los Rodeos, La Palma, Lanzarote y El Hierro sale igual que estaba; la de Fuerteventura, Tenerife Sur, Barajas y
  Gran Canaria cambia las cincuenta y cuatro observaciones y nada más. Y `juntar` de los siete y `poner` de Fuerteventura, dos veces seguidas,
  igual byte a byte: en las fichas solo cambia la línea de `aipPuestos`.
- **Pruebas nuevas** (`incompatibles-de-la-pdc.test.ts`, 10): la ficha de los ocho campos, con su fuente, cada «INCOMP.» de las tablas en ella,
  las de La Palma con su nota, las de los renglones de debajo y las tres que van con un tipo; `nuncaALaVezCon` con las tres de Tenerife Sur
  como estaban; la avioneta y el bimotor de La Palma, con alguien en el 11 o el 13; el barrido de los ocho campos y los cuatro tipos con uno
  en un incompatible del suyo; el reactor de La Palma, que no empuja del 5 contigo maniobrando en el 4A y empuja en cuanto acabas; y quien
  juega, que no llega a uno incompatible con uno del tráfico si tiene otro. En `--pool=threads` y en `--pool=forks`.
- **Vitest entero, por partes** de 2 GB, en `--pool=threads`, con el turbohélice a los suyos: `src/world` en cuatro, 208 ficheros, 4.569 en
  verde, 3 saltadas y un rojo, el de `de-frente-en-la-calle` en La Palma (ver «Decisión», 6); `src/flight` en tres, 277 ficheros, 5.247 en
  verde, 29 saltadas y una pendiente; y lo demás, 127 ficheros, 2.498 en verde. Quitado el turbohélice, otra vez las cinco que lo miran
  —`de-frente-en-la-calle`, `flecos-de-las-plataformas`, `suelo-del-trafico`, `empuja-con-quien-juega-en-su-puesto` y la nueva—: 131 en verde.
- **El tiempo de elegir**: el tráfico mira los incompatibles de cada puesto una vez por suelo (`incompatiblesDe`), y solo cuando hay alguien
  en algún puesto.
- **Navegador**, uno detrás de otro, con la Intel, ya sin el turbohélice:
  `OGA_PUERTO=5693 OGA_GPU=1 OGA_ESCENARIO=la-palma node scripts/ver-remolque-del-trafico.mjs carpeta` —`OGA_ESCENARIO` es nuevo en ese
  banco, que solo sabía de Los Rodeos—, con ANGLE sobre Mesa Intel Iris Xe: el reactor del tráfico sale del 5, con quien juega en el JAZ
  90 en el 9; 22 s con el tractor, 36,9 m de culo y nada hacia delante, el tractor a 15,4 m por delante del centro, la calle reservada todo
  el empuje, nada dentro de un edificio, y suelto rueda 42,8 m. En las fotos desde encima, el empuje acaba en la plataforma, lejos de los
  edificios, sin tractor al soltarlo. No ve nada de esto: el 5 es incompatible con el 4A, y en el 4A no hay nadie.
  Y `OGA_PUERTO=5693 OGA_GPU=1 OGA_FILA_DE_SALIDA=1 node scripts/verificar-vuelo-entero.mjs la-palma guyrami 12 jaz-20`: 65 de 65 y una sin
  medir, la de las historias. El JAZ 20 sale del 12, espera en la fila detrás de EC-HAC con la espera de estela, despega, vuelve y aparca
  en el 12, a un metro de su punto, con el señalero delante y sus bastones. Ese banco no dice su renderer; va con los mismos argumentos
  de Chrome que el otro.

### Lo que queda

**Quien juega entrando por su raya con el de al lado empujando**: el plan ya no te manda a un puesto incompatible con uno del tráfico,
pero si te dan uno de las tres parejas de la casilla de Tenerife Sur —que se pueden ocupar a la vez— y al de al lado lo empujan mientras
llegas, tu raya no se corta: el señalero te mete con el tractor detrás. El sitio es `paradaPorElTramo` en `plan-de-vuelo.ts`, que ya corta
la raya, pone la barra roja y para el coche del sígame por el tramo de otro: con un `maniobraAlLadoDe` del puesto al que vas, la parada a
ciento cincuenta metros de él, como la del tráfico (H98, `ENTRANDO_EN_SU_PUESTO`), y el que ya está dentro de ellos, entra. Pide su
prueba con un empuje del tráfico en el G9 y tú llegando al G10, y su banco. **Hecho en la H148**, con el J1 y el G2, que es donde
pasa en el juego.

**El turbohélice del tráfico de La Palma, a los suyos**: la línea está escrita en `suyosPorAla`, y lo que la para es el caso de
`de-frente-en-la-calle` (ver «Decisión», 6). Lo primero, `OGA_CASO="la-palma 359 EC-AAX 0"` con la traza de esa prueba: dónde está el ATR,
de qué puesto sale, y si es el tráfico el que no sabe de tu puesto o es el coche el que pasa por donde no debe. **Hecho en la H146**: era el coche.

**Cuando todos los tuyos son incompatibles con uno del tráfico**, quien juega va al suyo igual: en La Palma el JAZ 110 y el JAZ 120 solo
tienen el 11, y el JAZ 50 y el JAZ 60, el 12. De verdad le darían otro —un remoto, como cuando no hay pasarela libre (H87)—, y eso pide
que el plan sepa de qué otros puestos sale un avión de línea sin pasarela en ese campo.

**El puesto del que sales**, que el plan elige al arrancar, no mira al tráfico: es el tráfico el que no coge uno incompatible con el tuyo
(`tuPuesto`). Igual que antes con las alas.

**Las que van con un tipo**: el día que un avión de la flota o del tráfico lleve designador de la OACI, `soloCon` dice con cuál vale cada
una. Hasta entonces, ninguno es de esos tipos.

**De maniobrar, solo empujando**: Barajas, AD 2-LEMD PDC 2, nota (2): «Simultaneous push-back strictly prohibited between PRKG 334 and
336». No va en ninguna fila como «INCOMP.», y no es de no estar a la vez: es una pareja de `nuncaALaVez`, solo de empujes, que no es
lo mismo que las de Tenerife Sur, en las que no se llega con el otro empujando. No está.

**Los puestos que no están en la ficha**: los helipuertos de Fuerteventura, del H1 al H8, el N5 de Los Rodeos y el LH01 de Gran Canaria.
Sus parejas están en la ficha, y no hacen nada mientras nadie aparque en ellos.

## Enmienda (03-12-2026, H146): el turbohélice del tráfico de La Palma, a sus puestos, y el coche del sígame, antes del que se le cruza

### El caso

Lo que dejaron escrito la H103 y la H106. El turbohélice del tráfico de La Palma salía por sus medios del 5 y del 16, que son de
retroceso, y allí el power-back se pide por escrito (AD 2-GCLA, casilla 20.1.3.1). Mandarlo a los suyos, el 12 y el 14, es una línea en
`suyosPorAla`, y las dos veces que se puso la tumbó `de-frente-en-la-calle`: en La Palma por la 36, el JAZ 110 vuelve al 11 y el coche
del sígame pasa a 15,4 m del ATR. Dándole al tráfico tu puesto, que la prueba no le daba y el juego sí, fallaba igual, y caía un caso de
Guaraní que pasaba.

### Lo que dice la traza

La vuelta de la prueba, copiada tal cual, con una línea por medio segundo: dónde está cada uno, por qué camino va y quién decide.

- **El ATR sale del 14, no del 12**, como se escribió en la H103 y la H106. El 14 no es incompatible con el 11 —solo con el 15 y el 16,
  y con el 12 si en el 12 hay un B757—, así que darle al tráfico tu puesto no podía cambiar nada.
- **No viene de frente.** Sale del 14 hacia el oeste por la calle de la plataforma y entra en la paralela hacia el sur, como tú, camino
  de la doble raya de la 36. Aparece a los 145 s; a los 155,5 s está a 82 m de ti y a 15,4 m del coche, que te lleva 69 por delante; a
  los 156,5 s, a 9,5 m del coche. A ti no se te acerca a menos de 78,9 m, con 54,6 de separación.
- **Quién decide.** `repartirLosTramos` solo reparte los tramos que se recorren de frente, y aquí vais los dos hacia el sur. `cedeA`
  mira tu avión y tu raya de los próximos cuatro segundos, veinte metros a 5 m/s, y el ATR la cruza a ochenta. Tu raya sí le ve:
  `hastaElDeDelante` te para detrás de él, a la separación y el hueco de la cola, 77 m, y el JAZ 110 frena de 5,1 a 1,8 m/s. **El coche
  no**: `paradaDelSigueme` solo le paraba antes del tramo de uno que viene de frente, y seguía setenta metros por delante de ti, siete
  antes de donde tu raya pasa junto al ATR.
- **Antes no pasaba** porque el ATR salía del 5, 450 m más al sur, por la plataforma de abajo: no se te acercaba a menos de 285 m.
- **Lo de Guaraní era la prueba.** Sin tu puesto, la avioneta EC-ABX salía por la 23 del tuyo, del que tiene tu plan, dos aviones en
  uno, y por eso rodaba por tu calle cuando se trazaba tu raya. Con tu puesto sale de otro, y por la 23 ya no se te cruza nadie.

Se probó también lo contrario, darle al tráfico tu raya hasta el coche en vez de solo cuatro segundos de ella. El ATR se paraba tarde,
con los puntos de tu raya creciéndole por delante, y quedaba dentro de lo que tu raya rodea: tú te parabas detrás de él y él te
esperaba, y en cuanto te parabas, que parado no reservas nada, pasaba por delante del coche parado a siete metros. Contando desde el
coche cuatro segundos más, La Palma salía bien, y en Tenerife Sur por la 25 aparecía lo mismo con un reactor. No es por ahí.

### Decisión

1. **El turbohélice del tráfico de La Palma, a los suyos** (`suyosPorAla`, la línea de la H103): sale del 12 o del 14 y llega a ellos.
   Es la regla que la avioneta y el bimotor llevan desde la H97, ya para todo el que no embarca por pasarela. Solo La Palma la usa: Los
   Rodeos tiene la aviación general en la ficha (H105) y va por la otra rama.
2. **El coche del sígame se para antes del de delante** (`paradaDelSigueme`, con `elDeDelanteEn`), a lo que se aparta un coche
   (`EL_COCHE_SE_APARTA`), igual que antes del tramo de otro. Un coche de verdad se para antes del avión que se le cruza, y el avión al
   que lleva, detrás de él. El juego y la prueba usan la misma cuenta.
3. **La prueba, con lo que el juego le da al tráfico**: tu puesto (`tuPuesto`) y por dónde dejas la pista (`saleDeLaPista`). En las
   192 vueltas del barrido de los campos no cambia nada más que La Palma.
4. **El que ya rueda por tu calle cuando se traza tu raya se mira en Guaraní por la 05**, con los dos reactores saliendo al tocar tú y a
   los 5, 10 y 15 s: pasa él con la barra roja, o espera fuera, y nadie se mete en nadie.

### Las mesas, antes (8da3186f) y después

| Mesa | Casos | Cambian | Lo que cambia | A peor |
|---|---|---|---|---|
| Puesto y metros de cada avión de quien juega y de cada tipo del tráfico, en los 19 campos, por las dos cabeceras, saliendo y llegando dejando de correr cada 150 m | 2.373 | 22 | todos del turbohélice de La Palma | ninguno |
| Incompatibles, en los ocho campos con ellos: cada tipo saliendo y llegando solo, y con uno en cada incompatible del suyo | 186 antes y 190 después; con uno ocupado, 66 y 70 | 16 | todos del turbohélice de La Palma | ninguno junto a uno incompatible, antes ni después |
| `puesto-de-salida-de-cada-campo.json` | 418 | 0 | | |
| Corre-todo, `CON_SALIDA=1 DA_VUELTA=1` | 3.660 | 50, iguales los otros 3.610 todo el registro | todos de La Palma | vueltas pedidas a ti, 8 y 8; ni idas al aire, ni permisos retirados ni tardíos, antes ni después |

El turbohélice de La Palma, lo que rueda hasta la doble raya al salir y del umbral al puesto al llegar:

| | Por la 36 | Por la 18 |
|---|---|---|
| Sale | del 5, 137 m; ahora del 12, 429 m | del 16, 240 m; ahora del 14, 248 m |
| Llega | al 16; ahora al 14, 8 m más | al 16 dejando de correr antes de los 1.200 m, al 8 o al 5 después; ahora al 14 o al 12, de 8 a 292 m más |

Con uno en un incompatible del suyo, va al otro de los suyos: con uno en el 11 o el 13, al 14; con uno en el 15 o el 16, al 12.

En el corre-todo, las ocho vueltas de La Palma no son las mismas: por la 36, con el JAZ 20, la semilla 11 tiene una que no tenía, en el
viento en cola, para que salga antes EC-DTU, el turbohélice que ahora rueda 429 m hasta su doble raya y no 137; y la 5 deja de tener la
suya. En la semilla 2 se te avisa una vez de que la pista está ocupada, y el permiso llega a 40 s del umbral y no a 44. Lo que esperas
tú en la doble raya para salir, sumado en las sesenta de La Palma, baja de 4.893 a 4.746 s.

### Lo medido

- **Pruebas.** En `de-frente-en-la-calle.test.ts`, La Palma por la 36 con el JAZ 110 y el turbohélice saliendo del 14 por delante del
  coche: falla sin la línea (no se cruzan, 444,7 m) y sin la parada del coche (el coche, a 15,4 m). Y Guaraní por la 05, ya contado. En
  `flecos-de-las-plataformas.test.ts`, el turbohélice de La Palma con la avioneta y el bimotor, saliendo y llegando a los suyos y, con los
  dos cogidos, a otro: falla sin la línea.
- **El barrido de `de-frente-en-la-calle`**, con node, antes y después: 192 vueltas, ninguna mal en las dos; cambia lo más cerca que
  pasa el tráfico en cinco de La Palma, y nada más.
- **Vitest entero**, una vez y en `--pool=threads`, con todo lo de esta enmienda: 629 ficheros, 12.499 en verde, 32 saltadas y 2
  pendientes, una la de Guaraní de «Lo que queda».
- **Navegador**, con la Intel (ANGLE, Mesa Intel Iris Xe), en La Palma con quien juega en el JAZ 90: el turbohélice del tráfico aparece
  en el 12 y sale de él por sus medios; dos fotos, de cerca y desde encima, con el otro turbohélice rodando ya hacia la 36.

### Lo que queda

**La avioneta y el bimotor que pasan por tu calle hasta su doble raya, en tu salida.** En Guaraní por la 05, saliendo al tocar tú, en la
prueba (EC-ABX y EC-ACX) y con tu puesto y tu salida como los da el juego: se les da la calle para pasar, que ya rodaban por ella al
trazarse tu raya, pero su doble raya está en tu salida. Llegan, se paran a 39,6 m de ti y de frente; tú, detrás, sin dejar la pista, y
él sin pista para despegar. No recula, que hacia atrás su camino es tu raya entera (`reculaHasta`), y la red de los atascos lo retira a
los 88 s. Pasa igual antes y después de esta enmienda, y va en la prueba como pendiente (`it.todo`). Lo de verdad es que la torre no le
deje rodar hacia una doble raya de tu salida mientras aterrizas, que es lo que hace `quienDejaLaPistaPorSuRaya`; por qué aquí le deja,
y si en el juego pasa, está sin mirar. **Hecho en la H147**: era la torre, que en el primer paso en el suelo miraba tu raya
provisional y soltaba al que tenía en su puesto por la salida prevista; preguntándole como la frecuencia, pasa igual. Ver la
enmienda H147 del ADR 0029.

## Enmienda (03-12-2026, H148): quien juega no entra en su puesto mientras empujan al de al lado

### El caso

Lo que dejaron escrito la H103 y la H106. En Tenerife Sur hay tres parejas de puestos que se pueden ocupar a la vez pero en
las que no se maniobra a la vez: «Simultaneous arrival/departure manoeuvres from adjacent stands J1 and G2, G9 and G10 and G10
and H37 are incompatible» (AD 2-GCTS, casilla 20.3.2.1). El tráfico que llega a uno de ellos con el de al lado empujado espera
en la calle desde la H98. Quien juega no: lo que barre el empuje no llega a su raya, así que la raya no se cortaba, el coche del
sígame no se paraba y el señalero le metía en su puesto con el tractor empujando al lado.

### Si pasa en el juego

- **El puesto que te da el plan.** Con pasarela, como pone el juego a los reactores de quien juega (`deContacto`), el JAZ 90
  vuelve por la 07 al G10 y por la 25 al J1 si deja la pista antes de los 1.600 m, y al G10 si después. El JAZ 110 y el JAZ 120,
  al J8 o al J1; el JAZ 50 y el JAZ 60, sin pasarela, a los E. El G10 es pareja del G9 y del H37, y el J1, del G2.
- **De dónde sale el reactor del tráfico.** No coge tu puesto (`tuPuesto`), y coge el de al lado: con el tuyo en el G10, sale
  del G9; con el tuyo en el J1, del G2. La H106 no lo impide, que `incompatiblesCon` solo mira la tabla y la casilla deja
  ocuparlos a la vez.
- **La vuelta de `de-frente-en-la-calle.test.ts`**, con pasarela, con los tres reactores, por las dos cabeceras, con cuatro
  matrículas y saliendo el otro de 30 s antes a 150 s después de dejar tú la pista, cada 10 s: 456 vueltas. Por la 25, con el
  JAZ 90 al J1, empujan al del G2 mientras vuelves en 48, y en 30 entras en los últimos 150 m con el empuje en marcha: hasta
  74 m de tu puesto con el otro saliendo a los 40 s, y desde los 50 s hasta el puesto mismo. Por la 07 no coincide en ninguna.
- **La prueba no lo veía** porque su vuelta no pone `deContacto`: su JAZ 90 volvía a los E, lejos de las parejas.

### Decisión

1. **Quien juega espera como el tráfico** (`antesDeEntrar` en `plan-de-vuelo.ts`, desde `paradasPorElTramo`): con uno empujado
   en un puesto en el que no se maniobra a la vez que en el tuyo (`nuncaALaVezCon`: las parejas de la casilla y las de la tabla,
   H106), la raya se corta, la barra roja se pone delante del morro y el coche del sígame se para. Si al empezar el empuje ya
   habías pasado de donde te pararías, entras. Se decide una vez por empuje, para que pasarse un metro de la parada no te meta.
   La red es la del tráfico, `ESPERA_AL_DE_AL_LADO`, tres minutos.
2. **El coche, a los 150 m de tu puesto, y tú detrás.** El coche espera en la boca de los metros de entrar
   (`ENTRANDO_EN_SU_PUESTO`), y tú detrás, con la barra roja delante del morro a lo que se aparta un coche
   (`EL_COCHE_SE_APARTA`) del coche.
   Con la parada del avión a los 150 m y el coche donde te lleva siempre, setenta metros por delante en la prueba, el coche
   quedaba en el camino del que sacaron: en 33 de las 76 vueltas del JAZ 90 por la 25, a 18,7 m de él. Con el coche delante de
   la barra y el avión a los 150 m, igual, a 18,9 m.
3. **Y hasta que el que sacaron se aleja de su puesto lo mismo** (`salioDe` y `saliendo` en `trafico.ts`). Su maniobra no acaba
   con el saludo: arranca a rodar desde donde le dejó el tractor, que es la calle de delante de los dos puestos. Esperando solo
   al empuje, en 18 de las 456 vueltas echabas a andar con él ahí, os quedabais mirándoos a cuarenta metros, él cediéndote a ti
   y tú detrás de él, hasta que la red de los atascos lo quitaba.
4. **Lo que se dice es lo que ya estaba grabado**: se le da paso (`dandoPasoA`), así que en los peldaños de abajo la instructora
   dice «Paramos acá: a ese avión lo saca un tractor para atrás, y su luz roja avisa que arranca los motores. Esperamos a que lo
   suelten» (`vuelo.dasPasoEmpujado`), y de Taguató para arriba la torre, «give way to departing traffic», escrito en la tira y
   con voz solo con su toma, como con cualquier empuje. Ya suelto, no hay frase que sea verdad, y no se dice nada: lo cuentan la
   raya cortada y la barra. No hay frase nueva.
5. **Cómo llega al plan**: el empuje que da `tramosQueTienen` lleva los puestos en los que no se entra mientras dura
   (`noALaVez`), y el que ya suelto sale de su puesto va en la misma lista marcado `saliendo`, sin barrer nada. Así no hay nada
   nuevo que enchufar en `game.ts` ni en las pruebas que montan el plan con el tráfico. `ENTRANDO_EN_SU_PUESTO`, `EN_ESE_PUESTO`
   y `ESPERA_AL_DE_AL_LADO` pasan a `puestos-del-aip.ts`, porque el plan no puede importar el tráfico sin cerrar un ciclo.

### Las mesas, antes (43de3ea7) y después

| Mesa | Vueltas | Cambian | Lo que cambia | A peor |
|---|---|---|---|---|
| Vuelta al puesto en Tenerife Sur con pasarela: tres reactores, dos cabeceras, cuatro matrículas, 19 salidas | 456 | 48 | todas del JAZ 90 por la 25 con el del G2 empujado; entrar con el empuje en marcha, de 30 a 0; el coche dentro del que sale, de 3 a 0 | ninguna |
| Barrido de `de-frente-en-la-calle`, sin pasarela, como la prueba: cada campo, dos cabeceras, seis salidas | 192 | 0 | | |
| El mismo barrido con pasarela, como el juego | 192 | 0 | | |

Con el otro saliendo a los 40 s de dejar tú la pista, la vuelta es así: el empuje del G2 empieza cuando te quedan 897 m de
raya; te paras con 190 m, la barra delante y el coche a 150; el tractor suelta al reactor a los 216 s, que rueda hacia el este
por la calle de delante, y cuando se ha alejado ciento cincuenta metros del G2 entras en el J1.

### Lo medido

- **Pruebas.** En `de-frente-en-la-calle.test.ts`, Tenerife Sur por la 25 con el JAZ 90 a pasarela y el reactor saliendo del
  G2 a los 30, 40, 50, 70 y 100 s de dejar tú la pista: no entras en los últimos 150 m mientras le empujan, ni el coche, se ve
  la barra roja y se le da paso; y luego nadie dentro de nadie, nadie retirado, y llegas. Fallan las cinco sin la parada (llegas a
  139,7, 74 y 10,1 m de tu puesto con el empuje en marcha, sin barra) y las cinco sin seguir esperando al que sale (el coche, dentro de él a 18,4
  y 18,8 m). La vuelta de la prueba lleva ahora `aPasarela`, para poder ponerla como la pone el juego.
- **Las pruebas de lo que se toca**, sin cambiar sus umbrales: `de-frente-en-la-calle`, `flecos-de-las-plataformas`,
  `empuja-con-quien-juega-en-su-puesto`, `parar-en-el-puesto`, `la-luz-que-no-sale`, `incompatibles-de-la-pdc`,
  `trafico-empujado`, `recula-de-frente`, `la-torre-no-deja-rodar` y `trafico-frente-a-ti`: diez ficheros, 168 en verde.
- **Vitest entero**, una vez y en `--pool=threads`, con el código de esta enmienda: 629 ficheros, 12.505 en verde, 32 saltadas
  y una pendiente.
- **Navegador, no.** Ningún banco tiene palanca para que el tráfico empuje del G2 justo mientras vuelves al J1:
  `OGA_FILA_DE_SALIDA` saca a rodar a uno al empezar o al cruzar a la final del destino, y para entonces el empuje, que dura
  minuto y medio, ya ha acabado. Hacerla pasaba de media hora.

### Lo que queda

**El tráfico que llega espera solo al empuje** (H98, `antesDelDeAlLado`), no a que el que sacaron se aleje de su puesto. Entre
dos del tráfico lo reparte `repartirLosTramos`, y no se ha medido si se quedan mirándose como os quedabais tú y él. **Hecho en
la H156**, por las dos cabeceras; por la 25, no empujando con uno que viene al de al lado por la calle por la que se sale. Se
quedaban mirándose: 176 s, hasta la red.

**El banco**: un vuelo entero que vuelva al J1 por la 25 con el reactor del tráfico empujado del G2 al dejar tú la pista. Pide
que `verificar-vuelo-entero.mjs` saque a rodar a uno al dejar la pista, y no al cruzar a la final. **Visto en la H152**
(`OGA_TRAFICO_EN_PUESTO=reactor@G2 OGA_TRAFICO_SALE=40`): la raya cortada al empezar el empuje, parado a 190 m con la barra
roja y el coche a los 150 m, y dentro cuando el que sacaron se ha alejado. Ver la H152 del ADR 0027.

## Enmienda (03-12-2026, H149): la vuelta pintada del AG1 de Los Rodeos

### El caso

Lo que dejó escrito la H105. La raya del AG1 pintada en la losa da una vuelta alrededor de la parada y deja el avión mirando a
la salida, y el juego la llevaba por el camino corto: veinte metros rectos de la boca de la Y a la parada. Quien llegaba aparcaba
con el morro al 342, hacia el noroeste, y al volver a salir daba media vuelta en el puesto. Al arrancar en él, el avión miraba
al 171, que es hacia donde ya ha torcido, y no como lo deja la raya. Y lo que se pintaba en la losa era esa raya corta, que en la
foto no está.

### Lo pintado, en la foto

La ortofoto PNOA de máxima actualidad del IGN (CC BY 4.0), en teselas de zoom 20, a 13 cm por píxel, bajadas el 03-12-2026 y
puestas en los metros de la ficha; con AD 2-GCXO PDC 1.1 (WEF 29-OCT-26), que dibuja la APN GA 1 y no sus rayas. Lo que se
cuenta son las rayas blancas de guiado; las anchas de color rosa apagado son otras líneas de la losa.

- **El AG1.** De la boca de la Y la raya sube al norte y tuerce a la izquierda, sigue recta veinte metros al rumbo 291, tuerce
  a la derecha en una esquina y da una vuelta entera en el sentido de las agujas del reloj: un círculo de centro (−1212,2,
  656,6) y 7,9 m de radio, ajustado a diez puntos de la foto, el que más a 0,21 m. Baja por el este hasta otra esquina y acaba
  con 5,7 m rectos al rumbo 115 en la marca de parada, a 0,3 m del punto publicado. De ahí no sale ninguna raya: la Y queda
  por delante y a la derecha, al 162.
- **El AG2 y el AG3** acaban en la parada con el avión mirando hacia dentro, al 134 y al 224, como los deja la ficha; en el
  AG3 hay en la foto un bimotor parado así. Sus vueltas son de salir: la del AG2 sigue recta cinco metros más allá de la
  parada, da la vuelta a la izquierda y acaba en una flecha al noroeste; la del AG3 sale de debajo del morro, da la vuelta a
  la derecha y acaba en una flecha al noreste. Las dos vuelven a la raya de entrada, hacia la Y.

### Decisión

1. **La raya del AG1, la pintada** (`GENERAL_DE_LA_CARTA` en `scripts/puestos-del-aip.mjs`): la vuelta, con un punto cada
   quince grados, y la parada en su punto publicado. Lleva `daLaVuelta`. Receta, la de la H105: `node scripts/puestos-del-aip.mjs
   juntar GCXO`, que sale igual se junte las veces que se junte; solo cambian la raya del AG1 y su copia como raya de la Y.
2. **Se entra por ella**, sin tocar el buscador: la raya es calle desde la H105, y la ruta de llegada va por donde va la raya.
3. **Y se pinta y se rueda tal cual** (`talCual` en la ficha, `porSuVuelta` en el plan). El quitatemblores deja pasar dos metros
   y medio y se comía la esquina de la parada, y el redondeo de las curvas, de dieciocho metros, cerraba la vuelta: se aparcaba
   al 132. Ahora la raya de la losa y la raya verde son la de la foto, y se aparca al 115.
4. **Se sale hacia delante** (`saleDeSuVuelta` en `puestos-del-aip.ts`): por la recta que va de la parada a donde empieza su
   raya, que es la boca de la Y, y de ahí por la Y. Lo usan el plan de quien juega, al salir y al recalcular hasta la boca, y
   el tráfico. Por la raya del revés se volvía a dar la vuelta entera hacia atrás.
5. **Al arrancar en él, el avión mira como lo deja la raya** (`rumboEnSuVuelta`, desde `rumboDeSalida` en `game.ts`): al 115, y
   tuerce 49 grados a la derecha para ir a la boca.
6. **El AG2 y el AG3, como estaban.** Su raya de llegada es la pintada y aparcan como en la foto. Lo que no hacen es salir por su
   vuelta: ver «Lo que queda».
7. **Y el tráfico que espera en el AG1 para salir, también como lo deja la raya** (`arrancandoComoSuRaya` en
   `suelo-del-trafico.ts`, con `rumboDeSuVuelta`, el mismo dato que el de quien juega). El tráfico mira hacia donde rueda
   (`porElCamino` en `trafico.ts`), y su camino salía de la parada en recta a la boca: esperaba al 164. Ahora sale al 115 y
   tuerce doce grados cada metro y medio hasta encarar la recta. El que llega ya se quedaba al 115, que es el último tramo de la
   vuelta. Los demás puestos, igual.

### Antes y después

| | Antes | Después |
|---|---|---|
| Raya de llegada al AG1, de la boca de la Y a la parada | 20 m rectos | 69 m, con la vuelta |
| Rumbo al parar en el AG1 | 342 | 115 |
| Rumbo al arrancar en el AG1 | 171 por la 12 y 170 por la 30 | 115 |
| Salida desde donde paró | media vuelta en el puesto | 49 grados a la derecha, hacia la Y |
| Lo que se pinta en la losa del AG1 | la raya corta, que no está en la foto | la vuelta |
| Avioneta y bimotor del tráfico, al llegar | al AG1 | al AG2, que es al que menos se rueda; con el AG2 cogido, al AG1 por la vuelta, parando al 115 |
| Avioneta y bimotor del tráfico, saliendo del AG1 | esperando al 164, por la raya corta del revés | esperando al 115, y torciendo a la recta a la boca |

Con el JAZ 20 por las dos cabeceras, y con las mismas cuentas de `parar-en-el-puesto`: la rueda de morro para a 0,0 m del punto.

### Lo medido

- **Pruebas nuevas**, cuatro, en `aviacion-general-de-los-rodeos.test.ts`: la raya del AG1 es la de la foto, con la vuelta,
  `daLaVuelta` y `talCual`, y la del AG2 y la del AG3 no la llevan; quien juega llega por la vuelta, por arriba de ella y por la
  esquina de la parada, para al 115 y sale de donde paró hacia delante, por las dos cabeceras; al arrancar en el AG1 mira al 115 y
  sale hacia delante, con las tres avionetas; y el tráfico sale del AG1 hacia delante y, con el AG2 cogido, llega a él por la
  vuelta y para al 115. Fallan las cuatro sin el arreglo: la raya acababa a 136 grados del 115, y se paraba al 342. Y con la raya
  nueva sin `porSuVuelta`, se paraba al 132.
- **El tráfico aparcado en el AG1**, en `aviacion-general-de-los-rodeos.test.ts`, con el AG2 y el AG3 cogidos, la avioneta y el
  bimotor por las dos cabeceras: el que espera para salir, al 164 antes y al 115 después, y el que llega se queda al 115 antes y
  después. Falla sin el arreglo.
- **`raya-sin-temblor`**: lo de no acortar las calles deja fuera la que se pinta tal cual, que no pasa por el quitatemblores. Con
  él, la del AG1 salía 2,6 m más corta, de 69,4 a 66,8. Sus umbrales, iguales.
- **Las de los puestos y las del rodaje de Los Rodeos**, sin tocar sus umbrales: `aviacion-general-de-los-rodeos`,
  `puestos-del-aip`, `puestos-en-el-pavimento`, `puesto-de-salida-de-cada-campo`, `flecos-de-las-plataformas`,
  `parar-en-el-puesto`, `remolque-en-cada-campo`, `salida-autonoma-de-los-rodeos`, `lineas-de-entrada`, `primera-puerta`,
  `trafico-en-tu-calle`, `empuja-con-quien-juega-en-su-puesto`, `salida-hacia-delante`, `raya-sin-temblor`, `vuelta-a-la-raya`,
  `rodar-por-el-asfalto`, `de-frente-en-la-calle`, `empuje-sobre-pavimento`, `marcas`, `aerodrome` y `salida-del-trafico`: 21
  ficheros, 461 en verde y una saltada. `puesto-de-salida-de-cada-campo.json` no cambia: la salida del AG1 mide lo mismo.
- **Vitest entero**, una vez y en `--pool=threads`, con el código de esta enmienda: 629 ficheros, 12.509 en verde, 32 saltadas
  y una pendiente. Son las cuatro nuevas más que en la H148.
- **Navegador**, con la Intel (ANGLE, Mesa Intel Iris Xe): `OGA_PUERTO=5693 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs
  tenerife-norte guyrami 3 jaz-20`, 63 de 63 comprobaciones y 4 sin medir. Del AG1 a la doble raya de la E2, 192 m trazados y
  183 rodados en 44 s, como en la H105; despega por la 12, vuelve por la vuelta y se apaga en el AG1 a 0 m de su sitio, con el
  señalero delante. Y desde encima, con la cámara sobre el AG1 al arrancar: el avión parado al final de la vuelta pintada, al
  115, y la raya verde hacia delante y a la derecha, a la boca de la Y; y colocado a 6 y a 14 m de esa raya, ya al 162.

### Lo que queda

**La salida del AG2 y del AG3 por su vuelta.** Pide sus vueltas en la ficha como rayas de salida, como las de paso de Tenerife
Sur (H97), y que el plan y el tráfico salgan por ellas hacia delante. Hoy salen de esos dos por su raya del revés, dando la
vuelta en el puesto. A ellos va el tráfico, y no quien juega: el AG3, la avioneta y el bimotor del tráfico al salir por la 30, y
el AG2, al llegar. **Hecho en la H150.**

## Enmienda (03-12-2026, H150): la salida del AG2 y del AG3 de Los Rodeos, por su vuelta pintada

### El caso

Lo que dejó escrito la H149. El AG2 y el AG3 se aparcan mirando hacia dentro de la losa, al 134 y al 224, y su salida está pintada:
hacia delante, una vuelta entera y una flecha. El juego no la tenía, y de los dos se salía por la raya de llegada del revés. El
tráfico que esperaba en el AG2 miraba al 314 y en el AG3 al 044, media vuelta justa respecto a como aparca, y se iba por donde había
entrado. Quien juega no sale de ninguno de los dos, pero puesto en ellos hacía lo mismo.

### Lo pintado, en la foto

Las mismas teselas de la H149, la ortofoto PNOA de máxima actualidad del IGN (CC BY 4.0) a zoom 20, 13 cm por píxel, en los metros
de la ficha; no se bajó nada. La raya se lee por perfiles: en cada rumbo desde un centro, o cada tres metros de través, el punto donde
la raya es más blanca. A los de cada vuelta se ajusta un círculo por mínimos cuadrados. Lo tapado por el bimotor del AG3 y las otras
rayas de la losa se quitan.

| | AG2 | AG3 |
|---|---|---|
| Aparca al | 134 | 224 |
| Sale de la parada | recta al 136, 4,5 m | de debajo del morro al 252, 3,8 m |
| La vuelta | a la izquierda, centro (−1158,08, 623,34) | a la derecha, centro (−1132,98, 614,63) |
| Radio, puntos de la foto y el peor | 7,80 m, 13, a 0,19 m | 7,46 m, 16, a 0,12 m |
| La flecha | al 315, 9,6 m, punta en (−1166,6, 637,6) | al 046, 7,1 m, punta en (−1125,9, 626,8) |
| Lo pintado, de la parada a la punta | 37,7 m | 33,9 m |
| Siguiendo la flecha, la raya del AG3 | a 12,2 m, en (−1175,3, 646,18) | a 7,65 m, en (−1120,4, 632,1) |
| Esquinas | 54 grados al dejar la recta, 53 al tomar la flecha | 28 al salir, 45 al entrar en el círculo, 51 al tomar la flecha |

Las dos flechas vuelven a la raya de entrada del AG3, la que sigue hasta la boca de la Y: la del AG2 corre paralela a la suya, ocho
metros más al noreste, y no la vuelve a tocar. De la flecha a la raya no hay pintura. La H149 daba a la del AG2 unos 5,5 m de radio,
a ojo; medida son 7,8.

**Y la raya de entrada del AG3 no era la de la foto en su curva.** Seguida cada tres metros, va al metro de la pintada, como dijo la
H105, salvo donde tuerce hacia el puesto: la ficha la cortaba en recta, de (−1127, 634) a (−1120, 627), hasta 3,3 m por dentro. Y
ahí es donde vuelve la flecha del AG3: con la de la ficha, a 4,3 m de la punta y tres metros dentro de la pintura.

**Caben.** La raya la sigue la rueda de morro. Lo más cerrado que da a la rueda de morro el bimotor del tráfico, un Baron 58, son
4,72 m (su POH, H145); la avioneta, una C172S, unos 3,3 (de los 8,37 m del punto de giro a la punta del ala, H144, con su semiala y
su batalla). Las dos vueltas son más abiertas. Con el criterio de aquellas dos enmiendas, el ancho que barren las alas siguiendo la
vuelta con la rueda de morro es de 25 a 26 m, más que los 16,7 y 19,2 que piden. Las esquinas son como las dos del AG1 (69 y 52
grados): cortándolas con los 4,72 m del Baron, la rueda de morro se aparta de la de 54 grados 0,58 m. Todo cae en la losa.

### Decisión

1. **La vuelta de cada uno, en la ficha** (`vueltaDeSalida` en `GENERAL_DE_LA_CARTA`, `scripts/puestos-del-aip.mjs`): lo pintado,
   de la parada a la punta de la flecha (`raya`), y dónde se vuelve a la raya de entrada (`vuelveA`). Receta, la de la H105:
   `node scripts/puestos-del-aip.mjs juntar GCXO`, que sale igual se junte las veces que se junte.
2. **La curva de la raya del AG3, la de la foto**, con ocho puntos en vez de dos rectas. Cambia la raya de entrada del AG3 y su
   copia como raya de la Y, y nada más.
3. **La vuelta no es calle del grafo.** Metida como raya de la Y, la punta de la flecha, a menos de los doce metros de soldadura de
   la raya del AG3, la torcía hasta ella, y desde la parada el buscador volvía por la raya de entrada, que es más corta. Va en el
   puesto, y la ruta de salida es la vuelta tal cual y, desde `vuelveA`, lo que da el buscador hacia el principio de la raya de
   entrada, sin dar la vuelta (`vueltaDeSalida` en `puestos-del-aip.ts`, `precedidaDe` en `rodaje.ts`). Lo pintado se rueda y se
   pinta sin alisar, como la vuelta del AG1.
4. **Lo usan el plan de quien juega y el tráfico**, con el mismo dato: `porSuVueltaDeSalida` en `plan-de-vuelo.ts`, al salir y al
   recalcular, que sigue por lo que queda de la vuelta si va por ella; y `porLasDeSalir` en `suelo-del-trafico.ts`.
5. **Al arrancar, mirando como aparca** (`rumboDeSuVuelta`, también para estos): al 134 y al 224. En el AG3 la raya sale de debajo
   del morro a cuatro metros, demasiado cerca para torcer cada metro y medio, y el que espera anda medio metro como aparca antes de
   encararla (`arrancandoComoSuRaya`).
6. **Y se pinta en la losa** (`rodadura` en `aerodrome.ts`), de la parada a la flecha.
7. **La Y, con lo suyo de la casilla 20.1.4** (`restriccionesDeRodaje`): 26 m de envergadura hasta el AG1 y 17 m en el resto, que
   son la raya del AG2 y la del AG3. No cambia ninguna ruta: a la GA 1 solo van avionetas, y la calle es de plataforma.

### Antes y después

| | Antes | Después |
|---|---|---|
| Tráfico esperando en el AG2 | al 314, media vuelta respecto a como aparca | al 134 |
| Tráfico esperando en el AG3 | al 044, media vuelta | al 224 |
| Por dónde sale del AG2 | su raya de llegada del revés | la vuelta, 50 m hasta la raya del AG3, y por ella a la Y |
| Por dónde sale del AG3 | su raya de llegada del revés, 105 m | la vuelta, 42 m hasta su raya, y por ella a la Y |
| Quien juega puesto en ellos | al revés de como aparca, y por la raya del revés | como aparca, y por la vuelta |
| La curva de la raya del AG3 | hasta 3,3 m por dentro de la pintada | la pintada |
| Lo pintado en la losa | la raya de entrada | y la vuelta de salida |
| La Y en `restriccionesDeRodaje` | no estaba | 26 m hasta el AG1, 17 m en el resto |

### Lo medido

- **Pruebas nuevas**, cuatro, en `aviacion-general-de-los-rodeos.test.ts`: la ficha trae las dos vueltas, con el círculo de la
  foto, más abiertas que lo que da el Baron, volviendo a la raya del AG3 por donde apunta la flecha y sobre la losa, y la curva de
  esa raya pasa a menos de medio metro de tres puntos de la pintada; el tráfico, la avioneta y el bimotor por las dos cabeceras,
  sale de cada uno mirando como aparca, pasa a menos de medio metro de la vuelta, de la flecha y de `vuelveA` y llega a la boca de
  la Y sin pisar fuera y sin pasar por su raya de llegada; quien juega, puesto en ellos, mira como aparca, su ruta empieza por lo
  pintado, exacto, y recalculando desde media vuelta sigue por ella; y la Y encarece la raya del AG2 y la del AG3 a un avión de
  18 m y no la del AG1, y toda ella a uno de 27. Sin el código fallan la del tráfico (esperaba al 314, a 180 grados de como
  aparca) y la de quien juega (arrancaba mirando a su primer paso); con la curva de antes, la de la ficha, a 3,27 m de la
  pintada; y sin la restricción, la de la Y.
- **Las de los puestos y las del rodaje de Los Rodeos**, sin tocar sus umbrales y con todo esto: `aviacion-general-de-los-rodeos`,
  `puestos-del-aip`, `puestos-en-el-pavimento`, `puesto-de-salida-de-cada-campo`, `flecos-de-las-plataformas`,
  `parar-en-el-puesto`, `remolque-en-cada-campo`, `salida-autonoma-de-los-rodeos`, `lineas-de-entrada`, `primera-puerta`,
  `trafico-en-tu-calle`, `empuja-con-quien-juega-en-su-puesto`, `salida-hacia-delante`, `raya-sin-temblor`, `vuelta-a-la-raya`,
  `rodar-por-el-asfalto`, `de-frente-en-la-calle`, `empuje-sobre-pavimento`, `marcas`, `aerodrome` y `salida-del-trafico`: 21
  ficheros, 470 en verde y una saltada. `puesto-de-salida-de-cada-campo.json` no cambia: quien juega no sale del AG2 ni del AG3.
- **Vitest entero**, una vez y en `--pool=threads`, con el código de esta enmienda: 629 ficheros, 12.514 en verde, 32
  saltadas y una pendiente.
- **Navegador**, con la Intel (ANGLE, Mesa Intel Iris Xe). `OGA_PUERTO=5693 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs
  tenerife-norte guyrami 3 jaz-20`, con el código sin la curva del AG3, que no está en su camino: 63 de 63 comprobaciones y 4 sin
  medir; del AG1 a la doble raya, 192 m trazados y 183 rodados en 44 s, como en la H149. Y desde encima de la GA 1, con el JAZ 20
  puesto a mano en el AG3 y en el AG2 (`?puesto=`): parado al 224 y al 134, la raya verde por la vuelta pintada, la flecha, la raya
  del AG3 y la boca; y colocado a 8, 20 y 34 m de su salida, la raya recalculada sigue por lo que queda de la vuelta. La vuelta de
  cada uno se ve pintada en la losa.
- **El tráfico saliendo del AG3 en el navegador, no.** Pide el AG1 y el AG2 cogidos y una avioneta o un bimotor del tráfico que
  salga al empezar, y ningún banco tiene palanca para eso; montarla pasaba de media hora. Se ha visto en las pruebas.

### Lo que queda

**El tráfico en la GA 1, en el navegador**, el de la H105: ahora también saliendo del AG2 y del AG3 por su vuelta. Pide una palanca
del banco que siente a uno del tráfico en un puesto concreto para salir. **Visto en la H152**, con la palanca, y arreglado lo que
se vio: el que espera para salir tenía la rueda de morro seis metros más allá de la parada.

## Enmienda (03-12-2026, H152): el tráfico de la GA 1 de Los Rodeos, en el navegador, y el que espera para salir, con la rueda de morro en la parada

### El caso

Lo que dejaron escrito la H105, la H149 y la H150: la avioneta y el bimotor del tráfico saliendo de la GA 1 y llegando al AG1
se habían visto en planta y en las pruebas, no en el juego, porque ningún banco sabía sentar a uno del tráfico en un puesto
concreto. La palanca es la de la H152 del ADR 0027 (`sentarTrafico`, `sacarDelPuesto` y `traerAlPuesto` en las sondas), y con
ella se miró, con la Intel, desde encima de la GA 1 y desde la cabina, con `scripts/ver-trafico-en-su-puesto.mjs`.

### Lo que se vio

**En Los Rodeos no vuela el bimotor.** `OPERAN` da a GCXO turbohélice, reactor y avioneta; el bimotor de la H105, la H149 y la
H150 está en las pruebas, que lo montan a mano, y en el juego no sale. Se miró la avioneta.

**El que espera para salir del AG1, el AG2 y el AG3 tenía la rueda de morro seis metros más allá de la parada**, y miraba
al 139, al 137 y al 255 en vez de al 115, al 134 y al 224. Sale hacia delante sin dar la vuelta, y `desdeLaRueda`
(`suelo-del-trafico.ts`) le quitaba los 3,2 m de la rueda de morro por delante, como al que ha dado la vuelta en el puesto y
tiene el punto detrás. Las pruebas de la H149 y la H150 no lo veían porque miran el camino sin la rueda de morro.

### Decisión

1. **El que sale hacia delante sin dar la vuelta** (el puesto tiene `rumboDeSuVuelta`: el AG1, el AG2 y el AG3) empieza con el
   centro detrás de la parada, mirando como aparca, y la rueda de morro en ella (`detrasDeLaRueda`); la espera, el eje y el
   remonte se cuentan con esos metros más.
2. **Y su puesto se cuenta por delante** (`comoAparca` en la salida y en `enTierra`, `puestoDe` en `trafico.ts`): era la rueda
   de morro de un avión que ha dado la vuelta, seis metros por detrás de la de verdad.

### Antes y después, en el navegador

| Puesto | Espera al, antes | Rueda de morro a la parada, antes | Espera al, después | Rueda de morro a la parada, después |
|---|---|---|---|---|
| AG1 | 139 | 6,3 m | 115 | 0,00 m |
| AG2 | 137 | 6,4 m | 134 | 0,00 m |
| AG3 | 255 | 6,3 m | 224 | 0,00 m |

### Lo que se ve, frente a lo que dicen la H105, la H149 y la H150

Con la Intel, desde encima de la GA 1 y desde la cabina de quien juega (en el AG3 para el AG1, y en el AG1 para el AG2 y el AG3),
con el JAZ 20 y la avioneta del tráfico, después del arreglo, con su traza cada cuarto de segundo.

| Caso | Lo que dice su enmienda | Lo que se ve |
|---|---|---|
| Sale del AG1 | H149: espera al 115 y tuerce a la recta a la boca de la Y | Al 115, con la rueda de morro en la parada; tuerce y pasa a 0,3 m de la boca |
| Sale del AG2 | H150: espera al 134, recta, vuelta a la izquierda, flecha al 315 y por la raya del AG3 | Al 134, por la vuelta y la flecha: el centro, a menos de 0,7 m de lo pintado, y a 1,5 m en la esquina de la flecha |
| Sale del AG3 | H150: espera al 224, vuelta a la derecha, flecha al 046 y por su raya | Al 224, por la vuelta, la flecha y `vuelveA`: el centro, a menos de 0,3 m, y a 1,7 m en la esquina de la flecha |
| Llega al AG1 por la 12, con otra sentada antes en el AG2 | H149: por la vuelta, parando al 115 | Por la vuelta; la rueda de morro, a 0,00 m del punto, al 115; de la raya, como mucho a 0,6 m |
| Llega al AG1 por la 30 | lo mismo | Lo mismo: 0,00 m, al 115, a 0,6 m de la raya |

La esquina de la flecha (53 y 51 grados, H150) el dibujo la redondea en metro y medio. No era el dibujo: era el centro el que
iba por la raya, y no la rueda de morro (H155). Las fotos desde la cabina no
enseñan la salida: quien juega aparca mirando hacia dentro de la losa, de espaldas a ella.

### Lo medido

- **Prueba nueva**, en `trafico-del-banco.test.ts`: la avioneta y el bimotor que esperan para salir del AG1, el AG2 y el AG3
  miran como aparcan, a menos de tres grados, y tienen la rueda de morro y su puesto a menos de medio metro de la parada. Falla
  sin el arreglo, en una copia del árbol sin él: «AG1 avioneta: al 139», a 23,8 grados.
- **Las de los puestos y las del rodaje de Los Rodeos**, las 21 de la H150, con las del empuje y del tráfico en tierra
  (`trafico-empujado`, `la-luz-que-no-sale`, `incompatibles-de-la-pdc`, `recula-de-frente`, `la-torre-no-deja-rodar`,
  `trafico-frente-a-ti`) y las de la palanca: 29 ficheros, 621 en verde y una saltada, sin tocar sus umbrales.
- **El vitest entero no cupo**: ver la H152 del ADR 0027.
- **Navegador**: ver arriba y la H152 del ADR 0027.

### Lo que queda

**El bimotor en Los Rodeos**: no vuela allí (`OPERAN`); la avioneta sí, y es la que se ha visto.

Lo que quedaba de la avioneta del AG2 y del AG3, que con quien juega aparcado en el AG1 se paraba antes de la boca de la Y
cediéndole el paso y se retiraba, y del retenido en su puesto cerca de tu raya, que se retiraba a los treinta segundos, se
arregló en esta misma tanda: ver «Los dos flecos» en la H152 del ADR 0027.

## Enmienda (04-12-2026, H153): la GA 2 de Los Rodeos, con el remolque hasta el eje de la W

### El caso

Lo que dejó escrito la H105. La GA 2, del AG4 al AG7, está en la ficha desde entonces y no iba nadie: el AIP manda salir de ella
«by towing to the centre line of TWY W» (AD 2-GCXO, casilla 20.1.2 J), y el juego no remolcaba avionetas. Del AG4 al AG7 el mayor
avión es un PA34, de 11,85 m, y la W no deja pasar hacia ellos de 12 m (20.1.4): caben el JAZ 20, de 11, y el JAZ 40, de 11,9; el
JAZ 25, de 12,5, no.

### Lo pintado, en la foto

La ortofoto PNOA de máxima actualidad del IGN (CC BY 4.0), en teselas de zoom 20, a 13 cm por píxel, bajadas el 04-12-2026 y puestas
en los metros de la ficha, como en la H149; con AD 2-GCXO PDC 1.1 (WEF 29-OCT-26), que dibuja la APN GA 2 y no sus rayas.

| Puesto | En la foto | Rumbo aparcado | Remolque hasta la W, JAZ 20 | Acaba en |
|---|---|---|---|---|
| AG4 | una avioneta de ala alta, cola al oeste, con el morro sobre la raya de la rueda de morro, que pasa por el punto | 109 | 42,7 m | (−1060,6, 603,9), al 098 |
| AG5 | lo mismo, otra avioneta | 103 | 40,7 m | (−1060,7, 603,9), al 098 |
| AG6 | vacío; una T, la barra al 107 y el palo bajo el fuselaje hacia el sur | 017 | 41,5 m | (−1058,5, 603,7), al 094 |
| AG7 | vacío; la misma T, a trazos | 020 | 42,2 m | (−1040,7, 602,0), al 095 |

Todos con el morro hacia la calle, metidos de espaldas, como dijo la H105; el rótulo de cada puesto está pintado delante del morro.
El rumbo del AG6 y del AG7 sale de su marca, no de un avión. El eje de la W hacia la GA 2 es una raya fina y gastada que sale de la
junta de la W, en (−1010, 589), al oeste-noroeste, a uno o tres metros de la W de OpenStreetMap, que es la de la ficha; al lado, pintado
en el suelo, «MAX SPAN 12m».

### Cómo se remolca de verdad una avioneta

Con una barra enganchada a la rueda de morro, a mano o con un tractor pequeño, o con un tractor sin barra que abraza esa rueda; hacia
delante o hacia atrás, con el motor parado y sin pasar del ángulo de la rueda de morro: «if the airplane is to be towed by vehicle,
never turn the nose wheel more than 30 degrees either side of center» (Cessna, manual del 172R). Del 172S no se ha leído el texto, solo
resúmenes con los mismos 30 grados. El juego ya tenía un tractor de avionetas, el eléctrico de cuna de la vuelta a la raya, que remolca
hacia delante por la rueda de morro, y el ADR 0025 eligió un solo tipo de tractor para que se aprenda una sola cosa: es ese. La barra que
decía la H105 no se dibuja.

### Decisión

1. **Cada puesto de la GA 2 dice cómo aparca y por dónde se sale** (`aparcadoAl` y `salePor` en la ficha, de `GENERAL_DE_LA_CARTA`
   en `scripts/puestos-del-aip.mjs`): el rumbo de la tabla de arriba, y la W, que es calle de plataforma y por la que solo rueda quien
   sale de un puesto que la nombra. Sin `llegaPor`: no se llega. Receta, la de la H105, `node scripts/puestos-del-aip.mjs juntar GCXO`,
   que sale igual se junte las veces que se junte; solo cambian esas dos cosas de los cuatro puestos.
2. **El remolque, hacia delante y hasta el eje de la W** (`remolqueHastaSuCalle`, en `world/remolque-hasta-la-calle.ts`): la rueda de
   morro en el punto del puesto, el avión mirando como aparca, y el tractor lo lleva por la cuenta de la vuelta a la raya
   (`remolqueALaRaya`) hasta el punto del eje más cercano al puesto y, de ahí, 24 m por la W hacia donde se aleja del puesto, que es la
   salida: encima del eje y mirando por dónde sigue. Es un `Empuje` con `haciaDelante`: la persona anda mirando al morro.
3. **El plan te lo da para salir** (`puestosCandidatos` con `paraSalir`): los de la GA 2 que admiten el avión se suman a los de
   siempre, sin competir con la GA 1 por lo apartado de los edificios, y gana lo que se rueda, como siempre. Por la 30 sale del AG7,
   que está a 1.918 m de la doble raya de la E4 en vez de los 2.016 del AG1; por la 12 sigue el AG1, a 186. El JAZ 25 no cabe y sigue
   en el AG1. Para llegar no se dan: al que llega habría que pararlo en la W y meterlo de espaldas, y eso no está.
4. **En el juego** (`prepararElRemolque`, `engancharElTractor`): se aparece enganchado y mirando como en la foto; la baliza y la
   tarjeta del tractor, como en el empuje; y **el motor, parado hasta que el tractor se ha ido y la persona ha saludado**: la hélice
   está delante de la rueda de morro, y nadie de tierra se acerca a ella girando. La llave no arranca mientras lo llevan, como en la
   vuelta a la raya; el tractor suelta sin esperar a los motores (`esperaLosMotores`), y se arranca después, como al empezar un vuelo.
   Al acabar, la raya empieza donde lo dejó el tractor (H79, `acabaElEmpuje`).
5. **Lo que se dice, sin frases nuevas.** La tarjeta del tractor dice «Tocá el tractor: nos lleva a la raya»
   (`vuelo.tractorALaRaya.tarjeta`), que es lo que hace; «nos empuja para atrás» y «arrancá los motores» serían falsos. Desde la
   H163 dice «nos lleva hasta la calle, y arrancamos cuando se va», grabada (`vuelo.remolqueHaciaDelante`). La persona de tierra no dice «empezamos a empujar, ya pueden arrancar los motores», y la torre no
   da «pushback approved»: da la ruta. El freno, la suelta y el pasador con su saludo, como en el empuje.
6. **El tráfico, no.** Su salida de un puesto es la del empuje hacia atrás de los reactores, y la avioneta de la GA 2 pide otra:
   hacia delante, con el motor parado mientras tanto y la raya empezando en la W. Ver «Lo que queda».

### Antes y después

| | Antes | Después |
|---|---|---|
| Quien juega con el JAZ 20 o el JAZ 40, por la 30 | AG1, 2.016 m hasta la doble raya de la E4 | AG7, remolcado 42 m hasta la W, y 1.918 m desde el puesto |
| Por la 12, y el JAZ 25 por las dos | AG1 | igual |
| Quien juega puesto a mano en la GA 2 | sin tractor, mirando a su primer paso, y salía por sus medios | enganchado, mirando como en la foto, y remolcado hasta la W |
| Llegadas, de quien juega y del tráfico | a la GA 1 | igual |
| El tráfico, saliendo | de la GA 1 | igual |

De las 418 filas de `puesto-de-salida-de-cada-campo.json` cambian dos, las del JAZ 20 y el JAZ 40 en Los Rodeos por la 30: el puesto, de
(−1199,0, 654,0) a (−1070,1, 586,9); la doble raya, la misma.

### Lo medido

- **Pruebas nuevas** (`remolque-hasta-la-calle.test.ts`, cinco): la ficha, con los cuatro puestos de la GA 2 mirando como en la
  foto, saliendo por la W, sin `llegaPor` y solo para salir; con el JAZ 20 y el JAZ 40, de cada puesto, el remolque empieza con la
  rueda de morro en el punto y mirando como aparca, va siempre hacia delante, acaba a menos de medio metro del eje de la W mirando
  al este y no pone ninguna rueda fuera del pavimento dibujado (`empujaSobrePavimento`); la persona anda mirando al morro y el
  tractor va delante del avión; y el plan da la GA 2 al JAZ 20 y al JAZ 40 y nunca al JAZ 25, saliendo por la W y mirando como en
  la foto. Sin el cambio: sin `aparcadoAl` en la ficha no hay remolque (`null`), y sin `paraSalir` el plan daba el AG1 por la 30,
  2.016 m. Y en el navegador, antes de enganchar el tractor también a la avioneta (`saleRemolcadoHastaUnaCalle`): puesto a mano en
  el AG4, aparecía sin tractor y la llave arrancaba el motor.
- **`aviacion-general-de-los-rodeos`**: cambian tres cosas que esperaba, que la GA 2 no salía por la W, que el JAZ 20 y el JAZ 40
  salían de la GA 1 por la 30, y la de la H149 que mira el rumbo al arrancar en el AG1, que ahora los pone en él por la 30 con
  `puestoPedido`; sus umbrales, iguales. `puesto-de-salida-de-cada-campo.json`, las dos filas de arriba.
- **Las de la H153 y las de los puestos, del remolque y del rodaje de Los Rodeos**, en `--pool=threads`, sin tocar sus umbrales:
  `remolque-hasta-la-calle`, `aviacion-general-de-los-rodeos`, `puesto-de-salida-de-cada-campo`, `puestos-en-el-pavimento`,
  `empuje-sobre-pavimento`, `remolque-en-cada-campo`, `empuja-con-quien-juega-en-su-puesto`, `salida-autonoma-de-los-rodeos`,
  `lineas-de-entrada`, `puestos-del-aip`, `flecos-de-las-plataformas`, `parar-en-el-puesto`, `primera-puerta`,
  `trafico-en-tu-calle`, `salida-hacia-delante`, `raya-sin-temblor`, `vuelta-a-la-raya`, `rodar-por-el-asfalto`,
  `de-frente-en-la-calle`, `marcas`, `aerodrome`, `salida-del-trafico`, `incompatibles-de-la-pdc`, `trafico-del-banco`,
  `remolque`, `tractor-de-remolque` y `trafico-empujado`: 27 ficheros, 558 en verde, una saltada y una roja, la de la H149 del
  rumbo al arrancar en el AG1, que daba por hecho que se sale de él por las dos cabeceras; arreglada como se dice arriba.
- **La receta**: `juntar GCXO` dos veces, igual.
- **Vitest entero**, una vez y en `--pool=threads`, con el código de esta enmienda y la prueba de la H149 ya arreglada: 632 ficheros,
  12.531 en verde, 31 saltadas, una pendiente y ninguna roja (1.806 s).
- **Navegador**, con la Intel (ANGLE, Mesa Intel Iris Xe), con `scripts/verificar-vuelo-entero.mjs`, que ahora acepta
  `OGA_PUESTO`, y unas fotos desde encima (de usar y tirar, no van al repositorio):
  - **Del AG4 con el JAZ 20**: aparece enganchado al 109, con la tarjeta de la baliza; encendida, la del tractor; pedido, a los
    2,5 s echa a andar, y en 50 s lo deja en (−1060,6, 603,9) al 098, sobre la W; freno, suelta, el tractor se aparta, la persona
    enseña el pasador y saluda, y a los 86,5 s es de quien juega. La llave, a medio remolque, no arranca; suelto, sí. La raya
    empieza donde lo dejó el tractor.
  - **Del AG7 con el JAZ 40**: al 020, tuerce a la derecha hasta la W y acaba en (−1040,6, 602,0) al 095, en 53 s; libre a los 87 s.
  - **El vuelo entero desde el AG4** (`OGA_PUESTO=AG4 OGA_PUERTO=5693 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs tenerife-norte
    guyrami 3 jaz-20`): 62 de 63 comprobaciones y 4 sin medir. El piloto del banco enciende la baliza, pide el tractor y, suelto,
    arranca; rueda de la W a la doble raya en 40 s (167 m trazados, 159 rodados), despega por la 12, vuelve y aparca en el AG1 a 0 m,
    con el señalero. La que falla es la final, a 18,7 m de la senda con 15,6 de margen, que no tiene que ver con el puesto: el banco
    no da el mismo vuelo dos veces.
  - **Y el de siempre**, `OGA_PUERTO=5693 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20`: 63 de
    63 y 4 sin medir; del AG1 a la doble raya de la E2, 192 m trazados y 183 rodados en 44 s, como en la H149 y la H150.
  - El dibujo de la tarjeta, el de la vuelta a la raya, y la frase del pasador callada se pusieron después de esos dos vuelos, y se
    vieron con otra tanda de fotos del AG4: el remolque sale igual, y la tarjeta lleva la flecha hacia delante.

### Lo que queda

**El tráfico saliendo de la GA 2.** La avioneta del tráfico sigue sin ir a ella (`deAviacionGeneral` sin `remolcada`, y `delPavimento`
en `suelo-del-trafico.ts`). Pide que el que espera en un puesto `conTractorHasta` lleve el tractor de cuna delante, el motor parado y
su camino empezando por el remolque de `remolqueHastaSuCalle`; con la palanca de la H152 se mira. **Hecho en la H157.**

**La llegada a la GA 2**, de quien juega y del tráfico: parar en el eje de la W, apagar y que el tractor lo meta de espaldas hasta la
parada. Pide un empuje hacia atrás desde la W hasta el puesto, el del revés de este.

**La W hasta 12 m hacia la GA 2** (20.1.4), en `restriccionesDeRodaje`: no la pisa nadie que no quepa, porque solo salen de ella
el JAZ 20 y el JAZ 40, pero no está escrita. **Hecho en la H155.**

**La frase de la tarjeta**, `vuelo.tractorALaRaya.tarjeta`, sin grabar: se lee y no se oye. **Hecho en la H163**, con una
frase que dice lo que pasa, grabada.

**El «INCOMP. N5» del AG7**: la pareja está en la ficha desde la H106 y el N5 no, así que no hace nada; el plan saca de él por la 30.

## Enmienda (04-12-2026, H154): la noche en la aviación general de Los Rodeos

### El caso

Lo que dejó escrito la H105 en «La noche». El AIP de Los Rodeos cierra la GA 2 de noche y no deja que un vuelo VFR nocturno salga
de la aviación general ni llegue a ella. El juego no miraba la hora al elegir puesto: de noche, la avioneta de quien juega y la del
tráfico salían de la GA 1 y de la GA 2 y llegaban a la GA 1 como de día.

### Lo que publica el AIP, leído el 04-12-2026

AD 2-GCXO, AMDT 413/26 (26-NOV-26), en inglés y en castellano, bajado de ENAIRE ese día.

- **Casilla 20.1.4, hoja AD 2-GCXO-13**: «The use of the General Aviation apron 2 shall be restricted from sunset to sunrise, as
  well as when LVP are in force, with the exception of PRKG N4 and N5». La 20.1.2 J, en la hoja 12, lo repite para salir de ella:
  «From sunset to sunrise, and during the implementation of LVPs, when only the use of PRKG N4 and N5 is permitted».
- **Casilla 22.5, VFR NIGHT FLIGHTS, hoja AD 2-GCXO-19**: «1. DEPARTURES. Any aircraft that habitually park on the general aviation
  apron or that are parked there and that need to carry out a VFR night operation should be located on the commercial apron before
  night time conditions at the airport. 2. ARRIVALS. Aircraft that carry out nocturnal VFR operations for arrival at Tenerife
  Norte/Ciudad de La Laguna airport should park on the Commercial Apron with guidance from the "FOLLOW ME" vehicle in the assigned
  stand». En castellano dice «las plataformas de aviación general», las dos.

**Qué es de noche para cada una.** Para la 20.1.4, de la puesta a la salida del sol: el borde de arriba en el horizonte, con el
centro cincuenta minutos de arco por debajo. Para la 22.5, «night time conditions», que la casilla no define: es la noche de las
reglas del aire, del fin del crepúsculo civil de la tarde al comienzo del de la mañana (SERA, art. 2), con el sol a seis grados bajo
el horizonte; es la misma de `esDeNoche`, con la que el juego enciende las luces. Entre la puesta y la noche, la GA 2 está cerrada y la
GA 1 no.

**A qué puesto.** La 22.5 dice «the assigned stand», con el sígame. De los de la plataforma comercial que trae la ficha, de los que
una avioneta sale por sus medios son el 17 y el 19, «A», de AT72 (PDC 1.2), por la F (20.1.2 C y E), y a ellos se entra con el
sígame esperando en el F1 (20.1.3 F). Es de donde salía la avioneta antes de la H105 y de donde salen el JAZ 50 y el JAZ 60.

**Cómo sabe el juego la hora.** Por el cielo: `?hora=` (la palanca `OGA_HORA` del banco), la del rumbo de noche, la del pasaje o la
de verdad del campo, en hora solar (`horaPedida` en `game.ts`). El cielo pone el sol con ella y con el día del vuelo, y `alturaDelSol`
lo da en grados. En un vuelo normal no corre; cambia con el panel del tiempo, en el rumbo de noche y en el vuelo largo.

### Decisión

1. **Cada puesto de la aviación general dice cuándo deja de usarse** (`cierra`, en la ficha): la GA 2, `alPonerseElSol`; la GA 1,
   `alAnochecer`. La fuente, en `aipPuestos.deNoche`. Receta, la de la H105, `node scripts/puestos-del-aip.mjs juntar GCXO`, de
   `GENERAL_DE_LA_CARTA`: sale igual se junte las veces que se junte, y solo cambian esas dos cosas.
2. **`abiertoConElSol`** (`puestos-del-aip.ts`): con el sol por debajo de su altura de cierre, el puesto no se da ni para salir ni
   para llegar. Sin la altura del sol, de día, como miden las pruebas que no la ponen.
3. **Quien juega**: el plan recibe la altura del sol del cielo (`PlanDeVuelo.alturaDelSol`) y `puestosCandidatos` quita los
   cerrados. Sin aviación general abierta, la avioneta va a los de salir por sus medios, el 17 y el 19, por la F, como los
   turbohélices. Lo elegido se guarda por tramo del día (`tramoDelSol`): si la hora cambia en vuelo, el puesto de llegada sale de la
   nueva.
4. **El tráfico**: `sueloDelTrafico` recibe la misma altura y hace lo mismo en `suyosPorAla`. Y los de reserva, cuando los suyos están
   cogidos, son solo los abiertos (`abiertosAhora`): de noche, con el 17 y el 19 ocupados, la avioneta no se va a la GA 1.
5. **Sin frases nuevas.** La salida del 19 y la llegada con el sígame esperando en el F1 son las de la H103, con lo que ya está
   grabado.

### Antes y después

Quien juega, el puesto del que sale y al que llega, por las dos cabeceras:

| Avión | Cabecera | De día | Entre la puesta y la noche | De noche |
|---|---|---|---|---|
| JAZ 20 y JAZ 40, saliendo | 12 | AG1 | AG1 | **19**, antes AG1 |
| JAZ 20 y JAZ 40, saliendo | 30 | AG7 | **AG1**, antes AG7 | **19**, antes AG7 |
| JAZ 25, saliendo | 12 y 30 | AG1 | AG1 | **19**, antes AG1 |
| Las tres, llegando | 12 y 30 | AG1 | AG1 | **19**, antes AG1 |
| JAZ 50, JAZ 60 y los reactores, saliendo y llegando | 12 y 30 | iguales | iguales | iguales |

El tráfico, saliendo y llegando:

| Tipo | Cabecera | De día y entre la puesta y la noche | De noche |
|---|---|---|---|
| Avioneta y bimotor, saliendo | 12 | AG1 | **19**, antes AG1 |
| Avioneta y bimotor, saliendo | 30 | AG3 | **19**, antes AG3 |
| Avioneta y bimotor, llegando | 12 y 30 | GA 1 | **19**, antes GA 1 |
| Turbohélice y reactor | 12 y 30 | iguales | iguales |

`puesto-de-salida-de-cada-campo.json`, igual: es de día.

### Lo medido

- **Pruebas nuevas** (`noche-en-los-rodeos.test.ts`, diez): la ficha, con lo que cierra cada puesto y su fuente; las dos alturas del
  sol; de día, quien juega sale como estaba; al ponerse el sol, del AG1 y nunca de la GA 2; de noche, las tres avionetas salen del
  17 o del 19 y llegan a ellos desde cada doble raya; el mismo plan cambia de puestos si cae la noche y vuelve si amanece; los
  turbohélices y los reactores, de noche como de día; y el tráfico, por las dos cabeceras y los cuatro tipos, con los de reserva sin
  la GA 1. Con `abiertoConElSol` siempre abierto fallan seis; las otras cuatro miran la ficha y lo que no cambia.
- **Las de los puestos, de la aviación general de Los Rodeos y del rodaje**, las 27 de la H153 y la nueva, en `--pool=threads`, sin
  tocar sus umbrales: 28 ficheros, 569 en verde y una saltada. La nueva, con la llegada de los turbohélices y los reactores añadida
  después, otra vez sola: diez en verde.
- **La receta**: `juntar GCXO` dos veces, igual.
- **Navegador**, con `OGA_GPU=1`, la tarjeta de verdad (el banco no escribe el renderer en su salida):
  - **De noche**, `OGA_HORA=21 OGA_PUERTO=5693 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20`:
    63 de 63 comprobaciones y 4 sin medir. El JAZ 20 arranca en el 19, rueda 318 m (325 trazados) hasta la doble raya en 59 s,
    despega por la 12, vuelve detrás del sígame y aparca en el 19, a un metro del señalero. A esa hora, antes, salía del AG1.
  - **De día**, `OGA_PUERTO=5693 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20`: 66 de 66 y 3
    sin medir. Del AG1 a la doble raya de la E2, 192 m trazados y 183 rodados en 44 s, y de vuelta al AG1, a un metro del
    señalero: lo mismo que en la H149, la H150 y la H153.
- **El vitest entero no se corrió.** Lanzado con su candado y con `con-memoria.sh`, el envoltorio del ring salió con 75 sin
  lanzarlo: a la vez arrancaba el banco de día de esta enmienda, con sus 5 GB apartados. No se repitió.

### Lo que queda

**Las LVP**, que también cierran la GA 2 (20.1.4), y **el N4 y el N5**, los de helicóptero, que se usan de noche y con LVC (20.3.2):
no entran aquí.

## Enmienda (04-12-2026, H155): la W hasta 12 m hacia la GA 2, y la rueda de morro del tráfico sobre la vuelta pintada de la GA 1

### El caso

Lo que dejó la H153 en su «Lo que queda»: el tráfico saliendo de la GA 2, la llegada a ella de quien juega y del tráfico, y la W
hasta 12 m. Y un fleco de la H152: `scripts/ver-trafico-en-su-puesto.mjs` con la avioneta saliendo del AG2 y del AG3 daba «no va
por su vuelta pintada», a 1,74 m y 1,82 m, con un metro de umbral, y la H152 lo achacó al dibujo, que redondeaba la esquina de la
flecha.

### Lo que se miró

**Cómo llega hoy quien juega.** Con el JAZ 20, de día, al AG1, por las dos cabeceras (H154). `puestosCandidatos` sin `paraSalir`
quita los puestos con `conTractorHasta`, y la GA 2 solo se suma para salir.

**Qué pide el tráfico para la GA 2.** En `suelo-del-trafico.ts`, `delPavimento` quita los puestos con `conTractorHasta`, y
`suyosPorAla` elige con `deAviacionGeneral` sin `remolcada`: la GA 2 no está ni para salir ni para llegar. Y su salida de un puesto
es por sus medios o el empuje de espaldas de los reactores (`empujado`), que se monta con `pasarelaDelTrafico`, que la avioneta no
tiene: en `trafico.ts`, `engancharOSoltar` no le pone el `Remolque`.

**Lo que dice el AIP de llegar a la GA 2** (AD 2-GCXO, AMDT 413/26, el de la H154). La casilla 20.1.3, la de las llegadas, no dice
nada de ella; la 22.3 solo dice que al pasar el W1 se pasa del rodaje a la plataforma. La 20.1.4: «TWY W is limited to a MAX
WINGSPAN of 26 m, MAX WINGSPAN 14 m for access to the Aeroclub hangar, and MAX WINGSPAN 12 m for access to General Aviation parking
stands AG4 to AG7», y «As a general rule, backtrack manoeuvres on the runway or 180º turns on the runway or on TWY R, Y and W are
not permitted». Quien llega por la W hacia la GA 2 mira al oeste, al 285 o al 290; el AG4 y el AG5 lo quieren con la cola al oeste,
al 109 y al 103, y el AG6 y el AG7 con la cola al sur, al 017 y al 020. El giro no se puede dar rodando por la W: lo da el tractor,
empujando hacia atrás. El remolque de la H153 del revés, tal cual, empezaría en la W mirando al este, y para estar así habría que
haber dado la media vuelta en ella.

**De dónde sale cómo se mete de espaldas una avioneta.** No se ha encontrado un texto que lo cuente. AOPA, «Heave-ho: How to tow an
airplane» (Ian J. Twombly, 01-07-2022), habla de la barra a la rueda de morro, con ayuda o con tractor, de los magnetos apagados y
de que cada avión tiene su límite de giro de la rueda de morro, que da su manual; no de meterla hacia atrás en un puesto. La FAA AC
00-65 no se pudo leer (la página da 403). El límite con vehículo, el de la H153: 30 grados a cada lado en el manual del Cessna 172R.

**El fleco de la vuelta pintada.** El banco mide la rueda de morro, 3,2 m por delante del centro (`RUEDA`, de `MORRO_DEL_TRAFICO`),
que es lo que sigue la raya. Y el tráfico no la alisa: rueda los puntos de `precedidaDe` tal cual. Lo que pasaba es otra cosa: el
camino del tráfico es el del centro (`porElCamino` pone ahí el centro y el rumbo del tramo), y la vuelta pintada se le daba como
camino del centro. La rueda de morro, por delante, se salía por fuera en cada curva. Con la cuenta del juego, en la mesa: 1,17 m en
el AG2 y 1,15 m en el AG3, donde la recta de debajo del morro entra en la vuelta.

**Y el banco mide de más.** Mira, de cada punto de la vuelta pintada, lo más cerca que pasa la traza, y la traza es una muestra
por cada cuarto de segundo de reloj: con `OGA_PRISA` en 2, de cuatro en cuatro metros, y una vez de diez. En una esquina pintada
de 52 grados, como la de debajo del morro o la de la flecha, la recta entre dos muestras pasa por dentro hasta un metro aunque las
dos estén encima de la raya. Medido al revés, de cada muestra a la raya, se ve lo que hace la rueda de morro.

### Decisión

1. **La W hasta 12 m hacia la GA 2**, en `restriccionesDeRodaje`, por el ramal de la W que acaba en ella, de (−1005,7, 581,6) a
   (−1083,1, 610,9), con la cita. Como la Y de la H150: el JAZ 25, de 12,5 m, la ve estrecha; el JAZ 20 y el JAZ 40, no.
2. **El tráfico, con la rueda de morro sobre lo pintado** (`trasLaRueda`, en `detrasDeLaRueda`): el centro empieza detrás de la
   parada, como en la H152, y va siempre hacia la rueda de morro, que avanza por la raya de cuarto en cuarto de metro. Es lo que
   hace un avión de verdad siguiendo una raya, y es como la rueda quien juega (`exactaDesde` y `exactaHasta`, H150). Cuando la
   rueda lleva tres veces su distancia por un tramo recto, el centro ya ha vuelto a la raya y el camino sigue como antes; la
   espera, el eje y el remonte se corren lo que cambia el largo.
3. **La llegada a la GA 2 y el tráfico saliendo de ella, no.** No cupieron: ver «Lo que queda».

### Antes y después

La rueda de morro de la avioneta del tráfico frente a su vuelta pintada, en metros. «Antes», en el banco, son las trazas del banco
de la H152 y lo que dio la ronda de cierre de la tanda 59; «después», el banco de esta enmienda, con la Intel.

| Puesto | Cómo se mide | Antes | Después |
|---|---|---|---|
| AG2 | En la mesa, la cuenta del juego cada 10 cm, de cada punto pintado | 1,17 | 0,18 |
| AG2 | En el banco, de cada punto pintado a la traza (el umbral es 1) | 1,72 y 1,74 | 1,08 con prisa 2, 0,70 con prisa 1 |
| AG2 | En el banco, de cada muestra a la raya | 2,16 | 0,08 con prisa 2, 0,09 con prisa 1 |
| AG3 | En la mesa | 1,15 | 0,17 |
| AG3 | En el banco, de cada punto pintado a la traza | 2,14 y 1,82 | 0,67 con prisa 2, 0,21 con prisa 1 |
| AG3 | En el banco, de cada muestra a la raya | 2,17 | 0,18 con prisa 2, 0,09 con prisa 1 |

El 1,08 del AG2 con prisa 2 son las dos esquinas de 52 grados, la de debajo del morro (1,08) y la de la flecha (0,79), entre
muestras a 3,6 y 4,1 m; cada muestra está a 8 cm de la raya. Con prisa 1 las muestras van de dos en dos metros y el banco pasa,
con el mismo umbral, que no se ha tocado.

Quien juega, igual: sale y llega como en la H153 y la H154. `puesto-de-salida-de-cada-campo.json`, igual.

### Lo medido

- **Pruebas nuevas**, en `aviacion-general-de-los-rodeos.test.ts`, dos. La W: con la envergadura del JAZ 20 y del JAZ 40, el ramal
  de la W hacia la GA 2 no es estrecho; con la del JAZ 25, sí, y el resto de la W no. Y el tráfico: la avioneta y el bimotor que
  salen del AG2 y del AG3, por las dos cabeceras, con la rueda de morro en la parada al empezar y a menos de medio metro de cada
  punto de su vuelta pintada, el centro por dentro de la vuelta, la doble raya encima del camino y nada fuera del pavimento. Sin
  el cambio fallan las dos: la W no es estrecha para el JAZ 25, y la rueda de morro pasa a 1,17 m de la vuelta del AG2.
- **Las de la H153 y la H154, con las del tráfico en tierra**, en `--pool=threads`, sin tocar sus umbrales: las 28 de la H154 con
  `suelo-del-trafico`, `trafico`, `trafico-frente-a-ti`, `trafico-que-da-la-vuelta` y `puestos-de-linea`: 33 ficheros, 720 en verde
  y una saltada (238 s).
- **Vitest entero**, una vez y al final, en `--pool=threads`, con el código de esta enmienda: 633 ficheros, 12.543 en verde, 31
  saltadas, una pendiente y ninguna roja (1.811 s).
- **Navegador**, con `OGA_GPU=1` y la Intel (ANGLE, Mesa Intel Iris Xe, lo escribe el banco del tráfico):
  - `OGA_PUERTO=5693 OGA_GPU=1 node scripts/ver-trafico-en-su-puesto.mjs carpeta sale:avioneta@AG2 sale:avioneta@AG3
    sale:avioneta@AG4`: la avioneta espera al 134 en el AG2 y al 224 en el AG3, con la rueda de morro a 0,00 m de la parada, y sale
    por su vuelta y su flecha hasta la boca de la Y. El banco sale con 1 por el AG2, con el 1,08 de la tabla, y por el AG4: pedida
    ahí, la avioneta se sienta en el AG3, a 42,5 m, porque el tráfico no va a la GA 2. Con `OGA_PRISA=1`, el AG2 y el AG3 pasan: 0,70 y 0,21 m.
  - `OGA_PUERTO=5693 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20`: 63 de 63 y 4 sin medir. Del
    AG1 a la doble raya de la E2, 192 m trazados y 183 rodados en 44 s, y de vuelta al AG1, a un metro del señalero: como en la
    H149, la H150, la H153 y la H154.
  - No se ha visto un vuelo que vuelva a la GA 2 ni el tráfico saliendo de ella: no están hechos.

### Lo que queda

**El tráfico saliendo de la GA 2.** Pide tres cosas. En `suelo-del-trafico.ts`, que la GA 2 entre en la lista para salir y no en
la de llegar (`delPavimento` y `suyosPorAla`, con `deAviacionGeneral(p.aip, true)` solo al salir). Que su salida empiece por el
remolque de `remolqueHastaSuCalle`, con la batalla y la rueda de morro de la avioneta del tráfico, como `SalidaDelPuesto.empuje`, y
de ahí la ruta desde la W, como hace `empujado` con el de los reactores. Y en `trafico.ts`, que `engancharOSoltar` le ponga el
`Remolque` aunque no tenga `pasarelaDelTrafico`, con el tractor de cuna, que es el que da `tractorPara` a esa batalla. Y mirar lo
que dice por radio al salir: el empuje de los reactores no es lo suyo. Con `OGA_TRAFICO_EN_PUESTO=avioneta@AG4` se mira. **Hecho en la H157.**

**La llegada a la GA 2**, de quien juega y del tráfico. Pide que el plan la dé al llegar, de día, a las avionetas que caben; que la
ruta acabe en la W, mirando al oeste, en el punto del que el tractor lo mete de espaldas; que el avión pare ahí y apague; y el
empuje de espaldas de ese punto a la parada, con la media vuelta para el AG4 y el AG5 y un cuarto para el AG6 y el AG7, dado por el
tractor y no rodando. Esa geometría no es el remolque de la H153 del revés: ver arriba. **La geometría, hecha en la H158; el plan y el juego de quien
juega, en la H159; el tráfico, en la H162.**

**El resto de lo que la 20.1.4 dice de la W**, 26 m en toda ella y 14 m hacia el hangar del aeroclub, no se ha escrito: por ella no
rueda nada de más de 12 m, que es una calle de plataforma (`callesDePlataforma`) por la que solo se sale de la GA 2.

## Enmienda (04-12-2026, H156): el tráfico que llega a un puesto de pareja espera también al reactor ya suelto del de al lado

### El caso

Lo que dejó escrito la H148. En las parejas de Tenerife Sur en las que no se maniobra a la vez (AD 2-GCTS, casilla 20.3.2.1: J1
y G2, G9 y G10, G10 y H37), quien juega espera en la calle al empuje del de al lado y, ya suelto, a que se aleje 150 m de su
puesto. El tráfico que llega esperaba solo al empuje (H98, `antesDelDeAlLado`): en cuanto el tractor soltaba, entraba con el
reactor todavía delante de su puesto.

### Si pasa en el juego

Una mesa con la palanca de la H152 (`paraElBanco`), sin nadie jugando: un reactor del tráfico sentado en un puesto de pareja y
sacado cada 10 s, y otro que llega con permiso al de al lado. Las tres parejas en los dos sentidos, por la 07 (viento 069/12) y
por la 25 (249/12): 333 vueltas. Entrar es pasar de los 149 m de camino que le quedan, medidos por su propia traza; la parada
está a 151.

Pasa, en 114 de las 333. En 35 el que llega espera parado el empuje y echa a andar en el instante en que el tractor suelta, a
134 a 184 m del suelto, y luego se cruzan a 42 a 96 m. En 78 no llega a pararse, porque el empuje acaba antes, y entra con el
suelto a 60 a 238 m. Con el empuje en marcha no entra ninguno: la H98 se cumple.

### Decisión

1. **El que llega espera también al suelto, como quien juega** (`antesDelDeAlLado`, `empujesVistos`): al que vio empujar
   rodando hacia su puesto le sigue esperando en la calle, a `ENTRANDO_EN_SU_PUESTO`, hasta que se aleja de su puesto los
   mismos 150 m (`salioDe`, H148). Al que no vio empujar, no: es uno que rueda, como para quien juega. La red es la de la H98,
   `ESPERA_AL_DE_AL_LADO`, y cuenta la espera entera, la del empuje y la del suelto.
2. **El suelto pasa primero por la calle que comparten** (`esperaAlSuelto`, en `repartirLosTramos`): si el que llega todavía
   no está en ella, el tramo es del que sale y el que llega le espera fuera.
3. **Y si ya está en ella, entra.** Con el tramo suyo, el suelto le espera a él. Con solo el punto 1, por la 25 se miraban
   176 s, hasta la red, en 21 de las 27 vueltas del J1.
4. **Y no se empuja con uno que viene al de al lado por la calle por la que el empujado va a salir** (`sinNadieAlLado`):
   entra él primero, y luego se empuja, que es lo que haría el control de tierra. Por la 25 el del G2 sale hacia el este por
   la calle de delante de los puestos, la misma por la que llega el otro al J1 desde que deja la pista, y lo mismo pasa en las
   otras dos parejas. Empujándolo antes, al soltarle el tractor uno de los dos estaba en el camino del otro, y
   con los puntos 1 a 3 entraban con el suelto delante 55 de 167 vueltas. Se mira lo que le queda al que llega desde que deja
   la pista contra la salida del empujado desde donde le suelta el tractor: si se cruzan de frente, se espera.

Sin frases nuevas.

### La mesa, antes (b0e50bbb) y después

| Pista | Vueltas | Entra con el otro saliendo, antes | Después | No llega a su puesto, antes | Después |
|---|---|---|---|---|---|
| 07 | 166 | 56 | 0 | 9 | 0 |
| 25 | 167 | 58 | 0 | 53 | 0 |

Después no se retira nadie, despegan todos los que salen y lo más que espera parado el que llega son 108 s, por debajo de la
red. Los 53 que no llegaban a su puesto eran los que el empuje del de al lado les barría la calle por la que venían, y la red de
los atascos (`ATASCO_ENTRE_ELLOS`) los daba por aparcados: ya no se empuja con ellos viniendo.

**Lo que cuesta es la espera del que sale.** Por la 25 espera en su puesto, enganchado, a que entre el que viene, y en la mesa
el que viene se anuncia en la final al empezar: en la mediana, de 150 a 264 s según la pareja, y hasta 394 s. Por la
07, la mitad sale en cuanto se le saca y hasta 134 s.

Antes del punto 4 se probó parar al que llega en la boca de la calle por la que sale el empujado, y no en los 150 m. No bastaba:
casi siempre el que llega ya está en esa calle cuando empiezan a empujar al otro, y por la 25 seguían entrando con el suelto
delante 48 de 167.

### Lo medido

- **Prueba nueva**, `el-suelto-del-de-al-lado.test.ts`. Por la 07, al J1 con el del G2 y al G10 con el del H37, sacándolo
  ocho veces en los setenta segundos en que el que llega se lo encuentra empujando: no entra en los últimos 150 m con el otro
  empujado ni suelto, llega, nadie se retira y tarda de más menos que la red. Por la 25, los mismos, sacándolo cuando el que
  llega ya viene por la calle: entra como si no hubiera nadie y al otro lo sueltan después. Sin los puntos 1 a 3 fallan las dos
  de la 07: entra con el suelto a 80,9 m del J1 y a 96,4 m del G10. Sin el punto 4 fallan las dos de la 25: entra con el suelto a 42,6 m en el J1 y a 41,6 m en el G10.
- **Las de alrededor**, sin tocar sus umbrales: `de-frente-en-la-calle`, `flecos-de-las-plataformas`,
  `empuja-con-quien-juega-en-su-puesto`, `parar-en-el-puesto`, `trafico-del-banco`, `salida-del-trafico`, `la-luz-que-no-sale`,
  `incompatibles-de-la-pdc`, `trafico-empujado`, `recula-de-frente`, `la-torre-no-deja-rodar`, `trafico-frente-a-ti`,
  `trafico-en-tu-calle`, `trafico-que-aterriza`, `trafico-que-da-la-vuelta` y `trafico`: con la nueva, 17 ficheros y 317 pruebas en verde.
- **Navegador**, con la tarjeta (`OGA_GPU=1`): `verificar-vuelo-entero.mjs tenerife-sur guyrami 12 jaz-20`, con los puntos 1 a 3,
  66 de 66 y tres sin medir. Con el punto 4 no se voló: el reparto de memoria de la máquina no le dio sitio.
- **El vitest entero** lo pasa la ronda de la tanda.

### Lo que queda

**La foto en el navegador.** La palanca de `verificar-vuelo-entero.mjs` sienta al de un puesto y lo saca al empezar o a los
segundos de dejar tú la pista, y trae al que llega al empezar: para que el empuje coincida con el que llega rodando hace falta
sacarlo a una hora del que llega.

**Quien juega, suelto**: el tráfico que llega espera a tu empuje hasta que el avión es tuyo (`maniobra`), no hasta que te alejas
150 m. No se ha medido.

**El que aparece con el empuje ya en marcha.** En la mesa el que llega se anuncia antes de sacar al otro, y el punto 4 retiene
el empuje. Si aparece en la final con el otro ya empujando, quedan los puntos 1 a 3, y por la 25 puede entrar con el suelto
delante. No se ha medido.

## Enmienda (04-12-2026, H157): el tráfico sale de la GA 2 de Los Rodeos remolcado hasta la W

### El caso

Lo que dejó la H155 en su «Lo que queda». Desde la H153 quien juega con el JAZ 20 o el JAZ 40 sale de la GA 2, del AG4 al AG7,
remolcado hacia delante hasta el eje de la W, como manda el AIP: «by towing to the centre line of TWY W» (AD 2-GCXO, casilla
20.1.2 J). La avioneta del tráfico no iba nunca: `delPavimento` quitaba los puestos con `conTractorHasta`, `suyosPorAla` elegía
con `deAviacionGeneral` sin `remolcada`, y su salida de un puesto era por sus medios o el empuje de espaldas de los reactores, que
se monta con `pasarelaDelTrafico`, que ella no tiene. En `trafico.ts`, `engancharOSoltar` no le ponía el `Remolque`.

### Lo que dice la radio del tráfico al salir

Un guion, con lo grabado: «{indicativo}, rodando a la cabecera» (`otro.rodando`, de día con los buenos días), «hold short» y
«cleared for take-off». La frase es la que lo saca del puesto: la frecuencia la dice y el tráfico lo pone en su marca. Al reactor
esa misma frase le engancha el tractor, y la dice al empezar el empuje, con los motores arrancando mientras le empujan. Para la
avioneta de la GA 2 eso sería falso: el tractor la lleva con el motor parado, y no rueda. No hay grabada otra frase, ni para pedir
el remolque ni para la puesta en marcha, y no se graba ninguna.

### Decisión

1. **La GA 2, en la lista para salir y no en la de llegar** (`suelo-del-trafico.ts`). `salida` recibe si el avión se deja
   remolcar (`RemolcadaDelTrafico`, de `remolcadaDelTrafico` en `trafico.ts`): la avioneta y el bimotor, con la batalla de su
   dibujo y la media vía del JAZ 20 y del JAZ 40, que son con los que se dibujan. A ellos se les suman los de la GA 2 que los
   admiten, que es hasta el PA34, de 11,85 m (la W, hasta 12: caben los dos, de 11 y 11,5), y de los que hay remolque
   (`remolcablesPara`), en `suyosPorAla` con `deAviacionGeneral(p.aip, true)`. Al ponerse el sol, no (H154). `llegada` no los recibe.
2. **Su salida empieza por el remolque** (`remolcadaHastaSuCalle`): el de `remolqueHastaSuCalle` con su batalla y su rueda de
   morro, hacia delante hasta el eje de la W, en `SalidaDelPuesto.empuje`. Ninguna rueda fuera del pavimento dibujado desde que se
   mueve, ni la de morro ni las principales; si alguna pisa fuera, ese puesto no se da. De donde suelta el tractor, su ruta por sus
   medios por la W y lo que sigue (`salePor`), hacia donde mira.
3. **En el juego** (`trafico.ts`): `engancharOSoltar` le pone el `Remolque` con la batalla de su dibujo, que da el tractor de
   cuna (`tractorPara`), y lo dibuja desde que aparece: espera enganchada, con el tractor delante. El motor, parado mientras la
   llevan (sus luces son las de aparcado) y el tractor no espera a los motores para soltar. Suelta, rueda.
4. **«Rodando» cuando rueda** (`remolcandoHastaSuCalle`, en `todaviaNo`). Cuando a la avioneta le toca su «rodando a la
   cabecera», la frase espera: primero aparece en su puesto, enganchada, y el tractor la lleva a la W (`REMOLCADO_HASTA_SU_CALLE`,
   una marca que acaba donde la suelta); la frase se dice cuando el tractor se ha ido, y con ella echa a andar. Si estaba sentada
   en su puesto por la torre o por el banco, con el tope ahí, se le da hasta la W.
5. **Y el tractor no se agranda de lejos** (`noSeAgranda`, en `ponerTamanoMinimo`). El grupo del tráfico agranda cada cosa que
   cuelga de él para que de lejos mida dos píxeles, y el dibujo del tractor cuelga de él con su grupo en el origen del mundo y lo
   suyo en metros del mundo: agrandado un uno o un dos por ciento desde el origen, a mil cien metros, el tractor de la que espera
   se iba de 5 a 17 m de ella. Le puede pasar también al del empuje de los reactores y al del que se aparta (H144), que cuelgan del
   mismo grupo; no se había visto.

### Antes y después

El tráfico, saliendo (la avioneta y el bimotor, que dan lo mismo), con los metros hasta la doble raya:

| Cabecera | Cómo está la GA 1 | Antes, de día | Después, de día | Entre la puesta y la noche | De noche |
|---|---|---|---|---|---|
| 12 | libre | AG1, 412 m | AG1, igual | AG1, igual | 19, igual |
| 12 | cogida | 25, 1.020 m | **AG5**, 706 m, 42,5 de ellos remolcada | 25, igual | 19, igual |
| 30 | libre | AG3, 3.229 m | **AG7**, 3.024 m, 44,1 remolcada | AG3, igual | 19, igual |
| 30 | cogida | 13, 2.256 m | **AG7**, 3.024 m | 13, igual | 19, igual |

Llegando, a la GA 1 como antes. El turbohélice y el reactor, iguales. Quien juega, igual, y `puesto-de-salida-de-cada-campo.json`
no cambia: es de quien juega.

El remolque de cada puesto, en el camino del tráfico:

| Puesto | Avioneta | Bimotor | Le suelta en | Mirando al |
|---|---|---|---|---|
| AG4 | 44,2 m | 43,9 m | (−1060,7, 603,9) | 098 |
| AG5 | 42,5 m | 42,5 m | (−1060,7, 603,9) | 098 |
| AG6 | 43,0 m | 42,7 m | (−1058,6, 603,7) | 095 |
| AG7 | 44,1 m | 43,8 m | (−1040,7, 602,0) | 095 |

### Lo medido

- **Prueba nueva**, `trafico-desde-la-ga-2.test.ts`, cuatro. Con la avioneta y el bimotor sentados en cada puesto de la GA 2, por
  las dos cabeceras: el remolque empieza con la rueda de morro en el punto y mirando como aparca, va siempre hacia delante, pisa
  pavimento con las tres ruedas, acaba a menos de medio metro del eje de la W (de 0,01 a 0,07), y de ahí el camino sigue hacia
  donde mira, por el pavimento, con la doble raya más allá. De día la GA 2 sale en la lista para salir y nunca en la de llegar, y
  de noche no. El reactor y el turbohélice no se dejan remolcar, y el tractor de la avioneta y del bimotor es el de cuna. Y en el
  juego, del AG4 y del AG7: le toca «rodando» y no lo dice; aparece en su puesto con el tractor 4,2 m por delante de su centro, el
  tractor la lleva 44,2 m hacia delante y nada hacia atrás, la frase calla los 89,3 s que hay tractor, la suelta a menos de medio
  metro del eje de la W, y con «rodando» rueda 140 m en 20 s. Sin el cambio (sin los de la GA 2 en la lista, sin `Remolque` para
  ella y sin esperar la frase) fallan tres de las cuatro: no hay remolque, la GA 2 no sale nunca y la frase no espera.
- **Navegador**, con la Intel (ANGLE, Mesa Intel Iris Xe), `OGA_PUERTO=5693 OGA_GPU=1 node scripts/ver-trafico-en-su-puesto.mjs
  carpeta sale:avioneta@AG4 sale:avioneta@AG7`, y otra vez con el AG4 y el AG6. Es la palanca de la H152 (`sentarTrafico` y
  `sacarDelPuesto`), y el guion mira ahora en la GA 2 que el tractor la lleva hacia delante y la suelta sobre el eje de la W, con
  una foto al soltarla y otra rodando sola. Lo que el banco cuenta «con el tractor» es el remolque y lo que rueda hasta la muestra
  siguiente, que va a medio segundo de juego.

  | Puesto | Sentada | Con el tractor, hacia delante | Hacia atrás | Le suelta, del eje de la W | Rueda sola |
  |---|---|---|---|---|---|
  | AG4 | al 109, rueda de morro a 0,00 m de la parada | 44,4 m, y 47,3 en la segunda | 0,00 m | 0,03 m, al 096 | 116,6 m y 113,1 |
  | AG6 | al 017, a 0,00 m | 45,9 m | 0,00 m | 0,06 m, al 095 | 116,8 m |
  | AG7 | al 020, a 0,00 m | 47,5 m | 0,00 m | 0,00 m, al 095 | 113,9 m |

  En las fotos desde encima, a 8, 22 y 40 m, el tractor de cuna va delante de la rueda de morro, y al soltarla está sola sobre la
  raya de la W. **La foto de antes de sacarla salió mal** las dos primeras veces: sentada por el banco en el AG4 y en el AG6, el
  tractor y la persona se veían apartados del avión, en el AG6 a 17 m y 6,8 m por encima. Su sitio en la escena era el bueno,
  4,2 m por delante del centro, quieto, como en la mesa; lo que lo movía al dibujarlo era el agrandado de lejos del punto 5, que
  en las fotos del remolque en marcha no se notaba. Con el punto 5, otra vez el AG4 y el AG6: sentada,
  el tractor delante de la rueda de morro; 46,0 y 45,5 m con el tractor, nada hacia atrás, y suelta a 0,03 y 0,06 m del eje de la W.
- **Y el de siempre**, `OGA_PUERTO=5693 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20`: 63 de
  63 comprobaciones y 4 sin medir. Del AG1 a la doble raya de la E2, 192 m trazados y 183 rodados en 44 s, y de vuelta al AG1, a un
  metro del señalero: como en la H149, la H150, la H153, la H154 y la H155.
- **Vitest entero**, una vez y en `--pool=threads`, con el código de los puntos 1 a 4: 635 ficheros, 12.551 en verde, 31
  saltadas, una pendiente y ninguna roja (1.970 s). El punto 5 vino después, con su prueba nueva en `se-ve-de-lejos.test.ts`
  (sin la marca, el grupo del tractor se agranda) y las del remolque y del tráfico empujado: cinco ficheros, 74 en verde. Las
  relacionadas, sueltas, no se acabaron de correr: la tanda de 51 ficheros se cortó dos veces para dejar sitio al entero.

### Lo que queda

**La llegada a la GA 2**, de quien juega y del tráfico: la H158 hace la geometría, el remolque de espaldas de la W a la
parada; el plan, el juego y el tráfico, no: ver su «Lo que queda». **Quien juega, hecho en la H159; el tráfico, en la H162.**

**Lo que dice mientras la remolcan.** Nada: no hay grabada una frase para pedir el remolque ni la puesta en marcha, y no se ha
grabado ninguna. Se oye su «rodando a la cabecera» al soltarla, que es cuando rueda.

**El rato de arrancar.** Suelta, echa a andar en cuanto la frecuencia dice su «rodando», sin el rato de poner en marcha que se
toma quien juega después del saludo. **Hecho en la H158.**

## Enmienda (04-12-2026, H158): la llegada a la GA 2 de Los Rodeos, de espaldas desde la W, y el rato de arrancar del tráfico

### El caso

Lo que dejaron la H155 y la H157 en su «Lo que queda». Desde la H153 quien juega con el JAZ 20 o el JAZ 40 sale de la GA 2,
del AG4 al AG7, remolcado hacia delante hasta el eje de la W, y desde la H157 la avioneta del tráfico también; pero nadie
llega a ella. Lo real, mirado en la H155: se rueda por la W hacia el oeste, se para en su eje frente al puesto, se apaga, y el
tractor lo mete de espaldas hasta la parada, con la cola al oeste en el AG4 y el AG5 y al sur en el AG6 y el AG7. La media
vuelta no se da rodando (20.1.4). Y un fleco de la H157: la avioneta del tráfico, suelta en la W, echaba a andar en cuanto
decía «rodando».

### Lo que se miró

**El puesto de llegada de quien juega.** Hoy, de día, el AG1 por las dos cabeceras: `puestosCandidatos` sin `paraSalir`
quita la GA 2. Con la regla de siempre, al que menos se rueda, le tocaría el AG7: medido por el grafo con la W hasta el punto
de ella más cercano a cada puesto, la GA 2 se rueda 144 m menos que el AG1 desde cualquier salida al este del R1, y el AG7
otros 18 a 20 m menos que los otros tres, porque su punto es el codo de la W y no su final. Desde el R1 y las esperas de la
E2 sigue ganando el AG1.

| Desde | AG1 | AG4 y AG5 | AG6 | AG7 |
|---|---|---|---|---|
| R1 | 147 m | 304 m | 302 m | 284 m |
| R2 | 338 m | 194 m | 192 m | 174 m |
| R4 | 663 m | 519 m | 516 m | 499 m |
| R6 | 883 m | 739 m | 737 m | 719 m |

**Cómo se mete de espaldas.** El camino más corto con la rueda de morro como mucho a 30° (el límite con vehículo del Cessna
172R, H153: radio en el tren principal de 2,9 m el JAZ 20 y 4,9 m el JAZ 40), entre la parada y cada punto de la W mirando al
oeste: un arco, una recta y otro arco (Dubins), con los últimos 4 m rectos en la parada. Del revés es el empuje, siempre hacia
atrás. Cabe en los cuatro puestos con los dos aviones y con las tres ruedas sobre el pavimento dibujado; no hace falta llevarlo
primero hacia delante.

| Puesto | Para en la W, JAZ 20 | Gira | Empuje, JAZ 20 | Empuje, JAZ 40 |
|---|---|---|---|---|
| AG4 | en su final, (−1083,0, 610,9), al 289 | 180° | 25,9 m | 32,2 m |
| AG5 | en su final | 174° | 25,0 m | 32,8 m |
| AG6 | en su final | 88° | 20,7 m | 23,4 m |
| AG7 | a 2,9 m pasado el codo, (−1066,9, 605,3), al 289 | 91° | 21,3 m | 23,6 m |

Del AG4 al AG6 el punto de la W más cercano es su final; el AG7 entra en su raya desde el codo.

### Decisión

1. **El rato de arrancar del tráfico** (`PONE_EN_MARCHA`, `arrancandoSuelta`): suelta en la W, la avioneta se toma doce
   segundos antes de su «rodando», quieta donde la dejó el tractor (`sueltaEn`). La frase espera (`remolcandoHastaSuCalle`), y
   el avión no rueda aunque su marca ya lo deje, que es lo que pasa cuando el banco la saca con el «rodando» puesto antes del
   remolque: así lo vio el primer banco de esta enmienda, que echaba a andar a los 1,5 s con solo la frase esperando. El juego
   no le pone tiempo a quien juega, que arranca cuando quiere (el piloto del banco, en 4,5 s); el número que tiene para
   arrancar y dejar asentarse los motores antes de rodar es `ASIENTAN_LOS_MOTORES`, el de la tripulación que lleva a Ara, y
   es ese.
2. **La geometría de la llegada** (`remolqueDesdeSuCalle`, en `world/remolque-hasta-la-calle.ts`): dónde para el avión en el
   eje de la calle, mirando hacia donde venía, y el empuje de espaldas de ahí a la parada, con `GIRO_CON_TRACTOR` y sin sacar
   ninguna rueda del pavimento. Es un `Empuje` de los de siempre, hacia atrás: el tractor de cuna delante del morro, empujando.
3. **El plan, el juego y el tráfico, no.** El plan sigue sin dar la GA 2 al llegar: darla pide que el juego pare al avión en la W,
   lo apague, enganche el tractor y lo empuje antes de dar el vuelo por acabado, y hoy apagar en el puesto es acabar el vuelo
   (`terminarElVuelo`). No cupo: ver «Lo que queda».

Sin frases nuevas.

### Lo medido

- **Pruebas nuevas.** En `remolque-hasta-la-calle.test.ts`, con el JAZ 20 y el JAZ 40 y cada puesto de la GA 2: para en el eje de
  la W mirando al oeste, va siempre hacia atrás, la rueda de morro nunca pasa de 30°, acaba con ella en el punto del puesto y
  mirando como en la foto, da la media vuelta en el AG4 y el AG5 y un cuarto en el AG6 y el AG7, y no saca ninguna rueda del
  pavimento. En `trafico-desde-la-ga-2.test.ts`, la del juego: suelta, la avioneta calla y no se mueve los doce segundos, y luego
  rueda. Sin el punto 1 falla: con el código de la H157, la frase sale en cuanto se va el tractor, con 0 s callada sin él.
- **Vitest entero**, una vez y al final, en `--pool=threads`: 635 ficheros, 12.552 en verde, 32 saltadas, una pendiente y una
  roja (2.053 s). En verde, sin tocar sus umbrales, `trafico-desde-la-ga-2`, `noche-en-los-rodeos`,
  `aviacion-general-de-los-rodeos`, `trafico-del-banco` y las de los puestos, del remolque, del rodaje y del tráfico. La roja era
  la nueva con el JAZ 40 en el AG5: un tope que se le puso después de la mesa, sin pasar de 200° sumando los dos arcos, le
  quitaba su camino de 32,8 m, que suma 216 (195 de la media vuelta y 21 de la entrada), y daba uno de 45,5. El tope, a 240°;
  en la mesa, otra vez los ocho caminos de la tabla de arriba, y `remolque-hasta-la-calle` solo, siete en verde. El entero
  no se repitió.
- **Navegador**, con la Intel (ANGLE, Mesa Intel Iris Xe), `OGA_PUERTO=5693 OGA_GPU=1 node scripts/ver-trafico-en-su-puesto.mjs
  carpeta sale:avioneta@AG4 sale:avioneta@AG7`, que ahora mide con el reloj del juego el rato entre la suelta y el primer medio
  metro rodado, y falla por debajo de 11 s:

  | Puesto | Con el tractor | Le suelta, del eje de la W | Echa a andar, antes del punto 1 completo | Después |
  |---|---|---|---|---|
  | AG4 | 44,3 m hacia delante, nada hacia atrás | 0,03 m | a los 1,5 s | a los 12,1 s |
  | AG7 | 44,3 m hacia delante, nada hacia atrás | 0,01 m | a los 1,5 s | a los 12,1 s |

  «Antes del punto 1 completo» es con solo la frase esperando: el banco la saca con el «rodando» puesto y rodaba igual.
  Después, suelta, rueda sola 118,8 m y 118,3 m; en la foto desde encima, sola sobre la raya de la W y sin el tractor.
- **Y el de siempre**, `OGA_PUERTO=5693 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20`: 63 de
  63 comprobaciones y 4 sin medir. Del AG1 a la doble raya de la E2, 192 m trazados y 183 rodados en 44 s, y de vuelta al AG1, a
  un metro del señalero: como desde la H149. No acaba en la GA 2, porque el plan todavía no la da al llegar.
- **En la mesa** (el tráfico empaquetado con esbuild y corrido con node), del AG4 y del AG7, sacada por la frase y sacada como
  la saca el banco: la frase se dice a los 12,1 s de soltarla, echa a andar a la vez y antes no se mueve nada.

### Lo que queda

**La llegada a la GA 2, en el plan y en el juego.** Hecho en la H159. Con la geometría hecha, faltaba: que `puestosCandidatos` dé la GA 2 al llegar,
de día y a las avionetas que caben, y que la ruta acabe en `parada` y no en el puesto; que el juego pare ahí con el señalero,
pida apagar, enganche el tractor de cuna con la tarjeta de la baliza y empuje con `Remolque`, y que el vuelo se dé por acabado
en la parada y no en la W; y el banco, que hoy aparca en el AG1 y aparcaría en el AG7.

**Y el tráfico llegando a ella**, lo mismo con su `llegada` en `suelo-del-trafico.ts` y la GA 2 en su lista para llegar.
**Hecho en la H162.**

**El remolque hacia delante de la H153 gira más de 30°.** `remolqueHastaSuCalle` usa la cuenta de la vuelta a la raya, con la
rueda de morro hasta 70° (`DIRECCION_MAXIMA`, radio de 0,6 m): del AG4 tuerce de 109 a 151 en los tres primeros metros. El
manual del 172R pide 30 con vehículo. La llegada ya va a 30; la salida, no se ha tocado. **Hecho en la H160.**

## Enmienda (04-12-2026, H159): quien juega llega a la GA 2 de Los Rodeos, para en la W y el tractor lo mete de espaldas

### El caso

Lo primero del «Lo que queda» de la H158. Quien juega con el JAZ 20 o el JAZ 40 sale de la GA 2 remolcado hasta la W (H153), pero
al volver el plan le daba siempre el AG1: `puestosCandidatos` sin `paraSalir` quitaba la GA 2, porque llegar a ella pide parar en
la W, apagar y que el tractor lo meta de espaldas, y en el juego apagar en el puesto era acabar el vuelo (`terminarElVuelo`).

### Cómo acababa un vuelo

La raya de la vuelta acaba en el punto del puesto, que es donde para la rueda de morro. Parado a menos de 45 m de su final, la
fase es «en-puesto»; con el motor parado en el suelo después de volar, y fuera de la pista, «apagado». El señalero se planta en el
final de la raya si ese final es un puesto (`esUnPuesto`), y lleva la llegada hasta su seña de cortar motores. Al anunciarse
«apagado» sale «¡Vuelo terminado!» y se termina el vuelo en ese mismo fotograma.

### Decisión

1. **El plan da la GA 2 al llegar** (`puestosCandidatos`, `llegadaConTractorA`): los de `conTractorHasta` de aviación general en los
   que el tractor puede meter este avión de espaldas con las tres ruedas sobre el pavimento dibujado (`remolqueDesdeSuCalle`).
   De noche no están (H154) y el que no cabe tampoco (el JAZ 25, de 12,5 m: la W, hasta 12). Se elige con la regla de siempre, lo
   que menos se rueda, pero midiendo hasta donde para la rueda de morro en la W y no hasta el puesto (`metaDeLlegada`); y la raya
   acaba ahí. `llegadaConTractor` dice al juego a qué puesto va, dónde para y el empuje.
2. **El señalero, en la W** (`esUnPuesto`): esa parada cuenta como puesto, y él para ahí al avión, con sus señas hasta cortar motores.
3. **Apagar en la W no acaba el vuelo** (`engancharALaLlegada`). Al pasar a «apagado» con la rueda de morro a menos de 6 m de su
   punto, se engancha el tractor de cuna delante del morro, con el empuje de `remolqueDesdeSuCalle` desde donde se ha parado el
   avión (`desde`), o, si desde ahí no hay camino sobre el pavimento, el de la parada de la ficha. La tarjeta pide la baliza
   («vuelo.remolqueBaliza», grabada) y luego el tractor, con el dibujo del empuje, la flecha hacia atrás, y, desde la H163, «nos mete de
   espaldas en nuestro lugar», grabada (`vuelo.remolqueDeEspaldas`). Se pide con la llave o tocándola. El `Remolque` lo empuja hacia atrás
   (`Empuje.alPuesto`) con el motor parado, que no se puede arrancar mientras está enganchado; al dejarlo en el puesto, la fase se
   vuelve a anunciar, ahora con «¡Vuelo terminado!», y se termina el vuelo.
4. **Lo que no se dice**: ni «empezamos a empujar, ya pueden arrancar los motores» ni «desconecto, miren mi señal» de la persona de
   tierra, ni las de arrancar y rodar de la instructora, ni el «pushback approved» de la torre: son de salir. Sí «pongan el freno de
   aparcamiento», al dejarlo. Ninguna frase nueva.
5. **El banco** (`verificar-vuelo-entero.mjs`) hace lo que haría quien juega: al apagar en la W, la baliza y la llave, y espera a que
   el tractor lo deje. Si el plan dio la GA 2, comprueba que se enganchó, que empujó y paró, que el motor no se puso en marcha, que el
   vuelo no se terminó antes del puesto, que acabó a menos de medio metro de la parada y que ninguna rueda pisó fuera. Saca fotos del
   tractor al engancharse, cada cuatro segundos empujando y al dejarlo, y desde encima.

### Lo medido

- **Pruebas nuevas**, en `llegada-a-la-ga-2.test.ts`. El plan, de día, da la GA 2 al JAZ 20 por las dos cabeceras desde alguna
  doble raya, nunca al JAZ 25, y con el sol puesto nunca. Rodando la raya de vuelta con el JAZ 20 y el JAZ 40, por las dos
  cabeceras: le toca el AG7, la raya acaba en el punto de la W de la rueda de morro, a menos de medio metro, sin pisar fuera, y
  para mirando al oeste; desde donde ha parado, el tractor lo lleva siempre hacia atrás, con la rueda de morro sin pasar de 30°,
  hasta el punto del AG7 mirando como en la foto, con las tres ruedas sobre el pavimento. Sin el cambio fallan las cinco: la
  primera porque el plan no da la GA 2, y las otras cuatro porque no tiene `llegadaConTractor`.
- **Puestas al día, sin tocar sus umbrales**, las cuatro que decían que a la GA 2 no se llega: en
  `aviacion-general-de-los-rodeos`, la de los puestos de llegada (a la GA 2, solo el JAZ 20 y el JAZ 40) y la de la vuelta del
  AG1, que ahora se mira con el sol puesto, cuando la GA 2 está cerrada; en `noche-en-los-rodeos`, la del mismo plan de día, de
  noche y otra vez de día; y en `salidas-a-un-puesto`, la raya acaba en un puesto o en la parada de la W.
- **Las de los puestos, del remolque, del rodaje, del plan y del final del vuelo**, 29 ficheros y 506 pruebas, con
  `trafico-desde-la-ga-2`, `trafico-del-banco`, `noche-en-los-rodeos` y `aviacion-general-de-los-rodeos`: en verde, salvo esas
  cuatro antes de ponerlas al día.
- **Navegador**, `OGA_PUERTO=5693 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20`: 64 de 64
  comprobaciones y 4 sin medir; las 63 de antes y la nueva. Vuelve a la GA 2 y no al AG1: 3.596 m rodados sobre 3.827 trazados,
  en 337 s. El señalero lo para en la W y apaga con su seña de cortar, a 0 m de su sitio. El tractor se engancha, lo empuja 22,2
  m hacia atrás hasta el AG7, sin que el avión vaya nunca hacia delante, con el motor parado y sin ninguna rueda fuera, y lo deja
  a 0,00 m de la parada; el vuelo se termina ahí.
- **Lo que se vio en las fotos y se arregló**: el «alto» del señalero, que lleva prioridad y no caduca, se quedaba en la tarjeta
  todo el empuje y tapaba la de la baliza y la del tractor; se quita al enganchar. Y en «apagado» la tarjeta del tractor duraba
  los nueve segundos de la del final: ahora, hasta que se pide. Con el arreglo, el
  banco otra vez: 64 de 64 y 4 sin medir, y la tarjeta del tractor en las fotos del enganche y del empuje.
- **Vitest entero**, una vez y al final, en `--pool=threads`: 636 ficheros, 12.559 en verde, 31 saltadas y una pendiente; ninguna
  roja (2.122 s).

### Lo que queda

**El tráfico llegando a la GA 2 y el remolque hacia delante de la H153 a 30°**: ver el «Lo que queda» de la H158. El remolque a
30°, **hecho en la H160**; el tráfico llegando, **en la H162**.

**El tractor aparece enganchado.** Al apagar en la W el tractor está ya delante del morro, como en la salida de la H153; no llega
rodando desde la GA 2. El de la vuelta a la raya sí llega (`ALaRaya`), pero se engancha y empuja sin que nadie lo pida.
**Hecho en la H163**: viene rodando y espera enganchado a que se le pida.

**Y lo que viene después.** Si desde el puesto se abre otro tramo, la avioneta sale por sus medios: la salida remolcada de la H153
se prepara al empezar el vuelo, no desde donde acabó el anterior. **Hecho en la H160.**

## Enmienda (05-12-2026, H160): la retenida fuera de su puesto espera donde está, el tramo siguiente de la GA 2 sale remolcado, y el remolque hacia delante va a 30°

### El caso

Tres cosas. Un rojo del banco de la tanda 62, `OGA_PRISA=1 node scripts/ver-trafico-en-su-puesto.mjs` con la avioneta del AG4:
el tractor la llevaba 44,2 m hasta la W y se paraba allí con él puesto unos 32 s; luego la avioneta aparecía otra vez en su
puesto, al 131 y sin tractor, y después con otro tractor, al 109, y no rodaba. El banco daba «la suelta a 20,77 m del eje de la
W», «el tractor no la lleva hacia delante» y «suelta, no rueda»; el AG7, bien. Lo que dejó la H159 en su «Lo que queda»: si desde
la GA 2 se abría otro tramo, la avioneta salía por sus medios. Y lo de la H158: el remolque hacia delante de la H153 llevaba la
rueda de morro hasta 70°.

### Por qué volvía a su puesto

Se reprodujo sin navegador, con la frecuencia, el turno y el tráfico de Los Rodeos montados como en el juego, quien juega
parado en el AG1 y el banco hecho a mano (sentarla con `RETENIDO`, sacarla con «rodando»), a fotogramas de 1/60 s. En tres de
diez frecuencias sorteadas (cinco semillas por las dos cabeceras) pasa esto: el tractor la suelta en la W, se toma sus doce
segundos de arrancar (`PONE_EN_MARCHA`) y llama para rodar; pero viene uno a aterrizar que deja la pista por su doble raya, la torre la retiene, y
la llamada se dice «en su puesto», que el turno traduce en la marca de `RETENIDO`: la de quien espera en su puesto, con el
tope en él. `sinSaltar` le dejaba el recorrido y le ponía ese tope, y en el paso siguiente `recorrido = min(antes + puede,
tope)` la devolvía de golpe al puesto, sin tractor; la respuesta de la torre, con el recorrido en cero, le enganchaba otro
tractor allí. En el banco del navegador el salto vino al soltarla, con lo que la marca le llegó con el tractor todavía
puesto, y `empujar` hace `recorrido = min(e.hasta + 0,05, tope)`; por qué la frecuencia habló entonces no se ha visto, que en
la mesa la llamada espera siempre a que se vaya el tractor. Los 20,77 m del banco son los que hay del puesto a la W, y los
38 m «hacia atrás», el salto. Nadie la retiraba.

### Decisión

1. **Retenida, espera donde está** (`sinTopeDetras`, en `sinSaltar`). Un tope que queda por detrás de donde va el avión se pone
   donde está; y al que mueve el tractor, donde le suelte, un pelo pasado el empuje como en `empujar`. En su puesto, el tope
   sigue en él: la sentada por el banco o retenida antes del tractor espera enganchada en el puesto, como desde la H157. Vale
   también para el empuje de espaldas de los reactores, que tampoco tiene que volver al puesto si la torre lo retiene empujando.
   La avioneta retenida espera suelta en la W, con el motor en marcha, hasta que la torre la suelta (`RETENCION_MAXIMA` como
   mucho); nunca con el tractor puesto ni en su puesto otra vez.
2. **El tramo siguiente desde la GA 2, remolcado** (`salirRemolcadoDeDondeSeLlego`, en `toggleEngine`). Con el vuelo
   terminado en un puesto de `conTractorHasta`, la llave no arranca: guarda el tractor de la llegada, abre el tramo con el motor
   parado desde el puesto (`empezarOtroTramo`) y engancha el tractor que lo saca hacia delante (`prepararElRemolque`), con su
   tarjeta y su baliza, como al empezar el vuelo. Es lo que ya hacía `salirEmpujadoDeDondeSeLlego` desde un puesto de contacto.
   Y para llegar a la GA 2 habiendo salido de ella: el tractor de la salida, ya suelto, seguía en `remolque` todo el vuelo, y
   `engancharALaLlegada` no enganchaba el de la llegada con otro puesto; ahora el suelto se guarda y se engancha el nuevo. Lo
   enseñó el primer vuelo entero de esta enmienda, saliendo del AG4.
3. **El remolque hacia delante, a 30°** (`remolqueHastaSuCalle`). El camino más corto hacia delante con la rueda de morro como
   mucho a `GIRO_CON_TRACTOR`, un arco, una recta y otro arco (Dubins), hasta cada punto del eje de la W a 30 m del más cercano
   al puesto, mirando hacia la salida; con el centro del avión, como la llegada de la H158. Quien lo pide le da cómo mirar el
   pavimento (`sobreElPavimento`): el juego, `empujaSobrePavimento`; el tráfico, sus tres ruedas. Cabe hacia delante desde los
   cuatro puestos con los cuatro aviones: no hace falta llevarlo antes hacia atrás. Suelta en el punto de la W más cercano que
   cabe, así que el remolque es la mitad de largo.
4. **Los bancos.** `ver-trafico-en-su-puesto.mjs` espera más en la GA 2 (la retenida puede esperar en la W minutos), cuenta lo
   dicho en la frecuencia al soltarla, pide hacia delante al menos lo que hay de su puesto a la W, y si suelta no rueda, cuántos
   «hold position» se oyeron. `verificar-vuelo-entero.mjs`, al acabar en la GA 2, da la llave y mira que se engancha el tractor
   de la salida, hacia delante y con el motor parado.

Sin frases nuevas.

### Antes y después

El remolque hacia delante de cada puesto, en metros que anda el centro del avión, y lo más que gira la rueda de morro, medido
en el tren principal (lo que gira el rumbo por metro que anda, por la batalla, es la tangente de ese ángulo). Antes, el de la
H153 y la H157:

| Puesto | JAZ 20 | JAZ 40 | Avioneta | Bimotor | Suelta en | Mirando al |
|---|---|---|---|---|---|---|
| AG4 | 42,7 m, 20,7° | 43,7 m, 31,5° | 44,2 m, 18,3° | 44,0 m, 29,6° | (−1060,6, 603,9) | 098 |
| AG5 | 40,7 m, 11,0° | 41,7 m, 17,3° | 42,5 m, 9,9° | 42,5 m, 16,1° | (−1060,7, 603,9) | 098 |
| AG6 | 41,5 m, 23,8° | 42,5 m, 37,3° | 43,2 m, 21,7° | 43,0 m, 34,4° | (−1058,5, 603,7) | 094 |
| AG7 | 42,2 m, 19,0° | 43,5 m, 30,8° | 44,2 m, 17,9° | 44,0 m, 29,7° | (−1040,7, 602,0) | 095 |

Después:

| Puesto | JAZ 20 | JAZ 40 | Avioneta | Bimotor | Suelta en | Mirando al |
|---|---|---|---|---|---|---|
| AG4 | 19,5 m, 29,8° | 20,6 m, 29,9° | 21,0 m, 26,9° | 21,0 m, 29,9° | (−1083,1, 610,9) | 109 |
| AG5 | 17,4 m, 29,8° | 18,5 m, 29,9° | 19,2 m, 26,9° | 19,0 m, 29,9° | (−1083,1, 610,9) | 109 |
| AG6 | 20,7 m, 29,8° | 23,0 m, 29,9° | 22,6 m, 26,9° | 23,4 m, 29,9° | (−1078,2, 609,2) | 109 |
| AG7 | 20,9 m, 29,8° | 23,1 m, 29,9° | 22,8 m, 26,9° | 23,5 m, 29,9° | (−1064,1, 604,3) | 096 |

Los 70° eran lo que dejaba la cuenta (`DIRECCION_MAXIMA`), no lo que se llegaba a girar: medido así, el JAZ 40 y el bimotor
pasaban de 30 en el AG4, el AG6 y el AG7, hasta 37,3°; el JAZ 20 y la avioneta, no. Del AG4 al AG6 suelta ahora en el final
de la W, que es donde para quien llega a ellos (H158); el AG7, pasado su codo. La suelta del AG6 es la del JAZ 20; los demás,
a un par de metros por la misma raya.

### Lo medido

- **La mesa** (`banco.ts` y `adelante.ts`, empaquetadas con esbuild y corridas con node): con la frecuencia, el turno y el
  tráfico, las tres frecuencias que la devolvían a su puesto la dejan ahora en la W, de los cuatro puestos. Con la semilla 4,
  suelta a los 73 s, llama a los 85, se le dice que espere, y a los 262, cuando la torre la suelta, «rodando»,
  «hold short» y a los 360 «cleared for take-off»; con la 2 por la otra cabecera, a los 400 s seguía esperando en la W. Las
  dos tablas de arriba salen de `adelante.ts`, con el código de antes y con el de ahora.
- **Pruebas nuevas.** En `trafico-desde-la-ga-2.test.ts`, del AG4 y del AG7, retenida con el tractor tirando y retenida ya
  suelta y arrancada, a sesenta fotogramas por segundo: la suelta en la W, no vuelve a su puesto, no se le engancha otro
  tractor, espera donde la soltaron y con «rodando» rueda. Y la avioneta y el bimotor de cada puesto, a 30° como mucho. En
  `remolque-hasta-la-calle.test.ts`, el JAZ 20 y el JAZ 40 a 30° como mucho y sobre el pavimento. En
  `llegada-a-la-ga-2.test.ts`, el JAZ 20 y el JAZ 40 metidos de espaldas en el AG7 por las dos cabeceras: el puesto de la
  rueda de morro es de tractor hasta la W, el plan abre el tramo desde él, y el tractor lo saca hacia delante desde donde lo
  dejó el de la llegada hasta el eje de la W; y en el texto de `game.ts`, la llave pasa por `salirRemolcadoDeDondeSeLlego`
  antes de arrancar, y este guarda el tractor de la llegada, abre el tramo y engancha el de la salida, en ese orden. Sin el
  cambio (la copia de d59b896c con las pruebas nuevas) fallan cinco de las seis: la retenida, como el banco, «la suelta a
  20,77 m» de la W, que es su puesto; el bimotor del AG6 a 34,4°; el JAZ 40 del AG4 a 31,5°; y las dos del tramo siguiente,
  sin la llave. La del JAZ 20 a 30° pasa también sin él: no llegaba a 30.
- **Puestas al día**, tres comprobaciones que medían el largo del remolque de antes, de más de 40 m: en
  `remolque-hasta-la-calle.test.ts`, «más de 20 m»; en `trafico-desde-la-ga-2.test.ts`, «más de 30 m hacia delante» en el
  juego; y en `ver-trafico-en-su-puesto.mjs`, lo mismo. Ahora, al menos lo que hay del centro en el puesto al eje de la W.
  Las demás de esos ficheros, sin tocar: 22 en verde con el cambio.
- **Navegador**, con la Intel (ANGLE, Mesa Intel Iris Xe) y a tiempo real, `OGA_PUERTO=5693 OGA_GPU=1 OGA_PRISA=1 node
  scripts/ver-trafico-en-su-puesto.mjs carpeta sale:avioneta@AG4 sale:avioneta@AG5 sale:avioneta@AG6 sale:avioneta@AG7`, con
  quien juega en el AG1: los cuatro, bien.

  | Puesto | Con el tractor, hacia delante | Hacia atrás | Le suelta, del eje de la W | Echa a andar | Rueda sola |
  |---|---|---|---|---|---|
  | AG4 | 21,0 m | 0,00 m | 0,00 m, al 109 | a los 12,1 s | 139,9 m |
  | AG5 | 19,2 m | 0,00 m | 0,00 m, al 109 | a los 12,1 s | 141,8 m |
  | AG6 | 22,7 m | 0,00 m | 0,00 m, al 109 | a los 12,1 s | 138,9 m |
  | AG7 | 22,8 m | 0,00 m | 0,00 m, al 096 | a los 11,9 s | 137,4 m |

  En las fotos desde encima, a 6, 12 y 18 m el tractor de cuna va delante de la rueda de morro, y al soltarla está sola sobre
  la raya de la W. En esta tirada la torre no retuvo a ninguna: la espera en la W se ha visto en la mesa y en las pruebas, no en
  el navegador.
- **Y el de siempre, saliendo del AG4**, `OGA_PUERTO=5693 OGA_GPU=1 OGA_PUESTO=AG4 node scripts/verificar-vuelo-entero.mjs
  tenerife-norte guyrami 3 jaz-20`, con la comprobación nueva del tramo siguiente: 65. La primera vez, 63 de 65: sale del AG4
  con el remolque nuevo y del puesto a la doble raya de la E2 rueda 183 m en 46 s; vuelve a la GA 2 y para en la W con la seña
  de cortar, pero el tractor de la llegada no se enganchaba, porque el de la salida seguía en `remolque`, y la del tramo
  siguiente no se pudo mirar. Con el arreglo del punto 2, la segunda: el tractor se engancha a los 999 s, lo lleva 22,2 m de
  espaldas hasta el AG7 y lo deja a 0,00 m de la parada, y la llave engancha el de la salida, hacia delante y con el motor
  parado. Fallaron otras dos: la final estabilizada, que el piloto del banco bajó a 5,2 m/s de media (en la primera, a 1,5), y
  la de los galones, porque la llave del banco abría el tramo nuevo antes de leer la pantalla del final; esa llave va ahora lo
  último, como `deVuelta`. La tercera, 65 de 65 y 4 sin medir: del AG4 a la E2, 183 m rodados en
  46 s; vuelta a la GA 2, 3.603 m rodados sobre 3.837 trazados en 338 s; el tractor se engancha en la W, lo lleva 22,2 m de
  espaldas hasta el AG7 sin que vaya nunca hacia delante, con el motor parado y sin ninguna rueda fuera, y lo deja a 0,00 m de
  la parada; y la llave, con el vuelo ya contado, engancha el de la salida hacia delante con el motor parado.
- **Vitest entero**, una vez y al final, en `--pool=threads`: 636 ficheros, 12.563 en verde, 31 saltadas, una pendiente y dos
  rojas (2.150 s). Las dos rojas son las nuevas del tramo siguiente en `llegada-a-la-ga-2`, que miran el texto de `game.ts`:
  el arreglo de `engancharALaLlegada` y su comprobación entraron con el entero ya corriendo, y la prueba leyó el `game.ts` de
  antes del arreglo (la línea que esperaba no estaba). En verde, sin tocar sus umbrales, `trafico-desde-la-ga-2`,
  `noche-en-los-rodeos`, `aviacion-general-de-los-rodeos`, `trafico-del-banco`, `salidas-a-un-puesto` y las de los puestos,
  del remolque, del rodaje y del tráfico; salvo las tres comprobaciones del largo de antes, dichas arriba. Después, solas,
  `llegada-a-la-ga-2`, `trafico-desde-la-ga-2` y `remolque-hasta-la-calle` con el código de los commits: 22 en verde. El
  entero no se repitió.

### Lo que queda

**El tráfico llegando a la GA 2**, con su `llegada` en `suelo-del-trafico.ts`, la GA 2 en su lista para llegar, la parada en
la W y el tractor de espaldas, como quien juega desde la H159. No cupo en esta. **Hecho en la H162.**

**La retenida, en la W.** Espera suelta en la W, y la W solo lleva a la GA 2: quien llega a ella en ese rato la encuentra
delante. El juego no sabe que la torre la va a retener hasta que llama, ya remolcada y arrancada; en la mesa, una de esas
esperas pasó de los cinco minutos, con el que aterrizaba rodando hasta su puesto al otro lado del campo. **Hecho en la
H161**: retenida, espera en su puesto.

## Enmienda (05-12-2026, H161): la avioneta del tráfico retenida espera en su puesto, y no en la W

### El caso

Lo que dejó la H160 en su «Lo que queda». La avioneta del tráfico que la torre retenía después de sacarla el tractor
esperaba suelta en la W con el motor en marcha, y la W solo lleva a la GA 2, por la que llega quien juega desde la H159. Lo
de verdad: no se saca del puesto a quien no va a poder rodar; lo que se espera, se espera en el puesto.

### Cuándo la retiene la torre

En cada paso, no al llamar. `retenidos`, en `turno-de-pista.ts`, mira a todo aquel al que le toca «rodando» y le pregunta
al tráfico `quienDejaLaPistaPorSuRaya`: uno que aterriza, o quien juega, que dejará la pista por su doble raya o por algo de
su calle, y que llega al umbral antes de lo que ella tarda en rodar hasta la raya y despegar (`tiempoParaIrse`). Se sabe
en cualquier momento, también antes de remolcarla. Se retenía en la W por dos caminos:

1. **Retenida ya al tocarle.** La frecuencia no salta el turno del retenido: lo deja llamar y le contesta que espere. Pero
   antes pregunta a `todaviaNo`, y para la avioneta de la GA 2 eso es `remolcandoHastaSuCalle`, que la remolca y calla
   hasta soltarla y dejarla arrancar. La llamada «en su puesto» salía ya en la W.
2. **Retenida por uno que no contaba al sacarla.** La cuenta no tenía el minuto y medio del remolque, la suelta y el rato
   de arrancar. En la mesa de la H160, con la semilla 4 por la 12, EC-PBH canta su viento en cola a los 45,7 s, con la
   avioneta ya en la W soltándose; ella llama a los 85 y espera allí hasta los 262. Y el que va a llegar no se frena:
   `quienTapaSuSalida` miraba solo la doble raya del que sale, y no su calle.

### Decisión

1. **Retenida, en su puesto** (`remolcandoHastaSuCalle`). La frecuencia le dice a `todaviaNo` si la torre retiene a quien
   va a hablar. Retenida antes de sacarla, no se la saca: llama en su puesto, aparece en él con el tractor delante y el
   motor parado, y oye «hold position». Al soltarla, la llamada vuelve, y entonces se la remolca.
2. **La cuenta de la torre, con el remolque** (`SALE_REMOLCADA`, en `quienDejaLaPistaPorSuRaya`). A la que todavía no ha
   salido de su puesto se le suman 90 s: de que el tractor empieza a sacarla a que puede decir «rodando» van, en la mesa,
   76,2 s en el AG5, 78,0 en el AG4, 79,6 en el AG6 y 79,8 en el AG7, y queda margen por si el canal está cogido. Sacada,
   ya no se suma.
3. **El que llega espera a llamar mientras la sacan** (`quienTapaSuSalida`). Mientras la lleva el tractor o arranca, el que
   iba a cantar su primera llamada y saldría de la pista por algo de su calle espera, como ya esperaba el que saldría por
   la doble raya de otro que rueda. Lo que se espera es menos de minuto y medio.
4. **La palanca del banco** (`sacarDelPuestoParaBanco`, `esperaSuRemolque`). Le ponía el «rodando» al sacarla, y eso la
   remolcaba aunque la torre la fuera a retener. A la avioneta de la GA 2 ya no: la saca la frecuencia, cuando la torre la
   deja.
5. **Suelta, mirando como la dejó el tractor** (`PASADO_EL_REMOLQUE`). El primer banco de esta enmienda lo enseñó: al irse
   el tractor, la avioneta giraba de golpe, del 109 al 137 en el AG4 y del 96 al 79 en el AG7, y así se quedaba sus doce
   segundos de arrancar. El tope del remolque estaba en su último punto, y ahí el camino todavía mira como el último trozo
   del arco. Es lo que ya resolvía `empujar` soltando un pelo más allá: ahora el tope también está ahí. Sin banco podía
   pasar igual: el mismo tope lo tenía desde la H157 la marca del remolque (`REMOLCADO_HASTA_SU_CALLE`), la de quien sale
   sin banco; la palanca de antes, con su «rodando», ponía el tope en la doble raya, y por eso no se vio en el navegador.

Sin frases nuevas.

### Antes y después

En la mesa, la avioneta sentada en su puesto y uno traído a aterrizar antes de sacarla, por la 12:

| Puesto | Semilla | Antes, llama retenida | Antes, «rodando» | Después, llama retenida | Después, «rodando» |
|---|---|---|---|---|---|
| AG4 | 4 | a los 91,2 s, en la W | a los 219,7 s | a los 13,1 s, en su puesto con el tractor | a los 297,7 s |
| AG4 | 6 | a los 91,8 s, en la W | a los 219,7 s | a los 13,1 s, en su puesto con el tractor | a los 297,7 s |
| AG7 | 4 | a los 92,9 s, en la W | a los 219,6 s | a los 13,1 s, en su puesto con el tractor | a los 299,4 s |
| AG7 | 6 | a los 92,9 s, en la W | a los 219,6 s | a los 13,1 s, en su puesto con el tractor | a los 299,4 s |

Rueda unos 80 s más tarde que antes: lo que tarda el tractor en sacarla, que antes pasaba esperando en la W.

Y sacada por la palanca del banco sin traer a nadie (la mesa de la H160), a 60 pasos por segundo; en todas, el que
aparece a aterrizar lo hace mientras el tractor la saca:

| Puesto | Cabecera | Semilla | Antes | Después |
|---|---|---|---|---|
| AG4 | 12 | 2 | «rodando» a los 85,0 s | igual |
| AG4 | 12 | 4 | retenida en la W de los 85,0 a los 262,3 s | «rodando» a los 85,0; EC-PBH canta su viento en cola a los 89,1 y no a los 45,7 |
| AG4 | 30 | 2 y 4 | retenida en la W desde los 85,0 s, y a los 420 sigue | «rodando» a los 85,0 |
| AG7 | 12 | 2 | «rodando» a los 86,8 s | igual |
| AG7 | 12 | 4 | retenida en la W de los 86,8 a los 262,2 s | «rodando» a los 86,8 |
| AG7 | 30 | 2 y 4 | retenida en la W desde los 86,8 s, y a los 420 sigue | «rodando» a los 86,8 |

Y la mesa sin banco (`natural.ts`), el tráfico de Los Rodeos solo durante 900 s de juego, quien juega en el AG1, diez
semillas por las dos cabeceras. La GA 2 sale en tres de las veinte tiradas, todas por la 30 (en dos con el código de
antes). Lo más que una avioneta se queda quieta y suelta en la W:

| Semilla | Cabecera | Antes | Después |
|---|---|---|---|
| 2 | 30 | 140,1 s: llama retenida en la W a los 432,8 s y dice «rodando» a los 560,9 | 12,0 s: llama retenida en su puesto, con el tractor, a los 353,0, y dice «rodando» a los 640,8 |
| 8 | 30 | no sale de la GA 2 | llama retenida en su puesto, con el tractor, a los 887,5 s |
| 9 | 30 | 12,0 s | 12,0 s |

Los 12 s son su rato de arrancar (`PONE_EN_MARCHA`). Dos tiradas por la 12, la 2 y la 9, van muy despacio con el código
de antes y con el de ahora: en cuatro minutos de reloj no pasan de los 386 y los 410 s de juego, sin avioneta de la GA 2
a la vista. No se ha mirado por qué.

### Lo medido

- **Prueba nueva**, `retenida-en-su-puesto.test.ts`, dos, con la frecuencia, el turno y el tráfico como en la mesa y la
  palanca como la de `game.ts`, a 30 pasos por segundo. Con uno traído a aterrizar antes de sacarla, del AG4 y del AG7 y
  con dos semillas: su llamada retenida, en su puesto y con el tractor; nunca más de 18 s quieta y suelta en la W; y rueda.
  Y sacada sin nadie, del AG4 y del AG7, por las dos cabeceras y con dos semillas: lo mismo en la W. Las dos miran también
  que al irse el tractor no gire más de 3°. Sin el cambio (la copia de 5dc62ae5 con la prueba nueva) fallan las dos: la
  llamada retenida, a 21 m de su puesto, que es la W; y 117,9 s quieta en la W, del AG4 por la 12 con la semilla 4. La
  de los 3° entró después, y en la mesa sin navegador no gira ni sin el arreglo: la que lo ve es la del banco, abajo.
- **Navegador**, con la Intel (ANGLE, Mesa Intel Iris Xe) y a tiempo real, `OGA_PUERTO=5693 OGA_GPU=1 OGA_PRISA=1 node
  scripts/ver-trafico-en-su-puesto.mjs carpeta sale:avioneta@AG4 sale:avioneta@AG7`, con quien juega en el AG1. Ahora
  falla si al soltarla gira más de 3°. La primera tirada, con los puntos 1 a 4, enseñó el giro del punto 5; la segunda, con
  él, bien:

  | Puesto | Con el tractor, hacia delante | Hacia atrás | Le suelta, del eje de la W | Al soltarla, antes del punto 5 | Después | Echa a andar | Rueda sola |
  |---|---|---|---|---|---|---|---|
  | AG4 | 21,0 m | 0,00 m | 0,00 m | del 109 al 137 | al 109 | a los 12,1 s | 140,0 m |
  | AG7 | 22,8 m | 0,00 m | 0,00 m | del 96 al 79 | al 96 | a los 11,9 s | 138,8 m |

  En las fotos desde encima, sentada en su puesto con el tractor delante, y suelta sola sobre la raya de la W mirando por
  ella; antes del punto 5, torcida sobre la raya, 28° en el AG4 y 17° en el AG7. En esta tirada la torre no retuvo a
  ninguna: la espera en el puesto se ha visto en la mesa y en la prueba, no en el navegador.
- **Y el de siempre**, `OGA_PUERTO=5693 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20`,
  con el código de los cinco puntos: 65 de 65 comprobaciones y 4 sin medir. Del AG1 a la doble raya de la E2, 192 m
  trazados y 183 rodados en 44 s; vuelta a la GA 2, 3.592 m rodados sobre 3.827 trazados en 344 s; el señalero lo para en
  la W con la seña de cortar, el tractor se engancha a los 917,7 s, lo lleva 22,2 m de espaldas hasta el AG7 sin que vaya
  nunca hacia delante, con el motor parado y sin ninguna rueda fuera, y lo deja a 0,00 m de la parada; y la llave engancha
  el de la salida, hacia delante y con el motor parado. Como en la H160.
- **Vitest entero**, una vez y al final, en `--pool=threads`, con el código de los cinco puntos: 637 ficheros, 12.567 en
  verde, 31 saltadas, una pendiente y ninguna roja (1.946 s). En verde, sin tocar sus umbrales, `remolque-hasta-la-calle`,
  `trafico-desde-la-ga-2`, `llegada-a-la-ga-2`, `noche-en-los-rodeos`, `aviacion-general-de-los-rodeos`,
  `trafico-del-banco`, `salidas-a-un-puesto` y las de los puestos, del remolque, del rodaje y del tráfico.

### Lo que queda

**El tráfico llegando a la GA 2**, de día y a las avionetas que caben, como quien juega desde la H159. No cupo en esta. Lo
que pide: en `suelo-del-trafico.ts`, que `llegada` reciba si se deja remolcar y sume a sus candidatos los de la GA 2 en los
que `remolqueDesdeSuCalle` mete al avión con las tres ruedas en el pavimento, con la ruta acabando en `parada`; y que diga
el empuje. En `trafico.ts`, una marca de llegada que acaba en la parada de la W, el motor parado ahí, el `Remolque` con ese
empuje hacia atrás (`Empuje.alPuesto`) y, al dejarla, aparcada como las demás. Y que no se cruce con quien juega en la W,
que es de una sola mano: la W, ocupada mientras uno la rueda o le empujan en ella. Sin frases nuevas: su «pista libre» y
nada más. **Hecho en la H162.**

**Con quien juega volando, sin medir.** La mesa y la prueba lo tienen parado en el AG1. La cuenta de la torre le incluye
como antes, con lo que le falta desde el circuito, y con los 90 s del remolque; si en ese rato le cambia lo que le falta,
por una frustrada o un circuito más corto, la puede retener ya fuera, en la W. No se ha visto. **Mirado en la H163**: no la
retiene por ti, que volviendo no pasas por su doble raya; ver allí.

## Enmienda (05-12-2026, H162): el tráfico llega a la GA 2 de Los Rodeos, para en la W y el tractor lo mete de espaldas

### El caso

Lo que dejaron la H155 a la H161 en su «Lo que queda». La avioneta y el bimotor del tráfico salen de la GA 2 remolcados
hasta la W desde la H157, y quien juega llega a ella desde la H159; el tráfico, al llegar, no: `llegada` no tenía la GA 2
en su lista. Hoy, de día, la avioneta llega al AG2 por las dos cabeceras (por la 12, 544 m de la salida de pista al puesto;
por la 30, 2.302 m), y de noche al 19, como manda la H154. En Los Rodeos no vuela el bimotor del tráfico: `tiposDelCampo`
da el turbohélice, el reactor y la avioneta.

### Decisión

1. **La GA 2, en la lista para llegar** (`llegada`, `remolcablesParaLlegar`, en `suelo-del-trafico.ts`). `llegada` recibe si
   el avión se deja remolcar, y suma los puestos de la GA 2 en los que `remolqueDesdeSuCalle` lo mete de espaldas con las
   tres ruedas en el pavimento dibujado, con la batalla de su dibujo y la media vía del JAZ 20 o del JAZ 40, como el
   remolque hacia delante de la H160 (`PorSusRuedas`). Se rueda hasta donde para la rueda de morro en la W y no hasta el
   puesto, como en el plan de quien juega (`metaDeLlegada`). Del AG4 al AG6 esa parada es la misma, el final de la W: el
   puesto se lleva aparte. De noche no están (H154). Con la regla de siempre, al que menos se rueda, le toca el AG7 por
   las dos cabeceras: por la 12, 514,7 m hasta la parada; por la 30, 2.155,7 m.
2. **El camino sigue por el empuje** (`LlegadaConTractor`). De la parada al puesto, el camino es el del tractor, de
   espaldas, y así el puesto que ocupa (`puestoDe`) es el de la GA 2, mirando como aparca, y no el de la W. Se dice en qué
   metro para y en cuál entra en la W.
3. **En el juego** (`engancharAlLlegar`, `meterDeEspaldas`, en `trafico.ts`). En la parada se queda quieta, con las luces de
   aparcada, que son las del motor parado. A los seis segundos (`APAGA_Y_ENGANCHA`), el tractor de cuna, delante del morro,
   la empuja hacia atrás con el `Remolque` de `Empuje.alPuesto`. Suelta, queda aparcada al final del camino como los demás
   que llegan, y se retira igual. Una llamada no le quita el tractor (`engancharOSoltar`).
4. **La W, de una sola mano** (`laWOcupada`). La tiene quien está en ella, rodando, parado o empujado; la que sale de la GA 2
   desde que se enciende su baliza hasta que arranca suelta; y quien juega, en ella o saliendo de un puesto de la GA 2 con el
   tractor. El que llega espera 12 m antes de entrar (`ANTES_DE_LA_W`) si la tiene otro, como el que espera fuera de un
   tramo que no es suyo. La que va a salir de la GA 2 espera en su puesto, enganchada y con el motor parado, mientras uno que
   ya ha tomado tierra va a la W: la calle por la que se entra en ella es la misma por la que se sale.
5. **La torre no retiene por la que ya está en la W** (`quienDejaLaPistaPorSuRaya`). La que ha llegado a la parada, o ya está
   metida, no cuenta como una que deja la pista: lo que le queda es el empuje, y la W se reparte en tierra.

Sin frases nuevas.

### Lo que se vio por el camino

- **Una aparcada en el AG7 retenía para siempre a la del AG4.** `quienDejaLaPistaPorSuRaya` mira lo que le queda de camino a
  cada uno que llega, hasta el final, y el final del que está en el AG7 cae a menos de `PASA_A_TU_LADO` de la calle del AG4.
  Hasta que se retiraba, a los 372 s. Es el punto 5.
- **Su puesto, a 6,4 m del AG7.** `puestoDe` sacaba el rumbo del último trozo del camino, que en el empuje va hacia atrás,
  y ponía la rueda de morro al otro lado del centro. Ahora, con el rumbo con que la deja el tractor.
- **De frente fuera de la W.** En la primera versión, la que salía esperaba al que llegaba solo cuando este estaba a 150 m
  de la W. En la mesa sin torre, sacada a los 150 s, salió antes; el que llegaba esperó fuera de la W, en la calle por la que
  ella salía, y a los 312 s se retiró por atasco. Es el final del punto 4.
- **La prueba de la H161 sin tus alas.** `retenida-en-su-puesto` pasaba tu puesto sin semiala, y `puestoLibre` daba todos por
  cogidos (`NaN`): el que llegaba se buscaba puesto sin mirar a los demás, y desde esta enmienda iba al AG7 con la otra
  sentada en él. Ahora lleva la del JAZ 20, como `game.ts`.

### Lo medido

- **En la mesa** (`llega.ts`: la frecuencia, el turno y el tráfico de Los Rodeos como en el juego, a 30 pasos por segundo,
  la avioneta traída a aterrizar a un puesto con la palanca de la H152):

  | Puesto | Cabecera | Quien juega | Para en la W | Con el tractor, atrás | Adelante | Acaba, del punto | Aparcada al | En la W | Quieta y suelta en ella |
  |---|---|---|---|---|---|---|---|---|---|
  | AG7 | 12 | AG1 | a los 225,5 s | 23,2 m | 0,04 m | 0,00 m | 020 | 46,3 s | 0 s |
  | AG7 | 30 | AG1 | a los 494,5 s | 23,2 m | 0,19 m | 0,00 m | 020 | 46,5 s | 0 s |
  | AG4 | 12 | AG1 | a los 227,9 s | 27,6 m | 0,02 m | 0,00 m | 109 | 52,6 s | 0 s |
  | AG7 | 12 | AG5 | a los 225,5 s | 23,2 m | 0,04 m | 0,00 m | 020 | 46,3 s | 0 s |
  | AG4 | 12 | AG7 | a los 227,9 s | 27,6 m | 0,02 m | 0,00 m | 109 | 52,6 s | 0 s |

  Con quien juega parado en la W, frente al AG7, la que va al AG4 espera fuera todo el rato (330 s) y no entra. Y con otra
  sentada en la GA 2 y sacada cuando viene la primera, por la 12:

  | Llega a | Sale de | Semilla | Sacada | «Hold position», en su puesto | La otra sale de la W | Con el tractor, ya a 5 o 10 m | «Rodando» |
  |---|---|---|---|---|---|---|---|
  | AG7 | AG4 | 4 | a los 150 s | a los 154,3 s | a los 248,5 s | a los 260,0 s | a los 326,5 s |
  | AG4 | AG7 | 2 | a los 190 s | a los 194,3 s | a los 254,8 s | a los 285,7 s | a los 348,4 s |

  Nadie se queda quieto y suelto en la W más que los doce segundos de arrancar de la que sale.
- **Prueba nueva**, `trafico-a-la-ga-2.test.ts`, cinco. De día, la avioneta y el bimotor, por las dos cabeceras: llegan a
  un puesto de la GA 2, mirando como aparca; paran con la rueda de morro en el eje de la W y de ahí el empuje va siempre hacia
  atrás, con las tres ruedas en el pavimento; de noche y el turbohélice, no. En el juego: se le engancha el tractor con la
  rueda de morro en la W, mirando al oeste, la lleva más de 20 m hacia atrás y menos de 0,3 hacia delante, y la deja en el
  AG7 a menos de medio metro y 3°, donde ya no se mueve; su puesto es el AG7 desde que se le traza, y otra que llega no va a
  él. Con quien juega parado en la W, la que llega no entra hasta que se va, y aparca. Y con otra saliendo del AG4, sacada a
  los 150, 200 y 230 s: nunca dos en la W, las dos acaban donde van, y ninguna quieta y suelta en ella más de 15 s. Sin el
  cambio (los fuentes de e7da7e45) fallan las cinco, y la de `trafico-del-banco` puesta al día; sin el punto 4 solo, fallan
  las dos de la W: 47,7 s en ella contigo dentro, y 94,9 s dos en ella.
- **Puestas al día.** En `trafico-del-banco`, sin pedirlo llega al AG7 y no al AG2: es el que menos se rueda desde que la GA 2
  está en la lista. En `retenida-en-su-puesto`, tu puesto con tus alas (arriba); sus umbrales y su duración, sin tocar.
- **Las relacionadas**, 35 ficheros (las de los puestos, del remolque, del rodaje y del tráfico, con `remolque-hasta-la-calle`,
  `trafico-desde-la-ga-2`, `llegada-a-la-ga-2`, `retenida-en-su-puesto`, `noche-en-los-rodeos`,
  `aviacion-general-de-los-rodeos`, `trafico-del-banco` y `salidas-a-un-puesto`): 768 en verde y una saltada, y la nueva con
  un fallo suyo, el reloj de la quieta, que empezaba en `NaN`; arreglado, cinco en verde.
- **Navegador**, con la Intel (ANGLE, Mesa Intel Iris Xe) y a tiempo real, `OGA_PUERTO=5693 OGA_GPU=1 OGA_PRISA=1 node
  scripts/ver-trafico-en-su-puesto.mjs carpeta llega:avioneta@AG7 llega:avioneta@AG4 sale:avioneta@AG4 sale:avioneta@AG7`,
  con quien juega en el AG1. Llegando a la GA 2, el guion mira ahora que se le engancha el tractor en el eje de la W, que la
  lleva de espaldas y nada hacia delante, que acaba en el puesto mirando como aparca y que no se queda quieta y suelta en
  la W, con fotos al engancharla, empujándola y aparcada.

  | Caso | Enganchada en | Mirando al | Con el tractor, atrás | Adelante | Acaba, del punto | Aparcada al | Quieta y suelta en la W |
  |---|---|---|---|---|---|---|---|
  | Llega al AG7 | el codo de la W, (−1066,9, 605,3), rueda de morro a 0,00 m de su eje | 289 | 23,2 m | 0,00 m | 0,00 m | 020 | 0 s |
  | Llega al AG4 | el final de la W, (−1083,0, 610,9) | 289 | 27,6 m | 0,00 m | 0,00 m | 109 | 0 s |

  Saliendo, como en la H161: del AG4, 21,0 m hacia delante, suelta a 0,00 m del eje de la W al 109, echa a andar a los
  12,1 s y rueda sola 139,7 m; del AG7, 22,8 m, 0,00 m al 096, 12,1 s y 137,2 m. En las fotos desde encima, el tractor de
  cuna delante del morro en la W, la avioneta de espaldas hacia su puesto, y aparcada sola en él. **La única queja del
  banco era del propio banco**: en el AG4 pedía la rueda de morro a menos de un metro del eje de la W, y la parada del AG4
  es la de la H158, con el centro en el final de la W y la rueda de morro 3,09 m más allá de donde acaba su raya, sobre el
  pavimento. Ahora mira el centro, como `remolqueDesdeSuCalle`; no se ha vuelto a pasar.
- **Y el de siempre**, `OGA_PUERTO=5693 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20`: 65
  de 65 comprobaciones y 4 sin medir. Del AG1 a la doble raya de la E2, 192 m trazados y 183 rodados en 44 s; vuelta a la
  GA 2, 3.588 m rodados sobre 3.826 trazados en 344 s; el tractor se engancha en la W a los 923,9 s, lo lleva 22,2 m de
  espaldas hasta el AG7 sin que vaya nunca hacia delante, con el motor parado y sin ninguna rueda fuera, y lo deja a 0,00 m
  de la parada; y la llave engancha el de la salida, hacia delante y con el motor parado. Como en la H161.
- **Vitest entero**, una vez y al final, en `--pool=threads`, con el código de 00ba2923: 638 ficheros, 12.572 en verde, 31
  saltadas, una pendiente y ninguna roja (2.003 s). El cambio del banco del punto de arriba entró después, y es solo del
  guion del navegador.

### Lo que queda

**El tractor llega ya enganchado.** Como a quien juega (H159): aparece delante del morro al parar en la W, no viene rodando
desde la GA 2. **Hecho en la H163.**

**La espera fuera de la W cae en la calle por la que se sale de ella.** Si la que sale ya estaba en la W cuando el que llega
toma tierra, él espera a 12 m de la entrada, y ella sale por ahí. En el juego no se ha visto: la torre no la deja salir con
uno que va a dejar la pista por su calle (H161), y eso es antes de tomar tierra. Sin torre, en la mesa, se retiraba por
atasco. Sigue sin medir en la H163: en su mesa no llegó nadie a la GA 2 mientras sacaban a la otra.

**Con quien juega volando, sin medir**, como en la H161. **Mirado en la H163**: ver allí.

## Enmienda (05-12-2026, H163): la tarjeta del tractor de la GA 2 con su voz, y el tractor de la llegada que viene rodando

### El caso

Lo que dejaron la H153, la H159, la H161 y la H162 en su «Lo que queda». La tarjeta del tractor de la GA 2 decía «Tocá el
tractor: nos lleva a la raya» (`vuelo.tractorALaRaya.tarjeta`) al salir hacia delante y al llegar de espaldas. Esa clave
estaba apartada de la lista de grabar: en el Brave de Linux, que no tiene voces del sistema, la tarjeta no sonaba, y quien no
lee no sabía qué hacer. Tampoco decía lo que pasa: que al salir el motor se arranca cuando el tractor se va, y que al llegar
nos mete de espaldas en el puesto. Y el tractor de la llegada aparecía enganchado delante del morro en el mismo fotograma en
que se apagaba en la W, a quien juega (H159) y a la avioneta del tráfico (H162).

### Dónde espera el tractor

En la ortofoto PNOA de la H153 (IGN, CC BY 4.0, a 13 cm por píxel) no se ve un tractor aparcado que se pueda señalar: uno de
cuna, de 3 por 1,5 m, son 23 por 11 píxeles, y lo único de ese tamaño es una furgoneta blanca en la puerta del hangar del
aeroclub, al norte de la GA 2, en (−1094, 648). Lo que sí se ve es el carril de vehículos de dos rayas a trazos que baja de
ese hangar por x −1090, por delante de los morros del AG4 y el AG5, y tuerce al este hacia la W (lo leyó la H153). El tractor
sale de la losa delante de la puerta del hangar y baja por ese carril. Es lo que da la foto, y se escribe así.

### Decisión

1. **Dos frases, grabadas** con la voz de la instructora (`eleven_multilingual_v2`), horneadas y al final del guion, para no
   renumerar lo grabado. El guaraní no se toca. Suenan por donde suena cualquier tarjeta de fase, como `vuelo.remolque`.

   | Clave | Cuándo | Castellano | Inglés | Caracteres | Toma |
   |---|---|---|---|---|---|
   | `vuelo.remolqueHaciaDelante` | al salir de la GA 2 | «Tocá el tractor: nos lleva hasta la calle, y arrancamos cuando se va» | «Tap the tug: it tows us to the taxiway, and we start up once it's gone» | 68 | 3,3 s |
   | `vuelo.remolqueDeEspaldas` | al llegar a ella | «Tocá el tractor: nos mete de espaldas en nuestro lugar» | «Tap the tug: it pushes us back into our stand» | 54 | 2,7 s |

   De 19,7 a 20,6 caracteres por segundo; `vuelo.remolque` va a 18,7 y `vuelo.remolqueBaliza` a 21,0. «Arrancamos» y no
   «arrancá el motor», que el JAZ 40 lleva dos. `vuelo.tractorALaRaya.tarjeta` se queda para la vuelta a la raya, sin voz.
2. **Por dónde viene el tractor, en la ficha** (`tractorViene` en los cuatro puestos de la GA 2, con la receta de
   `puestos-del-aip.mjs`, que junta la ficha igual que a mano): de (−1086, 641), delante de la puerta del hangar, a
   (−1085, 619), por el carril.
3. **El tractor viene rodando** (`VieneRodando` en `Remolque`, `porDondeVieneElTractor`): de ahí hasta seis metros delante
   del morro (`RECULA_EN_LA_CALLE`), mirando hacia donde va a empujar, y recula hasta la rueda; se engancha (seis segundos) y
   espera a que se le pida, como en el puesto. Los doce metros de la vuelta a la raya lo paraban junto a la punta del ala del
   AG5. No se acerca con la hélice girando (`puedeLlegar`). Si su camino pisara fuera del pavimento dibujado o pasara a menos
   de 2,5 m del fuselaje o del ala de quien pudiera estar en otro puesto de la GA 2 (`tractorSinPisarANadie`), aparece
   enganchado, como antes.
4. **Mientras viene, la tarjeta no se toca** (`sinTocar`): sin tecla ni acción, la llave no lo pide y la instructora no la
   dice, que diría «tocá el tractor» de algo que no se puede tocar. La baliza se puede encender ya. Enganchado, la tarjeta
   con la llave, y entonces se dice (`viene` en `LoDelRemolque`).
5. **Al tráfico, lo mismo** (`tractorQueViene` en el suelo del tráfico, `engancharAlLlegar`): el camino es el mismo, y empuja
   cuando se ha enganchado y han pasado sus seis segundos de apagar (`APAGA_Y_ENGANCHA`), que ahora cuentan mientras viene.

### Lo que tarda

Medido en la mesa (`viene.ts`), del apagado a enganchado, con el JAZ 20 y el JAZ 40:

| Puesto | Camino del tractor | Llega delante del morro | Enganchado | Lo más cerca que pasa del punto de otro puesto |
|---|---|---|---|---|
| AG4 | 36,0 m | a los 13,5 s | a los 19,5 s | 9,4 m |
| AG5 y AG6 | 36,0 m | a los 13,5 s | a los 19,5 s | 7,6 m |
| AG7 | 43,0 m (40,3 el JAZ 40) | a los 15,2 s | a los 21,3 s | 7,6 m |

La W queda ocupada esos veinte segundos más. En `retenida-en-su-puesto`, la avioneta del AG4 que espera a que entre la que
llega al AG7 rodaba sus cien metros a los 334,8 s, y la prueba miraba hasta los 340; ahora, a los 349,7 y 353,6. La ventana
de la prueba, a 400 s; sus umbrales, iguales.

### La W con quien juega volando

En la mesa (`w-volando.ts`: la frecuencia, el turno y el tráfico de Los Rodeos como en el juego, a 30 pasos por segundo),
la avioneta sentada en el AG4 o en el AG7 y sacada con la palanca del banco, y quien juega volando hacia el umbral, que
vuelve a la GA 2 (su raya, la de una avioneta que llega a ella, acaba en el AG7). Tres maniobras mientras la remolcan: sin
ninguna, a 150 s del umbral; una frustrada, a 120 s del umbral y a los 30 s de sacarla, que le deja 210 s más; y un circuito
más corto, a 240 s del umbral, que a los 30 o a los 60 s de sacarla se acorta 90 s. Por las dos cabeceras, con las semillas
2 y 4: 32 tiradas de 420 s.

| Puesto | Tiradas | La torre la retiene en su puesto | La retiene ya en la W | Quieta y suelta en la W | Alguien atascado o retirado |
|---|---|---|---|---|---|
| AG4 | 16 | 0 | 0 | 12,0 s en todas | nadie; no hubo otro en tierra |
| AG7 | 16 | 0 | 0 | 12,0 s en todas | nadie; no hubo otro en tierra |

Los 12 s son su rato de arrancar (`PONE_EN_MARCHA`). No la retiene nunca por quien juega, y no por suerte: la torre retiene
por ti a quien tiene su doble raya en tu salida de la pista (`quienDejaLaPistaPorSuRaya`, a menos de `PASA_A_TU_LADO`), y la
de la avioneta de la GA 2 está en la cabecera por la que se despega. Quien vuelve a la GA 2, o a la GA 1, no pasa por ella:
en ninguna de las 32 la retuvo, ni en ocho tiradas más con quien juega a 40 s del umbral al sacarla, frenando a 300, 900,
1.500 y 2.200 m, por las dos cabeceras; mirado cada cinco segundos en una de ellas, `quienDejaLaPistaPorSuRaya` da `null`. El cruce con
ella se resuelve en su doble raya, con su «hold short», y en la W, que es de una sola mano (H162). **Esto no prueba que la mesa
vea una retención por quien juega**: no hay un caso que la dé, y un «no pasa» sin él vale lo que vale. Lo que sí dice es que la
regla de la torre no mira la W.

### Lo medido

- **Prueba nueva**, `tractor-que-viene-a-la-w.test.ts`, cinco. La tarjeta: las dos claves en castellano y en inglés, en la
  lista de grabar con la voz de la instructora, horneadas con su receta, de menos de setenta letras y de menos de 21 por
  segundo, y `tarjetaDelRemolque` las usa y ya no usa `vuelo.tractorALaRaya.tarjeta`. La ficha: los cuatro puestos dicen por
  dónde viene, sobre el pavimento. Con el JAZ 20 y el JAZ 40 en cada puesto: el tractor empieza «llegando» a más de 20 m de
  la rueda de morro, viene sobre el pavimento y a más de 4 m del punto de otro puesto, con la persona subida y el avión
  quieto; se engancha a los seis segundos de llegar y espera enganchado hasta que se le pide, y entonces lo mete. En el
  texto de `game.ts`, el enganche de la llegada usa la ficha, la tarjeta va sin tocar mientras viene y el tractor no se
  acerca con la hélice girando. Y la avioneta del tráfico que llega al AG7: el tractor aparece llegando a más de 20 m, ella
  no se mueve hasta que se engancha, que tarda más de once segundos, y acaba en el AG7. Sin el cambio (los fuentes de
  f88afdbb con la prueba nueva) fallan las cinco: la tarjeta, sin las claves; la ficha y el tractor, sin
  `porDondeVieneElTractor`; el texto de `game.ts`; y la del tráfico, porque `porDentro` no daba el tractor, que es lo que mira.
- **Las relacionadas**, 43 ficheros (los 35 de la H162 y `guion-grabado`, `por-grabar`, `la-tarjeta-que-se-repone`,
  `puestos-del-aip`, `i18n`, `sin-puntos-medios`, `sin-desdoblar`, `motores` y la nueva): 815 en verde, una saltada y una
  roja, `retenida-en-su-puesto`, por su ventana de 340 s (arriba). Con la ventana a 400, sus dos en verde, y la nueva y
  `trafico-a-la-ga-2`, también. `npm run voces`, 130 de 130.
- **La receta de la ficha**, `node scripts/puestos-del-aip.mjs juntar GCXO`: sale igual que la ficha escrita a mano.
- **Navegador**, con `OGA_GPU=1`, `OGA_PUESTO=AG4 OGA_PUERTO=5693 node scripts/verificar-vuelo-entero.mjs tenerife-norte
  guyrami 3 jaz-20`, que sale de la GA 2 y vuelve a ella. El banco mira ahora que la tarjeta del tractor suena entera con la voz
  de la instructora al salir y al llegar, y que el tractor de la llegada viene rodando: aparece a más de 15 m, pasa por
  «llegando» y «enganchando», y con la llave tocada mientras viene ni arranca el motor ni pide el empuje. Saca una foto cada
  cuatro segundos mientras viene.

  | Tirada | Código | Comprobaciones | Al salir, «nos lleva hasta la calle» | Al llegar, «nos mete de espaldas» | Tractor al apagar | Enganchado |
  |---|---|---|---|---|---|---|
  | 1 | 9874d59f | 70 de 71, 3 sin medir | sonó entera | no sonó: caducó esperando turno | a 40,3 m | a los 25,7 s de apagar |
  | 2 | 9464767e | 69 de 71, 3 sin medir | sonó entera | sonó entera | a 40,3 m | a los 25,7 s de apagar |

  La primera enseñó el punto 4 tal como está: la tarjeta salía con la baliza, el tractor todavía viniendo, y la frase esperó
  detrás de lo que se dice al apagar hasta caducar. Ahora se dice al engancharse. En las dos, el tractor lo mete de espaldas
  22,2 m hasta el AG7, sin ir nunca hacia delante, con el motor parado y sin ninguna rueda fuera, lo deja a 0,00 m de la
  parada, y la llave engancha el de la salida hacia delante; del AG4 a la doble raya, 183 m rodados en 46 s, y de vuelta
  3.633 y 3.597 m rodados. En la segunda fallaron dos que no son de esto y que en la primera pasaron: la final
  estabilizada, a 17,7 m de la senda con 15,7 de margen, que es del piloto del banco, y la de la condicional, con EC-HHN a
  0 m detrás en «autorizado» a los 215 s. En las fotos desde encima, el tractor baja del hangar, se para delante del morro,
  recula, y empuja con la persona al lado. Los 25,7 s son los 21,3 de la mesa y lo que tarda la hélice en pararse, que
  el tractor no se acerca antes.
- **Y el tráfico**, con la Intel (ANGLE, Mesa Intel Iris Xe) y a tiempo real, `OGA_PUERTO=5693 OGA_GPU=1 OGA_PRISA=1 node
  scripts/ver-trafico-en-su-puesto.mjs carpeta llega:avioneta@AG7 sale:avioneta@AG4`, con quien juega en el AG1. Llegando,
  para en el codo de la W, (−1066,9, 605,3), al 289, con la rueda de morro a 0,00 m de su eje; el tractor aparece llegando en
  (−1086,0, 640,3), a 39,8 m, baja, la mete 23,2 m de espaldas y nada hacia delante, y la deja a 0,00 m del punto del AG7, al
  020, sin quedarse quieta y suelta en la W. Saliendo del AG4, como en la H162: 21,0 m hacia delante, suelta a 0,00 m del eje
  de la W al 109, echa a andar a los 12,0 s y rueda sola 140,1 m. La única queja del banco era suya: buscaba la fase
  «enganchado», que en el tráfico dura un fotograma cuando sus seis segundos de apagar ya pasaron mientras el tractor venía;
  ahora vale también empujando. No se ha vuelto a pasar.
- **El vuelo entero desde el AG1**, no: no cupo en el tope de tiempo.
- **Vitest entero**, no. Se lanzó con el código del primer commit y se cortó a los tres minutos, para dejar sitio en el ring
  al navegador, que no lo tenía; detrás no cabía en el tope de tiempo. Las relacionadas, sí (arriba).

### Lo que queda

**La espera fuera de la W cae en la calle por la que se sale de ella** (H162): sin medir.

**Con quien juega volando**: la mesa no ve una retención por quien juega (arriba). Si se quiere el número, hace falta antes un
caso en el que la torre la retenga por ti, con tu salida pasando por su doble raya.

## Enmienda (05-12-2026, H164): del 28 al 38 de Los Rodeos, en la ficha, y los turbohélices saliendo de ellos por sus medios

### El caso

Lo que dejaron escrito la H103 y la H105. La PDC 1.2 de Los Rodeos publica 45 puestos, y la ficha traía del 11 al 17 y del 19 al 26,
de OpenStreetMap, y la aviación general, que la H105 sacó de la carta. Faltaban del 28 al 38, en la punta oeste de la plataforma
comercial, que son casi todos de salida autónoma, y del 2 al 10 y el 27, en retroceso. Nadie salía ni llegaba a ellos, y los
turbohélices de quien juega salían del 19 por las dos cabeceras.

### Lo que publica el AIP

La PDC, bajada de ENAIRE el 05-12-2026 (`LE_AD_2_GCXO_PDC_1_en.pdf`, cuatro hojas), y el AD 2 de la H154.

- **AD 2-GCXO PDC 1.2 (WEF 06-AUG-26)**: del 28 al 38, de B3XM salvo el 29, el 31 y el 33, de AT72. Salida «A-R» en el 28, el 30, el 32 y
  del 35 al 38; «A» en el 34; «R» en el 29, el 31 y el 33. «INCOMP.» 28 con 35, 30 con 36, 32 con 37 y 34 con 38, que la ficha ya tenía (H106).
- **PDC 1.3**: (4) «Exit via push-back until Z and autonomous exit until R», en el 26, el 27, el 29 y el 31; (5) «Possibility of autonomous exit
  until R or exit via push-back until Z», en el 28, el 30 y el 32; (6) «Possibility of autonomous exit until Z or exit via push-back until R», del 35
  al 38.
- **Casilla 20.1.2 (AMDT 413/26, 26-NOV-26)**: C, «autonomous exit parking positions to TWY R (PRKG 28, 30, 32 and 34), (…) to TWY Z
  (PRKG 35, 36, 37 and 38)»; F, «autonomous departures from PRKG 35, 36, 37 and 38 shall (…) enter TWY R via TWY Z at Z1 point»; G, el
  empuje a la Z del 28 al 34 se permite, «but priority will be given to autonomous exits from these stands to TWY R».
- **Casilla 20.1.3**: E, a los del 35 al 38 se entra desde la ABL; G, del 25 al 34, con el «FOLLOW ME» esperando en el Z1.

### Lo que se ve

Puestos en los metros de la ficha, cada pareja incompatible está en una sola recta, a 15,4 m, del 019,6 al 020,5: perpendicular a la R,
que va al 290,7. Del 28 al 34 la parada queda a 64 m del eje de la R; del 35 al 38, a 80; la Z, a unos 124. Es una fila con dos maneras
de aparcar, y la salida y la llegada del AIP dicen cuál es cuál: del 28 al 34 se entra desde la Z y se aparca mirando a la R, a la que
se sale hacia delante; del 35 al 38, al revés. Son de paso, como los AG de Tenerife Sur (H97). El 29, el 31 y el 33 están en el borde
norte, al otro lado de la Z, mirando al norte.

En la ortofoto PNOA de máxima actualidad (IGN, CC BY 4.0), a 13 cm por píxel, la fila es hormigón liso y sin aviones. Se ven rayas
viejas, finas y al 020, una por el 34 y el 38, y rótulos de otra numeración más al norte: la foto es anterior a la PDC de agosto.
El rumbo de aparcado sale de la recta de cada pareja, y coincide con esas rayas. Los once caen en la plataforma comercial de la
ficha, y de la fila a la R es todo losa: **no hay que hornear el pavimento**.

### Decisión

1. **Los once, en la ficha, en su punto publicado** (`DE_LA_CARTA_SIN_OSM` en `scripts/puestos-del-aip.mjs`), con su salida y su mayor
   avión de la tabla, `aparcadoAl` al 200 del 28 al 34 y al 020 los demás, `salePor` y `llegaPor` de la casilla —R y Z del 28 al 34, Z y
   R del 35 al 38, Z y Z el 29, el 31 y el 33— y, de línea, la recta de su rumbo desde la calle por la que se entra hasta la parada: la
   carta no da sus rayas y la foto no las tiene. Y en los ocho de salida autónoma, la misma recta hacia delante, de la parada a la calle
   a la que se sale, como raya de esa calle y solo pintada (`soloPintada`), como las de salir de los AG de Tenerife Sur (H97): sin ella,
   del 35 al 38 se salía torciendo al través, y del 37, de espaldas por su raya hasta la R. Cada pareja queda con una sola recta de la Z
   a la R, que es como se pinta un puesto de paso. Receta, `node scripts/puestos-del-aip.mjs juntar GCXO`, que sale igual se junte las
   veces que se junte.
2. **Los ocho de salida autónoma, con el 17 y el 19** (`POR_SUS_MEDIOS`): de ellos salen los turbohélices de quien juega, del que menos
   se rueda. La F sigue siendo solo del 17 y el 19 (`deLaCalle`).
3. **Una pareja incompatible no se quita el sitio** (`conSitioParaElAla` en `plan-de-vuelo.ts`): con el 35 a quince metros, el 28 no
   dejaba sitio al ala de un ATR, y ninguno de los ocho se daba. Solo entre dos de salida autónoma: el 12 de La Palma no se usa con el
   11 ni con el 13, que son de retroceso, y su sitio se mide como estaba. Sin esto los puestos estaban en la ficha y el plan seguía
   dando el 19.
4. **El empuje de la otra mano de los «A-R», no**: quien sale de ellos sin tractor va por sus medios, que es lo que la casilla prioriza,
   y los reactores van a la pasarela.

### Antes y después

| | Antes | Después |
|---|---|---|
| JAZ 50 y JAZ 60 por la 12 | 19, por la F, 329 m hasta la doble raya de la R4 | **34**, recto al 200 hasta la R, 153 m hasta la de la R2 |
| JAZ 50 y JAZ 60 por la 30 | 19 | igual |
| Avionetas y reactores de quien juega | | iguales |

De las 418 filas de `puesto-de-salida-de-cada-campo.json` cambian dos, las del JAZ 50 y el JAZ 60 en Los Rodeos por la 12: el puesto,
de (−420,7, 392,9) a (−887,4, 527,6), y la doble raya, de la R4 a la R2. En los demás campos, ninguna. Del tráfico, la avioneta y el bimotor
siguen en la GA 1 de día, y de noche van al 34 por la 12, que es de la plataforma comercial y de salida autónoma, como pide la 22.5.
El turbohélice del tráfico no se ha medido aquí puesto a puesto: ver «Lo que queda».

### Lo medido

- **La receta**: `juntar GCXO` dos veces, igual byte a byte.
- **Prueba nueva** (`puestos-de-la-carta-de-los-rodeos.test.ts`, 8): los once en su punto publicado, con su salida, su mayor avión, su
  rumbo, sus calles y su línea desde la calle sobre la losa, y las cuatro parejas en una recta al 020 a 15,4 m; el JAZ 50 y el JAZ 60, del
  34 por la 12, recto al 200 hasta la R, en menos de 200 m y sin pisar fuera, y del 19 por la 30; las parejas, para `incompatiblesCon` y
  `nuncaALaVezCon`; y del 35, el 36, el 37 y el 38, hacia delante al 020 hasta la Z y por ella al Z1, sin pisar fuera. Sin la ficha no
  hay puestos; con la ficha y sin `conSitioParaElAla`, el plan seguía dando el 19 (se vio: el puesto de salida no cambiaba); y sin la raya
  de salida, del 35 y el 36 se salía al través y del 37 por la R (se vio: tres rojas).
- **Las del paso de los puestos, del remolque, del rodaje, del tráfico, de la GA 2 y de la noche**, 36 ficheros en `--pool=threads`, sin
  tocar sus umbrales: 705 en verde y una saltada. Cambiaron tres que esperaban el 19 o la lista de antes: `salida-autonoma-de-los-rodeos`
  —los de salida autónoma son diez—, `aviacion-general-de-los-rodeos` —el 34 por la 12— y `noche-en-los-rodeos`, cuya plataforma
  comercial de noche tiene ahora los diez.
- **Navegador**, con la Intel (ANGLE, Mesa Intel Iris Xe), con fotos desde encima de usar y tirar: el JAZ 50 puesto a mano en el 34
  aparece al 200, con la ruta recta hasta la R y torciendo al oeste, y el coche del sígame delante; en el 38, al 020, recta hasta la Z y
  torciendo al este por ella. Desde encima se ven las cuatro rectas pintadas de la Z a la R. Sin tráfico en la fila: en esas fotos no había
  ninguno aparcado. El vuelo entero desde el 34 (`OGA_PUESTO=34 … verificar-vuelo-entero.mjs tenerife-norte taguato 1 jaz-50`) salió al
  209 hacia la R siguiendo la línea verde, esperó, despegó y se cortó en vuelo, a los siete minutos, por el tope de tiempo; el de
  `guyrami 3 jaz-20`, no se voló.
- **Vitest entero**, no: con el ring de trabajos lleno no llegó a arrancar, y se paró para dejar sitio al navegador.

### Lo que queda

**Del 2 al 10 y el 27**, «R», de B3XM y, el 3, el 6 y el 9, de B744, en la punta este; el 27, de AT72, con el 29. Piden lo mismo que
esto con su salida empujada: el punto y el rumbo, su raya desde la R y el APROAR, que la casilla no da. Nadie iría a ellos: los
reactores van a la pasarela y los turbohélices, a los de salida autónoma.

**El empuje de la otra mano** de los «A-R» (notas (5) y (6)), y el del 29, el 31 y el 33 hasta la Z, para quien sale con tractor.

**El turbohélice del tráfico en Los Rodeos** elige entre todos los comerciales que lo admiten (`suyosPorAla`), y ahora están estos once:
la mesa de salidas y llegadas del tráfico de la H105, puesto a puesto, antes y después, dice si se va a alguno, y a cuál. Si es a uno «R»
del 29 al 33, sale por sus medios como hoy del 25, que es el power-back de la H165. **Mirado en la H165**: por la 12 coge el 34, el 32,
el 30 y el 28, y luego el 25; por la 30, el 13, que es «R», y luego el 15 y el 14; y de un «R» sigue saliendo hacia delante, ya dado la vuelta.
**Hecho en la H166**: de los «R» sale en power-back, y el 13 no lo coge.

## Enmienda (05-12-2026, H165): el power-back de los turbohélices de quien juega en Los Rodeos

### El caso

Lo que dejaron escrito la H103 y la H164. Casi todos los «R» de Los Rodeos llevan la observación (1) de la PDC 1.3, y un
turbohélice de hasta un AT72 puede salir de ellos marcha atrás con sus hélices, sin tractor. El juego no lo hacía: el
turbohélice de quien juega que salía de uno aparecía ya dado la vuelta y salía hacia delante, y el del tráfico, igual.

### Lo que publica el AIP

El AD 2 y la PDC de la H154 y la H164, leídos otra vez.

- **AD 2-GCXO PDC 1.3 (WEF 06-AUG-26)**, (1): «Salida retroceso (Power-back previa autorización). // Push-back exit (Power-back
  prior clearance).» La llevan del 2 al 16, del 20 al 33 y del 35 al 37; no el 17 ni el 19, «A», ni el 34 ni el 38.
- **Casilla 20.1.2 (AMDT 413/26, 26-NOV-26)**: A, «Pilots shall request permission for push-back and taxiing from Tenerife Norte
  GMC»; B, el GMC da «authorisations and instructions for towed push-back, power-back and aircraft taxiing»; D, «the push-back and
  power exit manoeuvres (…) shall be carried out up to the centre line of corresponding TWY»; H, el power-back con autorización
  previa de la Dirección del Aeropuerto, y «only permitted for: Turboprops of dimensions less than or equal to AT72; the request and
  clearance shall be handled in real time».
- **Procedimiento propio, no da.** Por dónde, el de la salida en retroceso de cada puesto; hasta dónde, el eje de la calle (D);
  quién mira detrás, no lo dice.

### Lo que hacen los operadores

Binter sale así en Los Rodeos: un ATR 72-600 suyo, EC-MVI, el 26-01-2019, «A punto de retroceder por potencia. Vuelo NT192 con
destino Gran Canaria» (AviationCorner, foto 524890). Y Islas Airways en 2008, con alguien de Groundforce guiándolo desde fuera
(JetPhotos, foto 336824, leído en el extracto del buscador). No se ha encontrado cuántas salidas son así y cuántas con tractor,
ni de qué puestos: se sabe que se hace. Como el AIP lo permite y se hace, va. La regla del plan no se cambia, porque no se ha
encontrado que los turbohélices aparquen en los «R» antes que en los de salida autónoma: los de quien juega siguen saliendo
del 34 por la 12 y del 19 por la 30, y el power-back es para cuando le toca un «R».

### Decisión

1. **De qué puestos, en la ficha** (`POR_POTENCIA` en `scripts/puestos-del-aip.mjs`): `porPotencia` en los 16 «R» de la ficha que
   llevan la (1), y la regla en `aipPuestos.porPotencia`, hasta el AT72, con su fuente. Los «A-R» del 28 al 37 la llevan también,
   pero de ellos se sale hacia delante. Solo Los Rodeos: en La Palma se pide por escrito. `juntar GCXO` sale igual dos veces.
2. **Quién** (`salePorPotencia`): un turbohélice que no pase del AT72, el JAZ 50 y el JAZ 60. Los reactores, los de pistón y los
   turbohélices más grandes, no.
3. **Por dónde** (`salePorSuRayaConPotencia`, `saleDeEspaldas` en el plan): por la misma trayectoria que el tractor, de espaldas por
   su raya publicada, y la ruta empieza donde acaba, como en la H79. No pide pasarela: el 15, el 16, el 20 y el 21, de AT72, están
   lejos de la terminal.
4. **Cómo lo hace quien juega**: con los motores parados, la tarjeta de siempre, arrancarlos con la llave. En marcha, la tarjeta de
   la marcha atrás, el avión con sus dos hélices y la flecha hacia atrás; tocarla o la llave lo pide. La torre lo autoriza, «power-back
   approved», donde habla en inglés, y en los peldaños de abajo la instructora cuenta que las palas cambian de ángulo y empujan el aire
   hacia delante. Va a paso de persona, con la reversa sonando a un tercio, sin tractor, sin persona y sin la rueda en vilo
   (`Remolque.porPotencia`). Parado, frena, y es suyo: la fase vuelve a pedir rodar.
5. **Frases nuevas, grabadas**: `vuelo.marchaAtras` y `vuelo.marchaAtrasExplica` de la instructora y `torre.solo.powerBack` de las
   dos torres, con su receta con el indicativo. El guaraní no se toca.

### Antes y después

Quien juega, del puesto a mano, con el JAZ 50 y el JAZ 60:

| Puesto | Antes | Ahora |
|---|---|---|
| 15 y 16 | hacia delante, por la F hasta la R | de espaldas 78 a 79 m hasta el eje de la R, y por la R |
| 20 y 21 | hacia delante, hasta la R | de espaldas 79 a 80 m hasta el eje de la R |
| 29, 31 y 33 | hacia delante, hasta la Z | de espaldas 59 a 60 m hasta el eje de la Z |
| 12, 14 y 22 | hacia delante, hasta la R | de espaldas 145 a 162 m, como el tractor de los reactores |
| 17, 19 y del 28 al 38 | por sus medios | igual |

Sin el puesto a mano no cambia nada: `puesto-de-salida-de-cada-campo.json`, igual.

### Lo medido

- **La receta**: `juntar GCXO` dos veces, igual byte a byte; cambian los 16 puestos y la regla, y nada más.
- **La mesa**, con node: de los 16, con el JAZ 50 y el JAZ 60 y por las dos cabeceras, la marcha atrás de cada uno, si va sobre
  pavimento y dónde acaba. Del 15, el 16, el 20 y el 21, a menos de un metro del eje de la R; del 29, el 31 y el 33, del de la Z; ninguna
  rueda fuera en ninguno. Antes del cambio, de esos siete no salía ninguna marcha atrás y la ruta iba hacia delante.
- **Prueba nueva** (`power-back-de-los-rodeos.test.ts`, 11): la ficha con su fuente y solo en Los Rodeos; quién lo hace y quién no;
  de cada uno de los siete, de espaldas por su raya hasta el eje de su calle a menos de metro y medio, sin pisar fuera, y la ruta
  por esa calle; el `Remolque` sin cable ni rueda en vilo, de «empujando» a «frenado» y a «libre»; y el 19, como antes. Sobre el
  árbol de antes (6ee0c6f7), con solo la prueba nueva, las 11 en rojo: la primera, 0 de 16, y las demás, sin la regla.
- **Cambia** `puestos-del-aip.test.ts`, que esperaba el 24 sin `porPotencia`.
- **Las de los puestos, del remolque, del rodaje, del tráfico, de la GA 2, de la noche, `flecos-de-las-plataformas`,
  `salida-autonoma-de-los-rodeos` y las de la H164**, con las de las voces, los dibujos y los idiomas: 53 ficheros en `--pool=threads`,
  1.269 en verde, una saltada y la del 24, que se arregló así: luego, ella, la nueva y la de la tarjeta, 53 en verde.
  `npm run voces`, 130 de 130. **El vitest entero, no**: con el candado repartido no cabía en el tiempo de la tanda.
- **Navegador**, con la GPU (`OGA_GPU=1`), a tiempo real: `OGA_PUESTO=15 … verificar-vuelo-entero.mjs tenerife-norte taguato 1 jaz-50`.
  El JAZ 50 aparece en el 15 mirando a su parada, arranca, pide la marcha atrás y va de espaldas sin tractor de los 8 a los 95 s,
  frena, queda en el eje de la R mirando al oeste, rueda por la R a la doble raya, espera, entra y despega. Fotos cada cuatro segundos,
  desde la cabina y desde encima. Se cortó a mano en vuelo, a los 274 s, para dejar sitio al banco de la Guyrami: el vuelo a Tenerife
  Sur es de 35 minutos. Se vio que la tarjeta seguía diciendo «Pedí la marcha atrás» ya pedida, y ahora dice «Marcha atrás».
  Y `OGA_PUERTO=5693 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20`, 68 de 68 y 3 sin medir.

### Lo que queda

**El tráfico.** Su turbohélice, la clase del ATR 72, elige entre todos los comerciales que lo admiten (`suyosPorAla`): por la 12, el 34,
el 32, el 30 y el 28, y luego el 25; por la 30, el 13, que es «R», y luego el 15 y el 14. Llega al 13. De un «R» sale como siempre: aparece
dado la vuelta y rueda hacia delante, sin empuje ni marcha atrás, y la torre no dice nada. Pide lo mismo que esto en `suelo-del-trafico.ts`
(un `empuje` sin tractor para el turbohélice en un puesto con `porPotencia`), en `trafico.ts` y en el dibujo (que el `Remolque` del tráfico
lleve `porPotencia` y no se dibuje tractor), y su petición y su permiso por la radio, que hoy el tráfico empujado no tiene. **Hecho en
la H166.**

**Quién mira detrás.** En la foto de 2008 hay alguien de tierra guiándolo; el juego quita al señalero en cuanto hay remolque, y en el
power-back no queda nadie a la vista. **Hecho en la H166.**

**Sin correr**: el vitest entero; el vuelo del 15 hasta Tenerife Sur, que se cortó en el aire; y `scripts/ver-trafico-en-su-puesto.mjs`
con el turbohélice del tráfico, que no cambia hasta que se haga lo de arriba. Lo del tráfico, mirado en la H166.

**El 11, el 13, el 23, el 25 y el 26.** El 13 está a 11 m de su punto publicado y sin raya publicada, y de él se sigue saliendo hacia
delante. Del 11 y del 23 por la 12 la trayectoria no sale bien por su raya, y la del 25 y el 26 acaba a 4 o 5 m del eje de la Z, como la
del tractor de los reactores en esos puestos. Sin mirar en el navegador.

## Enmienda (05-12-2026, H166): el power-back del tráfico en Los Rodeos, y el señalero que lo guía

### El caso

Lo que dejó escrito la H165. El turbohélice del tráfico cogía «R» con la observación (1), el 13 por la 30 y del 25 en adelante por la
12, y de ellos aparecía ya dado la vuelta y salía rodando hacia delante, sin empuje, sin pedir nada y sin que la torre dijera nada. Y en
el power-back de quien juega no quedaba nadie fuera: el señalero se quitaba en cuanto había remolque.

### Quién mira detrás

El AD 2-GCXO no lo dice, ni se ha encontrado el procedimiento de ATR ni el manual de tierra de un operador. Lo que sí hay:

- **OACI, Anexo 2, apéndice 1, 5** (9.ª ed., hojas 26 a 28): el señalero, «facing the aircraft in a position: a) for fixed-wing
  aircraft, forward of the left-wing tip within view of the pilot»; antes de las señas, «shall ascertain that the area within which an
  aircraft is to be guided is clear of objects»; y entre ellas, la 13, «Move back», la 14, «Turns while backing», y la 6, «Stop».
- **La misma tabla vigente**, en el Reino Unido (The Rules of the Air Regulations 2007, Schedule 1, rule 62, Table 5), que es la de
  SERA: «Move Back: With arms in front of body at waist height, rotate arms in a forward motion», y la 1, «Wingwalker/guide», la de
  alguien en la punta del ala.
- **IFALPA, 14POS21** (2013), «Engine power back procedure for aircraft stand departure»: el operador fija «proper communication
  signals between ground personnel and flight crew to ensure adequate surveillance of the power-back area».
- **JetPhotos 336824** (H165): en Tenerife Norte, en 2008, alguien de tierra «guiding Islas´ATR powerback».

O sea: en un power-back hay un señalero fuera, delante del avión y a su izquierda, donde lo ve el comandante, que lo lleva hacia atrás
con la seña 13 y lo para con la de alto. Alguien en la punta del ala depende del operador, y no se ha encontrado para el ATR: no se pone.

### Decisión

1. **El señalero guía el power-back de quien juega** (`guiarElPowerBack` en `game.ts`, `Senalero.guiar`): a la altura de la cabina
   tal como aparca y once metros a su izquierda, por delante de la punta del ala y mirándole (`AL_LADO_DEL_POWER_BACK`), con los
   bastones abajo mientras se pide, la seña de marcha atrás mientras va para atrás y el alto al frenar; suelto, se queda con los
   bastones abajo, y al llegar se coloca otra vez para la llegada. Se puso primero donde el de las llegadas, catorce metros por
   delante, y en el 29, que mira al borde norte de la plataforma, quedaba fuera de ella, en la tierra (se vio en el navegador). La seña es
   nueva (`atras` en `flight/senalero.ts`): los dos brazos por delante, a la altura de la cintura, yendo y viniendo hacia el avión.
   Pedida la marcha atrás, la tarjeta pasa a ser su dibujo (`senalero-atras`), con «Marcha atrás», como las demás señas.
2. **El tráfico sale en power-back** (`potenciaDelTrafico` en `trafico.ts`, `conPotencia` en `suelo-del-trafico.ts`): el turbohélice,
   de los «R» con la (1) y raya publicada, sale marcha atrás por su raya hasta el eje de la calle, sin tractor ni rueda en vilo, como el
   de quien juega. La ruta sale de espaldas por la raya (`deEspaldasConPotencia`), como la del plan: con la de salir hacia delante, la
   prolongación de la raya del 29 encontraba la ruta a 181 m, al otro lado de la Z. Hasta 170 m (`LARGO_DEL_POWER_BACK`), lo del 12,
   el 14 y el 22; si su raya no lo saca bien, el empuje corto del tráfico.
3. **Ni el 13 ni uno sin carta** (`queSalenSinTractor`): el turbohélice no lleva tractor, y de un «R» del que no puede salir así
   aparecía dado la vuelta. El 13 no tiene raya publicada, y con él fuera cogía el de OpenStreetMap sin nombre que queda entre el 12 y
   el 13, que el AIP no publica. Y si del que coge no sale la trayectoria, se busca otra vez sin él, hasta cuatro.
4. **Lo pide y la torre se lo da**: en lugar de «rodando a la cabecera» dice «solicito power-back», con los buenos días de día, y lo
   primero que le contesta la torre, «hold short of the runway», pasa a ser «power-back approved», con su indicativo y la voz de cada
   torre (`pedirElPowerBack` en `flight/turno-de-pista.ts`). Se mueve con el permiso, o pasados 20 s si la frecuencia no llega a
   decirlo (`RED_DEL_POWER_BACK`), que una espera entre dos sistemas lleva su red. Frase nueva del otro avión, `otro.solo.powerBack`,
   grabada con el modelo de siempre; la de la torre ya estaba (H165). El guaraní no se toca.
5. **Su señalero**, el mismo y en el mismo sitio, desde que lo pide hasta que se suelta (`senaleroDelPowerBack`).
6. **El guion** `scripts/ver-trafico-en-su-puesto.mjs` miraba la boca de la Y y la vuelta pintada también en los puestos de la
   plataforma comercial, que no pasan por ellas, y centraba las fotos en la GA 1: ahora solo en la GA 1, y en los demás, encima del
   puesto. Y cuenta lo que va de espaldas, si lleva tractor y lo que dicen el otro avión y la torre.

### Antes y después

El turbohélice del tráfico, ocupando uno tras otro el puesto que coge (mesa con node, como la de la H165):

| Cabecera | Antes | Después |
|---|---|---|
| 12 | 34, 32, 30, 28, 25, 26, 23, 22, 29, 21, 31, 20, 33, 16, 15, 19 | 34, 32, 30, 28, 25, 26, 23, 22, 29, 21, 31, 20, 33, 16, 15, 19 |
| 30 | **13**, 15, 14, 19, 16, 20, 21, 17, 22, 28, 25, 30, 26, 23, 32, 29 | **12**, 15, 14, 19, 16, 20, 21, 17, 22, 28, 25, 30, 26, 23, 32, 29 |
| Llegando, las dos | 13 | 13 |

Y cómo sale de cada «R» que coge:

| Puesto | Antes | Después, por la 12 | Después, por la 30 |
|---|---|---|---|
| 12 | dado la vuelta, hacia delante | | 160,5 m de espaldas, al eje de la R |
| 13 | dado la vuelta, hacia delante | no lo coge | no lo coge |
| 14 | igual | 158,3 m, al eje de la R | 158,0 m, al eje de la R |
| 15, 16, 20 y 21 | igual | 76,7 a 77,8 m, al eje de la R | igual |
| 22 | igual | 146,2 m, al eje de la R | igual |
| 23 | igual | 154,0 m, al eje de la R | 154,8 m, al eje de la R |
| 25 | igual | 64,7 m, a 14,1 m del eje de la Z | igual |
| 26 | igual | 65,4 m, a 12,2 m del eje de la Z | igual |
| 29, 31 y 33 | dado la vuelta | 57,6 m, al eje de la Z | igual |

Al eje es a menos de 0,2 m, medido desde el centro del avión. Quien juega, igual que en la H165, ahora con el señalero; y
`puesto-de-salida-de-cada-campo.json`, igual.

### Lo medido

- **La mesa**, con node, las dos de arriba: antes, sin power-back (la misma que la de la H165); después, de cada «R» que coge, la
  marcha atrás, su largo y dónde acaba.
- **Prueba nueva** (`power-back-del-trafico.test.ts`, 8): quién sale así; que de todos los «R» que coge por las dos cabeceras sale en
  power-back, sin aparecer dado la vuelta; que no coge el 13; del 15, el 16, el 20, el 21, el 29, el 31 y el 33, hasta el eje de su
  calle a menos de metro y medio y en menos de 90 m; que la ruta empieza donde acaba la marcha atrás; la petición y su grabación; y
  el señalero en su sitio, con sus señas. Sobre el árbol de antes (a21aaa67) no llegó a correr: el ring de trabajos no tenía sitio y
  salió con 75. Lo que mide sí está en la mesa de antes, que es la misma cuenta sin power-back: de ningún «R» sale con `porPotencia`, y
  por la 30 coge el 13; y `potenciaDelTrafico`, la frase y `Senalero.guiar` no existían.
- **Las voces**: `npm run voces`, 130 de 130; los 50 `.ogg` del otro avión que el horneado vuelve a codificar, devueltos como estaban.
- **Las de los puestos, del remolque, del rodaje, del tráfico, de la radio, del señalero y de la GA 2**, con las de la H164 y la H165:
  73 ficheros en `--pool=threads`, sin tocar sus umbrales: 1.604 en verde y una saltada, y ninguna cambiada.
  `puesto-de-salida-de-cada-campo.json`, igual.
- **Navegador**, con la Intel (ANGLE, Mesa Intel Iris Xe) y a tiempo real (`OGA_PRISA=1`), `ver-trafico-en-su-puesto.mjs`:
  `sale:turbohelice@15` por la 30, sentado con la rueda de morro en la parada y mirando como aparca, al 018; lo pide, «Buenos días,
  …, solicito power-back», la torre canaria le contesta «power-back approved», y va 76,8 m de espaldas, sin tractor, hasta la R, por la
  que rueda; `sale:turbohelice@29` por la 12, igual, 57,6 m hasta la Z. Fotos desde encima, con el señalero delante. En esas dos el
  señalero estaba aún a catorce metros, y en el 29 quedaba en la tierra: de ahí su sitio de ahora. Con él a once metros,
  `sale:turbohelice@29` otra vez: 57,6 m de espaldas, sin tractor, y el señalero sobre la losa, delante y a la izquierda. Y quien juega,
  `OGA_PUESTO=15 OGA_PUERTO=5693 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs tenerife-norte taguato 1 jaz-50`, fotos cada cuatro
  segundos: va de espaldas de los 8 a los 91 s, con el señalero delante y a la izquierda haciendo la seña y la tarjeta ya pedida con su
  dibujo; frena a los 95 s en el eje de la R, suelto a los 99, rueda, espera, despega a los 279 s y se corta en vuelo a los siete
  minutos, por el tope de tiempo. El de `guyrami 3 jaz-20` no se voló: el ring de trabajos no tenía sitio y salió con 75.
- **El vitest entero**, no: su candado lo tuvo otra tanda, en doce trozos, más de media hora, y no cabía en el tiempo de esta.

### Lo que queda

**El 13**: su punto publicado (AD 2-GCXO PDC 1.2) cae a unos 9 m al este de la raya de OpenStreetMap y de su prolongación, y la receta
no lo mueve. Llevarlo a su punto pide su raya, sacada de la ortofoto como las de la GA 1 (H105), y el sitio del puesto sin nombre de
OpenStreetMap, que es el 13 de antes. Hasta entonces el tráfico no sale de él, pero llega a él por las dos cabeceras. **Hecho en la
H167**, con la raya de la carta: la foto es de antes de la PDC y no la tiene.

**El 25 y el 26**: su power-back, el del tráfico y el de quien juega, acaba a 12 o 14 m del eje de la Z de la ficha (el de quien juega,
a 4 o 5), como el tractor de los reactores. Sus rayas de OpenStreetMap no llegan a la Z: la del 25 empieza en (−681,7, 491,2) y la del
26 en (−697,5, 533,9), a 11 o 12 m de su eje, y la trayectoria acaba donde acaba la raya. Piden alargarlas hasta el eje de la Z, con lo
que se ve en la ortofoto y por la receta. Y **el 11 y el 23 por la 12**, con quien juega: su trayectoria no sale bien por su raya, y
piden mirar cómo encuentran la raya del plan (`rayaDeRetroceso`) puesto a puesto. Ninguno de los cuatro cupo en esta tanda. **Mirados
en la H167**, sin arreglar: alargar las rayas no basta, y el 11 y el 23 no fallan en `rayaDeRetroceso`. Ver su «Lo que queda».

## Enmienda (05-12-2026, H167): el 13 de Los Rodeos, en su punto publicado y con la raya de la carta

### El caso

Lo que dejó escrito la H166. El 13 estaba a 11 m de su punto publicado, con su raya de OpenStreetMap, y la receta no lo movía
(`lejos`). Sin raya publicada no se salía de él en power-back: quien juega salía hacia delante y el tráfico no lo cogía para salir,
aunque llegaba a él. Al lado había un puesto sin nombre de OpenStreetMap que el AIP no publica. Y el 25, el 26, y el 11 y el 23 por la
12, con la marcha atrás acabando fuera del eje de su calle.

### Lo que se ve

La ortofoto PNOA de máxima actualidad (IGN, CC BY 4.0) a 13 cm por píxel, con el guion de la H153, y las rayas pintadas buscadas a
máquina sobre ella (la luminancia media a lo largo de cada recta, por rumbo y desplazamiento). Y la carta, AD 2-GCXO PDC 1.1 (WEF
29-OCT-26), renderizada a 1200 ppp; en ella la R va vertical y su horizontal es la perpendicular a la R.

- **El 13.** La carta dibuja su raya recta y perpendicular a la R hasta la parada, y pone la parada donde el punto publicado (PDC 1.2):
  medida en la carta, la del 12 queda 19,5 m más hacia la terminal y 5,8 m más hacia la R, y con los puntos publicados son 13,0 y 19,8.
  En la foto esa raya no está. Lo que hay es una doble raya amarilla vieja, al 032, con su barra de parada y el número «12» pintado en
  su cabeza: la numeración de antes de la PDC de agosto, que la H164 ya vio más al norte. Pasa 9 m al oeste del punto publicado. La
  de OpenStreetMap es un dibujo aproximado de ella, y su puesto sin nombre es la parada de ese 12 de antes. El AIP no publica
  ninguno a menos de 15 m de él.
- **El 25.** En la foto, una doble raya recta al 058 que pasa a 0,2 m de su punto publicado, cruza la Z y sigue hacia el Z1, que es
  lo que dice su nota (3) de la PDC 1.3: «Exit via push-back until R passing through Z1». La de OpenStreetMap, al 068-070, no está
  pintada.
- **El 26.** Su parada y su raya quedan bajo los equipos de tierra aparcados en la foto. En la carta, su raya es paralela a la del 25.

### Decisión

1. **El 13, en su punto publicado, con la raya de la carta** (`DE_SU_RUMBO` en `scripts/puestos-del-aip.mjs`): la recta al 020,7,
   perpendicular a la R, del eje de la R a la parada (`hastaSuCalle`, la de la H164). La foto no la tiene, y la raya vieja de la foto
   no pasa por el punto publicado: no se puede sacar de ella. `juntar GCXO` sale igual dos veces.
2. **El puesto sin nombre, fuera** (`NO_PUBLICADOS`), con su fuente en la ficha (`aipPuestos.noPublicados`).
3. **El tráfico coge el 13** sin tocar `queSalenSinTractor`: lo que se lo impedía era el `lejos`, y con la raya publicada sale de él
   en power-back como de los demás «R».
4. **El 25 y el 26 se quedan como estaban.** Con las rayas alargadas por la receta (la del 25 al 058 de la foto, la del 26 paralela),
   la marcha atrás del 25 por la 12 acababa en el eje de la Z, pero la del 25 por la 30 cruzaba la Z y acababa a 34 m de la R, y la
   del 26 seguía a 11 m del eje: iba a peor. Ver «Lo que queda».

### Antes y después

| Caso | Antes | Después |
|---|---|---|
| Quien juega, del 13, por las dos | hacia delante, sin raya publicada | de espaldas 138 a 139 m, a 0,8 m del eje de la R y la rueda a 0,7 |
| Tráfico, por la 30 | coge el 12 el primero | coge el 13: 137,1 m de espaldas, a 0,2 m del eje de la R |
| Tráfico, por la 12 | 38, 37, 36, 35, 25, 26, 23… | igual |
| Del 11 al 26 menos el 13, quien juega y el tráfico | lo de la H166 | igual, metro a metro |

### Lo medido

- **La receta**: `juntar GCXO` dos veces, igual byte a byte. Cambian el 13, el puesto sin nombre y las dos fuentes.
- **La mesa**, con node (una sonda que carga los módulos con vite y corre el plan y el suelo del tráfico como el juego), sobre el árbol
  de antes y el de ahora: del 11 al 26, el JAZ 50 y el JAZ 60 por las dos cabeceras, y el turbohélice del tráfico ocupando uno tras
  otro. Cambia solo el 13.
- **El puesto del que sale quien juega en Los Rodeos**, con la misma sonda, los ocho aviones por las dos cabeceras: igual antes y
  después. El plan no manda a nadie al 13.
- **Prueba nueva** (`los-r-de-los-rodeos.test.ts`, 5): el 13 en su punto, con su raya al 020,7 desde el eje de la R y publicada; las
  fuentes y sin el puesto sin nombre; quien juega, de espaldas hasta el eje de la R por las dos cabeceras sin pisar fuera; y el
  tráfico, que lo coge por la 30 y sale así. Sobre el árbol de antes, las cinco en rojo; sobre el de ahora, las cinco en verde.
- **Cambia** `power-back-del-trafico.test.ts`, que esperaba que el tráfico no cogiera nunca el 13.
- **Con vitest, no.** El ring de trabajos estuvo lleno toda la tanda por trabajos de otros proyectos, y el candado, con los doce
  trozos de otra ronda. Las pruebas de arriba, `power-back-del-trafico`, `power-back-de-los-rodeos`, `puestos-de-la-carta-de-los-rodeos`,
  `salida-autonoma-de-los-rodeos`, `flecos-de-las-plataformas`, `incompatibles-de-la-pdc`, `puestos-del-aip`, `trafico-del-banco`,
  `aviacion-general-de-los-rodeos` y `noche-en-los-rodeos` se corrieron con node, con un `describe`, un `it` y un `expect` de
  mentira: todas en verde salvo tres que usan comprobaciones que ese `expect` no tiene. No vale por vitest.
- **El barrido de los empujes de contacto**: antes, 1.048, 1.033 bien y 15 no; después, no llegó a arrancar. El código que mueve los
  empujes no cambia, solo la ficha de Los Rodeos: fuera de ella no puede cambiar ninguno.
- **Navegador**, no: el del tráfico saliendo del 13 salió con 75 del ring, y el vuelo desde el 13 y el de `guyrami 3 jaz-20` no
  llegaron a tener sitio. **El vitest entero**, tampoco.

### Lo que queda

**El 25 y el 26.** La raya del 25 de verdad es la de la foto, y la del 26, paralela. El empuje busca la calle donde la raya del plan
tuerce más de 40° (`LA_CALLE_TUERCE`) y la sigue hasta que acaba de torcer (`acabaDeTorcer`). La del 25 entra en la Z torciendo 38°, y
por la 30 la calle que encuentra es la R, al otro lado de la Z; la del 26 llega a la Z en su curva, y el avión acaba en la recta del
tramo que va al sur, a 11 m del eje. Acabar en el eje pide meterse de espaldas en el ramal de la Z que va al noroeste, que no está en la
raya del plan. Y la nota (3) del 25 lleva su retroceso hasta la R por el Z1, no hasta la Z.

**El 11 por la 12.** Su raya es curva, y la prolongación de sus últimos 15 m, al 153, cruza la plataforma hacia el sureste. La ruta de
espaldas va recta al 205 hasta la R, la prolongación no la encuentra y el empuje se queda en la plataforma. Por la 30 sale bien de
casualidad: 235 m en diagonal hasta la R. Se sale por la raya, no por la recta de su final. **Hecho en la H169**, por las dos cabeceras.

**El 23 por la 12.** Su raya es recta y la prolongación llega a la R. Pero el primer tramo del plan acaba en el punto de espera Z1 de la
Z, 50 m hacia la plataforma: la ruta de espaldas va a la R, siete metros al oeste y por la Z hacia el norte, y el empuje dobla las dos
esquinas como una y acaba 47 m al sur de la R, fuera del pavimento. Es del rodaje, no de `rayaDeRetroceso`. **Hecho en la H169**, en el plan: de
espaldas al Z1 no se llega sin subir la Z hacia la plataforma, y ahora al power-back no se le ofrece la ruta hacia delante.

**Sin correr**: las pruebas con vitest, el barrido de los empujes de después, los bancos de navegador (el tráfico saliendo del 13, el
vuelo desde el 13 y `guyrami 3 jaz-20`) y el vitest entero. Los del 25 y del 23 por la 12 no cambian.

## Enmienda (05-12-2026, H168): en Barajas, sin los siete nodos sin nombre que la ficha traía como puestos

### El caso

Lo que dejó escrito la H106: en Barajas, por la 18 y con uno en el 519, la avioneta, el bimotor y el turbohélice del tráfico no salían
de ningún puesto de la ficha. Nadie lo había mirado.

### Lo que pasaba

- **Salían, y de algo que la ficha daba por puesto**: un nodo de OpenStreetMap sin nombre, sin línea de entrada y sin nada del AIP, junto
  a la EA-5 y la GATE-12, a 117 m del 502. La mesa de la H106 buscaba el puesto de la salida por su nombre, y uno sin nombre le salía como
  ninguno.
- **El 519 no tiene nada raro.** Es un puesto ancho sobre el 518 y el 520 (PDC 2.4, «INCOMP. 518-520»), y la ficha lo tiene así desde la
  H106. Por la 18 ninguna boca da su pista y todos salen remontando; la primera que da camino, a 1.633 m del centro de la pista, da el
  520. Con uno en el 519 el 520 y el 518 ya no se cogen, desde esa boca no queda otro con camino, y en la siguiente lo que menos se rueda
  es el nodo. Los incompatibles hacían lo suyo: lo que fallaba era la ficha.
- **Por la 36 salían de él siempre**, sin nadie y con cualquiera en cualquier puesto. Y por la 36 es por donde se sale en el juego: en
  Barajas el viento no da la vuelta a la pista (`sinCambioDeCabecera`), que la 18R no es una salida. Lo de la 18 solo pasaba en las
  pruebas y en las mesas, que miran las dos cabeceras de cada campo. En Barajas solo vuelan el reactor y el turbohélice (`OPERAN`), así
  que en el juego el turbohélice salía siempre de ese nodo. Y quien juega, en el JAZ 20, el JAZ 25 y el JAZ 40 por la 36, salía del
  otro nodo de la EA-5, a 3,9 m de su eje: la H81 ya lo había visto.
- **Son siete así**, y la PDC no publica ningún puesto a menos de 80 m de ninguno (las coordenadas de `aip/lemd.pdc.json`, con el
  proyector de la receta):

| Punto en la ficha | Calle más cerca | Del eje | Publicado más cerca |
|---|---|---|---|
| (185,0, -27,6) | EA-5 | 3,9 m | 502, a 117,5 m |
| (185,1, -52,2) | EA-5 y GATE-12 | 17,6 m | 502, a 116,8 m |
| (250,9, 754,3) | N-10 | 8,2 m | 537, a 147,4 m |
| (328,6, 753,6) | N-10 | 9,1 m | 538, a 108,0 m |
| (452,3, 753,2) | N-10 | 9,8 m | 540, a 101,8 m |
| (571,4, -3926,5) | A-5 | 7,3 m | 249, a 82,2 m |
| (-235,7, -3814,4) | I-6 | 5,6 m | 99, a 90,4 m |

### Decisión

1. **Los siete, fuera de la ficha, con la receta** (`NO_PUBLICADOS` en `scripts/puestos-del-aip.mjs`, el de la H167), y su fuente en
   `aipPuestos.noPublicados`. `juntar LEMD` sale igual dos veces, byte a byte, y cambia solo esas siete entradas y la línea de
   `aipPuestos`. No hay que hornear nada: ni el pavimento ni la carta miran los puestos.
2. **El código del tráfico no cambia.** Con la ficha limpia, por la 18 y con uno en el 519 los cuatro salen del 508, que es libre, no
   es incompatible con el 519 (lo es con el 505 y el 507) y es el que menos se rueda desde la boca siguiente; por la 36, del 502.
3. **Si no quedara ninguno**, lo de la H106, sin tocar: uno libre aunque tenga al lado uno incompatible ocupado, y si ni así, uno que
   no sea el de otro. En Barajas no pasa: con un avión en cualquiera de sus 408 puestos, por las dos cabeceras y con los cuatro tipos,
   todos salen de uno publicado, libre y compatible con el ocupado.

### La mesa, antes (eb59d92e) y después

Con node (una sonda que carga los módulos con vite y llama a la salida y la llegada del tráfico con lo que les da el juego: morro,
remolque y power-back), en los diecinueve campos, por las dos cabeceras y con los cuatro tipos, solo y con un avión en cada puesto de la
ficha. El puesto de la salida se mide donde está la rueda de morro, al centímetro.

| | Antes | Después |
|---|---|---|
| Casos | 12.928 | 12.816: los 112 de menos son los de un avión en uno de los siete |
| Salidas de Barajas desde un nodo sin nombre | **1.248**: por la 36, la avioneta, el bimotor y el turbohélice con cualquiera en cualquier puesto; por la 18, con uno en el 519 o en el 520 | **0** |
| De ellas, del turbohélice, el único de los tres que vuela allí | 416 | 0 |
| Llegadas de Barajas a un nodo sin nombre | 0 | 0 |
| Salidas junto a uno incompatible con el ocupado, en cualquier campo | 0 | 0 |
| Salidas sin camino | 0 | 0 |
| Casos de los otros dieciocho campos que cambian | | ninguno de 6.272 |

Cambian 1.227 salidas de Barajas, todas de un nodo sin nombre a un puesto publicado: por la 36, al 502, y al 586 con uno en el 501 o
el 502; por la 18, con uno en el 519 o en el 520, al 508. Las demás salidas y llegadas de Barajas, y todos los casos de los otros
dieciocho campos, salen iguales, metro a metro.

En `puesto-de-salida-de-cada-campo.json` cambian tres de las 418 claves, las de quien juega en el JAZ 20, el JAZ 25 y el JAZ 40 por la
36 de Barajas. Salían del nodo de la EA-5, a 196 m en línea recta de su doble raya; ahora salen del 420, como por la 18. Las otras
diecinueve de Barajas salen iguales, con la misma cuenta que la prueba.

### Lo medido

- **La receta**: `juntar LEMD` dos veces, igual byte a byte. Cambian las siete entradas y la línea de `aipPuestos`, que gana
  `noPublicados`.
- **Prueba nueva** (`incompatibles-de-la-pdc.test.ts`, 2): la ficha de Barajas sin puestos sin nombre, sin los siete y con su fuente;
  y el tráfico por las dos cabeceras, con los cuatro tipos, solo y con uno en el 519, saliendo de un puesto publicado, libre y que no
  es el 519 ni uno de sus incompatibles, buscado donde está su rueda de morro. Con vitest, en
  `--pool=threads`: sobre el árbol de antes, las dos en rojo, con la ficha trayendo los siete y nueve salidas de uno que el AIP no
  publica, las seis por la 36 y las tres por la 18 con uno en el 519; sobre el de ahora, el fichero entero en verde, 12 de 12, con el
  barrido de la H106.
- **Vitest**, en `--pool=threads`: las de los puestos, del remolque, del empuje, del rodaje y del tráfico, `incompatibles-de-la-pdc`,
  `huecos-de-ciudad`, `trafico-del-banco` y las de Barajas, 51 ficheros: 1.036 en verde, una saltada y dos en rojo. Las dos son del 13
  de Los Rodeos y fallan igual sobre el árbol de antes: `puestos-del-aip` lo espera lejos de su punto publicado, y
  `empuja-con-quien-juega-en-su-puesto`, donde estaba, a 12,5 m. `puesto-de-salida-de-cada-campo`, en verde con las tres claves
  nuevas.
- **El vitest entero, no.** El candado lo tenían los doce trozos de la ronda de la tanda de antes, de media hora cada uno, y no cabía
  antes de acabar esta.
- **Navegador**, con la Intel (ANGLE, Mesa Intel Iris Xe), a tiempo real, con un banco hecho para esto: `ver-trafico-en-su-puesto.mjs`
  no vale para Barajas, que solo conoce la ficha de Los Rodeos y la de Tenerife Sur, y sienta al tráfico en el puesto que se le pide,
  que es justo lo que aquí no hay que hacer. Quien juega en el JAZ 90 en el 519, y el turbohélice de la frecuencia mandado a rodar: el
  juego le elige el puesto. Por la 36, en dos tiradas, EC-SHS y EC-OZM salen del 502, con la rueda de morro en su punto, dados
  la vuelta al 270, y ruedan 121 m en 17 s de juego hacia la calle. Fotos desde encima, de cerca y con el 519 y la raya de quien juega
  en el cuadro. Por la 18 no se puede ver: ni `?viento=180/20` ni el panel del tiempo le dan la vuelta a la pista de Barajas, que es lo
  que dice `sinCambioDeCabecera`. El árbol de antes no se miró en el navegador: que salía del nodo lo dice la mesa.
- **El vuelo entero**, `OGA_PUERTO=5693 OGA_GPU=1 node scripts/verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20`: 67 de 67 y
  cuatro sin medir, las de lo que en ese vuelo no pasó (ninguna historia, nadie en la pista al llegar a la raya, nadie que te pare al
  arrancar, nadie que se vaya al aire por la toma larga). Ese banco no dice su renderer.

### Lo que queda

**El turbohélice del tráfico de Barajas sale hacia delante de un puesto de contacto «R».** Del 502, del 508 y del 520 aparece ya dado
la vuelta, con el morro hacia la calle, y sale por sus medios. En Barajas el AIP no publica el power-back, y de un «R» se sale con el
tractor. Del nodo salía igual, ya dado la vuelta; no es de esto.

**Los de la ficha que el AIP no publica y sí tienen nombre**: en Barajas, el PE10, el PE15, el PE20, el PE30, el LAVADO y dos 177; en El
Hierro, el «1A - 1», el «2A - 2» y el «3A - 3», en medio de cada pareja. El tráfico de Barajas no sale de ninguno en la mesa; el
turbohélice de El Hierro, por la 15, sale del «3A - 3», solo y con uno en cualquiera de las parejas del 1 y del 2. Y Gran Canaria tiene uno sin nombre
con línea de entrada, a 24 m del N12, al que no va nadie.

**Sin correr**: el vitest entero, y el banco de Barajas por la 18, que el juego no usa.

## Enmienda (05-12-2026, H169): el 11 de Los Rodeos, de espaldas por su raya curva, y el 23 por la 12, de espaldas hasta la R

### El caso

Lo que dejó mirado la H167. La raya del 11 viene de la R recta al 017 y en sus últimos treinta metros tuerce hasta el 333. El
avión se aparca con la recta de sus últimos quince metros, y la prolongación de esa recta, al 153, va por la plataforma hacia el
sureste: por la 12 no encontraba la ruta y el power-back se quedaba en 12 m girando en la plataforma; por la 30 la cruzaba en
diagonal 235 m hasta la R. Y del 23 por la 12 el JAZ 50 y el JAZ 60 elegían como espera el Z1, metido 50 m en la Z: la ruta de
espaldas a él dobla la R y la Z como una sola esquina y acaba 47 m al sur de la R, así que salían hacia delante por la plataforma.

### Lo que publica el AIP

AD 2-GCXO PDC 1.2 y 1.3 (WEF 06-AUG-26): el 11 y el 23, salida «R» con la (1), «Push-back exit (Power-back prior clearance)», y la
(2), pasarela; ninguno con APROAR. Casilla 20.1.2 D (AMDT 413/26): el retroceso y el power-back, «up to the centre line of
corresponding TWY». De los dos, hasta el eje de la R.

### Decisión

1. **Si la raya pintada tuerce bajo el avión, se sale por ella** (`tuerceBajoElAvion` y `porLaRayaQueTuerce` en `remolque.ts`,
   `porSuRayaQueTuerce` en el plan). Tuerce bajo el avión la que tiene algún punto de sus últimos treinta metros a más de metro y
   medio de la recta de sus últimos quince. La ruta de espaldas es entonces la raya al revés, tal cual, hasta donde empieza, y
   desde ahí por la prolongación de su primer tramo hasta la calle, como cualquier otra. El empuje la sigue, curva incluida, con
   el tren principal mirando seis metros por detrás y sin girar más de lo que da la rueda, y desde donde empieza la raya hace lo de
   siempre hasta la calle. Se prueba antes que la recta, y se queda si el avión acaba en la calle sin sacar una rueda.
2. **A quien sale en power-back no se le ofrece la ruta hacia delante** si de espaldas sale bien a otra espera (`paresDeSalida`).
   De un «R» se sale en retroceso hasta la calle. El JAZ 50 y el JAZ 60 del 23 por la 12 salen así a la R4, como por la 30.
   Solo el power-back: el reactor de un puesto de contacto ya va siempre con tractor.
3. **Lo que se queda como estaba.** El bucle que sigue la vuelta de la calle en `empujeDesdeElPuesto`, que junta la R y la Z en
   una cuando la ruta acaba en el Z1: el 23 ya no lleva esa ruta, y cambiarlo mueve empujes de todos los campos. Aunque no juntara
   las dos, la ruta de espaldas al Z1 subiría la Z 50 m hacia la plataforma para volver a bajarla, y eso no es una salida del 23. El
   25 y el 26, ver «Lo que queda».

### Cuáles tuercen bajo el avión

De todos los puestos con raya de todas las fichas, siete: el 24 de Lanzarote, el 11, el AG1 y el AG3 de Los Rodeos, el T31 de
Barajas y dos sin nombre de Pettirossi. De los que se sale de espaldas, el 11 y el T31; el T31 sale hacia su APROAR,
que va antes, y no cambia. La del 24 de Los Rodeos, que sale de la Z en curva y llega recta setenta metros, no tuerce bajo el avión.

### Antes y después

Quien juega, en power-back (mesa con node, con el empuje como lo hace el juego):

| Puesto | Avión | Cabecera | Antes | Después |
|---|---|---|---|---|
| 11 | JAZ 50 | 12 | 11,6 m girando en la plataforma, a 163 m de la R | 180,5 m por su raya hasta el eje de la R, a 0,8 m |
| 11 | JAZ 50 | 30 | 235,0 m en diagonal por la plataforma | 180,5 m por su raya, a 0,8 m |
| 11 | JAZ 60 | 12 | 13,9 m girando en la plataforma | 179,2 m por su raya, a 0,8 m |
| 11 | JAZ 60 | 30 | 231,7 m en diagonal | 179,2 m por su raya, a 0,9 m |
| 23 | JAZ 50 | 12 | hacia delante por la plataforma, al Z1 | 156,8 m de espaldas hasta el eje de la R, a 0,2 m, y a la R4 |
| 23 | JAZ 60 | 12 | hacia delante, al Z1 | 156,7 m, a 0,5 m |

La rueda de morro, a menos de un metro del eje en todas. Del 11 al 33, lo demás, con los tres aviones y por las dos cabeceras,
igual metro a metro, y el tráfico, igual. Del 11 el JAZ 90 no sale con tractor (`saleConRemolque`), ni antes ni ahora.

### Lo medido

- **La mesa**, con node (la de la H167 con el tractor del JAZ 90), sobre el árbol de antes (036d3603) y el de ahora: del 11 al 33,
  el JAZ 50, el JAZ 60 y el JAZ 90 por las dos cabeceras, y el turbohélice del tráfico ocupando uno tras otro. Cambian las seis filas
  de arriba y nada más.
- **El T31 de Barajas**, el otro puesto de espaldas con la raya torciendo bajo el avión, con los tres reactores por las dos
  cabeceras: igual antes y después.
- **Prueba nueva** (`raya-que-tuerce-de-los-rodeos.test.ts`, 7): cuál tuerce bajo el avión; del 11, con el JAZ 50 y el JAZ 60 por
  las dos cabeceras, la ruta empezando por la raya al revés, el avión a menos de dos metros de ella en la curva, hasta el eje de la
  R a menos de metro y medio, sin pisar fuera y en menos de 200 m; y del 23 por la 12, de espaldas hasta el eje de la R. Con
  vitest: sobre el árbol de antes, las siete en rojo; sobre el de ahora, las siete en verde.
- **Las de los puestos, del remolque, del rodaje, del tráfico, de Los Rodeos y de la GA 2**, las 42 de la H167 con la nueva y
  `lineas-de-entrada`, con vitest y sin tocar sus umbrales: 44 ficheros, 851 en verde y una saltada.
  `puesto-de-salida-de-cada-campo.json`, igual.
- **El barrido de los empujes de contacto**, antes y después: 1.046 empujes, 1.031 bien, igual fila a fila. Del 11 los reactores
  no salen con tractor, y el barrido no lo tiene.
- **Navegador**, con la Intel (ANGLE, Mesa Intel Iris Xe) y a tiempo real: `OGA_PUESTO=23 OGA_VIENTO=120/10 … verificar-vuelo-entero.mjs
  tenerife-norte taguato 1 jaz-50`. El JAZ 50 va de espaldas sin tractor por la raya del 23 de los 8 a los 173 s, frena en el eje de
  la R mirando al este, se suelta a los 176, rueda a la R4, espera con «hold short of runway 12» y «from intersection Romeo», y a los
  365 s le dan la pista; se cortó a los 420 s, por el tope. Y `ver-trafico-en-su-puesto.mjs sale:turbohelice@25` con el viento del
  120: «Buenos días, …, solicito power-back», «power-back approved», 64,7 m de espaldas sin tractor y, en la foto desde encima,
  parado a la derecha de la raya de la Z, a los 14 m de antes: no cambia, ver «Lo que queda». Y `OGA_PUERTO=5693 OGA_GPU=1 node
  scripts/verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20`, 67 de 67 y 4 sin medir.
- **El vitest entero**, no: con su candado arrancó a las 22.25 y a los cuarenta minutos seguía sin acabar cuando se cumplió el tiempo de la
  tanda; se paró sin resultado. Lo corre la ronda de cierre.

### Lo que queda

**El 25 y el 26.** Su nota de la PDC 1.3 dice hasta dónde se sale: del 25, la (3), «Exit via push-back until R passing through Z1»,
de espaldas por la Z y por el Z1 hasta el eje de la R; del 26, la (4), «Exit via push-back until Z and autonomous exit until R», de
espaldas hasta el eje de la Z. Hoy el power-back del 25 acaba a 5 m del eje de la Z con el JAZ 50 y a 9 con el JAZ 60, el del tráfico
a 14 m, y el tractor del JAZ 90 a 15 m; el del 26, a 12 y 14 m, el tráfico a 12, y el tractor por la 30 no encuentra la ruta. Pide
tres cosas, y no cupieron en esta tanda: las dos rayas por la receta (la del 25 al 058 de la foto, la del 26 paralela, con
`hastaSuCalle` como la del 13); un empuje del 25 con dos esquinas, la de su raya a la Z y la de la Z a la R, de espaldas entre las
dos, que `empujeDesdeElPuesto` no sabe hacer (gira a una sola calle); y del 26, meterse de espaldas en la curva de la Z, que no está
en la raya del plan.

## Lo que queda

**Barajas sin ruta, con voz paraguaya y aterrizando por la 36L** (H66): su despegue es una vuelta al campo y la torre
no da ruta, que es la regla; un avión de línea de allí la tendría. Y el banco de Los Rodeos por la 30 con el banco nuevo,
que no se voló. Ver «Lo que queda» de la H66.

**Pettirossi** (H83): las seis puertas, con lo de la DINAC y sin repetir. La línea de la 6, que en OpenStreetMap no es la
pintada, y los cincuenta puestos sin nombre, que siguen en el centro de su vía hasta que las avionetas tengan sitio. Ver «Lo que
queda» de la H83.

La Palma y Lanzarote están en su punto desde la H75. El APROAR del AIP lo usa el empuje desde la H76. De
Barajas siguen saliendo mal el 330 y, en Gran Canaria, el N11, que no tienen línea en OpenStreetMap; el plan no los elige. El
538, el 539 y del 583 al 586 salen desde la H81.

**Qué puestos tienen pasarela**, en los cuatro campos cuyo AIP no lo dice, desde la H87. Las dos puntas de la plataforma de
Tenerife Sur y su APROAR, desde la H88: ver su «Lo que queda». Por la primera puerta y la segunda línea por delante, y el tráfico al
puesto al que menos se rueda, desde la H95; la aviación general, los de al lado de uno en uno y el asfalto de la T de Fuerteventura, desde la H97: ver el suyo. Los Rodeos por sus
medios, del 17 y el 19 por la F, y el R45 por la D2, desde la H103; su aviación general, en la ficha desde la H105, con la GA 2
todavía sin nadie, y la vuelta pintada del AG1, por la que se entra y de la que se sale de frente, desde la H149; la salida del AG2
y del AG3 por su vuelta pintada, la curva de la raya del AG3 como en la foto y la Y con sus envergaduras, desde la H150; y su
tráfico, visto en el navegador y esperando con la rueda de morro en la parada, desde la H152; y la salida de quien juega de la GA 2,
remolcado hasta el eje de la W, desde la H153; y la noche, que cierra la GA 2 al ponerse el sol y deja la aviación general sin vuelos VFR nocturnos, desde la H154; y la W hasta 12 m hacia la GA 2, con el tráfico de la GA 1 llevando la rueda de morro por encima de su vuelta pintada, desde la H155; y el tráfico saliendo de la GA 2, remolcado hasta la W, desde la H157; y su rato de arrancar ya suelto, con el remolque de espaldas de la W a la GA 2 hecho y todavía sin usar, desde la H158; y quien juega llegando a la GA 2, parando en la W y metido de espaldas por el tractor, desde la H159; y el remolque hacia delante a 30°, el tramo siguiente remolcado desde la GA 2 y la avioneta retenida que espera en la W sin volver a su puesto, desde la H160; y esa retenida esperando en su puesto, con el tractor delante, y no en la W, desde la H161; y el tráfico llegando a ella, parando en la W y metido de espaldas por el tractor, con la W de una sola mano, desde la H162; y el tractor de la llegada viniendo rodando desde la GA 2, con la tarjeta del tractor dicha con su voz, desde la H163: ver el «Lo que queda» de las catorce. Y del 28 al 38, en la ficha desde la carta, con los turbohélices saliendo del 34 por sus medios, desde la H164; y el power-back de los turbohélices de quien juega desde los «R» con la (1), desde la H165; y el del tráfico, con su petición, el permiso de la torre y el señalero que lo guía, desde la H166; y el 13 en su punto publicado, con la raya de la carta, desde la H167; y el 11 por su raya curva y el 23 por la 12 de espaldas hasta la R, desde la H169: ver el «Lo que queda» de las cinco. Los puestos que no se usan a la vez, en la ficha y respetados por el tráfico desde la H106, y por
quien juega, que espera en la calle al empuje de al lado, desde la H148; y el tráfico que llega espera también al de al lado
ya suelto, como quien juega, desde la H156; y en Barajas, sin los siete nodos sin nombre de OpenStreetMap que la ficha traía como
puestos, de los que salía el tráfico por la 36 y por la 18 con uno en el 519, desde la H168: ver su «Lo que queda». El turbohélice de La Palma, en los suyos desde la H146,
con el coche del sígame parándose antes del que se le cruza; la avioneta y el bimotor que se quedan en su doble raya dentro de tu salida,
en Guaraní: ver su «Lo que queda».

**Fuerteventura**, con los puestos del AIP desde la H85: ver su «Lo que queda». El T2 de Lanzarote por la C, sus restricciones de rodaje y el segundo
tramo, hechos en ella; la plataforma de la T1–T3 de Barajas y el 584, en la H81.

**Barajas, sobre pavimento** (H81): el 501 por la 18 y el 537 con los dos grandes, que pisan fuera y el plan no elige. Ver «Lo
que queda» de la H81.

**Los puestos de las fichas de antes de #191**: los de Pettirossi sin nombre, ver arriba. Los de Barajas, Gran Canaria, La Palma y
Lanzarote están en su parada desde la H60f y la H75, salvo los catorce de Barajas cuyo punto publicado no cae en su raya
y el 7 de Lanzarote. Rehacerlos con `puestosDeOsm`, como los de Los Rodeos y Tenerife Sur, mueve el puesto del que se sale en esos campos y
pide su barrido y sus bancos: con los 440 de los cuatro campos con respuesta guardada llevados a su parada, el barrido
daba 27 de 42 del plan (H60d, sin la regla de la H60e).

El empuje largo por la plataforma para el tráfico, cuando la torre retenga el empuje de quien sale con alguien rodando
por su calle: ver «El empuje hasta la calle».

Del remolque, una medida que no se puede tomar desde aquí: **lo que cuesta en fotogramas**, con dos tractores en
pantalla en una tableta de gama media. Está medido en llamadas de dibujo —un 8 % más con uno a la vista, ver «Dos
tractores a la vez, como mucho»—, y los fotogramas se miran en la tableta con `?fps=1`, saliendo empujado de Los
Rodeos, y mejor si coincide con uno del tráfico empujando a la vez. Si bajan de sesenta, lo primero es
`TRACTORES_A_LA_VEZ`.
