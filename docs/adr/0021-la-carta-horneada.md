# 0021 — La carta: el relieve, el mar y el suelo, horneados por región

Fecha: 2026-10-26
Estado: aceptado · añade un origen de datos de terreno para los mapas; no
toca el del mundo que se vuela (ADR 0003, 0005 y 0006)

## Contexto

Enrique aprobó que la cara del juego sea **la carta aeronáutica**: papel de
aviación de verdad, con las tintas hipsométricas del relieve, el sombreado, la
cubierta del suelo, el mar con sus veriles, el aeródromo de la OACI y la rosa
con su declinación. La hoja de estilo es la de la dirección de arte, sobre la carta 1:500 000
de ENAIRE, hoja GC Canarias 2025.

El relieve que ya tiene el juego no sirve para eso. Son mapas por escenario
—el fino y el del horizonte, Copernicus GLO-30 y el MDT05 del IGN—, de
dieciocho a trescientos kilómetros alrededor de cada campo, sin mar debajo del
agua. La carta del hangar pide el Paraguay entero (mil kilómetros), las siete
islas con el fondo del Atlántico entre ellas, y Madrid por Cuatro Vientos. Y
pide lo que el terreno del vuelo no sabe: si un monte es seco o húmedo.

## Decisión

### Tres fuentes nuevas, todas con licencia comprobada

- **El relieve y el fondo del mar: ETOPO 2022** de NCEI/NOAA, a 15″ (unos
  460 m). Obra del Gobierno de los Estados Unidos, dominio público; se pide
  citarlo (doi:10.25921/fd45-gt74). Trae tierra y batimetría en el mismo
  fichero, que es lo que hace falta para los veriles de 200, 1000 y 2000 m.
  En tierra, ETOPO 2022 se apoya en el propio Copernicus, así que no
  contradice al relieve del vuelo.
- **La cubierta del suelo: ESA WorldCover 2021 v200**, CC BY 4.0, con la
  atribución que lleva el propio fichero. Se leen las vistas reducidas que
  trae cada GeoTIFF por dentro, de 300 a 600 m por píxel: de cada tesela de
  tres grados se bajan unos cientos de kilobytes y no los cien megas enteros.
- **La lluvia del año: CHELSA V2.1**, bio12 de 1981-2010, CC0 (comprobado en
  la ficha de EnviDat). WorldCover dice «árboles» y no si son el monte seco del
  Chaco o el húmedo de Itapúa; la lluvia lo dice, y con ella se reparte el
  tinte entre el húmedo y el seco de cada región.

La costa y el contorno del país siguen siendo los de Natural Earth, los mismos
que se trazan encima: así la costa pintada y la trazada coinciden.

### Horneado fuera del juego, una imagen por región y por fuerza de sombra

`scripts/carta-hornear.mjs` (`npm run carta`) baja lo que haga falta a
`datos/carta/` —fuera de git— y pinta cada región en un WebP: rampa en
peldaños de pies, cubierta multiplicada a su fuerza, sombreado del noroeste,
mar en cuatro azules con sus veriles, punteado y juncos. Sin dependencias: el
lector de GeoTIFF es el de `copernicus-a-relieve.mjs`, ampliado a tiras y a
vistas reducidas.

Dos imágenes por región porque la hoja pide el sombreado más fuerte para los
de cuatro a seis años (0,46 frente a 0,38), y hornearlas sale más barato que
componer la sombra en la tablet.

Lo que cambia por peldaño —las letras, las cifras, la radio— no se hornea: se
dibuja encima (SVG y HTML en el hangar, lienzo en el plano del vuelo).

### Cuánto pesa

| Región   | Tamaño       | Normal | Pequeños |
| -------- | ------------ | ------ | -------- |
| Canarias | 1397 × 630   | 31 KB  | 32 KB    |
| Paraguay | 1320 × 1395  | 49 KB  | 57 KB    |
| Madrid   | 536 × 450    | 14 KB  | 16 KB    |

No entran en la precarga: se bajan al abrir la carta de su región.

## Consecuencias

- Cambiar la rampa, los tintes o el sombreado es cambiar `src/ui/carta/estilo.ts`
  y volver a hornear; el juego lee el mismo fichero.
- El volcán de la hoja (los malpaíses con su punteado) **no sale**: WorldCover
  mete la lava reciente en «suelo desnudo», igual que el ocre de Fuerteventura,
  y sin otra fuente no hay forma honrada de separarlos. Queda preparado —clase
  100, musgo y liquen— por si una versión lo distingue.
- Si se añade un campo fuera de las tres regiones, hay que añadir su región y
  hornearla; mientras, su carta sale vacía como la de un escenario inventado.

## Enmienda H22c (17-11-2026): las radioayudas y el descargo

La carta ya llevaba en el calco de la radio las frecuencias del AD 2.18 de
cada campo (`world/frecuencias-publicadas.ts`). Le faltaban las radioayudas
(#75) —sin ellas el quinto escalón de #78, «las balizas invisibles», no
existía— y el descargo que #74 pedía y no aparecía en ninguna parte.

### Los datos: el AD 2.19 de cada campo, transcrito

`world/radioayudas-publicadas.ts`, con el mismo criterio que las frecuencias:
cada fila como la imprime su AIP —«117.700 MHz» y «283212.6N» en España,
«115.9MHZ» y «S25°14’39’’» en Paraguay—, con su página, y las coordenadas
pasadas a grados al cargar para que lo copiado se coteje letra a letra.

- **España**: AIP de ENAIRE en inglés, AD 2 de cada campo, apartado 2.19,
  bajado el 17-NOV-2026 con el índice en «29-OCT-26 (Incorporados AIRAC 10/26
  and AMDT 412/26)». Las páginas, cada una con su enmienda: AD 2-GCXO-10
  (AIRAC 10/26), AD 2-GCTS-10 y -11 (AIRAC 10/26), AD 2-GCLP-14 y -15 (AIRAC
  09/26), AD 2-GCRR-9 y -10 (AMDT 412/26), AD 2-GCFV-10 (AMDT 408/26),
  AD 2-GCLA-9 (AIRAC 09/26), AD 2-GCHI-8 (AIRAC 05/26), AD 2-GCGM-7 y -8
  (AMDT 408/26), AD 2-LECU/LEVS-8 (AIRAC 07/26) y AD 2-LEMD-16 a -18 (AIRAC
  10/26).
- **Paraguay**: AIP de la DINAC, paquete de la AMDT AIRAC 02/2026, el mismo
  de las frecuencias: AD 2.1-8 (Asunción), 2.2-8 (Guaraní), 2.3-8
  (Mariscal Estigarribia), 2.4-8 (Pedro Juan Caballero), 2.5-7
  (Encarnación), 2.6-7 (Concepción) y 2.8-7 (Pilar, la tabla entera en NIL).
  La tabla de la DINAC no dice a qué pista sirve cada ILS; lo dice el título
  de su carta: «ILS or LOC Z RWY 20» (AD 2.1-15), «ILS Y RWY 23» (AD 2.2-12)
  e «ILS OR LOC Z RWY 20» (AD 2.5-9). Mariscal Estigarribia publica el ILS
  IMCL sin carta: la 01 sale de dónde pone el AIP sus dos antenas, y así lo
  dice su nota.
- **Ayolas** solo está en el AD 3, sin apartado de radioayudas; **Yvytu
  Rape**, en ningún AIP.
- **Fuera**: los TACAN militares de Gando (TGN) y Lanzarote (TLZ), como las
  frecuencias militares; y las observaciones de cobertura, que son de
  planificar un vuelo, no de la caja de una carta.

Los VOR y NDB de ruta que ya salían como puntos de las salidas y
aproximaciones (TFN, LRO, TFS, GDV, LPC, LTE, LZR, FTV, HIE, HR, VAS, VES)
están todos en el AD 2.19 de algún campo del juego: la prueba comprueba que
cada uno tiene su fila y que cae a menos de cincuenta metros del punto de la
ruta. Y que cada ILS casa con su pista: la senda a menos de 600 m de su
umbral, el localizador pasado el otro extremo y el rumbo de la final —el
publicado más la declinación de la estación, o el de las antenas donde no se
publica— a menos de tres grados del de la pista.

| Campo | Radioayudas |
| ----- | ----------- |
| GCXO | DVOR/DME TFN 117.700 CH 124X; DVOR/DME LRO 116.200 CH 109X; ILS 12 INOR 108.700 CH 24X; ILS 30 ITF 110.300 CH 40X |
| GCTS | DVOR/DME TFS 116.400 CH 111X; ILS 07 ITS 109.700 CH 34X; ILS 25 ISUR 110.900 CH 46X |
| GCLP | DVOR/DME GDV 112.900 CH 76X; DVOR/DME LPC 115.000 CH 97X; ILS 21R RLP 110.700 CH 44X; ILS 03L ILP 109.900 CH 36X |
| GCRR | DVOR/DME LTE 114.400 CH 91X; DVOR/DME LZR 115.200 CH 99X; ILS 03 IRR 109.100 CH 28X |
| GCFV | DVOR/DME FTV 114.100 CH 88X; NDB FV 397 kHz con DME FUE CH 17X; ILS 01 IFV 109.500 CH 32X; ILS 19 IFA 111.300 CH 50X |
| GCLA | NDB BX 389 kHz con DME BV CH 71X |
| GCHI | NDB HIE 376 kHz con DME HR CH 79X |
| GCGM | DVOR/DME LGM 116.000 CH 107X |
| LECU | NDB CVT 417 kHz |
| LEMD | DVOR/DME BRA, PDT, RBO, SIE, SSY, NVS, TLD, CNR, NEA, BAN y CJN; ILS 32L MAA, 18L IML, 18R IMR y 32R MBB, de categoría III |
| SGAS | DVOR/DME VAS 115.9 CH 106X; ILS 20 IPST 109.5 CH 32X |
| SGES | VOR/DME VES 116.3 CH 110X; ILS 23 ICES 111.3 CH 50X |
| SGME | ILS 01 IMCL 111.3 CH 50X |
| SGPJ | NDB PJC 353 kHz |
| SGEN | VOR/DME VEN 116.9 CH 116X; ILS 20 IENC 108.5 CH 22X |
| SGCO | NDB CON 405 kHz |
| SGPI | NIL |
| SGAY | sin apartado (AD 3) |

### En la carta: símbolo y caja, solo en el calco de la radio

Los símbolos son del Anexo 4 de la OACI, Apéndice 2, dibujados por
Oksigenia como los demás de `ui/carta/simbolos/`: el hexágono con su punto
del VOR, el cuadrado del DME, el hexágono dentro del rectángulo del VOR/DME,
el punto con sus anillos de puntos del NDB y la pluma del localizador, con la
mitad de la derecha de quien llega rellena. Al lado, **la caja**: el
identificador con su frecuencia, el canal DME y el morse letra a letra
(Recomendación UIT-R M.1677, la que pide el Anexo 10). Un VOR y su DME son una
estación; un NDB con un DME al lado, también, y si el DME lleva otro
identificador se escribe aparte —«HIE 376.000 kHz / DME HR CH 79X»—.

- **En la ficha del campo**, la lista de sus radioayudas con su símbolo y su
  caja, y su fuente debajo; y en el dibujo de la pista, las que caen dentro
  —el VOR LRO en la punta oeste de Los Rodeos, el NDB de Hierro— y
  la pluma de cada ILS a lo largo del eje, por fuera de su cabecera, con el
  número de la pista encima en su halo de papel. El encuadre es el mismo que
  con las cifras: el dibujo que ya se conocía no se achica para hacer sitio a
  la radio, se le suma encima.
- **En el plano en vuelo**, las que caen dentro del plano, con la caja que
  quepa: entera, sin el canal, sin el morse o sin caja. La pluma solo desde
  que una milla ocupa tres píxeles; en el plano del archipiélago entero eran
  nueve rayas encima de nueve aeropuertos.

**En los peldaños de abajo no salen, ni como dibujo mudo.** Lo que el calco
del territorio enseña en los cuatro es lo que se ve por la ventanilla; una
radioayuda no se ve, y un hexágono sin su caja no enseña nada, porque en una
carta el símbolo y la caja son una sola cosa. Es el quinto escalón de #78,
que ya es para quien lee. La rosa, que sí va en los cuatro, es otro caso: sin
cifras sigue diciendo dónde está el norte.

### El descargo, donde lo lleva una carta

«No apto para navegación real» (en inglés, «Not for real navigation»; el
guaraní espera su traducción, como las demás claves), **al pie de la hoja**:
abajo a la derecha en la carta del hangar, en la esquina que deje libre el
colocador, y en el plano en vuelo abajo a la derecha, colocado antes que
ningún otro rótulo y, si ahí cae un aeródromo, corrido por el borde de abajo
o por el de arriba, en una línea o en dos. Solo en el plano más chico con el
país entero —que tiene un aeródromo en cada borde, porque el encuadre se
ajusta a ellos— puede no caber, y entonces no se escribe. Desde el calco de los nombres, el primero con
letra: en Guyrami la carta no lleva ni una, y quien pudiera llevarse esta
carta a un avión de verdad ya lee. Y en la ficha del campo, debajo de su
radio, en el calco de la radio, que es el que la convierte en una carta de
aeródromo con sus cifras.

### Lo que falta para la carta de aproximación (#72)

La carta de aproximación como documento sigue sin existir. Con lo que hay,
le faltan tres cosas, y ninguna tiene aún sus datos:

- **El perfil vertical**: la escalera de altitudes de la final, del punto de
  inicio al umbral, con la senda y su ángulo. Los puntos y sus altitudes
  mínimas ya están en `procedimientos-*.ts` (IAF, IF y FAF con la cota de la
  tabla de codificación) y el ángulo de la senda en `sendas-publicadas.ts`;
  faltan la distancia DME de cada punto —que se calcula—, la altura de cruce
  del umbral (el RDH del AD 2.19 está en la página, no transcrito) y el
  dibujo.
- **Los mínimos**: la OCA/OCH de cada categoría de avión y la altitud de
  decisión, que solo están en la tabla de mínimos de cada carta IAC; no se
  han transcrito para ningún campo.
- **La altitud mínima de sector (MSA)**: el círculo de 25 millas con sus
  sectores, impreso en cada carta IAC y en ningún apartado de texto del AD 2;
  tampoco está transcrita.

Y la interactividad que pedía #72 —tocar una radioayuda y oír su morse,
tocar una frecuencia y sintonizarla— no está: la caja se lee, no suena.

## Enmienda H24a (17-11-2026): los datos de la carta de aproximación

Las tres cosas que la enmienda anterior daba por faltantes —el perfil
vertical, los mínimos y la altitud mínima de sector— ya tienen sus datos, y
la frustrada con ellos. **Solo los datos**: el dibujo es de otra tanda, y lo
que se transcribe aquí es para que no tenga que inventar nada.

### De qué carta

De **la del procedimiento que ya vuela el juego**: la que nombra `carta` en
`procedimientos-canarias.ts` y `procedimientos-paraguay.ts`, una por
cabecera. Son las RNP: en Canarias, las «RNP Z (LPV ONLY)», las RNP de
Fuerteventura, la RNP de la 21 de Lanzarote y la RNP A de La Palma; en
Paraguay, las RNP Z. Las veintiuna aproximaciones publicadas del juego,
todas. Así los puntos del perfil son los mismos que ya pinta la ruta, con el
mismo nombre, y la carta que se dibuje es la que se vuela.

`world/aproximaciones-publicadas.ts`, con el criterio de los demás ficheros
transcritos: las coordenadas como cadena, tal cual —«283119.1N» en ENAIRE y
«S 25:20:10.57» en la tabla de codificación de la DINAC—, las altitudes en
pies con la altura que la carta pone entre paréntesis, y la frustrada en
inglés, como la imprime la carta. Por cabecera: la MSA (o TAA) con su centro,
su radio y sus sectores; el perfil del punto intermedio al umbral, con las
millas de cada punto, el ángulo, la pendiente, el RDH, la cota y las
coordenadas del umbral y la tabla de la senda («ALT/HGT FNA»); la OCA/H de
cada categoría para cada línea de mínimos, con la pendiente de frustrada y,
en Paraguay, la visibilidad; la frustrada; la altitud de transición; y las
notas de la carta.

### Las fuentes

- **España**: las cartas IAC del AIP de ENAIRE en inglés —la carta, la lista
  de puntos y la tabla codificada de cada una—, bajadas el 17-NOV-2026 de
  aip.enaire.es con el índice en «29-OCT-26 (AIRAC 10/26 and AMDT 412/26)».
  GCXO IAC 1 y 6, GCTS IAC 1 y 7, GCLP IAC 8 y 17 (WEF 11-JUN-26, AIRAC AMDT
  05/26; la 1.3 de Los Rodeos, AIRAC 08/26), GCFV IAC 8 y 16 (09-JUL-26,
  AMDT 408/26), GCRR IAC 1 y 7 (WEF 03-SEP-26, AIRAC AMDT 08/26) y GCLA IAC
  1 y 4 (WEF 02-OCT-25, AIRAC AMDT 10/25).
- **Paraguay**: las cartas del AD 2 de la DINAC del paquete AMDT AIRAC
  02/2026, con su tabla de codificación (la página .1): AD 2.1-17 y 2.1-18
  (Asunción, 01 OCT 2026), 2.2-13 y 2.2-14 (Guaraní, 28 NOV 2024), 2.3-12 y
  2.3-13 (Mariscal Estigarribia, 07 AUG 2025), 2.4-11 y 2.4-12 (Pedro Juan
  Caballero, 07 AUG 2025) y 2.5-10 (Encarnación, 01 OCT 2026). La carta de
  la DINAC es un dibujo sin texto que extraer: sus cifras se copiaron
  mirando la página, y las coordenadas, de la tabla.

| Campo | Cabecera | MSA / TAA | IF → FAF/FAP | Mínimos (OCA/H, CAT A) | Frustrada |
| ----- | -------- | --------- | ------------ | ---------------------- | --------- |
| GCXO | 12 | MSA 14500, 25 NM ARP | XO11W → XO06W 4000, 5,8 NM | LPV 2699 (637) | 5500 |
| GCXO | 30 | MSA 14500 | BUNIX 5000 → XO69E 4300, 6,9 NM | LPV 2599 (592) | 3500, como mucho 6000 |
| GCTS | 07 | MSA 14300 | TS710 2500 → TS705 1900, 5,1 NM | LPV 512 (324) | 3000 |
| GCTS | 25 | MSA 14300 | TS511 2500 → TS506 2200, 6,0 NM | LPV 467 (259) | 3000 |
| GCLP | 03L | MSA 8500 | FALPU 2500 → LP6SW 2000, 5,8 NM | LPV 395 (318) | 3000 |
| GCLP | 21R | MSA 8500 | TIPUX 2500 → LP6NW 1900, 5,6 NM | LPV 442 (410) | 3000 |
| GCFV | 01 | MSA 3500 | LIRBU 2700 → FV07S 2500, 7,4 NM | LNAV/VNAV 640 (610); LNAV 840 (810) | 4000 |
| GCFV | 19 | MSA 3500 | TUVIL 3000 → FV04N 1500, 4,3 NM | LNAV/VNAV 530 (450); LNAV 600 (520) | 4000 |
| GCRR | 03 | MSA 3500 | GOLFY 2300 → RR05S 1700, 5,1 NM | LPV 469 (451) | 5000 |
| GCRR | 21 | MSA 3500 | SONUS 3000 → RR03E 2700 → MAPt RR551 1700 | solo en circuito (VPT): 1700 (1660) | 4000 |
| GCLA | 18 | MSA 10000 | VENZA 4000 → LA505 3000 → MAPt LA510 | solo en circuito: 1370 (1270) | 4500 |
| GCLA | 36 | MSA 10000 | RECKA 2400 → LA07S 2400, 6,9 NM | LPV 1310 (1206) | 4500 |
| SGAS | 02 | TAA 3000, 25 NM VURDO | VURDO 1930 → OSUNU 1930, 5 NM | LNAV/VNAV 780 (490); LNAV 880 (590) | 3000 |
| SGAS | 20 | TAA 3000, 25 NM LONEL | LONEL 1890 → BURVA 1890, 5 NM | LNAV/VNAV 620 (371); LNAV 690 (441) | 3000 |
| SGES | 05 | MSA 3000, 25 NM ARP | NINDA 2500 → GILMO 2490, 5 NM | LNAV/VNAV 1283 (437); LNAV 1290 (444) | 3000 |
| SGES | 23 | MSA 3000 | ROGER 2500 → MOLMA 2420, 5 NM | LNAV/VNAV 1024 (250); LNAV 1160 (386) | 3000 |
| SGME | 01 | TAA 3000, 25 NM VASIK | VASIK 2200 → BUPNI 2200, 5 NM | LNAV/VNAV 801 (247); LNAV 840 (286) | 3000 |
| SGME | 19 | TAA 3000, 25 NM SUGVO | SUGVO 2200 → POPNA 2200, 5 NM | LNAV/VNAV 897 (349); LNAV 980 (432) | 3000 |
| SGPJ | 03 | TAA 4000, 25 NM PJ336 | PJ336 3600 → PJ335 3490, 5 NM | LNAV/VNAV 2100 (255), D N.A | 4000 |
| SGPJ | 21 | TAA 4000, 25 NM PJ226 | PJ226 3600 → PJ225 3490, 5 NM | LNAV/VNAV 2220 (375), D N.A | 4000 |
| SGEN | 20 | TAA 3000, 25 NM EN010 | EN010 2300 → EN011 2300, 5 NM | LNAV/VNAV 980 (327), sin columna D | 3000 |

### Lo que las cartas dicen y hay que dibujar tal cual

- **Ninguna publica la altitud de decisión.** ENAIRE y la DINAC publican la
  OCA/H; la DA/H la fija cada operador a partir de ella. La tabla se rotula
  «OCA/H», no «DA».
- **Las LPV de Canarias están fuera de servicio** por suplemento: SUP 155/26
  (La Palma), 156/26 (Gran Canaria), 157/26 (Lanzarote), 158/26 (Tenerife
  Sur) y 159/26 (Los Rodeos), del 03-SEP-26 al 03-SEP-27 estimado. Las cartas
  siguen publicadas y van con su nota. El índice del AIP cuelga el de
  Lanzarote de la IAC 2 (RNP Y) y no de la IAC 1, que es la transcrita; la
  nota lo dice.
- **En las RNP de la DINAC la altitud mínima es de llegada (TAA)**, de dos o
  tres zonas a la misma altitud: va como un círculo, con `tipo: "TAA"` y su
  nota. Guaraní lleva MSA de verdad.
- **Hay categorías sin mínimos**: la D de Pedro Juan Caballero («N.A») y la
  de Encarnación (sin columna).
- **Dos no tienen final directa**: la RNP de la 21 de Lanzarote y la RNP A de
  La Palma, que su carta restringe a los mínimos en circuito «por ángulo
  excesivo entre la derrota de aproximación final y el eje de la pista». Su
  perfil no tiene senda, ni RDH, ni tabla, y acaba en el punto de frustrada:
  llevan `final: "circuito"`, sus millas se miden al MAPt y sus alturas a la
  cota del aeródromo, como en la carta.

### Lo que comprueba la prueba

`aproximaciones-publicadas.test.ts`: que toda aproximación del juego está
transcrita o en la lista de pendientes —hoy vacía—; que cada carta lleva
AIP, página, enmienda y fecha; que los puntos con nombre del perfil son los
del procedimiento —mismo nombre, a menos de cincuenta metros y a la misma
altitud— y están a las millas que dice la carta de su umbral; que ese umbral
es el de la pista del juego a menos de cien metros, contando el
desplazamiento; que las altitudes bajan hacia el umbral; y lo que se puede
sacar de dos cifras de la carta y casar con la tercera: la altura es la
altitud menos la cota, la tabla de la senda es la de su ángulo y su RDH, y la
OCA es la OCH más la cota sobre la que se mide.

### Los tres flecos de H22c

- **Encarnación 20 y Mariscal Estigarribia 01 tienen ILS** —localizador y
  senda con DME en su AD 2.19— y la tabla de las sendas no lo decía: ahora
  `ils: true`. Lo que cambia es `tieneIls`, y con él el *five hundred* del
  JAZ 60, que solo se canta en las de no precisión. Una prueba nueva mira
  que cada ILS del 2.19 esté en esa tabla.
- **Barajas tiene sus frecuencias**, del AD 2.18 (AD 2-LEMD-15 y -16, AIRAC
  AMDT 10/26), menos las militares y la de UHF, con sus canales de 8,33 kHz.

### Lo que queda

- **La VPT 1 de Lanzarote**, la carta de la maniobra visual que termina la
  21, no se ha transcrito: sus puntos ya están en `procedimientos-canarias.ts`.
- **Las cartas ILS, LOC y VOR** de las mismas pistas no se han transcrito:
  la carta del juego es la de la RNP que vuela. Las ILS Z de Los Rodeos,
  Tenerife Sur y Gran Canaria están bajadas, sin leer.
- **El dibujo** del perfil, la tabla de mínimos y el círculo de la MSA en la
  ficha del campo con el calco de la radio.
- **Un desajuste que no es de esta tanda**: la carta de la 19 de
  Fuerteventura rotula TUVIL como punto intermedio, y
  `procedimientos-canarias.ts` lo tiene como un punto más de la ruta, sin
  ningún intermedio en la rama. La prueba lo deja anotado y avisa si cambia.

## Enmienda H24b (17-11-2026): el dibujo de la carta de aproximación

Con los datos de H24a, la carta de aproximación ya se dibuja (#72). Es la
hoja que le faltaba al peldaño de arriba, Taguató Ruvichá: la misma ficha del
campo, con un calco más.

### Dónde va y cómo se abre

En la ficha de cada campo con carta transcrita, en el calco de la radio, un
botón debajo del nombre —«IAC RWY 12», con su glosa «Carta de aproximación»—
abre una hoja que tapa la ficha entera menos su cruz. Es la del procedimiento
de **la pista en servicio** (`cabeceraEnUso`, la misma con la que el juego
traza la llegada), y arriba lleva una pestaña por cabecera con carta: la otra
se ve con un toque. La flecha de la izquierda vuelve a la ficha, y abrir otra
ficha la abre siempre por la ficha y no por la carta que se dejó abierta.

Se abre sin código: unos botones de radio escondidos al principio de la ficha
y sus etiquetas, y la hoja de estilos enseña la página del marcado. El hangar
no se repinta, y su manejador de toques no se ha tocado. `cabeceraEnUso` se
ha sacado de `world/terrain.ts` a `world/cabecera-en-uso.ts` —y se sigue
exportando desde terrain— para que la carta del hangar la use sin traerse el
relieve, que va en el trozo del juego y no en el del arranque.

**En los peldaños de abajo no sale**: ni el botón, ni la hoja escondida. Lo
mira la prueba de los calcos (`mapa-del-pais.test.ts`), como con las
radioayudas.

### Qué lleva, y de dónde

`ui/carta/carta-de-aproximacion.ts`, todo de `aproximaciones-publicadas.ts`, y
todo en el inglés aeronáutico de la carta (regla 3):

- **La planta**, el norte arriba y a escala, con su barra de cinco millas: la
  pista de la cabecera, la derrota de la final del punto intermedio al umbral
  —o al punto de frustrada— y cada punto con nombre donde dicen sus
  coordenadas, con la estrella del punto de recorrido del Anexo 4 y su rótulo
  entre paréntesis, «BUNIX (IF)». Los que la carta no da en la lista —la
  comprobación de altitud de ENAIRE, el escalón de la 20 de Asunción— van sobre
  la derrota, a sus millas.
- **El perfil**, debajo, como en la carta: cada punto con su rótulo (IF, FAP o
  FAF, ACL, SDF, MAPt, THR) en la franja de arriba, y su nombre si es un
  punto de la lista —el de la comprobación de altitud, «4.0 RW12», repetiría
  sus millas—; su raya al suelo, su altitud con la altura entre paréntesis
  —debajo y a la izquierda si la del punto de antes no le deja sitio— y sus
  millas debajo; el RDH bajo la pista; en la franja de abajo, el ángulo y la
  pendiente de la senda bajo su tramo, «3.0° (5.2%)», y la cota de
  referencia, «THR ELEV 2062»; y la frustrada como una flecha a trazos que
  sube hasta su altitud. Debajo, la tabla de la senda (NM, ALT, HGT). No va a
  escala de alto, como el de la carta.
- **Los mínimos**, rotulados «OCA (OCH)», una línea por tipo —LPV, LNAV/VNAV,
  LNAV, CIRCLING— y una columna por categoría, con la OCA encima y la OCH
  debajo entre paréntesis. **La columna del avión que va, marcada como con
  rotulador**, y debajo «Tu aeronave: CAT C». La categoría sale de
  `categoriaDeAproximacion` (`flight/aircraft.ts`), por la Vref a la masa
  máxima al aterrizar (`vrefDeSuCategoria`) y los cortes de PANS-OPS: las
  cuatro avionetas y el JAZ 50 son de la A; el JAZ 60, de la B; el JAZ 90, de la
  C; el 110 y el 120, de la D. Un helicóptero es la H, que no tiene columna en
  estas cartas: no se marca nada.
- **La MSA**: el círculo con su altitud dentro, «MSA» encima y «25 NM ARP»
  debajo. Las TAA de la DINAC, igual con «TAA» y su punto, «25 NM VURDO», y su
  nota al lado. Sin rayas de sector: la carta no da los límites de sus zonas
  en grados, y dibujarlos sería inventarlos.
- **La frustrada**, en su caja: la altitud con la flecha de frustrada, y su
  techo si lo tiene —«3500 · MAX 6000»—, y el texto de la carta tal cual.
- **Al pie**, el TA, la carta y su fuente, y el descargo.

### Lo que no se dibuja, porque la carta no lo trae

- **Ni DA ni DH**: la tabla es de OCA/OCH, con ese nombre.
- **«N.A» solo donde la carta tiene la casilla**: la D de Pedro Juan
  Caballero. La tabla de Encarnación no tiene columna D, y aquí tampoco. Para
  distinguir los dos casos, `CartaDeAproximacion` lleva ahora `categorias`, las
  columnas de su tabla si no son las cuatro: solo Encarnación lo necesita.
- **Una altitud que la carta no imprime no lleva cifra**, y la línea del
  perfil no pasa por ella: el intermedio de la 12 de Los Rodeos, XO11W, sale
  con su raya y su nombre, y la línea empieza en el FAP. En la 18 de La Palma,
  sin altitud en el punto de frustrada, la flecha de la frustrada sube sola
  por el borde: no se inventa de dónde sale.
- **Las de circuito**, sin senda, sin RDH y sin tabla: el perfil acaba en el
  MAPt, mide a la cota del aeródromo («AD ELEV 48») y no lleva pista.
- **Las LPV de Canarias** se dibujan, con su línea tachada y su suplemento,
  «U/S SUP 159/26», que sale de su nota. Las demás notas de la carta —los
  sectores sin circuito, la restricción de las de circuito— están en
  castellano en el fichero de datos y no se escriben: esta hoja va en el
  inglés de la carta. Tampoco la visibilidad que imprime la DINAC, ni la
  pendiente de frustrada de cada línea.

La prueba (`carta-de-aproximacion.test.ts`) mira, en las veintiuna, que **no
se escribe ni una cifra que no traiga su carta**: cada número del perfil, de
los mínimos y de la MSA está en los datos de esa cabecera.

### En tablet y en teléfono tumbado

Medido con `scripts/ver-carta.mjs` (que ahora abre la ficha que se le pida,
`sitio:ficha`, y fotografía la carta de aproximación abierta, por abajo y con
la otra cabecera):

- **En la tablet** (1280 × 800), en Canarias cabe entera a la vista en una
  hoja de 618 × 446: la planta y el perfil a la izquierda; los mínimos, la MSA
  y la frustrada a la derecha. En Gran Canaria rueda solo el pie, 23 px. En
  Paraguay la carta va de pie y la ficha es estrecha (387 × 622): una sola
  columna —perfil, mínimos, planta, MSA, frustrada— con 160 px por rodar.
- **En el teléfono tumbado** (844 × 390) la hoja mide 618 × 222 y no cabe:
  se ha elegido qué se ve primero, **el perfil y los mínimos**, que es lo que
  no está en ninguna otra parte del juego; la MSA asoma debajo de los
  mínimos, y la tabla de la senda, la planta, la frustrada y el pie van
  rodando (unos 200 px). La cabeza —volver, la carta y las pestañas de
  cabecera— se queda quieta: rueda el cuerpo, que si rodaba la hoja entera lo
  de la derecha pasaba por debajo de la cruz.

### Los dos flecos que quedaban

- **La radio de Gran Canaria**: los datos de la ficha iban en columnas de
  periódico con el alto fijo, y lo que no cabía se iba a otra columna por la
  derecha, fuera de la ficha; en la tablet, las radioayudas no se veían. Ahora
  las columnas van en una caja de dentro de alto libre, la de fuera rueda de
  arriba abajo, y su borde de abajo se desvanece: la línea cortada a medio
  borrar es lo que dice que hay más. Con sombras de fondo la tapa lisa se veía
  sobre el grano del papel como una caja más clara, y se quitaron. En la
  tablet, las radioayudas de Gran Canaria salen rodando la columna; en el
  teléfono tumbado la columna es corta —la ficha mide 222 px de alto— y casi
  todo va rodando, con el botón de la carta de aproximación arriba, debajo
  del nombre.
- **TUVIL es el intermedio de la 19 de Fuerteventura**: la carta lo rotula
  «(IF)» en la planta y en el perfil (AD 2-GCFV IAC 16.1, mirada en la página
  bajada por H24a); su «TF» de la tabla codificada es el tipo de tramo, no el
  papel del punto. En `procedimientos-canarias.ts` pasa de `ruta` a `if`, y la
  prueba que lo dejaba anotado ahora pide que toda aproximación tenga su
  intermedio. **En el vuelo**, la rama se puede tomar desde TUVIL, como las
  demás desde su intermedio. Viniendo de Lanzarote, la ruta ya no pasa de
  largo por encima del campo para bajar a BAMKU, al sur de la isla, y volver
  por la costa: de la 21 de Lanzarote a la 19 son 34 millas en vez de 71, y de
  la 03, 42 en vez de 79 (medido con `rutaDelTramo` y el relieve del juego,
  como `rutas-de-canarias.test.ts`, que ahora lo comprueba). De Gran Canaria,
  que viene del sur, sigue entrando por BAMKU. Y su tramo inicial y su
  intermedio se miden contra el relieve con el margen de cada uno
  (`aproximaciones-sobre-el-relieve.test.ts`), que antes no se medían porque la
  rama no tenía intermedio; libran.

## Enmienda H24c (17-11-2026): la carta se toca

Lo que #72 pedía de lo interactivo, primera parte: **tocar un elemento y que
diga qué es**, por rótulo y por voz; tocar una frecuencia y que la sintonice;
y el papel al abrirla y un clic al tocar, con el ducking para que la carta no
tape un aviso. Dibujar la ruta con el dedo queda para otra tanda: abajo va la
propuesta.

### Qué se toca, y dónde

En las tres hojas: la ficha del campo, la carta de aproximación y el plano en
vuelo. Una sola tabla, `TOCABLES` en `ui/carta/tocar-la-carta.ts`, dice qué
tipos hay, de qué calco es cada uno y con qué rótulo aeronáutico sale si el
elemento no trae el suyo:

| Calco | Tipos |
| ----- | ----- |
| El territorio, en los cuatro peldaños | la pista (RWY), la calle de rodaje (TWY), la plataforma (APRON), el aeródromo (AD, en el plano), el norte —la flecha de la ficha y la rosa del plano— y tu avión |
| La radio, en Taguató Ruvichá | VOR (también el VOR/DME), DME, NDB, ILS; las frecuencias TWR, ATIS, APP, GND (y la SMC de ENAIRE), AFIS y las demás como «frecuencia»; MSA, TAA, IF, FAF (también el FAP), MAPt, los mínimos «OCA (OCH)» y la frustrada |

**Solo existe lo que dibuja el calco del peldaño.** En la ficha, el marcado
lleva `data-toca` solo en lo que se dibuja, y la prueba recorre todos los
campos en los cuatro peldaños y mira que no se marque nada que su calco no
dibuje. En Guyrami salen la pista, las calles, la plataforma, el norte y tu
avión. El sello no se toca: no es la carta, es el cuaderno.

En la carta de aproximación se tocan la pista de la planta, la estrella y el
nombre de cada IF, FAF y MAPt —en la planta y en el perfil, con su raya, su
rótulo y su altitud—, la flecha de la frustrada del perfil y su caja, el
círculo de la MSA o de la TAA y la tabla de mínimos. La comprobación de
altitud, el escalón y el umbral no: no hay frase para ellos, y el umbral es
la pista.

### Lo que sale al tocar, por peldaños

La escalera de comunicación, como en la ventana de las explicaciones
(`comoSeEnsena`): **el brillo y la voz en los cuatro**; desde Tukã, el rótulo
—el de la carta tal cual, «VOR/DME TFN 117.700», «XO06W (FAP)», «OCA (OCH)»,
sin traducir (regla 3)— con su glosa corta en el idioma del juego, «Radiofaro»,
«Aproximación final», «Mínimos»; y desde Taguató, además la frase entera
escrita, que es el gemelo de la voz para quien juega sin sonido. En Guyrami
no sale franja: lo tocado se ilumina en ocre y la instructora lo dice.

El rótulo va en una franja de papel del ancho de su hoja —el texto ocupa su
caja—, encima de lo tocado si cabe y si no debajo, para no taparlo; si no
cabe en ninguno de los dos lados —la carta de aproximación en el teléfono
tumbado mide 222 px de alto—, va sin la frase escrita, el rótulo y su glosa,
que la frase la dice la voz. No recibe toques y se va a los siete segundos o
con el siguiente toque. Lo tocado se
ilumina con el ocre del foco: un brillo en el SVG y, en las cajas de HTML —la
tabla de mínimos, la frustrada, una frecuencia—, el contorno del foco con un
halo por fuera; el brillo sobre cada letra dejaba la tabla borrosa.
En el plano, que es un lienzo, un aro de 44 px en su sitio.

### Con el dedo y con el ratón, sin robar el gesto

Se atiende al `click`, que el navegador no da si el dedo arrastró: la ficha
y la carta de aproximación siguen rodando, y el zoom de la página sigue
siendo del navegador. Nada llama a `preventDefault` ni captura el puntero.

**La diana mide 44 px aunque el símbolo mida 14.** En la ficha y en la carta
de aproximación se le pregunta al navegador qué hay debajo del dedo
(`elementsFromPoint`, que sabe la forma de cada trazo: una pista en diagonal
no es su caja) y, si no hay nada que se toque, a 11 y a 22 px alrededor, ocho
rumbos cada vez; gana lo primero que se encuentre desde el centro. Solo en
la hoja de encima: con la carta de aproximación abierta la ficha sigue
debajo, y no se toca a través de ella. En un mismo punto manda lo de encima,
salvo que debajo asome **un punto** —una radioayuda, un punto del perfil, el
norte, tu avión (`PUNTUALES`)—: el VOR LRO está en la punta oeste de Los
Rodeos, medio tapado por la pista, y la primera foto salía «RWY 12/30» al
tocarlo —y el símbolo y la pluma del ILS, que H22c dejó sin recibir el dedo
porque no había nada que hacer con él, ahora lo reciben—. Por tamaño no: con
«el más chico gana», tocar la pista en el centro decía «TWY E3», la calle
que la cruza por debajo. Un botón o una etiqueta
mandan: cerrar, volver, ir, las pestañas. En el plano se mira lo pintado:
cada cosa con su caja en píxeles de pantalla; gana la que contenga el punto
o, si ninguna, la más cercana a menos de 22 px; y entre dos que lo
contienen, por capas, como se pintan: tu avión, un punto, el rótulo de la
frecuencia y el aeródromo.

### La frecuencia, y la radio que el juego no tiene

**El juego no tiene una radio que se sintonice.** La torre que se oye es la
del campo donde se está, la dependencia cambia sola con la distancia y la
altura (`flight/dependencia.ts`), y el relevo se dice sin la frecuencia en
cifras, a propósito. No hay COM, ni NAV, ni ADF que se pongan, y no se
inventa uno para esto.

Así que tocar una frecuencia la **explica** —qué es la torre, el ATIS, la
aproximación, la rodadura, el AFIS— y queda el gancho:
`ponerRadioDeLaCarta(radio)` con `lleva(frecuencia)` y `poner(frecuencia)`.
Cada frecuencia de la ficha y del plano lleva sus megahercios y en qué radio
iría —COM, NAV para el VOR y el ILS, ADF para el NDB, con sus kilohercios
pasados a megahercios—, y `sintonizar` la pone solo en el calco de la radio y
si el avión la lleva. Con radio enchufada, la franja dice «Puesta en la
radio»; lo que se vea y se oiga en la cabina al ponerla es cosa de esa radio.
Hoy no la enchufa nadie, y la prueba lo mira con una de mentira.

### El papel, el clic y el ducking

`audio/ruidos-de-la-carta.ts`, sintetizados con Web Audio como los demás
efectos: **el papel**, siete crujidos de ruido agudo en un tercio de segundo,
al abrir la ficha de un campo, la carta de aproximación y el plano en vuelo
—cerrar no suena: lo que se oye es lo que se abre—; y **el clic**, cuatro
centésimas, al tocar algo que se toca. Por debajo de un toque del cuadro: 0,09
y 0,07 de ganancia frente a 0,22.

En el vuelo van por el bus de interfaz, que ya se agacha diez decibelios
cuando habla alguien. Y **si suena un aviso, la carta se calla**: con una caja
del avión hablando (`VozDeLaMaquina.ocupada`), un tono de a bordo, un motivo
de los que mandan o la bocina o el sacudidor de pérdida (`Audio.suenaUnAviso`),
no suenan ni el papel ni el clic, la instructora no dice lo tocado —el rótulo
ya salió, y es su canal— y, si lo estaba diciendo, se corta. Lo tocado en el
plano se dice en `normal`, lo que enseña: no corta a la torre ni a nadie, y si
tarda en tocarle, se cae. En el hangar no hay avisos; la voz es la del hangar
y lo pedido con el dedo va en `urgente`, como sus explicaciones.

### Las frases, por grabar

Veintitrés, una por tipo y no una por radioayuda, al final de
`scripts/frases-para-grabar.mjs` con la voz de la instructora y los ajustes
de las explicaciones; con las siglas como se dicen en cabina —«vor»,
«di-em-i», «en-di-bi», «ai-el-es», «em-es-ei»— en su `dicho`, que no se
añaden a `SIGLAS` porque cambiarían lo que se le da a leer a frases ya
grabadas. 2882 caracteres. Hasta que se graben, la carta se toca igual y
calla: la voz es la grabada o ninguna.

### Lo que queda

- **El morse de la radioayuda.** Tocar un VOR podría sonar su identificador,
  que es lo que se oye al sintonizarlo de verdad; se deja para cuando haya
  radio NAV, porque sonando a la vez que la frase serían dos voces contando
  lo mismo.
- **Dibujar la ruta con el dedo**, la propuesta que sigue.

### Propuesta para la tanda siguiente: dibujar la ruta con el dedo

- **Dónde**: en el plano en vuelo y en la carta del hangar, que es donde se
  prepara un vuelo. **Con un lápiz que se coge**: un botón de 44 px con su
  dibujo en las acciones de la concha del plano y en la esquina de la carta.
  Sin él, un toque sigue explicando y un arrastre sigue rodando la página;
  con él, la carta lleva `touch-action: none` y captura el puntero, y nada
  más cambia. Sin modos escondidos: el lápiz cogido se ve.
- **Cómo**: cada toque pone un punto y la raya va del anterior al dedo
  mientras se arrastra; al soltar cerca de un aeródromo, una radioayuda o un
  punto de la ruta —a menos de 22 px— se pega a él, como en una carta se
  traza de punto a punto. Un toque en el primero cierra; el lápiz suelto
  borra.
- **Lo que sale, por la escalera**: en Guyrami la raya a lápiz y la
  instructora diciendo que ese es tu camino; desde Taguató, en cada tramo el
  rumbo magnético —el verdadero con la declinación del WMM2025 que ya está en
  `carta/declinacion.ts`— y las millas, «CRS 254 · 52 NM», y el total abajo;
  en Ruvichá, además el tiempo con la velocidad de crucero del avión. La
  cuenta ya existe: `rumboYMillas` en `ui/mapa-del-pais.ts` hace lo mismo de
  un campo a otro.
- **Puro y probado**: un módulo sin DOM, `flight/derrota-dibujada.ts`, de
  puntos en grados a tramos con rumbo y millas, comprobado contra una ruta
  conocida (Los Rodeos a Gando por TFN y LPC).
- **Sonido y voz**: el lápiz rasca el papel —otra variante de
  `ruidos-de-la-carta.ts`—, y las frases, pocas: coger el lápiz, cerrar la
  ruta. Las cifras se escriben y no se dicen: grabar cada rumbo y cada
  distancia serían cientos de tomas.
- **Nada se guarda**: la ruta dibujada se borra al cerrar la hoja. Es un
  ejercicio, no el plan de vuelo, que sigue siendo el publicado.

## Enmienda H174 (06-12-2026): el relevo con la frecuencia de su AIP, y quien vuela que la colaciona

H24c dejó escrito que el relevo se decía sin cifra a propósito: unas
frecuencias inventadas enseñarían algo que no es. Desde H22c cada campo lleva
las de su AIP, así que ya no hace falta inventar nada.

**La torre da el relevo con su cifra.** «…, contact departure one two four
decimal eight», que es el orden del Doc 4444 (12.3.1.4 a, «CONTACT (unit call
sign) (frequency)») y del RD 1180/2018 (1.1.4 a). En la tira va escrita como en
la carta, «124.800» en España y «119.7» en Paraguay. Lo decide
`flight/relevo-de-frecuencia.ts`, que lee `world/frecuencias-publicadas.ts`:

| Relevo       | Frecuencia                                          | Si no la hay |
|--------------|-----------------------------------------------------|--------------|
| Salida       | el APP del AD 2.18 del campo de salida              | sin cifra    |
| Aproximación | el APP del AD 2.18 del campo de llegada             | sin cifra    |
| Torre        | el TWR del campo de llegada, el que rotula la carta | sin cifra    |
| Control      | el ACC Asunción, «128.4 MHZ ER» (SGAS AD 2.1-7)      | sin cifra    |

De cada servicio, la primera que no sea secundaria, de reserva, de emergencia,
de rodadura ni de autorización; si todas lo son, la primera. Las de cada campo:

| Campo | Salida y aproximación | Torre     | Fuente                          |
|-------|-----------------------|-----------|---------------------------------|
| GCXO  | 124.800               | 118.700   | AD 2-GCXO-9, WEF 01-OCT-26       |
| GCTS  | 127.700               | 119.000   | AD 2-GCTS-9, 01-OCT-26           |
| GCLP  | 121.300               | 118.300   | AD 2-GCLP-14, WEF 01-OCT-26      |
| GCRR  | 129.300               | 120.700   | AD 2-GCRR-9, WEF 03-SEP-26       |
| GCFV  | 129.300               | 118.475   | AD 2-GCFV-9, 09-JUL-26           |
| GCLA  | 126.100               | 118.900   | AD 2-GCLA-8, WEF 01-OCT-26       |
| GCHI  | 125.350               | 118.075   | AD 2-GCHI-8, WEF 11-JUN-26       |
| LEMD  | 118.400               | 118.080 C | AD 2-LEMD-15, AIRAC AMDT 10/26   |
| LECU  | sin cifra             | 118.705 C | AD 2-LECU/LEVS-8, WEF 06-AUG-26  |
| SGAS  | 119.7                 | 118.1     | AIP Paraguay AD 2.1-7, 07 AUG 2025 |
| SGES  | 119.3                 | 118.1     | AD 2.2-8, 18 APR 2024            |
| SGEN  | sin cifra             | 118.0     | AD 2.5-7, 01 OCT 2026            |

La Gomera, Mariscal Estigarribia, Pedro Juan Caballero, Concepción y Pilar
contestan como AFIS, y un AFIS no da relevo. Ayolas y Yvytu Rape no publican
frecuencias. **Hecho en H182**: el control pasa al avión al AFIS con su
distintivo y su frecuencia, y al salir el AFIS lo pasa a quien toque.

**El control de Canarias va sin cifra.** El ENR 2.1 de España (2.1-62 y
2.1-63, AIRAC AMDT 11/26) da trece frecuencias a «Canarias Control» sin decir
de qué sector es cada una, y elegir una sería inventarla. Madrid, igual. Queda
apuntado lo que dice el ENR 2.1-13: el TMA Canarias va de FL145 a FL460 sobre
todas las islas y su distintivo es «Canarias Aproximación», así que un vuelo
entre islas, de verdad, no pasa a «Canarias Control». La pieza grabada dice
«contact Canarias control» y cambiarla es otra toma. **Hecho en H179**: entre
islas, en ruta, «contact Canarias approach».

**Cómo se dice la cifra.** La coma es DECIMAL (SERA.14035(a)(5); DINAC R10,
vol. II, 5.2.1.4.3.1). En España, con canales de 8,33 kHz, las seis cifras
salvo que la quinta y la sexta sean cero (SERA.14035(a)(6); R10, 5.2.1.7.3.4.3):
125.350 es «one two five decimal three five zero» y 124.800, «one two four
decimal eight». En Paraguay, todo a 25 kHz, cinco cifras con la misma
excepción (R10, 5.2.1.7.3.4.4), y como la DINAC publica un solo decimal, son
siempre cuatro. En castellano la coma sería COMA (R10, 5.2.1.4.1.3), pero el
relevo de este juego va en fraseología inglesa.

**Quien vuela colaciona.** Detrás de la torre, la frecuencia nueva y el
distintivo al final: «one two four decimal eight, Echo Charlie Juliett Alfa
Zulu». En España el canal nuevo se colaciona siempre (SERA.8015(e)(1)(iii)); en
Paraguay se colaciona o se acusa recibo (DINAC R11, 3.7.3.1.1). El distintivo
va al final (R10, 5.2.1.9.2.2) y siempre (SERA.14055(c)(2)). Sin cifra que
repetir, el acuse de recibo es el distintivo solo (SERA.14075(a)(1)). Solo de
Taguató para arriba, como el relevo en fraseología; en los dos de abajo la
instructora lo sigue contando en casa.

Hasta ahora nadie hablaba por quien vuela: el MAYDAY se lee en la tira. La
colación se graba con la voz de la comandante, que es Jazlyn y es quien vuela,
como en el modo inicio; por la radio y por la misma boca que la torre, así que
no se pisan. Las piezas nuevas esperan su toma y van al final de la lista:

| Voz            | Pieza                                     | Texto    |
|----------------|-------------------------------------------|----------|
| torre          | `torre.solo.decimal`                      | decimal  |
| torre-canarias | `torre.canario.solo.decimal`              | decimal  |
| comandante     | `piloto.solo.decimal`                     | decimal  |
| comandante     | `cifra.0` a `cifra.9`                     | zero a niner |
| comandante     | `fonetico.alfa` a `fonetico.zulu`         | Alfa a Zulu |

Y las recetas, al grabarlas: `"{frecuencia?}"` al final de las ocho
`torre.contact*` y `torre.canario.contact*`, y `piloto.colacion` en la
comandante, `["{frecuencia?}", "{c1}", "{c2}", "{c3}", "{c4}", "{c5}"]`.
Mientras no estén, la torre dice el relevo sin cifra, que es lo que ya tiene
grabado, y la colación se lee en la tira.

**La radio que el juego no tiene, sigue sin estar.** No hay COM que enseñe la
frecuencia puesta, así que queda a la vista en la colación, en la tira. Y no
se espera nada de quien juega antes de colacionar: se colaciona sola. Llamar a
la dependencia nueva al entrar en su frecuencia (SERA.14065: la dependencia,
el distintivo y el nivel) no entra aquí. **Hecho en H181** (ADR 0030): desde
Taguató la ventanilla COM del cuadro y de la cabina enseña la activa y la de
reserva, el relevo pasa la nueva a la activa y tocar la torre en la carta la
deja en la reserva.

## Enmienda H179 (06-12-2026): la dependencia de ruta, la de su AIP

Lejos de los dos campos el relevo decía siempre «contact … control», y entre
islas eso no lo dice nadie. La H174 lo dejó apuntado; esto lo cierra.

**Lo que dice el AIP.** El TMA de Canarias cubre todas las islas y va de
1000 ft sobre el terreno, o 1650 ft sobre el mar si es más, hasta FL460: de
clase D hasta FL145 en su Área 1, que es la de las islas, y de clase C por
encima (ENR 2.1-12 y 2.1-13, AIRAC AMDT 11/26). La H174 lo apuntó como «de
FL145 a FL460», que es solo su parte de clase C. Su dependencia es el ACC de
Canarias con el distintivo «Canarias Aproximación // Approach». El TMA de
Asunción es un círculo de 50 NM alrededor del DVOR/DME VAS, de 1000 ft sobre
el terreno a FL195, con «Asunción Aproximación» (SGAS AD 2.1-17, página
AD 2.1-7). Los vuelos del juego van de FL030 a FL290 (la sonda de H49).

| Dónde se vuela                              | Con quién se habla      | Frecuencia | Fuente                     |
|---------------------------------------------|-------------------------|------------|----------------------------|
| Entre islas, a cualquier nivel del juego    | Canarias Approach       | sin cifra  | ENR 2.1-13, 2.1-67, 2.1-68 |
| A menos de 50 NM del VAS y hasta FL195      | Asunción, salida o APP  | 119.7      | SGAS AD 2.1-7              |
| En Paraguay, fuera del TMA de Asunción      | Asunción Control        | 128.4      | SGAS AD 2.1-7              |

Canarias Aproximación tiene cuatro frecuencias de trabajo en el apartado 2.2
del ENR 2.1 (125.350, 126.100, 128.600 y 129.300), sin decir de qué sector es
cada una, así que en ruta va sin cifra, como iba el control.

**En el código.** La tabla está en `TMAS`, en `flight/dependencia.ts`, con sus
límites y su fuente, y el control de cada país en `ACC`. La cadena tiene una
dependencia nueva, `"tma"`: la aproximación del TMA cuando se vuela en ruta
dentro de uno que cubre la ruta entera, como el de Canarias. El control queda
para donde se sale de él. Con el TMA de un campo, como el de Asunción, la
salida y la aproximación llegan hasta su borde, de lado o por arriba, en vez
de a las treinta millas. Lo que dice el relevo y su pieza salen de
`loQueDiceElRelevo` y `piezaDelRelevo`, en `flight/relevo-de-frecuencia.ts`;
el distintivo va entero, «Canarias approach», porque es una dependencia con
la que todavía no se ha hablado (DINAC R10, vol. II, 5.2.1.7.3.3.1). La
colación de quien vuela no cambia: sin cifra, acusa recibo con su distintivo.

**El campo que se pasa cerca.** El campo montado es el más cercano, y de Los
Rodeos a La Palma la ruta pasa a menos de treinta millas de La Gomera, que un
rato es la más cercana: la cadena la tomaba por la aproximación de llegada, su
AFIS callaba el relevo y luego La Palma heredaba esa aproximación sin decir
nada. En el banco faltó justo ese relevo: «contact approach» con la 126.100 de
La Palma. No era
de H179: pasaba igual con el control. Ahora un campo que no es el de salida ni el de llegada no da
aproximación, y en ruta se sigue con la de ruta (`esElDeLlegada`). En una
vuelta al campo, sin destino, cuenta como antes.

**Lo que se graba.** Una pieza, al final de la lista:

| Voz            | Pieza                           | Texto                     |
|----------------|---------------------------------|---------------------------|
| torre-canarias | `torre.canario.solo.contactTma` | contact Canarias approach |

Y su receta en `crudo/torre-canarias/recetas.json`, como las de H174:
`torre.canario.contactTma` con las cinco letras, la pieza y
`"{frecuencia?}"`. Hasta que esté, el relevo en ruta entre islas se lee en la
tira y no suena; «contact Canarias control» ya no se dice en ningún vuelo.

**Lo que no.**

- La CTR Guaraní es un polígono con un arco de 40 NM alrededor del VOR FOZ,
  hasta FL085, y por encima está el TMA FOZ, que es de Brasil (SGES AD 2.2-7 y
  su carta AD 2.2-21). Sin esa carta, Guaraní, Encarnación y los AFIS siguen
  con las treinta millas.
- El TMA de Madrid va por sectores con frecuencias por banda (ENR 2.1-16 y
  2.1-68). Barajas y Cuatro Vientos no tienen rutas en el juego.
- Fuera del TMA de Asunción, por debajo de FL145, el AIP público de la DINAC no
  trae su ENR 2.1, que es el que daría la clase del espacio para las
  avionetas visuales. Siguen con Asunción Control.
- La salida se sigue diciendo «contact departure». En Canarias no hay ninguna
  dependencia «Departure»: la de salida de cada campo es su aproximación,
  «Tenerife Norte Approach», «Canarias Approach». Cambiarlo es una pieza por
  campo. **Hecho en H180**: cada relevo dice el distintivo de su AD 2.18, con
  una pieza por distintivo y no por campo.

## Enmienda H180 (06-12-2026): el relevo con el distintivo de su AIP

Al dejar la zona de la torre se oía «contact departure» en todos los campos, y
en Canarias no hay ninguna dependencia con ese distintivo. La salida de cada
campo es su aproximación, y cada aproximación y cada torre tienen el suyo en la
columna «Call sign» de su AD 2.18. «Contact approach» y «contact tower» iban
igual de vacíos. La H179 lo dejó en su «Lo que no»; esto lo cierra.

**Lo que dice el AIP.** Las fichas AD 2 de ENAIRE en inglés, leídas el 6 de
diciembre de 2026, y el AIP de la DINAC, AMDT AIRAC 02/2026:

| Campo | Salida y aproximación   | Torre                | Fuente                          |
|-------|-------------------------|----------------------|---------------------------------|
| GCXO  | Tenerife Norte approach | Tenerife Norte tower | AD 2-GCXO-9                     |
| GCTS  | Tenerife Sur approach   | Tenerife Sur tower   | AD 2-GCTS-9 y 2-GCTS-10         |
| GCLP  | Gran Canaria approach   | Gran Canaria tower   | AD 2-GCLP-14                    |
| GCRR  | Canarias approach       | Lanzarote tower      | AD 2-GCRR-9                     |
| GCFV  | Canarias approach       | Fuerteventura tower  | AD 2-GCFV-9                     |
| GCLA  | Canarias approach       | La Palma tower       | AD 2-GCLA-8                     |
| GCHI  | Canarias approach       | Hierro tower         | AD 2-GCHI-8                     |
| LEMD  | Madrid approach         | Barajas tower        | AD 2-LEMD-15 y 2-LEMD-16        |
| LECU  | sin APP                 | Cuatro Vientos tower | AD 2-LECU/LEVS-8                |
| SGAS  | Asunción approach       | Asunción tower       | SGAS AD 2.1-18, página AD 2.1-7 |
| SGES  | Guaraní approach        | Guaraní tower        | SGES AD 2.2-18, página AD 2.2-8 |
| SGEN  | sin APP                 | Encarnación tower    | SGEN AD 2.5-17, página AD 2.5-7 |

El sitio va tal cual lo imprime el AIP y el servicio en inglés, como lo
escribe el ENR 2.1 de España: «Tenerife Norte Aproximación // Approach»,
«Canarias Aproximación // Approach» (ENR 2.1-13, AIRAC AMDT 11/26). Va entero
porque es una dependencia con la que todavía no se ha hablado (Doc 4444,
12.3.1.4 a, «CONTACT (unit call sign) (frequency)»). En ruta no cambia nada:
Canarias Approach entre islas y Asunción Control fuera del TMA de Asunción,
de la H179.

**En el código.** `distintivoDelRelevo`, en `flight/relevo-de-frecuencia.ts`,
lo lee del `indicativo` de cada servicio en `world/frecuencias-publicadas.ts`,
que es el mismo sitio de donde sale la frecuencia del relevo, y en ruta de
`TMAS` y `ACC`. No hay una lista de nombres aparte. Donde el AIP no da
distintivo se dice como antes: la salida de Encarnación y de Cuatro Vientos
sigue siendo «contact departure», sin cifra.

**El relevo que no dice nada.** Al salir de La Palma se habla con Canarias
Approach en la 126.100. En ruta, dentro del TMA, la dependencia sigue siendo
Canarias Approach, sin cifra, y «contact Canarias approach» ahí no dice nada:
no se da (`relevoQueSobra`). Lo mismo de Lanzarote a Fuerteventura, con la
129.300 a los dos lados. Con una frecuencia nueva sí se da, aunque el
distintivo sea el mismo: de la ruta a la aproximación de La Palma,
«contact Canarias approach one two six decimal one».

**Lo que se graba.** Un distintivo por pieza, con «contact» delante como la
pieza de la ruta de la H179, y no una frase por campo. Diecinueve piezas, al
final de la lista; cada una dice «contact» y su distintivo, «contact Tenerife
Norte approach»:

| Voz            | Prefijo                       | Piezas |
|----------------|-------------------------------|--------|
| torre-canarias | `torre.canario.solo.contact.` | `tenerifeNorteApproach`, `tenerifeSurApproach`, `granCanariaApproach`, `tenerifeNorteTower`, `tenerifeSurTower`, `granCanariaTower`, `lanzaroteTower`, `fuerteventuraTower`, `laPalmaTower`, `hierroTower` |
| torre          | `torre.solo.contact.`         | `asuncionApproach`, `asuncionTower`, `guaraniApproach`, `guaraniTower`, `encarnacionTower`, `madridApproach`, `madridControl`, `barajasTower`, `cuatroVientosTower` |

«Contact Canarias approach» y «contact Asunción control» ya estaban grabadas
y no se repiten. La frase la monta una receta por voz, con el distintivo en
su hueco:

| Receta                 | Fichero                             | Piezas                                            |
|------------------------|-------------------------------------|---------------------------------------------------|
| `torre.relevo`         | `crudo/torre/recetas.json`          | `{c1}` a `{c5}`, `{dependencia}`, `{frecuencia?}` |
| `torre.canario.relevo` | `crudo/torre-canarias/recetas.json` | `{c1}` a `{c5}`, `{dependencia}`, `{frecuencia?}` |

Hasta que estén, el relevo se lee en la tira y no suena, salvo «contact
Canarias approach» y «contact Asunción control», que ya tenían su pieza y
suenan con su receta, también al salir de La Palma o al llegar a ella. Nunca
suena una pieza que diga otra cosa que la tira. La de Madrid Control quita además el silencio que
tenía el control en la península, cuya pieza decía Asunción.

**Lo que no.**

- Barajas tiene la única «Departures» de los campos del juego: el ENR 2.1-68
  da «Madrid Despegues // Departures» en la 124.230 C y la 131.175, y pone la
  118.400 bajo «Madrid Control». Su AD 2.18 lo da todo como «Madrid APP», con
  «DEP W» y «DEP E» en observaciones. Se sigue el AD 2.18, que es la ficha del
  campo; Barajas no tiene rutas en el juego.
- La colación de quien vuela no cambia.

## Enmienda H182 (07-12-2026): el relevo a un campo con AFIS, y desde él

Volando hacia La Gomera, Mariscal Estigarribia, Pedro Juan Caballero,
Concepción o Pilar no se oía ningún relevo, y la radio de hablar se quedaba con
la última aproximación. La H174 lo dejó así porque un AFIS no controla. Pero
tiene distintivo y frecuencia, y el relevo a él lo da el control que lleva el
vuelo. Es #93.

**Lo que dice el AIP.** El distintivo y la frecuencia salen de la columna
«Call sign» del AD 2.18 de cada campo:

| Campo | AD 2.18               | Frecuencia | Se dice                | Fuente                                  |
|-------|-----------------------|------------|------------------------|-----------------------------------------|
| GCGM  | La Gomera Información | 118.375    | La Gomera information  | AD 2-GCGM-7, 09-JUL-26, AMDT 408/26     |
| SGME  | MARISCAL AFIS         | 118.8      | Mariscal information   | SGME AD 2.3-18, página AD 2.3-7         |
| SGPJ  | PEDRO JUAN AFIS       | 120.5      | Pedro Juan information | SGPJ AD 2.4-18, página AD 2.4-7         |
| SGCO  | CONCEPCIÓN AFIS       | 118.4      | Concepción information | SGCO AD 2.6-18, página AD 2.6-7         |
| SGPI  | PILAR AFIS            | 122.0      | Pilar information      | SGPI AD 2.8-18, página AD 2.8-7         |

El servicio de información de vuelo se llama «information» en inglés (DINAC
R10, vol. II, 5.2.1.7.1.2, el cuadro de sufijos del distintivo, que copia el
del Anexo 10). El sitio va como lo imprime su AIP, la regla de la H180: ENAIRE
escribe «La Gomera Información» y la DINAC, con la sigla, «PILAR AFIS».

**Quién da el relevo.** Al llegar, el control: la dependencia ATS avisa al AFIS
de cada llegada con la «indicación de que la aeronave ha sido instruida para
ponerse en comunicación» con él (DINAC R11, apéndice 9, 8.3.1 a) 5)). Al salir,
el AFIS retransmite lo que le da el control: para cada salida, «la frecuencia y
la dependencia con la que la aeronave deberá comunicarse posterior al
despegue» (8.3.1 b) 2)). En España, igual: el tráfico que va a entrar en
espacio controlado lleva la autorización del ATC, «which will be
re-transmitted by the AFIS» (AD 1.1, 5.6.1 E). La frase es la de siempre,
«CONTACT (unit call sign) (frequency)» (Doc 4444, 12.3.1.4 a), y quien vuela
colaciona como en los demás relevos.

**Cerca del campo.** La Gomera no tiene APP en su AD 2.18, pero su carta de
área, AD 2-GCGM ARR/DEP 1.1 (WEF 11-JUN-26), pone en su caja de comunicaciones
«TENERIFE SUR APP 127.700 MHz» y manda todas sus llegadas y salidas por «la ruta
autorizada por TENERIFE SUR APP». Los AFIS de Paraguay no tienen aproximación:
fuera del TMA de Asunción se sigue con Asunción Control hasta su frecuencia.

| Tramo                            | Quién lo da                 | Relevo                                |
|----------------------------------|-----------------------------|---------------------------------------|
| Llegando a La Gomera             | la de salida o la de ruta   | contact Tenerife Sur approach 127.700 |
| Entrando en la zona de La Gomera | Tenerife Sur APP            | contact La Gomera information 118.375 |
| Saliendo de La Gomera            | La Gomera AFIS              | contact Tenerife Sur approach 127.700 |
| Entrando en la zona de Pilar     | Asunción Control            | contact Pilar information 122.0       |
| Saliendo de Pilar                | Pilar AFIS                  | contact Asunción control 128.4        |

Mariscal, Pedro Juan y Concepción, como Pilar, cada uno con lo suyo.

**En el código.** `frecuenciaDelRelevo` y `distintivoDelRelevo`, en
`flight/relevo-de-frecuencia.ts`, leen el AFIS de la misma casilla que la
carta, `frecuenciasDeLaCarta`, que ahora devuelve también su distintivo. La
aproximación de un campo sin APP sale de `APROXIMACION_QUE_LO_SIRVE`, con su
fuente; hoy solo lleva La Gomera. Un AFIS sin ninguna, como los de Paraguay,
no tiene salida ni aproximación en la cadena de `flight/dependencia.ts`
(`sinAproximacion`): cerca de él se sigue con la de ruta. `Game.relevoDeFrecuencia`
ya no calla el relevo en un AFIS, y la radio de hablar pone la frecuencia nueva
en la activa en el mismo sitio que en los demás relevos (H181). Al empezar en
La Gomera, la reserva lleva la 127.700. En los dos peldaños de abajo la
instructora habla de «la torre», y en un AFIS sigue sin contarlo. **Hecho en
H183**: ahí lo cuenta con dos frases suyas, que no nombran la torre.

Donde el AIP no publica nada, Ayolas y Yvytu Rape, no hay torre que hable y no
hay relevo, como antes.

**Lo que se graba.** Cinco piezas, al final de la lista, una por distintivo
como las de la H180, con la receta del relevo que ya está:

| Voz            | Pieza                                            | Texto                          |
|----------------|--------------------------------------------------|--------------------------------|
| torre-canarias | `torre.canario.solo.contact.laGomeraInformation` | contact La Gomera information  |
| torre          | `torre.solo.contact.mariscalInformation`         | contact Mariscal information   |
| torre          | `torre.solo.contact.pedroJuanInformation`        | contact Pedro Juan information |
| torre          | `torre.solo.contact.concepcionInformation`       | contact Concepción information |
| torre          | `torre.solo.contact.pilarInformation`            | contact Pilar information      |

Hasta que estén, el relevo al AFIS se lee en la tira, la colación suena y la
radio cambia igual. «Contact Tenerife Sur approach» y «contact Asunción
control» ya están grabadas y suenan.

**Lo que no.**

- Los AFIS de Paraguay publican el español como único idioma (AD 2.17). El
  relevo del juego va en fraseología inglesa desde la H174, y el AFIS ya hablaba
  en inglés; no cambia aquí.
- El AD 2.17 de Mariscal da «MARISCAL RADIO» y su AD 2.18, «MARISCAL AFIS». Se
  sigue el 2.18, que es la tabla de radio, como en la H180.
- Pilar abre solo de día (HJ) y El Hierro es AFIS fuera del horario de su torre.
  El juego no lleva horarios de servicio.
- Los campos con torre y sin APP, Encarnación y Cuatro Vientos, siguen con
  «contact departure» sin cifra, como en la H180.

## Enmienda H183 (07-12-2026): cada vuelo empieza con la radio de cero, y el AFIS contado en casa

En los bancos de la H180 a la H182, unos segundos después de apagar en La
Gomera, el banco arranca la vuelta, pone el avión en el aire camino de Los
Rodeos y sonaba «contact Tenerife Sur approach one two seven decimal seven»
con su colación. Era un relevo de «tierra» a «aproximación» que nadie había
volado. Y en los dos peldaños de abajo el relevo a un AFIS seguía callado
desde la H182, porque las frases de la instructora hablan de «la torre». Es
#93.

**Lo que no se ponía a cero.** El vuelo nuevo (`empezarUnVueloNuevo`) ya
olvidaba la sintonía, la radio de hablar y lo contado, pero no la dependencia
del paso anterior, que lleva la holgura de la zona de la torre (11 NM y
4500 ft para salir, frente a 10 NM y 4000 ft para entrar). El salto, el de la
sonda `colocar` del banco y el del vuelo largo (`colocadoParaBanco`), no
olvidaba nada: la dependencia de antes del salto, leída contra la de después,
daba el relevo. Y un vuelo que empezaba en el aire salía siempre con la torre
del campo montado en la activa, aunque estuviera a cuarenta millas hablando
con la aproximación.

**Ahora.** `Game.radioDeCero` deja sin empezar la dependencia, la sintonía y
la radio de hablar, y la llaman los dos sitios donde empieza otra situación,
el vuelo nuevo y el salto. Lo contado por la instructora solo lo olvida el
vuelo nuevo: en el salto se recuerda. El primer paso sin empezar no da relevo
y pone la radio donde está el avión, con `radioAlEmpezar`, en
`flight/radio-al-empezar.ts`:

| Dónde empieza           | Dependencia             | Activa                     | Reserva          |
|-------------------------|-------------------------|----------------------------|------------------|
| En tierra o en la zona  | tierra o torre          | la torre o el AFIS del campo | su aproximación |
| Fuera de la zona        | la de donde está        | la que dejarían los relevos | la de antes     |

Fuera de la zona, la radio es la que habrían dejado los relevos de salida,
ruta y aproximación desde el campo de salida, con `alRelevo` y
`relevoQueSobra`, que son los pasos del relevo de verdad. A veinte millas de
La Gomera viniendo de Los Rodeos, la 127.700 en la activa y la 124.800 en la
reserva, como en el vuelo entero. En ruta entre islas, donde Canarias
Approach no tiene cifra publicada, se queda la última que la tenía, como en el
vuelo.

**El AFIS, en casa.** En los dos de abajo, `relevoEnCasa` elige la frase, una
vez por vuelo al salir y otra al llegar, como las de la torre. Un AFIS
informa y no da permisos (DINAC R11, apéndice 9, 5.1), así que sus frases no
dicen que se oye o se deja de oír una torre. Esperan su grabación, y hasta
entonces no suenan:

| Voz        | Clave                            | Texto |
|------------|----------------------------------|-------|
| instructor | `vuelo.radio.otraFrecuenciaAfis` | Ya salimos de la zona del aeropuerto: ahora nos habla un controlador, y la radio del aeropuerto ya no la oímos. |
| instructor | `vuelo.radio.otraVezAfis`        | Ya estamos cerca: oímos la radio de este aeropuerto, y a sus aviones. Acá no hay torre que dé permiso: la radio nos cuenta quién vuela, y decidimos nosotros. |

**Lo que no.**

- Después de un salto que deja el avión en la zona de la torre de llegada, la
  instructora de Taguató ya no cuenta la cota de la pista al entrar en ella
  (`contarLaCotaDeLaPista` mira la dependencia de antes). La cuenta la cadena
  del «¿y ahora qué?», como en un tramo corto.
- La radio de hablar al empezar en el aire no se prepara con la frecuencia
  siguiente: lleva la de antes en la reserva, como la deja un relevo.

## Enmienda H184 (07-12-2026): la bajada con su autorización y su QNH

En un trayecto entre campos la bajada pasaba más de cuatro minutos sin que
hablara nadie, salvo que tocara turbulencia: 276 s bajando a La Palma
(H180), 273 s a La Gomera (H183) y 251 s a Fuerteventura (la ronda de la
tanda 85). El hueco empieza al pasar diez mil pies y acaba con los flaps o el
relevo a la torre. Es #93.

**Lo que ya existía y no sonaba.** Al empezar a bajar, el juego ponía la
ventanilla de altitud en la altura del punto de final, y su comentario lo
decía: «la autorización para bajar todavía no la dice nadie por radio». El
QNH del destino solo salía escrito en el ATIS de la tira.

**Lo real.** La primera altitud que se autoriza por debajo del nivel de
transición va con el QNH (SERA.8015(eb)(3); AIP España, ENR 1.7-1), redondeado
al hectopascal de abajo (ENR 1.7-1; DINAC R11, apéndice 9, 6.3 f) 2)). Los
reglajes y las instrucciones de nivel se colacionan siempre
(SERA.8015(e)(1)(iii); DINAC R11, 3.7.3.1 c)). La altitud se dice en millares
y centenas, «tres mil cuatro cientos» (DINAC R10, vol. II, 5.2.1.4.1.1). La
altitud de transición es de 6000 ft en Canarias (ENR 1.7-1 y el AD 2.17 de
cada campo) y de 3000 ft en Paraguay (SGAS AD 2.1-17). El nivel de
transición no lo publica ninguno de los dos: lo da el ATS con el QNH del día.

**Ahora.** `flight/autorizacion-de-bajada.ts` decide lo que se dice de la
bajada por la radio, en su orden:

| Cuándo                                 | Quién                      | Qué                                                                 | Peldaño |
|----------------------------------------|----------------------------|---------------------------------------------------------------------|---------|
| En el punto de descenso                | la torre del destino       | «…, descend to altitude two thousand one hundred feet, QNH one zero one eight» | Taguató y Taguató Ruvicha |
| Detrás                                 | quien vuela                | la colación, con el distintivo al final                             | Taguató y Taguató Ruvicha |
| Detrás, una vez por vuelo              | la instructora             | qué es el QNH y dónde se pone                                       | Taguató |
| Al pasar la altitud de transición      | la instructora             | desde ahí la altura se cuenta con la presión del aeropuerto        | Taguató |

La altitud es la de la ventanilla, la del punto de final subida al centenar,
y el QNH es el del parte del destino. La tira lo escribe siempre con cifras;
las voces suenan solo con su grabación. Una altitud que no se puede montar con
millares y centenas no se dice. En los dos peldaños de abajo la rueda del
altímetro la gira la instructora y no hay número que dar.

**Lo que no.**

- El nivel de transición no se nombra: sin su cifra publicada, se usa la
  altitud de transición, que sí lo está.
- La autorización es de un solo escalón, hasta el punto de final. La
  aproximación de llegada no da otra más abajo ni autoriza el procedimiento.
  **Hecho en H188**: antes del primer punto del procedimiento el control lo
  autoriza, y con eso se baja por sus altitudes publicadas, sin otro escalón
  (RCA 4.6.9.4.2).
- Las piezas nuevas esperan su grabación (recetas en `frases-para-grabar.mjs`),
  y hasta entonces la bajada del banco sigue igual de callada.

## Enmienda H188 (07-12-2026): la autorización de aproximación, con su colación

Entre la autorización de bajada y el relevo a la torre no hablaba nadie: 251 s
bajando a Fuerteventura y 201 s a La Gomera en la última ronda, con un
tope de 200 en el banco. En ese tramo, en un vuelo de verdad, el control
autoriza la aproximación y quien vuela la colaciona. Es #93.

**Lo real.** La frase es «CLEARED (type of approach) APPROACH [RUNWAY
(number)]» (RD 1180/2018, anexo V, 1.3.2 f), con el distintivo de la aeronave
delante (anexo V, 0 c). Va después de la de bajada (RCA 4.3.12.1, en la
redacción del RD 1180/2018) y con margen para cumplirla (SERA.8015(a)(3)).
Autorizada, se baja por las altitudes del procedimiento (RCA 4.6.9.4.2). La
pista se colaciona siempre (SERA.8015(e)(1)(ii) y (iii); DINAC R 11, 3.7.3.1
c)), con el distintivo al final. «Report established» se le pide a quien
llega guiado por vectores a interceptar la final (RCA 4.6.9.4.1); el juego
vuela el procedimiento por sus puntos, sin vectores, así que no se pide.

**Cuál.** La que vuela el juego, si está en servicio. Las RNP «LPV ONLY» de
Canarias no lo están (SUP 155/26 a 159/26, hasta septiembre de 2027), y ahí
el control da la ILS de esa pista o, sin ILS, la RNP que sí lo está. Las
cartas, del índice del AD 2 de ENAIRE de 26-NOV-26 (AIRAC 11/26 y AMDT 413/26):

| Campo | Pista | La del juego             | La que se autoriza | Carta            |
|-------|-------|--------------------------|--------------------|------------------|
| GCXO  | 12    | RNP Z RWY 12 (LPV ONLY)  | ILS Z RWY 12       | AD 2-GCXO IAC 3  |
| GCXO  | 30    | RNP Z RWY 30 (LPV ONLY)  | ILS Z RWY 30       | AD 2-GCXO IAC 8  |
| GCTS  | 07    | RNP Z RWY 07 (LPV ONLY)  | ILS Z RWY 07       | AD 2-GCTS IAC 3  |
| GCTS  | 25    | RNP Z RWY 25 (LPV ONLY)  | ILS Z RWY 25       | AD 2-GCTS IAC 9  |
| GCLP  | 03L   | RNP RWY 03L (LPV ONLY)   | ILS Z RWY 03L      | AD 2-GCLP IAC 2  |
| GCLP  | 21R   | RNP Z RWY 21R (LPV ONLY) | ILS Z RWY 21R      | AD 2-GCLP IAC 15 |
| GCRR  | 03    | RNP Z RWY 03 (LPV ONLY)  | RWY 03 ILS         | AD 2-GCRR IAC 3  |
| GCRR  | 21    | RNP RWY 21 y VPT 1       | la misma           | AD 2-GCRR IAC 7  |
| GCFV  | 01    | RNP RWY 01               | la misma           | AD 2-GCFV IAC 8  |
| GCFV  | 19    | RNP RWY 19               | la misma           | AD 2-GCFV IAC 16 |
| GCLA  | 18    | RNP A                    | la misma           | AD 2-GCLA IAC 4  |
| GCLA  | 36    | RNP Z RWY 36 (LPV ONLY)  | RNP Y RWY 36       | AD 2-GCLA IAC 2  |

En Paraguay, Asunción, Guaraní, Encarnación, Mariscal y Pedro Juan: su RNP Z,
la misma del juego, en servicio (su AD 2.24). La Gomera, El Hierro, Concepción,
Pilar, Ayolas y Yvytu Rape no tienen aproximación publicada en el juego, que
hace ahí una final calculada: no hay nada que autorizar.

**Cuándo.** Con la bajada ya autorizada, a diez millas por la ruta del primer
punto del procedimiento, o en cuanto se pase si se llegó antes; nunca ya en la
torre. Una vez por plan.

**En el código.** `flight/autorizacion-de-aproximacion.ts` decide cuál, cuándo
y cómo se dice; `Game.autorizarLaAproximacion` la da en cada paso de la
ventanilla, detrás de la transición. La dice la voz de la torre del destino,
como la bajada, y quien vuela la colaciona. La tira la escribe siempre, «…,
cleared ILS Z approach runway 30»; las voces, solo con su grabación. En los
dos peldaños de abajo no cambia nada.

**Lo que se graba.** Al final de la lista:

| Voz                               | Pieza                        | Texto       |
|-----------------------------------|------------------------------|-------------|
| torre                             | `torre.solo.cleared`         | cleared     |
| torre-canarias                    | `torre.canario.solo.cleared` | cleared     |
| comandante                        | `piloto.solo.cleared`        | cleared     |
| torre, torre-canarias, comandante | `aproximacion.ils`           | ILS         |
| torre, torre-canarias, comandante | `aproximacion.rnp`           | RNP         |
| torre, torre-canarias, comandante | `aproximacion.approach`      | approach    |
| comandante                        | `piloto.solo.runway`         | runway      |
| comandante                        | `lado.left`, `lado.right`    | left, right |

Y las recetas, con el hueco `{aproximacion}` que llena `aproximacionEnRadio`:

| Receta                          | Fichero                             | Piezas                                                          |
|---------------------------------|-------------------------------------|-----------------------------------------------------------------|
| `torre.clearedApproach`         | `crudo/torre/recetas.json`          | `{c1}` a `{c5}`, `torre.solo.cleared`, `{aproximacion}`         |
| `torre.canario.clearedApproach` | `crudo/torre-canarias/recetas.json` | `{c1}` a `{c5}`, `torre.canario.solo.cleared`, `{aproximacion}` |
| `piloto.colacionAproximacion`   | `crudo/comandante/recetas.json`     | `piloto.solo.cleared`, `{aproximacion}`, `{c1}` a `{c5}`        |

Hasta que estén, la autorización y su colación se leen en la tira y la bajada
del banco suena igual de callada.

**Lo que dio el banco.** De Lanzarote a Fuerteventura en Taguató, con el JAZ
60 a la 01: la de bajada hacia los 1035 s y, a diez millas de SOTAD, que es el
IAF, «…, cleared RNP approach runway 01» con su colación hacia los 1150 s,
antes de la transición (1568 s) y del relevo a la torre (1727 s). Sin grabar,
la bajada sigue con 311 s callados, de 1257 s a 1568 s. Grabada, la
autorización parte el hueco de 165 s de antes en dos de menos de cien. El de
311 s es el tramo inicial de la carta, de SOTAD a LIRBU, en el que ya no queda
nada que autorizar.

**Lo que no.**

- La Gomera no tiene carta de aproximación por instrumentos, así que no admite
  la visual a un IFR (RCA 4.4.9.1). Su ARR/DEP 1 manda cancelar el plan IFR
  sobre YEQAI y pedir proceder a E2, y el control contesta «IFR FLIGHT
  CANCELLED AT (time)» (RCA 4.2.9.1). El juego no vuela por E2 y la hora no se
  monta con lo grabado. La bajada a La Gomera sigue en sus 201 s.
- La aproximación visual, que pide decir que se ve el campo (RCA 4.4.9.2 y
  4.6.9.5.2).
- Las cartas de Fuerteventura del juego son las del índice de 29-OCT-26. En el
  de 26-NOV-26 ya no hay «RNP RWY 01» ni «RNP RWY 19», sino una RNP Z (LPV
  ONLY) y una RNP Y de cada pista, con otros números de página. Se autoriza la
  que nombra la carta del juego; ponerla al día es de las cartas.
- El juego vuela el trazado de la RNP Z donde se autoriza la ILS Z. La final
  de las dos va por el eje de la misma pista; lo de antes, no siempre.

## Enmienda H194 (07-12-2026): la ruta trazada con el dedo en la carta del país

Lo último del cuerpo de #72: se dibuja la ruta con el dedo y el rumbo y la
distancia salen solos. Es lo primero que se aprende de navegación, con regla
y transportador sobre la carta antes de salir. Está en la carta del país del
hangar, que es donde se prepara el vuelo (`ui/carta/trazar-la-ruta.ts`).

**Cómo se mide, según el PHAK** (FAA-H-8083-25B, cap. 16):

- La línea va del centro del aeródromo de salida al centro del de llegada
  (p. 16-18). Un extremo que se suelta a menos de 22 px, media diana, de un
  campo se pega a su centro.
- El rumbo verdadero se mide contra el meridiano del punto medio, porque los
  meridianos se juntan hacia el polo (p. 16-5 y 16-16).
- El magnético resta la declinación este y suma la oeste (p. 16-7 y 16-8), y
  la declinación es la de la isógona más cercana a la ruta (p. 16-20): la del
  WMM2025 de `carta/declinacion.ts` en el punto medio, con el año de hoy.
- La distancia va por el círculo máximo en millas de 1852 m (BIPM, SI 8.ª ed.,
  p. 127), redondeada a la milla. Un grado de latitud da 60 NM.
- El rumbo se escribe en tres cifras con su grado, «005°». El norte es 360°.

**El rumbo impreso de las rutas usa la misma cuenta.** `rumboYMillas` tomaba
la declinación del campo de salida. De Pettirossi a Encarnación eso daba 158°
y la línea trazada encima daba 159°, porque la del punto medio es 15,9° W y
la de Asunción 15,7° W. Una carta no puede dar dos rumbos para la misma
línea, así que la ruta impresa, la ficha (CRS y DIST) y la línea trazada usan
ahora `medirLaRuta`.

Trazada encima de una ruta impresa, la línea dice lo mismo que ella: de Los
Rodeos a La Palma, 280° y 75 NM las dos. Las dos etiquetas una encima de otra
no se leían, así que la impresa que queda debajo de las cifras trazadas se
esconde mientras está la línea y vuelve con la goma.

**El gesto.** La propuesta de la H24c era un lápiz que se coge con un botón.
Se hizo sin modo:

- Arrastrar desde un aeródromo traza. Un toque sigue abriendo su ficha.
- Un trazo empieza cuando el dedo se ha movido 14 px (`UMBRAL_DEL_TRAZO`).
  Por debajo es un toque que tiembla.
- Solo los aeródromos llevan `touch-action: none`. Un dedo que empieza en el
  papel sigue rodando la página.
- El clic que llega con un trazo no abre ninguna ficha. Con el ratón llega
  al soltar. En el teléfono también llega uno, y abría la ficha del campo de
  salida (lo vio el banco). Se descarta cualquier clic en la carta durante el
  trazo y el primero después, hasta que empieza otro gesto.
- Se borra con la goma, un botón de 44 px junto a la línea. Una línea nueva
  quita la anterior. La goma borra al levantar el dedo y no al clic: en
  Guyrami, en la tablet, le llegaban el `pointerdown` y el `pointerup` y el
  navegador no daba el clic (lo vio el banco, tres tiradas de cuatro).
- La goma se pone en uno de cuatro sitios: debajo de la línea, encima,
  pasado el final o antes del principio. Gana el que cabe en la carta y pisa
  menos de lo impreso, y nunca el que tapa las cifras de la propia línea.
  Debajo y por el medio, que era el único sitio al principio, tapaba en el
  teléfono el «243°» de la ruta a La Gomera y el símbolo de Pilar.
- La línea no se guarda. Desaparece cuando se repinta el hangar.

**Por peldaños** (`loQueSeVeDeLaTraza`):

| Peldaño         | Línea y rayitas cada 10 NM | Rumbo y millas     | La instructora       |
|-----------------|----------------------------|--------------------|----------------------|
| Guyrami         | sí                         | no                 | `carta.traza.dibujo` |
| Tukã            | sí                         | no                 | `carta.traza.dibujo` |
| Taguató         | sí                         | «280°» y «75 NM»   | `carta.traza.cifras` |
| Taguató Ruvichá | sí                         | «280°» y «75 NM»   | no explica           |

Las rayitas son la escala de la regla. Más rayitas es más lejos, y eso se ve
sin leer. Van siempre cada 10 NM. Si caen a menos de 14 px, como en una ruta
de 150 NM en la carta pequeña del teléfono, van más cortas y finas, porque
juntas y gruesas formaban una cremallera. La instructora habla al soltar la primera línea, una vez por frase
y por visita al hangar. Al soltar suena el clic de la carta. Las cifras se
escriben pero no se dicen, porque cada rumbo y cada distancia necesitaría su
propia grabación. Las dos frases van al final de la lista de grabar.

**Pruebas.** `trazar-la-ruta.test.ts` compara la medida con la cuenta a mano
de Los Rodeos a La Palma (276,6° verdaderos, 3,7° W, 280° y 75 NM) y de
Pettirossi a Encarnación (142,8°, 15,9° W, 159° y 150 NM). También comprueba
la recíproca de Fuerteventura a Lanzarote, los 60 NM de un grado, que un
toque no traza y que las cifras salen solo desde Taguató.
`scripts/ver-la-ruta-trazada.mjs` arrastra con toques de verdad en tablet y
en teléfono tumbado, y prueba también el ratón, la goma y el toque que abre la
ficha.

**Lo que no.**

- El plano en vuelo (`ui/mapa.ts`) no traza. Es un lienzo con su propio
  toque, y la línea tendría que seguir al encuadre cuando se mueve.
- No hay rutas de varios tramos ni trazos desde un punto que no sea un
  aeródromo.
- La ruta no se guarda como plan de vuelo ni el avión la sigue, y no lleva
  viento, deriva ni tiempo. Quedan fuera de este encargo.

## Enmienda H195 (07-12-2026): la carta del país en el teléfono tumbado

En el teléfono tumbado (915 × 412) la caja de la carta medía 873 × 260 y el
Paraguay, que es alto y estrecho, llenaba el alto con 231 de ancho. Sobraban
618 px al lado, más que los 300 de `MARGEN_PARA_LA_FICHA`, y `ponerElMargen`
los guardaba para la ficha del aeródromo, que se abre sola con el destino
elegido. Al cerrarla, el hueco seguía guardado y quedaba en blanco: 642 de
873 px de papel, con las fichas de destino debajo, fuera de la vista. Con
Canarias pasaba lo mismo con 332 px.

La región no podía crecer. Ya llenaba el alto, y más grande se deformaba o se
cortaba. Lo que sobraba era la caja. Ahora, en la rejilla de destinos del
hangar, la caja se ciñe a la región y las fichas de destino van a su lado, en
tantas filas como hagan falta para que ninguna caiga debajo de la carta. La
ficha del aeródromo sale de la caja por la derecha y se pone encima de las
fichas de destino, como una hoja. Abrirla y cerrarla no mueve ni la región ni
las fichas, que es lo que pide `DESIGN.md` para la ficha de la carta.

| Pantalla | Carta    | Caja antes | Caja ahora | Región    | Papel en blanco con la ficha cerrada, antes | Ahora |
|----------|----------|------------|------------|-----------|---------------------------------------------|-------|
| 915×412  | Paraguay | 873 × 260  | 247 × 260  | 231 × 244 | 642 px                                      | 16 px |
| 915×412  | Canarias | 873 × 260  | 558 × 260  | 541 × 244 | 332 px                                      | 17 px |

Con la ficha abierta, la del Paraguay mide 614 × 260 y la de Canarias
303 × 260, al lado de la carta como antes (618 y 308).

De pie y en la tablet no sobra papel al lado y nada cambia. La letra de la
carta depende del alto de la caja y no del ancho, así que ceñirla no la
encoge.

Solo se ciñe donde lo de alrededor puede ocupar lo que la caja deja: la
rejilla de destinos, que lo dice con `data-cine-la-carta`. La carta del
final del vuelo sigue como estaba. El margen se decide con lo que mide la
caja sin ceñir, porque con lo que mide ceñida dejaría de sobrar papel, se
ensancharía y volvería a sobrar, sin parar. Y se mide quitando un momento el
ceñido, a lo ancho y a lo alto: en la tablet la caja saca el alto de la
rejilla, y medida ceñida se quedaba en cero (lo vio el banco).

**La goma.** En la carta pequeña del Paraguay los cuatro sitios de la goma
pisaban algo, y ganaba el que pisaba menos cosas aunque tapara la elevación
de Concepción. Ahora prueba cinco puntos a lo largo de la línea, por los dos
lados y a cuatro distancias, y cuenta cuánto tapa en píxeles de
todo lo que se lee: rótulos, nombres, cotas, cifras de rutas y de la
retícula, la leyenda y el descargo. Pesa primero lo que tapa de letra y
después lo que tapa de símbolos. Si ningún sitio queda libre de letra, como
en el teléfono con la línea de Pettirossi a Encarnación, el rótulo que
quedaría debajo se aparta mientras está la goma y vuelve con ella, igual que
las cifras impresas debajo de las de la línea.

**Pruebas.** `mapa-del-pais.test.ts` comprueba con `repartoDeLaCarta` que en
915 × 412 la región llena la caja y no deja más de 24 px de papel, con el
Paraguay y con Canarias; que la ficha tiene al lado sus 300 px y la región
mide lo mismo que en la caja entera; y que de pie y en la tablet nada cambia.
Con el reparto de antes, sin ceñir, falla con 642 y 332 px, lo mismo que
midió el navegador. `verificar-carteles` cierra la ficha en cada pantalla y
comprueba que no queda papel guardado al lado para nada.

## Enmienda H224 (09-12-2026): el perfil de la carta debajo del plano en vuelo

Lo último del cuerpo de #72: en Taguató Ruvichá, la carta de aproximación con
el perfil vertical debajo, también volando. La carta ya se dibujaba en la
ficha del campo (H24b), pero solo en el hangar. En vuelo, el plano no decía
dónde iba el avión respecto a la senda, los fijos o los mínimos.

### Qué se ve

Con el plano abierto en el calco de la radio, debajo del plano va el perfil de
la carta de la pista a la que se va: la del destino en una ruta y, en una
vuelta al campo, la del campo que se tiene debajo, por su cabecera en uso. Es
el mismo dibujo de la ficha (`perfilEnSvg`), con la misma escala, que ahora
es una función aparte (`escalaDelPerfil`) para que la ficha y el plano no
puedan decir cosas distintas. Encima lleva:

- **La raya de los mínimos**: la OCA de la categoría del avión, rotulada como
  en la tabla, «LNAV 840 (810)». Es la primera línea directa en servicio de la
  carta. Si no hay ninguna, la de circuito: las «LPV ONLY» de Canarias, con la
  LPV fuera por suplemento, rayan su CIRCLING. Ni ENAIRE ni la DINAC publican
  DA ni MDA, así que lo que se raya es la OCA y se llama así.
- **El avión**, a sus millas del punto al que mide la carta y a lo que marca
  su altímetro con el reglaje puesto, que es con lo que se comparan las
  altitudes de una carta. Las millas son horizontales hasta el LTP (el MAPt en
  las de circuito), puesto con el mismo `dondeCae` que la planta y corrido con
  el desplazamiento del campo. Pasado el umbral, cero. Más lejos que el primer
  punto de la carta se queda en el borde con una flecha, y más alto que la
  carta, arriba con otra. El morro mira a la pista y se da la vuelta si el
  avión se aleja.
- **En la cabeza**, la carta y las millas de verdad, «THR 6.0 NM».
- **Debajo**, los mínimos de su categoría línea a línea, en el orden de la
  carta, y los fuera de servicio tachados con «U/S».

Todo en el inglés de la carta (regla 3). Un helicóptero o la categoría E no
tienen columna en estas cartas: el perfil sale sin raya y sin fila. Una pista
sin carta transcrita no lleva perfil, y en los peldaños de abajo no sale.

### Se toca

Es HTML y SVG, como la ficha, y se toca igual (`tocarEnLaHoja`): el IF, el
FAF, el MAPt, la frustrada y tu avión dicen lo de siempre. La raya y la fila de
mínimos tienen un tipo nuevo, `oca`, porque la frase de `minimos` habla de la
tabla de cuatro columnas y aquí solo está la de tu avión. Su frase,
`carta.toca.oca`, va al final de la lista de grabar, sin renumerar nada.

### Lo que cuesta

El dibujo se monta una vez por carta, cabecera y avión. En cada fotograma, con
el plano abierto, solo cambia el `transform` del avión si se ha movido una
décima de unidad del dibujo, y la cifra de las millas cuando cambia su décima.
Con el plano cerrado no se calcula nada.

### Dónde va

En el portátil y de pie, debajo del plano y de su ancho; de pie, el plano se
encoge para que quepan los dos. Apaisado y con el dedo, al lado, que ahí lo
que falta es alto: en la tablet la concha va entonces sin cabecera y con las
lupas en columna, como ya iba en el teléfono, porque con la comandante
hablando la barra de arriba baja a dos filas y el perfil llegaba a la barra
del timón. Y siempre entre la palanca y el motor: al lado del plano la concha
se ensanchaba hasta tapar la esquina de la palanca, y el plano va por encima
de los mandos táctiles. Se deja libre su ancho a cada lado y, si no cabe
todo, se estrecha el perfil hasta 300 px y después el plano.

El perfil va sin el `zoom` del HUD en las pantallas bajas, como el plano
cuando se mide, y en vuelo lleva la letra chica de la ficha un punto más
grande: a 0,6 la cifra de una altitud se quedaba en siete píxeles, y con 11,5
unidades el RDH y las millas salían a 9,6 px en un teléfono de 780 × 360.

Medido con el banco de fotos de abajo y la GPU, con la concha ya entre los
mandos y sin tocar ninguno: en la tablet tumbada (1024 × 600) el perfil mide
de 314 a 349 px de ancho y su letra más chica de 10,4 a 11,6 px; en un
teléfono de 915 × 412, 309 × 212 y 10,3 px; en uno de 780 × 360 se queda en
sus 300 px, con el plano a 108 px, y la letra a 10,2 px porque el papel de
los lados baja a dos: lo que queda entre la palanca y el motor son 500 px. Con la concha centrada, la
letra llegaba a 11 y 12 px, pero tapaba la esquina de la palanca, y un mando
que no responde pesa más que medio punto de letra. En el portátil (1280 ×
800) va debajo del plano, a 288 px de ancho y con la letra a 9,5 px: ahí se
mira de cerca, y ensancharlo tapaba el cuadro.

### Las pruebas

`perfil-en-vuelo.test.ts`: el avión cae en el dibujo donde la carta pone sus
puntos (en el FAF de la 01 de Fuerteventura, a 7,4 NM y 2500 ft); más lejos y
más alto, en el borde y arriba, y nunca bajo la cota; en las directas, las
millas desde el FAF de su carta salen las suyas a menos de 0,15 NM, también
con el campo corrido, y cero pasado el umbral; la raya es LNAV 840 (810) en
la 01 de Fuerteventura y CIRCLING 2920 (850) en la 12 de Los Rodeos; un
helicóptero, sin raya ni fila; y en las 21 cartas, el dibujo en vuelo empieza
por el de la ficha entero y no escribe ninguna cifra que no traiga su carta.
Sin el cambio no carga: no existe el módulo ni la escala compartida.

`scripts/ver-perfil-en-vuelo.mjs` coloca el avión en la final de la 01 de
Fuerteventura (JAZ 90) y de la 12 de Los Rodeos (JAZ 20) a 16, 6 y 2,5 NM,
abre el plano en el calco de la radio y lo fotografía dos veces seguidas en la
tablet, en dos teléfonos tumbados y en el portátil. Mide en píxeles de
pantalla que el perfil se ve entero, que la concha cabe y no tapa la palanca
ni el motor, la letra, que el avión se ha movido entre las dos fotos y que en
Taguató no sale.

`npm run carteles`, 1265 de 1265, con el plano en vuelo de Los Rodeos y de
Pettirossi en Taguató Ruvichá, que ahora lleva el perfil, sin rótulos que se
pisen en ninguna pantalla.

## Enmienda H230 (09-12-2026): cantar la posición propia donde no hay nadie en la radio

En Ayolas y en la pista de Yvytu Rape no contesta nadie, y el juego volaba
callado. De verdad se canta la posición en la frecuencia, para que la oiga
quien ande cerca. Es #177, y la autoinformación que faltaba en #45.

**Cómo se dice.** La DINAC no publica una fraseología para esto: ni el AIP ni
los R2, R10, R11 o R91 la traen, y Ayolas sale en el AD 3 sin frecuencia. Se
sigue la de la FAA (AIM 4-1-9 g; AC 90-66C, 9.8 y 9.11.2) y la del CAP 413 de
la CAA (4.182 a 4.195), que dicen lo mismo y en el mismo orden: a quién, el
campo con *traffic*; quién, el distintivo; dónde, el tramo y la pista con su
número; y el campo otra vez al final. Nadie contesta y no da preferencia.

    Ayolas traffic, Zulu Papa Tango Bravo Charlie, downwind runway one three, Ayolas

Se canta en cinco momentos: al alinearse para salir (*lining up for departure
runway*), en el viento en cola, en la base, en final y con la pista libre
(*clear of runway*). La subida y el tramo cruzado, no, que no los pide
ninguna de las dos. Sin frecuencia dicha: la de Ayolas no está publicada y no
se inventa.

**En inglés.** El R10 de la DINAC (vol. II, 5.2.1.2.1) deja hablar en
castellano o en inglés, y en un aeródromo del interior de Paraguay lo normal
es el castellano. El juego habla la radio en inglés en todas partes (regla 3
de AGENTS.md y `i18n/habla.ts`), y esto también; lo que la explica va en
castellano.

**Una vez por momento.** Lo rearma pasar a otro, no el reloj: alargar el
viento en cola tres minutos lo canta una vez. El tramo se mira con el mismo
circuito que el de la torre, porque en Taguató y en Taguató Ruvichá no se
dibuja y no había otro. Ver `flight/autoinformacion.ts`.

**Quién la dice.**

- En los tres peldaños de abajo, la instructora por quien vuela, con la tira
  en los que tienen texto. La primera vez de cada vuelo cuenta detrás por qué.
- En el de cabina, quien vuela elige la frase entre tres. Cada botón lleva el
  dibujo de su momento, el de su tarjeta de siempre, y la frase en inglés con
  su glosa. Por la radio sale siempre la que toca, con la voz de la comandante
  como las colaciones; si no era la elegida, la instructora dice cuál era y la
  tarjeta la pone en verde. Lo que no se elige antes del momento siguiente se
  queda sin decir.

Va por la boca de todos y espera su turno detrás de la torre y de la
instructora. La llamada, solo con su grabación; sin ella, la tira.

**Lo que hay que grabar**, al final de la lista para no renumerar: en la
comandante y en la instructora, `autoinfo.solo.traffic` y las cinco piezas de
cada momento; en la instructora, además, las cifras y `destino.ayolas` y
`destino.yvytu-rape`. Las recetas son `autoinfo.<momento>` en la comandante y
`autoinfo.instructora.<momento>` en la instructora, dos claves porque el pack
se queda con el primer manifiesto que tenga una. Y las cuatro frases
`vuelo.autoinfo.*` de la instructora, que esperan su toma.

**Banco.** `scripts/oir-la-autoinformacion.mjs` pone el JAZ 20 en Ayolas en el
viento en cola veinte segundos, luego en la base y luego en la final, con la
Intel. En Tuká, 5 de 5: *downwind*, *base* y *final* una vez cada uno, con el
campo al principio y al final y la pista 02, y el viento en cola sin
repetirse. En Taguató Ruvichá sale la tarjeta con tres, cabe entera en el
teléfono tumbado (844 × 390) y la elección se ve: la buena en verde y la
elegida, si no era, con su borde. La primera tirada no cantó ni el viento en
cola ni la base, porque en Ayolas el vuelo lleva otro campo por destino y el
tramo preguntaba por eso; ahora lo dice el rumbo, a menos de 45° del tramo.
