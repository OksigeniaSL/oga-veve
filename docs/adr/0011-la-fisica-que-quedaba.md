# 0011 — La física que quedaba: el tren, el suelo, la Vr y el aire que se mueve

Fecha: 2026-09-27
Estado: aceptado · completa el ADR 0002 · revierte la regla del tren de `tren.ts`

## Contexto

Cuatro cosas salieron jugando y en los bancos, y las cuatro eran física que
faltaba o que estaba al revés:

1. **Meter el tren dejaba a los reactores sin resistencia parásita** (#170). El
   `cd0` de las fichas es el del avión limpio —lo dice la del bimotor y es lo
   que publica la polar de cualquier reactor—, pero `tren.ts` suponía que
   estaba medido con las patas fuera y **restaba** veinte milésimas al
   meterlas: el JAZ 90 quedaba en 0,000 y el JAZ 120 en −0,003. Y el bimotor
   en 0,006, que es un velero. Los flaps, además, frenaban en línea recta con
   la palanca: la primera muesca del JAZ 90, cinco grados que casi solo sacan el
   flap por sus carriles, frenaba un tercio de lo que frenan los treinta.
2. **Un avión parado con viento se sentaba sobre la cola.** En el puesto de
   Gando, con veinte nudos, el JAZ 90 quedaba a 9,2° de morro arriba —su tope
   de cola—, la rueda de morro a metro y medio del suelo y las principales
   hundidas dieciocho centímetros. En el suelo, el cabeceo lo movía solo el
   aire; lo único que lo paraba eran los dos topes de `constrainGroundPitch`.
   Con viento de cola el ángulo de ataque es de ±180° y `cmα·α` daba un par
   enorme que cambiaba de signo con cada ráfaga; con viento de costado, ±90°.
   Hasta con viento de cara se levantaba cinco grados, porque el `cm0` de todas
   las fichas es positivo.
3. **El JAZ 120 despegaba sin V1 ni «rotate» en Guyrami.** El modelo sencillo
   dejaba subir al 85 % de la velocidad de aproximación, que en los de hélice
   es su Vr y en los reactores no: el JAZ 120 se iba a 124 nudos, por debajo de
   su V1 de 155. La fase «comprometido» no llegaba y no se cantaba nada.
4. **«¿Tenemos turbulencias?»** (#82). Había una ráfaga de tres senos con tres
   ingredientes; la tormenta encendía el cartel del cinturón pero no movía el
   avión.

## Decisión

### El tren fuera se suma, y cada tipo el suyo

El `cd0` de la ficha es el del avión **limpio** en los retráctiles, y el del
avión con sus patas en los de tren fijo. El tren fuera **suma** lo que dice la
correlación de Mair y Birdsall (*Aircraft Performance*, Cambridge, 1992,
ecuación 6.1, sobre datos de la ESDU), con la masa y el ala de cada ficha:

| | tren fuera, flaps arriba | con flaps a tope | `cd0` limpio |
|---|---|---|---|
| JAZ 40 | 0,012 | 0,006 | 0,026 |
| JAZ 60 | 0,013 | 0,007 | 0,028 |
| JAZ 90 | 0,026 | 0,014 | 0,020 |
| JAZ 120 | 0,020 | 0,011 | 0,017 |

Cuadran con la tabla 3.6 de Roskam, *Airplane Design, Part I*: tren fuera, de
0,015 a 0,025. Los flaps le quitan corriente a las patas, y por eso el tren
cuesta casi el doble despegando que aterrizando.

Los flaps frenan con el **cuadrado del seno de su ángulo** (McCormick,
*Aerodynamics, Aeronautics, and Flight Mechanics*, 2.ª ed., ec. 3.45–3.46): la
primera muesca del JAZ 90 frena ahora el 3 % de los flaps de aterrizaje, y la
segunda el 27 %. La sustentación sigue la palanca: un Fowler gana casi toda su
sustentación saliendo hacia atrás, en las primeras muescas.

Lo que colgaba de la suma se ha repasado: `carrera.ts` cuenta el tren en la
carrera y en la toma; el banco de prestaciones mide en el aire con el tren
dentro, como se vuela, y la carrera con él fuera; `sin-motor.ts` ya calculaba
el planeo con la polar limpia, que ahora es la que vuela el avión.

### En el suelo, el cabeceo lo sostiene el tren

`momentoDelTren` en `fdm.ts`: el peso que todavía cargan las ruedas, por el
brazo que va del centro de gravedad a las principales, es un par de morro
abajo; la pata de morro empuja —nunca tira—, cargada de serie con ese par para
que en reposo el avión quede a nivel, con muelle y amortiguador. El brazo sale
de que la rueda de morro cargue **un diez por ciento** del peso (Raymer,
*Aircraft Design: A Conceptual Approach*, capítulo 11: entre el 8 y el 15 %).
Rotar es vencer ese par con el timón, que es lo que es.

Y dos arreglos del aire que lo hacían necesario: la sustentación, la
resistencia y el cabeceo se calculan con el aire que pasa **por el plano de
simetría** (con viento de costado, casi nada), y la estabilidad en cabeceo es
la recta de siempre hasta la pérdida y la forma de placa plana pasada ella, que
con el aire de cola vale casi cero.

### La Vr del modelo sencillo es la de la ficha

`canClimb` en `arcade.ts` mira `rotationSpeed`. Con eso cada avión se va del
suelo a la velocidad de su tipo y la carrera pasa por V1.

### El aire se mueve por sus causas, y el avión lo cruza

`turbulencia.ts` y `estela.ts`, con su porqué dentro. En resumen:

- **Mecánica**: ley logarítmica de la capa de superficie con la rugosidad del
  terreno de barlovento (clases de Davenport-Wieringa), σ_w = 1,25·u*. En campo
  abierto da la décima del viento de MIL-F-8785C. Veinte nudos entrando del mar
  a Gando es ligera; los mismos pasando el relieve de Los Rodeos, moderada.
- **Térmica**: velocidad convectiva de Deardorff con el perfil de Lenschow
  (1980), movida por la hora solar —de las ocho a las siete, con el pico a
  primera hora de la tarde—, la temperatura, las nubes y si debajo hay tierra.
- **Nube** en su borde, y **tormenta** con el mismo número que pinta el radar:
  el rojo es severa.
- **Estela** de los tráficos: circulación, bajada y vida de Gerz, Holzäpfel y
  Darracq (2002). Por encima de la senda del grande no hay nada.
- El campo de ráfagas está quieto en el espacio y se lo lleva el viento, con
  las escalas de Dryden (MIL-F-8785C). Llega al modelo como viento y como
  ráfaga de alabeo; en la cabina, como unos centímetros de cuello; y cuando
  sacude de verdad, con el cartel del cinturón y la comandante contándolo con
  calma —o la instructora, en los aviones sin pasaje—.
- Los cuatro niveles, ligera a extrema, con los umbrales de MIL-F-8785C.

## Lo que se preguntó en #170, con datos

- **La densidad y la velocidad verdadera, sí.** Atmósfera estándar hasta once
  kilómetros. A 3.000 m la densidad es el 74 % de la de abajo y la indicada, el
  86 % de la verdadera; a 11.000 m, el 30 %, y se va 1,83 veces más rápido de
  lo que marca la aguja. El empuje cae con la densidad a la 0,7: el 81 % a
  3.000 m y el 43 % a 11.000.
- **Lo que falta ahí es la temperatura del día**, y es grande. La densidad es
  siempre la de un día estándar: el METAR trae la temperatura y no la mueve.
  Una tarde de 38 °C en Asunción es ISA+24: la densidad baja un 7,6 %, la
  altitud de densidad pasa de los noventa metros del campo a unos novecientos,
  y un reactor necesitaría en torno a un 14 % más de carrera. No se arregla aquí porque la densidad no la usa solo el
  modelo de vuelo: la indicada del anemómetro, el Mach, la Vmo y la pérdida
  tienen que moverse con ella a la vez, o el avión y los relojes dirían cosas
  distintas.
- **El consumo, sí, con el gas y con la altura**, porque se quema por el empuje
  que se da y no por la palanca (`combustible.ts`): con el mismo gas, a once mil
  metros se quema el 43 % que abajo. Lo que es fijo es el consumo específico de
  cada clase de motor; en un turbofán de verdad sube con el Mach —de unos
  0,035 kg/N·h despegando a los 0,06 del crucero—, y aquí vale el de crucero
  siempre. Afecta al gasto en la subida, no a la lección.
- **Los flaps y el tren, ahora por tipo y por posición.** Lo de arriba.
- **El viento en altura, no.** Es el del METAR con perfil de capa límite hasta
  los diez metros, y por encima el mismo a cualquier altura. De verdad crece
  con la altura en la capa de abajo —en campo abierto, a trescientos metros es
  una vez y media el de diez— y gira: a la derecha subiendo en Canarias, a la
  izquierda en Paraguay, que está en el hemisferio sur. Y en crucero lo que
  sopla es otra cosa —la corriente en chorro subtropical pasa por encima de
  Paraguay en invierno— que no se saca del viento de superficie: hace falta el
  pronóstico de vientos en altura. Es el #35.
- **El peso, fijo.** La masa es la de la ficha y no baja al quemar: un avión que
  quema un sexto de su peso debería perder a un 9 % menos de velocidad y
  aterrizar más corto. Es el #91. *Resuelto en el ADR 0019: el avión pesa lo
  que lleva.*

## Consecuencias

- Los retráctiles vuelan **limpios** como dice su polar y el banco de
  prestaciones —que los medía, sin saberlo, con el tren fuera—, y el tren fuera
  pesa. El juego va algo más lento en crucero que antes con el tren metido,
  porque antes volaba con la resistencia de un velero.
- La carrera de despegue es algo más larga con el tren contado, y la rotación
  pide timón de verdad: el banco de prestaciones sigue dentro de sus listones.
- Ningún avión puede volver a tener resistencia parásita cero o negativa: lo
  comprueba `tren.test.ts` con todas las posiciones de tren y flaps.

## Enmienda H189 (07-12-2026): con turbulencia, a la velocidad de su tipo (#95)

El juego tenía baches, una tormenta y un cartel que se enciende, pero no pedía bajar la velocidad, que es lo que hace
cualquier tripulación con el aire movido. Una ráfaga cambia de golpe el ángulo con que le llega el aire al ala, y la carga
que eso añade crece con la velocidad. Por debajo de la de maniobra el ala entra en pérdida antes de que la ráfaga pueda
pasarse de lo que aguanta la estructura: es la VA, `VS√n`, la VO de las fichas desde 1993 («not greater than VS√n», 14 CFR
23.1507, Amdt. 23-45). En los de transporte es la de penetración de turbulencia, VRA y su Mach, MRA, «sufficiently less than
VMO/MMO» para que la ráfaga no dispare el aviso de sobrevelocidad, y arriba el Mach con el mejor margen entre las dos
sacudidas (14 CFR 25.1517). La VA baja con la raíz del peso, porque la pérdida también.

| Avión | Velocidad | Con el peso | Fuente | Se puso |
|---|---|---|---|---|
| JAZ 20 (172R) | VA 99 KIAS a 2.450 lb, 92 a 2.000, 82 a 1.600; la misma es su «Maximum Recommended Turbulent Air Penetration Speed» | Por la tabla, en línea recta | POH 172R, rev. 7, pp. 2-4, 2-14 (placa junto al anemómetro) y 4-5; EASA IM.A.051, p. 6 | Sí |
| JAZ 25 (Ag Cat) | No leída | | La ficha FAA 1A16 no se pudo bajar | No |
| JAZ 40 (Seneca II) | VA 122 kt | Una cifra a 4.570 lb; por debajo, con la raíz del peso | FAA A7SO, rev. 21, p. 4 | Sí |
| JAZ 50 (Twin Otter -400) | VA 132 KIAS; a la VMO por encima de 18.000 ft | Una cifra a 12.500 lb; por debajo, raíz del peso | EASA IM.A.575, A.III.9, p. 9 | Sí |
| JAZ 60 (1900D) | VA 178 kt | Una cifra a 17.120 lb; por debajo, raíz del peso | FAA A24CE, rev. 121, p. 42 | Sí |
| JAZ 90 (E170) | VRA 250 kt bajo FL100; 270 kt o M 0,76 arriba | No | C. Regli, *Embraer EMB190 – Summary*, 2025, p. 1-2 (del 190, misma ficha de tipo) | Sí |
| JAZ 110 (787-9) | MRA 0,84 | No | TSIB Singapur, TIB/AAI/CAS.249 (787-8 9V-OFI), p. 3 | Solo el Mach, donde manda el Mach |
| JAZ 120 (747-100) | No leída | | Ni la A20WE ni las láminas de Boeing; lo que circula es de foros | No |

**Lo puesto.** La ficha de cada avión lleva `enTurbulencia`, con su fuente al lado o su `null` y su porqué, y
`flight/velocidad-en-turbulencia.ts` la cuenta con la masa de ahora y la altitud. Con turbulencia de más de la ligera,
dentro del episodio y a la altura en la que sacude, la marca de la velocidad que toca baja a esa en la subida y el crucero,
sin cambiar de peldaño, y los gases automáticos la siguen: es lo que hace la tripulación, «they set the aircraft speed to the
turbulence penetration speed» (TSIB, p. 3). La ventanilla y la marca parpadean al moverse, que es el canal de los cuatro
peldaños. La instructora la pide una vez por episodio, con su porqué: con palabras en Guyrami y Tukã y con su número desde
Taguato; en el de cabina la tarjeta lleva el SPD y ella calla. Sin pasaje, lo que decía de los baches en ese episodio pasa a
ser esto. Con la ligera no cambia nada: se sirve y se anda por la cabina (AIM 7-1-21).

**Lo que no.** La placa del 172R no se dibuja: el cuadro del juego no pinta placas, y en la esfera de verdad no está. La
indicada de turbulencia del 787 por debajo del cruce no sale en ninguna fuente que se pueda citar, y ahí no se pide. Bajando
tampoco se pide: la llegada tiene su escalera y sus flaps, y la marca ya va más despacio.

**Lo medido.** `verificar-turbulencia.mjs vuelo`, con la GPU y a tiempo real, JAZ 60 de El Hierro a La Gomera en Taguato:
el cartel, la comandante y el paso de las dos zonas, como antes (8 de 10). La velocidad no se pidió, y está bien que no: la ruta
entera cae a menos de treinta millas de La Gomera, la marca iba en la terminal del turbohélice, 140 y 155 kt, por debajo de
su VA de 173, y no había nada que bajar. El piloto del banco llevaba el gas fijo y cruzó la moderada a 214 kt. Falta volarlo
en una ruta con crucero de verdad.

**Con crucero (H190).** El banco vuela ahora de Tenerife Norte a La Palma con el JAZ 60, en Taguato, con la GPU y a
tiempo real. La torre lo sube a FL160 y nivela a los 62 km; el crucero dura hasta el punto de descenso, a los 104, con la
marca en 215 kt. La moderada, puesta entre los 70 y los 75 km: la instructora pidió la velocidad una vez, a los 69,1 km,
en el borde de la zona y en cuanto el aire sacudió («vuelo.turbulencia.despacio», 170 kt); la marca estuvo en 170 kt en
las 271 muestras de dentro y volvió a 215 al salir. En la ligera, ni petición ni marca. Con el gas siguiendo la marca, la
indicada bajó de 197 a 166 kt cruzándola. Las dos comprobaciones solo exigen la petición donde había algo que bajar: con
la moderada puesta en la subida, a ×16, la marca iba en 140 kt contra 171 y salieron como no medidas. El guion del juego,
con la fecha y la hora del banco, mete una moderada en ese crucero en 8 de cada 300 vuelos.

## Enmienda H243 (10-12-2026): las térmicas que suben, ancladas al suelo, con su cúmulo encima (#35)

La térmica sacudía y no subía: `turbulencia.ts` daba el σ_w de Lenschow —cuánto se mueve el aire—, pero no había columnas de
aire que asciende, y las aves «en corro dentro de las térmicas» y los cúmulos de la tarde no estaban encima de nada. La
lección del #35 es justo esa: bajo cada cúmulo hay ascendencia y las aves que giran sin batir un ala la señalan.

**El modelo** es el de Allen, NASA Dryden, *Updraft Model for Development of Autonomous Soaring Uninhabited Air Vehicles*
(AIAA 2006-1510, NASA/TM-2006-213475), con las cuentas de Lenschow y Stephens (1980) que él usa, en `flight/termicas.ts`.
Entran la `w*` y la `zi` que ya salían del calor del suelo —`velocidadConvectiva` y `capaDeMezcla`, ahora compartidas—, y la
altura sobre el suelo. La subida media es la ec. (11), `w̄ = w*·(z/zi)^⅓·(1 − 1,1·z/zi)`; el radio, la (12),
`r2 = 0,102·(z/zi)^⅓·(1 − 0,25·z/zi)·zi`; la forma, el trapecio de revolución de la (13) y la (15) suavizado con la campana de
la (16); el anillo que baja, el toroide de la (17) y la (18) en la mitad de arriba de la capa; y el aire de alrededor baja lo
que suben las columnas, la (21) con el estirado de la (23). Las constantes de la campana son las del código del apéndice B y
no las de la tabla 3, que copia en `k4` la quinta columna del código; con las del código sale el caso de comprobación del
propio informe: `r2` de 79,4 m y 2,74 m/s en el eje con `w*` 2,56 m/s, `zi` 1401 m y 280 m de altura.

**Las cifras del juego.** En la tarde de verano —`w*` 2,53 m/s, `zi` 2000 m— el eje sube 2,1 m/s a cien metros, 2,55 a
trescientos, 2,57 a quinientos, 2,28 a ochocientos y 0,86 a mil quinientos; el radio va de cien a ciento cincuenta metros;
fuera, entre columnas, el aire baja de 0,04 a 0,17 m/s. Es lo que pedía el #35 («radio 100-300 m, ascenso de 2-4 m/s») y lo
que cuenta el *Glider Flying Handbook* de la FAA (FAA-H-8083-13A, cap. 9 y 11): diámetros de 500 a 1000 pies, que se ensanchan
al subir, y térmicas de 200 a 600 pies por minuto.

**Dónde.** Una por casilla de 671,5 m, que es la densidad de Lenschow por Allen, ec. (19) y (20), con la capa de la tarde: una
avioneta que vuela recto cruza una cada kilómetro y medio. Dentro de cada casilla, en un sitio fijo que sale de la casilla y
de la semilla del escenario, **sin azar que cambie con el reloj**: el mismo vuelo tiene las mismas térmicas, y a otra hora
salen en los mismos sitios con otra fuerza, porque una térmica nace donde el suelo calienta. Solo sobre tierra, y de noche
ninguna, que es lo que ya decía `calorDelSuelo`. Cada una con su fuerza (0,7 a 1,3) y su anchura (0,8 a 1,2), las
perturbaciones que Allen pide, y la que más empuja llega más alto (0,85 a 1,1 veces la capa).

**Al modelo** llega sumada a la racha vertical y a la estela, por la misma puerta, `ponerRacha`, sin tocar el orden de lo que
había: lo que sube la térmica se suma a `subeElAireAhora`, y el modelo completo la resta de la velocidad del avión como el
resto del viento.

**El cúmulo** se enciende sobre la térmica que pasa del **nivel de condensación**: 125 m por grado entre la temperatura y el
rocío del parte (Lawrence, *BAMS* 86, 2005, ec. 24; el manual de la FAA da el enfriamiento en seco, tres grados por cada mil
pies). El rocío se leía en el grupo `27/16` del METAR y se tiraba; ahora se guarda en `Meteo.rocio`. Sin rocío, la base de las
nubes del parte, que en un día de convección es ese mismo nivel medido. La base es plana y la misma para todas, y por eso sobre
el monte se encienden antes. (Desde la enmienda H245 la base y lo que tapan los dice el parte, y no toda térmica que llega
lleva nube: con estas reglas el campo tapaba el 97 % del cielo en planta con un parte en FEW.) Se dibujan como el cumulonimbo, bolas con la luz del sol, seis por nube en una sola malla con
instancias, opacas y con la base aplastada en el sombreador; las 120 más cercanas, recolocadas cuando el ojo se mueve una
casilla. **La capa del parte no se toca**: es una lámina de ruido que lleva también el mar de nubes del alisio, que no es de
térmicas, y no hay cúmulos sueltos que mover.

**Las aves** de térmica se ponen en la térmica de verdad más cercana a cada sitio sorteado, y giran en su eje.

**Lo que no.** La térmica que se tumba con el viento, la que se junta con la de al lado y la que nace y muere en veinte minutos
(Allen tampoco); la ladera, la brisa de valle, la cortante y el reventón; meterse en un cúmulo no funde a blanco, que eso lo
hace solo la capa del parte (lo hace desde la enmienda H245, abajo). Y el meneo de `turbulencia.ts` sigue como estaba: lo que suma esto es la parte ordenada del aire
que sube, no otro σ.

**Lo medido.** La avioneta con el modelo completo, virando a 45° a su velocidad de aproximación a ochocientos metros —el
círculo, de 116 m de radio, cabe en la térmica—, gana en dos minutos de altura de energía −1,18 m/s en aire quieto, −0,08
encima de la térmica más fuerte del día y −1,32 con el eje a medio kilómetro, en el aire que baja (`termicas.test.ts`). Con
los 25° del automático el círculo se va a casi un kilómetro y la térmica se cruza en vez de aprovecharse: para subir en una
térmica hay que virar cerrado y despacio, que es lo que aprende quien vuela un velero. Ocho rectas de doscientos kilómetros
cruzan `N·zi/L` = 1,09 de media, contra el 1,2 de Lenschow; con los sitios entre dos y ocho décimas de la casilla salían
calles sin térmicas a lo largo de los bordes y una recta por ahí cruzaba la mitad, y por eso van ahora en cualquier sitio de
la casilla. Las aserciones nuevas del corro en el eje de la térmica y del rocío del METAR, contra el código de antes: el
corro, en ninguno de los cinco ejes; sin térmicas quedan cinco corros; el rocío, sin leer.

## Enmienda H244 (10-12-2026): el reventón de la tormenta, un término más del mismo aire (#35)

El aire que vuela el modelo llevaba el viento del parte con su perfil (`ponerViento`), la ráfaga de Dryden, la estela y,
desde la enmienda H243, la térmica (`ponerRacha`). Le faltaba lo que sí cambia de verdad a lo largo de una final: el **reventón** de una tormenta, la
microrráfaga que baja y se abre sobre el suelo. Entra como un término más de la racha, sumado a lo que hay y sin reordenar
nada: `vientoDeLaMicrorrafaga` en `flight/microrrafaga.ts`, con el modelo de Oseguera y Bowles (NASA TM-100632, 1988), y
en `game.ts` se suma a `rachaAhora` y a `subeElAireAhora` justo antes de `ponerRacha`. Así lo ven el modelo, el automático
(el término `w/V`, ver la nota de `piloto-automatico.ts`) y el triángulo del viento de la final (`elVientoQueEmpuja`).

**Solo donde hay tormenta, y nunca de sorpresa**: hoy, solo en el ejercicio de la cortante, que lo cuenta antes de
empezar. Sin reventón el término es cero y las cuentas son las de antes. El modelo, la práctica y el aviso que lo detecta
están en el ADR 0027, enmienda H244.

## Enmienda H245 (10-12-2026): meterse en un cúmulo funde a blanco, y se nota (#35)

La H243 dejó los cúmulos como bolas opacas y escrito que meterse en uno no fundía a blanco: con la cámara dentro de una bola
no se pintan sus caras, y se veía el paisaje como si no hubiera nube. El #35 lo pide con todas las letras —«nunca
volumétrico: entrar en una nube funde a blanco, y esa es la lección»—, y la capa del parte y la tormenta ya lo hacían.

**Cuánto se está dentro** sale de la misma forma que se pinta. Las bolas de cada nube se calculan en un solo sitio,
`bolasDelCumulo` en `world/cumulos.ts`, y de ahí salen las matrices de la malla y la medida, de modo que no pueden
separarse. La nube es la unión de sus elipsoides cortada por la base plana, que es lo que hace el sombreador al aplastar;
la distancia a cada elipsoide es la aproximada de Íñigo Quílez, que da el signo exacto. El blanco es entero desde la
forma hacia dentro y se abre en un borde de 50 m **por fuera**: al cruzarla, la bola deja de pintarse, y si el blanco no
estuviera ya entero ahí se vería el paisaje de golpe. Debajo de la base no hay nube aunque la bola sin aplastar llegara.

**Por dónde entra.** En el cielo, por `ponerDentroDelCumulo`, al mismo `enLaNube` que la capa y la tormenta (el máximo de
los tres), y con él la niebla, el color de la bruma, el cielo, el mar, las estrellas y el cristal mojado, que ya colgaban de
ese número. Se mide con la cámara, así que vale desde la cabina y desde fuera: con la persecución, el avión se mete en la
nube y se ve entrar, y el blanco llega cuando entra la cámara. `cieloDesdeElOjo` en `game.ts` pone los cúmulos y su blanco
**antes** que `updateSky`, en los tres sitios donde se pinta el cielo; antes los cúmulos iban detrás. Y **desde dentro, las
nubes de alrededor del ojo no se pintan**: las caras de las otras bolas de la misma nube —y las de la de al lado, que en una
tarde de cúmulos se tocan— quedaban a veinte metros, sin niebla que las velara, como manchas en medio del blanco. Con el ojo
dentro de una nube, las que están a menos de lo que se ve dentro (`SE_VE_DENTRO`, 200 m) se ponen a escala cero, y vuelven
al salir sin recolocar nada más; más allá, la niebla de la nube ya las tapa al noventa y cinco por ciento.

**En la turbulencia**, en `dentroDeNube`, con el avión y no con el ojo: el máximo de la capa y del cúmulo. El modelo de
`turbulencia.ts` vale tal cual, porque su nube es «aire que sube y se condensa», que es la definición de un cúmulo, y el
*Instrument Flying Handbook* de la FAA (FAA-H-8083-15B, cap. 10) pone el cúmulo entre las nubes de desarrollo vertical que
señalan inestabilidad y turbulencia. Es la ligera del modelo (σ_w 0,8 m/s): no se ha inventado otra para los cúmulos. Lo
ordenado del aire que sube dentro ya lo daba la térmica de la H243.

**Lo que cuesta**, medido en Node con las térmicas de verdad, la tarde más caliente, la base a 1375 m y el campo de cúmulos de
antes de corregir lo que tapa (abajo), que es el caso caro: fuera de la franja
de alturas de las nubes, menos de 0,1 µs por llamada, porque no mira nada; dentro de la franja, unos 13 µs, porque mira solo
las térmicas de las casillas que pueden llegar al punto (`Termicas.alrededor`, a 1,2 km con las nubes de antes y a menos de
un kilómetro con las de ahora), no las ciento veinte que se pintan.
Son dos llamadas por fotograma, el ojo y el avión. El `paso` de los cúmulos, volando diez minutos dentro del campo de
cúmulos, pasa de 1 a 14 µs de media por fotograma; las recolocaciones cuestan lo mismo que antes, y quitar y poner nubes
reescribe seis matrices por nube y sube la de instancias entera, 46 KB, solo cuando cambia qué nubes se quitan.

**Lo que tapa, lo dice el parte.** Con las reglas de la H243 —toda térmica que pasa de la base lleva nube, una por casilla
de 671 m, y cada nube del ancho de su térmica por dos y medio más seis décimas del grosor— el campo tapaba en planta el 97 %
del cielo la tarde más caliente con la base a 1375 m, fuera cual fuera el parte, y el 95 % a 325 m sobre la base. Con el
blanco de dentro, cualquier vuelo de tarde por esa franja iba a ciegas, y con un parte en FEW. Era un fallo de la H243, y se
arregla en tres sitios:

- **El parte, entero.** `leerMetar` solo guardaba las capas que hacen techo, BKN y OVC. Ahora guarda todas en
  `Meteo.capas`, con su base, y `sinNubeBaja` con `CAVOK`, `NSC`, `NCD`, `SKC` o `CLR`. Las palabras son las del Anexo 3 de
  la OACI, apéndice 3, 4.5.4.3: `FEW` de una a dos octas, `SCT` de tres a cuatro, `BKN` de cinco a siete y `OVC` ocho; y
  `CAVOK` y `NSC` dicen que no hay nube de importancia para las operaciones, que el Anexo define como la que tiene la base por
  debajo de 1500 m (5000 ft) —o de la altitud mínima de sector más alta— o es un cumulonimbo o un cúmulo de torre. Los
  cúmulos salen de la capa más baja (`cumulosDelParte` en `world/cumulos.ts`), a su base y con sus octas, salvo que quede
  por debajo de la mitad del nivel de condensación de la temperatura y el rocío: el `FEW002` de un `FEW002 BKN010 21/18` es
  un jirón de estrato, no el cúmulo de una térmica, y los cúmulos van al BKN de mil pies. Más cerca, manda la base medida:
  el `FEW040` de una tarde a 31/18, con la cuenta en 1625 m, va a sus 1219. Con una capa en OVC antes de llegar, ninguno: no
  hay sol que los haga ni forma de verlos. Con `NCD`, `SKC` o `CLR`, ninguno: las térmicas son azules y suben igual.
  Con `CAVOK` o `NSC`, que solo callan la nube que importa, **por encima de lo que callan sí**: si la temperatura y el
  rocío condensan por encima de 1500 m sobre el campo y de la MSA más alta de sus cartas (`msaMasAlta`), los cúmulos
  salen ahí, con lo menos que es una capa, `FEW`, porque el parte no dice cuánto tapan; por debajo, ninguno. Una tarde
  seca de verano en Paraguay (31/10, condensa a 2625 m; MSA de 3000 ft) los tiene; en Los Rodeos, con su MSA de
  14.500 ft, no salen nunca con `CAVOK`. **Sin parte**, lo que ya había: la base de la temperatura y el rocío o la
  del cielo típico del campo, y lo que tapa esa capa típica (`tapaduraDeNubes`, 0,45 por encima de 300 m). En ese caso la
  capa del parte se pinta también, a la misma altura, como antes.
- **De octas a planta.** Las octas las cuenta alguien desde el suelo mirando el cielo entero, y cerca del horizonte ve los
  lados de las nubes además de sus bases: cuenta más de lo que tapan vistas desde arriba (lo dice el informe de la NASA
  *Clouds and cloud cover* de 1971, y lo miden Kassianov, Long y Ovtchinnikov, *J. Appl. Meteor.* 44, 2005). Sin una cifra
  de ese exceso para cada caso, en planta se toma **el extremo bajo** de cada cantidad (`EN_PLANTA`): FEW, 1/8; SCT, 3/8;
  BKN, 5/8. Es una aproximación, y por el lado de tapar menos.
- **Qué térmicas llevan nube, y de qué tamaño.** El ancho de una nube es el diámetro de su térmica en la base (`2·r2` de
  Allen) y nunca menos que su grosor. Lo segundo sale del *Atlas Internacional de Nubes* de la OMM: el *humilis* es «de solo
  una pequeña extensión vertical y, en general, como aplastado», más ancho que alto, y el *mediocris* «de extensión
  vertical moderada»; dibujarlo tan ancho como alto es una aproximación, porque el Atlas no da la proporción. Una térmica que
  llega a la base lleva nube con la probabilidad que hace que, de media, las nubes tapen en planta lo del parte si todas las
  casillas tuvieran una (`llevaCumulo`): la cobertura por el área de la casilla, entre lo que tapa esa nube, que es 0,98
  veces su `ancho` al cuadrado (medido sobre cuatrocientas nubes). Con las del agua y las que no llegan, tapa menos, nunca
  más. Siempre la misma para la misma térmica, y la que no la lleva es una térmica azul.

**Medido**, con la misma mesa (calor 1, suelo llano, base a 1375 m). Lo que tapa en planta (8 km cada 40 m) y la parte del
plano que está dentro de una nube a cada altura sobre la base (4 km cada 20 m), con dos semillas:

| | en planta | 50 m | 150 m | 325 m | 600 m | 900 m | 1200 m |
|---|---|---|---|---|---|---|---|
| antes (H243), con cualquier parte | 97 % | 43-46 % | 86-89 % | 95-96 % | 84-88 % | 47-55 % | 8-11 % |
| CAVOK o NSC con la base a 1375 m (por debajo de los 1500 que callan), NCD, SKC o CLR | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % |
| FEW (1/8 en planta) | 9-15 % | 4-5 % | 7-16 % | 8-21 % | 4-15 % | 0-6 % | 0 % |
| SCT (3/8) | 30-34 % | 7-10 % | 14-26 % | 16-33 % | 9-23 % | 2-8 % | 0 % |
| BKN (5/8) | 48-54 % | 12-13 % | 28-33 % | 34-43 % | 21-30 % | 6-10 % | 1 % |

La franja de en medio puede salir por encima de lo de planta en alguna semilla porque se cuenta en un cuadrado más pequeño.
El BKN se queda por debajo de 5/8 porque las nubes se solapan. Y con BKN la capa del parte también se pinta, como antes.

## Enmienda H246 (10-12-2026): el aire de la ladera, el viento de ladera y las brisas (#35)

Los dos últimos términos del campo de viento del #35: **el viento de ladera** («producto escalar del viento con la normal
del terreno») y **la brisa**, anabática de día y catabática de noche. Los dos salen del relieve que ya había
(`sampleHeight`), en `flight/ladera.ts`, y se suman a la racha en `game.ts` justo detrás de la térmica, antes de
`ponerRacha`, sin reordenar nada: la vertical a `subeElAireAhora` y la horizontal de la brisa a `rachaAhora`.

**El viento de ladera.** El producto escalar del #35 es la condición de contorno del flujo sobre una colina: a ras de
suelo el aire va paralelo al suelo, así que sube `w = U·∇h`. Cómo se apaga hacia arriba lo da la región exterior, no
viscosa, de la teoría lineal (Jackson y Hunt, *QJRMS* 101, 1975; Smith, *Tellus* 32, 1980, con `N = 0`): el
desplazamiento de las líneas de corriente es la continuación armónica hacia arriba del relieve, cada ondulación de número
de onda `k` se apaga como `e^{−|k|z}`, y a la altura `z` el aire ve el relieve alisado con el núcleo de Poisson
`K = z/(2π(r² + z²)^{3/2})`. Se integra por anillos —siete, de radio que se dobla hasta cuarenta alturas, ocho rumbos
cada uno, con el peso del núcleo en cada tramo—, cincuenta y seis cotas. Contra la solución analítica de la cresta de
Agnesi (300 m de alto, un kilómetro de semianchura, diez metros por segundo de cara): 1,85 contra 1,87 m/s a 20 m del
suelo, 1,61 contra 1,60 a 100 m, 1,10 contra 1,10 a 300 m y 0,48 contra 0,48 a un kilómetro. Sube por barlovento, baja
por sotavento, lo más fuerte está delante de la cresta y se aleja hacia barlovento al subir, a `(a + z)/√3`, y se apaga
como `(a/(a + z))²`: a una semianchura por encima, la cuarta parte. Es la ascendencia de ladera que cuentan los manuales
de vuelo a vela —delante de la ladera, no encima— y la bajada a sotavento. El *Glider Flying Handbook* de la FAA
(FAA-H-8083-13A) no se pudo leer en esta tanda: faa.gov devolvió 403 a la herramienta de lectura, y sus cifras no se
citan.

**No se recorre más terreno del que hace falta**: la pendiente alisada se recalcula cuando el avión se ha movido un
cuarto de la escala a la que se alisa (diez metros como poco) o la altura un sexto. A setenta metros por segundo y
trescientos de altura es una vez por segundo; en la corta final, a treinta metros, unas siete.

**Lo que no entra, y por qué no aparece a medias.** *Las ondas de montaña*: con el aire estable los montes anchos levantan
ondas que suben y se propagan a sotavento (Smith 1980 con `N > 0`); la cuenta se hace con `N = 0`, el flujo potencial, que
no las tiene, y lo que se suma es solo la parte que se apaga con la altura. *La separación y los rotores*: con pendiente
fuerte el flujo se despega a sotavento (Wood, *BLM* 76, 1995, lo pone en función de la anchura del monte y de su
rugosidad; lo resume Vosper, *QJRMS* 132, 2006) y la teoría lineal deja de valer; por eso la pendiente alisada se recorta
en 0,3 (Britter, Hunt y Richards, *QJRMS* 107, 1981, midieron el régimen lineal en una colina de 0,26): ni la bajada de
acantilado que daría la cuenta lineal ni el remolino que la sustituye. Con veinte nudos, el tope son tres metros por
segundo. *El bloqueo bajo la inversión del alisio*, que desvía buena parte del aire por los lados de las islas altas en
vez de subirlo: el juego no tiene inversión ni viento por capas, y la ladera sube con el mismo viento que el juego sopla
a esa altura. *La aceleración en la cresta*, la componente horizontal de la perturbación: solo se suma la vertical.
*El agua*: la cota que ve el aire es la lámina, no el fondo hundido de la orilla, que si no sería un escalón en cada
costa. *En tierra*, nada.

**Las brisas de ladera.** La forma es la de Prandtl (1942), `u ∝ e^{−n/λ}·sen(n/λ)`, nula en el suelo, máxima a `πλ/4` y
nula a `πλ`, a lo largo de la ladera. Las cifras, las de Zardi y Whiteman («Diurnal mountain wind systems», *Mountain
Weather Research and Forecasting*, Springer, 2013, sección 2.2, adaptadas de Whiteman, *Mountain Meteorology*, 2000):
la de subida, de 1 a 5 m/s con el máximo a 10–50 m del suelo y una capa de 20 a 200 m; la de bajada, de 1 a 4 m/s con
el máximo a 1–15 m y una capa de 3 a 100 m. Se toma el centro de cada horquilla: 3 m/s a 30 m de día (capa de 120 m) y
2,5 m/s a 8 m de noche (capa de 32 m), por el calor del suelo (`calorDelSuelo`) y por el frío de la noche
(`frioDelSuelo`, la otra mitad del mismo reloj, con la nubosidad que devuelve el calor). En una ladera de diez grados, la
subida de la tarde es de medio metro por segundo en vertical. **Y se callan cuando el parte manda**: «background flows
with strengths of only 2–3 m s⁻¹ can have far reaching effects on the structure of the downslope flows and even their
existence» (2.2.5.3): enteras con menos de un metro por segundo, nada desde tres. Por debajo de una pendiente de 0,02 no
hay brisa, entera desde 0,05: es una rampa de costura, no de libro.

**La brisa a lo largo del valle no está.** La mueve la diferencia de presión entre el aire del valle y el de la llanura
de al lado (2.3: de 3 a 10 m/s en el centro del valle), y para eso hay que saber qué es un valle, hacia dónde se abre y
cuánto aire cabe: no sale de mirar la pendiente bajo el avión. Queda escrita la de ladera.

**El modo 7 mira lo que miraba**, el viento del parte con el reventón (`mirarLaCortante`). La caja de verdad ve todo el
aire, pero lo que pone esto no llega a su umbral: el F de la caja es `ẇx/g − w/V`, y la bajada de ladera, recortada, es
como mucho tres décimas del viento; a la velocidad de aproximación de un reactor (setenta metros por segundo) haría
falta un viento de más de cincuenta y cinco nudos para llegar a 0,13 con ella sola.

**Dónde se nota, medido en el juego** (`scripts/ver-ladera.mjs`, la sonda `laderaEn` con el relieve y el viento del avión;
el alisio de un día normal, del 030 a veinte nudos, 10,3 m/s, a las dos de la tarde). **En las finales, poco**: en la de
La Palma por la 36, +0,39 m/s a un kilómetro del umbral (99 m sobre el suelo) y +0,31 a dos; en la de El Hierro por la 34,
+0,11 como mucho; en la de Los Rodeos por la 12, de +0,27 a +0,37 m/s entre dos y cinco kilómetros, que es el alisio
subiendo por la ladera del norte hacia el campo; y en la de Tenerife Sur por la 07, a sotavento de la isla, de −0,28 a
−0,36. **En el monte, mucho**: en un cuadro de 48 km alrededor de cada campo, a 150 m del suelo, la ladera pasa de un
metro por segundo en el 17 % de los puntos de La Palma, el 13 % de Los Rodeos y el 6 % de El Hierro, y llega al tope de
tres metros por segundo en las caras de barlovento y a −3 en las de sotavento; a mil metros del suelo quedan dos.
**Junto a las cumbres**, a dos, cuatro y seis kilómetros de la más alta de cada cuadro, por la línea del viento: en el
Roque de los Muchachos, de cara al alisio, +2,7, +1,9 y +2,3 m/s a 300 m del suelo y de +1,3 a +1,7 a mil; de espaldas, de
−0,6 a −1,7. En la cumbre de El Hierro, +2,7 a dos kilómetros por barlovento y −3,0 por sotavento, que a seis, ya en la costa, se quedan en
dos décimas. En las cumbres de Las Cañadas, en el borde del cuadro de Tenerife Sur, +2,7 a cuatro y seis kilómetros por
barlovento y hasta −1,8 por sotavento; la que el cuadro de Los Rodeos alcanza, a 2441 m, de +0,6 a +1,8. **En
Paraguay**, con el norte a diez nudos: la Cordillera de los Altos da +1,2 y −1,1 m/s a 150 m del suelo en sus faldas, y
nada de más de un metro por segundo a 300; en Yvytu Rape y en Asunción, menos de medio metro en todo el cuadro, y en
sus finales, menos de dos décimas. Donde no hay monte, no hay ladera.

**En vuelo, con el banco del vuelo entero** (`verificar-vuelo-entero.mjs`, que ahora cuenta lo que sube la ladera cada
medio segundo en el aire): La Palma con el alisio a quince nudos, la avioneta, 67 de 67 comprobaciones; 754 muestras en
el aire, ninguna de más de medio metro por segundo, lo más fuerte +0,49 m/s en la final a 119 m del suelo y −0,31 a 49 m;
la brisa, cero, porque con ese viento no la hay. El circuito de La Palma va por la costa y el mar, lejos de la cumbre: el
avión no se encuentra en el circuito nada que no se encontraría allí.

**Las pruebas** (`ladera.test.ts`): la cresta de Agnesi contra su solución analítica a cuatro alturas y seis distancias;
barlovento sube, sotavento baja y encima de la cresta nada; el máximo se apaga como `(a/(a + z))²` y se aleja hacia
barlovento; sin relieve, sin viento o con el viento a lo largo de la cresta, cero; el recorte de la pendiente; lo que
cuesta (menos de una cota por fotograma a trescientos metros); en tierra, nada; la avioneta compensada que vuela un
minuto a lo largo de la cresta a doscientos metros del suelo gana 0,92 m/s de altura de energía por barlovento y pierde
1,20 por sotavento respecto al aire quieto; y la brisa, que sube de día y baja de noche con la fuerza y la altura de su
chorro, nada en el suelo ni encima de su capa, y se calla con tres metros por segundo de parte o en el llano.

**Lo que no se pudo comprobar en esta tanda.** El banco de siempre en Los Rodeos (`verificar-vuelo-entero.mjs
tenerife-norte guyrami 3 jaz-20`) esperó su sitio en la máquina treinta y siete minutos y se paró a los diecisiete segundos
de empezar, al llegar el tope de la tanda: no voló. Con el tiempo de casa —tres nudos del norte— la ladera es de décimas y
la brisa, con calma, de unas décimas también: no se espera que mueva su recuento, pero no está medido. Tampoco el vitest
entero.

**La costura entre el mapa fino y el de fuera inventaba ladera, y ya no.** El relieve sale de dos mapas: el fino de casa y,
pasado su borde, el de fuera —el fino de un vecino o el del horizonte, de trescientos metros por muestra—, y al cruzar el
borde el suelo salta. Medido con `scripts/ver-costura.mjs` a lo largo de toda la costura de siete campos, **solo sobre
tierra** y con la cota que ve el término (el agua como lámina), el salto más grande en cuatro metros es de 141,5 m en La
Palma, 139,4 en Los Rodeos, 49,3 en El Hierro, 37 en Tenerife Sur, 35,9 en Asunción, 29,2 en Yvytu Rape y 2 en la
Cordillera. Para el aire eso es un acantilado: con el viento de través a veinte nudos, sobre la costura de La Palma la
ladera daba −2,94 m/s a 150 m y −2,67 a 300 con el suelo saltando 47 y 59 m, cuando a un kilómetro por dentro y por fuera,
por el mismo monte, daba +2,43 y +1,29, y +2,09 y +0,50; en Asunción, −2,81 a 40 m sobre un salto de 35 m, con +0,20 y
−0,27 a cada lado. En una raya de control a tres kilómetros por dentro, sin costura, el monte se aparta así de sus vecinos
a un kilómetro como mucho 2,15 y 1,09 m/s en La Palma y 1,01 en Asunción: la diferencia era la costura. **El arreglo**,
en el término y sin tocar el dibujo: `cotaSinCostura` funde los dos mapas en la franja de dos kilómetros por dentro del
borde (con un paso suave, de la fina a la de fuera, que en el borde es la misma que hay al otro lado), y el terreno da
para eso dos lecturas nuevas, `mitadDelMapaFino` y `cotaDeFuera`, que no cambian lo que se pisa ni lo que se dibuja. Un
escalón de cien metros queda repartido en una pendiente de 0,075 como mucho: la prueba lo pone con un llano a 500 m
dentro y 600 fuera, donde la cota de antes daba más de 2 m/s a 150 m sobre la costura y la fundida menos de 0,8.

**Medido otra vez con el arreglo**, la misma costura y el mismo viento: el suelo que ve el aire salta como mucho 4,3 m en
cuatro metros (Los Rodeos), y en los demás campos de 0,1 a 4 m. En Asunción, donde a 40 m daba −2,81, ahora da +0,10 entre
−0,29 y −0,26 a cada lado; en Yvytu Rape, de −1,92 a −0,56; en Tenerife Sur la costura se aparta de sus vecinos menos que
la raya de control a las tres alturas. En La Palma y El Hierro el banco
sigue marcando la costura —en La Palma, −2,46 m/s a 150 m entre +3,09 y +1,59 a cada lado—, pero ahí ya no hay escalón
debajo (2,4 m) y el perfil lo explica: el borde oeste del mapa fino de La Palma cae sobre la ladera de poniente de una
cresta de verdad, que sube de 1078 m a 1775 en kilómetro y medio y vuelve a bajar a 842; con el viento hacia el oeste,
el aire baja por esa cara y sube por la otra, y la comparación con un kilómetro a cada lado cruza la cresta. Es el
monte, no la costura: el bruto y el que ve el aire van a la par a lo largo del perfil, a menos de sesenta metros.

**El escalón también está en el suelo dibujado**: lo que se pisa es lo que se dibuja, y el salto en bruto es el mismo que
el del aire en los siete campos. Es un cantil en la costura, que queda apuntado para otro encargo: el más alto, de 141,5 m,
en La Palma, en (−6200, −8000) del mundo a 949 m; el de Los Rodeos, de 139,4 m, en (−7100, 9000) a 1250 m; el de El
Hierro, de 49,3 m, en (−8000, 6400) a 1160 m; el de Tenerife Sur, de 37 m, en (−8000, −1800) a 251 m; el de Asunción,
de 35,9 m, en (11000, 7000) a 158 m; y el de Yvytu Rape, de 29,2 m, en (−6000, 2000) a 213 m.

**Y lo cerró el suelo (H247).** El mapa fino se funde con el de fuera en los dos kilómetros junto a su borde, en lo que
se pisa y en lo que se dibuja (`Terrain.fundirElBorde`, enmienda H247 del ADR 0022), y con eso `cotaSinCostura`,
`cotaDeFuera` y `mitadDelMapaFino` sobran y se quitan: la ladera lee el suelo tal cual.

## Enmienda H250 (11-12-2026): la base del cúmulo, plana entera

En las fotos del banco de térmicas de la ronda de cierre de la tanda 117, desde 450 m por debajo de la base, los cúmulos
salían como montones de bolas sueltas con el fondo redondo. La forma ya se cortaba por la base plana (el sombreador
aplasta contra ella lo que queda por debajo, y `distanciaAlCumulo` hace lo mismo), pero solo se aplastaba lo que llegaba:
la bola del centro acababa siete centésimas del grosor por encima de la base, y de las de alrededor, cuya altura se
sorteaba entre 0,25 y 0,45 del grosor con 0,32 de semieje, la mitad no bajaba hasta ella. Un cúmulo tiene la base plana
de punta a punta, porque es la altura a la que condensa el aire que sube y es la misma debajo de toda la nube, y es lo
primero que se aprende a leer de él.

**Lo que cambia**, solo en lo vertical de `bolasDelCumulo`: la del centro va a media altura del grosor con 0,53 de
semieje, de modo que su cima sigue en 1,03 veces el grosor (`CIMA` no cambia), y las de alrededor se sortean entre 0,2 y
0,3 del grosor con el mismo semieje. Todas bajan por debajo de la base y quedan aplastadas contra ella. Lo horizontal
—dónde va cada bola y su ancho— no se toca, así que lo que tapa en planta (`PLANTA_POR_ANCHO2`, `DIAMETRO_POR_ANCHO` y la
mesa de arriba en su primera columna) sigue igual. Una prueba lo fija: en doscientas térmicas de todos los tamaños, cada
bola baja de la base, y justo encima de la base se está dentro de la nube debajo de cada una.

**Lo que se mueve en la mesa** es la parte del plano dentro de una nube a cada altura sobre la base. Medido con la misma
cuenta para las dos formas, en un cuadrado de 4 km cada 20 m, calor 1, suelo llano, base a 1375 m, semillas 7 y 13:

| | 50 m | 150 m | 325 m | 600 m | 900 m | 1200 m |
|---|---|---|---|---|---|---|
| FEW, antes | 1-4 % | 4-7 % | 5-8 % | 3-4 % | 0-1 % | 0 % |
| FEW, ahora | 4-7 % | 5-8 % | 5-7 % | 3-4 % | 0-1 % | 0 % |
| SCT, antes | 6-12 % | 14-27 % | 16-34 % | 9-25 % | 2-10 % | 0-1 % |
| SCT, ahora | 13-27 % | 16-33 % | 15-33 % | 8-20 % | 2-9 % | 0-1 % |
| BKN, antes | 12-18 % | 29-40 % | 34-49 % | 21-36 % | 6-14 % | 1 % |
| BKN, ahora | 28-40 % | 34-48 % | 32-48 % | 18-30 % | 5-13 % | 1 % |

Justo encima de la base la nube tapa ahora lo que tapa entera, que es lo que se ve desde abajo, y a media altura algo
menos, porque las bolas de alrededor quedan más bajas. La cima y lo de arriba, igual.

**Y las caras, de cerca.** En las fotos del banco del cúmulo por dentro, al acercarse a una nube desde fuera se veía un
poliedro: cada bola era un icosaedro de detalle 1, ochenta caras, y en una bola de cientos de metros cada cara sale de
doscientos. Con el detalle 3 (320 caras) en las ciento veinte nubes la silueta sale redonda, pero el banco de rendimiento,
en Tenerife Norte a las cuatro de la tarde con el cielo en BKN045, daba de 45.000 a 128.000 triángulos más y medio
milisegundo de tarjeta de media, hasta 1,25 en una postura. Así que van en dos mallas con el mismo material
(`CERCANAS`): las doce nubes más cercanas al ojo, que ya se ordenaban por distancia al recolocarlas, con el detalle 4
(quinientas caras por bola), y las demás, que se ven pequeñas, con las ochenta de siempre. Medido igual, alternando dos
veces sin el cambio y con él y con la Intel del portátil: unos treinta mil triángulos más y 0,03 ms de tarjeta por
cuadro de media en las cinco posturas, de −0,01 a +0,09, menos que lo que varían entre sí dos tiradas del mismo código.

## Enmienda H252 (11-12-2026): la térmica que se tumba con el viento, y la que nace y se apaga (#35)

Hasta aquí cada columna era vertical, estaba quieta y vivía todo el día: con veinte nudos el cúmulo seguía en la vertical
de su suelo, y el mismo cúmulo estaba en el mismo sitio de las doce a las cinco. Allen pone las columnas así y lo dice; el
*Glider Flying Handbook* de la FAA (FAA-H-8083-13A) no: «Thermal plumes also tilt in a steady wind […] If vertical shear is
strong enough, thermals can become very turbulent or become completely broken apart» (cap. 9, p. 9-7, con la fig. 9-10,
la vida de una térmica con su cúmulo en el viento), y «in Cu-filled skies, glider pilots need to search upwind of the cloud
to find a thermal. How far upwind depends on the strength of the wind, typical thermal strength on that day, and distance
below cloud base» (cap. 10, p. 10-4).

**Se tumba.** El eje de una columna que el viento dobla lo sigue el aire que sube por él: cada parcela del eje va con el
viento en horizontal y a la velocidad del eje en vertical, así que `dx/dz = U(z)/w_eje(z)`. La velocidad del eje es la
subida de Allen en `r = 0`: la media de la sección, ec. (11), por la fuerza de la térmica, por el pico de la (15),
`3·(1 − q)/(1 − q³)` con `q = r1/r2` de la (13), y por la campana de la (16) en el centro, que es uno a menos de una parte
en diez mil (`factorDelEje`). Ese factor va de 2,5 con la columna estrecha a 2,0 con la ancha, y depende de `zi·anchura` en
metros, así que el eje a una altura `z` sobre su suelo está corrido a sotavento `U·∫₀ᶻ perfil(z′)/w_eje(z′) dz′`
(`tiempoDeViento` en `flight/termicas.ts`), con `perfilDeViento`, el viento que ya vuela el modelo. Con `s = z/zi` el
tiempo de subir por el eje es `zi/(w*·fuerza)·J(s, zi·anchura)`, con `J = ∫₀ˢ ds′/(s′^⅓·(1 − 1,1·s′)·factorDelEje)`; con
`s = u³` pierde la singularidad del suelo, y se tabula en `u` y en `zi·anchura` en escala logarítmica, con interpolación
bilineal: contra la integral directa de `1/subidaDeAllen(t, 0, z)` sale a una parte en diez mil. Lo que el suelo frena el
viento por debajo de los diez metros se resta con la misma velocidad del eje, y la vida y la franja de barlovento usan el
mismo tiempo. Las tres cosas que dice el manual que pesan —el viento, la fuerza de la térmica y lo que se está por debajo de
la base— son las tres de la cuenta. Cifras con la tarde de verano (`zi` 2000 m, `w*` 2,53 m/s) y la térmica media:

| altura | sube por el eje en | velocidad del eje | corrido con 10 kt | con 20 kt |
|---|---|---|---|---|
| 500 m (un cuarto de la capa) | 3,8 min | 2,57 m/s (2,23 veces la media) | 1,17 km | 2,34 km |
| 1000 m (media capa) | 7,4 min | 1,96 m/s (2,17) | 2,29 km | 4,57 km |
| 1240 m (la base de un `FEW045` en el llano) | 9,8 min | 1,48 m/s (2,15) | 3,01 km | 6,02 km |

Con veinte nudos la pendiente es `U/w_eje`, cuatro a uno a un cuarto de la capa y cinco a uno a media capa. Hasta la
primera vuelta de esta enmienda se tumbaba con la media de la sección, y salía entre dos y tres veces más tumbada —trece
kilómetros y medio a la base con 20 kt—: era el error, y la prueba de la cuenta, con la velocidad del eje, falla con ella.
El manual dice que el viento fuerte rompe las térmicas y las deja «difficult or impossible to work at all» (p. 10-4), pero
no da la cifra a la que pasa, y no se inventa un umbral: la columna se tumba, y quien vira dentro sube más despacio que su
eje y se sale por sotavento. **Lo que no:** la subida de Allen se hace cero a 0,91 de la capa y el tiempo de llegar ahí es
infinito (la integral diverge como un logaritmo); una burbuja de verdad no se para —se pasa y entra en la inversión— pero
el modelo no dice cómo, así que de ocho décimas arriba el eje sigue recto (`SE_TUMBA_HASTA`, donde la media aún es un
cuarto de la del máximo). Y la altura es la de sobre el suelo de debajo, la `z` de Allen, como hasta ahora: sobre el
monte, el avión y la nube la miden desde suelos distintos.

**El cúmulo va encima de lo alto de su columna corrida**: el eje a la altura de la base. Con 20 kt, el de una térmica media
del llano está a seis kilómetros a sotavento de su suelo. Cuánto se está dentro sale de las mismas bolas puestas ahí, así
que funde a blanco donde se ve. **Las aves** giran en la columna corrida a su altura, cada una a la suya.

**Nace, vive y se apaga.** Romps, Öktem, Endo y Vogelmann (*On the lifecycle of a shallow cumulus cloud: Is it a bubble or
plume, active or forced?*, *J. Atmos. Sci.* 78, 2021) siguieron ciento cincuenta y ocho cúmulos de doce días en Oklahoma
con cámaras estereoscópicas cada veinte segundos: la mediana de su vida es **15 ± 2 minutos**, y el radio de su base crece
y mengua **como un seno de medio periodo, sin meseta** (percentiles 25, 50 y 75 del radio normalizado, 0,34, 0,68 y 0,90,
contra 0,38, 0,71 y 0,92 del seno): más burbuja que penacho. El manual de la FAA da las fases sin minutos —«the Cu forms,
matures, and dissipates», p. 10-2— y las «house thermals», las que salen una y otra vez del mismo sitio cuando el sol lo
vuelve a calentar (p. 10-3). Así que cada sitio tiene su fase, de cero a uno, que sale de la casilla y la semilla, y con la
hora del juego —la del vuelo más lo que se lleva volando— está en `sen(π·frac(t/15 min + fase))` de su vida; acabada una,
en el mismo sitio nace la siguiente. **Sin azar que cambie con el reloj**: la misma hora del mismo vuelo da las mismas
térmicas en el mismo estado. La vida sube por la columna: el aire de cada altura salió del suelo hace lo que tardó en
subir, y es de ese rato. Lo que sube el aire a esa altura va por esa vida, el cúmulo crece y se deshace con la de la base
—las bolas, a su tamaño de ahora contra la base plana, recolocadas cada segundo de la hora del juego—, y meterse en uno que
se deshace funde a blanco lo que le queda. **Las aves**, solo en las que suben: el corro está mientras el eje de su térmica,
a media altura del corro, sube al menos lo que suben ellas (`trepa`). Ninguna nace en el mar ni de noche, como antes: lo
que se mueve es la columna, no el suelo del que sale.

Una consecuencia, dicha: la `w̄` de Lenschow que Allen usa es la de las térmicas que se cruzaban, y aquí es la de una
térmica en su mejor momento; de media sobre su vida sube `2/π` de eso. Sin viento la columna es recta, y sin reloj —las
pruebas de antes— todas están en su mejor momento: lo de antes, igual.

**Lo que cuesta.** Con viento, la térmica de un punto puede salir de un suelo lejano contra el viento, y no vale mirar el
cuadrado de tres por tres casillas de antes: se miran las casillas de **la franja de barlovento**, entre lo que lleva el
viento a la térmica que menos puede tardar —cada factor de la cuenta en su extremo: la más fuerte, la de capa más baja y la
más estrecha— y a la que más —la más floja, la de capa más alta y la más ancha—, así que no se queda fuera ninguna, y no la
caja entera. Las nubes que pueden tocar un punto se guardan por cuadros de 250 m, los dos últimos —el del ojo y el
del avión—, porque no se mueven; lo que cambia con la hora es su tamaño, y las ciento veinte puestas se vuelven a poner a
su tamaño cada segundo de la hora del juego. Medido en Node en la primera vuelta, antes de quitar lo que señaló el
perfil de más abajo, a lo largo de un camino como el del avión, con 20 kt y reloj contra sin viento ni reloj: `vertical`
de 0,5-0,9 a 9 µs por llamada, las dos de `cuantoDentro` de un fotograma de 7 a 9-12 µs, recolocar al cambiar de casilla
de 0,8-0,9 a 1,4-1,8 ms, y el segundo de la hora, 0,36-0,44 ms una vez por segundo.

En el navegador, con la Intel del portátil y Tenerife Norte con `25020KT SCT045 27/16`, las dos primeras parejas de
`verificar-rendimiento` daban el aire y el crucero a ×4 de dos a cuatro milisegundos y medio más lentos después. **Se
perfiló** (CDP `Profiler`, muestras cada 200 µs, crucero y aire a ×4, seis segundos cada uno) en tres árboles: antes
(`c484ac3b`), después y después con las térmicas sin viento, que pone las mismas nubes que antes; dos vueltas
alternadas. Lo que dice el perfil:

- **La diferencia no está en el código de las térmicas.** Lo que pasa en `termicas.ts`, `cumulos.ts` y las bandadas, en
  tiempo propio, va de 0,25 a 0,31 ms por cuadro antes y de 0,31 a 0,50 después: una o dos décimas de milisegundo a ×4.
- **Lo que cambia es el tiempo nativo sin pila de JS, `(program)`**, que va de 6 a 25 ms por cuadro entre tiradas del
  **mismo** árbol: el crucero de antes dio medianas de 21,8 y 21,1 ms; el de después, 17,0 y 24,0; el de las mismas
  nubes, 17,8 y 28,3. El aire, 28,0 y 21,5 antes, 14,3 y 24,7 después. Con la máquina cargada por otras sesiones, lo
  que se mide de una tirada a otra es eso, y en esa medida las dos primeras parejas salieron las dos del mismo lado.
- Con las mismas nubes, lo mismo: no son las nubes que se ven (120 contra 117 cúmulos puestos, los mismos dibujos).

Lo que el perfil sí señalaba de este código se quitó en la raíz: en crucero, por encima de lo que sube la térmica de capa
más alta, ya no se busca la más cercana (era la franja entera cada paso, para nada, y en el perfil del árbol final
`enLaFranja` y `cercana` ya no salen en crucero); la franja del avión se guarda mientras no se mueve doscientos metros ni
veinticinco de alto; el sitio de cada corro se cuenta una vez por fotograma y no dos, y la columna cuenta el tiempo de
subir una vez para el eje y la vida. Después de medir, y con las mismas cifras, la campana del eje se cuenta una vez por
fila y no con una potencia en cada paso. Lo que queda de las térmicas, las nubes y las aves en el perfil del árbol final,
0,35 ms por cuadro en crucero y 0,46 en el aire a ×4, está dentro de lo que va de una tirada a otra. Vuelto a medir el
árbol final (`8ecbfd29`) con dos parejas alternadas (después y antes, antes y después), medianas a ×4 antes → después: puesto 20,1 → 21,7 y
24,7 → 24,7; aire 31,8 → 25,5 y 27,9 → 25,9; crucero 22,1 → 24,7 y 20,2 → 20,0; la bandada 21,0 → 24,8 y 26,8 → 16,1 ms.
Sin dirección, y todo dentro de lo exigido.

**Lo que no entra**, apuntado en el #35: la térmica que se junta con la de al lado, las calles de nubes, la brisa a lo largo
del valle, las ondas de montaña y los rotores.

## Enmienda H253 (13-12-2026): las ondas de montaña (#35)

Lo que la enmienda H246 dejó fuera por hacer la cuenta con `N = 0`: con el aire estable y un monte ancho frente a `U/N`,
el aire no se queda quieto a sotavento, sino que sube y baja en una onda que se levanta muy por encima de la cima. Hasta
aquí, a tres mil metros a sotavento del Teide con veinte nudos, el aire estaba quieto. Va en `flight/ondas.ts`, y se suma
a `subeElAireAhora` en `game.ts` detrás de la ladera.

**La cuenta.** La teoría lineal del flujo estratificado sobre el relieve en tres dimensiones, por la transformada de
Fourier del relieve (Smith, «Linear theory of stratified hydrostatic flow past an isolated mountain», *Tellus* 32, 1980;
su forma no hidrostática, con la misma relación de dispersión, en Smith y Barstad, *J. Atmos. Sci.* 61, 2004): cada
ondulación `(k, l)` del suelo desplaza las líneas de corriente como `η̂ = ĥ·e^{i·m·z}`, con `m² = K²·(N²/σ² − 1)`,
`K² = k² + l²` y `σ = U·k + V·l`. Donde `N² > σ²`, `m` es real, con el signo de `σ` —la energía sube—, y la onda no se
apaga; donde no, decae, y con `N = 0` decae como `e^{−K·z}`, el flujo potencial de la ladera. Lo que sube el aire es
`ŵ = i·σ·η̂`. Comprobado contra la solución de Queney (*BAMS* 29, 1948; la resume Smith, *Adv. Geophys.* 21, 1979) para la
cresta de campana hidrostática de 500 m de alto y 10 km de semianchura, con 10 m/s y `N` = 0,01: lo peor, 0,017 m/s sobre
una amplitud de 0,5 a tres cuartos de onda, y la bajada más fuerte que pasa de `a/√3` a sotavento junto al suelo, a
encima de la cresta a un cuarto de onda —con `U·h₀/a`, medio metro por segundo— y a barlovento a media onda: **la onda se
tumba hacia barlovento al subir**, como dicen el *Glider Flying Handbook* (FAA-H-8083-13A, cap. 9: «mountain wave lift
sometimes tilts upwind with height») y el *Aviation Weather Handbook* (FAA-H-8083-28, 16.2.3). Con la relación entera, la
del juego, lo peor es 0,066: la diferencia es la dispersión no hidrostática, que con `N·a/U` = 10 es pequeña.

**La `N`, de la atmósfera del juego** (`frecuenciaDeFlotabilidad` en `flight/atmosphere.ts`): `N² = (g/T)·(g/c_p − Γ)`,
con `c_p` = 3,5·R = 1004,7 J/(kg·K) y el adiabático seco en 9,76 K/km. Con la atmósfera tipo a tres mil metros,
`T` = 268,65 K y `Γ` = 6,5 K/km: `N² = 0,0365 × 0,00326 = 1,19·10⁻⁴ s⁻²`, **`N` = 0,0109 s⁻¹** (0,0105 al nivel del mar).
Con el parte del banco, 27 °C en Los Rodeos, el gradiente del día del juego sube a 8,05 K/km y `N` baja a 0,0077: con veinte
nudos, `U/N` = 1,3 km y la onda vertical mide `2π·U/N` = 8,4 km. Con un gradiente adiabático o mayor, cero: el manual lo
dice así, «a sounding showing a DALR, or nearly so, near the mountaintop would not likely produce lee waves even with
adequate winds». La `N` del juego es la del aire del día a tres mil metros, la altura de las cumbres de Canarias y del
crucero de la avioneta; entre el suelo y nueve kilómetros cambia un 12 %, por la temperatura.

**Las cifras de vuelo**, del *Glider Flying Handbook*, cap. 9 (p. 9-16 a 9-18) y 10 (p. 10-17 y 10-20), que esta vez sí
se pudo bajar: hace falta viento de 15 a 20 nudos a la altura de la cima, a menos de unos 30° de la perpendicular, y aire
estable; las longitudes de onda van de 2 a 20 millas; en la onda el variómetro puede ir «pegged at 1,000 fpm» (5 m/s) y
la bajada del lado malo es de «2,000 fpm or more» (10 m/s). El monte que la levanta tiene que ser ancho frente a `U/N`
—un kilómetro con veinte nudos—: el Teide y Las Cañadas, de diez a quince kilómetros de semianchura, lo son de sobra.

**Sin contar dos veces la ladera.** Se suma solo la diferencia entre la solución con la `N` del día y la de `N = 0` en la
misma rejilla gruesa; la ladera sigue con su alisado fino bajo el avión, sin tocarla. Con `N = 0` la diferencia es cero
idéntico, y las pruebas de la ladera, la cresta de Agnesi incluida, pasan sin tocarlas. A ras del agua las dos cuentas
dan `U·∇h` y la diferencia también es cero.

**El monte que levanta la onda, y la capa que lo rodea.** La cuenta lineal pide `N·h/U` pequeño, y con el Teide y
veinte nudos es de dos a cuatro. Hecha tal cual, en el banco con el alisio a 3179 m, kilómetro y medio por encima de la
ladera de barlovento del Teide, la onda restaba de 1,3 a 2,4 m/s a una ladera que subía de 0,9 a 1,5: el aire bajaba
donde todo piloto de vuelo a vela encuentra la ascendencia; y en la prueba, en un monte de dos kilómetros a seis de la
cima y a cien metros del suelo, la ladera subía 1,6 m/s y la suma bajaba 0,5. Con el monte así de alto frente a `U/N`
el aire de abajo no tiene fuerza para subirlo: se frena y lo rodea, y solo pasa por encima el de la capa de arriba,
`U/N` por debajo de la cumbre —la línea de corriente que divide, de Sheppard (*QJRMS* 82, 1956)—. Es lo que hacen los
modelos de tiempo con el relieve que no ven (Lott y Miller, *QJRMS* 123, 1997): la onda la levanta solo **lo que asoma
por encima de esa base**, y su altura se cuenta desde ella. La base de cada sitio es la cumbre más alta en quince
kilómetros alrededor menos `U/N`, suavizada dos veces con una media de 7,5 km para que no haga escalones; con un monte
más bajo que `U/N` es cero y la cuenta es la de Smith tal cual (la cresta de Queney no la nota). Esto no es el bloqueo:
del bloqueo es solo la base de arriba. Y además, **pegado al suelo, la ladera**: la onda se suma entera a partir de `U/N`
sobre el suelo de debajo y se funde a cero hacia él, con un paso suave. El manual separa las dos cosas así: «Slope
soaring occurs on the upwind side of a ridge or mountain, while mountain wave soaring occurs on the downwind side». Por
encima de las cumbres, y a sotavento a la altura del crucero, la onda va entera.

**Lo que cuesta.** Una vez por escenario, por viento y por sitio: el relieve sobre el agua en una rejilla de 128 × 128
nudos a 1,5 km —192 km de lado, centrada en el avión—, con el borde fundido a cero en su octavo de fuera para que la FFT no
meta por un lado la isla del otro; su FFT; y por cada nivel, cada 300 m hasta 12 km, una FFT inversa. Los campos son
reales, así que cada inversa da dos niveles. Se reparte en trozos de dos niveles por fotograma, 21 en total, y el campo
nuevo sustituye al viejo cuando está entero; mientras, sigue el viejo. Se rehace cuando el viento cambia más de un metro
y medio por segundo, la `N` más de un 10 % o el avión se aleja más de un cuarto de la rejilla de su centro. En Node, con
la base de la capa incluida, la cuenta entera tarda unos 24 ms: el primer trozo, el del relieve, sus dos filtros y su
FFT, 3,4 ms, y los otros veinte, de 1,0 a 1,4 ms. La primera vez, con el código sin compilar, 68 ms, con un primer trozo
de 28. En cada fotograma, una interpolación de ocho números. Los 2,7 MB del campo van en un `Float32Array`.

**Medido en el juego**, con la Intel del portátil (`scripts/ver-ondas.mjs`, Tenerife Norte, `27/16`, veinte nudos, `N` del
día a 3000 m = 0,00775 s⁻¹). El Teide del juego tiene 3693 m, a 29,4 km al oeste y 23,4 al sur del campo. Con la onda
calculada por la sonda para dos vientos con la misma fuerza y el mismo aire, lo más fuerte a sotavento, de la cima a 40 km:
con el del parte, `250/20`, a 3000 m sube 1,46 m/s a 7 km y baja 0,59 a 12; a 4000 m, 2,27 a 6 km y 1,39 a 11. Con el
alisio del nordeste, `030/20`, a 3000 m sube 1,58 m/s a 7 km y baja 0,57 a 28; a 4000 m, 2,94 a 6 km y baja 1,54 a 2 km
de la cima. Se vuela con el alisio, que es el que más la levanta y el viento de un día normal en Canarias. La cuenta de
la sonda, de una vez y en el navegador, de 27 a 50 ms; la del juego, repartida en sus 21 trozos, 36 ms.

**La avioneta volándola**, con el motor en marcha, el piloto automático a 4000 m y el reloj a ×8, por la línea del alisio
que pasa por la cima, de la cima a 40 km a sotavento (rumbo 210°): 407 muestras, todas con el campo listo. Lo que suma la
onda, por tramos de cinco kilómetros: de 0 a 5, de −1,69 a +2,00 m/s; **de 5 a 10, de −0,94 a +2,89**, con lo más fuerte a
6 km de la cima; de 10 a 15, de −0,95 a +0,76; y de ahí a 40 km, ondas de ±0,3 a ±0,6 que se van apagando (de −0,12 a
+0,18 entre 35 y 40). La ladera, en los mismos tramos, solo baja: de −1,74 a −0,02. El avión, con el automático guardando
la altura, sube 1,19 m/s de media entre 5 y 10 km y baja 0,87 entre 10 y 15. Son cifras de manual: en la onda el
variómetro llega a 5 m/s y la bajada del lado malo a 10, con montes y vientos que pueden ser mayores que estos.

**Y el vuelo entero**, `verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20` con la tarjeta de verdad: 71 de 71
comprobaciones, 4 sin medir por no darse en ese vuelo (ninguna historia contada, nadie en la pista al llegar a la raya,
nadie te paró al arrancar, nadie se fue al aire por la toma larga). Antes, en el árbol de la tanda 119: 72 de 72 y 3 sin
medir; la que pasa a sin medir es «esperando en la roja por alguien», porque esta vez nadie ocupaba la pista al llegar a
la raya, que es cosa del tráfico de cada tirada. La ladera del vuelo, con el parte a 6,2 m/s: lo más fuerte, +0,9 y
−0,2 m/s antes y después.

**Lo que cuesta, en el navegador.** `verificar-rendimiento.mjs tenerife-norte` con `OGA_GPU=1` y el parte
`25020KT SCT045 27/16`, medianas a ×4 antes → después: puesto 10,0 → 10,0 ms, aire 10,6 → 11,0, crucero 10,4 → 10,3 y la
bandada 12,0 → 12,3; p95 a ×4: 12,9 → 11,6, 12,2 → 12,5, 14,3 → 15,0 y 16,0 → 15,7. Dentro de lo que va de una tirada a
otra. Ojo con lo que eso mide: el banco espera unos segundos en cada sitio antes de medir, y la cuenta se reparte en los
21 primeros fotogramas en el aire, así que la ventana medida es la del campo ya hecho; lo de los trozos se midió aparte,
arriba.

**Lo que no está**, y queda apuntado en el #35: **los rotores** y la separación bajo las crestas de la onda, y **las nubes
lenticulares**, que van detrás, en otro encargo; **las ondas atrapadas** bajo la inversión del alisio, porque el juego no
tiene la atmósfera por capas y con `N` y `U` iguales a todas las alturas toda onda que sube sigue subiendo; **el resto del
bloqueo**, con `N·h/U` mayor que uno: el aire que se frena delante de las islas altas y las rodea por los lados (de él
solo está la base de la capa de arriba, y la ladera sigue subiendo con el viento entero por debajo de ella); **la amplitud que crece con la
altura** por la densidad (FAA-H-8083-28, 16.2.3), porque la cuenta es de Boussinesq; **la tropopausa**, porque la `N` es la
de la troposfera hasta arriba; y **frases** para la onda, ninguna nueva.

## Enmienda H254 (13-12-2026): las nubes lenticulares de la onda de montaña (#35)

Desde la H253 la onda solo existía como viento vertical: no se veía. El piloto de vuelo a vela la encuentra por sus
nubes, las lenticulares, quietas encima de las crestas de la onda mientras el viento pasa a través de ellas, y desde toda
Tenerife se ve la del Teide, el «sombrero». Van en `world/lenticulares.ts`; lo que piden a la onda, en `flight/ondas.ts`.

**Lo que sube la línea de corriente, `η`.** La cuenta de la H253 pasaba por `η̂ = ĥ·e^{i·m·z}` para sacar `ŵ = i·σ·η̂` y
no la guardaba. Ahora se guarda en la misma rejilla, por los mismos trozos y una vez por campo, **entera**: cuánto ha
subido sobre el nivel al que venía el aire que está a cada altura. No es la diferencia con la cuenta sin estabilidad, como
`w`, porque ninguna otra parte del juego pone una `η`; con `N = 0` se queda a cero, porque sin aire estable no hay onda
ni nube de onda. El número de onda cero, lo medio del relieve, no tiene `σ`: sube como `cos(N·z/U)`, el límite de las
ondulaciones largas a lo largo del viento (la mitad con `m = +N/U` y la otra con `−N/U`), y las demás con `σ = 0` no
suben nada. Comprobada contra la `η` de Queney para la cresta de campana, `η = h₀·a·(a·cos ℓz − x·sen ℓz)/(x² + a²)`:
lo que queda es la cresta fundida al borde de la rejilla, que pesa más en `η` que en `w` porque `η` no lleva el `σ` que
apaga lo largo; se mide y se parte por dos cada vez que la rejilla se dobla (a media onda, 62, 33 y 15 m con 256, 512 y
1024 km de lado), así que la prueba usa 512 km y queda dentro del 8 % de `h₀`. A un cuarto de onda, encima de la cresta,
la línea ni sube ni baja, y sube `h₀/2` a barlovento y baja `h₀/2` a sotavento a una semianchura: la onda tumbada. Cuesta
una FFT inversa más por cada dos niveles: en Node, la cuenta entera pasa de 22–25 ms a 39–49 ms en los mismos 21 trozos,
cada uno de 1,0 a 1,9 ms de mediana y el primero de 4 a 6. Y el campo se hace también en tierra —antes solo en vuelo—,
para que la nube se vea desde la pista. Servirá también para los rotores.

**Dónde se forma la nube.** Donde el aire que la onda sube se satura: el que sube se enfría por la adiabática seca, 9,8
K/km, y su rocío baja 1,8, así que la diferencia entre los dos se cierra a 8 K/km, **125 m de subida por grado**, la misma
cuenta de `nivelDeCondensacion`. Hay nube donde `η ≥ 125·(T − Td)` del aire de la capa: en las crestas de la onda, y no en
sus valles, donde el aire ha bajado y se ha secado.

**La humedad de arriba, y de dónde sale.** El parte da la temperatura y el rocío en el suelo: dicen cuánta agua lleva el
aire de la capa de mezcla hasta la base de los cúmulos, que ya tienen su nube, y del de encima nada; no se extrapolan. Lo
que sí dice del aire de arriba son **sus capas** (`Meteo.capas`): cada `FEW`, `SCT` o `BKN` a su base es aire que a esa
altura satura en parte del cielo. Es, además, como sale una lenticular en un parte de verdad: una capa más, y en los de
Estados Unidos con `ACSL` y su dirección en las observaciones (FAA-H-8083-28, 24.4.3.13.19.3). Cuánta humedad media tiene
la capa sale de cuánto tapa, con la relación de Sundqvist, Berge y Kristjánsson (*Mon. Wea. Rev.* 117, 1989; la resume
Tompkins, *The parametrization of cloud cover*, ECMWF, 2005), `C = 1 − √((1 − HR)/(1 − HRc))`, despejada, con `C` lo que
tapa en planta (`EN_PLANTA`) y `HRc` = 0,85, la de 700 hPa en Liu y otros (*Geosci. Model Dev.* 14, 2021, ec. 3), que la
ponen en 0,95 en el suelo, 0,85 a 700 hPa y 0,99 a 200 hPa: `FEW` da el 88 %, `SCT` el 94 % y `BKN` el 98 %. La diferencia
con el rocío, por Magnus con los coeficientes de Alduchov y Eskridge (*J. Appl. Meteor.* 35, 1996), a la temperatura del
aire del día a esa altura: a 0 °C hay que subirla 210, 110 y 40 m. La capa húmeda tiene 200 m, centrada en la base del
parte: el *Atlas Internacional de Nubes* de la OMM dice del altocúmulo lenticular que su grosor «no suele pasar de 200 m»,
aunque el orográfico puede ser mucho mayor (2.5.2.4.3). **Cuentan** todas las capas menos la de los cúmulos
(`cumulosDelParte`), que es aire de la capa de mezcla con su nube, y la `OVC`, que es el cielo tapado de la capa del parte.
**No sale ninguna** con un parte sin capas por encima —seco, o con `CAVOK` o `NSC`, que callan lo de arriba—, con solo la
capa de los cúmulos, ni con `N = 0`. Lo dicen los dos manuales de la FAA: la onda puede estar entera sin una nube, y si hay
nube depende de la humedad a cada altura (FAA-H-8083-13B, p. 9-20: «The entire mountain wave system can form in completely
dry conditions without clouds»; FAA-H-8083-28, 16.2.7 y A.2.1.1).

**El aire que llega, de referencia.** Lejos del monte la línea de corriente no ha subido: es el aire que llega, con la
humedad del parte. En la rejilla de la onda, que da la vuelta por el borde, ahí queda algo —la isla, sus vecinas y sus
imágenes, en las ondulaciones más largas, lo mismo que se ve en la prueba de Queney—: con el sombrero y cuarenta nudos, a
3666 m, el mar de alrededor del Teide salía subido de 100 a 300 m, y había una nube de casi cien kilómetros sobre el mar.
Se mide como la mediana de lo mirado, 120 km de lado alrededor del centro de la onda y casi todo mar, y se quita.

**El sombrero del Teide.** Llega con un frente o una vaguada, con viento fuerte del suroeste al oeste en altura (Bullón,
«Las lenticulares del Teide», *Tiempo y Clima* 5, 2003: «indicando la llegada de un frente para las inmediatas 24-48
horas»; AEMET, Centro de Investigación Atmosférica de Izaña, 2009: «an intense southwest atmospheric circulation at mean
levels»; Santana, 2020: «vientos intensos con algunas componentes en el sector suroeste a oeste»; el refrán, «cuando el
Teide tiene toca, recoge niña la ropa»). El 28-11-2017, día de sombrero en la prensa, el sondeo de Güímar (60018, 12 UTC,
Universidad de Wyoming) daba a la altura de la cima 250–255° a 20–22 m/s, del 77 al 83 % (a 3700 m, −0,1 °C y rocío de
−2,7: 2,6 K, 325 m de subida) y aire muy seco encima de 4000 m. Con el parte `25020KT … FEW020 FEW100 15/10`, la capa
húmeda a 3566–3766 m satura con 199 m, y salen tres: **una de 6,2 × 4,1 km a 2,7 km de la cima, por barlovento y a
3844 m, que es el sombrero**, otra de 4,3 × 1,0 km a 7,3 km por sotavento, en la primera cresta, y una tercera a 63 km. Con
los cuarenta nudos del sondeo (`25040KT`) la base de la capa que rodea el monte baja a 1760 m, todo el oeste de la isla
levanta el aire y salen treinta y dos lentes sobre el oeste y el norte de la isla, a 3900–4100 m: sin partir la mancha en
lentes, una lámina de 46 por 31 km encima de media isla. Con cuarenta nudos en el parte, además, la tarjeta del tiempo para el mundo en el banco de
rendimiento (lo medido así, medianas de 1,7 ms con los mismos 154 dibujos en todos los sitios, no vale), y por eso el banco
vuela con veinte, lo menos que pide la onda en la cima según el manual (de 15 a 20 kt, FAA-H-8083-13B, p. 9-21).

**Cómo es.** Una lente por nube (`LatheGeometry`, de perfil `(1 − r²)^¾`, un poco más plana por abajo, 1280 triángulos),
blanca y con la luz del sol como los cúmulos, y algo de la del cielo para que la panza sea gris y no negra: opaca, lisa y
con el borde nítido, «en forma de lente o de almendra, a menudo muy alargada y con el contorno bien definido» (OMM,
2.3.4.2.2). Sus ejes y su giro salen de los momentos de la mancha donde satura, en una rejilla de 1 km, así que va
alargada a lo largo de la cresta; su altura, de donde queda el aire de abajo y el de arriba de la capa después de subir; y
va quieta, porque la onda está quieta respecto al suelo («The cloud as a whole is usually stationary or slow moving»,
FAA-H-8083-28, A.2.1.1). Una mancha más ancha de 8 km se dibuja en varias lentes, una por cuadro: la OMM dice que el
altocúmulo lenticular es «una sola pieza, en general lisa» o «elementos pequeños, muy juntos». Con varias capas húmedas,
varias lentes una encima de otra, la «pila de platos». Entrar en una funde a blanco como en un cúmulo. Las fotos de verdad
con las que se compararon: el Teide desde el ferry con su sombrero y dos lentes a un lado
(commons.wikimedia.org/wiki/File:Blick_von_einer_Fähre_zum_Teide_mit_orografischer_Wolke.jpg), la tormenta en el Teide con
una lenticular de varias capas al lado (File:Tormenta_en_el_Teide.jpg) y las lenticulares apiladas sobre un aeródromo de
vuelo a vela (File:Mountain_Lee_Wave_Clouds_-_geograph.org.uk_-_7588438.jpg).

**Lo que cuesta.** Se buscan una vez por campo de la onda, cuando se acaba de hacer, a trozos de una altura de la capa por
fotograma: en Node, unos 2,2 ms cada trozo y 7 ms una capa entera. En cada fotograma, solo cuánto está el ojo dentro de
una. Dibujadas, como mucho 32 lentes en una llamada.

**Medido en el juego**, con la Intel del portátil (`scripts/ver-lenticulares.mjs`, Tenerife Norte, el parte del sombrero
con veinte nudos). Las tres lentes de arriba; desde la avioneta a quince kilómetros a sotavento y a 3500 m, mirando al
Teide, se ven las dos de la cima: la de la primera cresta, a 3909 m, desde debajo, como un plato gris, y el sombrero detrás,
de canto, como una raya encima de la cumbre; desde treinta, el sombrero solo. Desde la pista de Los Rodeos, con veinte
nudos, no se ve: está a 37 km, a 5° sobre el horizonte, justo a la altura de la dorsal; con cuarenta, sí, las del norte y
el oeste de la cima, más cerca del campo. Donde se ven, con ellas y sin ellas (escondiéndolas), la mediana entre
fotogramas no cambia (16,7 y 16,3 ms, con la pantalla a 60 Hz) y hay 3840 triángulos más, los de tres lentes.

**Lo que cuesta, en el navegador.** `verificar-rendimiento.mjs tenerife-norte` con `OGA_GPU=1` y el parte del sombrero con
veinte nudos (`25020KT 9999 FEW020 FEW100 15/10 Q1012`), antes (el árbol de la H253) → después, medianas a ×4: puesto
10,3 → 10,1 ms, aire 11,2 → 11,1, crucero 9,9 → 10,1 y la bandada 12,4 → 12,6; p95 a ×4: 12,7 → 12,9, 13,1 → 13,8,
13,4 → 14,0 y 16,3 → 17,7; la tarjeta, 3,59 → 3,70, 3,93 → 3,95, 3,68 → 4,39 y 4,38 → 4,34 ms. Un dibujo y unos 4000
triángulos más donde entran en el cuadro. El límite es 33. Con el parte de cuarenta nudos el banco no vale: la tarjeta del
tiempo para el mundo y salen 1,7 ms con los mismos 154 dibujos en los cuatro sitios.

**Y el vuelo entero**, `verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20` con la tarjeta de verdad: 71 de 71
comprobaciones y las mismas 4 sin medir que en la H253 (ninguna historia contada, nadie en la pista al llegar a la raya,
nadie te paró al arrancar, nadie se fue al aire por la toma larga). Las pruebas de lo tocado —`ondas`, `lenticulares`,
`cumulos` y las 38 que leen `game.ts` o `dev/sondas.ts`—, 41 ficheros y 1039 pruebas, pasan sin tocar ningún umbral; las
nuevas fallan en el árbol de la H253 (`desplazamiento` no existe, y `world/lenticulares.ts` tampoco).

**Lo que no está**, y queda apuntado en el #35: **los rotores** y su nube bajo las crestas, que van en otro encargo y
tienen ya la `η` que piden; **las ondas atrapadas** bajo la inversión del alisio, con su tren de lenticulares en fila a
sotavento, porque el juego no tiene la atmósfera por capas; **la humedad por capas** de verdad —un sondeo—, que el parte
no da: la capa húmeda es la de cada capa del parte, del mismo grosor y la misma humedad en toda la rejilla; **la nube de
capa que baja por la ladera de sotavento** (el muro de Foehn), que la cuenta lineal no da; **las lenticulares de cirro**,
que piden capas por encima de lo que da un parte; y **frases** para la nube, ninguna nueva.

## Enmienda H257 (13-12-2026): las calles de nubes (#35)

Hasta aquí, con cualquier viento, las térmicas salían sueltas por la rejilla, una por casilla en un sitio fijo. El *Glider
Flying Handbook* de la FAA (FAA-H-8083-13A, cap. 9, p. 9-9) cuenta otra cosa: «Under the right conditions, however,
cumulus can become aligned in long bands, called cloud streets. […] The spacing between streets is typically three times
the height of the clouds. Cloud streets are aligned parallel to the wind direction», con «updrafts under the clouds and
downdrafts in between. Due to the circulation, sink between streets may be stronger than typically found away from
cumulus»; y quien vuela a favor o contra el viento en descendencia continua tiene que cambiar de rumbo de través «to
avoid inadvertently flying along a line of sink between thermal streets». Bajo una calle se vuela casi sin virar, en
delfín (cap. 11, fig. 11-15).

**Cuándo.** Con lo que el juego ya calcula para la capa de mezcla: `w*` y `zi` de `turbulencia.ts`, y la velocidad de
fricción del viento del parte con la rugosidad de campo abierto, `u* = κ·U/ln(10/z0)`, la misma de la turbulencia
mecánica. Su cociente da la inestabilidad, `−zi/L = κ·(w*/u*)³`, que es la definición de las dos escalas. Las fuentes:

- **La inestabilidad.** Deardorff (*J. Atmos. Sci.* 29, 1972) ve torbellinos de `w` «distinctly elongated» con `−zi/L`
  de 1,5 y 4,5, y no con 45; Weckwerth, Horst y Wilson (*Mon. Wea. Rev.* 127, 1999), rollos bien definidos «only while
  −zi/L […] was less than ∼25, which is consistent with previous studies», y al crecer `−zi/L` por la tarde, celdas o
  convección sin orden. **Enteras hasta 4,5 y ninguna desde 25.**
- **El viento.** Weckwerth y otros (1999): con el viento medio de la capa por debajo de 3 m/s (o 2 m/s a diez metros), los
  rollos se vuelven celdas abiertas; Weckwerth, Wilson, Wakimoto y Crook (*Mon. Wea. Rev.* 125, 1997), según el resumen
  de Santellanes y otros (*Mon. Wea. Rev.*, 2021): hace falta viento medio de la capa de 5,5 m/s o más (cifra de segunda
  mano: el artículo no se pudo leer entero). **Ninguna con 3 m/s y enteras desde 5,5.** En el juego el viento por encima
  de diez metros es el del parte (`perfilDeViento`), así que la media de la capa es ese.
- **La cortante, sin umbral aparte.** Weckwerth y otros (1997): «a moderate surface sensible heat flux and some vertical
  wind shear are necessary», pero hubo rollos con la de la capa muy baja, `~2·10⁻³ s⁻¹`, y la de los doscientos metros de
  abajo pesa más que la de toda la capa. En el juego toda la cortante está pegada al suelo, y de cero a doscientos metros
  es `U/200`: con 3 a 5,5 m/s, de 1,5 a 2,75·10⁻³ s⁻¹. La condición del viento ya la cumple.
- **El giro del viento con la altura y la inversión de arriba**, que pide el manual («a wind direction remaining nearly
  constant up to cloud base», «capped by a notable inversion»), se cumplen siempre: el viento del juego no gira, y la
  capa de mezcla tiene su techo.

Entre los extremos de cada franja el paso es mío y está dicho: lineal en el viento, y lineal en `ln(−zi/L)`, que es un
cubo de `w*/u*`, para que el paso sea parejo en la razón de las dos velocidades. El orden es el producto de los dos
(`ordenEnCalles`). Un nudo de más mueve el orden como mucho una quinta parte, y la prueba lo mira cada cuarto de nudo
de 0 a 40 con tres calores. Lo que sale, con las tardes de los bancos (a las cuatro, con las capas que el juego dio en
cada sitio) y la de verano entera, en `−zi/L` y orden:

| tarde | capa | `w*` | 10 kt | 15 kt | 20 kt | 25 kt | 30 kt |
|---|---|---|---|---|---|---|---|
| Los Rodeos, `SCT045 27/16` | 1174 m | 1,69 m/s | 44 · 0 | 13 · 0,38 | 5,5 · 0,89 | 2,8 · 1 | 1,6 · 1 |
| Asunción, `SCT040 33/20` | 1482 m | 2,02 m/s | 75 · 0 | 22 · 0,07 | 9,3 · 0,57 | 4,8 · 0,96 | 2,8 · 1 |
| la de verano entera | 2000 m | 2,53 m/s | 145 · 0 | 43 · 0 | 18 · 0,19 | 9,3 · 0,58 | 5,4 · 0,90 |

Es lo que dice el manual: calles con «brisk surface winds», típicas del aire frío de detrás de un frente («cold air
outbreaks»), y no en la tarde más caliente con poco viento, que es convección libre, en celdas.

**Cómo son.**

- **A lo largo del viento**: el manual, Kuettner (*Tellus* 23, 1971: «along the mean wind of the convective layer») y
  Weckwerth y otros (1999: «governed primarily by the mean CBL wind direction»). LeMone (*J. Atmos. Sci.* 30, 1973) las
  mide de 10 a 20° a la izquierda del viento en la base de la inversión, por la espiral de Ekman, que el viento del juego no
  tiene.
- **Tres veces la capa de fila a fila** (`SEPARACION_DE_CALLES`): Kuettner da «width-to-height ratio = 2 to 4», con calles
  de 2 a 8 km sobre capas de 0,8 a 2 km, y el manual, tres veces la altura de las nubes. Tres es el centro de Kuettner y lo
  típico del manual.
- **De través, un seno**: el rollo de la teoría lineal (los modos longitudinales de Kuettner). Cada casilla lleva **dos
  sitios posibles**, el de siempre y otro a media casilla de él, y cada uno se queda según `rollo = cos(2π·b/λ)`, con `b`
  lo que está de través: el de siempre con `1 − orden + orden·(1 + rollo)/2` y el otro con `orden·(1 + rollo)/2`. De media
  sigue saliendo **una por casilla con cualquier orden**, que es la cuenta de Lenschow de la H243 y lo que suben entre
  todas; con orden uno hay el doble encima de las filas y ninguna a media calle. Si se quedan o no lo decide un número
  que sale de la casilla y la semilla, y dónde caen las filas, la semilla: **el mismo día, las mismas calles**.
- **El aire que baja entre filas.** El aire de alrededor de Allen, ec. (21), el que baja lo que suben las columnas, va por
  el seno contrario, `1 − orden·rollo`: nada encima de las filas y el doble a media calle, con media uno. La masa se
  conserva igual que antes, y la prueba lo mide: la media de través de una separación entera, con calles y sin ellas,
  cambia menos de una quinta parte de lo que baja el aire lejos de las térmicas. Con el día de Los Rodeos y veinte nudos, a
  un tercio de la capa, el aire de alrededor sin calles baja 0,015 m/s, y con calles la media a lo largo del viento va de
  +0,027 encima de una fila a −0,027 a media calle. Es poco, y es lo que da Allen: las columnas ocupan un dos por ciento
  del suelo, y lo que sube por ellas es lo que baja por el resto.
- **Sin calles, lo de antes**: un solo sitio por casilla, el de siempre, con la fuerza, la anchura y la fase de siempre.
  La prueba lo clava con los números que daba el árbol de la H254.

**Lo que cuesta.** El sitio de cada casilla se cuenta una vez y se guarda, como antes: con calles, dos sitios y un coseno
por casilla al ponerla. Cada fotograma, un coseno más en `vertical`. En la franja del avión y en la de las nubes hay las
mismas térmicas de media: más encima de las filas y menos entre ellas. Medido en Node con la tarde de Asunción y veinte
nudos, el árbol de la H254 contra este, tres vueltas: poner una casilla, de 0,22-0,23 a 0,41-0,74 µs, con las mismas
preguntas al suelo (40 000 contra 40 245 en doscientas por doscientas casillas: se pregunta solo por el sitio que se
queda); `vertical` a lo largo de un camino de cuarenta kilómetros, 7,18-7,19 µs antes y 7,17-7,35 después.

**Medido en el juego**, con la Intel del portátil (`scripts/ver-calles.mjs`). En Asunción a las cuatro con
`36025KT SCT040 33/20`: capa de 1482 m, `w*` de 2,02 m/s, `−zi/L` 4,8 y orden 0,96; filas cada 4446 m hacia el sur. La media
del coseno de través de las nubes que salen a menos de quince kilómetros es 0,49 (1380 nubes; sueltas darían cero y en
filas enteras un medio), y a 445 m del suelo, la media a lo largo del viento va de +0,05 a +0,06 m/s encima de las filas a
−0,066 a media calle. En Los Rodeos con `25020KT SCT045 27/16`: capa de 1174 m, `−zi/L` 5,5, orden 0,89, filas cada 3521 m
hacia el 070, y de +0,034 a −0,035 m/s de través. Las fotos, en la tablet y en el teléfono apaisado: por debajo, a
cuatrocientos metros del suelo y con la mirada levantada, la calle de encima se va en hilera hasta el punto de fuga y la de
al lado corre paralela; de través, la calle siguiente es una banda de cúmulos a la misma altura de punta a punta del cuadro,
como en las fotos de calles desde el suelo (la fig. 10-4 del manual). Con `SCT` las nubes de las calles se tocan y se leen
peor que con `FEW`. **Lo que se ve, limitado**: se pintan las ciento veinte nubes más cercanas (`CUANTAS`, H250), y con
`SCT` en una calle de verdad eso son las de unos cinco kilómetros alrededor: las filas no llegan al horizonte como en las
fotos de verdad. Con `FEW` llegan algo más lejos.

**Lo que cuesta, en el navegador.** `verificar-rendimiento.mjs` con `OGA_GPU=1`, a ×1 y ×4. En Tenerife Norte con
`25020KT SCT045 27/16` (orden 0,89), medianas a ×4 antes (el árbol de la H254) → después: puesto 10,0 → 10,0 ms, aire
11,2 → 11,0, crucero 9,7 → 10,0 y la bandada 12,5 → 13,1; una segunda pareja, después y antes alternados: 10,0 y 10,6,
11,4 y 12,3, 10,4 y 11,0, 13,9 y 13,7. El p95 de la bandada salió 16,3 antes y 28,4 después en la primera pareja, y 31,6
después y 32,4 antes en la segunda: es de la tirada, no del árbol. En Asunción con el parte de verano del banco
(`16015KT SCT040 34/20`, orden 0,03: las dos térmicas por casilla ya se cuentan), 10,0 → 10,2, 11,8 → 11,5, 10,4 → 10,2
y 12,3 → 12,0. El límite es 33. **Lo que no se pudo medir:** Asunción con calles enteras. Con 20 y 25 nudos la tarjeta del
tiempo para el mundo en el banco de rendimiento, como con los cuarenta de la H254, y salen 0,4 ms a ×1 con los mismos 156
dibujos en los cuatro sitios, antes y después: esa medida no vale.

**El vuelo entero**, `verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20` con la tarjeta de verdad: 71 de 71
comprobaciones y las mismas 4 sin medir que en la H254.

**Las pruebas.** `calles-de-nubes.test.ts`: con el día de Los Rodeos y veinte nudos hacia el 060 (ni a lo largo de la
rejilla ni de través), la media del coseno de través de las térmicas en 80 km de lado pasa de 0,45, y con 0,7 y 1,5 veces la
separación, y a lo largo del viento, se queda por debajo de 0,05; sin viento o con menos de 3 m/s, los sitios, fuerzas,
anchuras y fases que daba el árbol de la H254, clavados; a media calle baja más de vez y media lo que baja el aire lejos de
las térmicas sin calles, encima de la fila sube, y la media de una separación entera cambia menos de una quinta parte de
eso; la misma hora da las mismas filas, mirada en otro orden y con el viento puesto dos veces; y el orden no salta más de
una vigésima por cuarto de nudo. Con las calles apagadas (el orden a cero) fallan las de las filas (0,45 pedido, −0,002
medido), la del aire que baja (a media calle, +0,001 de media) y la de la misma hora, que pide que haya calles. Las de lo
tocado —`termicas`, `termicas-tumbadas`, `cumulos`, `bandadas` y las cuatro que leen `dev/sondas.ts`—, nueve ficheros y
126 pruebas, pasan sin tocar ningún umbral; ninguna cambia de número, porque las que usan viento lo hacen con la tarde de
verano y veinte nudos, orden 0,19, y miran una térmica, no el reparto.

**Lo que no está**, y queda apuntado en el #35:

- **La térmica que se junta con la de al lado.** Allen toma la cuenta de Lenschow y Stephens a una sola altura, cuatro
  décimas de la capa (ec. 19), y deja lo que se junta para después sin una cifra: «naturally occurring updrafts merge
  together to form larger and stronger updrafts as height increases» (*Future Work*). Lenschow y Stephens (1980) cuentan
  las que hay a varias alturas, pero aquí no se pudo leer el artículo, y ni ellos ni Allen dicen cuál se junta con cuál ni
  cuánto sube la que queda. Con eso inventado no entra.
- **La separación que crece con `−zi/L`**: Weckwerth y otros (1997) la ven proporcional, sin una cifra que se pueda usar.
- **La cortante de diez a veinte nudos** entre el suelo y la base que pide el manual: el viento del juego no crece por
  encima de los diez metros. No se usa como condición; con un perfil de viento en altura, entraría.
- **El giro de las filas** de 10 a 20° a la izquierda del viento de arriba (LeMone, 1973), que viene de la espiral de Ekman,
  que el juego no tiene.
- **Las ondas de las calles** («cloud street waves», el manual, cap. 9), que piden viento de través por encima de la capa.
- **Las nubes más allá de las ciento veinte** que se pintan.
- **La brisa a lo largo del valle**, y **frases**: ninguna nueva.

## Enmienda H255 (13-12-2026): el rotor de la onda de montaña (#35)

Bajo las crestas de la onda, a sotavento y del suelo a más o menos la cumbre, el aire da vueltas: el viento del suelo va
al revés y la turbulencia es «usually moderate to severe, can occasionally become extreme» (FAA-H-8083-13B, p. 9-19). Es
lo más peligroso de un día de onda para quien vuela bajo a sotavento: el *Aviation Weather Handbook* lo pone «near or
below ridge level on the downwind side of the mountain, under a wave crest», con lo peor en su lado de barlovento, y
«especially dangerous at low altitudes, particularly during takeoff and landing» (FAA-H-8083-28, 16.2.5). Va en
`flight/ondas.ts` («El rotor») y sacude por `flight/turbulencia.ts`.

**Los dos rotores.** Hertenstein y Kuettner (*Tellus* 57A, 117–135, 2005) separan dos, como ya hicieron Lester y
Fingerhut (1974) con los vuelos de Colorado: el de **tipo 1**, una circulación bien definida bajo las crestas de un tren
de ondas resonantes —atrapadas—, con turbulencia moderada o severa, «confined below the height of a frequently-observed
upstream, near-mountain-top inversion», de una altura que «approximates that of the mountain top»; y el de **tipo 2**, el
del salto hidráulico al final de la tormenta de ladera (Kuettner, 1959), que sube muy por encima de esa inversión y es
severo o extremo. En sus simulaciones la energía turbulenta del tipo 1 se queda «of the order of 10 m² s⁻²»; la del tipo
2 va de 10 a 48.

**Cuándo se forma.** Doyle y Durran (*J. Atmos. Sci.* 59, 186–201, 2002): la capa de abajo, frenada por el suelo, se
despega bajo el gradiente de presión adverso que pone la onda debajo de su cresta; sin rozamiento no sale un rotor como
los de verdad, y lo fuerte que es el flujo al revés va con lo fuerte que es ese gradiente. Vosper, Sheridan y Brown
(*QJRMS* 132, 2415–2438, 2006) lo dejan en un número: hay rotor cuando la amplitud de la presión de la onda en la capa de
abajo, `Δp` —la mitad de lo que va del valle a la cresta—, partida por `u*²`, pasa de una crítica que depende de `λ/z0`,
la longitud de la onda contra la rugosidad del suelo (su fig. 7: en sus simulaciones, 130 con `λ/z0` = 2,2·10⁵, 150 con
3·10⁵, 205 con 1,2·10⁶, 250 con 2,2·10⁶ y 268 con 3·10⁶). Es lo mismo que mirar el viento de la onda a ras de suelo
frente al del parte —su deceleración fraccional `s = (U_min − U)/U` llega a −1 donde el aire se da la vuelta—, pero la
teoría lineal sin capa de abajo se queda corta en esa deceleración justo antes de separarse (su sec. 4), y por eso se
usa su criterio de presión, que sí se puede sacar de la cuenta lineal: el `Δp` del aire libre justo encima de la capa de
abajo es el que hay dentro (su fig. 8).

**Lo que se hace.** La presión de la onda en su suelo sale de la misma cuenta, por las relaciones de polarización de
Smith: `p̂/ρ = i·m·σ²·ĥ/K²`, con `m = i·μ` donde se apaga. Con `N = 0` es la del flujo potencial —baja encima de la
cresta— y con la cresta de campana hidrostática, la de Queney, `−ρ·N·U·h₀·a·x/(x² + a²)`. Como la onda, cuenta desde la
base de la capa que rodea el monte, y por debajo de ella, en el aire quieto que rodea el monte, la presión baja tal cual.
En cada nudo de la rejilla, una vez por campo:

- `Δp`, lo que sube la presión desde lo más bajo de la media onda de barlovento, con `λ = 2π·U/N`;
- `u* = κ·U/ln(10/z0)` con el viento del parte y la rugosidad de campo abierto, tres centímetros: la del suelo y no la
  del relieve, que en el juego infla la mecánica detrás de los montes, y dentro de lo que simuló Vosper (de 0,005 a
  0,05 m). La crítica, la recta en lo logarítmico por sus simulaciones, sin extrapolar fuera de ellas;
- **a sotavento**: lo más alto de lo que asoma sobre la base, en la onda de barlovento, más alto que aquí y que lo que
  queda delante. Al llegar al monte la presión también sube, y eso no es un rotor;
- **sobre tierra**: sobre el mar `λ/z0` pasa de 10⁷, muy fuera de lo simulado, y ninguna de las fuentes pone el rotor ahí;
- **con viento**: de quince a veinte nudos, lo que pide la onda en la cumbre («at least 15 to 20 knots at mountaintop
  level», FAA-H-8083-13B, p. 9-21). Por debajo de quince, ninguno, aunque la presión llegue a la crítica: es el umbral
  de la fuente, no uno puesto a mano.

**Lo que sacude.** `σ_w = √(⅔·10)` = 2,6 m/s en su núcleo, la energía del tipo 1 de Hertenstein y Kuettner repartida
igual en las tres direcciones: severa en `nivelDe`, como el «moderate to severe» del manual. Entero desde vez y media la
crítica y a cero en ella —el manual: «the intensity of rotor turbulence increases with the amplitude of lee waves»—, del
suelo a tres cuartos de la cumbre que lo hace, y a cero en ella. Continuo en `constanciaDe`, como la tormenta: «a rather
uniformly turbulent region primarily below wave crests» (Hertenstein y Kuettner).

**Sin contar dos veces.** Las demás causas de `turbulencia.ts` se suman en cuadratura, porque no dependen unas de otras.
El rotor no: lo que mide su fuente es **toda** la turbulencia que hay dentro, y ahí ya están la mecánica —el viento que
roza el suelo, que detrás de un relieve dobla, y cuya capa es la que se despega y hace el rotor— y la zona de sotavento
del guion del camino (`guion-de-turbulencia.ts`, «a sotavento de las islas altas»), que es la misma turbulencia contada
por el guion. Así que `causasDe` le da al rotor solo lo que les falta: `√(máx(0, rotor² − mecánica² − camino²))`, y las
tres juntas sacuden lo que la más fuerte de las dos cuentas, nunca la suma. La térmica, la nube y la tormenta se siguen
sumando en cuadratura.

**Lo que da con honradez esta onda.** Es de una sola capa, con `U` y `N` iguales a todas las alturas: **no tiene ondas
atrapadas**, así que no da el tren de rotores de tipo 1, uno bajo cada cresta, ni **el salto** del tipo 2, que es de la
onda que rompe y no sale de una cuenta lineal. Lo que da es la primera cresta de la presión a sotavento que pone la parte
no hidrostática de la onda donde el relieve que asoma es estrecho y empinado frente a `U/N`, y el rotor debajo si llega a
la crítica. Con la cresta de campana de un kilómetro de alto y medio de semianchura, diez metros por segundo y la `N` de
libro, llega a 1,6 veces la crítica a 700 m de la cima por sotavento: rotor de σ_w 2,5 m/s desde el pie del monte, entero
hasta 1,2 km y a la mitad a 2 km; a barlovento y a más de seis kilómetros, nada. Bajo un monte ancho y redondo, en cambio,
la onda sube sin atrapar y la presión se recobra despacio a sotavento: con el monte de las pruebas (dos kilómetros de alto
y diez de radio) se queda entre 0,12 y 0,18 de la crítica de veinte a cuarenta nudos, y no hay rotor.

**Medido en el juego**, con la Intel del portátil (`scripts/ver-rotor.mjs`, Tenerife Norte, el parte del sombrero con
veinte nudos, `25020KT … FEW020 FEW100 15/10`, y el alisio del nordeste con la misma fuerza y el mismo aire; la `N` del
día, 0,0102 s⁻¹). Con la rejilla centrada en la cima, **ningún rotor en toda la rejilla**, 192 km de lado: con el del
parte, lo más cerca, a 0,28 de la crítica, está a sotavento de La Gomera, a 57 km de la cima; con el alisio, a 0,19, a
7,5 km de la cima por sotavento, en su línea. En la línea del viento por la cima, de la cima a treinta kilómetros y de
1000 a 3500 m, ni un punto de 366 con rotor con ninguno de los dos.
La avioneta, con el automático y el reloj a ×8, a 1500 m por la línea del viento del parte que pasa por ese punto, de
cuatro kilómetros antes a veintiséis después, 308 muestras: el rotor no sacude en ninguna; el meneo, de 0 a 0,68 m/s, es
el de la mecánica y se acaba a los seis kilómetros; la onda, de −0,93 a 0,84 m/s, y la ladera, de −0,84 a 0,76. En el
campo del juego, centrado en la avioneta, lo más cerca de hacer rotor llegó a 0,51 de la crítica. Y a sotavento del
Teide, con el alisio y por debajo de la cumbre, a 2669 m, de cuatro a treinta y un kilómetros de la cima por su línea,
262 muestras: el rotor tampoco sacude en ninguna (el campo del juego, a 0,19 de la crítica). Lo que sacude ahí es la
mecánica detrás del relieve, de 1,0 a 1,8 m/s de 4 a 6,5 km, a quinientos metros del suelo de Las Cañadas, y de 0,5 a 1,0
hasta los nueve; a partir de los doce, nada. La onda, de −0,26 a 0,70 m/s, y la ladera, de −2,3 a −0,05, que es la bajada
por la ladera de sotavento. Si hubiera rotor, ahí la mecánica dejaría de sumar y sacudiría lo suyo el rotor.

**Lo que cuesta.** Una FFT inversa más y una pasada por la rejilla, una vez por campo y en un trozo propio, el segundo:
en Node, con la rejilla del juego y el monte de las pruebas, la cuenta entera pasa de 41–44 ms en 21 trozos a 42–46 ms en
22, y el trozo del rotor tarda 2,1–2,2 ms (la primera vez, sin compilar, 13). En cada fotograma, dos interpolaciones en la
rejilla. La presión de la onda se comprobó contra la de Queney con la cresta de campana hidrostática (512 km a un
kilómetro): lo peor, 0,29 m²/s² sobre una amplitud de 25.

**Lo que cuesta, en el navegador.** `verificar-rendimiento.mjs tenerife-norte` con `OGA_GPU=1` y el parte del sombrero
con veinte nudos, antes —el de la H254, sobre el mismo código, que desde entonces solo cambió comentarios— y después,
medianas a ×4: puesto 10,1 → 10,6 ms, aire 11,1 → 11,9, crucero 10,1 → 10,5 y la bandada 12,6 → 12,7; p95 a ×4: 12,9 →
13,4, 13,8 → 13,3, 14,0 → 14,1 y 17,7 → 16,5; los mismos dibujos y triángulos. Lo que se mueve va en los dos sentidos y
cabe en lo que cambia de una tirada a otra con la máquina cargada: el trozo del rotor es uno de veintidós y se hace una
vez por campo. El límite es 33.

**Las pruebas.** Las nuevas, en `ondas.test.ts` («el rotor») y `turbulencia.test.ts` («el rotor»): bajo la primera
cresta a sotavento de la cresta empinada y no a barlovento ni lejos; del suelo a la cumbre que lo hace; ninguno sin
estabilidad ni sin viento; ninguno con siete metros por segundo aunque la presión llegue a 1,6 veces la crítica; ninguno
bajo el monte ancho de las pruebas; y lo que sacude, dentro severa y fuera lo de antes, sin sumarse a la mecánica ni a la
del camino. Las de lo tocado —`ondas`, `turbulencia`, `rafagas`, `termicas`, `lenticulares`, `turbulencia-del-vuelo`,
`nivel-tranquilo`, `parado-con-viento` y las que leen `game.ts` o `dev/sondas.ts`—, 40 ficheros y 1182 pruebas, pasan
sin tocar ningún umbral, y ninguna cambia: en ningún escenario de las pruebas hay rotor.
Las nuevas no pasan en el árbol de la H254: `rotor` no existe, y con el aire de dentro la turbulencia daba 1,72 m/s en
vez de 2,58, y la constancia, 0 en vez de 0,85.

**Y el vuelo entero**, `verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20` con la tarjeta de verdad: 71 de 71
comprobaciones y las mismas 4 sin medir que en la H253 y la H254 (ninguna historia contada, nadie en la pista al llegar a
la raya, nadie te paró al arrancar, nadie se fue al aire por la toma larga).

**Lo que no está**, y queda apuntado en el #35:

- **Los rotores de las ondas atrapadas**, el tren de tipo 1 bajo cada cresta, y **el del salto**, el de tipo 2: piden la
  atmósfera por capas —la inversión del alisio, el viento que crece con la altura— y la onda que rompe, que esta cuenta
  lineal de una sola capa no da. Es lo que haría falta para que el Teide tuviera rotor con el alisio.
- **El aire medio del rotor**: el viento al revés bajo él —hasta 8 m/s en Hertenstein y Kuettner; de 20 a 30 nudos y
  hasta 180° en menos de un minuto en el *Glider Flying Handbook*— no sale de una cuenta lineal, que solo llega hasta que
  el aire se despega.
- **La nube del rotor**, el rollo bajo la primera cresta cuando el aire de abajo está húmedo (FAA-H-8083-13B, p. 9-20;
  FAA-H-8083-28, 16.2.5): no cupo en el tiempo, y con esta onda no tendría dónde ponerse en Canarias, porque no hay rotor.
  Pedirá la humedad de las capas del parte, como las lenticulares.
- **La manga de un campo bajo un rotor**: de verdad se vería girar —el manual habla de cambios de 180° en menos de un minuto
  en el suelo bajo los rotores—, pero el viento del parte y el de la torre no cambian, y sin el aire medio del rotor no hay
  qué enseñar en ella.
- **Sobre el mar**, ninguno: `λ/z0` queda muy fuera de lo simulado por Vosper.
- **Frases**: ninguna nueva. El rotor sube el meneo, y con él el cartel del cinturón y lo que ya se dice de los baches.

## Enmienda H256 (13-12-2026): las ondas atrapadas bajo la inversión del alisio (#35)

En Canarias el aire casi nunca es de una capa: abajo va la del alisio, húmeda y mezclada; encima, la inversión, que es el
techo del mar de nubes; y por encima de todo, el aire seco y estable. La onda de la H253 tenía una sola `N` y toda onda
que subía seguía subiendo y se iba: no había ondas atrapadas, y por eso la H255 no encontraba rotor en Canarias. Va en
`flight/ondas.ts` («Las ondas atrapadas»).

**La cuenta.** En la misma FFT del relieve y la misma rejilla, cada ondulación cumple `η'' + m²·η = 0`, con
`m² = K²·(N²/σ² − 1)`, en tres capas empalmadas: del agua a la base de la inversión `H`, la capa del alisio, mezclada, con
`N = 0`; la inversión, de `H` a `H + d`, con `N_i² = g·Δθ/(θ₀·d)`; y encima, la `N` del aire del día, con la condición de
radiación. En las juntas siguen `η` y `η'`, porque la presión, `p̂/ρ = σ²·η'/K²`, no salta en una inversión con grosor;
con `d → 0` es el salto de Scorer («Theory of waves in the lee of mountains», *QJRMS* 75, 41–56, 1949: «With two layers,
the lower of depth h, these waves can occur if l₁² – l₂² > π²/4h²») y el de Vosper («Inversion effects on mountain lee
waves», *QJRMS* 130, 1723–1748, 2004). Se integra de arriba abajo y se normaliza con `η(0) = ĥ`. Con la inversión fina, el
modo atrapado es el de la relación de dispersión de Sachsperger, Serafin y Grubišić («Lee waves on the boundary-layer
inversion and their dependence on free-atmospheric stability», *Front. Earth Sci.* 3:70, 2015, su ec. 7),
`U² = g'/(k·coth(k·H) + √(k² − ℓ²))` con `ℓ = N/U`, la general de la que la de Vosper es el límite de onda corta. Vosper:
«both the critical Froude-number value and the wavelength of the lee wave are accurately predicted by linear theory». En
una sola cuenta salen la onda que sube y la que se queda atrapada y se va lejos a sotavento.

**El relieve se reparte, sin contar nada dos veces.** La onda de la inversión la levanta el relieve hasta el techo de la
inversión; la de una capa, lo que asoma por encima de la base de la capa que rodea el monte o del techo de la inversión,
lo más alto, y su altura se cuenta desde ahí. De las dos se guarda lo que añaden al flujo potencial del mismo relieve, que
es la ladera: con `N = 0` y sin inversión, cero, y la ladera queda como estaba. La de la inversión se guarda aparte, por
la altura sobre el agua, y se suma al leer; su `η` se funde hacia el suelo como su viento en `aire`, porque donde la isla
asoma por encima de la inversión la inversión no está. Y **por encima del techo de la inversión se funde a cero a lo largo
de `U/N`**: lo que sube de ahí lo pone la cuenta de una capa, con su capa que rodea el monte. Sin ese fundido, la isla
entera hasta la inversión, una meseta de 1600 m, levantaba arriba la onda de un monte ancho que la H253 ya dice que no
pasa por encima: medido, la línea de corriente a 2993 m sobre el Teide pasaba de ±600 m a ±1700, y las tres lentes de
la H254 con el parte del banco se iban todas (en el banco de rendimiento, con ese parte, un dibujo y 3500 triángulos
menos, los de las tres). Con el fundido quedan dos: **el sombrero**, a 2,6 km de la cima por barlovento y a 3835 m, más
pequeño (4,1 × 2,8 km en vez de 6,2 × 4,1), y la de la primera cresta a 7,3 km por sotavento, igual (4,3 × 1,0 km); la
de 63 km ya no sale. Es lo que cambia de verdad arriba: la falda de la isla por debajo del techo de la inversión ya no
levanta la onda de arriba, porque el aire de arriba no la ve; solo la ve la inversión. **Sin inversión —o con un salto de cero— la cuenta de la H253 es
la misma, número a número** (prueba).

**Los polos.** Los modos atrapados son ceros de `η(0)` sin relieve: polos de `ĥ/η(0)` en el eje real cuando arriba la
onda se apaga. En la integral de Fourier se resuelven con un rozamiento de Rayleigh que se hace tender a cero, que es lo
que escoge el tren a sotavento (Lyra, 1943; Queney, 1948). En una rejilla periódica no se puede tender a cero, y quitar el
polo a mano sería un umbral: se deja **un rozamiento pequeño, `σ → σ − i·ε` en las tres capas, con `ε` = 1/3600 s⁻¹**.
Aparta los polos del eje, así que la respuesta queda acotada y nunca es cero; el tren sale a sotavento y se apaga a lo
largo de él. Lo que pierde, medido en la cresta de las pruebas con vientos de 8 a 12 m/s y las inversiones de Güímar: del
18 al 27 % de su amplitud en cada longitud de onda. Lo que pierden los trenes atrapados por el rozamiento del suelo en las
simulaciones de Hills, Durran y Blossey (*J. Atmos. Sci.* 73, 943–955, 2016) va del 10,8 al 24 % («a 24% loss per
wavelength when z0 = 0.1 m»); Jiang, Doyle y Smith (*J. Atmos. Sci.* 63, 617–633, 2006): «the amplitude of trapped waves
decays exponentially with downstream distance». Con eso, lo que da la vuelta a la rejilla por el borde, a 96 km, llega
casi apagado. Teixeira y Argaín (*QJRMS* 148, 3211–3230, 2022) usan un rozamiento así en su cuenta lineal y avisan de que
no puede ser muy pequeño, o la integral se concentra en la singularidad. Donde arriba la onda sube (`k < N/U`), el modo ya
pierde energía hacia arriba sin `ε` —la fuga de Sachsperger y otros— y `ε` casi no cambia nada. La cuenta de una capa no
tiene polos y no lleva `ε`.

**La inversión del día** (`inversionDelDia`).

- **Canarias** (los aeródromos `GC…`): las medianas de los días con una sola inversión de los sondeos de Güímar, de 2003 a
  2013 (Carrillo, Guerra, Cuevas y Barrancos, *Boundary-Layer Meteorology* 158, 311–330, 2016; las tablas, en la tesis de
  Carrillo, Universidad de La Laguna, 2017, tabla 3.3): en invierno, de enero a marzo, la base a 1522 m, 210 m de grosor y
  2,7 °C de salto; en verano, de julio a septiembre, a 949 m, 308 m y 4,6 °C. Las tablas dan el salto de la temperatura;
  el de la potencial es ese más `g/c_p` por el grosor: 4,8 y 7,6 K. Entre medias, por un coseno con el invierno en febrero
  y el verano en agosto: en diciembre, la base a 1379 m, 235 m y 5,5 K. Está en el 92,4 % de los sondeos de Güímar
  (tabla 3.1), así que se pone siempre. Si el parte trae el mar de nubes —una capa sin lluvia, el estratocúmulo de 450 m
  de la capa del parte, con el techo entre 300 y 2500 m sobre el agua—, su techo es la base de la inversión, con el grosor
  y el salto del mes.
- **Paraguay**: ninguna. No hay alisio, y no se ha encontrado ninguna medida de una inversión elevada que dure como la
  suya: el archivo de sondeos de Wyoming no tiene los de Asunción (86218) en las fechas probadas, y lo medido allí es el
  chorro de capas bajas, con el máximo de 500 m a 3 km (Vera y otros, *BAMS* 87, 63–77, 2006), que no es una inversión. La
  onda es la de la H253, idéntica.
- **La `N` de arriba**, la del aire del día a 3000 m, como en la H253. En Funchal el día de las Desertas, 0,010 s⁻¹.

**Comparado con lo de verdad.** De Canarias no se ha encontrado ninguna longitud de onda medida publicada (los trenes que
Barton y otros ven en el radar de apertura sintética de Gran Canaria, *JGR* 105, 2000, y *Sci. Mar.* 65, 2001, no se
pudieron abrir). Lo más cerca es Madeira: a sotavento de las Desertas, el 24-12-2013, la imagen MODIS da «approximately
nine wave crests, hence λ ≈ 4.4 km», con su sondeo de Funchal: Δθ = 8 K a 1100 m, 150 m de grosor, `N` = 0,010 s⁻¹
encima y 10 m/s del oeste (Sachsperger y otros, 2015). Con eso, la cuenta del juego da 4,5 km en la cresta de las pruebas.
Con la inversión de Güímar y 10 m/s, de 5,0 km en verano a 5,8 en invierno; con 8 m/s y la de verano, 3,5; con 12 y la de
invierno, 7,2. Es lo que da la relación de dispersión: la onda atrapada tiene que ser más corta que `2π·U/N`, 6,3 km con
10 m/s.

**Medido a sotavento de Tenerife**, con la Intel del portátil (`scripts/ver-rotor.mjs`, que ahora mide también el tren;
Tenerife Norte, el parte del banco de las lenticulares con veinte nudos, `25020KT … FEW020 FEW100 15/10`, y el alisio
del nordeste con la misma fuerza y el mismo aire; la `N` del día, 0,0102 s⁻¹; la inversión de diciembre, la base a 1379 m,
235 m de grosor y 5,5 K de salto). A lo largo de la línea del viento por la cima, de 20 km a barlovento a 120 a sotavento,
con la inversión y sin ella:

- **El tren.** Con el alisio y la inversión, catorce crestas de 5 a 100 km a sotavento, con **λ = 5,8 km** de mediana
  (de 5,4 a 6,5 entre crestas seguidas) a 1079, 1379 y 1496 m —por debajo de la inversión, en su base y en medio— y 5,9
  a 2993, por debajo de la cumbre. Lo que sube el aire a 1379 m, por tramos de veinte kilómetros: ±1,6 m/s de 20 a 40 km,
  ±0,15 de 40 a 60, ±0,09 de 60 a 80 y ±0,05 de 80 a 100; la línea de corriente, de ±280 m a ±43, ±35 y ±34. Sin la
  inversión, doce crestas con 6,2 km —la onda de una capa que sube y se abre, más cerca de `2π·U/N` = 6,3 km—, y a 1379
  m ±0,08, ±0,11, ±0,04 y ±0,03 m/s en los mismos tramos: con la inversión el tren llega el doble de fuerte de 60 a 100
  km. Con el del parte, del suroeste, catorce crestas con 6,1 km, y de 40 a 60 km ±0,47 m/s contra ±0,06 sin ella.
  La onda de arriba, a 2993 m, no cambia junto al Teide: ±2,8 m/s de la cima a 20 km con la inversión y sin ella, y la
  línea de corriente, ±600 y ±588 m. Lejos, sobre el mar, sí: la de una capa cuenta ahora su altura desde el techo de la
  inversión y no desde el agua, y de 40 a 100 km a 2993 m se queda en ±0,11 a ±0,03 m/s con el alisio, contra ±0,19 a
  ±0,08 sin la inversión.
- **Comparado con lo de verdad**: los 5,8 km caen entre los 4,4 de la foto de las Desertas, con una inversión más fuerte
  y más baja, y los 6,3 que son el techo de una onda atrapada con 10 m/s y esta `N`.
- **Pegado a la isla la cuenta no es lineal.** De la cima a 40 km, la línea de corriente de la inversión sube y baja de
  ±200 a ±700 m frente a la costa: el relieve que la levanta es la isla entera hasta el techo de la inversión, una meseta
  de 1600 m en una capa de 1400. De verdad el aire de abajo rodea la isla y la inversión baja a sotavento, pero no tanto
  como dice una cuenta lineal. Por eso su `η` se funde hacia el suelo; lo de lejos, el tren sobre el mar, es lo que la
  cuenta da bien.
- **El rotor no sale**, ni con el alisio ni con el del parte, en toda la rejilla. Lo instrumentado (el banco pide a la
  cuenta la presión de la onda en el suelo y, en cada nudo a sotavento, su amplitud partida por la crítica, también en el
  mar): la crítica, con `λ/z0` = 2,1·10⁵ y `u*` = 0,71 m/s, es `Δp/ρ` = 65,2 m²/s². En tierra a sotavento del Teide, en
  su línea, la inversión dobla lo que llega: de 0,19 a 0,37 de la crítica con el alisio y de 0,21 a 0,38 con el del
  parte; en toda la rejilla, de 0,19 a 0,43 y de 0,28 a 0,45, y lo más cerca está en La Gomera. En el mar, el criterio
  solo mira hasta una `λ` detrás del relieve: frente a la costa, de 0,05 a 0,12. Y bajo el tren, lejos de la isla, donde
  el criterio no mira, la mitad de lo que va del valle a la cresta de la presión en el suelo, en ventanas de seis
  kilómetros, se queda de 40 a 100 km entre 0,01 y 0,05 de la crítica con los dos vientos (de 0,7 a 3,3 m²/s²): la onda
  de la inversión sube y baja la inversión unas decenas de metros, y en el suelo llega menos, partida por `cosh(k·H)`,
  más de dos con 5,8 km y 1379 m. **Lo que falta es amplitud**: de veinte a cien veces la del tren que da la cuenta
  lineal sobre el mar, y algo más del doble en tierra a sotavento.
- **Las lenticulares en tren no salen.** Con el alisio y una capa húmeda en la inversión (`03020KT … FEW020 SCT025
  15/10`: la `FEW020` es la de los cúmulos y la `SCT025` queda a 1280–1480 m, y satura subiendo 112 m), el tren sobre el
  mar sube la línea de corriente de 35 a 45 m, menos de la mitad de lo que pide la capa. Salen siete lentes, pero **a
  barlovento**, sobre la ladera norte, de 15 a 22 km de la cima y del 322° al 26°, a 1500–1525 m, de 8 a 11 km de largo
  y 150–190 m de grueso: es la inversión que sube delante de la isla en la cuenta lineal, la parte de junto a la isla que
  no es un tren (ver abajo). De verdad, ahí el alisio amontona el mar de nubes contra la ladera norte. Con el parte del
  banco, del suroeste, y la capa húmeda a la altura de la cima, la onda de la inversión ya no llega arriba: lo de esa
  altura es lo de la onda de una capa (ver «El relieve se reparte»).

**Lo que cuesta.** Una vez por campo, por trozos como hasta ahora: un trozo más para preparar la onda de la inversión
(su relieve, su FFT y la estructura de cada número de onda, con raíces y exponenciales complejas) y otros veintiuno para
sus niveles, con dos FFT inversas cada dos niveles, `w` y `η`. En Node, con la rejilla del juego y una isla como Tenerife,
compilado: de 105 a 110 ms en 43 trozos, contra 44 a 50 en 22 sin inversión; el trozo más caro, 5,5 ms (el de preparar),
y los de los niveles, de unos 2,6 (sin ella, 1,9). En el navegador, con el relieve de Tenerife, de 109 a 117 ms con
la inversión contra 47 a 55 sin ella. En cada fotograma, ocho números más que interpolar. Sin inversión —Paraguay—, nada.
`verificar-rendimiento.mjs tenerife-norte` con `OGA_GPU=1` y el parte de las lenticulares, antes (el árbol de la H255) y
después, medianas a ×4: puesto 10,7 → 10,2 ms, aire 12,7 → 11,1, crucero 11,0 → 10,2 y la bandada 13,5 → 12,5; p95 a
×4: 14,8 → 12,1, 23,9 → 12,6, 15,8 → 14,0 y 30,7 → 16,3. Los mismos dibujos en el aire y en crucero, y unos 1300
triángulos menos, los de la lente de 63 km que ya no sale. Lo que baja cabe en lo que cambia de una tirada a otra con la
máquina cargada: la cuenta va en trozos de 2,6 ms como mucho, salvo el de prepararla, de 5,5, una vez por campo. El
límite es 33.

**Las pruebas.** Las nuevas, en `ondas.test.ts`: el tren a sotavento de la cresta con la inversión fina tiene la
longitud de onda de dos capas de Scorer, 5,48 km, con menos del 3 %; la del día de las Desertas, 4,4 km, con menos del
10 %; con inversión el tren llega a 30–60 km a sotavento con 0,077 m/s y sin ella con 0,015; no crece sin fin (se apaga a
sotavento y a barlovento no llega ni a un cuarto); sin inversión o con un salto de cero, la cuenta de la H253 número a
número; con `N = 0` o sin viento, nada; y la inversión del día, la de Güímar del mes y el techo del mar de nubes en
Canarias y ninguna en Paraguay. En el árbol de la H255 fallan las cinco que piden la onda de la inversión y la del día;
pasan las que guardan lo de antes —sin inversión, idéntica; con `N = 0`, nada; no crece—, que es lo que tienen que hacer.
Las de lo tocado —`ondas`, `lenticulares`, `ladera`, `atmosphere`, `turbulencia`, `aire-del-dia` y las que leen
`game.ts` o `dev/sondas.ts`—, 8 ficheros y 117 pruebas, pasan, sin tocar ningún umbral; ninguna cambia, porque ninguna lleva inversión.

**Y el vuelo entero**, `verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20` con la tarjeta de verdad: 71 de 71 comprobaciones y
las mismas 4 sin medir que en la H253, la H254 y la H255 (ninguna historia contada, nadie en la pista al llegar a la raya,
nadie te paró al arrancar, nadie se fue al aire por la toma larga), sobre el árbol de antes de los fundidos y sobre el
último, igual en los dos.

**Lo que no está**, y queda apuntado en el #35:

- **Lo que no es lineal junto a la isla**: la isla asoma muy por encima de la inversión y el aire de abajo la rodea, y la
  inversión baja a sotavento; la cuenta lineal da ahí cientos de metros que no valen, y por eso se funde hacia el suelo y
  por encima de la inversión. Aun así, a 1,4 km frente a la costa la línea de corriente sube y baja de 200 a 700 m, y con
  una capa húmeda en la inversión pone lentes sobre la ladera norte con el alisio. Pedirá el bloqueo de la capa de
  abajo, como la H253 tiene el de arriba: cuánto de la isla ve de verdad la inversión.
- **El viento que cambia con la altura**: `U` es la misma en las tres capas. El alisio que se frena por encima de la
  inversión es otra forma de atrapar la onda (el `U''/U` del parámetro de Scorer).
- **El rotor del salto** y el viento al revés bajo el rotor: no salen de una cuenta lineal.
- **El viento de los campos y la torre** bajo las ondas atrapadas: no entró.
- **La nube del rotor**: no entró, y no hay rotor donde ponerla.
- **Frases**: ninguna nueva.

## Enmienda H261 (13-12-2026): el aire de abajo que rodea las islas (#35)

La H256 dejó la onda atrapada en la inversión del alisio y apuntó lo que no valía: junto a la isla la cuenta es lineal y
Tenerife asoma muy por encima de la inversión. La línea de corriente subía y bajaba de 200 a 700 m a 1,4 km de la costa,
y con el alisio y una capa húmeda en la inversión salían siete lentes a barlovento, sobre la ladera norte. Por eso la t122
no se publicó. Va en `flight/ondas.ts` («El bloqueo de la capa de abajo»).

**Las fuentes, leídas.** Schär y Smith (*J. Atmos. Sci.* 50, 1993) y Smith (*Adv. Geophys.* 31, 1989) no se pudieron abrir:
la AMS devuelve 403 por todas las vías y el de Smith no está en abierto. Se leyó lo que los aplica y lo que da las
fórmulas:

- **Smith, Gleason, Gluhosky y Grubišić**, «The wake of St. Vincent» (*J. Atmos. Sci.* 54, 1997), apartado 7a.1, p. 617.
  Es la capa del alisio bajo su inversión tratada como agua somera: «The effective gravity (g′) was determined from the
  increase in potential temperature across this layer (Δθ = 8°C, so that g′ = gΔθ/θ ≈ 0.26 m s⁻²) […] the ambient
  Froude number is Fr = U/√(g′H) = 6.5/√((.26)(1500)) = 0.33. With a mountain height of 1000 m, the nondimensional
  mountain height is M = h/H = 1000/1500 = 0.67. According to the regime diagram in Schär and Smith (1993a), these
  parameters will allow hydraulic jump formation and a weak straight wake».
- **Rotunno y Bryan** (*J. Atmos. Sci.* 77, 2020), p. 966, fig. 1, de Epifanio (2014) «after Schär and Smith (1993)»,
  sobre lo que pasa cuando el monte asoma: «a case in which the obstacle pierces the fluid surface, causing the flow to
  split on the upstream face. Heavy solid lines in all panels show the positions of hydraulic jumps». En la p. 965 dicen
  que ese caso es el apéndice B de Schär y Smith, y que la disipación en el salto hace la estela de vorticidad.
- **Durran**, «Downslope winds» (*Encyclopedia of Atmospheric Sciences*, 2002), ec. 4, `F = u/√(gD)`; y p. 6–7:
  - Bernoulli: «u²/2 + g(D + h) is constant along a streamline. This is just Bernoulli's theorem for steady
    incompressible hydrostatic flow».
  - El salto: «If the flow is subcritical upstream and if a column of fluid undergoes a sufficient acceleration and
    experiences a sufficient decrease in thickness as it ascends toward the crest, a transition from subcritical to
    supercritical flow occurs at the top of the obstacle. […] fluid parcels eventually decelerate when they pass through a
    turbulent hydraulic jump at some point downstream from the crest».
- **Pratt y Whitehead**, *Rotating Hydraulics*, sec. 1.6, ec. 1.6.1, por el experimento de Long (1954). La altura crítica
  es `h_c/d₀ = 1 − (3/2)·F₀^{2/3} + F₀²/2`. «For h_m < h_c […] a subcritical steady state with a dip in the upper
  surface is established»; con `h_m > h_c`, «subcritical flow upstream, supercritical flow downstream (perhaps
  connected to a hydraulic jump) and with critical flow at the sill».
- **Canarias.** El techo del mar de nubes, medido por Font Tullot de 1939 a 1950, llega como mucho a 1670 m en diciembre
  y a 1230 en agosto (Valladares, *Investigaciones Geográficas* 15, 1996, p. 100). Ahí mismo, el relieve de las islas de
  más de mil metros «propicia el estancamiento del manto nuboso en las vertientes abiertas a los vientos alisios».

  Santana Pérez («El mar de nubes en Tenerife», 2020) da dos cosas. La primera, el contraste entre las dos vertientes
  (p. 17): «La presencia del mar de nubes en el Valle de la Orotava, a barlovento […] tiene un comportamiento opuesto al
  Valle de Güimar, a sotavento». La segunda, la cascada (p. 24): «Las nubes se desbordan impetuosamente en los aledaños
  de Guajara, cotas superiores a 2500 m, aristas del circo de Las Cañadas, formando una cascada por efecto Föehn en las
  superficies a sotavento».

  Cana, Grisolía-Santos y Álvarez (EGU2011-10304) añaden la estela: «This thermal profile favours the formation of a
  vortex street lee of the main islands».

  **No se ha encontrado** ninguna medida de cuánto sube el techo del mar de nubes contra la ladera de barlovento, ni de
  cuánto baja a sotavento, ni un número de Froude de la capa publicado para Canarias. Chopra y Hubert (1965) tampoco se
  pudo abrir.

**Lo que se cambió, y por qué es la física.** La capa de abajo es agua somera con `g' = g·Δθ/θ₀` y el alto `H` de la base
de la inversión, como en San Vicente. De ahí sale `capaDeAbajo`, con cuatro números:

- **`F = U/√(g'·H)`.** Con la inversión de diciembre (base a 1379 m y 5,5 K) y veinte nudos, `g'` = 0,183 m/s² y `F` =
  0,65; con treinta nudos, 0,97.
- **Lo más que sube la inversión, `U²/2g'`.** Es Bernoulli por la línea de arriba de la capa, exacto en la capa somera:
  la inversión sube eso donde el aire se para contra la isla, y en ningún sitio más. Con veinte nudos, 289 m; con
  treinta, 651.
- **Hasta dónde llega la capa, `E = H + U²/2g'`.** Con veinte nudos, 1668 m: el relieve más alto no lo sube, lo rodea. Es
  casi lo que Font Tullot midió de techo del mar de nubes en diciembre, 1670, aunque ese techo es una media y este es lo
  más que llega la capa contra la isla con este viento.
- **La altura crítica de los pasos, `h_c`.** Con veinte nudos, 120 m; con treinta, 1.

Con eso, tres cambios:

1. **La subida de la inversión no pasa de `U²/2g'`.** Junto a la isla, la cuenta lineal daba más que lo que permite
   Bernoulli: en la meseta de las pruebas, 2500 m con la falda hasta 20 km, 401 m. La cuenta lineal es Bernoulli con la
   velocidad lineal, `ζₗ = −U·u'/g'`; con la misma `u'`, el Bernoulli entero es `ζ = (U² − (U + u')²)/2g' = ζₗ − ζₗ²/4s`,
   con `s = U²/2g'`. Llega a `s` donde el aire se para (`ζₗ = 2s`, `u' = −U`) y de ahí no pasa. Eso es lo que sube ahora
   la onda de la inversión, y lo que sube el aire va por su derivada, `1 − ζₗ/2s`, para que siga siendo el viento por la
   pendiente de la línea. Lo pequeño casi no cambia: el tren de lejos, de cuarenta metros, un 3 %. No hay número puesto a
   mano: la escala la dan el viento y la inversión. Lo que baja se queda en lo lineal, porque a sotavento la `u'` lineal
   no es la de la estela.
2. **Delante de lo que la capa no cruza tal cual, y a sus lados, no hay onda.** El relieve por encima de la altura
   crítica `h_c` la capa no lo cruza sin cambiar lo que le llega. Si pasa de `E`, lo rodea. Si queda por debajo, lo cruza
   en crítico y manda aguas arriba un resalto que la engorda (Pratt y Whitehead, sec. 1.6, con el «upstream bore»); por
   debajo de `h_c`, «a subcritical steady state with a dip in the upper surface». Lo que sube la inversión delante y a los
   lados de ese relieve, sin nada más alto detrás, es la capa amontonada contra la ladera —el mar de nubes que se estanca
   en la vertiente del alisio— o la que lo rodea. No es una onda: una onda quieta no se queda a barlovento, porque su
   energía va más despacio que el viento y se la lleva a sotavento (Scorer, 1949). Su nube es la de la capa, no una
   lenticular.

   Hasta dónde se mira:
   - delante, la semianchura del macizo (`RADIO_DE_LA_CUMBRE`, la misma de la base de la capa de arriba de la H253),
     estirada por `1/√(1 − F²)`, que es lo que estira la capa somera subcrítica a lo largo del viento, porque su ecuación
     es `(1 − F²)·∂²/∂x² + ∂²/∂y²`;
   - con `F` de uno o más, toda la rejilla;
   - a los lados y detrás, la semianchura.

   Ahí `desplazamiento`, del que salen las lenticulares, no cuenta la onda de la inversión; `subidaDeLaInversion` sí, para
   el banco. El juego no pinta ese mar de nubes amontonado: con un parte que trae el mar de nubes, pinta el del parte; sin
   él, ninguno, y ninguna lente. Se mira una vez por campo, en un trozo propio, con máximos por la línea del viento por
   duplicación (`log₂` de los nudos que se miran).
3. **El salto, medido.** Un paso entre `h_c` y `E` la capa lo cruza en crítico. En la cresta, el alto es
   `D_c = ⅔·(E − cresta)` y el caudal, `q = √(g'·D_c³)`; por la ladera de sotavento baja supercrítica, con la raíz pequeña
   de `D + q²/(2g'·D²) = E − suelo`. Vuelve a la capa de lejos con un salto, de conjugada `D·(√(1 + 8F²) − 1)/2`, que
   se queda donde esa conjugada deja de llegar a lo que hay de capa lejos, `H − suelo`. `saltoHidraulico` lo calcula por
   la línea del viento de cada nudo, hasta `RADIO_DE_LA_CUMBRE`, con la raíz de la cúbica en su forma trigonométrica, y
   `saltoMasFuerte` guarda el más alto, el que más sube la capa, para el banco. No sacude: ver «Lo que no está».

**Lo que no se cambió: lo que levanta la onda de la inversión** sigue siendo el relieve hasta su techo, es decir, la huella
de la isla, que es lo que la capa rodea. Recortarlo a la altura crítica de los pasos, como la capa de arriba se recorta a
`U/N` de la cumbre, no es la física de este caso. Lo que la capa le hace a la inversión al rodear una isla es del orden de
`U²/2g'` (Bernoulli en el punto de parada), no de `h_c`, que con `F` cerca de uno va a cero. Medido: recortando a `h_c`
(71 m) la cresta de 300 m de las pruebas bajo la inversión fina a 1200 m (`F` = 0,71), el tren a 30–60 km pasaba de
0,077 a 0,024 m/s, por debajo de lo que pide su prueba, y el de Tenerife se iría con él.

**Medido** en Tenerife Norte, con la inversión de diciembre (base a 1379 m, 235 m de grosor y 5,5 K) y la `N` del día,
0,0102 s⁻¹. Antes es el árbol de `d2740cf4`; después, el de este cambio. Los partes son dos: el de la capa húmeda de la
H256, `METAR GCXO 101600Z 03020KT 9999 FEW020 SCT025 15/10 Q1018`, y el mismo con `03030KT`.

**En Node, sobre el relieve del juego** (el de `data/terrain`, con `Terrain` como en el juego y la cuenta de cada árbol;
la cima, 3629 m en la rejilla de 500 m; las lenticulares, con `buscandoLenticulares` y la capa húmeda del banco, de
1280 a 1480 m, que satura subiendo 112 m, como midió la H256; la rejilla centrada en Los Rodeos):

- **Lentes.** Con veinte nudos, antes, **siete, todas a barlovento**: de 15 a 22 km de la cima, del 323° al 26°, a
  1500–1522 m y sobre el mar. Son las siete de la H256 en el navegador, con las mismas distancias, rumbos y alturas, así
  que la cuenta de Node es la del juego. Después, **ninguna**.

  Con treinta nudos, antes, **veinticinco, veinticuatro a barlovento**: hasta 50 km de la cima y a 1500–1616 m. Después,
  **cinco**, ninguna delante de la isla:
  - tres de 1,5 × 0,5 km a sotavento de Anaga, con su cresta, de 316 a 578 m, detrás a menos de 15 km;
  - una de 3,5 × 1,7 km a 91 km al este, ya junto a Gran Canaria;
  - y otra de 1,5 × 0,5 km a 43 km al sureste, frente a la costa de Güímar, por el lado de la isla, sin relieve ni
    delante ni detrás en su línea.

  Con `F` = 0,97, la capa está casi en crítico y la cuenta lineal está en su peor sitio. Esas dos últimas no están
  explicadas.
- **La inversión por la línea del viento por la cima**, a 1379 m, antes → después, por tramos de 10 km. A barlovento,
  de 40 a 10 km antes de la cima: con veinte nudos, de +138, +167 y +165 m a +124, +144 y +143. A sotavento, frente a la
  costa, de 10 a 30 km, igual: −676 y −255 m (lo que baja se queda en lo lineal; ver «Lo que no está»). El tren de 30 a
  60 km, de ±62, ±53 y ±48 m a ±61, ±52 y ±48. Con treinta nudos, a barlovento, de +175, +238 y +248 a +169, +222 y +231.
  Lo más que sube en toda la rejilla, fuera de la isla: de 218 a 177 m con veinte nudos, y de 368 a 314 con treinta.
  `U²/2g'` es 289 y 651.
- **El rotor** de la H255, el de la presión de la onda (Vosper y otros), no cambia: en toda la rejilla, como mucho 0,64
  de la crítica con veinte nudos y 0,49 con treinta, en el mismo sitio antes y después. Rotor, ninguno.
- **El salto sí sale, con un alisio corriente.** Con veinte nudos, el más alto queda a 8 km al este-nordeste de Los Rodeos,
  en la falda de Anaga, sobre suelo a 344 m, tras una loma de 656 m que tiene a barlovento: la lámina baja a 410 m con
  `F` = 2,1 y salta a 1037 m de capa. Con treinta nudos, tras un paso de 789 m del suroeste de la isla, sobre el mar
  frente a la costa del suroeste, a 28 km de la cima a sotavento: de 419 a 1448 m con `F` = 2,8. Es la teoría de una dimensión, por la línea
  del viento: cuánto de eso queda en tres dimensiones, con la capa que también se va por los lados, es lo que dice el
  diagrama de Schär y Smith, que no se pudo leer. Smith y otros (1997) lo usan para San Vicente con `F` = 0,33 y
  `M` = 0,67 y les sale «hydraulic jump formation and a weak straight wake»; con la altura crítica de una dimensión,
  `M` = 0,67 también pasa de `h_c/H` = 0,34. Con `F` = 0,65, `h_c/H` es 0,09, y casi cualquier ladera de Tenerife la
  pasa.

**En el navegador, con la tarjeta de verdad** (la Intel), solo el árbol de después: los bancos de antes esperaron 35
minutos sin sitio en la máquina y se dejaron. Lo de antes es lo de Node, que da las mismas siete lentes que la H256 midió
en el navegador. Las lenticulares (`ver-lenticulares.mjs`, con el campo del juego):
- con el parte de la capa húmeda, **ninguna**. El banco da su `✗` de «con este parte no sale ninguna lenticular», que
  está escrito para el parte del sombrero;
- con treinta nudos, tres, que son tres de las cinco de Node: a 42 y 49 km de la cima, al 67° y al 62°, a sotavento de
  Anaga, y la de 90 km al 104°, junto a Gran Canaria. Pasan de lo que satura por 8, 2 y 26 m.

El tren y la inversión (`ver-rotor.mjs` con `OGA_SOLO_TREN=1`, por la línea del viento por la cima, a 1379 m), con veinte
nudos:
- la capa de abajo, `F` = 0,65, `U²/2g'` = 291 m, y llega a 1670 m;
- de 20 km a barlovento a la cima, la onda que hace nubes ±10 m, y con la capa amontonada, de −205 a +136;
- de la cima a 20 km a sotavento, −688 m; de 20 a 40, de −281 a +49; y el tren, ±41 m de 40 a 60 km y ±34 de 60 a 80,
  con λ = 5,8 km, como en la H256;
- el rotor de la presión, como mucho 0,43 de la crítica en toda la rejilla;
- el salto, el de Node: de 411 a 1038 m de capa, con `F` = 2,11, tras la loma de 656 m.

Con treinta nudos: `F` = 0,98, `U²/2g'` = 656 m; el tren se alarga a λ = 9,5 km y sube ±55 m de 40 a 60 km; el rotor,
0,49 de la crítica; el salto, de 421 a 1451 m con `F` = 2,77, frente a la costa del suroeste.

La cuenta de una vez con la sonda (`ondaConViento`, con el relieve de Tenerife catado en el navegador): con la inversión,
de 75 a 89 ms; sin ella, de 49 a 51. En la H256 eran de 109 a 117 y de 47 a 55.

**Lo que cuesta.** Una vez por campo, se añaden dos cosas:
- un trozo propio para lo que la capa no cruza y el salto: cuatro máximos por la línea del viento, por duplicación,
  y, en la caja del relieve que pasa de `h_c`, la cúbica de cada nudo;
- una resta y una multiplicación por nudo y nivel, para la subida con Bernoulli.

A cambio, los niveles de la onda de la inversión por encima de su techo más `U/N`, que el fundido de la H256 dejaba en
cero, ya no se calculan: con veinte nudos se hacen nueve de cuarenta.

En Node, con una meseta como Tenerife y una vecina, la cuenta entera pasa de 110–139 ms en 43 trozos a 73–76 ms en 31
(tres tiradas alternas de ocho cuentas, con la máquina cargada). El trozo más caro, el de preparar la inversión, sigue
en unos 5 ms; el del rotor, 2,1, y el nuevo, el de lo que rodea la capa y el salto, 3,3. **Es más barata que la de la
H256**, y se acerca a la de sin inversión, 44–50 ms en 22 trozos. Con el relieve de Tenerife del juego (catado una vez y
guardado, para medir solo la cuenta), alisio de veinte y de treinta nudos, dos tiradas alternas de ocho cuentas: antes,
de 102 a 133 ms en 43 trozos; después, de 69 a 81 en 29 a 31. El trozo más caro, de 5,4 a 6,0 ms antes y de 5,5 a 6,1
después, con algún pico de 9 a 20 en los dos, de la máquina cargada. En cada fotograma, lo mismo: `aire` no cambia, y
`desplazamiento` lee un número más, una vez por campo, al buscar las lenticulares.

**En el navegador**, `verificar-rendimiento.mjs tenerife-norte` con `OGA_GPU=1` (la Intel, `ANGLE (Intel, Mesa Intel(R)
Iris(R) Xe Graphics (RPL-P), OpenGL 4.6)`) y el parte de la capa húmeda, después. Todo dentro del límite (33,3 ms) y sin
`✗`: ninguna función repetida en un refresco, ningún material recompilado. Medianas a ×4: puesto 10,3 ms, aire 12,5,
crucero 10,7 y la bandada 12,3; p95 a ×4: 13,2, 17,0, 14,6 y 17,0. Ninguna lenticular en el campo del juego. La cuenta
del campo del juego, repartida en sus trozos y con el relieve catado en el navegador, 121,9 ms. Antes, con el mismo parte, no se midió: el banco de antes esperó 35 minutos sin sitio en la máquina y se dejó.

**Las pruebas.** Las nuevas van en `ondas.test.ts` («el bloqueo de la capa de abajo»):

- la capa de diciembre con veinte nudos: `F` = 0,65, 289 m y 120 m, y con treinta, casi crítica;
- con la meseta por encima de la inversión, lo que sube la inversión no pasa de `U²/2g'` y es del orden de eso (261 m);
- delante de lo que la capa rodea, la capa amontonada sube hasta 261 m y la onda que hace lentes, nada (0,05 m),
  mientras a sotavento el tren sigue;
- sin inversión, la cuenta número a número la del árbol de antes, con ocho valores sacados de él con `toBe`;
- el salto: crítico en la cresta, una lámina de 215 m con `F` = 3,7 al pie de un paso de 900 m, ninguno por debajo de
  `h_c` ni por encima de `E`, y en los flancos de la meseta.

Las dos que miden la física fallan en el árbol de antes, con lo que ese árbol tiene (`desplazamiento`, que entonces era
toda la subida): la subida, 401 m contra 289, y la onda delante de la isla, 400 m contra menos de uno. Las demás piden
`capaDeAbajo` y `saltoHidraulico`, que no existían.

Las de lo tocado pasan sin tocar ningún umbral: 44 ficheros y 1093 pruebas, que son `ondas`, `lenticulares`, `ladera`,
`turbulencia` y las 40 que leen `game.ts` o `dev/sondas.ts`.

**Y el vuelo entero**, `verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20` con la tarjeta de verdad: 71 de 71
comprobaciones y las mismas 4 sin medir que en la H253, la H254, la H255 y la H256 (ninguna historia contada, nadie en la
pista al llegar a la raya, nadie te paró al arrancar, nadie se fue al aire por la toma larga).

**Lo que no está**, y queda apuntado en el #35:

- **El salto no sacude.** La teoría es de una dimensión, por la línea del viento, y alrededor de una isla la capa también
  se va por los lados; con `F` = 0,65 la altura crítica es de 120 m y por ella saldría salto tras casi cualquier ladera de
  Tenerife. El diagrama de Schär y Smith, que dice cuándo en tres dimensiones, no se pudo leer. Ponerlo en el meneo pide
  ese diagrama, y la intensidad del rotor de tipo 2 de Hertenstein y Kuettner en función del salto.
- **El mar de nubes amontonado** no se pinta: el juego pinta la capa del parte, plana.
- **Con treinta nudos, dos lentes sin explicar**, la de 90 km junto a Gran Canaria y, en Node, una a 43 km por el lado
  sureste de Tenerife: con `F` = 0,98 la capa está casi en crítico, que es donde la cuenta lineal vale menos, y lo que
  no cruza tal cual se mira solo delante, a los lados y detrás por la línea del viento.
- **La estela de vórtices** a sotavento de las islas, y lo que baja la inversión en los flancos más allá de lo lineal.
- **El viento que cambia con la altura**, los tirones de #198 y la racha del parte no entraron.
- **Frases**: ninguna nueva.

## Enmienda H262 (13-12-2026): el salto de la capa de abajo, en el meneo (#35)

La H261 dejó el salto hidráulico de la capa del alisio medido y sin sacudir: la teoría era de una dimensión, por la línea
del viento, y con `F` = 0,65 la altura crítica de Long es de 120 m, así que saldría salto detrás de casi cualquier ladera.
Faltaba el diagrama de regímenes en tres dimensiones, que dice cuándo, y una fuente para lo que sacude. Va en
`flight/ondas.ts` («El bloqueo de la capa de abajo», `capaDeAbajo`, `sacudeElSalto` y `salto`) y en `flight/turbulencia.ts`.

**Las fuentes, leídas.**

- **Esler, Rump y Johnson**, «Non-dispersive and weakly dispersive single-layer flow over an axisymmetric obstacle: the
  equivalent aerofoil formulation» (*J. Fluid Mech.* 574, 209–237, 2007; en abierto en UCL Discovery, 13829). El PDF que
  se tenía apuntado, el de UCL Discovery 85361, es otro trabajo suyo del mismo año, «Transcritical rotating flow over
  topography», y Cloudflare lo bloquea (403). Este es el del monte aislado y el diagrama de Schär y Smith:
  - ec. 2.21 (p. 214): la frontera entre el flujo subcrítico y el que tiene un trozo supercrítico, en `F = 1 + Γ₋·M^{2/3}`;
  - p. 223: «the drag becomes non-zero when a hydraulic jump and supercritical region first appear at Γ = Γ₋ ≈ −1.2»;
  - tabla 2 (p. 234): `Γ₋` vale −1,236 en la campana de Agnesi, −1,225 en la gaussiana, −1,237 en el cono, −1,208 en el
    semielipsoide y −1,214 en el paraboloide;
  - fig. 6 (p. 228): el diagrama en `(M, F)`, con las curvas de dos dimensiones de Baines (1995) al lado, y la advertencia
    de que es teoría de monte bajo: los saltos calculados «diverge somewhat from the transcritical theory […] for values
    of M approaching 0.5»;
  - p. 214, la región de fuera: «the variable Y = ε^{1/2}·y is introduced to capture the cross-stream scale on which the
    leading-order free-surface height and streamwise velocity vary in the direction perpendicular to the oncoming flow»,
    a `|y| ~ ε^{−1/2}`: cerca de crítico la respuesta de la capa se abre de lado.
- **Schär y Smith** (*J. Atmos. Sci.* 50, 1373–1400, 1993a): el texto sigue cerrado (OpenAlex: «closed»; la AMS, 403).
  Se leyó el resumen. Hay tres regímenes:
  - «fore–aft symmetry, essentially inviscid dynamics, and entirely subcritical conditions (regime I)»;
  - «transition to supercritical flow and the occurrence of a hydraulic jump over the lee slope (regime II)»;
  - «the inability of the flow to climb the mountain top resulting in flow separation (regime III)».
- **Smith, Gleason, Gluhosky y Grubišić**, «The wake of St. Vincent» (*J. Atmos. Sci.* 54, 1997). Es lo único publicado
  que se pudo leer con números del diagrama de Schär y Smith en un caso de alisio:
  - sec. 5: con `M` = 0,67 y `Fr` = 0,4, «suggest that supercritical acceleration and a hydraulic jump will occur
    (SS93a)», y con `M` = 0,4, «rendering it less likely that supercritical flow could occur»;
  - sec. 7a.1 (pp. 617–618), con `Fr` = 0,33 y el modelo de una capa: el monte de 1000 m da «hydraulic jump formation
    and a weak straight wake»; el de 600 m, «no wake was formed»; el de 1400 m, «a strong wake […] that exhibited eddy
    shedding».
- **Rotunno y Bryan**, «Numerical simulations of two-layer flow past topography. Part I: The leeside hydraulic jump»
  (*J. Atmos. Sci.* 75, 2018):
  - p. 1233: el caso, con `U` = 5 m/s, la capa de 1500 m, una cresta de 1000 m, de dos dimensiones, y `g'` = 0,34 m/s².
    Es decir, `F` = 0,22 y `M` = 0,67, «a stationary leeside hydraulic jump»;
  - el resumen: el salto es la inversión que se vuelca, «overturning of the density interface and a transition to
    turbulence», y «a statistically stationary turbulent motion in an overturning wave»;
  - p. 1237: «the layer-average tke ≈ 10 m² s⁻² (near x = 1 km), while Fig. 7a suggests ⟨u⟩ ≈ 10 m s⁻¹; the ratio
    tke/⟨u⟩² ≈ 0.1, which is comparable to observed values (Townsend 1976, their Fig. 6.6a)».
- **Pratt y Whitehead**, *Rotating Hydraulics*, ec. 1.6.6: lo que disipa el salto, `g·Q·(d_d − d_u)³/(4·d_d·d_u)`.
- **Peterka** (*Hydraulic design of stilling basins and energy dissipators*, USBR, 1958) y **Chow** (*Open-channel
  hydraulics*, 1959), por la entrada «Hydraulic jump» de la Wikipedia inglesa (los libros no se abrieron):
  - el largo del salto, de unas 4 veces la capa de después en los débiles a unas 6,2 en los estables y fuertes;
  - por el Froude de la lámina, el ondulado va de 1 a 1,7 (menos del 5 % de la energía perdida), el débil de 1,7 a 2,5 (5
    a 15 %), el oscilante de 2,5 a 4,5 (15 a 45 %) y el estable de 4,5 a 9 (45 a 70 %).
- **Los aeropuertos**:
  - el AIP de ENAIRE: GCXO AD 2.23, 23.3 (AMDT 413/26); GCTS AD 2.23, 23.2 (AIRAC AMDT 10/26); GCGM AD 2.23, 23.1
    (AMDT 408/26);
  - las guías de aeródromo de AEMET de Tenerife Norte (Fernández González y Méndez Frades, 2021) y de Tenerife Sur
    (Méndez Frades, Robles González y Molina Molina, 2021);
  - el «Clip de Seguridad 020» de ENAIRE (28-12-2021).
- **No se leyó** lo medido en rotores de salto de verdad: Grubišić y otros (*BAMS*, 2008, T-REX), Doyle y Durran ni
  Strauss y otros. La fuerza sale de Rotunno y Bryan.

**Lo que se cambió.**

1. **El salto, solo donde lo pone el diagrama** (`capaDeAbajo().saltaDesde`): `M = ((1 − F)/1,22)^{3/2}`, con la media
   de los cinco `Γ₋` de Esler y otros, y nunca por debajo de la de una dimensión (con `F` muy pequeño la teoría de monte
   bajo no vale y quedaría por debajo, y rodear el monte nunca pone el salto antes).
   - **Con el alisio de diciembre**: con veinte nudos, salta desde 214 m y no desde los 120 de una dimensión; con
     treinta, desde 5 m, y no desde 1.
   - **Comprobado con San Vicente**: con `F` = 0,33 sale `M` = 0,41, entre el monte de 600 m sin estela (0,4) y el de
     1000 m con salto (0,67). La de una dimensión, 0,34, pondría salto en el de 600.
   - **Dónde se mira**: `saltoHidraulico` lo mira para cada cresta por la línea del viento. Una cresta que pasa de `E`
     no la cruza y la capa solo rodea; una entre `saltaDesde` y `E` la cruza en crítico y salta. Es el régimen II por
     cada línea, y alrededor de una isla que asoma, el salto de los flancos de la fig. 1c,d de Rotunno y Bryan (2020).
2. **Lo que sacude** (`sacudeElSalto`): la energía turbulenta de Rotunno y Bryan, `tke = 0,1·⟨u⟩²`, con el viento medio
   en el salto, el caudal partido por la capa media entre la lámina y la conjugada, `2q/(h₁ + h₂)`. Repartida igual en
   las tres direcciones, como el rotor de la H255: `σ_w = √(⅔·tke)`.
   - **Con su caso**, la cuenta da un viento medio de 8,6 m/s contra sus 10, y 7,5 m²/s² contra sus 10.
   - **El salto ondulado**, sin rodillo, no sacude. Del ondulado al débil, de 1,7 a 2,5 de Froude en la lámina, se
     reparte.
   - **Dónde**: detrás del último nudo de la lámina supercrítica por la línea del viento, a lo largo del salto. Son 4
     veces la conjugada hasta 2,5 de Froude y 6,2 desde 4,5, repartido entre medias.
   - **A qué altura**: del suelo a la base de la inversión, entero, y a cero en su techo, porque el salto es la inversión
     que se vuelca. Donde el suelo llega a la base, nada.
3. **En el meneo, sin contar dos veces** (`turbulencia.ts`, `Aire.salto`). Lo que mide la fuente es toda la turbulencia
   de dentro, como en el rotor, así que entra `√máx(0, salto² − máx(mecánica² + camino², rotor²))`. Juntos sacuden lo
   que el más fuerte de los cuatro, nunca la suma; la térmica, la nube y la tormenta se siguen sumando en cuadratura.
   Continua en `constanciaDe` (0,85, como el rotor).
4. **Las lentes de la capa que rodea la isla** (`mirarLoQueRodea`; ver abajo).

**Medido en Tenerife**, con la inversión de diciembre (base a 1379 m, 235 m de grosor y 5,5 K) y la `N` del día, 0,0102
s⁻¹. Se usan el relieve del juego en Node (la rejilla centrada en Los Rodeos) y `ver-rotor.mjs` en el navegador con la
Intel. Los partes son el de la capa húmeda, `METAR GCXO 101600Z 03020KT 9999 FEW020 SCT025 15/10 Q1018`, y el mismo
con `03030KT`.

- **Veinte nudos** (`F` = 0,648).
  - **El salto más alto**, el de la H261: en la falda de Anaga, a 8,1 km al 68° de Los Rodeos, de 410 a 1037 m de capa
    con `F` = 2,11 en la lámina. Sacude σ_w 1,40 m/s a lo largo de 4,1 km. El navegador da lo mismo: 1,39 y 4,2 km.
  - **En toda la rejilla**, a cien metros del suelo y cada 500 m, sacude en 561 km²: 1115 puntos de menos de 0,4 m/s,
    872 de ligera, 235 de moderada y 20 de severa.
  - **Lo más fuerte**: a sotavento de La Gomera (a 103 km al 240° de Los Rodeos, hasta 2,17), de Gran Canaria (a 84 y
    108 km, hasta 2,06), del lado de Güímar (a 18,8 km al 209°, 2,03) y al pie de Anaga, hacia Santa Cruz y el mar (a
    7,7 km al 79°, 2,01).
  - **En la línea del viento por la cima**, ni un punto de 2244 en el navegador: el Teide pasa de `E` y la capa lo
    rodea.
- **Treinta nudos** (`F` = 0,972).
  - **El salto más alto**: frente a la costa del suroeste, a 65,8 km al 227° de Los Rodeos, de 420 a 1448 m con `F` =
    2,77. Sacude 2,82 m/s a lo largo de 6,2 km, en el borde de la extrema (2,8). El navegador da 2,81. Leído cada 500 m
    a cien metros del agua, hasta 2,76.
  - **En toda la rejilla**: 838 km², con 1066 puntos de ligera, 748 de moderada y 506 de severa. Casi en crítico la
    lámina llega más lejos y el salto se va al mar, lejos de las islas.
- **Lo nota quien aterriza o despega**, a quince kilómetros del campo y por la prolongación de la pista con una senda
  de 3°, hasta doce kilómetros por cada lado:
  - **Los Rodeos, con veinte nudos**: por la senda de 3°, σ_w 0,97, ligera, a 6,8 km por el sureste (la llegada a la
    30), a 829 m del suelo; a 3 km, 0,22; en la corta final, en la pista y en la subida, nada. Pero más bajo, a 300 m
    del suelo, de 3 a 6 km al sureste del campo —el tramo base y la final de la 30 de un circuito—, de 1,0 a 1,7. A
    quince kilómetros, lo más, 2,01, severa, a 9,5 km al 72°, sobre Santa Cruz.
  - **Los Rodeos, con treinta nudos**: nada (0,24 como mucho).
  - **Tenerife Sur, con veinte nudos**: nada en la senda; 1,67, moderada, a 13,5 km al nordeste, en la falda.
  - **Tenerife Sur, con treinta nudos**: nada en la senda; 0,55 a 14 km.
  - **La Gomera**, leída en la rejilla de Los Rodeos, a cien kilómetros, junto a su borde: con veinte nudos, 2,05 a
    3,1 km al oeste del campo y 1,99 en la prolongación de la pista por el oeste, a 4,5 km y 459 m del suelo; con
    treinta, 2,36 y 2,09.

**Comparado con lo de verdad.**

- **Los Rodeos.** El AIP pone la turbulencia en la corta final, que es donde el salto no llega. AD 2.23, 23.3: «With
  northerly winds (between 320º and 360º) with an intensity of more than 12 kt, there is the possibility of strong
  turbulence and windshear on the approach (short final position) and THR 30». En el campo el alisio del nordeste llega
  del noroeste, encauzado entre Anaga y la Dorsal (guía de AEMET, pp. 9 y 13). ENAIRE le pone nombre, el «Chupón de
  Machado», «una interacción del viento y la orografía en el final de la pista 30 que provoca una turbulencia» (Clip
  020). En el juego, en la corta final sacude la mecánica de un relieve muy rugoso: 1,72, moderada, con veinte nudos, y
  2,58, severa, con treinta. El salto llega antes, al tramo base y a la final de la 30 a 300 m del suelo, con 1,0 a
  1,7: es el lado y el viento del aviso, aunque no la corta final. La cortante no está (#82).
- **Tenerife Sur.** AD 2.23, 23.2: con el alisio del NE-E de unos 15 kt, «orographical wind shear» en la final de la 07
  por debajo de 1600 ft, de 15 a 35 kt. Y «With wind intensities over 25 kt, occurrence of mechanical turbulence is
  usually more frequent than wind shear on final approach». La guía de AEMET (p. 15) lo explica con la aceleración del
  alisio en la costa sureste y su frenazo a sotavento, en la costa suroeste: una línea de convergencia en la llegada. El
  salto no pone nada en la senda. Lo que hay es cortante, que no está, y con treinta nudos la mecánica, moderada o
  severa, como dice el AIP.
- **La Gomera.** AD 2.23, 23.1: «En condiciones de alisio intenso suelen aparecer turbulencias en la cabecera 27», y
  «Se recomienda no efectuar la aproximación con vientos de dirección entre 300º y 060º […] y con intensidades
  superiores a 15 kt». Con veinte nudos, el salto pone turbulencia severa junto al campo y en su llegada. El AIP la pone
  en la cabecera 27, al este, y el salto al oeste: con una rejilla de 1,5 km y La Gomera en el borde de la de Los
  Rodeos, el lado no se puede afinar.

**Las dos lentes sin explicar**, con treinta nudos (Node, la cuenta del juego; se desarmó cada una por la línea del
viento y de lado, separando la onda de una capa de la de la inversión):

- **La de 91 km al 103°, junto a Gran Canaria.** Toda su subida, 132 m, es de la inversión: la capa amontonada delante
  del macizo del oeste de Gran Canaria.
  - **Delante**, la subida crece de 57 m a 60 km a 178 m a 10 km, y ahí está tapada.
  - **A 7,5 y 10 km detrás** hay una punta de costa de 32 a 46 m, la del noroeste de la isla. Con `F` = 0,97 la altura
    crítica es de un metro, así que la punta contaba como «algo detrás que la capa no cruza tal cual», y desde ella la
    subida pasaba como onda.
  - **Es falsa**: una punta de cuarenta metros no hace una onda de cien delante de un macizo de mil quinientos.
- **La de 43 km al 106°, frente a Güímar.** Por la línea del viento no tiene relieve ni delante ni detrás, y su subida,
  116 m, tampoco es una onda: es una meseta lisa, de 88 a 116 m a lo largo de cincuenta kilómetros, sin crestas.
  - **De lado**, a 25 o 45 km por el oeste, está la ladera sureste de Tenerife.
  - **La tapa** llegaba de lado solo a 15 km.
  - **Cerca de crítico la capa somera se abre de lado**: la ecuación `(1 − F²)·∂²/∂x² + ∂²/∂y²` la estira por
    `1/√(1 − F²)` a lo ancho, como en Prandtl y Glauert, y es la región de fuera de Esler y otros. Con treinta nudos son
    64 km.
  - **Es falsa**: en ese flanco el alisio acelera (AEMET, guía de GCTS, p. 15), y en la capa somera lo que acelera
    adelgaza, no sube.

Las dos se quitan en su causa, en `mirarLoQueRodea`:

- a los lados, la tapa llega a `RADIO_DE_LA_CUMBRE/√(1 − F²)`;
- lo de detrás cuenta como sotavento solo si es por lo menos tan alto como lo que hay delante y a los lados.

Medido por separado, cada cambio quita la suya:

- lo de lado quita la de Güímar;
- lo de detrás quita la de Gran Canaria y las tres pequeñas a sotavento de Anaga que la H261 daba por explicadas.
  Las tres están entre la punta de Anaga, detrás, y la costa este, más alta, delante, que es el flanco por el que la capa
  rodea la isla y acelera.

**Con treinta nudos, de cinco lentes a ninguna; con veinte, ninguna antes y después.** La cota de la tapa sigue siendo
la de una dimensión. Con la de tres no cambiaba nada en Tenerife, pero en la meseta de las pruebas, con veinte nudos,
destapaba la capa amontonada a 38 km delante (de 22 a 89 m).

**En el navegador**, `ver-lenticulares.mjs` con la Intel y el campo del juego: con treinta nudos, **ninguna** (en la
H261, tres: las de 42 y 49 km a sotavento de Anaga y la de 90 km junto a Gran Canaria); con veinte, ninguna, como en la
H261. Los dos dan el `✗` de «con este parte no sale ninguna lenticular», que está escrito para el parte del sombrero.

**Lo que cuesta.**

- **Una vez por campo**: el trozo de lo que rodea la capa y el salto hace ahora dos cosas más. Los máximos de lado llegan
  más lejos, por duplicación, y hay una pasada por la caja del relieve para poner el salto.
- **En Node, con el relieve de Tenerife**, tres tiradas alternas de ocho cuentas: el trozo pasa de 4,0–4,5 ms a 4,0–5,1
  (el más, con treinta nudos), y la cuenta entera, de 66–109 ms a 70–99 en 29 a 31 trozos. Lo que se mueve cabe en lo
  que cambia de una tirada a otra.
- **En cada fotograma**, una lectura más en la rejilla: un millón de lecturas del rotor pasan de 45–46 ms a 61–62 con
  el salto, unos 15 ns por fotograma.

**En el navegador**, `verificar-rendimiento.mjs tenerife-norte` con `OGA_GPU=1` (la Intel) y el parte de veinte nudos,
después: todo dentro del límite (33,3 ms) y sin `✗`, sin funciones repetidas en un refresco ni materiales
recompilados, y ninguna lenticular. Medianas a ×4: puesto 10,8 ms, aire 12,7, crucero 11,5 y la bandada 12,7. Los p95 a
×4: 13,7, 15,7, 28,4 y 17,6. En la H261 eran 10,3, 12,5, 10,7 y 12,3, y de p95 13,2, 17,0, 14,6 y 17,0. Lo que sube
cabe en lo que cambia con la máquina cargada, y el p95 de crucero es un pico de esa tirada: en el crucero el salto no
lee más que en el puesto. La cuenta del campo del juego, repartida en sus trozos, 143,8 ms (en la H261, 121,9). En Node,
alternando los dos árboles, no se mueve fuera de lo que cambia de una tirada a otra, así que la diferencia es de la
máquina.

**Las pruebas.** Las nuevas van en `salto-de-la-capa.test.ts`:

- **El diagrama en sus esquinas**:
  - San Vicente: con `F` = 0,33, ni salto ni estela con el monte de 600 m, y salto con el de 1000;
  - con veinte nudos salta desde 214 m: una loma de 180 m, no; la de Anaga, sí;
  - casi en crítico, cualquier relieve; con `F` muy pequeño, nunca antes que en una dimensión.
- **Lo que sacude**:
  - con el caso de Rotunno y Bryan, su viento medio y su energía;
  - el ondulado no sacude;
  - alrededor de la meseta, a sotavento de la falda y no delante ni sobre la meseta; entero hasta la base de la
    inversión y a cero en su techo;
  - sin inversión, ningún salto y la onda número a número la de antes.
- **En el meneo**:
  - sin salto, número a número lo de antes, con tres aires sacados del árbol de la H261;
  - sin sumarse a la mecánica, al camino ni al rotor;
  - continua.
- **Las lentes**: a los lados de la meseta con treinta nudos, nada de onda, y la capa sí sube; con una punta de costa de
  50 m detrás, nada de onda delante de la meseta.

En el árbol de la H261 fallan 13 de las 14. La que pasa guarda lo de antes, que es lo que tiene que hacer. De las 13:

- las lentes: 30,1 m de onda al lado y 191,7 m delante de la punta, contra menos de uno;
- el diagrama: `saltaDesde` no existe, y el de una dimensión pone salto en el monte de 600 m;
- lo que sacude: `sacudeElSalto` y `salto` no existen;
- en el meneo, el salto no cuenta: 1,78 y 2,0 en vez de 2,2.

Las de lo tocado —las que leen `ondas`, `turbulencia`, `game.ts` o `dev/sondas.ts`— pasan sin tocar ningún umbral: 52
ficheros y 1185 pruebas.

**Y el vuelo entero**, `verificar-vuelo-entero.mjs tenerife-norte guyrami 3 jaz-20` con la tarjeta de verdad:

- **Sin parte** (el del día, 040/12 kt con el techo a 900 m): 71 de 71 comprobaciones y las mismas 4 sin medir que
  desde la H253.
- **Con el parte de veinte nudos** (`03020KT … SCT025`), **70 de 71** en el árbol de esta enmienda. Repetido, **73 de
  74**: esa vez alguien se fue al aire y se midió una más. Falla las dos veces «la final llega estabilizada a su
  puerta»: a 500 ft, bajando a 5,1 m/s de media la primera, y a 6,5 m/s y 5,9° cruzado la segunda. El límite del banco
  es 5,08.
- **El mismo vuelo con el mismo parte en el árbol de la H261**: 71 de 71, bajando a 4,8 m/s.

La causa, por descarte y no instrumentada en el navegador (el banco no apunta el meneo): lo único del aire que cambia es
el salto. En Node, con veinte nudos, a 300 m del suelo y de 3 a 6 km al sureste del campo —el tramo base y la final de
la 30— el salto sacude de 1,0 a 1,7 m/s. A esa altura la mecánica es de 1,12 con una rugosidad de 0,1 y de 1,72 con la
muy rugosa: donde el suelo es menos rugoso, el salto pasa la ligera a moderada. Es el sitio y el viento del AIP, «strong
turbulence and windshear on the approach (short final position) and THR 30», y del «Chupón de Machado». El banco pide la
final estabilizada con ayuda, y con esto no llega. No se ha tocado.

**Lo que no está**, y queda apuntado en el #35:

- **Lo fuerte de un salto débil.** La proporción de Rotunno y Bryan es la de un salto estable tras una cresta de dos
  dimensiones, y aquí se usa alrededor de islas. Con esta cuenta, la lámina de su salto llega con `F` = 4,7 y pierde el
  46 % de su energía; la del de Anaga, con 2,1, pierde el 11 %. Aquí solo los separa el reparto del ondulado al débil.
  Si lo que sacude fuera con lo que disipa, `g'·ΔH`, con la misma proporción que en su caso, el de Anaga sacudiría
  0,85 m/s en vez de 1,40. Ninguna fuente leída lo decide, y es lo que decide el `✗` del vuelo entero: con esas seis
  décimas, el 1,7 del tramo base de la 30 se quedaría en 1,03, por debajo de la mecánica, y no añadiría nada.
- **El diagrama, de monte bajo.** El `Γ₋` de Esler y otros es teoría de `M` pequeño. Se comprobó con los tres montes de
  San Vicente y no con el diagrama de Schär y Smith, que sigue sin poderse leer.
- **El salto, por la línea del viento.** Se busca en una dimensión y vale solo donde el diagrama lo pone. Los saltos de
  los flancos de la isla que asoma salen de las líneas que cruzan sus faldas más bajas, no de una cuenta de dos
  dimensiones.
- **El viento bajo el salto**: ni el de la lámina que baja deprisa por la ladera ni el que va al revés en el rodillo.
  La manga y la torre siguen con el del parte.
- **La cortante**: la de la línea de convergencia de Tenerife Sur y la de la corta final de Los Rodeos (#82).
- **Sobre el mar** el salto también sacude: la fuente es de capa somera y de un fondo sin rozamiento, y no pide el
  suelo.
- **La Gomera**, medida desde la rejilla de Los Rodeos, cerca de su borde; en su propio escenario la rejilla se centra
  en ella.
- **Lo de delante de la isla, a lo largo del viento**, sigue estirado por `1/√(1 − F²)` como en la H261, aunque la
  capa somera se estira de lado y no a lo largo. Lo que tapa ahí es la capa amontonada de todas formas.
- **Lo que no entró** (fuera del encargo): la racha del parte, los tirones de #198 y el viento que cambia con la
  altura.
- **Frases**: ninguna nueva. El salto sube el meneo, y con él el cartel del cinturón y lo que ya se dice de los baches.
