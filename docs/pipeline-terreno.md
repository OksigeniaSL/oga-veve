# Pipeline de terreno

Cómo se pasa de un dato de satélite a un valle por el que se puede volar.

## 1. Conseguir la tesela

Los datos son **NASADEM / SRTM a 1 arcosegundo** (~30 m), de la NASA. Son de
dominio público: se pueden usar, vender y redistribuir sin pedir permiso
(ver [ADR 0003](adr/0003-terreno-nasadem.md)).

Dos sitios de descarga:

- [Earthdata Search](https://search.earthdata.nasa.gov) — colección
  `NASADEM_HGT v001`. Pide registro gratuito.
- [OpenTopography](https://portal.opentopography.org/raster?opentopoID=OTSDEM.032021.4326.3)
  — SRTM GL1, sin registro, con recorte por rectángulo.

Cada tesela cubre un grado por un grado y se llama por su esquina suroeste.
Paraguay va de los 19° a los 27° sur y de los 54° a los 62° oeste.

| Zona | Teselas de partida |
|---|---|
| Cordillera de los Altos / Asunción | `S26W058`, `S26W057`, `S25W058` |
| Encarnación y el Paraná | `S28W056`, `S28W057` |
| Chaco central | `S23W060`, `S23W061` |
| Saltos del Monday / Ciudad del Este | `S26W055` |

Las teselas **no se versionan**: pesan 25 MB cada una y `.gitignore` excluye
`datos/dem/`. Se descargan y se convierten.

## 2. Convertir a mapa de altura

```bash
mkdir -p datos/dem
# ...descargar S26W057.hgt en datos/dem/
node scripts/hgt-a-heightmap.mjs datos/dem/S26W057.hgt --size 1025
```

Genera dos ficheros en `public/assets/terreno/`:

- `S26W057.png` — mapa de altura en escala de grises de **16 bits**. Ocho
  bits darían escalones de varios metros y el terreno saldría aterrazado.
- `S26W057.json` — cota mínima y máxima. El PNG solo guarda 0..65535; sin
  esos dos números no se puede volver a metros.

La conversión no depende de ninguna biblioteca externa: el codificador PNG
está en el propio script.

## 3. Enganchar el mapa al escenario

Hoy los escenarios de `src/world/scenarios.ts` generan el relieve por código
a partir de una semilla. Para usar un mapa real, el escenario apuntará al PNG
y `buildHeightfield` leerá de ahí en vez de del generador de ruido. El resto
—color por bandas, agua, pista, muestreo de cota— no cambia.

Esa es la razón de que la generación esté aislada en una sola función.

## 4. Elegir la paleta

El color no viene de ninguna ortofoto: se elige a mano por bandas de altitud
en el escenario. Reglas que funcionan:

- Entre cuatro y seis bandas. Con menos se ve plano, con más deja de leerse.
- Saturación baja en las cotas altas: las montañas lejanas tiran a gris.
- El color de la niebla debe estar cerca del color del cielo en el horizonte,
  o se ve el corte donde acaba el terreno.
- Probar siempre en una pantalla mala. Lo que se ve bien en un monitor bueno
  se ve lavado en la tablet de un colegio.

## 5. Un escenario inventado

Exactamente el mismo camino, saltándose el paso 1: se genera el mapa de
altura con lo que sea —ruido, un dibujo a mano en escala de grises, un mapa
esculpido en cualquier editor— y se guarda como PNG de 16 bits. Un desierto,
un glaciar o una isla que no existe entran por la misma puerta que Paraguay.

### La isla Yvyty, el primero que se hizo así

La isla (#14) no se guardó en un PNG: se genera al arrancar, nudo a nudo,
desde su semilla (`src/world/isla-inventada.ts`), igual que el Valle y el
Chaco. Pesa cero kilobytes y sale idéntica en cada máquina; una prueba lo
comprueba con una huella de cotas.

Lo que no sirvió: el ruido suelto con una elipse encima. Se había probado ya
con Tenerife y sale una tarta con lomas. Una isla volcánica se lee desde el
aire por cinco cosas, y hay que ponerlas a propósito:

- el perfil del cono, cóncavo (exponente algo mayor que uno: con uno y medio
  el tercio de fuera de la isla queda por debajo de los doscientos metros);
- barrancos en radio, anchos —una V de cuatrocientos metros de boca a media
  ladera—, que en la costa llegan al mar y dejan una playa;
- acantilados en la costa de barlovento y calas en la de sotavento;
- conos secundarios con su cráter;
- y la repisa llana donde cabe una pista, que en una isla de verdad es una
  fajana o una plataforma costera, y que hay que alargar más allá de los
  umbrales: sin eso, la senda de tres grados pasaba a diez metros del
  terreno a un kilómetro de la 14.

Y en la paleta, dos cosas que en Paraguay no hacían falta:

- **La arena es una banda estrecha**, de dos a ocho metros. Más ancha y la
  costa entera sale de playa; así solo aparece donde la costa es baja, que es
  en las calas y en la boca de los barrancos.
- **El lado verde y el lado seco.** Con bandas solo por altitud, la isla sale
  del mismo verde alrededor y se lee de plástico. Cada nudo se tiñe según
  mire al alisio o le dé la espalda: monte de niebla a media ladera en
  barlovento, ocre hasta la costa en sotavento, y la roca de las paredes sin
  tocar.
- **La roca, en las paredes y no en la ladera.** La cuenta de la pendiente
  está hecha para lomas, y en una isla volcánica cualquier ladera de diecisiete
  grados salía con un tercio de piedra: vista con la Intel, la isla entera de
  un pardo claro. Ahí la roca empieza pasados esos diecisiete grados.
- **Bandas más oscuras de lo que parece.** A veinticinco grados sur el sol de
  mediodía está casi en la vertical, aclara y calienta todo lo que le mira, y
  un ocre de costa que en la paleta parece tierra sale color playa.
- **El mar a cero**, dos metros bajo la lámina, como el de Copernicus. Hundido,
  los cuadros de la orilla —los que tienen una esquina en tierra y se mallan—
  caen en picado, y a través del agua se ve una falda de dientes de sierra
  alrededor de la isla.

Y en la segunda pasada, vista con la Intel, la isla seguía leyéndose como
una duna. Lo que la hizo volcánica:

- **La roca de una isla volcánica es basalto**, oscuro, no el gris claro de
  los demás escenarios, que es el de una caliza. Y en las paredes de los
  barrancos se ven las coladas apiladas: capas pardas y rojizas entre las
  negras, que se pintan por la cota.
- **Las playas, negras.** La arena clara es de islas viejas o de conchas.
- **El lado verde, monte cerrado**, no un tinte de un tercio: con árboles
  sueltos sobre una ladera parda, el verde se lee como puntos. El color del
  suelo hace el bosque desde lejos y los árboles se juntan donde va la nube.
  El lado seco, pardo y rojizo, y casi sin árboles.
- **Lo que no sale de una banda**: lenguas de malpaís que bajan de los conos
  hasta el mar, los conos de picón con la boca oscura y la fajana de colada
  vieja. Son las tres cosas que más dicen «volcán» desde el aire.
- **El sol aclara menos en la isla, y calienta tiñendo, no mezclando.** Con
  la cuenta de los demás, todo lo que mira al sol del mediodía subía un veinte
  por ciento y se mezclaba con un ocre claro. El color se mezcla en lineal, y
  un diez por ciento de ocre claro sobre el verde oscuro del monte lo deja en
  oliva (medido con la Intel: 91, 85, 56). Multiplicando, lo oscuro sigue
  oscuro: el monte sale verde y el basalto, negro.
- **La rompiente.** Una costa que acaba en el agua a secas se lee recortada y
  pegada encima. Una cinta blanca sobre la lámina, donde el relieve cruza el
  nivel del mar, ancha a barlovento y a trozos en la calma.
- **Una cumbre con cráter no es una punta con un cuenco restado**: si la
  punta del cono sube más de lo que se resta, sigue siendo una punta. El
  cráter se cava desde la cota de su borde. Y nada que dependa de hacia dónde
  mira un punto desde el centro puede llegar entero a la cumbre: ahí se juntan
  todas las direcciones y sale una costura con dientes.
- **La pista, oscura y en su franja clara.** El firme pardo de las pistas de
  juguete sobre una ladera parda no se veía en final a dos kilómetros. Con el
  firme oscuro y la franja de tierra apisonada alrededor, se ve como cualquier
  pista desde el aire: una raya clara con otra oscura dentro.
