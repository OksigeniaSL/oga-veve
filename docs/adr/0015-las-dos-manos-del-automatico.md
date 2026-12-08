# 0015 — Las dos manos del automático, la escalera de velocidades y la reserva final

Fecha: 2026-10-02
Estado: aceptado · completa los ADR 0011 y 0012

## Contexto

Cinco quejas de Enrique, volando los reactores, que resultaron ser la misma
falta vista desde cinco sitios: **el automático tenía una mano mal hecha y
ninguna escalera que seguir**.

1. **El empuje bombeaba.** Nivelado a veintinueve mil pies con el JAZ 120 y el
   automático: «el N1 va y viene entre 51 y 79 todo el rato». Medido con un
   banco nuevo —`scripts/verificar-crucero.mjs`, cinco minutos de crucero en
   calma, con un espía en el objeto de los mandos que apunta quién escribe el
   gas—: del 56 al 78 en el JAZ 120 y del 26 al 85 en el JAZ 90, en Tukã,
   Taguató y Ruvichá. Un solo escritor en el aire: el canal de velocidad del
   automático, que era un integrador puro sobre el error de velocidad. Con un
   avión que casi no tiene resistencia que lo frene y tarda en notar el
   empuje, eso es un columpio sin amortiguar: un 2 % de amortiguamiento y
   medio minuto de periodo.
2. **El automático movía el gas en los seis**, y de verdad solo lo hacen los
   reactores: un turbohélice de diecinueve plazas o una avioneta llevan
   automático de rumbo y altitud, y las palancas son de quien vuela.
3. **La ventanilla SPD enseñaba la Vref siempre**: 146 en plena subida del
   JAZ 120. Y llegando a La Palma: «ni sabía a qué velocidad debería ir».
4. **En Guyrami no había automático**, porque era del peldaño y no del avión,
   y el modelo sencillo sube con el gas: para no pasarse de veintinueve mil
   pies había que ir a 185 nudos. Y al bajar de Ruvichá a Guyrami con el
   automático puesto, éste seguía enganchado y escondido, con el gas al tope:
   «es como si alguien estuviera tirando del timón».
5. **La reserva de combustible era tres veces la de verdad** en los reactores
   —cuarenta y cinco minutos a un tercio del empuje de nivel del mar—, y el
   aviso no miraba dónde se estaba: entrando al destino, «vamos al aeropuerto
   más cercano». Y Gando mandó al aire a un avión en reserva.

## Decisión

### Las dos manos, y quién lleva cada una

`flight/gases-automaticos.ts`: **gases automáticos solo en los reactores**
(`llevaGasesAutomaticos`) y **automático en todos menos el fumigador**
(`llevaPilotoAutomatico`), en los cuatro peldaños: el peldaño no le quita
equipo al avión. Un botón pone las dos manos, como un A/T armado de antemano;
tocar el gas suelta los gases y deja el automático; tocar la palanca suelta
los dos.

La ley de los gases va en dos pisos, como la de un avión de línea: la
velocidad que falta pide una aceleración (la que la recupera en doce segundos,
como mucho un nudo por segundo) y la aceleración que falta mueve la palanca,
**medida contra la que ya lleva el avión** y escalada por lo que empuja el
motor a esa altura. La palanca no va más deprisa que un servo, un 12 % de su
recorrido por segundo. Sale un lazo de amortiguamiento 0,7 que no se pasa. En
crucero quieto no hay error ni aceleración, y la palanca no se mueve.

Y la mueve **su servo**: `servoDelGas` en `flight/input.ts` mueve también la
palanca de la pantalla, sin contarlo como un toque de quien vuela; la palanca
de un mando físico manda cuando se mueve.

### Los modos, escritos arriba de la pantalla

El automático dice lo que hace con las palabras de Boeing, en la franja de
arriba de la pantalla de vuelo de los de línea (FMA), desde el peldaño en que
entran las letras:

- Gases: `SPD` (sostienen la velocidad), `THR` (subiendo: el empuje que pide
  una subida cómoda, como mucho el de subida) e `IDLE` (bajando).
- Lateral: `HDG HOLD`, y `LOC` en la final.
- Vertical: `ALT`, `V/S` (los que no llevan gases), `FLCH SPD` (los reactores
  cambiando de nivel: **la velocidad la lleva el morro** y la energía la ponen
  los gases), `VNAV PTH` (por la senda del plan) y `G/S` (por la de la final).

En todos, por debajo de la velocidad mínima el morro baja antes que perder
más: la protección de velocidad mínima de los automáticos de verdad.

En el modelo sencillo de Guyrami el automático no busca el morro con sus
pisos —ahí no hay morro que girar—: le pide al modelo el ritmo de subida que
quiere (`mandoParaSubir`) y los gases van derechos al gas que da la velocidad.

### La escalera de velocidades

`flight/escalera-de-velocidades.ts`, por tipo y sacada de la ficha: 250 nudos
por debajo de diez mil pies; por encima, la indicada de subida del tipo (la de
su Mach de crucero en el *crossover* de veintiocho mil pies) y, más arriba, su
Mach de crucero (0,78 el JAZ 120, 0,75 el JAZ 90); a treinta millas, la de
maniobra limpia (Vref más ochenta: 210–230); a doce, la de los primeros flaps
(Vref más cincuenta: 180–200); en final, Vref más cinco. Va en la ventanilla
SPD, en una muesca magenta de la cinta (en los cuatro peldaños: es un dibujo)
y es la que sostienen los gases. En el modelo sencillo nunca más de lo que ese
modelo da a esa altura.

### Los peldaños de abajo, y el cambio de peldaño

En Guyrami y Tukã (`Tier.nivelada`) el avión **se nivela solo** al llegar a
la ventanilla —o al crucero del plan— con la palanca suelta, con la ley de la
altura del automático y nada más: no toca el gas ni el alabeo, se aparta al
primer toque y solo mientras el plan no baja. El gas pasa a ser velocidad, y
el botón del automático se ofrece.

Al cambiar de peldaño en vuelo, el automático sigue **a la vista** y vuelve a
coger el avión; el modelo nuevo nace equilibrado (`InitialConditions.
equilibrado`) y el compensador se deja en el que sostiene el avión. Lo
comprueba `scripts/verificar-cambio-de-peldano.mjs` en tres fases del vuelo.

### La bajada, con sus tramos para frenar (añadido el 5 de octubre de 2026)

La escalera pedía frenar en la bajada y la senda no dejaba: era una recta de
tres millas por cada mil pies desde el umbral, y por ella un reactor limpio
al ralentí no frena. En el modelo completo el JAZ 120 llegaba a las cinco
millas a unos 224 kt, sin sitio para los flaps 2 y 3 (punto 213).

`perfilDeLaBajada` en `flight/ruta.ts` construye ahora la de los reactores
como un ordenador de vuelo, de la pista hacia atrás: la final con el ángulo
de su senda (el que publica el AIP de esa pista, ver
`world/sendas-publicadas.ts`); nivelado antes del punto de final, de la del
área terminal a la configurada y como poco desde las doce millas (FCTM del
737: a la altura del circuito y a la de maniobra sin flaps a unas 12 NM en
una entrada directa); nivelado al entrar en el área terminal, de 250 a la de
maniobra; nivelado a 10.500 ft, de la de bajar a 250; y tres por mil entre
medias. Cada tramo para frenar mide una milla por cada diez nudos, que es la
regla con la que se planea la bajada en la cabina: el punto de descenso
desde FL290 pasa de 87 a unas 100 NM. Lo siguen el automático, el desvío
vertical, el punto de descenso y la hora del plan. Los de hélice siguen con
la recta: frenan bajando con la hélice al ralentí.

### La final

Pasado el punto de final, la ventanilla lleva **la altitud de la frustrada**
(la del punto de final al millar de arriba, nunca menos de 1.500 ft sobre el
campo: el juego no tiene la de cada carta) y el automático baja por la senda
(`G/S`) y al eje (`LOC`) hasta seiscientos pies, donde se suelta para aterrizar
a mano.

### El N1 de verdad

El gas de este juego es la parte del empuje que puede dar el motor a esa
altura, y el N1 se pintaba en línea recta con él: 69 % en crucero, donde un
avión de línea va al 85–90 %. El empuje de un fan crece como el cuadrado o el
cubo de sus vueltas, así que en los turbofanes las vueltas son ahora la raíz
—a la 2,5— del gas, para la aguja y para el sonido a la vez
(`vueltasDelMotor`). El crucero del JAZ 120 a FL290 marca 86 %; el ralentí,
el de siempre.

### El combustible

- **Consumo específico con el Mach y la temperatura** para los turbofanes, con
  la ley de Mattingly escalada para que en crucero dé el de la tabla: el ADR
  0011 lo dejó escrito como pendiente.
- **El crucero del plan es el nivel que ahorra**: el de menos kilos entre los
  legales, contando la subida, el crucero y la bajada con la física del juego,
  y dejando un tercio de la ruta nivelado (`flight/nivel-que-ahorra.ts`). La
  regla de antes daba casi lo mismo, uno o dos niveles por debajo en los
  reactores.
- **La reserva final de la OACI**: treinta minutos de espera a 1.500 ft en los
  de turbina, cuarenta y cinco en los de pistón, al consumo de esperar. La
  carga no cambia: lo que se lleva de más es contingencia y extra.
- **«Minimum fuel» y «MAYDAY FUEL»** por lo que quedará al tocar, con
  prioridad en la fila de llegadas y sin frustrada inventada. Llegando al
  destino, la reserva se aterriza allí.

## Lo que no

- **Las voces nuevas.** No había saldo para grabar; lo que pedía frase nueva
  quedó en `PENDIENTE-VOCES-automatico.md` y se grabó después (el pendiente se
  borró el 14-11-2026).
- **La altitud de la frustrada de cada carta**, que pide los datos de las
  cartas de aproximación.
- **El peso que baja al quemar** (#91) y el viento en altura (#35), como en
  los ADR anteriores.

## Nota H29b (17-11-2026): el aire que sube, aparte

El automático mira también lo que sube o baja el aire (`Estado.subeElAire`)
y mueve el morro por él aparte del que persigue el lazo del medio, que solo
lo veía por el variómetro y tarde: tras una ascendente, la puerta de los 500
ft del JAZ 90 llegaba bajando a más de mil pies por minuto. En calma vuela
igual, bit a bit. El porqué y las cifras, en la enmienda H29b del ADR 0027.

## Nota H29h (18-11-2026): la compensación del viraje

Al inclinar el ala, el automático sube el morro lo que pide el ala inclinada
para sostener la misma trayectoria (`porElViraje`): el ángulo de sustentación
nula de los flaps que lleva por el verseno del alabeo, `−α₀·(1 − cos φ)`, hasta
treinta grados. Es la compensación del viraje del canal de cabeceo de los
automáticos de verdad. El ángulo se lo da el modelo de vuelo
(`Estado.anguloSinSustentacion`), y va por debajo de todos los modos que llevan
el morro. En el arco a final del JAZ 90, con 4,57 m/s pedidos, el pico virando
baja de 6,05 a 4,98; un viraje de treinta grados en `ALT` se aparta de 8 a 28
ft, dentro de los ±60 de MIL-C-18244A. Con las alas a nivel vuela igual, bit a
bit. El porqué y las cifras, en la enmienda H29h del ADR 0027.

## Enmienda H207 (8-12-2026): el cambio de modo que se lee

El issue #95 pide jugar los descuidos que le pasan a cualquiera, y el primero
es perderse en los modos: el automático hace otra cosa de la que se cree. La
FAA lo cuenta como vulnerabilidad desde 1996 y sigue ahí: errores de selección
de modo en el 27 % de los accidentes revisados (PARC/CAST, *Operational Use of
Flight Path Management Systems*, 2013, 3.2.4.2, p. 39). La AC 120-71B (6.9.2,
p. 6-7) pide mirar el FMA después de cada cambio, porque es la fuente de «who
is doing what». Y el Asiana 214 (NTSB, AAR-14/01, p. xi y xii) es el caso de
libro: FLCH SPD elegido para bajar, el avión que sube porque la altura
seleccionada estaba por encima, y un piloto que no tenía claro quién llevaba la
velocidad en ese modo.

En este automático el cambio que pasa de verdad y sorprende es ese mismo, y
solo en los reactores, que son los que llevan gases automáticos y FMA:
cambiando de nivel fuera de la senda el vertical pasa a `FLCH SPD`, los gases
se quedan fijos y **la velocidad deja de llevarla el motor y la lleva el
morro**. Hacia la ventanilla, esté arriba o abajo.

Lo que se hace con él, sin modos nuevos y sin tocar ninguna ley:

| Canal | Peldaño | Qué |
|---|---|---|
| Recuadro del FMA, diez segundos | desde el de las letras | ya estaba, en las dos columnas que cambian |
| Glosa de cada columna | solo el de las letras | «motor a la marca» de `SPD`, «nariz a la marca» de `FLCH SPD`; debajo de la pantalla de vuelo, en letra de pantalla (nota H212) |
| La palanca late tres veces | los cuatro | lo que se ve sin leer: el avión de la tarjeta del motor y, en el teléfono, el punto de la palanca de la pantalla |
| Tono de cambio | los cuatro | ya estaba |
| La instructora | los tres de abajo, una vez por vuelo y sentido | lee el FMA si se ve, señala la palanca si no |

En el de cabina, el cambio anunciado y nada más, como en un avión de verdad.
Las hélices llevan automático sin gases ni FMA: allí la velocidad es siempre de
quien lleva la palanca y no hay cambio de mano que leer. La regla está en
`flight/quien-lleva-la-velocidad.ts`, y las glosas en `ui/glosas-del-fma.ts`.

**Nota H210: el recuadro que el banco no veía.** `ver-cambio-de-modo.mjs`
no vio nunca el recuadro, ya en 8cd0e2e7. No era el juego: la lección deja en
la ventanilla el nivel del plan, el automático se enganchaba ya cambiando de
nivel en `FLCH`, y el banco le daba la vuelta dentro de `FLCH`. En un E-Jet
eso no cambia ninguna letra del FMA —`SPDE` y `FLCH` subiendo y bajando, que
es como lo escribe el de verdad—, así que no había modo nuevo que recuadrar;
la palanca sí latía, porque el empuje pasa de un tope al otro. El banco
nivela ahora en `ALT` antes de cada cambio y prueba el que deja `ALT`
(`SPDT | ALT` a `SPDE | FLCH`). Darse la vuelta en `FLCH` sigue sin
recuadrarse en el JAZ 90, y está escrito en `quien-lleva-la-velocidad.test.ts`.

**Nota H212: la glosa, fuera del dibujo.** A diez unidades dentro del FMA, la
glosa salía de seis píxeles de pantalla en la tablet y de cinco en el teléfono
tumbado, porque el cuadro se dibuja a poco más de la mitad y a un tercio de su
tamaño. Dentro del FMA no cabe a un tamaño que se lea. Ahora va en una fila de
HTML al pie del cuadro, debajo de la pantalla de vuelo, a once píxeles de
pantalla (los del «TCAS STBY» de la carta): tres celdas en el orden de las
columnas, con su raya en medio, de un tercio de la pantalla y nunca menos de
lo que mide el renglón más largo. En la pantalla grande del teléfono, la de
vuelo se queda una fila más baja para dejarle sitio. El rótulo se queda arriba,
en el FMA, y la franja vuelve a su alto de siempre en todos los peldaños. La
fila es `glosasDelFma` en `ui/tablero.ts`, y `ver-cambio-de-modo.mjs` mide su
renglón en píxeles de pantalla.
