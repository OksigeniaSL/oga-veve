# 0022 — El relieve fino donde el horizonte lo alisa: parches, y los lagos como agua

Fecha: 2026-10-27
Estado: aceptado · añade orígenes de datos de terreno al mundo que se vuela
(ADR 0003, 0005, 0006 y 0010); no cambia el de los mapas finos ni el de los
horizontes

## Contexto

El inventario de lo que se reconoce desde las rutas del juego —las fichas de
los sitios con modelo, `data/sitios/README.md`— midió el relieve que de verdad
se carga contra la cota real de cada sitio, y salió esto:

| Sitio | El juego | De verdad |
|---|---:|---:|
| El Teide | 3.648 m | 3.715 m |
| Pico Viejo | 3.045 m | 3.135 m |
| Roque Nublo | 1.656 m | 1.813 m |
| Roque de Agando | 995 m | 1.250 m |
| Timanfaya | 434 m | 511 m |
| Tajogaite | 947 m | el cono de 2021 no existe |
| El río al pie de Itaipú | 175–203 m | 105 m |

La causa es la misma en todos: **caen en el mapa del horizonte**, que va a una
muestra cada trescientos metros en Canarias y cada kilómetro y setecientos en
Paraguay (ADR 0010). A esa escala una cumbre se queda sin punta, un roque de
ciento cincuenta metros de ancho es una loma, y el cañón del Paraná —quinientos
metros de ancho y cien de hondo— una rampa por la que la presa de Itaipú, ya
modelada, asoma entre veintidós y cincuenta metros de sus ciento noventa y seis.

Y aparte, el agua: cada mundo tiene una lámina a una cota (ADR 0010), y lo que
está a otra se queda en foto. El lago Ypacaraí, a 63 m, y el embalse de Itaipú,
a 220, eran foto en llano.

## Decisión

### Parches de relieve fino, en la rejilla de cada horizonte

Un **parche** es un recuadro de unos kilómetros alrededor de un sitio, en una
rejilla de grados a veinte o treinta metros por muestra (`data/terrain/
parches/`, unos cien a setecientos kilobytes cada uno, en el repositorio como
los demás relieves). Lo saca `scripts/relieve-fino.mjs`, que guarda lo bajado
en `datos/relieve-fino/`, fuera de git.

Al construir el horizonte de un mundo, **los cuadros del horizonte que caen
enteros dentro de un parche se parten** en `s × s` cuadros pequeños, con `s`
sacado de dibujar a unos cuarenta metros en Canarias y sesenta o noventa en
Paraguay (`world/parches-de-relieve.ts`). Van en **la misma malla** que el
resto del horizonte, así que llevan la misma foto, las mismas teselas, la misma
curva de la Tierra y el mismo material, sin que nada de eso se entere.

- **Sin costuras.** En el borde de lo refinado manda el horizonte: cada nudo
  pequeño del cerco lleva la cota del mapa lejano interpolada, que en un lado
  de cuadro es la recta entre sus dos nudos —el lado del triángulo de al
  lado—. Hacia dentro se pasa al parche a lo largo de un kilómetro.
- **En cualquier mundo que lo cubra.** El Teide sale igual desde Los Rodeos,
  Gran Canaria o La Gomera, cada uno con su rejilla y su proyección.
- **La física pisa lo que se ve.** Fuera del mapa fino, `sampleHeight`
  pregunta al parche antes que al horizonte.
- **Lo llano se junta** como en el resto del horizonte (`malla-lejana.ts`): el
  potrero de alrededor de Itaipú no cuesta triángulos.

### Las fuentes

- **Canarias: el MDT05 del PNOA-LiDAR** (IGN, CC BY 4.0), el mismo de los
  mapas finos de Los Rodeos y La Palma, por el WCS del IDEE: el Teide y Pico
  Viejo, el Roque Nublo y el Bentayga, el Roque de Agando y Timanfaya.
- **Tajogaite: el MDT05 es anterior a la erupción de 2021.** No se encontró un
  MDT del IGN posterior que se pueda bajar (el centro de descargas del CNIG no
  contestó desde aquí, y el WCS sirve el de antes). Lo que sí hay es el
  **modelo de elevaciones de Copernicus EMS, activación EMSN119**: Pléiades
  tri-estéreo del 3 de febrero de 2022, a dos metros, con la referencia
  vertical ajustada por ellos al LiDAR de 2015 (error medio cuadrático en
  vertical de 0,8 m contra los puntos de campo del IGME). Su licencia permite
  reutilizar, adaptar y combinar citando la fuente. Se baja **solo esa
  entrada** del zip de mil megas, por rango. Es modelo de superficie —lleva
  los pinos—, así que manda solo a menos de 1,8 km del cono, donde la ceniza
  lo enterró todo, y se funde con el MDT05 hasta los 2,4 km.
- **Paraguay: Copernicus GLO-30**, la fuente de todos sus relieves: Itaipú con
  el cañón del Paraná hasta pasado el Monday, el entorno del Ypacaraí y la loma
  de las ruinas de Trinidad, que el horizonte ponía entre 139 y 156 m según el
  mundo (están a 159) con un valle de noventa al lado, y su modelo baja diez
  metros de falda.

### Donde hay modelo, el modelo pone la roca y el parche el suelo

El Roque Nublo y el de Agando llevan su modelo (`nublo.glb`, `agando.glb`),
sacado del mismo MDT05 que su parche por encima de una cota —1.690 y 1.060 m—
y afinado donde el MDT05 se queda corto: la cumbre, a su cota publicada, y en
Agando las paredes de pan de azúcar. Con el parche debajo serían **dos rocas**
en el mismo sitio: la del parche, más roma, asomando por donde el modelo no
llega, y las dos turnándose por el fondo de profundidad donde coinciden —la
mitad de los nudos de la roca del modelo quedaban a menos de dos metros del
parche—.

Se eligió que **el modelo ponga la roca y el parche se aparte**: por encima de
esa cota y cerca del roque, el parche baja doce metros **al dibujarlo**
(`asentar` en `world/parches-de-relieve.ts`, anotado en la ficha del parche
como `asientos`). Solo el dibujo: la física y la línea de vista siguen pisando
el suelo medido, que es donde está la roca aunque la dibuje su modelo. La
primera versión hundía también las cotas, y con la roca de Agando doce metros
más baja para la línea de vista, la ventanilla nombraba antes el paisaje.
No al revés, porque el roque que se reconoce del Nublo es un dedo de treinta
metros de ancho y ochenta de alto que no cabe en cuadros de cuarenta, y
porque las cumbres las dan los modelos a su cota publicada. Medido con los
vértices de los dos modelos contra el parche: nueve de cada diez nudos de la
roca quedan a siete metros o más sobre el suelo, y la faja que baja del modelo
hacia el horizonte de antes queda debajo del suelo, que es para lo que era
(`parches-de-relieve.test.ts`, «el asiento de los roques»).

Los **Saltos del Monday** van con el mismo mecanismo y su propio hundido: su
modelo trae el suelo hasta los 290 m —el río a su cota, las paredes de basalto
y la caída de cuarenta metros en los dos labios—, y el parche, a treinta
metros por muestra, deja la caída en una rampa de sesenta a noventa que asoma
por el pozo. Bajo él, el dibujo baja cuarenta y cinco metros en 220 m y
vuelve a su sitio a los 300. Para que el horizonte de todos los mundos lo
refine de verdad, el parche de Itaipú llega más allá: en el de Asunción, a dos
kilómetros por muestra, se pierden casi seis kilómetros por cada borde, y con
el recuadro de antes los saltos quedaban a tres.

Y **más basto cuanto más lejos de casa** (`LEJANIA`): el paso de dibujo crece
con la distancia del parche al centro del mundo, un metro por cada dos
kilómetros. El Teide desde Gran Canaria, a 130 km, va a 62 m y no a 45; Itaipú
desde Asunción, a 300, a 150. A esa distancia un píxel cubre más.

### Los lagos, con su lámina

Cada lago es **una lámina a su cota** con el contorno de OpenStreetMap
(`data/terrain/lagos.json`, por la API de OSM y no por Overpass): el Ypacaraí
a 63 m —la mediana de Copernicus dentro del contorno— y el embalse de Itaipú a
220 —su nivel normal de explotación; Copernicus mide 219—. Con el material del
mar del juego, menos una cosa: no pregunta a los mapas de orillas, que son del
agua de casa; su orilla es su contorno (`world/lagos.ts`).

Debajo, el relieve mide la lámina como suelo, y el agua y el suelo a la misma
cota se turnan de lejos. Así que el fondo de cada lago **se hunde al
dibujarlo**, como el mar del horizonte: quince metros, sin bajar del agua de
casa. Y lo mismo el río de casa dentro de un parche: bajo Itaipú el Paraná va
a 102-105 m y el agua de Guaraní a 105; se hunde diez —lo que el agua de casa
todavía cuenta como suya, para que el avión flote en ella— y el mapa de orillas,
que va a kilómetro y setecientos, dice «agua» en los cuadros refinados que
tienen río, y el fondo de profundidad hace la orilla.

## Lo que se descartó

- **Afinar los mapas del horizonte enteros.** Llevar el de Guaraní de 1,7 km
  a sesenta metros es multiplicar por ochocientos sus muestras para ver mejor
  siete sitios.
- **Una malla aparte encima del horizonte**, como calcomanía: tendría que
  seguir a la de debajo o morderse con ella, y llevar su propia foto, sus
  teselas y su curva. Es lo que ADR 0018 ya descartó para la ortofoto.
- **Meter el parche en el mapa del horizonte**, remuestreado: a trescientos
  metros por muestra el Teide vuelve a perder la punta.
- **Quitar el hito de Tajogaite.** Con el modelo de EMS el cono está; ver
  abajo lo que mide.

## Consecuencias

- La cima del Teide pasa de 3.648 a 3.700 m; Timanfaya, de 434 a 504; el río
  al pie de Itaipú, de ~180 a ~105, y la presa asoma entera; las ruinas de
  Trinidad, a 159 en todos los mundos. El Roque Nublo y el de Agando, a su
  cumbre con su modelo (1.813 y 1.246,7), sobre el suelo del parche.
- **Los Saltos del Monday caen dentro del parche de Itaipú**, con el río a su
  cota de verdad —unos 160 m encima del salto y 117 debajo— y su asiento para
  el modelo del salto y el cañón reales. El primer modelo, hecho para el
  horizonte de antes —el río como una piel sobre los 189 m de Guaraní—,
  quedaría flotando y no entra.
- **Tajogaite queda a unos 1.060-1.070 m**, que es lo que miden los dos
  modelos de EMS (diciembre de 2021 y febrero de 2022). OpenStreetMap le da
  1.120. Se pone lo medido, y se dice aquí y en los créditos.
- **Lo que cuesta**, medido con `scripts/medir-mundo.mjs` (CPU ×4, la Iris Xe
  del portátil, JAZ 90), antes y después:

  | Mundo | Triángulos en el campo | Mallas | Fuera del montón |
  |---|---:|---:|---:|
  | Guaraní (Itaipú, Ypacaraí) | 805k → 874k | 42 → 46 MB | 69 → 75 MB |
  | Los Rodeos (Teide, Nublo, Agando, Tajogaite) | 566k → 674k | 52 → 56 MB | 92 → 97 MB |
  | Asunción (Itaipú, Ypacaraí) | 1.196k → 1.271k | 41 → 44 MB | 71 → 77 MB |

  Las texturas no cambian: los parches usan la foto que ya había. Por parche,
  entre catorce mil triángulos (Agando) y cincuenta mil (el Teide visto desde
  La Palma); ver `parches-de-relieve.test.ts` para cómo se ponen. **Los
  tiempos de cuadro no se pudieron medir bien**: el portátil estuvo a carga
  de 15 a 43 con otros trabajos encima, y entre dos vueltas de la misma
  variante el cuadro iba de 30 a 150 ms. Alternando antes y después, en la
  primera tirada (carga 43) la mediana de después salió más lenta en cuatro de
  los nueve sitios de medida, y en la segunda (carga 15-25) más rápida en
  cinco de seis: el ruido es mayor que lo que se mide, y queda por repetir con
  el portátil en reposo. Por la medida que cuenta `buildFarMesh` en `terrain.ts`
  —doscientos cincuenta mil triángulos de horizonte más, de 11,3 a 11,5 ms
  con la CPU ×4—, cien mil son menos de una décima.
- La atribución de Copernicus EMS va en la pantalla de créditos, con las de
  Copernicus GLO-30 y el IGN, y en `CREDITOS.md`.
- **Lo que no hace**: los mapas finos de casa no se parchean (ninguno de estos
  sitios cae en uno), y un parche no se pone sobre el mapa fino de un vecino.
  Un lago dentro del mapa fino de casa saldría con su lámina pero sin hundir
  el fondo. Hoy no hay ninguno.

## Enmienda H247 (10-12-2026): el borde del mapa fino, fundido con el de fuera

**Lo que pasaba.** Pasado el borde del mapa fino de casa, lo que se pisa y lo que se dibuja es el mapa de fuera: el
horizonte, a trescientos metros por muestra, con sus parches donde los hay. En una ladera una muestra de trescientos
metros yerra decenas, y al cruzar el borde el suelo saltaba. Medido sobre tierra a lo largo de toda la costura
(`scripts/ver-costura.mjs`, enmienda H246 del ADR 0011): 141,5 m en cuatro metros en La Palma, 139,4 en Los Rodeos,
49,3 en El Hierro, 37 en Tenerife Sur, 35,9 en Asunción y 29,2 en Yvytu Rape.

**La decisión.** El mapa fino se funde con el de fuera en una franja de dos kilómetros por dentro de su borde
(`Terrain.fundirElBorde`, `FRANJA_DEL_BORDE`): entero el fino a dos kilómetros del borde, entero el de fuera en el
borde, con un paso suave que es llano en sus dos puntas, así que al cruzar el borde el suelo sigue con la pendiente del
de fuera. Se escribe en el mapa de alturas antes de mallar: la malla, el agua y `sampleHeight` leen lo mismo, y lo que
se pisa es lo que se dibuja a los dos lados de la costura. El mapa fino de una isla vecina, que no trae horizonte, se
funde igual con el horizonte de casa, preguntado donde cae (`MundoVecino`, `cotaDelHorizonteEn`).

**Lejos de las pistas.** La prueba (`terrain.test.ts`, «el borde del mapa fino») compara nudo a nudo, en los campos con
horizonte, la malla fundida con la del mapa fino solo: ningún nudo cambiado puede estar fuera de la franja ni a menos de
dos nudos de una pista, calle o plataforma, y la cota de la pista y la de cada umbral tienen que salir iguales al
centímetro.

**Lo que se pierde.** En la franja el detalle del mapa fino se va apagando hacia el de fuera: a un kilómetro del borde
queda la mitad, y en el borde nada, que es lo que ya se veía pasado él. En la costa, donde el mapa de fuera pone la
orilla en otro sitio que el fino —a trescientos metros por muestra puede caer un cuadro más allá—, la orilla de la
franja se va hacia la suya.

**Medido con el arreglo**, la misma costura con `ver-costura.mjs` en el juego (GPU Intel Iris Xe): el suelo salta como
mucho 6,2 m en cuatro metros en La Palma (antes 141,5), 5,7 en Los Rodeos (139,4), 3,7 en El Hierro (49,3), 1,2 en
Tenerife Sur (37), 0,1 en Asunción (35,9) y 0,2 en Yvytu Rape (29,2). Lo que queda es la pendiente del propio mapa de
fuera en esos cuatro metros, no un escalón: los peores caen en la costa (a 96 m en La Palma, a 37 m en El Hierro), donde
la cara que baja al mar hundido del horizonte pasa de uno en pendiente. Medido en el borde mismo, a un decímetro de cada
lado y en cada nudo, la prueba lo pone por debajo de un metro en todos los campos con horizonte. En la foto, desde fuera
y a novecientos metros de la costura de La Palma, la cuña de caras rectas que asomaba en el borde ya no está.

**Y la foto, en la misma franja (H248).** El cambio de foto en el borde —la del mapa fino, a ocho metros por píxel, a la
de la malla de fuera, a diecisiete en la de en medio y a setenta en la del horizonte— era una raya recta en el suelo. Se
funde igual: en el sombreador del terreno fino entra poco a poco la foto de la malla que linda de verdad con el borde —la
de en medio si el anillo está partido—, con su exposición, hasta ser la única en el borde (`Terrain.fundirLaFotoCon`,
dentro de `FRANJA_DEL_BORDE`). Se lee con una cuenta afín de la posición, que es lo que es la proyección de la foto, así
que en cada nudo del borde sale lo mismo que pinta allí la malla de fuera: la prueba lo compara triángulo a triángulo a
una millonésima. Es el fundido que ya llevaba el mapa fino de las islas vecinas contra el horizonte de casa, llevado al
terreno para que valga en los dos; y el vecino funde ahora con la malla de casa que linda con él, la de en medio si su
mapa cae entero dentro. Ni mallas nuevas ni transparencias, que debajo está el horizonte con otro relieve; lo que se pisa
y la manta fina no cambian. Cuesta una lectura de textura más en la franja y ninguna fuera: con la GPU Intel, en
Tenerife Norte a ×1, la tarjeta tarda 1,78 ms por cuadro en el puesto (antes 1,92), 2,08 en el aire (2,21) y 2,09 en
crucero (2,20), dentro del ruido entre tiradas. Donde hay teselas puestas —las de PNOA en Canarias y las de Sentinel-2
en Paraguay— pintan encima de las dos mallas por igual y la foto de debajo no se ve; el fundido es lo que queda a la
vista donde no llegan o mientras no han llegado. Por eso la diagonal que se ve en Asunción, desde fuera y a novecientos
metros de la costura, no es este borde: con las teselas sale igual antes y después del fundido, sin ellas no está, y el
mosaico de Sentinel-2 no tiene costura en ese sitio: sale de cómo se dibujan las teselas, no de las fotos de debajo.

**Por fotograma no cuesta nada**: es el mismo mapa de alturas con otras cotas. La ladera deja de fundir nada por su
cuenta (enmienda H246 del ADR 0011) y lee el suelo tal cual. **Al cargar**, una pasada por la franja: medida en Node
en los diecinueve campos, de 2,6 a 6,3 ms (mediana de cinco), entre el 1 y el 3 % de lo que tarda en montarse el
`Terrain` entero (de 161 a 491 ms).

La franja depende de cómo se monte el campo —con su horizonte, con el de casa si es vecino—, y por eso la huella del
pavimento horneado la deja fuera: ver la enmienda H247 del ADR 0028.
