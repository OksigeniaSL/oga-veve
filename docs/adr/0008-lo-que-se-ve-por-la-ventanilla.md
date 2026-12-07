# 0008 — Lo que se ve por la ventanilla

Fecha: 2026-09-19
Estado: aceptado; la lista y las palabras, sustituidas por el ADR 0013

## Contexto

Con el ADR 0007 aparecieron los vuelos de verdad: cincuenta o sesenta
kilómetros de una isla a otra, diez o quince minutos de reloj. Y con ellos
apareció lo que no se había tenido nunca, porque nunca había habido sitio para
que apareciera: **el rato muerto**.

Contado al decidir por dónde seguir:

> «Durante los vuelos largos pueden pasar cosas, entretener a la niña que vuela
> mucho rato y al adulto que quiere más acción.»

Y antes, sobre a dónde va esto:

> «Quiero sobrevolar más zonas, contar historias, cambiar de época.»

El circuito no tiene rato muerto: se despega, se vira cuatro veces y se
aterriza, y en los tres minutos que dura siempre hay algo que hacer. Una ruta
sí lo tiene, y un crucero en el que no pasa nada durante doce minutos enseña
que volar es aburrido — que es falso y además es lo contrario de lo que este
juego quiere dejar.

## La decisión

Que la comandante señale lo que se pasa por debajo, como en un vuelo de verdad:
«miren por la ventanilla, a la izquierda: Teide, 3.715 metros».

Es la solución más barata de todas las que se consideraron y la única que suma
en las tres direcciones que importan a la vez:

- **Entretiene** sin pedir nada. No hay que apretar un botón ni acertar nada:
  pasa, y quien quiera mira.
- **Enseña geografía**, que es de las cosas que este juego puede dejar sin
  proponérselo — como la llegada que nombra el aeropuerto.
- **Da una razón para mirar por la ventana**, que en un simulador para niños no
  es poco: la tentación es mirar los relojes, y lo que hace a alguien piloto es
  mirar fuera.

Y es la primera pieza de «contar historias», que es a donde va esto: hoy el
nombre y la cota, mañana el sitio con algo que decir de sí mismo.

## Lo que se descartó

- **Misiones en ruta.** Aros que aparecen, cosas que recoger. Rompe la regla de
  que lo que se enseña es real: un vuelo entre Los Rodeos y Reina Sofía no
  tiene aros. Y compite con el paisaje en vez de enseñarlo.
- **Una avería programada.** Da acción, sí, y es exactamente lo que la regla de
  las tres eses no quiere de entrada: dramatizar por entretener. Una avería se
  entrena, y se entrena cuando toca, no para llenar un hueco.
- **Escribir la lista a mano.** Es lo que habría costado veinte minutos, y es
  lo que se rechaza en la regla 4. Un niño que aprenda aquí que ese volcán es
  el Teide tiene que acertar el día que lo vea desde un avión de verdad; una
  lista escrita de memoria acierta casi siempre, que es otra manera de decir que
  falla.

## Cómo está hecho

Tres piezas, separadas para poder comprobar cada una sin volar:

| Pieza | Qué hace |
| --- | --- |
| `scripts/osm-a-hitos.mjs` | Extrae de OpenStreetMap los puntos con nombre que se reconocen desde el aire dentro del cuadro del horizonte, y los versiona en `data/hitos/`. |
| `src/world/hitos.ts` | La geometría: qué hito se ve desde dónde y **por qué lado**. |
| `src/flight/lo-que-se-ve.ts` | El momento: en crucero, con altura, de uno en uno, nunca encima de otra voz y cada sitio una vez por vuelo. |

Tres clases, y ninguna más: **cumbres** de más de mil metros, **islas** y
**pueblos** de más de cinco mil habitantes. Es lo que se reconoce desde un
avión y es lo que OpenStreetMap trae como punto con nombre. Nada de polígonos:
un río es una geometría grande y lo que hace falta aquí es un sitio al que
apuntar.

Con cupo por clase, que es lo que evita el locutor: sin él, Tenerife daba
catorce montañas y ni una isla, porque tiene más cumbres mapeadas que ninguna
otra cosa y ordenar por altura se llevaba la lista entera. Y con ocho
kilómetros de separación dentro de cada clase, que el macizo del Teide trae el
pico, Pico Viejo y Montaña Blanca en un puñado de kilómetros y nombrarlas
seguidas no enseña nada.

**El lado, en flecha antes que en palabra.** La tarjeta lleva una flecha al
borde que corresponde y la figura de lo que es —montaña, isla, pueblo—, así que
funciona sin leer, que es la regla 2. El nombre lo dice la voz siempre y se
escribe a partir del segundo peldaño; la cota, a partir del tercero.

**Y lo dice quien lo diría.** Una avioneta no lleva megafonía ni tiene a quién
hablarle por ella: ahí quien señala el paisaje es la instructora, que va
sentada al lado, y entonces no es «miren», es «mirá». Son los dos registros de
la regla 1 dentro del mismo juego y no se mezclan.

## Consecuencias

- Aparece una razón para que las rutas sean largas, que es justo lo que el
  ADR 0007 dejó abierto y lo que hacía falta antes de estirarlas más.
- Y aparece el sitio donde colgar lo siguiente: un hito con algo que contar de
  sí mismo, un hito de otra época, un hito que solo se ve de noche. La estructura
  ya está; lo que falte será dato, y saldrá de donde se pueda citar.
- Cuesta unos kilobytes por escenario y ni un fotograma: son unos pocos puntos
  y una distancia por fotograma.
- Un escenario sin hitos extraídos no falla: la comandante calla, que es
  exactamente lo que hacía antes.

## Enmienda H191 (07-12-2026): por qué se calla la comandante al bajar, y qué es una milla

### El caso

El juego cumple la cabina estéril desde septiembre: la comandante solo cuenta
cosas en crucero, y al empezar la bajada se calla (`flight/lo-que-se-ve.ts`,
`audio/momentos-de-crucero.ts`). Y desde el peldaño de las cifras la ruta se
mide en millas. Las dos cosas son de verdad, y nadie le decía a quien juega
por qué. Lo pedía el #95.

### Lo real

| Qué | Dónde | Lo que dice |
| --- | --- | --- |
| Fases críticas, FAA | 14 CFR 121.542 (c) y 135.100 (c) | Rodaje, despegue, aterrizaje y todo lo que se vuela por debajo de 10.000 ft, salvo el crucero. Ahí, nada de conversación que no sea del vuelo (b). |
| De dónde sale | 46 FR 5500-5502, 19-01-1981 | La norma nace de accidentes en los que se perdió la disciplina de cabina; cita el Eastern 212 de Charlotte (1974) y la colisión de PSA en San Diego (1978). Pone como ejemplo de conversación no esencial «the passing scenery». |
| El Eastern 212 | NTSB-AAR-75-9, págs. 15 y 20 | Bajando, la tripulación habló de cosas ajenas al vuelo, y esas conversaciones distrajeron y contribuyeron al accidente. |
| Paraguay | DINAC R 91, Enm. 5, cap. A, pág. 8/28 | «Fases críticas de vuelo»: la misma definición que la FAA, con los 10 000 pies. |
| Europa | Reg. (UE) 965/2012, anexo I (30) y (109a), ORO.GEN.110(f), CAT.GEN.MPA.105(a)(9) | Fases críticas sin cifra de altura (carrera, salida, final, frustrada y toma) y procedimientos de cabina estéril. |
| La milla | BIPM, Folleto del SI, 8.ª ed., tabla 8 y nota (d), pág. 127 | 1 M = 1852 m, fijada en Mónaco en 1929; se eligió porque es, aproximadamente, un minuto de arco en la superficie de la Tierra. El nudo es una milla por hora (nota (f)). |
| En la aviación | Anexo 5 de la OACI, 3.2.2 y tabla 3-3, por su trasposición CAAN CAR-5; AIP España GEN 2.1 | La milla náutica y el nudo, unidades fuera del SI admitidas para la distancia de navegación y la velocidad. |

Las fuentes, con sus extractos, se bajaron fuera del repositorio.

### Lo puesto

`src/flight/porques-de-cabina.ts` decide cuándo; el diccionario, qué se dice.

| Porqué | Cuándo toca | Peldaños | Clave |
| --- | --- | --- | --- |
| Cabina estéril | Con pasaje, bajando hacia el destino y por debajo de diez mil pies. En un salto a cuatro mil pies es al empezar a bajar; en un reactor, al pasar los diez mil. Vale hasta 300 m sobre el campo. | Los tres donde explica la instructora | `vuelo.porque.esteril`; con cifras, `vuelo.porque.esterilConCifras` |
| Nudos | La primera vez que hay millas o nudos a la vista en el aire y fuera de la cabina estéril: la flecha del destino, la cuenta del trayecto, la velocidad con unidades de piloto o el panel de cabina. | Solo Taguato: abajo no hay millas, y en el de cabina ya no explica nadie | `vuelo.porque.nudos`, con la tarjeta de la Tierra de perfil y «1 NM = 1852 m» |

Cada porqué se cuenta una vez por sesión, como lo que el aire enseña por el
camino, y en su hueco (`Huecos`): la cabina estéril queda detrás de la bajada
y de los cinturones, no encima. Sin grabación no se pide y no se da por
contado; vuelve a poder tocar en el vuelo siguiente. Callan con una
emergencia, sin motor, de pasaje y con un ejercicio que calla las
explicaciones o la megafonía.

Se cuenta sin regañar: la comandante no se calla porque alguien hizo algo
mal, sino porque cerca del suelo se habla solo del vuelo.

### Las pruebas

`src/flight/porques-de-cabina.test.ts`: cada porqué toca una vez, en su
momento y en su peldaño, y no vuelve en el vuelo siguiente; sin pasaje no hay
cabina estéril que contar, y en la final ya no vale.

### En el banco

De Los Rodeos a La Palma con el JAZ 60 en Taguato, con la GPU y a tiempo
real, con los porqués pedidos sin grabar (`OGA_MOMENTOS=1`): 79 de 79
comprobaciones, y ninguna voz de persona encima de otra.

| Porqué | Toca | Se cuenta | Dónde |
| --- | --- | --- | --- |
| Nudos | 216,6 s | 217,5 s | Subiendo, a 920 m, unos 300 m sobre el campo |
| Cabina estéril | 1327,9 s | 1327,9 s | Bajando, al pasar los 3048 m; la comandante dijo la bajada a 1097,5 s y los cinturones a 1663,6 s |

La cabina estéril cayó donde tenía que caer. Los nudos no: a trescientos
metros recién despegado es justo la fase de trabajo de la que habla el otro
porqué, y la instructora explicaba millas en ella. Se cambió para que los
nudos esperen a estar fuera de la cabina estéril (`enFaseDeTrabajo`), como
lo que se ve por la ventanilla; ese cambio está comprobado en las pruebas y
no se volvió a volar.

## Enmienda H193 (07-12-2026): por qué los dos pilotos no comen lo mismo

### El caso

En los aviones con tripulación de cabina hay servicio a bordo, y la
comandante cuenta cosas en crucero. Faltaba una de las normas que mejor
explican la seguridad aérea entera, la de los platos distintos: quienes
llevan el avión no comen lo mismo, para que una comida en mal estado no deje
a los dos fuera a la vez. Lo pedía el #95.

### Lo real

| Qué | Dónde | Lo que dice |
| --- | --- | --- |
| La autoridad remite a la compañía | CAA británica, guía contra la gastroenteritis de las tripulaciones, v2.0, agosto de 2023, pág. 1 | «Follow company policy on eating crew meals.» La gastroenteritis es la causa más común de merma en vuelo de una tripulación. |
| La práctica y la hora | SKYbrary, «Food Poisoning» y «Pilot Incapacitation» | Platos distintos antes y durante el vuelo, y comer a horas distintas, con media hora como mínimo entre los dos pilotos a los mandos. Lo llama «common practice». |
| Una norma escrita, militar | Ministerio de Defensa británico, JSP 456, parte 2, vol. 2, cap. 17, párrafo 1709, pág. 2 | Comidas distintas para piloto y copiloto, en tierra y en el aire. |
| El caso | Japan Air Lines, 3-02-1975, de Anchorage a Copenhague; Eisenberg y otros, The Lancet, 1975 | Un desayuno contaminado enfermó a 196 de 344 pasajeros. Los pilotos habían comido otra cosa y aterrizaron. El informe propuso comidas distintas hechas por cocineros distintos, y muchas compañías lo adoptaron. |

No se ha encontrado una regla de la FAA ni de EASA que obligue a comer
distinto: lo que hay es la política de cada compañía en su manual de
operaciones. Por eso la frase no lo presenta como una ley. Las fuentes, con
sus extractos, se bajaron fuera del repositorio.

### Lo puesto

Lo cuenta la instructora y no la comandante. Pasa en la cabina de mando, que
es donde están ella y quien vuela, y la comandante le habla al pasaje: un
piloto que anuncia por megafonía lo que comen los pilotos no es lo que se oye
en un vuelo de verdad. Va como un tercer porqué de
`src/flight/porques-de-cabina.ts`, con las mismas reglas que los dos de la
H191, y nada de lo que cuenta la comandante en crucero cambia.

| Porqué | Cuándo toca | Peldaños | Clave |
| --- | --- | --- | --- |
| Platos distintos | Con tripulación de cabina, un minuto y medio después de anunciarse el servicio (`CON_EL_SERVICIO_EN_MARCHA`), en crucero, sin haber empezado a bajar y fuera de la cabina estéril. | Los tres donde explica la instructora | `vuelo.porque.platos`, con dos platos de perfil en la tarjeta, uno con fruta y otro con pescado |

El juego no tiene una puerta de cabina que se abra, y lo más parecido a «el
servicio llega a la cabina de mando» es el servicio ya en el pasillo. Un
minuto y medio deja atrás el anuncio de la tripulación, y en un salto entre
islas todavía cae antes de la bajada. Sin servicio no hay nada que contar, y
eso incluye todo avión sin tripulación de cabina.

Una vez por sesión, en su hueco (`Huecos`) y solo con su grabación. La
frase dice lo que hay, que a cada piloto le toca un plato distinto, y el
porqué en una línea: que nunca falle todo a la vez. La hora distinta no se
cuenta, para quedarse en corto.

### Las pruebas

`src/flight/platos-distintos.test.ts`: se cuenta una vez, en un vuelo con
servicio y no sin él, con el servicio ya en marcha y en crucero; no vuelve en
el vuelo siguiente; con el crucero entero en fase de trabajo no se cuenta, ni
con la bajada ya empezada; va en los tres peldaños de abajo, y el juego lo
pide con el servicio de su vuelo y con su dibujo. Contra el árbol de antes
del cambio, falla.

### En el banco

No se ha volado el vuelo con servicio en el navegador: el JAZ 90 de Tenerife
Norte a Gran Canaria con `OGA_CRUCERO=420` y `OGA_MOMENTOS=1` no encontró
sitio en la máquina en dos intentos. Queda por ver a qué hora del vuelo cae
y con quién se cruza en el hueco.

## Referencias

- ADR 0007 — volar a otro aeropuerto: de dónde salen los vuelos largos.
- ADR 0006 — el mundo de verdad: por qué los datos se extraen y se versionan.
- ADR 0004 — licencias: la ODbL de OpenStreetMap, anotada en `CREDITOS.md`.
