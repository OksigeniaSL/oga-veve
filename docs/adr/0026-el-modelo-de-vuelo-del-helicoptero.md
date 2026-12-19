# ADR 0026 — El modelo de vuelo del helicóptero, sobre el Super Puma

**Fecha**: 2026-11-11 · **Estado**: aceptada; hechos los cuatro pasos, y desde el 12-11 en el hangar de Tenerife Norte como el JAZ 70 Kirikiri'i · enmendada el 19-12 con la ficha y el vuelo del UH-1H (H286), con su modelo en 3D (H288), con su sonido (H289), con su cuadro de relojes (H290), con lo que le falta para ir al hangar (H292), con su cabina por dentro (H294), con lo que dice y dibuja de sí mismo (H295) con sus velocidades y las ayudas, de su ficha (H296), con su paso al hangar como JAZ 45 Chahã (H299) y con la librea de la casa (H300) · **Amplía**: [ADR 0002](0002-modelo-de-vuelo-propio.md)

## Contexto

Jazlyn pidió un helicóptero en el juego, «grande». El modelo de vuelo de los aviones (`flight/fdm.ts`, ADR 0002) no
vale: un avión se sostiene porque avanza y su ala va fija; un helicóptero se sostiene porque gira su rotor, y lo que
mueven los mandos no son timones sino el paso de las palas. Hace falta un modelo propio, y el issue #109 ya decía por
dónde empezar.

El trabajo va en cuatro pasos, y cada uno se mira antes de lanzar el siguiente:

1. **El modelo de vuelo y este documento.** Hecho.
2. El helicóptero en Blender: por fuera, con el rotor girando, y la cabina con sus botones. **Hecho**: por fuera con
   el rotor del kit de arte (08a31e23, 4d4c2ff4) y la cabina por dentro, de pantallas, la familia D (b8cc1ba1, 4c16f8b2).
3. Los mandos —teclado, dedo y mando— y la pantalla: el par y las vueltas del rotor en vez de lo de un reactor; qué
   estabilización lleva cada peldaño; arrancar y rodar. **Hecho**: la pantalla de helicóptero en los cuatro peldaños
   y en el teléfono (6706ff99), el sonido (4616507d), y arrancar, parar y rodar (8c4a2764, 7a8cc0e8).
4. Una misión tranquila, con las frases de la instructora grabadas. **Hecha**: la de Teno
   (`?avion=super-puma&mision=teno`, y en el hangar), de Los Rodeos a Punta de Teno y al puerto de Garachico, como la
   evacuación de 2016 (f0951c83); ver `docs/misiones/super-puma-en-tenerife.md`. La gente que sube y baja
   (ddf83e12) y las dieciocho frases grabadas (57ea38fd).

## Qué helicóptero

**El Super Puma**, el AS 332 C1/L1 que desde 2016 se vende como H215. Es grande de verdad —8.600 kg al despegue,
un rotor de 15,60 m— y vuela en Canarias: el 802 Escuadrón del Ejército del Aire lo lleva para el rescate desde Gando,
y **el batallón de helicópteros del Ejército de Tierra (BHELMA VI) vuela tres AS332B1 en Los Rodeos**, junto a
Tenerife Norte, con la UME en el mismo acuartelamiento. El B1 es la versión militar del de la ficha, con los mismos
motores y el mismo rotor. En el juego vive en Los Rodeos, la casa del juego (Enrique, 11-11: «Hay una división de
helicópteros justo al lado de GCXO»), con la pintura de la flota y sus marcas de rescate. En Paraguay no hay uno tan
grande; lo que vuela allí es el Bell UH-1H de la Fuerza Aérea, que viene después sobre el mismo modelo con su
propia ficha: ver la enmienda H286, al final.

## Decisión

**El modelo de mínima complejidad de la NASA** (Heffley y Mnich, CR-177476, 1988, de dominio público), en
`flight/helicoptero.ts`, con la ficha del Super Puma aparte en `flight/super-puma.ts`. Es deliberadamente mínimo y
aun así da el estacionario, la respuesta a los mandos y la maniobra moderada, y trae un procedimiento para ajustarlo a
un helicóptero concreto con lo que publica su manual, sin datos internos de nadie.

### Lo que lleva

- **El empuje del rotor**, por el elemento de pala, con el aire que baja por el disco sacado de la cantidad de
  movimiento; los dos se resuelven juntos por Newton-Raphson en cada paso. De ahí salen solos el efecto de la
  velocidad —a ochenta nudos se sostiene con la mitad de potencia que parado—, el de subir y el de bajar.
- **El disco sigue al cíclico** con un retraso de unas siete centésimas, se echa hacia atrás con la velocidad y se queda
  atrás cuando gira el fuselaje, que es de donde le viene su amortiguación.
- **El par y el rotor de cola.** Lo que el eje da al rotor lo devuelve el fuselaje girando al revés. El del Super Puma
  gira en horario visto desde arriba, como los de Aérospatiale y la mayoría de los europeos: al dar potencia el morro
  se va a la izquierda y se pisa el pedal derecho. Y cuelga en estacionario con el lado derecho un poco bajo, porque el
  rotor de cola empuja a la izquierda y el disco se inclina para pararlo.
- **El efecto suelo**, con la fórmula de Cheeseman y Bennett, que se apaga con la velocidad.
- **El anillo turbillonario**, con el modelo empírico de Johnson (NASA/TP-2005-213477): bajando casi en vertical a
  la velocidad de su propia estela, el rotor deja de sostener y se hunde solo. Ver la enmienda H16b.
- **Los motores con su regulador**, y el rotor como un volante: si se pide más potencia de la que hay, las vueltas
  caen y el empuje con ellas; sin motor, el aire que sube por el disco lo hace girar. Eso es la autorrotación, y en
  ella el par cambia de lado: se pisa el otro pedal.
- **El fuselaje** con su resistencia de frente, de lado y por debajo —donde le da la estela del rotor en
  estacionario—, el estabilizador horizontal y la deriva.
- **Las ruedas**, con muelle y amortiguador, y agarradas a su punto del suelo hasta que la fuerza pasa de lo que
  agarran; hacia delante solo frenadas, que sin freno ruedan.

### La estabilización, por niveles

Un helicóptero sin aumentación es inestable en estacionario: con un empujón crece una oscilación que en el modelo pasa
de diez grados en unos diez segundos, como en uno de verdad. Por eso la estabilización **no es una trampa**: el Super
Puma lleva piloto automático de verdad —la ficha de la EASA permite volarlo con un solo piloto si funciona un canal de
cada eje (TCDS R.002, III.16)—. Va por capas, de menos a más (`Estabilizacion`):

| Nivel | Qué hace | De dónde sale |
| --- | --- | --- |
| `ninguna` | El helicóptero tal cual | — |
| `amortiguada` | Frena los giros, con autoridad limitada | El canal de amortiguación de cualquier piloto automático |
| `actitud` | El cíclico mueve la actitud y al soltarlo se queda; los pies sostienen el rumbo parado y el vuelo coordinado deprisa | El modo básico del piloto automático del Super Puma |
| `estacionario` | Además, el cíclico pide velocidad sobre el suelo —hasta los 136 kt del crucero; deprisa, a los lados inclina para virar— y al soltarlo se para y se queda, sople lo que sople; y el colectivo pide subir o bajar, con las vueltas guardadas | El modo de estacionario y el de mantener la altura de un sistema de mandos moderno |

**Qué nivel lleva cada peldaño, propuesto para juzgarlo volando** (`estabilizacionDelPeldano` en
`flight/fdm-helicoptero.ts`):

| Peldaño | Nivel | Qué se nota |
| --- | --- | --- |
| Guyrami | `estacionario` | Soltar el cíclico es pararse y quedarse quieto; empujarlo es pedir velocidad |
| Tukã | `estacionario` | Igual: es el peldaño en el que todavía se aprende qué hace cada mano |
| Taguato | `actitud` | El cíclico mueve el morro y al soltarlo se queda donde estaba; la deriva ya es de quien vuela |
| Taguato Ruvicha | `actitud` | Igual, como el modo básico del piloto automático del Super Puma |

**El colectivo, en la de estacionario, pide subir o bajar** (`SUBE_EN_ESTACIONARIO`). Con la palanca de verdad, la
tecla la llevaba a tope en dos segundos: el rotor pedía más potencia de la que hay, las vueltas caían al 77 %, el rotor
de cola —engranado— perdía la fuerza justo cuando más par había, y el helicóptero giraba sobre sí mismo a cien grados
por segundo (Enrique, probándolo: «va dando vueltas en el aire como un loco»). Es lo que le pasa de verdad a quien tira
del colectivo de golpe, y en los peldaños de abajo no tiene que poder pasar. Así que ahí:

- a media palanca se queda a la altura que tiene; arriba sube y abajo baja, hasta 4 m/s, y cerca del suelo la bajada se
  frena sola para posarse sin golpe;
- el paso lo pone la estabilización, suave, sin dejar caer las vueltas del 98,5 %, y el pie se adelanta al par cuando
  cambia el colectivo;
- **con la tecla, la palanca tiene muelle**: soltada, vuelve sola a media palanca (`Input.ponerMuelleDelColectivo`).
  Mantener X sube, mantener Z baja, soltar se queda: lo mismo que el cíclico en ese nivel. La palanca de la pantalla y
  la del mando se quedan donde se dejan.

En la de actitud la palanca es la de verdad, pero la tecla la mueve a un ritmo de colectivo (`RITMO_DEL_COLECTIVO`, de
abajo a tope en unos seis segundos) y no al del gas de un avión.

Es la misma idea que la escalera de los avisos (`flight/escalera.ts`): lo que crece con el peldaño es lo que se le deja
a quien vuela, no lo que hace el helicóptero. Ningún peldaño baja a `amortiguada` ni a `ninguna`: el Super Puma de
verdad no se vuela sin su automático, y aquí no se enseña lo que allí no se hace. Cambiar de peldaño en el aire cambia
el nivel sin soltar nada (`ponerEstabilizacion` se queda con la actitud y el rumbo de ese momento).

## En el juego, escondido, y después en el hangar

**Desde el 12-11 está en la flota y en el hangar** (Enrique: «Dale por ahí»): es el **JAZ 70 Kirikiri'i**, el
halconcito colorado que se queda quieto en el aire, con su silueta propia, entre el JAZ 60 y el JAZ 90 (ver
`flight/flota.ts`). Se elige en «¿Con qué volás?» **solo en Tenerife Norte**, donde tiene su helipuerto; ofrece su
vuelo libre y la misión de Teno, y la tecla de cambiar de aparato lo incluye allí. Sigue fuera de `AIRCRAFT`, que es lo
que recorren las lecciones, los ejercicios y las cuentas de pista: la lista de todo lo que se vuela es `AERONAVES`
(`flight/aeronaves.ts`), con la regla de dónde se ofrece cada uno. Lo que sigue es cómo entró, escondido, y sigue
valiendo con la dirección.

Para probarlo en la web y afinar los mandos antes de que llegue el modelo en 3D, el helicóptero se volaba con
**`?avion=super-puma`** en la dirección, y solo así. No estaba en `AIRCRAFT`: no salía en el hangar, ni en el cambio de
avión, ni en ninguna lección, y no se guardaba en el perfil. Entra directo en Tenerife Norte, **posado en el helipuerto
del Ejército** junto a Los Rodeos (GCXM, puesto a mano con los datos del AIP, que OpenStreetMap no lo trae: ver
`helipuertosAMano`), cara al viento, con el rotor en sus vueltas y el colectivo abajo. Se vuela suelto: la vuelta al campo, sin misión, sin destino y sin vecinos. Con `&mision=teno`, la suya, la única que se le ofrece.

- **El adaptador** (`flight/fdm-helicoptero.ts`) pone el modelo detrás del contrato `FlightModel` de los aviones. El
  gas es el colectivo (no vuelve solo, como la palanca de verdad, que tiene fricción); la profundidad, el cíclico
  adelante y atrás, con el mismo sentido —tirar es morro arriba—; los alerones, el cíclico a los lados; el timón, los
  pedales; el motor, los motores, y los frenos, los de las ruedas. Lo que el contrato pregunta y solo tiene sentido en
  un avión se contesta con lo que significa en un helicóptero, y cada método dice por qué: el gas «para una velocidad»
  es el colectivo del estacionario, la velocidad máxima es la VNE de la ficha, y los dos límites de la toma son los de
  la norma de certificación del tren (CS 29.725 y 29.727: unos 2,0 m/s de caída sin más y 2,4 de reserva). Una toma
  por encima de eso rompe el helicóptero, como en los aviones lo dice su modelo.
- **La ficha del juego** (`flight/helicoptero-en-el-juego.ts`) es lo que el juego pregunta a cualquier aeronave —el
  peso, el depósito, el sonido, las velocidades con que se juzga— contestado como un helicóptero, con la ficha del
  rotor colgada en `AircraftConfig.helicoptero`. El combustible se cuenta con el empuje, así que la potencia de los
  motores se pasa a un empuje equivalente con el consumo de un turboeje (unos 0,36 kg/kWh): en estacionario gasta del
  orden de 600 kg a la hora.
- **Lo de avión que sobra se aparta en su sitio**, mirando `aircraft.helicoptero`: sin plan de vuelo (ni fases, ni
  calles, ni lámpara de la torre, ni carrera con sus cantos), sin los juicios de la toma (en la pista o fuera, con
  tren), sin tope ni ayuda de rodaje, sin la mano del teclado, sin la nivelada ni el piloto automático del avión —su
  automático es la estabilización—, sin reversa y sin compensador; y sin lo que acompaña la vuelta a una pista: el
  circuito dibujado, la tarjeta del PAPI, los consejos de la recogida y la banda de velocidad lenta o rápida, que es
  de un ala que entra en pérdida. El choque contra un edificio y el golpe al tocar
  siguen: eso le pasa igual a un helicóptero. Posado, lleva el freno de estacionamiento puesto, que es como se despega
  en uno de verdad; rodar llega con el resto del paso 3.
- **En pantalla**, dos tarjetas con sus rótulos de cabina: **NR**, las vueltas del rotor, y **TQ**, el par de los
  motores, en tanto por ciento. Las agujas de los motores del cuadro marcan también el par, rotuladas TQ, y la tarjeta
  del gas se llama **COLL**: es el colectivo, no un gas. Velocidad, altura y velocidad vertical, las del cuadro de
  siempre. Ni flaps, ni tren, ni aerofrenos, ni reversa, ni piloto automático: no los lleva.
- **El modelo de verdad** (`modelos/jaz-super-puma.py`, el paso 2) se carga como los de los aviones, y la silueta de
  cajas se queda solo mientras llega. **Su rotor es el del kit de arte** (`world/rotor-del-helicoptero.ts`):
  parado, las palas caen sobre su bisagra; girando, se enderezan, suben al cono con el empuje y se funden en un
  disco translúcido con el aro de las puntas en terracota y cuatro sombras de pala que giran despacio. Nunca las palas
  de verdad a toda velocidad, que a sesenta imágenes por segundo harían la rueda de carro: mientras se ven, el eje no
  gira a más de 0,6 vueltas por segundo, y según se funden se para y giran las sombras. El disco toma el color de las
  palas y lleva luz, así que de noche se apaga con el helicóptero. Las luces de posición se buscan con los rotores
  quitados, que si no salían en las puntas de las palas.
- **La silueta provisional** (`world/silueta-de-helicoptero.ts`), hecha con piezas por código, es el respaldo mientras
  carga el modelo. Mide lo de la ficha —rotor de 15,60 m y cuatro palas, el de cola de 3,05 m y cinco, a 9,4 m
  detrás del mástil y a la derecha de la deriva— y **gira a las vueltas del modelo**, el principal en horario visto
  desde arriba: si caen las vueltas, se ve. La vista de cabina funciona sin cabina por dentro: los ojos van en el
  asiento de la derecha y se ve el mundo por donde iría el cristal.
- **El banco** `scripts/ver-helicoptero.mjs` lo vuela entero en el juego de verdad: posado, despega con el colectivo,
  estacionario, adelante con el cíclico, vuelta al helipuerto y toma, y mira la pantalla.

## Los números, y de dónde salen

Lo que publica la ficha se pone tal cual; lo que no publica nadie se supone con un valor normal para un helicóptero de
su tamaño; y unas pocas cosas se **ajustan** para que el modelo dé lo que dice la ficha, que es el procedimiento del
informe de la NASA. Cada número dice cuál es en `super-puma.ts`.

| Qué | Cuánto | De dónde |
| --- | --- | --- |
| Rotor principal | 15,60 m, 4 palas, 265 rpm | EASA, TCDS R.002 n.º 18, III.4.2 y III.9 |
| Rotor de cola | 3,05 m, 5 palas | TCDS, III.4.3 |
| Vueltas con motor | de 245 a 275 rpm | TCDS, III.9 |
| Vueltas sin motor | de 220 a 290 rpm por debajo de 100 kt | TCDS, III.9 |
| Peso máximo | 8.600 kg | TCDS, III.12 |
| Vacío | 4.711 kg: el máximo menos 3.889 kg de carga útil | Airbus, página técnica del H215 |
| Motores | 2 Makila 1A1, 1.357 kW al despegue cada uno | TCDS, III.5.1; Airbus |
| Del rotor al de cola | 9,4 m: la «D-value» de 18,70 m menos un radio de cada uno | Airbus |
| Techos en estacionario | 2.300 m fuera del efecto suelo; 3.250 m dentro | Airbus, sin decir a qué peso; se toman al máximo |
| Crucero recomendado | 136 kt | Airbus |
| Ruedas, altura del rotor y del rotor de cola | De rueda a rueda 5,2 m, vía de 3,1 m, el plano de las palas a 4,30 m del suelo | La muestra de arte: el plano de tres vistas del AS 332 de fuselaje corto, a la escala de la ficha |
| Cuerda de la pala, torsión, perfil, inercias, centro de gravedad | Supuestos | Valores normales; las inercias, del orden del UH-60 del informe de la NASA |
| Sentido de giro | Horario visto desde arriba | aerospaceweb.org; tripulaciones del Puma |

**Lo que se ajusta, y con qué:**

- **Cómo cae la potencia con la altura**: casi como la densidad (exponente 1,07), para que el techo fuera del efecto
  suelo al peso máximo caiga en los 2.300 m de Airbus. Sale en **2.297 m**.
- **El paso mínimo del colectivo**: con la palanca abajo del todo y a 70 kt sin motor, las vueltas se quedan en 268 rpm
  al peso máximo y en 232 con 6.500 kg, dentro de las de la ficha sin motor a los dos pesos. Con un paso mínimo de 4°
  se embalaban a 390.

**Lo que no se ajusta, y se mira:**

- **El techo dentro del efecto suelo**: sale en **3.296 m** con las ruedas a un metro del suelo —el plano de las palas a
  5,3 m, con la altura de la muestra de arte—, frente a los 3.250 de Airbus. Es la prueba de que el efecto suelo y la potencia
  están bien a la vez.
- **El estacionario a nivel del mar** pide 1.993 kW, el 73 % de la potencia de despegue, y volado pide lo mismo que la
  cuenta sin volarlo.
- **La curva de la potencia**, en vuelo nivelado al peso máximo: 1.306 kW a 40 kt, el mínimo de 1.019 kW hacia 80 kt,
  y 1.440 kW a 136 kt, con el morro 2,7° abajo. Con la autonomía y el alcance de Airbus —4 h 25 min y 866 km con el
  mismo combustible—, si el alcance se vuela a 136 kt se gasta allí un 29 % más que en el mínimo; el modelo da un 41 %.
  Es la placa plana del fuselaje, supuesta en 2,8 m²: si aparece una cifra pública del par en crucero, es con lo que
  se afina.
- **La autorrotación** baja a 11,6 m/s al peso máximo, unos 2.300 pies por minuto, a 70 kt; y con el pedal izquierdo
  pisado a media carrera, porque el par cambia de lado.

## Arrancar, parar y rodar

- **Arrancar lleva su rato.** Un motor parado no da nada mientras el arrancador lo mueve y se enciende, y después la
  potencia que puede dar sube hasta la de vuelo: medio minuto en total, supuesto. El regulador pide la que haga falta
  para las vueltas nominales, así que el rotor coge vueltas tan deprisa como deja esa potencia contra su inercia: a los
  27 s de empezar está en sus 265 rpm.
- **El freno del rotor** lo para desde el 40 % de sus vueltas en unos quince segundos, y por encima no se pone, que se
  quemaría. Puesto, los motores arrancan y se quedan al ralentí sin mover el rotor. Las dos cifras son supuestas.
- **Al parar los motores, el rotor sigue girando solo** minutos, frenado por el aire, como en uno de verdad, si no se le
  pone el freno.
- **Se rueda** con un poco de colectivo y el cíclico adelante, como se rueda un helicóptero con ruedas; la de morro se
  orienta sola y **se gira con los pedales**, que mueven el rotor de cola. Las principales agarran de lado y frenan.
- **Despegar sin corregir con el cíclico**: el helicóptero que se aligera se inclina sobre sus ruedas —el mástil cae
  hacia delante y el rotor de cola empuja a un lado—, sale torcido y, sin nadie que lo sostenga, en el aire se va. Con
  las medidas de la muestra de arte se inclina veinte grados de morro antes de despegar; con las supuestas de antes,
  más estrechas, volcaba de lado, que es el vuelco dinámico. Con la estabilización sube derecho, porque posada sigue
  sosteniendo la actitud. Lo que no hace posada es acumular: la actitud que sostiene sigue despacio la que tiene sobre
  las ruedas, y en el modo de actitud el cíclico de la mano llega además tal cual al rotor para poder rodar.

## Lo que se prueba

`flight/helicoptero.test.ts`, sin pantalla, con pilotos de prueba sencillos que llevan el colectivo y el cíclico:

- **Estacionario estable** con su estabilización: medio minuto sin deriva, sin girar y con la actitud firme. Sin
  estabilización, un empujón de 3 °/s lo saca más de diez grados; amortiguado, no; con la actitud, vuelve.
- **De estacionario a crucero sin cosas raras**: hasta los 136 kt, sin perder más de 25 m, sin alabear más de 6°, con
  las vueltas siempre dentro de las de la ficha y acabando con el morro un poco abajo. Es el criterio de cierre del
  issue #109.
- **Los techos, la curva de la potencia y la autorrotación**, contra la ficha, como arriba.
- **El par**: al dar potencia sin pisar, el morro a la izquierda; con el pedal derecho, se para.
- **Por encima del techo**, pidiendo más de lo que hay, las vueltas caen por debajo de las 245 de la ficha y se hunde.
- **En el suelo**: posado con el rotor girando y el freno puesto, quieto; y despega con el colectivo más bajo que el del
  estacionario lejos del suelo, por el efecto suelo.
- **Arrancar, parar y rodar**: el rotor coge vueltas cuando los motores dan potencia; con el freno del rotor no gira;
  parado sigue girando solo y el freno no entra deprisa; rueda, gira con los pies y para con el freno; y sin
  estabilización ni mano en el cíclico, al despegar se va.

## Lo que no hace, todavía

- ~~**El anillo turbillonario**~~: hecho, con el modelo de Johnson de la NASA. Ver la enmienda H16b, al final.
- **El acoplamiento entre cabeceo y alabeo** del rotor, que existe; la estabilización lo esconde y se deja para cuando
  haga falta.
- **La velocidad máxima** no la pone la potencia: el modelo pasaría de los 167 kt de la ficha (TCDS, III.8). Lo que
  limita de verdad es la pala que se retira; en el juego será un aviso, en el paso 3.
- **Cuánto tarda de verdad en arrancar** el Super Puma, y desde qué vueltas se pone su freno del rotor: son supuestos
  hasta que aparezca su manual de vuelo.

## Enmienda H16b (16-11-2026) — El anillo turbillonario

**Sale de «Lo que no hace, todavía».** Bajando casi en vertical a la velocidad del aire que echa el rotor, el
rotor se mete en su propia estela: los torbellinos de las puntas no se van, se juntan en un anillo, y el aire da
vueltas por el disco en vez de atravesarlo. Es real, es de lo que se enseña —el issue #111 lo pide como otra de la
familia de «lo instintivo es lo equivocado»— y la cantidad de movimiento no vale ahí: supone una estela limpia, con el
aire yendo en un solo sentido, y bajando entre 0 y 2 veces la inducida en estacionario no lo hay. La solución que daba
el modelo seguía la rama de subir, estable, como si no pasara nada.

### Con qué modelo

**El de Johnson** (W. Johnson, *Model for Vortex Ring State Influence on Rotorcraft Flight Dynamics*,
NASA/TP-2005-213477, 2005, de dominio público), tablas 3 y 4. Es una extensión paramétrica de la cantidad de
movimiento para la inducida media, hecha a propósito para la dinámica de vuelo y para simuladores en tiempo real
«including training simulations», y se construye con el **borde de la inestabilidad medido**: el Dauphin de los
ensayos de Taghizad y el V-22 en vuelo, y los rotores de túnel de Drees, Castles y Betzina. No pide nada del rotor
—ni solidez ni torsión—, solo vh = √(T/2ρA) del empuje del instante, así que vale para el Super Puma sin ajustar nada.
El modelo de la NASA (Heffley y Mnich) ya resuelve la inducida junto con el empuje de la pala; aquí solo cambia,
dentro de esa zona, la relación entre los dos.

Lo que dice, con la velocidad vertical Vz (positiva subiendo) y la del plano Vx en múltiplos de vh, y Vz + v el aire
que atraviesa el disco:

| Punto | Vz/vh | Qué es |
| --- | --- | --- |
| D | −0,2 | Donde empieza a apartarse de la cantidad de movimiento |
| N | −0,45 | Mínimo del aire total, 0,85: el borde de arriba de la inestabilidad |
| X | −1,5 | Máximo, 1,25: el borde de abajo |
| E | −2,0 | Donde vuelve a la base, ya con el aire subiendo por el disco |
| M | Vx/vh = 0,95 | Con esta velocidad en el plano el anillo ya no existe; N y X se juntan antes |

**Entre N y X, bajar más deprisa hace pasar más aire por el disco**, y con el mismo colectivo eso es menos empuje: bajar
hace bajar más. Ésa es la inestabilidad, y es lo que la cantidad de movimiento no puede dar. Más abajo de X el
modelo vuelve a ser estable, y ahí se queda el helicóptero hundiéndose deprisa.

Tres decisiones, todas para no tocar lo que ya estaba:

- **κ = 1 en la inducida y f = 1.** Las pérdidas de las puntas, el 1,15 de siempre, siguen en la potencia
  (`FACTOR_INDUCIDO`); Johnson las mete en la inducida, y meterlas aquí cambiaría el estacionario y los techos
  contrastados con Airbus. La f de Johnson, que deja rebajar la inestabilidad, entera.
- **Fuera de la zona, la cantidad de movimiento tal cual, al decimal.** Bajando menos de 0,2 vh o con más de
  0,95 vh en el plano, `resolverDisco` devuelve lo de siempre, y en el borde los dos modelos dan lo mismo —en D sin
  pendiente; en M lo que añade el anillo se anula—, así que no hay salto. Las pruebas de `helicoptero.test.ts` y
  `fdm-helicoptero.test.ts` pasan sin tocarlas, y `anillo-turbillonario.test.ts` comprueba la igualdad en estacionario,
  subidas, crucero, autorrotación y efecto suelo.
- **Sin el retraso de Johnson.** Él pone un retraso de primer orden a la inducida para el tiempo que tarda en formarse
  el anillo; aquí es casi estática, que con el paso de 1/240 s y la masa del Super Puma ya tarda segundos en notarse.
  Si hace falta afinar la entrada, es lo primero que se pone.

Solo en el rotor principal. **El de cola también entra en anillo** —es uno de los mecanismos de la pérdida de eficacia
del rotor de cola— pero no se ha medido aquí y es otra lección.

### Lo que da, al peso máximo y a 1.500 m

Con vh ≈ 14,4 m/s:

- **Quieto, el colectivo una décima por debajo del que sostiene, y suelto.** A los cuatro segundos baja a 5 m/s, a los
  seis pasa N, a unos 6,5 m/s, y sin tocar nada se va a 17 m/s a los doce y se queda en **26 m/s, unos 5.100 pies por
  minuto**, a 1,76 vh. El manual de la FAA: «a descent rate that may approach 6,000 feet per minute». Con la cantidad
  de movimiento de antes, el mismo colectivo se quedaba en 8,5 m/s, estable; con media décima, 4 m/s antes y ahora,
  que eso no llega a N.
- **Lo mismo volando a 40 nudos**: baja a 5 m/s y se queda; no entra.
- **Dentro, subir el colectivo no saca.** Bajando a 24 m/s, una décima y media, tres o la palanca entera: los motores
  al tope (de 2.350 a 2.470 kW), las vueltas del rotor a 250, 224 y 190 rpm —por debajo de las 245 de la ficha con
  motor—, y sigue bajando a 24 o 25 m/s.
- **Con el cíclico adelante sale**, el morro doce grados abajo y el colectivo donde estaba: fuera del anillo a los ocho
  segundos, a los diez baja a 6 m/s con 44 nudos, y se pierden unos doscientos metros, con el rotor en sus 265 rpm.
  Por eso se enseña con altura de sobra: la FAA pide practicarlo para salir por encima de mil pies.
- **En la estabilización de estacionario, la palanca abajo baja a 4 m/s y se queda**: 0,27 vh, entre D y N, nunca
  dentro.

**Y en el juego**, con un banco de navegador en Taguató, a 600 m sobre el helipuerto de Los Rodeos —unos 1.230 m de
altitud— y quieto sobre el sitio con el cíclico, como un piloto: el colectivo una décima abajo y suelto, entra a 5,9 m/s
(0,46 vh), sale la tarjeta y se pide la frase una vez, y en doce segundos baja a 20,6 m/s, 4.060 pies por minuto. Con
el cíclico adelante sale con 43 nudos, bajando a 5,9 m/s y 174 m más abajo, el rotor al 100 %. En Tukã, con la palanca
abajo, no pasa de 4,6 m/s ni entra.

En la primera pasada el banco no llevaba el cíclico, y el helicóptero, colocado en el aire con el morro a nivel, se fue
hacia delante a 9 m/s en doce segundos: con el mismo colectivo no entró, porque esa velocidad ya lo saca de la zona.
Por eso el banco sostiene el sitio con el cíclico, que es como se coge el anillo de verdad: queriendo quedarse quieto
fuera del efecto suelo mientras se baja, «attempting to hover OGE without maintaining precise altitude control».

**Lo que no da, y por qué.** El manual de la FAA dice que subir el colectivo, además de no sacar, **hunde más**:
«this only results in increasing the stalled area of the rotor, thereby increasing the rate of descent». Es la pérdida
de la parte de dentro de las palas, que con el aire subiendo por ahí trabaja con mucho ángulo. Este modelo no tiene
pérdida de pala —la sustentación del elemento de pala es lineal—, así que lo que da es lo que dice Johnson: «while the
response to control is still a positive acceleration increment, the control authority is not sufficient to reverse
the motion». O sea: no se sale, se gasta toda la potencia y las vueltas se caen del verde, que en el de verdad es
justo meter las palas en pérdida; pero la bajada no crece. Y al principio, antes de que se desarrolle —a 10 m/s—, un
colectivo a tiempo sí frena, que es lo que dice Johnson y en lo que se apoya la técnica de Vuichard, la que el manual
de 2019 recoge: potencia y cíclico **a un lado**, para salir de la columna de aire. Lo que saca siempre, a cualquier
altura de la entrada, es lo que dicen las dos fuentes y lo que se enseña: **cíclico adelante**.

### Dónde se ve

**El modelo es el mismo en los cuatro peldaños**, como todo el de este ADR: la física no cambia de peldaño. Lo que
cambia es la estabilización, y con ella sale sola la línea del #111, «con cuatro años esto no existe»:

- **Guyrami y Tukã** llevan la de estacionario, que manda la velocidad vertical y bajando no pide más de 4 m/s
  (`SUBE_EN_ESTACIONARIO`): de 0,27 a 0,34 vh según el peso y la altura, por debajo de N. No se entra, y no hay
  nada que esconder ni que falsear.
- **Taguató y Taguató Ruvicha** llevan la de actitud, con el colectivo de verdad: ahí se entra si se baja así.

**Ninguna caja suena.** No consta que el AS 332 L1 ni el H215 lleven un aviso de anillo turbillonario —no lo trae la
ficha de la EASA ni nada público de Airbus que se haya encontrado—, y lo que el avión no lleva no se inventa
(regla 4). Así que lo cuenta quien lo contaría sentada al lado, como en la avioneta (`flight/escalera.ts`):

- **La tarjeta**, al pasar N, con un dibujo nuevo, `ciclico-adelante`: el helicóptero de perfil con el morro abajo y
  una flecha hacia delante. El dibujo en los cuatro peldaños, «¡Adelante!» en Tukã y la frase desde Taguató: «Te
  hundís en el viento de tu rotor: cíclico adelante y ganá velocidad».
- **La instructora, con calma, en los tres de abajo** (`laInstructoraLoExplica`), que en la práctica es Taguató: qué
  pasa, que el colectivo no saca y cómo se sale (`vuelo.anillo`, al final de la lista de grabar y esperando su toma).
  En Taguató Ruvicha, la tarjeta sola, como toda explicación en el peldaño de cabina.
- **Solo con los motores dando potencia**, del 20 al 100 % de la que hay, que es la segunda condición del manual de
  la FAA. Bajando en vertical sin motor, el rotor cae en la misma zona de la curva —entre X y E—, pero eso es la
  autorrotación (#110), y lo que se cuenta ahí es otra cosa.
- **Se rearma al salir de la zona entera**, no con el reloj: un aviso vuelve cuando cambia algo que pasa.

Ver `inducidaEnDescenso` y `zonaDelAnillo` en `flight/helicoptero.ts`, `mirarElAnillo` en `game.ts`, y
`flight/anillo-turbillonario.test.ts`.

**Fuentes**

- W. Johnson, *Model for Vortex Ring State Influence on Rotorcraft Flight Dynamics*, NASA/TP-2005-213477, NASA Ames,
  diciembre de 2005: el modelo (tablas 3 y 4), la caída del Dauphin y la recuperación —«a drop in collective and
  forward cyclic for a helicopter»—.
- FAA, *Helicopter Flying Handbook*, FAA-H-8083-21B (2019), capítulo 11, «Vortex Ring State»: las tres condiciones
  —bajar casi en vertical al menos 300 pies por minuto, con del 20 al 100 % de la potencia y por debajo de la
  velocidad de sustentación por traslación—, los 6.000 pies por minuto, lo que hace el colectivo, la recuperación de
  siempre —ganar velocidad y bajar algo el colectivo— y la de Vuichard.

## Enmienda H16a (16-11-2026): la autorrotación hasta el suelo (#110)

**El criterio de cierre del #110 —cortar los motores a 500 ft y llegar entero— se cumple, y se prueba volándolo**
(`flight/autorrotacion.test.ts`). Se vuela como lo pide el manual de helicópteros de la FAA, de dominio público
(FAA-H-8083-21B, capítulo 11, «Straight-In Autorotation», págs. 11-1 a 11-5): colectivo abajo en cuanto se paran los
motores, las vueltas en su banda con él, la velocidad de planeo con el cíclico, la recogida a la altura del manual,
nivelar a la actitud de posarse y amortiguar con el colectivo, que gasta lo que guarda el rotor girando. El manual deja
las alturas y la velocidad al de cada tipo, y el del Super Puma no es público, así que:

| Qué | Cuánto | De dónde |
| --- | --- | --- |
| Velocidad del planeo | 70 kt | La que el modelo ya probaba contra las vueltas sin motor de la ficha (TCDS R.002, III.9); cerca de la de menos potencia, hacia 80 kt, que es la de menos bajada |
| Altura de la recogida | 100 ft de las ruedas | El alto de la horquilla de la FAA, de 40 a 100 ft según el helicóptero (FAA-P-8740-71, *Planning Autorotations*), porque este es de los pesados |
| Nivelar y amortiguar | 15 ft | El alto de los 3 a 15 ft de la FAA para el tren al nivelar (11-5) |
| Cuánto sube el morro | Hasta 20°, según lo que baja | Lo que dio la toma más suave; y no más, que una recogida que hace subir el helicóptero gasta las vueltas (11-4) |
| Entero | Toma por debajo de 2,0 m/s, morro entre 0 y 10°, alas a menos de 5°, y rueda y para | La toma, la de CS 29.725 que juzga el juego; el morro, por el rotor de cola, a 9,4 m del mástil y a 1,9 m del suelo, que toca pasados unos 14° |

**Lo que da**, al peso máximo y cortando a 500 ft desde 80 kt, salvo donde se dice:

| | Bajada en el planeo | Vueltas en el planeo | Toma | Morro al tocar | Velocidad al tocar | Vueltas al tocar |
| --- | --- | --- | --- | --- | --- | --- |
| Con la palanca de verdad (actitud, Taguató) | 8,9 m/s | 232–243 rpm | 1,37 m/s | 3,5° | 42 kt | 173 rpm |
| Con la ayuda (estacionario, Tukã), sin tocar nada | 9,9 m/s | 236–238 rpm | 1,51 m/s | 5,1° | 35 kt | 142 rpm |
| Con la ayuda, desde 40 kt | 12,0 m/s | 247–256 rpm | 1,68 m/s | 5,7° | 32 kt | 134 rpm |
| Con la ayuda, con 6.500 kg | 8,2 m/s | 203–225 rpm | 1,33 m/s | 4,8° | 32 kt | 130 rpm |
| Con la ayuda, parado a 1.000 ft | 15,3 m/s | 246–254 rpm | 1,54 m/s | 5,0° | 33 kt | 143 rpm |
| Con la ayuda, parado a 500 ft | — | — | 11,4 m/s: se rompe | | | |

Y en el suelo, con los frenos y el colectivo abajo, para en cinco a siete segundos sin ladearse más de un grado.

**Lo que hubo que arreglar, medido.** Con la palanca de verdad, el modelo ya llegaba. Con la ayuda de estacionario
—la de Guyrami y Tukã—, no:

- **Soltar el cíclico era pararse**, y parado en el aire sin motor se baja casi en vertical, a 41 m/s desde 500 ft; y
  **el colectivo guardaba el 98,5 % de las vueltas hasta el suelo**, de modo que desde 68 kt, con la palanca empujada
  hasta los cien pies, tocaba a 5 m/s con el rotor lleno. Ahora, sin motor (`faseDeAutorrotacion` en
  `flight/helicoptero.ts`: sin el mando de los motores o mientras no dan ni un cuarto de su potencia), la ayuda pide la
  velocidad de autorrotación con el cíclico como esté —empujado picaba a cien nudos y a 19 m/s—, sube el paso solo si
  las vueltas pasan de las nominales, recoge a cien pies, nivela a quince y gasta las vueltas en amortiguar. Es lo que
  hace un piloto; en estos peldaños la ayuda ya era dueña del colectivo, y ahora lo es también de la recogida.
- **El pie se adelantaba al par también sin motor**: al subir el colectivo para amortiguar metía todo el pedal, el morro
  giraba treinta grados por segundo y tocaba ladeado siete. Sin motor no hay par que adelantar.

La inercia del rotor y el embrague no se tocan: con los 10.000 kg·m² supuestos y la rueda libre de siempre —los motores
nunca frenan el rotor—, lo que guarda el rotor alcanza para pasar de unos 4 m/s a 1,4 en los últimos cuatro metros.

**Lo que dice el diagrama de altura y velocidad**, que cada helicóptero lleva en su manual (FAA-H-8083-21B, capítulo 7):
parado en el aire a 500 ft no da tiempo a coger la velocidad del planeo, y no se llega; a 1.000 ft, sí. Es real, y no se
le pone remedio: por eso el ejercicio empieza a mil pies.

**El ejercicio** (`autorrotacion` en `flight/ejercicios.ts`) se ofrece desde Tukã, como el planeo del avión: es el
mismo mensaje. Empieza a 1.000 ft sobre la cabecera de la pista en uso, a 70 kt y con el tren fuera —recogido, posarse
es de panza, y el juego lo rompe—; la instructora lo presenta, a los catorce segundos se paran los dos motores y se posa
en la pista, que es llano y sin casas. El hangar se lo ofrece al JAZ 70 junto a su vuelo libre y su misión, y deja de
ofrecerle los de avión: V1, el planeo de ala, un motor, el simulador y la tormenta se le colaban por `valePara` (ahora
`deHelicoptero` en `seOfrece`). Sin MAYDAY ni bomberos: a esa altura se vuela y nada más, y la frase de los bomberos es la
de un avión que vuelve a su pista.

**La explicación.** La presentación, en los peldaños donde se ofrece; al pararse los motores y al llegar a la recogida, la
instructora en los de abajo —en Tukã cuenta lo que hace la ayuda; en Taguató dice qué hacer—; y el cierre, con su
felicitación. El dibujo es el helicóptero de perfil con las dos zetas del motor dormido. El mensaje es el del #110: sin
motor no se cae, el aire que sube hace girar el rotor, y con su giro se posa.

**Lo que dice la máquina.** El Super Puma lleva aviso sonoro de vueltas bajas del rotor: en el AS332L2 G-CHCF, al caer las
vueltas en una toma de entrenamiento, «the low rotor speed aural warning activated» (AAIB Bulletin 2/2009,
EW/C2007/11/03). Suena en los cuatro peldaños por debajo de 220 rpm, el mínimo sin motor de la ficha, y la instructora lo
explica detrás en los de abajo: en el aire, colectivo abajo; en la toma sin motor, que es lo normal, porque las vueltas se
gastan en posarse. Se rearma cuando las vueltas pasan de 230, no con el reloj. Ni el umbral del de verdad ni cómo suena
están publicados: el sonido es una forma, como el pitido de precaución (`ROTOR_BAJO` en `audio/tonos-de-aviso.ts`). Y la
fuente es del L2, el Mk II de la misma familia: que el C1/L1 lo lleve igual se supone.

**En el juego de verdad**, con el banco del navegador (Tenerife Norte, sin viento, con la tarjeta Intel): en Tukã sin
tocar nada, la ayuda frena hasta casi pararse a mil pies antes del corte, coge la velocidad sin motor y se posa en la
pista a 1,57 m/s y 31 kt, con el aviso de vueltas bajas en los últimos cuatro metros; en Taguató, un piloto de banco
que hace el procedimiento con la palanca de verdad se posa a 1,32 m/s. Los dos cierran el ejercicio como hecho. Y el
banco encontró lo de avión que la lección de aterrizar traía al helicóptero, y se calla mientras dura el ejercicio
(`autorrotacionPracticada` en `game.ts`): «positive rate, gear up» y su «metélo» a mil pies, con el tren que hace falta
para posarse; los consejos de la final («vamos lentos, bajá la nariz»); el *sink rate*; y «terrain, pull up» con su
«Subí» a cuarenta metros del suelo, que sin motor es lo que no se puede hacer. Fuera del ejercicio esos avisos siguen
como estaban. También dos cosas del helicóptero en general: el marco rojo de la pérdida alrededor del horizonte —que
es de un ala, y se encendía bajando sin motor con el aire dando en el fuselaje desde abajo— ya no sale en el
helicóptero; y la palanca que pone el juego al empezar en el aire es la que sostiene la altura a esa velocidad
(`colectivoNivelado`), no la del estacionario, con la que subía a diez metros por segundo hasta el corte.

**Lo que queda:**

- ~~**El paso mínimo** se ajustó a 3.000 m.~~ Hecho: 8,5°, ver la enmienda H19c. A nivel del mar y con 6.500 kg, con la palanca abajo, las vueltas del planeo
  bajan a 203 rpm, por debajo de las 220 de la ficha; la FAA dice que los topes se ajustan para que con poco peso den el
  mínimo (11-4). Reajustarlo sube las vueltas arriba y cambia la prueba «sin motor» de `helicoptero.test.ts`.
- **El golpe de la cola** no lo lleva el modelo: la prueba lo mira por la actitud al tocar.
- ~~**Los motores se apagan como al pararlos**~~ (hecho: ver la enmienda H19c), en ocho segundos: un fallo de verdad es más brusco. La ayuda entra en
  autorrotación en cuanto se cortan; a mano, la potencia se va en unos cuatro.
- **La bajada vertical sin motor** cae en la zona del anillo turbillonario de la enmienda H16b. Medido con él dentro:
  desde 80 kt a 500 ft y en el ejercicio, que frena antes del corte, el rotor no entra nunca en ella; parado a 1.000 ft
  pasa 0,9 s «cerca» mientras coge velocidad y se posa a 1,54 m/s, como sin él; parado a 500 ft pasa 1,2 s, 0,3 de ellos
  dentro, y no llega, como no llegaba. Por eso la ayuda pide la velocidad de planeo hacia delante y no se baja en
  vertical.

## Enmienda H17a (16-11-2026): las cuatro lecciones del ala rotatoria (#113)

**Lo que faltaba no era física, eran lecciones.** El estacionario con su ayuda, el par y el pedal, el efecto suelo y la
autorrotación ya estaban en el modelo; faltaba darles un principio, un final y alguien que las cuente a quien no lee.
Salen del manual de helicópteros de la FAA (*Helicopter Flying Handbook*, FAA-H-8083-21B, 2019, de dominio público), que
se cita en `CREDITOS.md` sin su logotipo:

1. **Quedarse quieto** (`estacionario`): el estacionario es lo más difícil de volar un helicóptero —el rotor mueve su
   propio aire, y ese aire lo empuja—: «Hovering is the most challenging part of flying a helicopter. This is because a
   helicopter generates its own gusty air while in a hover» (capítulo 2, «Hovering Flight»). Así que sostenerlo diez
   segundos se celebra.
2. **El par** (`par`): más colectivo, más par, y el morro se va; el pedal mueve el rotor de cola, y se queda
   (capítulos 2 y 3).
3. **El efecto suelo** (`efecto-suelo`): cerca del suelo sostenerse cuesta menos (capítulo 2), y se ve en la aguja de la
   fuerza, el FLI.
4. **La autorrotación**: es el ejercicio de la enmienda H16a, y se enlaza tal cual. No se rehace.

### Cómo entran

**Por la puerta de los ejercicios, como la tormenta.** Son tres entradas más de `EJERCICIOS`, con `escena: "rotor"` y
`deHelicoptero`, delante de la autorrotación: el hangar del JAZ 70 las ofrece en ese orden detrás del vuelo libre y de
Teno, cada una con su dibujo; `?ejercicio=estacionario` las pone sin hangar, y el juego las presenta antes y las celebra
al acabar. No falla nada, así que no las lleva `practica.ts` sino su propia práctica, `flight/lecciones-del-rotor.ts`,
que como las otras dos lee el vuelo y devuelve sucesos; quién dice qué en cada peldaño lo decide `game.ts`
(`practicarElRotor`). Empiezan donde empieza el helicóptero: posado en su helipuerto con el rotor en marcha.

**Para quien no lee**: cada una tiene su dibujo en la ficha del hangar y en la tarjeta —el helicóptero quieto entre dos
flechas; visto desde arriba, con el morro que se va a la izquierda; el aire de su rotor que rebota en el suelo—, y la
tarjeta va diciendo qué toca con un dibujo nuevo para subir, para bajar y el pedal de siempre. La instructora presenta y
celebra en los cuatro peldaños, y lo de por el camino lo cuenta en los tres de abajo; en Taguató Ruvicha, la tarjeta
sola. Donde la ayuda lleva el colectivo se dice «soltalo»; con la palanca de verdad, soltar no para nada y se dice otra
frase. Trece frases nuevas, al final de `scripts/frases-para-grabar.mjs`, en calma; hasta que se graben, la lección se
cuenta con el dibujo y el texto, como todo ejercicio (`decirDelEjercicio`).

**El logro se celebra en el aire**, que es donde pasa: el sonido del logro, la tarjeta con el helicóptero y la marca
de hecho —no el dibujo de lo que se pedía, que en Guyrami, sin palabras, era la misma tarjeta otra vez— y la
instructora. El panel del
final espera a que se pose, como el de la tormenta: taparle la pantalla a quien está colgado a tres metros del suelo
sería dejarlo sin ver.

### La medida, que es la del juego

Lo que se celebra se juzga con números, y los números no se enseñan: se ve el helicóptero que no se mueve, el morro que
gira, la aguja que sube y baja.

| Lección | Se logra con | Por qué |
| --- | --- | --- |
| Quieto | 10 s sin apartarse 2 m de donde se paró, ni 1 m de alto, ni 10° de morro, con las ruedas entre 0,3 y 15 m, un diámetro del rotor | Los 10 s, del #113; 2 m es menos de lo que asoma la rueda de morro, y se ve contra el suelo. Supuestos: la norma ADS-33E-PRF tiene los suyos para su maniobra «Hover», y no se han copiado sin comprobarlos |
| El par | Subiendo, con el pie del lado que para el par y el morro girando a menos de 3 °/s, 2 s | El pie del otro lado: el derecho en el Super Puma, que gira en horario visto desde arriba |
| El suelo | Quieto abajo (ruedas por debajo de 3 m) y quieto arriba (por encima de 20 m), en cualquier orden, acabando abajo | Abajo, el buje queda a menos de un radio del suelo; arriba, a más de un diámetro, donde con Cheeseman y Bennett falta menos de un 1 % para lo de lejos |

«Quieto» se cuenta desde donde se para, y no desde la hache: el logro es quedarse, no llegar.

### Por peldaño, y lo que enseña en cada uno

El modelo es el mismo en los cuatro; lo que cambia es la estabilización, y con ella lo que cada lección enseña:

- **Quieto, en los cuatro.** Con la ayuda de estacionario (Guyrami y Tukã) soltar el cíclico es quedarse, y lo que se
  aprende es que un helicóptero se queda quieto en el aire —lo que no hace ningún avión— y que el colectivo dice a qué
  altura: subir un poco, soltar y no tocar. Con la de actitud (Taguató y Taguató Ruvicha) la deriva es de quien vuela, y
  quedarse es todo el oficio.
- **El par, desde Tukã.** Con el pie puesto por la estabilización —que sostiene el rumbo parado y se adelanta al par
  cuando cambia el colectivo— el morro no se movía en ningún peldaño, y la lección no tenía nada que enseñar. Así que
  **en esta lección los pedales pasan a quien vuela** (`piesDeQuienVuela` en `helicoptero.ts`): el eje de la guiñada se
  queda con la amortiguación de la tabla de arriba, `amortiguada`, y con el pie que ya ponía la ayuda, entero y quieto
  —lo aprendido, lo que sostenía el rumbo y lo que se adelantaba al par—; el cíclico y el colectivo siguen como
  estaban. Al devolverlos, la ayuda sigue desde ese pie, sin tirón. Es como se enseña el estacionario, un mando cada vez: el instructor da
  los pedales, y se los vuelve a quedar al acabar. Se dan **ya en estacionario**, a los dos segundos quieto, y no
  posado: con el pie aprendido en el suelo, el colectivo de despegar giraba el morro a sesenta grados por segundo. En
  Guyrami no se ofrece: pide dos manos a la vez —subir y pisar— y allí todo es un gesto cada vez, y los pies los lleva
  siempre la ayuda.
- **El efecto suelo, en los cuatro.** Se ve en la aguja del FLI, que tiene su dial y su cifra desde el primero
  (`ui/vms.ts`), con la ayuda o con la palanca de verdad.
- **La autorrotación, desde Tukã**, como estaba.

### Lo que da el modelo, al Super Puma con 7.500 kg y al nivel del mar

Sin pantalla, en `flight/lecciones-del-rotor.test.ts`:

- **El suelo.** Quieto con la ayuda, los motores dan 1.547 kW con las ruedas a 2,1 m, 1.595 a 3,7, 1.650 a 9, 1.674 a 21
  y 1.679 a 29: abajo, un 8 % menos. En el FLI, de 5,7 a 6,2, unos diez grados de aguja en el dial de la VMS.
- **El par.** En estacionario con la ayuda y los pedales suyos, la X —subir a 4 m/s— lleva el morro a la izquierda a
  hasta 11 °/s, veinte grados en tres segundos; ocho centésimas de pedal derecho lo paran. Con la palanca de verdad,
  cinco centésimas de colectivo lo llevan a unos 4 °/s. Sin tocar nada, quieto, se va despacio, menos de 1 °/s: los
  pies de un estacionario nunca están quietos.
- **Quieto.** Con la ayuda, la X tres segundos y soltarla lo logra hacia los treinta segundos: al despegar, la ayuda se
  desliza unos diez metros de lado y tarda en pararse del todo, y no se cuenta hasta que se para (ver abajo). Con la
  palanca de verdad, un piloto de prueba que sostiene el sitio con el cíclico también lo logra.

### En el juego de verdad

Con un banco de navegador (Tenerife Norte, sin viento, con la tarjeta Intel) y un piloto de banco en cada lección,
en el peldaño de fábrica y en Taguató:

- **El hangar**: en Tukã, «¿A qué jugás?» con el JAZ 70 ofrece el vuelo libre, Teno y las cuatro lecciones en su
  orden, cada una con su dibujo; en Guyrami, el vuelo libre, Teno, quieto y el suelo.
- **Quieto, en Guyrami**: la X hasta tres metros y soltarla; la ayuda sigue subiendo hasta once y se queda a diez,
  se para del todo a los veinte segundos y a los veintisiete lo ha logrado. En **Taguató**, colgado a tres metros con
  el colectivo de verdad, a los quince. Las dos, posadas después, con el panel del final.
- **El par, en Tukã**: quieto, los pedales pasan a quien vuela; la X lleva el morro a la izquierda, sale el pie
  derecho en la tarjeta, y con él subiendo se logra a los veinticinco segundos; los pedales vuelven a la ayuda.
- **El suelo, en Taguató**: quieto a dos metros pide el 56,0 % del par; a veinticinco, el 62,5 %; y de vuelta abajo se
  logra, a los cuarenta y ocho segundos.

Y lo que el banco no dejó probado:

- **El par, en Taguató**, con el pie congelado de la primera versión —lo aprendido solo—: el morro se siguió yendo a la
  izquierda a unos cuatro grados por segundo durante ochenta segundos, con el pie derecho del banco puesto. Sin
  pantalla, el mismo piloto de banco sí lo paraba, así que la diferencia estaba en lo que le faltaba a lo aprendido
  en el juego; ahora se congela el pie entero de la ayuda (arriba), con su prueba de que no salta, pero **no se ha
  vuelto a volar en el navegador**: el banco ya llevaba sus tres pasadas.
- **El suelo, en Guyrami**: quieto abajo sí (el 58,6 %), pero el piloto de banco no supo quedarse quieto arriba: con la
  ayuda cada toque de tecla se pasa unos ocho metros, y su corrección iba y venía entre 16 y 33 m. Es del piloto de
  banco, no de la lección —sin pantalla, la misma secuencia se logra—, y queda por volar en el navegador.

### Lo que queda

- ~~**Al soltar la X, la ayuda de estacionario sigue subiendo**~~ (hecho: ver la enmienda H19c) unos ocho metros: soltada a tres, se queda a diez u once.
  Es lo que tarda en frenar la subida pedida (metro y medio por segundo cada segundo) con el colectivo que la sigue. Por
  eso quieto vale hasta un diámetro del rotor; pero «subí un poquito» deja a quien empieza más alto de lo que quería.
- ~~**Al despegar con la ayuda de estacionario, el helicóptero se desliza**~~ (hecho: ver la enmienda H19c) unos diez metros de lado a casi 3 m/s antes de
  pararse, y no vuelve encima de la hache: la ayuda pide velocidad cero sobre el suelo, no un sitio. Es del despegue, no
  de estas lecciones, y para la de quedarse quieto no importa —se cuenta desde donde se para—, pero quien despegue en
  Guyrami no se queda encima de la hache. Va en el informe, para mirarlo aparte.
- **El progreso de los diez segundos** no se dibuja: se sabe que se va bien por la frase del principio y porque el
  helicóptero no se mueve. Un anillo que se llena en la tarjeta sería la medida del juego dicha también con dibujo.
- **Las trece frases**, por grabar.

## Enmienda H19c (16-11-2026): los flecos que vieron las tandas 7 y 8

Cinco cosas que no eran como en un Super Puma de verdad, cada una con su commit, su prueba y su fuente. Las dos de «Lo
que queda» de la enmienda H17a y las dos primeras de la H16a se cierran aquí.

### El anemómetro mide a lo largo del morro

**Contaba la velocidad vertical.** La velocidad del estado era el aire total, y bajando en vertical a 20 m/s el
anemómetro marcaba 38 nudos. Uno de verdad marca casi cero: el tubo de pitot apunta hacia delante, le entra el aire que
viene de frente, el que llega de lado o de abajo no le entra y el que viene de atrás deja la aguja en el tope. Y engañaba
justo en la lección del anillo turbillonario, que es donde la aguja tiene que estar abajo: una de las tres condiciones de
la FAA es ir por debajo de la velocidad de sustentación por traslación, y se entra sin darse cuenta porque no se mira.

Ahora `airspeed`, en el helicóptero, es la componente del aire a lo largo del eje, nunca negativa (`derivados` en
`flight/helicoptero.ts`), y de ella sale la indicada de todos los relojes, como en los aviones. Volando hacia delante es
lo mismo que antes a menos de un 3 %, que es el error que la norma deja al sistema (14 CFR 29.1323 (d)); en el planeo
de la autorrotación, con el aire viniendo unos catorce grados por debajo del morro, marca alrededor de un 3 % menos que el
aire total, y eso también es lo que marcaría.

**Por debajo de unos veinte nudos, el de verdad no es de fiar.** La norma lo calibra en vuelo nivelado de veinte nudos
para arriba (14 CFR 29.1323 (b)(1)), y el manual de helicópteros de la FAA lo dice así: «the airspeed indication might
be unreliable below a certain airspeed due to rotor downwash» (FAA-H-8083-21B, 12-1). **Ese error no se simula**: no se
sabe cuánto es en el Super Puma, y uno inventado sería enseñar mal. La cifra pequeña que queda es la del aire de frente.

Lo mismo lee el ruido del aire del juego (`audio.ts`), así que bajando en vertical suena menos que antes. No se ha
medido si se nota.

### La ayuda de estacionario se queda donde se suelta, y encima de la hache

Las dos de «Lo que queda» de la enmienda H17a. Medido sin pantalla con 7.500 kg, la X hasta tres metros y soltarla:

| | Lo más alto | Dónde se queda | Lo más lejos de la hache | Al final |
| --- | --- | --- | --- | --- |
| Antes | 11,3 m | 9,5 m | 10,2 m, a 2,8 m/s | a 4,9 m |
| Ahora | 6,0 m | 5,0 m | 1,0 m | encima, a menos de 0,1 m |

Con 8.600 kg, lo mismo: 5,9 y 5,0 m, y 1,2 m de lado. El par se mueve entre el 29 y el 87 % (antes, del 31 al 86 %).

**Pedía subida cero y velocidad cero; ahora pide una altura y un sitio.** Es la ayuda de los dos peldaños de abajo, que
ya era dueña del colectivo y del cíclico (ver la tabla de la estabilización), y lo que hace es lo que hacen los modos de
mantener la altura y el estacionario de un automático:

- **La altura**: a media palanca, la de donde se para la subida frenando como frena la ayuda, y lo que se pase de ahí se
  devuelve a no más de 2 m/s. No la de soltar justo: soltada a medio metro del suelo, lo que se pasaba lo devolvía hasta
  tocar, y un toque corto de X era un saltito. Ahora dos segundos de X lo dejan colgado a metro y medio.
- **Frenar la subida, más deprisa que empezarla**: a 4 m/s cada segundo y no a 1,5, que eran cinco metros solo en frenar
  (`FRENA_LA_SUBIDA`). El colectivo baja a 0,4 por segundo y sube a 0,25, como estaba: subirlo de golpe deja caer las
  vueltas, bajarlo no. Y en el lazo del colectivo lo que falta pesa más que lo aprendido (0,1 y 0,04, antes 0,04 y 0,05),
  que se cargaba de más mientras subía y al soltar lo seguía subiendo; y lo que se adelanta por la subida pedida es 0,02
  subiendo y 0,012 bajando, como antes, porque bajando parte del aire que atraviesa el disco lo pone la propia bajada.
  Con 0,02 también bajando, el banco del anillo encontró la palanca abajo pasándose a 5,4 m/s nada más colocar el
  helicóptero en el aire: con poco peso y al nivel del mar el anillo empieza hacia 5,5. Ahora se pasa a 4,4–4,9 m/s y se
  queda en 4, menos que antes de esta enmienda (4,6–5,0), y la prueba de `anillo-turbillonario.test.ts` lo mira con 7.000
  kg y sin dejar pasar de 5.
- **El sitio**: con el cíclico suelto, posado es donde está —la hache— y en el aire se queda ese; moviendo el cíclico no
  hay sitio, y al soltarlo se coge donde se para. Se vuelve a él a no más de 1,5 m/s (`VUELVE_AL_SITIO`). Sin motor no
  hay sitio: manda la autorrotación.
- **Y posado, el cíclico del estacionario ya puesto**, como en la de actitud: despegaba con el disco derecho y el rotor
  de cola lo empujaba de lado hasta que la ayuda lo aprendía en el aire, que es lo que se deslizaba.

La lección de quedarse quieto se logra ahora hacia los veintisiete segundos, y no los treinta. La prueba del cambio de
modo (`sin estabilización se va…`) entrega ahora también el colectivo que llevaba el rotor: la palanca de la de
estacionario pide subir o bajar, y donde la dejaba el piloto de prueba, en cualquier sitio de su media, no era un
colectivo.

### Lo de avión, fuera de todo el vuelo del helicóptero

La enmienda H16a lo calló en el ejercicio de la autorrotación; en el vuelo libre seguía. Ahora, en todo el vuelo del
helicóptero (`game.ts`):

- **El *sink rate* y el *bank angle*** (`cantarLaActitud`) y **el aviso de terreno con su «Subí»** son las envolventes
  del GPWS de un avión: avisar de lo bajo a ciento veinte metros y pedir subir bajando a sesenta, con la velocidad de
  aproximación de un ala. Un helicóptero vuela bajo por oficio y se posa en cualquier sitio.
- **Los consejos de la bajada** son los de una final a una pista por su senda.
- **El «metélo» del tren se queda, pero volando hacia delante.** El Super Puma sube el tren de verdad, en la lista de
  después de despegar, a 70 ft del radioaltímetro (boletín 11/99 de la AAIB, ya en su ficha: `meteElTrenA`). Lo que no
  era suyo es pedirlo en cada subida en vertical: en estacionario y encima del helipuerto el tren va fuera, que es donde
  se va a posar. Ahora se pide solo por encima de su velocidad de aproximación, la de llegar a un helipuerto; en la
  autorrotación, nunca. El «sacá el tren» al venir a posarse sin él sigue: posarse de panza rompe el helicóptero.

**Lo que el Super Puma lleva de verdad** y sigue sonando: el aviso de vueltas bajas del rotor (enmienda H16a, boletín
2/2009 de la AAIB). **Lo que no lleva**: un avisador de terreno. Los helicópteros que lo llevan llevan otra caja, el
HTAWS, con su propia norma (FAA TSO-C194, sobre RTCA DO-309) y sus propios modos y voces —el Mk XXII de Honeywell
dice, por ejemplo, *don't sink* si se hunde después de despegar y *tail too low* con la cola baja (*Aviation Today*, «A
TAWS for Rotorcraft», marzo de 2002)—. Que el AS 332 del juego lo lleve no lo dice su ficha de la EASA ni nada público
de Airbus que se haya encontrado, así que no suena, y la instructora tampoco lo imita: lo que el avión no lleva no se
inventa (regla 4). Si se encuentra que lo lleva, entra con sus envolventes y su voz, no con las del avión.

### El paso mínimo, de 9,5° a 8,5°

El primero de «Lo que queda» de la enmienda H16a. El tope de abajo del colectivo se ajusta, en uno de verdad, para que
**con poco peso y abajo** —que es cuando el rotor da menos vueltas sin motor— la palanca abajo dé el mínimo, y con más
peso o más arriba se sube el colectivo para no pasarse (FAA-H-8083-21B, 11-4). Estaba ajustado a 3.000 m, al revés.
Sin motor, a 70 kt y con la palanca abajo, sin pantalla:

| | 9,5° | 8,5° |
| --- | --- | --- |
| Nivel del mar, 6.500 kg | 204 rpm | **221 rpm** |
| Nivel del mar, 8.600 kg | 236 rpm | 255 rpm |
| 1.500 m, 7.500 kg | 237 rpm | 256 rpm |
| 3.000 m, 8.600 kg | 274 rpm | 297 rpm: se sube el colectivo |

Las de la ficha sin motor son de 220 a 290 (TCDS, III.9); los 6.500 kg ya están por debajo de los 7.000 sin combustible
de la ficha del juego. La prueba «sin motor» de `helicoptero.test.ts`, a 3.000 m y al peso máximo durante un minuto,
sigue dentro de la banda —baja a la vez que planea—; la nueva, «con poco peso y al nivel del mar…», mira los 220.

Dos cosas que arrastra: **la figura del plato** lleva la misma cifra (`CABEZA.pitch` en `ui/figuras/plato-dibujo.ts`,
que es el fichero generado de la entrega de arte: se ha cambiado ese número a mano, y la entrega tendría que traerlo así la
próxima vez), y el paso que lee en el 75 % del radio va ahora de 2,5° a 20°. Y **la palanca tarda algo más en despegar**,
porque el mismo paso es un poco más de palanca: la prueba de la lección del efecto suelo sube ahora hasta despegar, y
no un segundo y medio. Las cifras de la tabla de la enmienda H16a con la ayuda —que dependen del paso— no se han vuelto a
medir una a una; sus pruebas, `autorrotacion.test.ts`, pasan.

### Un fallo de motor es de golpe

El último de «Lo que queda» de la enmienda H16a. **Un fallo no es una parada**: un turboeje que se queda sin llama no da
potencia a la turbina libre aunque el generador de gas siga girando, y la norma trata el fallo como una pérdida de
potencia de golpe, con al menos un segundo antes de que nadie toque nada (14 CFR 29.143 (e)). Fallando como se paran a
mano, la potencia tardaba unos ocho segundos en irse y el rotor perdía vueltas despacio, que no es lo que hay que
aprender a contestar: colectivo abajo en cuanto se nota.

Ahora `fallanLosMotores` en `flight/helicoptero.ts`: lo que pueden dar se va en medio segundo (`SE_APAGA_DE_GOLPE`) y
lo que dan, detrás, en dos décimas; al segundo no queda ni un 5 %. Pararlos a mano sigue como estaba. Lo llaman **el
ejercicio de la autorrotación** —y cualquier fallo de todos los motores, que en el helicóptero entra por ahí
(`entrarEnAutorrotacion`)— y **quedarse sin combustible**. Arrancar otra vez lo olvida. Las pruebas de la autorrotación
cortan ahora con el fallo, y se siguen posando enteras.

No hay fallo de un solo motor: el Super Puma tiene dos, y que falle uno es otra cosa —sigue volando con el otro—, pero el
adaptador del helicóptero no lleva `pararMotor` y ese ejercicio no se le ofrece.

### En el juego de verdad

Con los bancos del navegador (Tenerife Norte, sin viento, con la tarjeta Intel), en una primera pasada con los cinco
cambios:

- **El anillo, en Taguató**: entra a 5,8 m/s, se hunde a 20,2 m/s y **el anemómetro marca 0,0 kt**; con el aire total
  habrían sido 39. La tarjeta, la frase una vez, y con el cíclico adelante sale con 43 kt, 178 m más abajo.
- **El banco de siempre del helicóptero** (`ver-helicoptero.mjs`), 19 de 19: despega, se queda a diez metros con 0,2 m de
  deriva, vuelve al helipuerto y se posa a 0,19 m/s. **El hangar**, 24 de 24. **La misión de Teno**, 42 de 42.
- **La autorrotación**: en Tukã, sin tocar nada, se posa a 1,52 m/s y 32 kt (antes 1,57 y 31); en Taguató, con el piloto
  de banco, a 1,04 m/s (antes 1,32). Las dos cierran el ejercicio como hecho, y lo único que suena por el camino es el
  aviso de vueltas bajas en los últimos metros: ni *sink rate*, ni «Subí», ni «metélo».
- **Las lecciones**, 44 de 44, y con dos de las que la enmienda H17a dejó sin probar: **el par en Taguató** se logra a los
  catorce segundos, y **el suelo en Guyrami**, a los treinta y seis, con el 54,8 % del par abajo y el 60,4 % arriba. Que
  el piloto de banco ya no vaya y venga arriba será porque al soltar la tecla la ayuda ya no se pasa ocho metros, pero
  no se ha mirado.

Y una que no pasó: **en Tukã, con la palanca abajo nada más colocarlo en el aire, bajó a 5,4 m/s**, y el banco no deja
pasar de 5. Es lo del colectivo bajando, más arriba. Arreglado, se midió sin pantalla con el mismo arranque —colocado
en el aire y la palanca abajo de inmediato—, de 4,4 a 4,9 m/s según el peso y la altura, y la prueba lo mira.
**No se ha vuelto a volar en el navegador**: la segunda pasada del banco del anillo se quedó esperando turno en la cola
del navegador, que compartían tres tandas a la vez.

### Lo que queda

- **El error del anemómetro por debajo de veinte nudos** no se simula: no se sabe cuánto es en el Super Puma.
- **El ruido del aire** sale de la misma cifra y baja en vertical suena menos. No se ha escuchado.
- **Un avisador de terreno de helicóptero**, si apareciera que el AS 332 del juego lo lleva: con sus envolventes y su
  voz, no con las de un avión.
- **El «metélo» volando hacia delante** está en el código y en las pruebas de siempre, pero ningún banco ha subido a
  más de cuarenta nudos con el tren fuera para oírlo.
- **La figura del plato** lleva el 8,5 a mano en un fichero generado: la entrega de arte tiene que traerlo.
- **Las cifras de la tabla de la enmienda H16a con la ayuda**, por volver a medir una a una con el paso nuevo y el
  fallo de golpe.
- **El fallo de un motor solo** del Super Puma, que no existe todavía.
- **Lo que se vio y no es de esta enmienda**: en la captura de Tukã justo después del fallo, el FLI de los dos motores
  marca 13,4 en rojo con el par a cero. Es la cuenta de `lecturaDeLaVms` (`flight/vms.ts`), que divide lo que dan los
  motores por lo que pueden dar mientras se apagan, y lo que pueden dar cae antes. Con el fallo de golpe dura menos de
  medio segundo; por la cuenta, con la parada a mano pasa lo mismo durante más rato. Un FLI de verdad, con el motor
  apagándose, baja.

### Las agujas de los motores al pararse (16-11-2026)

H19c vio en la captura de justo tras el fallo de motor que el FLI marcaba 13,4 en rojo con el par a cero. `lecturaDeLaVms` medía lo que dan los motores contra lo que pueden dar en ese momento. Al pararlos, eso cae antes (con el cuadrado de lo encendido) que lo que dan, que tarda en bajar, y el cociente pasaba de uno.

En la prueba, a los 0,25 s de un fallo los motores daban 1.621 kW y podían dar 606: el FLI marcaba 26,7. El NG y la T4 se iban a su límite mientras la turbina se apagaba. Al pararlos a mano pasaba lo mismo, durante más rato.

Ahora el estado del rotor lleva también `potenciaDelAire`: lo que darían los motores encendidos del todo con este aire. Las agujas se miden contra ella. En vuelo es lo mismo que antes. Al pararse, el FLI, el NG y la T4 bajan desde donde estaban; lo prueban `vms.test.ts`, con un fallo y a mano. Al arrancar, el NG y la T4 suben con lo que dan los motores y no se van al límite mientras el rotor coge vueltas.

## Enmienda H286 (19-12-2026): el UH-1H, primera parte: su ficha y su vuelo (#199)

El otro helicóptero del juego, el de relojes: **el Bell UH-1H**, el de la Fuerza Aérea Paraguaya, sobre este mismo
modelo. Esta parte es solo la ficha y el vuelo, en `flight/uh-1h.ts`, comprobados sin pantalla en
`flight/uh-1h.test.ts`. **Todavía no se vuela**: no está en `AERONAVES` ni en ninguna lista que lo ofrezca, ni lo importa
nada del juego, y no hay dirección de desarrollo para lanzarlo; las pruebas no la necesitan.

### Las fuentes

Las dos que ya se habían buscado en #112, de dominio público, del NTRS de la NASA. Se citan con la página impresa.

- **NASA TM-73254**, Talbot y Corliss, *A Mathematical Force and Moment Model of a UH-1H Helicopter for Flight Dynamics
  Simulations*, 1977, revisado en 1978 (NTRS 19770024231). El modelo de simulación de Ames, ajustado contra ensayos en
  vuelo de un UH-1H de 2.800 kg en estacionario y a 60 kt. La tabla 2 (p. 16) da las constantes físicas; la tabla 3
  (p. 17 a 20), las del modelo; la tabla 1 (p. 15), el calado del estabilizador según la palanca.
- **NASA CR-3144**, Heffley, Jewell, Lehman y Van Winkle, *A Compilation and Analysis of Helicopter Handling Qualities
  Data. Volume One: Data Compilation*, 1979 (NTRS 19800002851). Los datos de Bell, del programa C81 del fabricante: la
  descripción (p. 213), la tabla V-1 (p. 214), el plano (p. 215), los mandos y la barra (p. 216 y 217), los pesos y las
  inercias (p. 218), el índice de casos (p. 219) y las derivadas en unidades SI (p. 220 a 240). En el PDF, cada página
  es catorce más.

Cuando no dicen lo mismo manda el CR-3144, que es lo que dio Bell, salvo donde se equivoca a la vista: llama «radius» a
los 2,59 m del rotor de cola, que son el diámetro, y le da una cuerda de 0,297 m, la del AH-1G; el TM da 0,213, con la
solidez de 0,105 que publica.

### Lo que entra

| Qué | Cuánto | De dónde |
| --- | --- | --- |
| Rotor principal | 7,32 m, 2 palas de 0,533 m, NACA 0012, −10,9° de torsión | CR-3144, p. 214 |
| Buje | Basculante, sin excentricidad: `rigidez` 0 | CR-3144, p. 214 |
| Vueltas | 324 rpm, la de arriba de la banda con motor; de 314 a 324 con motor y de 294 a 339 sin él | CR-3144, p. 214 |
| Sentido de giro | Al revés que las agujas del reloj: el pedal izquierdo a fondo da 18° al de cola, el derecho −10° | TM-73254, p. 16 |
| Mástil | 5° hacia delante; el buje 2,0 m encima del centro de gravedad y 9 cm delante | CR-3144, p. 214 y 218 |
| Rotor de cola | 8,5 pies, 2 palas de 0,213 m, engranado 5,123 veces: 226 m/s en la punta | TM-73254, p. 16; CR-3144, p. 214 |
| Peso | 4.309 kg máximo; 2.384 vacío, leído del dibujo («approximate») | CR-3144, p. 218 |
| Inercias | 3.966, 14.684 y 12.541 kg·m², las del peso nominal; el producto Ixz no lo lleva el modelo | CR-3144, p. 218 |
| Colectivo | 15° de recorrido | CR-3144, p. 216; TM-73254, p. 16 y 18 |
| Cíclico | ±12° adelante y atrás, ±10° a los lados | CR-3144, p. 216; TM-73254, p. 16 |
| Fuselaje | 1,78 m² de frente y 15,7 de lado | TM-73254, p. 16 y 19 |
| Estabilizador y deriva | 2,03 m² en FS 363 y 1,036 m² en FS 450,3, con sus alargamientos | CR-3144, p. 214 |
| Motor | Un T53-L-13 de 1.400 shp, con la transmisión en 1.100 | CR-3144, p. 213 y 115 |
| Barra estabilizadora | 0,48° de cíclico por cada °/s de cabeceo o alabeo, con 3 s de retraso | CR-3144, p. 216 |
| Patines | En la WL −15, de FS 50 a FS 188 y a 2,6 m uno de otro | CR-3144, plano de la p. 215 |
| Freno del rotor | No lo lleva | — |

El tope de la transmisión sale del AH-1G del mismo informe, que lleva ese motor «derated to 1100 shaft horsepower»
(p. 115). Con él, y sin ajustar nada para esto, sube hacia delante a toda potencia lo que el C81; con los 1.400 del
motor subiría ocho metros por segundo más.

### Lo que el modelo necesitaba, y se añade

Cuatro cosas que el Super Puma no tiene, las cuatro opcionales en la ficha: sin ponerlas, el modelo hace lo de antes al
decimal, y las pruebas del Super Puma pasan sin tocarlas.

- **Los patines** (`patin` en cada punto de apoyo): no ruedan, así que agarran hacia delante como de lado, sin freno que
  pisar. Con ruedas sin freno, el UH-1H posado se iba metro y medio en diez segundos con un poco de colectivo.
- **El tope de la transmisión** (`motores.tope`): la potencia es la del motor con la altura, pero no más que esto. Así
  queda plana abajo y cae arriba, que es lo que hace un turboeje con la transmisión más chica que el motor. El cien por
  cien del par pasa a ser el tope.
- **El calado del estabilizador** (`estabilizador.incidencia`): −0,082 rad, el de la palanca al centro de la tabla 1 del
  TM. En el UH-1H va unido al cíclico; aquí va fijo. Sin él, de parado a 100 kt el morro bajaba cuatro veces más que en el C81.
- **La barra estabilizadora** (`barra`): la barra de Bell, cruzada con las palas, con sus pesas y su amortiguador. Sigue
  los giros del fuselaje con retraso y mete en el cíclico lo que se queda atrás, contra el giro. Sin estabilización y con
  un empujón de 3 °/s en cabeceo, sin barra el UH-1H se va 17° en catorce segundos; con ella no pasa de cuatro en
  veinte.

### Lo que se ajusta, y con qué

- **La resistencia de la pala**, 0,0068: que en autorrotación a 60 kt baje 8,1 m/s, como el C81 (caso 134). El TM lleva
  0,009 más lo que crece con el empuje, 0,0102 al peso nominal, pero con la punta a 232 m/s; con la de Bell, a 248, el
  modelo bajaba a 10,1 m/s. Con este valor, los otros tres casos de autorrotación salen sin tocar nada (abajo).
- **El número de Lock**, 13: que el amortiguamiento en cabeceo en estacionario sea el del C81, −0,190 1/s (caso 122).
  Con la inercia de una pala de la tabla de Bell, 1.641 kg·m², sale 6,5, y el modelo amortiguaba el doble: en un rotor
  basculante el retraso del disco, 16/γΩ, es todo lo que frena los giros. El TM tampoco usó el de la pala, y se fue al
  otro lado, a 3,5, «because subjectively more realistic handling qualities resulted» (p. 17). Aquí manda Bell.
- **La caída de la potencia con la altura**, 1,07, casi la densidad: que a 3.048 m y 60 kt suba a toda potencia lo que el
  C81 (caso 148). El motor da el tope hasta unos 2.300 m.
- **El paso mínimo**, 7° en la raíz. Nadie lo publica, pero el C81 lo acota: sostiene las vueltas a 100 kt en
  autorrotación con 7,47° (caso 135) y sube a tope a 3.048 m con 18,29° (caso 147), así que con 15° de recorrido el de
  abajo está entre 3,3° y 7,47°. Se toma lo más alto con medio grado de margen. Con la palanca abajo y sin motor el
  rotor se embala por encima de las 339 rpm: las vueltas en autorrotación se llevan con el colectivo.
- **La actitud y el cíclico del estacionario** de la ficha se miden en el modelo, como en el Super Puma.

Supuestos: la pendiente del perfil (5,73, la de manual del NACA 0012), la inercia del rotor alrededor del mástil (la de
las dos palas, sin el buje ni la barra), el área por debajo del fuselaje (8 m²: el TM pone 50,5, pero contra la
velocidad del fuselaje y no contra la estela, que aquí sería sostener un quinto más del peso), el rendimiento de la
transmisión, el arranque y la resistencia del rotor de cola.

### El vuelo, frente al C81

Al peso nominal, 3.629 kg, y al nivel del mar, salvo donde se dice.

| Qué | C81 de Bell | Modelo |
| --- | --- | --- |
| Colectivo en la raíz, parado / 60 / 100 / 130 kt (casos 122, 126, 128, 130) | 14,51 / 12,58 / 13,42 / 15,15° | 15,16 / 12,91 / 13,36 / 14,48° |
| Cabeceo, parado / 60 / 100 / 130 kt | 4,04 / 3,91 / 3,02 / 1,69° | 2,53 / 1,75 / 1,00 / 0,57° |
| Alabeo en estacionario | −1,07° | 0,0° |
| Subida a tope en vertical, a 3.629 / 2.948 / 4.309 kg (casos 131, 162, 174) | 11,1 / 18,1 / 4,0 m/s | 9,3 / 14,8 / 3,9 m/s |
| Subida a tope a 60 kt, a esos pesos (casos 132, 163, 176) | 12,4 / 16,5 / 8,4 m/s | 12,5 / 16,2 / 9,4 m/s |
| Subida a tope a 100 kt (caso 133) | 9,7 m/s | 10,1 m/s |
| A 3.048 m, en vertical y a 60 kt (casos 147 y 148) | 10,1 y 10,9 m/s | 5,7 y 11,0 m/s |
| Autorrotación a 60 kt: 3.629 kg, a 3.048 m, 2.948 y 4.309 kg (casos 134, 149, 165, 177) | 8,1 / 8,1 / 9,3 / 7,7 m/s | 8,1 / 7,9 / 8,6 / 7,9 m/s |
| Colectivo en esa autorrotación (134, 149, 165) | 9,64 / 11,08 / 8,47° | 9,96 / 11,53 / 8,98° |

Las derivadas, sin la barra, que es como las da el C81 (p. 213), medidas como las define el informe: cada cosa movida
un poco y sostenida medio segundo, con la velocidad en ejes del cuerpo quieta. Los mandos, por centímetro de palanca.

| Derivada | Estacionario: C81 | Modelo | 60 kt: C81 | Modelo |
| --- | --- | --- | --- | --- |
| Mq, 1/s | −0,190 | −0,192 (ajustada) | −0,523 | −0,452 |
| Lp, 1/s | −0,572 | −0,775 | −1,127 | −0,850 |
| Nr, 1/s | −0,709 | −0,380 | −1,283 | −1,106 |
| Zw, 1/s | −0,385 | −0,322 | −0,876 | −0,849 |
| Zδc, m/s² por cm | −1,173 | −0,923 | −1,383 | −1,238 |
| Mδb, 1/s² por cm | −0,0666 | −0,0635 | −0,0686 | −0,0610 |
| Lδa, 1/s² por cm | 0,2217 | 0,1956 | 0,2194 | 0,1909 |

Las pruebas lo miran con estas tolerancias: el colectivo a 0,8°; la actitud, morro arriba, bajando con la velocidad lo
que baja el C81 a un grado y por debajo de él a menos de 2,5°; las subidas hacia delante a un 15 %; las verticales al
nivel del mar, hasta un 25 % cortas, y a 3.048 m entre el 40 y el 70 %; la autorrotación a un 10 % y su colectivo a
0,6°; las derivadas de un 5 % (la ajustada) a un 40 %, cada una con la suya. Sin los cuatro añadidos del modelo fallan
siete de las dieciocho.

**Donde se aparta, y por qué:**

- **La actitud, uno o dos grados más baja.** El modelo no tiene el momento de cabeceo del fuselaje, y el estabilizador
  va calado fijo; en el UH-1H se mueve con el cíclico.
- **La subida vertical, corta, y mucho a 3.048 m.** Hacia delante sube lo que el C81 con la misma potencia; en vertical,
  al rotor del modelo le cuesta más, y más con el aire fino. Es del rotor y no de la ficha: ni quitando casi toda el área
  por debajo del fuselaje pasa de 10,2 m/s al nivel del mar ni de 6,5 a 3.048 m.
- **La guiñada en estacionario, la mitad de amortiguada.** El TM-73254 tuvo que ajustar su rotor de cola con los
  ensayos en vuelo por lo mismo (p. 2). Aquí no se ajusta: el rotor de cola es el de las cifras.
- **Lp, un tercio de más parado y un cuarto de menos a 60 kt**: sale del mismo retraso del disco que Mq, con la inercia
  en alabeo.

### Lo que el modelo no sabe representar de un rotor de dos palas

- **El balanceo contra el mástil.** El buje basculante no hace momento: el único que hay es el del empuje, inclinado,
  por su brazo. Eso el modelo lo da, y con él lo que pasa de verdad con poco empuje, que el cíclico deja de mandar. Lo
  que no da es el final: el balancín contra su tope, el golpe en el mástil y lo que rompe. No hay tope de batimiento.
- **El golpe de las dos palas.** El rotor es un disco con su empuje medio: no hay dos veces por vuelta, ni la vibración
  que se nota en cabina, ni el sonido. El sonido está en la enmienda H289; la vibración, si se quiere, es de pantalla y
  no de este modelo.
- **El buje colgado** (0,132 m, p. 214) y su cono de 2,75° (TM, p. 16), que en el de verdad dejan el centro del disco
  donde no se mueve con el balanceo. Aquí el disco gira sobre el buje.
- **El estabilizador unido al cíclico**, que en el UH-1H cambia de calado con la palanca (TM, tabla 1). Va fijo.
- **La barra sobre el eje del mástil.** La de Bell siente los giros alrededor del mástil, cinco grados echado; aquí, los
  del fuselaje. Son casi lo mismo.
- **El producto de inercia** Ixz, 1.695 kg·m², que el modelo no lleva para ninguno.

### Lo que no se ha comprobado

- **La velocidad máxima y la de crucero.** Ni el TM-73254 ni el CR-3144 las publican, y el manual del Ejército de los
  Estados Unidos que las trae no apareció en abierto. Lo que se mira es que llega a los 130 kt del último caso del C81 con
  potencia de sobra, 800 shp de los 1.100, y con el colectivo a 0,7° del de Bell. Como en el Super Puma, la máxima no la
  pone la potencia. La raya roja del anemómetro sí está: 124 kt, del apartado 5.1.4 de la copia del manual de
  vuelo de DCS («The indicator is red lined at 124 knots»), y es la `vmoKt` del UH-1H en desarrollo desde la H290.
- **El techo en estacionario**, que tampoco publica ninguno de los dos.
- **Las respuestas en el tiempo del TM-73254** frente a los ensayos en vuelo (p. 23 a 37), y las funciones de
  transferencia del CR-3144 con la barra puesta.
- **En el juego.** No se ha volado en el navegador: no está en él.

### Lo que queda

- **La cabina de relojes**, la otra familia de cabina, con el par en psi como lo marca el UH-1H. **Hecho** en el
  cuadro plano: ver la enmienda H290. La cabina en 3D, por dentro, sigue sin hacer.
- **El sonido de dos palas**, que no es el de cuatro. **Hecho**: ver la enmienda H289.
- **El modelo en 3D**, de las tres vistas del CR-3144 (p. 215). **Hecho**: ver la enmienda H288.
- **Ofrecerlo en el hangar**, con su sitio en Paraguay, cuando estén las tres cosas. Al entrar en el juego hay que mirar
  la estabilización de cada peldaño con la barra puesta: con ella, la de estacionario tarda más en dejarlo quieto que en
  el Super Puma, y a los cuarenta segundos de despegar todavía se mueve a 0,7 m/s. **Todavía no**: le falta la cabina
  por dentro, y más; ver la enmienda H292.

## Enmienda H288 (19-12-2026): el UH-1H, segunda parte: su modelo en 3D (#199)

El aparato por fuera, como receta en `modelos/jaz-uh-1h.py`, que escribe `public/assets/aeronaves/uh-1h.glb`; se rehace
solo con `npm run modelos -- uh-1h`. Sigue fuera del hangar y de `AERONAVES`: le falta la cabina de relojes.

Para mirarlo en el juego, **`?avion=uh-1h` solo en el servidor de desarrollo** (`flight/uh-1h-en-desarrollo.ts`): lo
pone en el helipuerto del Super Puma con su ficha del rotor, su peso, su tamaño y sus patines. Lo demás —el sonido, los
avisos, las velocidades y el cuadro de pantallas— sigue siendo el del Super Puma, y por dentro no hay cabina. En la
versión publicada la dirección no hace nada.

### De dónde sale cada medida

- **De la tabla V-1 del CR-3144** (p. 214), las mismas cifras que la ficha de vuelo: el rotor de 7,32 m con dos palas de
  0,533 m y −10,9° de torsión, el buje en FS 133,5 y WL 136,5 con el mástil cinco grados adelante, y el rotor de cola en
  FS 479,4, WL 137,6 y **BL −15,16, a la izquierda**. El de cola, de 8,5 pies y 0,213 m de cuerda, del TM-73254 (p. 16),
  como en la ficha.
- **Del plano de tres vistas de Bell** (CR-3144, fig. V-1, p. 215), lo que la tabla no trae: el perfil y la planta del
  fuselaje, el lomo del motor, las puertas y las ventanas, la aleta, el estabilizador (2,61 m de punta a punta, 0,72 m
  de cuerda, de la FS 361 a la 389,5), la barra estabilizadora (2,88 m, medida en la planta y en la vista de frente),
  los patines a 51 pulgadas del eje con sus travesaños en la FS 75 y la FS 170, y el largo: de la FS −7,6 del morro a
  la FS 498 de la caja del rotor de cola, 12,84 m. Se mide con la escala que dan sus estaciones acotadas, la misma a lo
  alto y a lo largo, y con el suelo en la WL −15 de los patines.

Las cotas del plano no casan del todo entre sí. Con esa escala el buje cae en la WL 137, a media pulgada de la tabla,
pero el rotor de cola queda nueve pulgadas por debajo de su WL 137,6 y la etiqueta «WL 141,744» de la punta de la pala
no cuadra con ninguna escala. **Manda la tabla**, que es la que vuela: el rotor de cola va en su sitio y la aleta se
estira hasta él. El perfil del modelo, calcado sobre el plano a su escala, coincide con él en el fuselaje, el botalón y
los patines.

### El rotor

El contrato es el del Super Puma con el rotor del juego (`world/rotor-del-helicoptero.ts`): el vacío `rotor-principal`
en el buje, con el mástil en su Z, y colgando de él las dos palas, sus puntas y la cabeza. **La barra estabilizadora va
en la cabeza**, en ángulo recto con las palas: gira con el rotor, pero no es una pala, así que ni cae parada ni se funde
en el disco girando. Parado, el rotor deja las palas a los costados, para que lo ancho del modelo sea el diámetro.

Gira al revés que las agujas del reloj visto desde arriba, con el `sentido: -1` de la ficha, y lo comprueba
`world/modelo-del-uh-1h.test.ts` con el mismo código que lo mueve en el juego. El de cola gira con la pala de arriba
hacia la cola, como el del Super Puma: ninguno de los dos informes dice hacia dónde gira.

### La librea

La de la Fuerza Aérea Paraguaya, **verde oliva liso**, sin camuflaje ni escudos: no se ha encontrado una foto pública que
se pueda citar de uno en servicio. Con el número **H-0429** en el botalón: el formato de la FAP lo dan airport-data.com
(H-0429, un UH-1H conservado en Ñu Guazú) y las noticias de otros dos (H-0433 y H-0442); dónde va pintado y con qué
letra no se ha visto. Va en materiales con nombre propio —`oliva`, `oliva-oscuro`, `rotor`, `numero`— y no en `casco`,
`capo` ni `cola`, que son las ranuras que el juego repinta con la librea de la flota: el UH-1H no es de la flota.

### Lo que pesa

14.084 triángulos y 353 KB, frente a los 39.976 y 1.159 KB del Super Puma. No es una comparación justa: el Super Puma
lleva dentro su cabina con los mandos, y el UH-1H todavía no. Hecha la cabina, debería seguir por debajo.

### Lo que no se ha comprobado

- **Las palas girando, a ojo.** En el juego se ha mirado por fuera con la tarjeta de verdad, la Intel del portátil, y
  `?avion=uh-1h`: carga el modelo de Blender, posado en el helipuerto con el rotor a sus 324 rpm, y sube a once metros
  en estacionario con el colectivo, con el disco girando. A esas vueltas el juego ya no enseña las palas, que se funden
  en el disco, así que hacia dónde giran —lo que se ve al arrancar— lo mira la prueba y no un ojo. Tampoco se ha mirado
  de noche, en el teléfono ni desde dentro, donde todavía no hay cabina.
- El sentido de giro del rotor de cola, el sitio del número y si las puntas de las palas llevan color: van del gris de
  la pala, para que el aro del disco girando no lleve una marca que no se ha visto en este aparato.


## Enmienda H289 (19-12-2026): el UH-1H, tercera parte: su sonido (#199)

Lo que suena del helicóptero lo cuenta `audio/rotor.ts` y lo monta `audio.ts`. La receta llevaba dentro números del
Super Puma —dónde se marcaba el golpe al bajar— y ahora todo sale de la ficha que vuela y del estado del modelo de
vuelo: el UH-1H de `?avion=uh-1h` suena con lo suyo. Sigue fuera del hangar; no entran la cabina de relojes ni voces.

### El ritmo, de la ficha

Los golpes por segundo son las palas por las vueltas, y el rotor de cola, sus palas por sus vueltas:

| | Golpes por segundo | Rotor de cola |
| --- | --- | --- |
| UH-1H: 2 palas a 324 rpm; cola de 2 palas, 5,123 veces más deprisa | 10,8 | 55,3 Hz |
| Super Puma: 4 palas a 265 rpm; cola de 5 palas | 17,7 | 107 Hz |

Eso ya salía de la ficha. Lo que el de dos palas tiene además es el sitio de su golpe.

### El golpe de la estela

El golpe que hace reconocible a un helicóptero que se acerca a posarse es la **interacción pala-torbellino** (BVI):
la pala corta el torbellino de la punta de la que va delante. Antes era una franja puesta a mano, la del Super Puma:
de 12 a 44 m/s, entera a 28, y bajando de 2 m/s en adelante, entera a 6, sin fuente; la misma para cualquier rotor, y
cuanto más deprisa se bajaba, más golpe.

Ahora es lo que dicen las medidas: el golpe es fuerte cuando la estela se queda en el plano del disco, y eso pasa
cuando el aire que lo cruza se anula —lo que echa el rotor hacia abajo lo compensa el que entra por debajo al bajar—.
Lo cuentan Yamauchi, Signor, Watts, Hernández y LeMasurier, de NASA Ames, con el S-76 medido en vuelo desde el YO-3A y
en el túnel de 80 por 120 pies (*Flight Measurements of Blade-Vortex Interaction Noise Including Comparisons with
Full-Scale Wind Tunnel Data*, 49.º Foro de la AHS, 1993, «Parametric Effects»): al echar atrás el plano de las puntas,
«achieved by increasing descent rate, the likelihood of the blades intersecting with older vortices becomes more
probable, since the rotor wake begins to move upward through the rotor», lo mismo que se había visto con el UH-1H y
su maqueta de dos palas a 1/7 (Schmitz, Boxwell, Lewy y Dahan, *Model- to Full-Scale Comparisons of Helicopter
Blade-Vortex Interaction Noise*, Journal of the AHS, 29 (2), 1984).

La cuenta, con lo que da el modelo: el aire que cruza el disco, λ, y el avance, μ, que `EstadoDelRotor` no daba y
ahora da (`flujo` y `avance`, los mismos que ya calculaba `resolverDisco`). La estela tarda 2R/(μΩR) en cruzar el
disco y en ese rato se separa de él 2R·λ/μ; contado en cuerdas de pala, el golpe de la estela es 1/(1 + z²): entero
con la estela en el disco y a la mitad a una cuerda. Sin avance la estela no cruza el disco y no cuenta: bajar en
vertical es el anillo turbillonario. **Supuestos**: la cuerda como vara y esa forma, la de la velocidad que induce un
torbellino con su núcleo. No se ha encontrado una medida que diga a cuántas cuerdas deja de oírse.

Lo demás del golpe se queda: el de cada pala con su carga, que crece con lo que empuja el rotor —en un viraje cerrado
empuja más que el peso, y golpea más—, con los pesos de mezcla de siempre.

Volado en el modelo, a 28 m/s y con el peso nominal del UH-1H y el máximo del Super Puma (`rotor.test.ts`):

| Bajando, m/s | 0 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UH-1H: la estela, en cuerdas | 3,8 | 1,8 | 0,8 | 0,2 | 1,2 | 2,2 | — | 4,2 |
| UH-1H: el golpe, de 0 a 1 | 0,67 | 0,73 | 0,86 | **0,98** | 0,79 | 0,70 | — | 0,65 |
| Super Puma: la estela, en cuerdas | 6,5 | 4,6 | 3,7 | 2,8 | 1,9 | 0,9 | 0,0 | 1,0 |
| Super Puma: el golpe | 0,66 | 0,66 | 0,67 | 0,68 | 0,72 | 0,83 | **0,99** | 0,82 |
| Los dos con la franja de antes | 0,65 | 0,65 | 0,73 | 0,82 | 0,90 | 0,99 | 0,99 | 0,99 |

A 45 m/s y bajando cuatro, el UH-1H da 0,92, y la franja de antes, que acababa en 44 m/s, nada: 0,64. En un viraje de
45° a 35 m/s el UH-1H pasa de 0,69 a 0,83 y el Super Puma de 0,66 a 0,79, por lo que empuja el rotor; eso ya lo hacía
la receta de antes.

El UH-1H golpea bajando unos cuatro metros por segundo, unos 790 pies por minuto, que es un descenso moderado; el Super
Puma, con el doble de carga en el disco —8.600 kg en 191 m² frente a 3.629 en 168—, echa casi el doble de aire hacia
abajo y tiene que bajar unos siete para que su estela se quede en el disco. Y bajando más deprisa la estela sube por el disco y
pasa por encima: el golpe vuelve a bajar, que la franja de antes no hacía.

### El T53

El silbido de un turboeje es el del compresor del generador de gas: el paso de sus álabes, que va con sus vueltas,
sube al arrancar y sube con la potencia. Su tono no se ha podido sacar de nada publicado: ni el número de álabes del
primer escalón del T53-L-13 ni las vueltas de su generador de gas aparecen en abierto —se buscó en el curso del
Ejército de los Estados Unidos sobre el T53 (AL0993), en el Smithsonian, en Purdue y en informes del NTRS—, y del
Makila del Super Puma tampoco. Así que **el tono es el carácter común** de la receta, el de siempre, y no una medida.

Lo que sí es del T53 sale de su ficha, en `silbidoDeLasTurbinas`:

- **Es uno.** Dos turbinas que no van en fase suman su potencia sonora y no su amplitud: una sola suena √2 veces más
  baja, tres decibelios, que dos a la misma potencia por motor. La mezcla se ajustó con las dos del Super Puma, que se
  quedan como estaban.
- **Su potencia, contra sus 1.400 shp.** La transmisión del UH-1H deja pasar 1.100 (`motores.tope`), así que a toda
  potencia su silbido se queda en el 79 % de lo que sube con ella: la transmisión manda antes que el motor.

### Lo medido en el juego

Con `scripts/oir-el-rotor.mjs`, nuevo: vuela cada uno a 28 m/s, en la estabilización de actitud —en la de
estacionario el colectivo no pide bajar más de 4 m/s—, nivelado y bajando 4 y 7 m/s, con el UH-1H por
`?avion=uh-1h` en el servidor de desarrollo, que lo lleva a 4.309 kg. Mide la onda del soplido del rotor, no la
receta: los golpes por segundo por la autocorrelación de su potencia, con la mediana de diez trozos de dos tercios de
segundo; el contraste del golpe, del 10 % más fuerte de esa potencia al 10 % más flojo; y el pico y el nivel del
silbido. Los mandos llegan: en las seis filas va a 28,2–28,6 m/s y baja lo pedido a 0,1 m/s.

| | λ | Golpe (receta) | Golpes/s en la onda | Contraste | Silbido |
| --- | --- | --- | --- | --- | --- |
| UH-1H nivelado | 0,018 | 0,67 | 10,83 | 13,8 dB | 2.801 Hz, −53,3 dB |
| UH-1H bajando 4 m/s | 0,001 | **0,98** | 10,81 | **16,9 dB** | 2.637 Hz, −54,8 dB |
| UH-1H bajando 7 m/s | −0,012 | 0,68 | 10,95 | 13,2 dB | 2.543 Hz, −56,1 dB |
| Super Puma nivelado | 0,032 | 0,66 | 17,53 | 13,1 dB | 2.824 Hz, −49,9 dB |
| Super Puma bajando 4 m/s | 0,013 | 0,69 | 17,57 | 13,2 dB | 2.730 Hz, −51,0 dB |
| Super Puma bajando 7 m/s | −0,001 | **0,97** | 17,52 | **16,9 dB** | 2.637 Hz, −51,9 dB |

El ritmo, en la onda, es el de la ficha a menos de 0,2 golpes por segundo: 10,8 y 17,7. El golpe se marca donde
la estela pasa por el disco —de tres a cuatro decibelios más de contraste— y en el otro descenso no. **El contraste es
un instrumento ruidoso**: es ruido por debajo de 380 Hz suavizado a ocho milésimas, y su 10 % más flojo baila con el
ruido. Con el Super Puma nivelado y el mismo golpe, 0,650 y 0,658, una tirada dio 16,2 dB y la otra 13,1: vale para
diferencias de más de tres decibelios, no para menos. El silbido del T53 suena tres decibelios por debajo del de antes
en los tres vuelos (ver abajo), y su tono baja al bajar, con la potencia.

### El Super Puma, antes y después

En la receta, el ritmo, el rotor, el de cola y las turbinas salen **al bit** como antes: lo mira `rotor.test.ts`
contra las cuentas de antes en cada fotograma de un arranque y un despegue, 3.600 fotogramas. Lo único que cambia es el
golpe de la estela. Medido con el mismo banco sobre una copia fija de antes de este cambio (la de la H288 con solo las
tomas de medida encima):

| Super Puma a 28 m/s | Golpe antes | Golpe ahora | Turbina antes y ahora |
| --- | --- | --- | --- |
| Nivelado | 0,650 | 0,658 | 2.823 Hz a 0,375, igual |
| Bajando 4 m/s | 0,815 | **0,689** | 2.711 Hz a 0,332, igual |
| Bajando 7 m/s | 0,983 | 0,973 | 2.630 Hz a 0,301, igual |

O sea: nivelado y bajando empinado suena como antes, y bajando cuatro metros por segundo golpea menos, porque con su
carga en el disco su estela todavía pasa casi tres cuerdas por debajo. Es la diferencia que se busca: la franja de antes
golpeaba igual a los dos. Con la copia de antes, el UH-1H daba 0,651, 0,810 y 0,975 en los mismos tres vuelos —la
franja del Super Puma, y más golpe cuanto más deprisa bajaba— y su silbido, −50,3, −51,8 y −53,1 dB: tres decibelios
justos por encima de los de ahora.

En la onda, con el mismo banco en las dos copias:

| | Golpes/s antes / ahora | Contraste antes / ahora | Silbido antes / ahora |
| --- | --- | --- | --- |
| Super Puma nivelado | 17,63 / 17,53 | 16,2 / 13,1 dB | 2.824 Hz, −49,9 / −49,9 dB |
| Super Puma bajando 4 m/s | 17,60 / 17,57 | 14,6 / 13,2 dB | 2.730 Hz, −51,0 / −51,0 dB |
| Super Puma bajando 7 m/s | 17,58 / 17,52 | 17,2 / 16,9 dB | 2.637 Hz, −51,9 / −51,9 dB |
| UH-1H nivelado | 10,80 / 10,83 | 13,0 / 13,8 dB | 2.801 Hz, −50,3 / −53,3 dB |
| UH-1H bajando 4 m/s | 10,74 / 10,81 | 15,1 / 16,9 dB | 2.637 Hz, −51,8 / −54,8 dB |
| UH-1H bajando 7 m/s | 10,80 / 10,95 | 17,0 / 13,2 dB | 2.543 Hz, −53,1 / −56,1 dB |

El silbido del Super Puma, al decibelio; su ritmo, a una décima; su contraste se mueve menos que el ruido del
instrumento. En el UH-1H se ve el cambio de sitio del golpe: antes crecía hasta el descenso más rápido, y ahora tiene
su máximo a cuatro metros por segundo y a siete vuelve a lo de nivelado.

### Lo que no se ha comprobado

- **Dónde golpea un UH-1H de verdad.** Las medidas que lo dirían —las de Boxwell y Schmitz con el YO-3A (36.º Foro de
  la AHS, 1980) y el informe del Ejército con el mapa de descenso y velocidad del golpe del UH-1H (DTIC ADA025979)— no
  se han podido leer: el primero no está en abierto y el servidor del segundo no respondía. El sitio sale del modelo,
  que lleva el aire repartido por igual en todo el disco; en uno de verdad entra menos por delante, así que el golpe
  podría empezar con algo menos de descenso.
- **La vara de una cuerda** y la forma 1/(1 + z²), supuestas.
- **El golpe de alta velocidad**, el otro del UH-1H: con la punta que avanza por encima de Mach 0,89 las ondas de
  choque de la pala se sueltan y se oyen lejos (Boxwell, Schmitz, Splettstoesser y Schultz, *Model Helicopter Rotor
  High-Speed Impulsive Noise*, NASA TM-85850, 1983, con la maqueta del UH-1H). No está en la receta.
- **El tono del T53**: ver arriba.
- **Oírlo.** El banco mide la onda; nadie lo ha escuchado con auriculares. El viraje cerrado se mira en la prueba y no
  en el juego.


## Enmienda H290 (19-12-2026): el UH-1H, cuarta parte: su cuadro de relojes (#199)

El cuadro plano del UH-1H, el de agujas. Con `?avion=uh-1h` en el servidor de desarrollo; sigue fuera del hangar, y no
entran ni las voces ni la cabina en 3D.

### De qué familia es

**De esferas**, la de las avionetas, y no una familia nueva: lleva los seis de vuelo en su sitio de siempre y, en la
columna de motor, sus relojes de helicóptero. Lo decide la ficha: un helicóptero que trae las marcas de sus relojes
(`relojes` en `FichaDeHelicoptero`) va con el cuadro de esferas, y el que no, con el de pantallas (`familiaDe` en
`ui/familia.ts`). El Super Puma no las trae, y su cuadro no cambia. La retícula, la regla de anclaje y lo que se ve en
cada peldaño son los de cualquier cuadro de esferas; el UH-1H no decide nada de eso.

### Lo que lleva la columna

De arriba abajo (`ui/relojes-del-rotor.ts`), con las escalas en `relojesDelRotorDe` (`ui/cuadro.ts`) y lo que marca
cada aguja en `lecturaDeLosRelojes` (`flight/relojes-del-helicoptero.ts`):

- **El doble tacómetro**, grande: la escala de la turbina libre por fuera (ENGINE, en cientos de rpm) y la del rotor
  por dentro (ROTOR, en decenas), con la aguja larga de la turbina encima de la corta del rotor. Las escalas están
  puestas para que las 6.600 de la turbina caigan donde las 324 del rotor: con el motor moviendo el rotor las dos
  agujas van juntas, y al cortarlo se separan. Sin lectura, como el de verdad.
- **El torquímetro** (TORQUE, PSI), **la temperatura de escape** (EXH TEMP, °C ×100), **el generador de gas** (N1, %) y
  **el depósito**, con su lectura debajo de la aguja como los demás relojes de motor del juego.
- Debajo de cada uno, **su glosa traducida**, en pequeño: el rótulo no se traduce y ella sí.

Sin la barra del gas de las avionetas: el gas lo lleva el regulador, y lo que mueve quien vuela es el colectivo.

**En el teléfono**, una losa más, la del rotor: sus vueltas, con el helicóptero dibujado donde irá «ROTOR» mientras no
se lee. Tocarla pone grande la columna de los relojes, que sin tren ni flaps no tenía losa que la abriera. Y **sin
ventanilla ALT** en ninguna de las dos vistas: el UH-1H no lleva automático que sostenga una altura pedida, y la
llevaba porque su turboeje suena de prestado a turbohélice (`llevaVentanillaDeAltitud`).

**Las tarjetas del rotor y del par** del HUD, encima del cuadro, en las unidades de sus relojes: ROTOR en rpm y
TORQUE en psi, y no el NR y el TQ en tanto por ciento del Super Puma. Un 77 % al lado de una aguja en 39 psi eran dos
instrumentos que no decían lo mismo.

**En la placa, su silueta**: no tiene retrato del hangar todavía, y con la dirección de uno que no existe el navegador
pintaba el icono de una imagen rota en medio del cuadro. La silueta es la del helicóptero de los pictogramas, con
ruedas; la del UH-1H lleva patines.

**Y su direccional no se va**, aunque su cuadro sea de esferas: el UH-1H lleva brújula giromagnética, esclava del
imán, y no el giróscopo libre que en una avioneta hay que poner en hora desde Taguató (`elDireccionalSeVa` en
`game.ts`). Por verificar con el TM.

**Sin explicación al tocarlos**, todavía: la del motor de los aviones habla de hélices y de reactores, y la del reloj
del rotor del Super Puma, de sus dos turbinas. Las suyas van con voz grabada, y las voces no entran en esta parte.

### Las marcas, y de dónde salen

El manual del operador, el **TM 55-1520-210-10** del Ejército de los Estados Unidos, no se ha encontrado entero en
abierto. Sus marcas del capítulo 5 se han leído en la copia que trae **el manual de vuelo del UH-1H de DCS**
(Belsimtek, apartado 5.1), que las reproduce con sus colores. **Por verificar con la figura 5-1 del TM.**

| Reloj | Marca | De dónde |
| --- | --- | --- |
| Rotor | Verde de 314 a 324 rpm; ámbar de 294 a 314 y de 324 a 339; raya roja en 294 y en 339 | Las vueltas, CR-3144, p. 214 (con motor y sin él); los colores, la regla de la VMS (`bandasDelRotor`) |
| Turbina | Verde de 6.396 a 6.600 rpm, raya en 6.600 | Las 324 del rotor son las 6.600 de la turbina («6600/324», DCS); la banda, la del rotor con motor por esa relación (las 314 son 6.396; la copia de DCS arranca con el gas a «6400-6600») |
| Par | Verde de 0 a 50 psi, raya en 50 | «Data Plate Torque (50 PSI in this case)», DCS 5.1; es el tope de la transmisión, los 1.100 shp de la H286 |
| EGT | Verde de 400 a 610 °C, ámbar de 610 a 625, raya en 625 | DCS 5.1: «Continuous (green)», treinta minutos de 610 a 625, y 625 como máximo |
| N1 | Verde de 70 a 101,5 %, raya en 101,5 | La raya, DCS 5.1; el pie del verde, el ralentí de 68 a 72 % del mismo manual |

**El color que no es el del manual.** La copia leída pinta de rojo la banda de 610 a 625 °C, la de treinta minutos. Aquí
va ámbar, con la raya roja en 625: el documento de diseño de las cabinas da **ámbar a lo que se acerca al límite y rojo
al límite**, y una banda que se admite media hora es lo primero. Lo mismo el rotor: sus colores no se han leído, y
llevan los de la VMS del Super Puma, que son los de la regla de los instrumentos de helicóptero.

**Lo que no es del manual, y se dice:** el fondo de cada esfera (7.000 rpm de turbina, 60 psi, 1.000 °C, 110 %) y cada
cuánto va una cifra son dibujo; que el verde del par empiece en cero y el del N1 en el ralentí no está en lo leído; los
760 °C de arrancar, cinco segundos, no van en la escala.

### Lo que marca cada aguja

El modelo de vuelo no lleva ni el N1 ni la temperatura: lleva el par y la potencia. Así que:

- **El rotor y la turbina**, de las vueltas del modelo, con la misma cuenta de la VMS que casa la turbina al rotor
  mientras lo mueve.
- **El par**, el del modelo por los 50 psi: el cien por cien del modelo es el tope de la transmisión.
- **El N1 y la EGT**, del ralentí a la raya en línea recta con lo que da el motor frente a lo que podría dar con este
  aire **sin el tope de la caja**. Para eso `EstadoDelRotor` trae ahora `potenciaDelMotor`, opcional: con el tope, al
  nivel del mar el UH-1H llega a los 50 psi con el motor a 1.100 de sus 1.400 shp —N1 del 94,8 % y la EGT en 577 °C—,
  y en altura es al revés: el motor llega a su raya antes que la caja. La recta es **supuesta**: no hay una curva del
  T53 a mano. El Super Puma no la lee; su VMS sigue con la potencia del aire con el tope, como estaba.

Volado en el modelo al nivel del mar y con 3.629 kg (`relojes-del-helicoptero.test.ts`), en estacionario y a 80 kt
todo queda en el verde, y a 80 kt con menos par que parado.

### El anemómetro

**Sin los arcos de un ala.** El verde de una avioneta empieza en su pérdida, y un rotor no la tiene: lleva solo la raya
roja. La raya es la `vmoKt` de la ficha en desarrollo, que todavía es la del Super Puma: la de nunca pasar del UH-1H
no se ha encontrado en abierto (ver «Lo que no se ha comprobado» de la H286).

### Lo que no se ha comprobado

- **La figura 5-1 del TM 55-1520-210-10**, que es la fuente de verdad de las marcas: se han leído de segunda mano.
- **Los colores de verdad del doble tacómetro** y el fondo de cada esfera.
- **La cabina en 3D**, por dentro: no está hecha, y sus relojes no se pintan.
- **Las explicaciones de sus relojes**, con su voz.
- **Mirado en el navegador** (`scripts/ver-cuadro-del-uh-1h.mjs`, con la Intel): los cuatro peldaños, y en el juego a
  1280×800, 900×600 y 915×412, en estacionario a 15 m y a 79 kt. Las tarjetas en rpm y psi no salen en esas fotos:
  llegaron después.

## Enmienda H292 (19-12-2026): el UH-1H, quinta parte: todavía no va al hangar (#199)

Esta parte tenía que llevarlo al hangar, con su número y su nombre de la flota, su retrato, su matrícula y sus sitios.
Antes se ha mirado si está entero para quien lo elija, volándolo con `?avion=uh-1h` en el servidor de desarrollo, por
fuera y desde la cabina, con la tarjeta de verdad. **No lo está, y no se ofrece**: desde la cabina no hay cabina. Esta
enmienda no cambia código; apunta lo que falta para que el paso siguiente empiece por ahí.

### La cabina por dentro, que es lo que lo para

Volado con la Intel del portátil (`ANGLE (Intel, Mesa Intel(R) Iris(R) Xe Graphics (RPL-P), OpenGL 4.6)`), a 1280×800,
en Taguató Ruvicha y en tres momentos: posado en el helipuerto, quieto a 15 m y a 80 kt a 300 m.

- **Por fuera, entero.** El modelo de la H288 con el disco del rotor girando, y debajo el cuadro de esferas de la H290:
  los seis de vuelo, el doble tacómetro, el par en psi, la EGT, el N1 y el depósito, con las tarjetas de ROTOR en rpm y
  TORQUE en psi encima.
- **Desde la cabina, nada.** Ni cabina, ni cuadro, ni velocidad, ni altura, ni actitud: el mundo a pantalla entera, con
  el suelo del helipuerto de cerca y el borde del disco del rotor arriba, y del HUD solo las tarjetas del colectivo, del
  rotor, del par y del helipuerto. En los tres momentos igual.
- **El Super Puma, en el mismo sitio y con la misma vista**, enseña la suya: la pecera con sus montantes, el cuadro con
  sus tres pantallas, la matrícula ZP-KRK debajo y los mandos.

La vista de cabina del UH-1H es «nada», que es justo el caso en que no se ofrece.

No es un fallo del juego, es lo que falta: el `uh-1h.glb` trae 32 nodos y **ninguno de dentro**, ni asiento, ni
panel, ni mandos, porque su receta es «solo el aparato por fuera» (`modelos/jaz-uh-1h.py`, enmienda H288). El
`super-puma.glb` trae 126, y 38 son de su cabina: los asientos, las tres pantallas y su visera, el colectivo, el
cíclico, los pedales, las palancas de los motores y la del freno del rotor. Sin asiento en el modelo, los ojos los pone
la fórmula de las cajas sobre la cuerda del ala (`cameras/dentro.ts`), que en el UH-1H es la del Super Puma copiada. Y
el HUD, en cabina, aparta el cuadro plano, porque ahí el cuadro es el del aparato (`ponerVistaDeCabina` en
`ui/hud.ts`): los relojes de la H290 solo se ven desde fuera.

### Lo demás que se vería mal

Ofrecido hoy, además de la cabina, quien lo eligiera vería o escucharía esto, todo heredado del Super Puma:

- **La tarjeta del avión cuenta el rotor del Super Puma.** El modelo del UH-1H trae las piezas que busca la tarjeta
  (`rotor-principal-buje`, sus dos palas, `plato-fijo` y `rotor-de-cola-buje`), así que salen sus tres puntos, y lo
  que dicen y lo que se oye es lo del otro. Abierta en el juego, al lado de su propia ficha, que da «ROTOR 14,6 m», el
  rotor principal dice «Sus cuatro palas son alas que giran, 265 vueltas por minuto, y miden 15,6 metros de punta a
  punta», con el dibujo de las cuatro palas en cruz; y el de cola, «con cinco palas, en el costado derecho de la cola»
  (`tarjeta.rotor`, `tarjeta.rotorDeCola` y sus voces). El UH-1H lleva dos palas a 324 rpm, y el de cola, de dos palas,
  a la izquierda (BL −15,16, H288). Son frases con voz grabada, y las voces no entraban en esta parte.
- **La ficha de la tarjeta** pone «CRUISE 136 kt», el crucero del Super Puma, al lado de «VNE 124 kt», la suya: viaja
  más deprisa de lo que no se pasa nunca. Y sin clase en `DE_SU_CLASE` (`flight/ficha-tecnica.ts`) no enseña ni su peso
  ni su referencia.
- **La descripción**, en la tarjeta y en el hangar: «Helicóptero grande de rescate» (`aircraft.superPuma.description`).
- **La autorrotación**, que se le ofrecería como a cualquier helicóptero (`ejercicios.ts`), dice tres veces «los
  motores»: «se van a parar los motores», «Ya se pararon los motores». El UH-1H lleva uno, el T53. Grabadas.
- **Las cuatro lecciones del ala rotatoria** (H17a) llevan sus alturas medidas con el Super Puma —el estacionario por
  debajo de un diámetro de 15,60 m, el efecto suelo con su buje a unos siete metros— y no se han volado con el UH-1H.
  La H286 ya lo dejó dicho: con la barra estabilizadora, la ayuda de estacionario tarda más en dejarlo quieto.
- **Los dibujos del helicóptero** (`ui/dibujos-del-helicoptero.ts`) son los del Super Puma, de cuatro palas y con
  ruedas: los del hangar, el álbum, el tutor y los pictogramas, y la silueta de la placa del cuadro, que se ve en las
  fotos encima de su ZP-AAA.
- **Sus relojes no se explican al tocarlos**, y los avisos y las velocidades de aproximación y de circuito siguen
  siendo los del Super Puma (H288, H290).

Lo que iba en esta parte —el número, el nombre, el retrato, la matrícula de la placa, que hoy sale ZP-AAA, y el
hangar en las tres pantallas— no se ha hecho: sin la cabina no se ofrece, y un retrato o un nombre de la flota para un
aparato que no se puede elegir no enseñan nada.

### Lo que queda, en orden

1. **La cabina por dentro, la de relojes**, como receta en `modelos/jaz-uh-1h.py` (con el candado de Blender): los dos
   asientos, el cuadro de esferas con los relojes de la H290 pintados en 3D, el colectivo, el cíclico y los pedales que
   se mueven, como los del Super Puma (`world/mandos-de-cabina.ts`).
2. **Lo que dice de sí mismo**: las piezas de la tarjeta con sus cifras, la autorrotación con un motor, su
   descripción, su ficha en `DE_SU_CLASE` y su crucero, con voz.
3. **Sus dibujos**, de dos palas y con patines, y las lecciones del rotor voladas con él.
4. **Y entonces lo de esta parte**: el número, el nombre, el retrato, la matrícula y los sitios. Por la regla de la
   flota, el número crece con el peso al despegar: con 4.309 kg cae entre el JAZ 40 (4.570 lb, 2.073 kg) y el JAZ 50
   (5.670 kg), donde están libres del 41 al 49. El sitio, de momento, el del Super Puma, Tenerife Norte: su ficha no
   trae ni alcance ni techo que digan otra cosa (H286), y pesa la mitad, 4.309 kg frente a 8.600.

## Enmienda H294 (19-12-2026): el UH-1H, sexta parte: su cabina por dentro (#199)

Lo primero de «Lo que queda» de la H292: desde la cabina no había cabina. Ahora la hay, como receta en
`modelos/jaz-uh-1h.py` («La cabina por dentro»), y el juego enciende sus relojes con la misma lectura que la columna del
cuadro plano. Sigue fuera del hangar y de `AERONAVES`: no entran los textos y los dibujos heredados del Super Puma, ni
las voces, ni el modelo de vuelo (los puntos 2 a 4 de la H292).

### Lo que lleva, y de dónde sale

Va en la receta del UH-1H y no en `cabina` de `comun.py`: la clase «helicóptero» de allí es la del Super Puma, de
pantallas, y tocarla movería su `.glb`. Usa sus piezas —`reloj`, `asiento_de_una_pieza`, `_visera`, `boton` y
`_que_se_mueve`— con los nombres que el juego ya busca.

- **El comandante a la derecha y el copiloto a la izquierda**, cada uno en su asiento, en la BL ±18. El ojo, en la FS
  55 y la WL 61: **el plano de Bell no dibuja asientos** (CR-3144, figura V-1, p. 215), así que se sienta en el hueco
  de la puerta de los pilotos, que el plano pone de la FS 38 a la 70, con el respaldo en su poste de atrás y los ojos
  a media ventanilla; y a 76 cm del cojín, como en las demás cabinas del juego. El suelo, en la WL 12, unas pulgadas por
  encima de la panza, que en la cabina va de la WL 2,5 a la 5.
- **El panel, uno solo de lado a lado y bajo**, a un brazo de los ojos como en todas las cabinas: el canto de arriba en
  la WL 47, 26° por debajo de los ojos, y el de abajo en la WL 37,5, a 39°: por debajo se ven los pedales y las
  ventanas del suelo. **Los seis de vuelo delante del comandante**, en el orden del cuadro plano, en su placa y de 2,8
  pulgadas; **la columna de motor entre los dos asientos**, a su izquierda: el doble tacómetro arriba y, debajo y en
  fila, el par, la EGT, el N1 y el depósito, en el orden de la columna de la H290. En fila y no en dos filas, como iba
  al principio: con el canto de abajo del panel en la WL 35, en estacionario la ventana del suelo quedaba detrás del
  panel y de ella solo asomaba un hilo al pie de la pantalla (ver «Cómo se ve desde el asiento»). Que el comandante va a la
  derecha lo dice el manual de vuelo del UH-1H de DCS (Belsimtek, apartado 2), el que ya dio las marcas de la H290.
  **El sitio exacto de cada reloj está por verificar** con el TM 55-1520-210-10, que sigue sin aparecer entero en
  abierto.
- **Un reloj por cada uno del cuadro plano, ni más ni menos**: `reloj-asi`, `-ai`, `-alt`, `-tc`, `-dg`, `-vsi`,
  `-rotor` (el doble tacómetro), `-par`, `-egt`, `-n1` y `-combustible`, con los materiales `reloj_<qué>` que dice
  `instrumentosDe`. El juego los enciende (`world/relojes-cabina.ts`): el `rotor`, el `par`, la `egt` y el `n1` del
  helicóptero de agujas se pintan con las escalas de su columna (`relojesDelRotor`) y la lectura de
  `lecturaDeLosRelojes`, la misma que mueve el cuadro plano; la cifra, con su redondeo y su color. El doble tacómetro
  lleva las dos escalas, la del rotor por dentro y a la mitad, y las dos agujas, sin lectura, como el de verdad. El
  `par` y el `n1` se llaman como los del turbohélice y el turbofán porque así los cuenta `instrumentosDe`: con
  `relojesDelRotor` en el cuadro, van con las del rotor.
- **La visera**, de lado a lado, y por delante de ella **la capucha**, negra, hasta el pie del parabrisas: entre el
  labio de la visera y el cristal lo que se ve es la tapa del panel, que en el Huey llega hasta el parabrisas. Con el
  gris del forro, por encima del panel se veía una cúpula de cemento. Y **dos mandos que se pulsan**, la baliza y el contacto, a la derecha de los seis.
  *Desviación consciente*: en el UH-1H el arranque es un gatillo del colectivo y la luz anticolisión va arriba; van
  donde se alcanzan con el dedo, como en el Super Puma. Sin el del tren —patines— ni el del freno: no tiene ruedas.
- **La consola central**, larga, del pie del panel hasta las rodillas, con sus filas de radios.
- **Los mandos de los dos puestos**, con los nombres y los giros de `_cabina_de_helicoptero`, que es lo que mueve
  `world/mandos-de-cabina.ts`: el colectivo a la izquierda de cada asiento, con el puño de gas que en el Huey se gira
  como el de una moto; el cíclico, casi recto, entre las rodillas; y los pedales.
- **El forro por dentro, con el hueco de cada ventana**, en una malla: del morro al mamparo de detrás de los asientos
  (FS 74) y todo alrededor. Los huecos son los del cristal de fuera (`cristales`): el parabrisas, con su poste de en
  medio de 2,5° a cada lado del lomo; **las ventanas del suelo**, de la FS −2 a la 24 entre las WL 14 y 30; y las dos
  ventanillas de la puerta de los pilotos. Con sus marcos oscuros, como en el Super Puma.

**Lo que no lleva, y se dice**: los relojes del copiloto —en el Super Puma tampoco: el panel lleva lo del comandante y
la mitad de la izquierda es chapa—, la consola del techo con sus disyuntores, las ventanas del techo, la brújula de
reserva del parabrisas y el resto de los relojes de motor del centro (aceite, transmisión, presión de combustible,
amperímetros): el juego no calcula esas cosas, y un reloj que no marca es una pegatina (`relojes-cabina.ts`).

### Lo que pesa

85 nodos, 28.648 triángulos y 1.022 KB, frente a los 32, 14.084 y 353 KB de la H288: lo que más pesa es el forro con
sus huecos, 6.412 entre el gris y la capucha. Sigue por debajo del Super Puma, que con su cabina lleva 39.976 y 1.159 KB,
como pedía la H288.

### Cómo se ve desde el asiento

Volado con `?avion=uh-1h` en el servidor de desarrollo, con la Intel del portátil (`ANGLE (Intel, Mesa Intel(R) Iris(R)
Xe Graphics (RPL-P), OpenGL 4.6)`), en Taguató Ruvicha y en tres momentos: posado en el helipuerto, quieto a 15 m
cuarenta metros por detrás de él y a 80 kt y 150 m, a dos kilómetros y medio de la pista y hacia ella; a 1280×800,
900×600 y 915×412 con el dedo. En los nueve, la vista es la de cabina, el HUD está en su modo de cabina y del cuadro
plano no se ve ni una esfera; sin errores en la consola.

- **El cuadro, con sus agujas vivas**: los seis de vuelo delante, el anemómetro en 80 a 80 kt y el horizonte con su
  actitud; el doble tacómetro con las dos agujas juntas en sus 6.600 y 324; el par, la EGT y el N1 con su lectura, que
  sigue a la del cuadro plano (9 psi posado, 39 en estacionario y 19 a 80 kt en las tarjetas del HUD de las mismas
  fotos). La matrícula y la radio, atornilladas debajo, como en las demás cabinas.
- **Por encima de la visera, la capucha negra y el parabrisas** con su poste de en medio: posado se ve la pista de
  rodaje por delante; en estacionario, el suelo por delante; a 80 kt, la pista
  entera en el centro del parabrisas.
- **Por debajo del panel, la consola y la ventana del suelo** de su lado, con su marco: en estacionario se ve el suelo
  por ella —comparado píxel a píxel con la foto de posado, en el mismo sitio de la pantalla, lo que cambia es lo de
  dentro del marco—. En el teléfono la barra del timón tapa casi toda; se ve el trozo de su derecha.
- **El helipuerto, a 31 m por delante y 15 m por debajo, no se ve**: cae a 26° por debajo de los ojos, detrás de la
  visera. Por encima del panel se ve el suelo desde unos 16° y por la ventana del suelo desde unos 40°, medidos en el
  modelo desde el ojo; lo que queda en medio es la capucha y el panel. Más cerca y más abajo, por la ventana del
  suelo.

La primera vuelta, con el panel hasta la WL 35 y el forro gris delante de él, enseñaba por encima de la visera una
cúpula gris y, en estacionario, la ventana del suelo detrás del panel: de ahí la capucha y el panel más alto por abajo.

### El Super Puma, antes y después

Su `.glb` no cambia: el mismo, byte a byte (sha256 `7a515159…`), porque ni su receta ni `comun.py` ni `exterior.py` se
tocan. En el juego, desde su cabina posado en el mismo sitio y a 1280×800, la foto es la de la H292 píxel a píxel de la
visera para abajo (0 de 384.000 píxeles distintos); por encima solo cambia el subtítulo de la radio, que dice otra cosa.
`relojes-cabina.ts` solo pinta distinto donde el cuadro trae `relojesDelRotor`, que el Super Puma no trae; y las
pruebas de su cabina (`cabina-del-helicoptero.test.ts`) y de las dos vistas de las avionetas siguen pasando.

### Lo que se prueba

`world/cabina-del-uh-1h.test.ts`, sin navegador y con el `.glb` de verdad: que se sienta a la derecha, junto a la
puerta y a su altura; un reloj por cada uno de `instrumentosDe`; los seis delante del ojo y la columna en el centro y en
su orden; los mandos de los dos puestos y hacia dónde se mueven; con rayos desde el ojo, que se ve por el parabrisas,
por la ventana del suelo y por la de la puerta, que el montante tapa y que detrás está el mamparo; y que el doble
tacómetro, el par, la EGT y el N1 pintan las cifras y los rótulos de su escala del rotor y su lectura. Sobre la copia de
antes de esta parte fallan las ocho.

### Lo que no se ha comprobado

- **El sitio de cada reloj en el panel de verdad**, con la figura del TM 55-1520-210-10, y las medidas de la cabina: el
  ojo, el panel y la consola salen del plano de tres vistas, que no dibuja asientos, y de las reglas de las cabinas del
  juego.
- **Cómo se ve de noche**, con la luz roja del panel, y los mandos moviéndose en el juego: se mueven en la prueba.
- **El encuadre en otras pantallas** que las tres de arriba, y el sitio de la placa y la radio con el panel tan justo
  por abajo: caben a 1280×800, 900×600 y 915×412.

## Enmienda H295 (19-12-2026): el UH-1H, séptima parte: lo que dice y dibuja, de su ficha (#199)

La H292 dejó la lista de lo que el UH-1H contaba de sí mismo con lo del Super Puma: la tarjeta con cuatro palas a 265
vueltas, «se pararon los motores» con un solo T53, un crucero de 136 kt por encima de su raya roja de 124, «helicóptero
grande de rescate», los dibujos de cuatro palas y con ruedas y los relojes que no se explicaban. Todo venía de lo mismo:
**un número o una forma escritos a mano para el Super Puma en un texto o un dibujo de helicóptero**. Esta parte no los
cambia por los del UH-1H, que sería escribir a mano otros: los saca de la ficha de cada aparato, para que el siguiente
helicóptero no los herede. Sigue en desarrollo, con `?avion=uh-1h`; no entran ni el hangar, ni el modelo, ni la cabina
por dentro, ni grabar las voces.

### La tarjeta

**Lo que se lee sale de la ficha.** `tarjeta.rotor` y `tarjeta.rotorDeCola` llevan huecos —`{palas}`, `{vueltas}`,
`{diametro}`, `{lado}`— y los rellena `explicacionDe` (`ui/explicaciones-del-avion.ts`) con la `FichaDeHelicoptero`:
las palas en letra (`tarjeta.cuantas.N`), las vueltas nominales, el diámetro con la coma de cada idioma y el costado
del rotor de cola. Ese costado no estaba en la ficha, y ahora está: `cola.lado`. El modelo de vuelo no lo usa —el
empuje va en el eje y el sentido lo da el rotor principal—; lo cuentan la tarjeta y su dibujo. El dibujo del punto
lleva también sus palas: el aspa de cuatro del Super Puma, la raya de dos del UH-1H, y en la cola, cinco o dos.

Comprobado con las fuentes de la H286: **dos palas** («a two-bladed, all-metal, semi-rigid main rotor», CR-3144,
p. 213), **324 vueltas**, las de arriba de la banda con motor de 314 a 324 (p. 214), el de cola **de dos palas**
(TM-73254, p. 16) y **a la izquierda**, en la BL −15,16 (CR-3144, p. 214), que es donde lo pone el modelo de la H288.
El Super Puma se lee igual que antes, letra por letra.

**Lo que se oye, una frase por aparato.** Las dos frases del Super Puma están grabadas con sus cifras dichas
—«cuatro palas», «doscientas sesenta y cinco vueltas», «en el costado derecho»—, y una grabación no se rellena. Había
dos salidas: una frase sin cifras para todos, o una por aparato. **Va una por aparato**: las cifras dichas son
justo lo que se enseña, y una sin cifras obligaba a regrabar la del Super Puma para que dijera menos. Las elige
`VOCES_DE_SUS_PIEZAS` por el `id` de la ficha. Un helicóptero que no esté en esa tabla **no habla** al tocar el punto:
el globo lleva sus cifras y la voz se calla, antes que contar las de otro. Una prueba mira que los dos tengan las
suyas y que lo dicho sea lo de su ficha: las palas en letra, las vueltas deletreadas y el costado.

### La ficha técnica y la descripción

- **El crucero**, 127 millas por hora, **110 kt**, a 5.700 pies y al peso máximo: *Jane's All the World's Aircraft
  1987-88*, p. 365, **leído de segunda mano** en la ficha del UH-1H de la Wikipedia inglesa, que la cita. Ni el
  TM-73254 ni el CR-3144 lo publican (H286). Queda por debajo de los 124 kt de la raya roja. Es el `cruiseSpeed` del UH-1H
  en desarrollo, así que también lo usan las cuentas de combustible.
- **Su clase** en `DE_SU_CLASE`, para que la tarjeta enseñe referencia y peso: «Bell UH-1H» y 4.309 kg (CR-3144,
  fig. V-3). Sin largo —el plano da el fuselaje, 12,84 m, pero no un largo total de primera mano—, sin techo, sin
  plazas —de uno a cuatro de tripulación y de once a catorce de tropa, o seis camillas, según se monte— y sin el
  alcance de Jane's, 511 km sin reserva, que no se cuenta como los demás.
- **La descripción**: «a single turbine general purpose utility helicopter» (CR-3144, p. 213). En la tarjeta,
  «Helicóptero utilitario, de un solo motor: lleva gente, camillas o carga», con su clave propia
  (`aircraft.uh1h.description`).

### Lo que cuenta motores

`conSusMotores` (`i18n/motores.ts`) ya ponía en plural las frases de la llave para los aviones de más de uno. Ahora
hace también lo contrario: las que nacieron en plural, con el Super Puma, tienen su variante de un motor (`CON_UNO`).
Son las tres de la autorrotación —la presentación, «ya se pararon los motores» con la ayuda y sin ella—, que salen por
`segunLosMotores` y por `entrarEnAutorrotacion` en `game.ts`. Buscadas todas las frases de helicóptero que cuentan
motores, no hay más: las del FLI y del reloj del rotor hablan de dos turbinas, pero son de la VMS, que solo lleva el
cuadro de pantallas, el del Super Puma.

### Los dibujos

**La forma, de la ficha**: `FormaDeHelicoptero` (`ui/dibujos-del-helicoptero.ts`) lleva las palas, si se posa en
patines o en ruedas y hacia dónde gira el rotor, y la saca `formaDe` de la ficha. Ningún dibujo de helicóptero la trae
escrita: se la pide a quien lo pinta. De perfil, el patín con sus dos patas y la punta levantada, o las dos ruedas;
desde arriba, las palas repartidas, cuatro en aspa o dos en una raya; de espaldas, las patas abiertas de los patines;
y el rotor del pictograma que gira, con sus palas.

Llega a todos los sitios donde sale el helicóptero: **el hangar** (el vuelo libre, el botón de despegar y las cuatro
fichas de las lecciones y la autorrotación, `dibujoDelEjercicio`), **el tutor**, **los pictogramas** (el helicóptero de
espaldas, el rotor que gira y los botones del colectivo), **la señal** (sus ocho dibujos y los del colectivo, con la
forma que le pone el HUD), **la placa del cuadro**, la losa del rotor del teléfono, la palanca táctil, las teclas, los
ejes del mando, el cierre de un ejercicio y el modo inicio. Las funciones que reciben el motor reciben la forma al lado,
y un rotor sin forma **falla** en vez de pintar la de otro. Dos excepciones, dichas: el sello de Teno en el álbum lleva
la del Super Puma porque es el que vuela esa misión, y la lista de dibujos de la señal por su nombre (`dibujoEn`), que
no sabe de qué aparato es, también; en vuelo, la señal pinta siempre con la del aparato de hoy.

**El par, hacia su lado.** La ficha del hangar y la tarjeta de la señal llevaban la flecha del morro hacia la
izquierda y el pie derecho, que es el Super Puma. Con la forma, el UH-1H, que gira al revés, se va a la derecha y se para
con el pie izquierdo.

El Super Puma se dibuja igual: las mismas palas en aspa con los mismos giros, y el rotor del pictograma con las mismas
dos barras. **Un cambio sí se ve en él, y es a mejor**: el punto del rotor de cola de su tarjeta llevaba las cinco palas
mal repartidas —dos de ellas apuntaban hacia abajo, y el dibujo parecía de tres palas juntas—, y ahora van a 72° una
de otra, como en el rotor de verdad.

### Sus relojes se explican al tocarlos

Los cuatro relojes de motor de la columna del UH-1H (H290) llevan cada uno su explicación, de helicóptero, por su
`data-dial` (`explicaDelDial` en `ui/esfera-svg.ts`): **el doble tacómetro** (las dos agujas juntas en el verde mientras
el motor mueve el rotor, y que se separan si se para), **el torquímetro** (la fuerza que el rotor le pide al motor, en
psi, con la raya en lo que aguanta la caja de la transmisión), **la temperatura de escape** (verde sin límite, ámbar
media hora, la raya no se pasa) y **el N1** (el generador de gas, en el setenta por ciento en reposo y subiendo con lo
que pide el rotor, con las vueltas del rotor quietas). Lo que dicen es lo de las marcas de su ficha (`relojes` en
`flight/uh-1h.ts`, H290), sin cifras: las cifras están en la esfera. Cada una con su rótulo de cabina sin traducir y su
dibujo, que va en los cuatro peldaños. La del motor de los aviones sigue fuera, que habla de hélices y de reactores.

### Las lecciones del rotor, voladas con él

Las cuatro de la H17a se midieron con el Super Puma: sus alturas, sus tiempos y sus pilotos de prueba. Ahora se vuelan
también con el UH-1H **al peso máximo de su ficha**, 4.309 kg, con los mismos pilotos y los mismos umbrales
(`lecciones-del-rotor.test.ts`, «volando el UH-1H»): quedarse quieto con la ayuda y con la palanca, el par y el efecto
suelo **se logran**, y el efecto suelo pide más de un cinco por ciento menos abajo que arriba. En `lecciones-del-rotor.ts`
ningún umbral depende de las palas ni del peso; los de altura caben en su rotor: con los patines a tres metros el buje
queda a 6,85 m, por debajo del radio de 7,32, y a veinte, a 23,85, más de un diámetro y medio. El piloto de prueba del
par necesita un segundo más de colectivo para despegar al peso máximo; es el piloto, no un umbral.

Lo que sí estaba mal era **lo que se dice**, y se arregla en la raíz:

- **El morro que se va a la derecha** decía la frase del bimotor que pierde el motor derecho, «el avión tira a la
  derecha: pisá el pedal izquierdo». Ahora tiene la suya (`fraseDelMorroQueSeVa`).
- **El efecto suelo** mandaba mirar «la aguja de la fuerza, la de la izquierda», que es el FLI de la VMS. En el cuadro de
  agujas se mira el torquímetro, debajo del doble tacómetro (`presentacionDeLaLeccion`, por la misma regla de la ficha
  que elige el cuadro).

**Lo que no se ha tocado, porque es del modelo de vuelo**, y vale para el Super Puma:

- **Lo más deprisa que pide el cíclico a tope en la ayuda de estacionario**, `VA_EN_ESTACIONARIO` en
  `flight/helicoptero.ts`: 70 m/s, los 136 kt del crucero del Super Puma, escritos a mano. Medido con el modelo, a 300 m
  y 120 s con el cíclico adelante a tope, el Super Puma llega a 136,1 kt y **el UH-1H a 136,8**, por encima de su raya
  roja de 124. En los peldaños de abajo se puede volar el UH-1H más deprisa de lo que no se pasa nunca. La raíz es que
  ese tope salga de la ficha de cada aparato, y está en el modelo de vuelo, que esta parte no tocaba.
- **La autorrotación de la ayuda**, `VELOCIDAD_DE_AUTORROTACION` (70 kt) y `ALTURA_DE_RECOGIDA` (100 ft): las del
  Super Puma, puestas a falta de su manual. Con ellas dice «setenta nudos» la frase de Taguató, también en singular. Las
  del UH-1H no se han leído: el TM 55-1520-210-10 no está en abierto, y el C81 vuela la autorrotación a 60 y a 100 kt
  (casos 134 y 135), que son puntos de ensayo y no la velocidad que se enseña.

### Las frases por grabar

Once, de la instructora, **al final del guion** (`DEL_UH_1H` en `scripts/frases-para-grabar.mjs`, filas 1094 a 1104)
y sin renumerar; las de los ejercicios, en calma como todas las suyas. 2.429 caracteres. Hasta que se graben, se
callan en un navegador sin voces del sistema.

| Clave | Caracteres |
| --- | --- |
| `ejercicio.autorrotacion.antesUnMotor` | 195 |
| `ejercicio.autorrotacion.ahoraUnMotor` | 113 |
| `ejercicio.autorrotacion.ahoraTuyoUnMotor` | 155 |
| `ejercicio.par.seVaDerecha` | 109 |
| `ejercicio.efecto-suelo.antesPar` | 178 |
| `tarjeta.voz.rotor.uh-1h` | 201 |
| `tarjeta.voz.rotorDeCola.uh-1h` | 204 |
| `explica.rotor-tacometro.texto` | 391 |
| `explica.rotor-par.texto` | 310 |
| `explica.rotor-egt.texto` | 251 |
| `explica.rotor-n1.texto` | 322 |

### Lo que se prueba

`ui/lo-que-dice-cada-helicoptero.test.ts`, con los dos helicópteros: la tarjeta (lo que se lee en los dos idiomas, lo que
se oye contra su ficha, el que no tiene frase se calla, el dibujo del punto), la ficha técnica y la descripción, la
autorrotación en singular y en plural, las frases del par y del efecto suelo, los dibujos (la forma, de perfil, desde
arriba, los pictogramas, el hangar, la placa y la losa) y las explicaciones de los relojes. Las mismas comprobaciones,
sin las funciones nuevas, fallan las ocho contra el código de antes. Y `lecciones-del-rotor.test.ts`, que vuela las
lecciones con el UH-1H: esas pasan también con el código de antes, porque lo que medían ya funcionaba; lo que fallaba
era la frase.

### Mirado en el navegador

Con `?avion=uh-1h` y `?avion=super-puma` en el servidor de desarrollo, con la Intel (`ANGLE (Intel, Mesa Intel(R)
Iris(R) Xe Graphics (RPL-P), OpenGL 4.6)`), a 1280×800 y en Tenerife Norte, antes (en `a8a6c007`) y después: el cuadro
en Taguató Ruvicha, un reloj tocado, la tarjeta con su rotor y su rotor de cola, y Guyrami con el cuadro arriba y
abajo. En el UH-1H, la tarjeta dice sus dos palas a 324 vueltas, 14,6 m y el de cola a la izquierda, con «CRUISE 110 kt»,
«MTOW 4.309 kg» y la descripción de utilitario; el torquímetro tocado abre su explicación; la placa lleva la silueta con
patines, y los pictogramas, el helicóptero de espaldas con patines y el rotor de dos palas. Además, una lámina con los
dibujos de los dos, de su ficha, con las cuatro fichas de ejercicios del hangar. **El Super Puma, comparado píxel a
píxel por zonas del HUD** —el cuadro, sus tarjetas, el globo y la ficha de la tarjeta, los botones y los pictogramas de
Guyrami—: igual, salvo el punto del rotor de cola de arriba.

### Lo que no se ha comprobado

- **El crucero en el libro**: se ha leído en la Wikipedia, que cita la página de *Jane's*; el libro no.
- **Las voces**: once frases sin grabar.
- **El hangar con el UH-1H** de verdad: no se ofrece, así que sus fichas se han mirado en una lámina con los dibujos de
  los dos y no eligiéndolo.

## Enmienda H296 (19-12-2026): el UH-1H, octava parte: sus velocidades y las ayudas, de su ficha (#199)

La H295 encontró dos números del Super Puma escritos en el modelo de vuelo, y no los tocó: **la ayuda de estacionario**
pedía 70 m/s con el cíclico a tope, y **la autorrotación con ayuda** volaba a 70 kt y recogía a 100 ft. Buscados
con `grep` todos los de helicóptero, había tres más: **la VNE del adaptador**, 167 kt para todos
(`fdm-helicoptero.ts`), y **la aproximación y el circuito** del juego, 40 y 80 kt. Ahora salen de la ficha de cada
aparato (`velocidades` y `autorrotacion` en `FichaDeHelicoptero`), que los lleva por obligación: el siguiente
helicóptero no hereda los de otro. Las dos aeronaves del juego las leen de ahí, y `game.ts` empieza el ejercicio de
la autorrotación a la velocidad de la ficha. Sigue en desarrollo, con `?avion=uh-1h`.

### De dónde sale cada número

| Qué | Super Puma | UH-1H | De dónde, en el UH-1H |
| --- | --- | --- | --- |
| Crucero, lo que pide la ayuda a tope | 136 kt (Airbus); antes, 70 m/s redondeados | 110 kt | Jane's 1987-88, p. 365, leído en la Wikipedia (H295). DCS recomienda de 80 a 90 al nivel del mar (9.4): ir cómodo, no deprisa |
| VNE | 167 kt (TCDS, III.8) | 124 kt | «red lined at 124 knots», manual de vuelo de DCS, 5.1.4 (H290) |
| Aproximación y circuito | 40 y 80 kt, **supuestas**, sin fuente | 40 y 80 kt | DCS, 9.5: se vira a final «at approximately 80 knots» y el último tramo va a 40 o 30 kt |
| Velocidad del planeo sin motor | 70 kt (H16a) | 60 kt | DCS, 9.7: «Minimum rate of descent is achieved using a glide speed of 55 – 65 knots (indicated)»; y es el caso 134 del C81, al que se ajustó la pala (H286) |
| Recogida y nivelar | 100 y 15 ft (FAA) | 100 y 15 ft, **sin fuente del UH-1H** | Las de la FAA (FAA-P-8740-71; FAA-H-8083-21B, 11-5). DCS cuenta otra manera (abajo) |
| Morro en la recogida | Hasta 20°, medido | Hasta 20° | DCS, 9.7: «a pitch angle of +15 – 20°» |

El manual del operador, el TM 55-1520-210-10, sigue sin aparecer en abierto: el único que trae estas cifras del UH-1H
es el de DCS (Belsimtek, 2020), un manual de simulador. **La recogida de DCS no es la de la ayuda**: recoge entre 200 y
150 ft y nivela entre 100 y 80, «not the only possible method». Probada con la ayuda, que vuela la de la FAA, tocaba de
2,4 a 8,8 m/s según el caso; con 100 y 15 ft, de 0,8 a 1,7. Se queda la de la FAA, dicha como tal.

### La ayuda de estacionario, a su crucero y nunca por encima de su VNE

`vaEnEstacionario`: el cíclico a tope pide el crucero de la ficha sobre el suelo, pero nunca tanto que el aire de
frente pase del 97 % de la VNE. El tope en el aire hacía falta: la ayuda pide velocidad sobre el suelo, sople lo que
sople, y con treinta nudos de cara el UH-1H iba a 166 kt de aire y picaba hasta el suelo. El 3 % es más de lo que se
pasa el lazo al llegar (de 110,4 a 111,9 kt). Medido sin pantalla, a 300 m, dos minutos con el cíclico adelante a tope
y al peso máximo (aire verdadero; la indicada, entre paréntesis):

| | Antes | Ahora |
| --- | --- | --- |
| UH-1H, sin viento | 136,9 kt (135,4): por encima de su raya | 111,9 (110,3), y se queda en 110,3 |
| UH-1H, 30 kt de cara | 165,9 kt y **en el suelo** | 121,8 (120,2), a 90,5 sobre el suelo; a 50 m, 121,6 indicados. Con el tope en la VNE justa, 125,5 |
| UH-1H, 30 kt de cola | 107,9 kt de aire, 136 sobre el suelo | 81,6 de aire, 110 sobre el suelo |
| Super Puma, sin viento | 136,1 kt | 136,0 |
| Super Puma, 30 kt de cara / de cola | 162,0 / 123,9 kt | 162,0 / 123,8 |

### La autorrotación con ayuda, y el paso que iba y venía

Con 60 kt y nada más, el UH-1H seguía sin llegar: desde 500 ft y 80 kt tocaba a 8,8 m/s. **El paso sin motor se movía
solo sumando**, cuatro veces lo que se pasaban las vueltas por segundo, y en el UH-1H llegaba tarde y de más: la
palanca iba y venía de abajo a tres cuartos cada seis segundos, las vueltas de 263 a 380 rpm —su raya, 339— y el
helicóptero subía a 7 m/s y picaba a 22. Ahora el paso lleva una parte que sigue a las vueltas al momento (cuatro veces
lo que se pasan) y la suma va a una vez: se mueve poco, como lo pide su manual («carefully raising the Collective
(1/10 – 1/20 of movement range)», DCS 9.7). Las dos ganancias se eligieron barriendo cuatro por seis combinaciones: esta
cae en el centro de la zona en que los cinco casos del UH-1H se posan, y el Super Puma apenas cambia.

Medido sin pantalla con la ayuda, al peso máximo, cortando con el fallo de golpe:

| | Antes: toma, vueltas del planeo | Ahora |
| --- | --- | --- |
| UH-1H, 500 ft y 80 kt | 10,8 m/s, 259–355 rpm | **1,11 m/s**, 317–325 rpm, baja a 8,0 m/s a 59 kt; toca a 22 kt |
| UH-1H, 500 ft y 40 kt | 11,8 m/s | 1,26 m/s |
| UH-1H, 1.000 ft parado (el ejercicio) | 0,65 m/s, 263–368 rpm | 1,12 m/s, 320–327 rpm |
| UH-1H, 500 ft parado | 16,8 m/s | 1,65 m/s |
| UH-1H, 3.000 kg, 500 ft y 80 kt | 4,5 m/s | 0,75 m/s |
| Super Puma, 500 ft y 80 kt | 1,50 m/s | 1,48 m/s |
| Super Puma, 500 ft y 40 kt | 1,36 m/s | 1,34 m/s |
| Super Puma, 1.000 ft parado | 1,36 m/s | 1,25 m/s |
| Super Puma, 500 ft parado | 19,8 m/s: no llega | 19,8 m/s: no llega |
| Super Puma, 6.500 kg | 1,08 m/s | 1,08 m/s |

**El diagrama de altura y velocidad del UH-1H es otro.** Parado a 500 ft, el Super Puma no llega y el UH-1H sí, a
1,65 m/s: con la mitad de peso y su rotor de palas pesadas, baja a 13 m/s mientras coge velocidad. DCS lo dice igual:
«If transitioning from a hover at an altitude of 400 ft or greater, accelerate to 60 – 80 knots» (9.7). La prueba del
diagrama sigue siendo la del Super Puma; la del UH-1H no se ha escrito, porque su diagrama no está en ninguna fuente
abierta.

### El Super Puma, antes y después

- **La autorrotación con ayuda** cambia por la ley del paso, de una a once centésimas de toma, siempre más suave o
  igual (la tabla de arriba). Su velocidad y sus alturas son las mismas, y bit a bit.
- **La ayuda de estacionario** pide 69,964 m/s en vez de 70: 0,1 kt menos a tope.
- **La VNE, el crucero, la aproximación y el circuito** del juego dan los mismos números que antes, también al
  volver de nudos a m/s (167 y 124 salen exactos).
- **Sus pruebas pasan sin tocar un umbral**: `helicoptero.test.ts`, `autorrotacion.test.ts`, `lecciones-del-rotor.test.ts`,
  `anillo-turbillonario.test.ts`, `fdm-helicoptero.test.ts` y las de la VMS, el rotor, la flota y la tarjeta. El banco
  `ver-helicoptero.mjs` sigue pidiendo con 70 m/s, que ahora es su crucero redondeado: no se ha vuelto a volar.

### Lo que se prueba

- `uh-1h.test.ts`: con el cíclico a tope, el UH-1H va a su crucero (entre 105 y 115 kt) sin pasar de 124 indicados; con
  30 kt de cara al nivel del mar, la aguja no pasa de 124 y no baja al suelo; y el Super Puma sigue en sus 136.
  Las pruebas del C81 vuelan con la ayuda como instrumento hasta 130 kt, por encima de su VNE: llevan una ficha con el
  tope de antes, que no entra en la física.
- `autorrotacion.test.ts`: el UH-1H sin motor con la ayuda, desde 500 ft a 80 y a 40 kt, con 3.000 kg y parado a 1.000
  ft, con las vueltas del planeo en su banda (294–339) y la bajada del C81 a 60 kt; y con la palanca de verdad, con un
  piloto de prueba que mueve el paso como la ayuda.
- **Sin el cambio fallan**: con el código de antes, el UH-1H llega a 136,9 kt (la prueba pide menos de 124) y se posa a
  10,8 m/s desde 500 ft (la prueba pide menos de 2,0). Medido con la misma mesa contra una copia de `9cee292f`.
- Las cuatro lecciones del rotor con el UH-1H (H295) siguen lográndose con la ley nueva.

### Mirado en el navegador

Con `?avion=uh-1h` en el servidor de desarrollo, en Tenerife Norte, sin viento, a 1280×800 y con la Intel (`ANGLE
(Intel, Mesa Intel(R) Iris(R) Xe Graphics (RPL-P), OpenGL 4.6)`), con un piloto de banco por `pilotar`:

- **La ayuda de estacionario a crucero, en Guyrami**: subir a 150 m y el cíclico adelante a tope durante dos minutos
  largos. El anemómetro no pasa de **107,1 kt** y se queda en 104,6: son los 110 de aire a unos 800 m sobre el mar,
  donde la indicada es un 4 % menos. Con el código de antes, sin pantalla, eran 136,9.
- **La autorrotación con ayuda, en Tukã**, el ejercicio sin tocar nada: empieza a mil pies a 56,5 kt indicados; la
  ayuda frena hasta 15 kt antes del corte, como con el Super Puma, y tras el fallo coge su velocidad, 57,8 kt
  indicados, y baja a 7,6–8,1 m/s con el rotor entre 319 y 326 rpm (la caída al cortar llega a 294, el borde de su
  banda sin motor). Recoge a cien pies, nivela y **se posa a 0,97 m/s**, a 20 kt, con el morro a 6,1° y el rotor a 200
  rpm: las vueltas se gastan en posarse. El ejercicio se cierra como hecho («vuelta»), sin errores en la página.

### Lo que no se ha comprobado

- **El manual del operador** del UH-1H, el TM 55-1520-210-10: las cifras son las del manual de DCS, que es de un
  simulador. Ni la recogida ni la toma del UH-1H tienen fuente propia.
- **Su diagrama de altura y velocidad**, que no está en ninguna fuente abierta: el modelo dice que parado a 500 ft
  llega.
- **El Super Puma en el navegador**: la autorrotación y el banco `ver-helicoptero.mjs` no se han vuelto a volar; las
  diferencias son las medidas sin pantalla, arriba.
- **La autorrotación del UH-1H con la palanca de verdad en el navegador** (Taguató): solo sin pantalla, con un piloto de
  prueba que mueve el paso como la ayuda.
- **Lo que dice**: la frase de Taguató con un motor, `ejercicio.autorrotacion.ahoraTuyoUnMotor`, pide «sostener setenta
  nudos», y el UH-1H planea a sesenta. No se ha cambiado: va en el informe, para grabarla con su cifra.

## Enmienda H299 (19-12-2026): el UH-1H, novena parte: al hangar, como JAZ 45 Chahã (#199)

La H292 paró de ofrecerlo porque desde la cabina no había cabina y porque contaba de sí mismo lo del Super Puma. Las
H294, H295 y H296 lo arreglaron, y sus once frases están grabadas. Esta parte lo lleva al hangar: su número y su nombre
de la flota, su retrato, su matrícula y su sitio. El identificador sigue siendo `uh-1h`, así que `?avion=uh-1h`, su
`.glb`, sus bancos y sus voces siguen valiendo; `flight/uh-1h-en-desarrollo.ts` pasa a ser
`flight/uh-1h-en-el-juego.ts`, con `UH_1H_EN_EL_JUEGO`.

### Antes de nada, si estaba entero

Volado con `?avion=uh-1h` en el servidor de desarrollo sobre una copia fija de `197a14d3`, con la Intel del portátil
(`ANGLE (Intel, Mesa Intel(R) Iris(R) Xe Graphics (RPL-P), OpenGL 4.6)`), a 1280×800, en Taguató Ruvicha: posado,
quieto a 15 m y a 80 kt y 150 m, desde fuera y desde la cabina. **Entero**: desde la cabina, la suya, con los seis de
vuelo, la columna del rotor y sus agujas vivas (324 rpm, 9 psi posado, 20 psi a 79 kt); desde fuera, el modelo con el
disco girando y el cuadro de esferas. Sin errores en la página. Lo que un jugador habría visto mal, y se arregla aquí:

- **La placa del cuadro decía ZP-AAA**, la del sorteo, en el cuadro plano y en la de la cabina en 3D.
- **La tarjeta BRK, «Brakes», con su tecla B**, posado. El UH-1H va en patines: el modelo de vuelo frena siempre un
  patín y no escucha el freno (`frenoDeEsta` en `flight/helicoptero.ts`). Era un mando que no tiene y que no hacía nada.
- **La insignia decía «UH-1H»**, sin el nombre de la flota.

### El número, el 45

La regla de la flota es que el número crece con el tamaño, y el del Kirikiri'i se eligió por su peso al despegar: «con
sus 8.600 kg … más pesado que el turbohélice de diecinueve plazas». El UH-1H pesa 4.309 kg (CR-3144, fig. V-3): entre
el JAZ 40 Panambi, de 2.073 kg (4.570 lb), y el JAZ 50 Tujuju, de 5.670. Todos los números de la flota son redondos
—20, 25, 40, 50, 60, 70, 90, 110, 120— y entre el 40 y el 50 solo cabe uno, el **45**, como el 70 entre el 60 y el 90.
Una prueba nueva comprueba que cada helicóptero pesa más que el de antes en la flota y menos que el de después, que
hasta ahora no lo miraba nada.

### El nombre, Chahã

El chajá, *Chauna torquata*: un ave grande y pesada que vuela fuerte, de los bañados, las lagunas y los campos
inundados, y cuyo grito, en vuelo o posado, se oye a tres kilómetros; por él, a veces se lo tiene de guardián. Las tres
cosas, de *Birds of the World* (Brady, «Southern Screamer», versión 1.0, 2020), **leídas de segunda mano** en la
Wikipedia inglesa, que la cita para cada una; el pesaje que da, 4,4 kg, es de una sola hembra. El UH-1H es lo mismo en
helicóptero: el golpe de sus dos palas se oye mucho antes de verlo —el sonido de un Huey, el de la H289— y su oficio es
el del utilitario: gente, camillas o carga.

- **La palabra**: *chahã*, en la Vikipetã, la Wikipedia en guaraní (artículo «Chahã», con *Chauna torquata* y «chajá»
  en castellano), y en el Catalogue of Life, que la da como nombre guaraní de la especie con la grafía «Chahâ» (por
  GBIF, especie 5959222). El circunflejo es el sustituto de máquina de escribir de la tilde nasal, como el acento grave
  de «Kiri kiri\`i» lo era del puso en la lista de la ANDE.
- **La ortografía**: la *ã* es como el alfabeto guaraní escribe la vocal nasal, y no lleva acento escrito porque es
  aguda, que en guaraní es lo de siempre.
- **Lo que no se dice**: que «chajá» venga del guaraní. Se parece demasiado para no venir, pero el *Diccionario
  histórico* de la RAE («chajá», 13.ª entrega, 2022) da su origen por dudoso; su página no se dejó leer (403) y esto
  sale del resumen del buscador.
- **Sin choques**: ni con un tramo (Guyrami, Tukã, Taguato, Taguato Ruvicha), ni con un pájaro de la flota, ni con un
  personaje de Granja Óga (Ña Emy, Karai Guasu, Luna y Spirit, Kuarahy-memby, Campanario, Tuka).

Cuando el juego habla del helicóptero de verdad lo llama UH-1H; del suyo, Chahã. Como el Kirikiri'i con el Super Puma.

### Su silueta, que no es la del Kirikiri'i

La flota no repite siluetas: es lo que el álbum enseña a distinguir, y lo vigila `flota.test.ts`. Los dos helicópteros
no son la misma: **cuatro palas y ruedas** el Kirikiri'i, **dos palas y patines** el Chahã, que es lo que ya dibujan
de cada uno sus dibujos (`FormaDeHelicoptero`, H295). Se distinguen como los tres reactores, contando y mirando. La
silueta nueva es `helicoptero-de-patines`; las dos de ala rotatoria son `SiluetaDeHelicoptero`, y donde el código
preguntaba `silueta === "helicoptero"` para saber si había ala que montar ahora pregunta `esSiluetaDeHelicoptero`.
Ninguna de las dos sale de la fábrica de siluetas.

### La matrícula, ZP-CHA

Con el criterio de la tabla: tres letras de su nombre, en orden, detrás del ZP- de la flota. C, H y A: la *ch* del
guaraní entera y su vocal; ningún otro de la flota empieza por C. Se dice «Zulu Papa Charlie Hotel Alfa», con las
piezas del alfabeto que ya están grabadas. Una prueba nueva mira que las tres letras de cada aparato salgan de su
nombre; el ZP-AAA del sorteo pasaba por matrícula del país y no la miraba nadie.

**El modelo lleva pintado H-0429**, el número de la Fuerza Aérea Paraguaya, en el botalón y en verde oliva (H288), y la
placa dice ZP-CHA. No se ha tocado: la librea del UH-1H se eligió en la H288, cuando no era de la flota, y cambiarla es
otra decisión y otra receta de Blender.

### El retrato

Con `npm run retratos -- --solo uh-1h,...`, el `.glb` cargado y vestido por el juego y fotografiado con la Intel:
`uh-1h-95867a79.webp`, 44 KB, con su huella en `retratos-huellas.json`. Los del JAZ 40, el JAZ 50 y el Super Puma,
rehechos en la misma tirada para mirarlos juntos, salieron con los mismos bytes. El guion conoce ya a los dos
helicópteros por su número.

**La silueta provisional de la placa del cuadro se va**: era para el que no tenía retrato, y ya no queda ninguno. La
placa enseña el retrato, y si un día falta uno, nada, antes que la imagen rota.

### Dónde va

**Donde el Kirikiri'i y con su regla**: solo en Tenerife Norte, desde el helipuerto GCXM; fuera de allí no sale en el
hangar, y pedido por la dirección o por el perfil se vuela el avión de antes. Su ficha no dice nada que lo cambie:

| | Kirikiri'i | Chahã |
| --- | --- | --- |
| Peso al despegar | 8.600 kg | 4.309 kg: la mitad |
| Techo | sin fuente | sin fuente |
| Alcance | sin fuente | 511 km sin reserva (Jane's, H295), fuera de la ficha técnica |
| Crucero / VNE | 136 / 167 kt | 110 / 124 kt |

Lo que vuela un helicóptero aquí es la vuelta al campo, a la vista del helipuerto; con cualquiera de las cifras llega.
Un helipuerto suyo en el Paraguay, donde vuela su clase, es otro sitio que hacer.

**En «¿A qué jugás?»**: su vuelo libre y los cuatro ejercicios del ala rotatoria (quedarse quieto, el par, el efecto
suelo y la autorrotación, voladas con él en la H295 y la H296). **No la misión de Teno**: cuenta el rescate de 2016,
hecho con dos Super Puma, y su cierre dice «dos Super Puma como este»; sigue siendo del Kirikiri'i (`aeronave:
"super-puma"`). Una misión suya sería misión nueva, y no entraba.

### Lo que se arregla por el camino

- **El helicóptero elegido en el hangar no era el que volaba.** `main.ts` ponía el Kirikiri'i a cualquier helicóptero
  que llegara: con uno solo daba igual; con dos, el Chahã elegido despegaba como Kirikiri'i. Ahora se vuela el pedido
  en la dirección o, si no, el elegido. Y `?avion=uh-1h` ya no es solo del servidor de desarrollo.
- **Los frenos**, solo para quien tiene ruedas (`llevaFrenos`): sin tarjeta BRK ni botón del freno en patines.
- **Sus láminas de la tarjeta**, la de fuera y la de cabina, no existen: las pinta el director de arte sobre las
  capturas del modelo. Se apunta en `SIN_DIBUJOS` de `ilustraciones.test.ts`, como se hizo con el Kirikiri'i y el
  Tujuju, y la tarjeta se abre sin ellas: su modelo con sus puntos, la descripción, sus cinco cifras y la matrícula.

### El hangar, con un aparato más

`scripts/ver-hangar-uh-1h.mjs`, con la Intel y con dedo en el teléfono y la tablet, en el puerto 5694: «¿Con qué
volás?» de Tenerife Norte, elegirlo, «¿A qué jugás?», despegar y mirarlo por fuera y desde la cabina. **29 de 29
bien**, sin errores en la página. Diez fichas, en el orden de la flota, con el Chahã entre el JAZ 40 y el JAZ 50.

| | Antes, nueve | Ahora, diez |
| --- | --- | --- |
| Teléfono apaisado, 915×412 | 5 + 4 | 5 + 5: llena las dos filas, sin desplazar |
| Tablet, 900×600 | 4 + 4 + 1: la segunda fila asoma cortada y la tercera se alcanza desplazando | 4 + 4 + 2, igual; el Chahã, en la primera fila |
| Portátil, 1280×800 | 6 + 3 | 6 + 4, sin desplazar |

Lo más pequeño que se toca, 48 px, el botón de volver. El retrato del Chahã es el único verde oliva de la fila, y en la
ficha oscura se lee con menos contraste que los blancos: se ve qué es, pero es el más apagado de los diez. Elegido, el
paso de a dónde se va desaparece, como con el Kirikiri'i; en el vuelo, la insignia dice «JAZ 45 Chahã», la placa
«ZP-CHA» con su retrato, y posado no hay freno.

### Lo que se prueba

Sin navegador, y sin tocar un umbral:

- `flota.test.ts`: el JAZ 45 Chahã con su silueta y su identificador, entre el 40 y el 50; y el peso de cada
  helicóptero entre el de sus vecinos.
- `aeronaves.test.ts`: los dos helicópteros en `AERONAVES` y en su sitio; el Chahã solo en Tenerife Norte, y fuera, el
  avión de antes; los frenos.
- `matricula.test.ts`: ZP-CHA, y las tres letras de cada uno, de su nombre.
- `uh-1h.test.ts`: que se vuela (antes miraba que no).
- `relojes-del-rotor.test.ts` y `lo-que-dice-cada-helicoptero.test.ts`: la placa con su retrato y sin la silueta.
- Las que apartaban al helicóptero por `silueta !== "helicoptero"` (`fabrica-de-aeronaves`, `kit-de-viaje`) preguntan
  ahora por las dos; `tablero.test.ts` cuenta una aguja por motor también en el cuadro de relojes, por su N1.

Pasan las 32 de la flota, los retratos, la matrícula, el hangar, el cuadro, las luces, las siluetas, los mapas, los
sellos y el sonido del rotor (690 casos) y `uh-1h.test.ts`. **Contra la copia de antes fallan 9 de 113** de las seis
pruebas tocadas: el JAZ 45, el peso de los helicópteros, los dos en `AERONAVES` y por su identificador, los frenos,
ZP-CHA, que se vuela y la placa con su retrato, dos veces.

### Lo que no se ha comprobado

- **La tecla de cambiar de aparato** entre los dos helicópteros, en el navegador: pasa por el mismo arranque que el
  hangar, que es el que se ha arreglado.
- **De noche**, y los cuatro ejercicios elegidos en el hangar con él: se ofrecen, y se volaron sin pantalla en la H295
  y la H296.
- **Las fuentes del nombre en papel**: el Catalogue of Life y la Vikipetã se han leído; *Birds of the World*, en la
  Wikipedia inglesa que la cita; la lista anotada de Guyra Paraguay (2004), de la que bebe el Catalogue of Life, no.


## Enmienda H300 (19-12-2026): el UH-1H, décima parte: la librea de la casa (#199)

La H299 lo llevó al hangar como JAZ 45 Chahã, con ZP-CHA en la placa del cuadro y en la radio, y dejó el modelo como
estaba: verde oliva liso y el H-0429 de la Fuerza Aérea Paraguaya en el botalón, la librea que se le eligió en la H288,
cuando no era de la flota. En el hangar era el único de los diez en verde oliva, y la cola decía una cosa mientras la
placa y la radio decían otra. El Kirikiri'i es de la clase del AS332B1 del Ejército y lleva la librea de la casa: el
Chahã, igual. Todo en la receta, `modelos/jaz-uh-1h.py`, y su `.glb`, rehecho con `npm run modelos -- uh-1h`.

### La librea

La del Kirikiri'i, pieza a pieza (`librea` en el guion):

- **La chapa, en las ranuras de la flota**, que el juego pinta con los colores de la ficha (`RANURAS` en
  `world/aeronave-modelo.ts`): el fuselaje, el lomo, el estabilizador y el cuello del mástil en `casco`, el crema; la
  aleta en `cola`, el verde. La caja del rotor de cola, en lo alto de la aleta, del mismo verde pero en `detalle`: en
  `cola` entraría en el perfil de la deriva que mide `perfilDe` (`world/librea.ts`) y se lo torcería.
- **La franja terracota** (`capo`) en lo bajo del costado, de la FS 34 a la 420, y **la raya verde** (`detalle`)
  encima, con el filete de crema de cinco centímetros entre las dos, las medidas del Kirikiri'i. La raya va a la altura
  del suelo de dentro (WL 13) por toda la cabina, detrás de las ventanas del suelo; detrás de la puerta corredera sube
  con la panza hacia el botalón, va por él algo por debajo de la mitad y al final se levanta al pie del borde de ataque
  de la aleta (WL 71 en la FS 420): la línea que lleva el ojo del morro a la cola.
- **El sol ocre en el pie de la aleta**, con su filete de crema, en geometría como el del Kirikiri'i. Con una
  diferencia: allí el centro va junto al borde de ataque y el disco es grande, y en la aleta del Huey, que va en mucha
  flecha, eso dejaba una franja ocre inclinada, rebanada por el borde de ataque y sin arco que leer (mirado en Blender).
  Aquí va a media cuerda (FS 448), con el centro dentro del botalón (WL 72) y 0,51 m de radio: asoma el medio sol
  entero sobre el botalón, recortado solo por el borde de salida en la raíz. Las filas van por ángulos del círculo y
  los puntos se aprietan junto a los bordes de la aleta, que es donde la primera versión dejaba asomar el verde.
- **Lo que no es chapa sigue su color de máquina**: las palas y sus puntas en el gris de `rotor`, y la cabeza del
  rotor, el plato, el eje de cola, el escape, los patines y el patín de cola en `oliva-oscuro`, el de la H288. El
  nombre se queda porque es el color que es, y así las piezas que se mueven salen idénticas.
- **Sin firma**: el Kirikiri'i no la lleva, y el Chahã tampoco.

### La matrícula, ZP-CHA

**Ningún aparato de la flota la lleva todavía pintada en el modelo**: el Kirikiri'i lleva «RESCATE», y los aviones,
la firma de Granja Óga junto a la puerta. Así que va donde la pone la norma para un aerodino: «en el fuselaje a cada
lado, entre las alas y el grupo de cola», con «por lo menos 30 cm» de alto (LAR 45, sección 45.205, el reglamento
regional de la OACI para Sudamérica, leído en la presentación del SRVSOP de 2011). Un helicóptero no tiene alas, y lo
que tiene entre la cabina y la cola es el botalón, donde iba el H-0429.

Va en los dos costados, del derecho en los dos (`rotulo`, el de «RESCATE»), con la misma letra, Barlow Condensed
SemiBold, de 0,30 m de alto, de la FS 279 a la 321 y de la WL 52,6 a la 64,7: encima de la raya y con aire entre las
dos hasta su final. En `detalle`, el verde de la casa, el de la raya. Es la de `MATRICULAS` en `flight/matricula.ts`,
la que dicen la placa y la radio.

### El modelo, antes y después

Comparados el `.glb` de antes y el de ahora nodo a nodo, con su transformación, su padre, su material y los bytes de
cada accesor, de 90 nodos, **76 iguales**, entre ellos todos los de la cabina por dentro de la H294 (los forros, el
tablero, la visera, la consola, los asientos, las once esferas con sus cajas) y **todos los que se mueven**: los dos
rotores con sus palas, sus puntas y sus bujes, los dos cíclicos, los dos colectivos y los cuatro pedales con sus chapas.
Cambian el material de seis (el fuselaje, el lomo, la aleta, la caja de cola, el estabilizador y el plato fijo, por el
cuello del mástil); se va `numero` y llegan `franja`, `raya`, `matricula`, `sol-de-la-aleta` y `filete-del-sol`. Y dos
botones de la cabina, el de la baliza y el del motor, salen con las mismas posiciones, normales e índices y las
coordenadas de textura movidas en el último bit del flotante (1,2·10⁻⁷ como mucho), redondeo de Blender al rehacerlos.

Pesa 1.169.976 bytes y 34.620 triángulos, frente a 1.046.772 y 28.648: la matrícula, que se corta en tiras para seguir
la curva del botalón, y el sol con su filete.

**El Kirikiri'i no cambia**: `super-puma.glb` es el mismo, byte a byte (7a515159…), y su retrato, rehecho en la misma
tirada que el del Chahã, salió con los mismos bytes, `super-puma-18e66e01.webp`.

### El retrato

Con `npm run retratos -- --solo uh-1h,super-puma`, el `.glb` cargado y vestido por el juego y fotografiado con la Intel:
`uh-1h-89d23aac.webp`, 45,6 KB, en lugar de `uh-1h-95867a79.webp`, con su huella nueva en `retratos-huellas.json`.
Puesto al lado del Kirikiri'i ya es de la misma casa: crema, la cola verde con el sol y la matrícula en el botalón, y
en «¿Con qué volás?» ha dejado de ser el único en verde oliva de los diez. Lo que se ve menos que en el Kirikiri'i es la
franja de la cabina: en el Huey cae en la curva de la panza, y en el retrato, de tres cuartos y desde arriba, asoma
poco; de costado se ve entera.

### Mirado

Primero en Blender, con colores planos, de costado y la cola de cerca: así se vio la franja rebanada del primer sol y
los dos sitios por los que asomaba el verde, y se arreglaron antes de ir al juego.

Luego en el juego, con `scripts/ver-librea-del-uh-1h.mjs` en el puerto 5694 y la Intel del portátil (`ANGLE (Intel,
Mesa Intel(R) Iris(R) Xe Graphics (RPL-P), OpenGL 4.6)`), en el portátil (1280×800) y en el teléfono apaisado
(915×412, con dedo): «¿Con qué volás?» de Tenerife Norte con los dos helicópteros y los retratos de sus huellas,
elegirlo, despegar y mirarlo posado en el helipuerto y en el aire, a 80 kt y 156 m, desde fuera y con cámaras propias
por los dos costados y la cola de cerca. **12 de 12 bien**, sin errores en la página. La prueba lee los colores en la
escena: el fuselaje en el crema de la casa (`#ecece6`), la aleta, la raya y la matrícula en el verde (`#2f5243`), la
franja en el terracota (`#be5d38`), ni rastro del oliva ni de `numero`, y el sol en su sitio. ZP-CHA se lee del
derecho por los dos lados.

### Lo que se prueba

Sin tocar un umbral:

- `modelo-del-uh-1h.test.ts` y `cabina-del-uh-1h.test.ts`, con el `.glb` nuevo: el rotor, sus palas y su sentido de
  giro, los patines, las esferas y lo que tapa cada una desde los ojos, como antes.
- `retratos.test.ts`: el retrato nuevo con su huella.
- Las demás que leen los modelos de la flota (del tren y las luces a los asientos y el parabrisas), y
  `librea.test.ts`, `cabina-del-helicoptero.test.ts`, `lo-que-dice-cada-helicoptero.test.ts`,
  `relojes-del-rotor.test.ts`, `ilustraciones.test.ts`, `uh-1h.test.ts` y `matricula.test.ts`. En una tirada, las 35
  con las de arriba: 852 casos, todos bien.

### Lo que no se ha comprobado

- **El texto de la DINAC**: el sitio de la matrícula sale del LAR 45 en la presentación del SRVSOP, no del reglamento
  paraguayo, que no se ha leído. Tampoco se ha mirado si pide la matrícula debajo de un helicóptero: el LAR la pide en
  el intradós del ala, y un helicóptero no tiene, así que el Chahã no la lleva debajo de la panza.
- **Fotos de Huey civiles** con su matrícula: el sitio sale de la norma, no de ver uno.
- **La tablet (900×600) y de noche**: el banco ha mirado el portátil y el teléfono, de día. De noche la pintura del
  Chahã entra en `PINTURA` (`world/de-noche-sin-color.ts`) como la de los demás, porque ya va en sus ranuras.
- **La cabina por dentro, a ojo**: se ha comprobado que es la misma nodo a nodo y con sus pruebas, no volando desde el
  asiento.
