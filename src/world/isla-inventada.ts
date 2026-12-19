/**
 * **Una isla volcánica que no existe**, generada a partir de una semilla.
 *
 * Es el primero de los escenarios inventados que pide el issue #14 —el
 * desierto, el glaciar y la cordillera vendrán por la misma puerta—, y entra
 * como entran el Valle y el Chaco: un relieve que sale de una semilla y una
 * paleta pintada por bandas. La diferencia es que el ruido suelto de
 * `generarHeightfield` no sabe hacer una isla. Se probó en su día con Tenerife
 * —una elipse y ruido encima, mil cuatrocientas combinaciones— y lo que salía
 * era una tarta con lomas, no una isla. Así que aquí se dibuja por piezas, con
 * lo que hace que una isla volcánica **se lea** como tal desde el aire:
 *
 * - **Un cono**, de laderas cóncavas: empinado arriba y tendido abajo, que es
 *   el perfil de cualquier volcán de escudo o estratovolcán viejo.
 * - **Barrancos** que bajan en radio desde la cumbre hasta el mar, en V,
 *   hondos a media ladera, y que en la costa llegan al agua: en su boca queda
 *   una playa. Es lo primero que se ve de La Gomera o de El Hierro desde el
 *   aire, y lo que distingue una isla de un montón de arena.
 * - **Acantilados** en la costa de barlovento, que es la que el mar y el
 *   viento comen, y costa baja con calas en la de sotavento.
 * - **Conos secundarios**, cada uno con su cráter: los volcanes pequeños de
 *   las erupciones de ladera.
 * - **Una fajana**: la plataforma de lava que una colada deja al pie de la
 *   montaña cuando llega al mar. Es donde cabe una pista en una isla así —la
 *   de La Palma está en una repisa entre el mar y la montaña— y es donde va.
 *
 * Todo sale de la semilla y de los números de `IslaInventada`: la misma
 * semilla da la misma isla en cada partida y en cada máquina, nudo a nudo.
 * Una prueba lo comprueba.
 *
 * Las coordenadas son las del mundo: x al este y **z al sur**, como en el
 * resto del terreno. Ver `rumbo.ts`.
 */

import { mulberry32, ValueNoise2D } from "./noise";

export interface IslaInventada {
  /** Centro de la isla, m. La cumbre cae cerca, no encima: la corre el ruido. */
  readonly centro: readonly [number, number];
  /** Rumbo verdadero del eje largo de la isla, grados. */
  readonly eje: number;
  /** Semiejes de la costa, m: a lo largo del eje y de través. */
  readonly semiejes: readonly [number, number];
  /** Cota de la cumbre, m. */
  readonly cumbre: number;
  /**
   * De dónde sopla el viento de casi siempre, grados verdaderos. En esa costa
   * van los acantilados altos, y en la de enfrente las calas.
   */
  readonly barlovento: number;
  /**
   * Cuántos barrancos bajan de la cumbre al mar. **Par**: el ángulo da la
   * vuelta en ±180° y con un número impar el barranco de ahí se partiría en
   * un escalón.
   */
  readonly barrancos: number;
  /** Cuántos conos secundarios salpican las laderas. */
  readonly conos: number;
  /**
   * La fajana donde va la pista: centro, rumbo verdadero del lado largo,
   * medio largo y medio ancho, m, y su cota del lado del mar y del de la
   * montaña. La pista del escenario tiene que caer dentro, con sitio.
   */
  readonly fajana: {
    readonly x: number;
    readonly z: number;
    readonly rumbo: number;
    readonly medioLargo: number;
    readonly medioAncho: number;
    readonly cotaMar: number;
    readonly cotaMonte: number;
  };
}

/** Lo que se calcula una vez por isla y no en cada nudo. */
interface Preparada {
  readonly isla: IslaInventada;
  readonly ruido: ValueNoise2D;
  /** Fase de los barrancos, rad, y la hondura de cada uno, m. */
  readonly fase: number;
  readonly honduras: readonly number[];
  readonly conos: readonly {
    readonly x: number;
    readonly z: number;
    readonly alto: number;
    readonly radio: number;
  }[];
}

/**
 * Lo que la semilla decide de una vez: la fase de los barrancos, lo hondo de
 * cada uno y dónde caen los conos. Con `mulberry32`, que da la misma serie en
 * cualquier máquina; `Math.random` daría otra isla en cada partida.
 */
export function prepararIsla(isla: IslaInventada, semilla: number): Preparada {
  const azar = mulberry32(semilla ^ 0x15a1a);
  const fase = azar() * Math.PI * 2;
  const honduras = Array.from(
    { length: isla.barrancos },
    // Unos hondos y otros apenas marcados, como en cualquier isla: todos
    // iguales se leerían como los gajos de una naranja.
    () => 60 + azar() * 160,
  );
  const [cx, cz] = isla.centro;
  const [a, b] = isla.semiejes;
  const conos: Preparada["conos"][number][] = [];
  let intentos = 0;
  while (conos.length < isla.conos && intentos++ < 200) {
    const ang = azar() * Math.PI * 2;
    const u = 0.3 + azar() * 0.45;
    const x = cx + Math.cos(ang) * a * u * 0.92;
    const z = cz + Math.sin(ang) * b * u * 0.92;
    // Ni encima de la fajana —un cono en la pista sería un cono en la pista—
    // ni pegados entre sí.
    const f = isla.fajana;
    const lejosDeLaFajana =
      Math.hypot(x - f.x, z - f.z) > f.medioLargo + 900;
    const lejosDeOtros = conos.every(
      (c) => Math.hypot(c.x - x, c.z - z) > 1100,
    );
    if (!lejosDeLaFajana || !lejosDeOtros) continue;
    conos.push({ x, z, alto: 80 + azar() * 90, radio: 380 + azar() * 220 });
  }
  return { isla, ruido: new ValueNoise2D(semilla), fase, honduras, conos };
}

/**
 * La cota de la isla en un punto, m. Fuera de la costa, cero: lo que queda con
 * las cuatro esquinas bajo el agua no se malla, y el mar lo pinta el agua.
 */
export function alturaDeLaIsla(p: Preparada, x: number, z: number): number {
  const { isla, ruido } = p;
  const { dx, dz, u, rumbo, largo, ancho } = dondeCae(p, x, z);

  // ── El cono ──
  // Exponente algo mayor que uno: la ladera cóncava de un volcán viejo. Con
  // uno sería un cucurucho; con uno y medio, el tercio de fuera de la isla
  // quedaba por debajo de los doscientos metros, una tarta con su vela.
  let h = u < 1 ? isla.cumbre * Math.pow(1 - u, 1.25) : 0;

  // La piel: rugosidad que crece con la cota, porque arriba hay roca y coladas
  // y abajo sedimento. Y crestas suaves que rompen la ladera lisa.
  const alto = Math.min(1, h / isla.cumbre);
  h +=
    (ruido.fbm(x / 650 + 2.1, z / 650 + 8.3, 4) - 0.5) * 90 * Math.sqrt(alto) +
    (ruido.ridged(x / 1500 - 6.6, z / 1500 + 3.9, 3) - 0.45) * 70 * alto;

  // ── El acantilado ──
  // Alto en la costa de barlovento y bajo en la de sotavento, pero en toda la
  // isla: una costa volcánica es de piedra. Las calas, donde dice el ruido a lo
  // largo de la costa, lo rebajan a un tercio, no lo quitan.
  const delViento =
    Math.cos(rumbo - (isla.barlovento * Math.PI) / 180) * 0.5 + 0.5;
  const cala = suave(
    0.38,
    0.6,
    ruido.fbm(Math.cos(rumbo) * 2.6 + 50, Math.sin(rumbo) * 2.6 - 50, 2),
  );
  const acantilado = (12 + 150 * Math.pow(delViento, 1.5)) * (0.3 + 0.7 * cala);
  // Sube de golpe en los últimos ciento y pico metros: ahí está la pared.
  if (u < 1) h += acantilado * (1 - suave(0.965, 1, u));

  // ── Los barrancos ──
  const { fuerza, hondo } = cauce(p, dx, dz, u, rumbo);
  // Sin cavar por debajo del mar: en la boca, el fondo del barranco llega a
  // la orilla y queda una playa de lo que baja.
  const suelo = 2.5 + 260 * Math.pow(Math.max(0, 1 - u), 2);
  if (h > suelo) h = Math.max(suelo, h - hondo * fuerza);

  // ── Los conos ──
  for (const c of p.conos) {
    const d = Math.hypot(x - c.x, z - c.z);
    if (d >= c.radio) continue;
    const k = 1 - d / c.radio;
    // Cono de picón, y el cráter: un cuenco de un tercio del radio.
    h += c.alto * Math.pow(k, 1.25);
    const crater = 1 - d / (c.radio * 0.3);
    if (crater > 0) h -= c.alto * 0.42 * crater * crater;
  }

  // ── El cráter de la cumbre ──
  // Pequeño y poco hondo: lo justo para que la cumbre se lea como la boca de
  // un volcán y no como un cerro cualquiera.
  const enCumbre = 1 - Math.hypot(largo, ancho) / 420;
  if (enCumbre > 0) h -= 85 * enCumbre * enCumbre;

  // ── El fondo ──
  // A cero, dos metros bajo la lámina, como el mar de Copernicus en las islas
  // de verdad. Se probó hundido hasta ciento cuarenta metros, y los cuadros
  // de la orilla —los que tienen una esquina en tierra y se mallan— bajaban
  // en picado hasta el fondo: a través del agua se veía una falda de dientes
  // de sierra alrededor de toda la isla.
  if (u >= 1) h = Math.min(h, 0);

  // ── La fajana ──
  return conLaFajana(isla, ruido, x, z, h);
}

/** Dónde cae un punto respecto de la isla: el marco que usan las piezas. */
function dondeCae(p: Preparada, x: number, z: number) {
  const { isla, ruido } = p;
  const [cx, cz] = isla.centro;
  const [a, b] = isla.semiejes;
  // La costa no es una elipse: se tuerce con dos ruidos, uno de cabos y
  // ensenadas y otro de entrantes pequeños.
  const wx =
    (ruido.fbm(x / 2300 + 13.1, z / 2300 - 7.7, 3) - 0.5) * 1100 +
    (ruido.fbm(x / 520 - 3.3, z / 520 + 21.9, 2) - 0.5) * 220;
  const wz =
    (ruido.fbm(x / 2300 - 41.2, z / 2300 + 5.4, 3) - 0.5) * 1100 +
    (ruido.fbm(x / 520 + 17.5, z / 520 - 9.2, 2) - 0.5) * 220;
  const dx = x + wx - cx;
  const dz = z + wz - cz;
  // A lo largo del eje y de través, con el eje como rumbo verdadero.
  const t = (isla.eje * Math.PI) / 180;
  const largo = dx * Math.sin(t) - dz * Math.cos(t);
  const ancho = dx * Math.cos(t) + dz * Math.sin(t);
  const u = Math.hypot(largo / a, ancho / b);
  // Hacia dónde mira este punto desde el centro, como rumbo verdadero.
  const rumbo = Math.atan2(dx, -dz);
  return { dx, dz, u, rumbo, largo, ancho };
}

/**
 * Cuánto de barranco tiene un punto —de cero en el lomo a uno en el cauce— y
 * lo hondo que es ese barranco.
 *
 * En radio desde el centro, cada uno culebreando un poco con la distancia. En
 * V, y la V se ensancha en metros hacia la costa como en uno de verdad:
 * doscientos y pico metros de borde a borde a media ladera, más en la boca.
 * Empiezan por debajo de la cumbre: si llegaran arriba, la cumbre saldría con
 * almenas.
 */
function cauce(
  p: Preparada,
  dx: number,
  dz: number,
  u: number,
  rumbo: number,
): { fuerza: number; hondo: number } {
  const r = Math.hypot(dx, dz);
  const culebreo = (p.ruido.fbm(r / 2400 + 31.4, rumbo * 0.9, 2) - 0.5) * 0.35;
  const n = p.isla.barrancos;
  const giro = (Math.atan2(dz, dx) + culebreo - p.fase) * (n / 2);
  const cual = ((Math.round(giro / Math.PI) % n) + n) % n;
  const hondo = p.honduras[cual] ?? 100;
  const v = Math.max(0, 1 - Math.abs(Math.sin(giro)) / 0.36);
  const tramo = suave(0.22, 0.5, u) * (u < 1.02 ? 1 : 0);
  return { fuerza: Math.pow(v, 1.25) * tramo, hondo };
}

/**
 * **Cuánto de cauce de barranco hay en un punto**, de cero a uno: para el
 * color. El fondo de un barranco es lo más verde de una isla seca —palmeras,
 * cañas, la poca agua que corre—, y pintado así se lee el barranco aunque el
 * sol le dé de lleno.
 */
export function barrancoEn(p: Preparada, x: number, z: number): number {
  const { dx, dz, u, rumbo } = dondeCae(p, x, z);
  return u < 1 ? cauce(p, dx, dz, u, rumbo).fuerza : 0;
}

/**
 * La plataforma de la pista encima de lo que hubiera.
 *
 * Una colada que llega al mar rellena lo que encuentra: el pie de la montaña
 * queda enterrado y el mar retrocede. Por eso **no es un máximo**: dentro, la
 * cota es la de la fajana aunque debajo hubiera ladera, y por el lado de la
 * montaña se funde con ella en una rampa —el acantilado viejo que queda
 * detrás de toda fajana—. Por el lado del mar acaba en un escalón bajo, con el
 * fondo justo delante.
 */
function conLaFajana(
  isla: IslaInventada,
  ruido: ValueNoise2D,
  x: number,
  z: number,
  h: number,
): number {
  const f = isla.fajana;
  const t = (f.rumbo * Math.PI) / 180;
  const dx = x - f.x;
  const dz = z - f.z;
  const largo = dx * Math.sin(t) - dz * Math.cos(t);
  const ancho = dx * Math.cos(t) + dz * Math.sin(t);
  // Distancia con signo a un rectángulo de esquinas redondas: negativa dentro.
  const redondeo = 260;
  const qx = Math.abs(largo) - (f.medioLargo - redondeo);
  const qz = Math.abs(ancho) - (f.medioAncho - redondeo);
  // Y el borde torcido: una colada no acaba en un rectángulo, acaba en
  // lenguas. El ruido no llega dentro —el borde se mueve como mucho ciento
  // cincuenta metros y la pista queda a más de doscientos del filo—.
  const d =
    Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) +
    Math.min(Math.max(qx, qz), 0) -
    redondeo +
    (ruido.fbm(x / 420 + 7.3, z / 420 - 2.9, 3) - 0.5) * 300;
  if (d > 420) return h;

  // ¿Hacia qué lado del ancho queda el mar? Hacia el que está más lejos del
  // centro de la isla.
  const [cx, cz] = isla.centro;
  const haciaFuera =
    (f.x - cx) * Math.cos(t) + (f.z - cz) * Math.sin(t) >= 0 ? 1 : -1;
  // De cero en el borde de la montaña a uno en el del mar.
  const alMar = Math.min(1, Math.max(0, (ancho * haciaFuera) / (2 * f.medioAncho) + 0.5));
  const cota = f.cotaMonte + (f.cotaMar - f.cotaMonte) * alMar;

  if (d <= 0) return cota;
  // Fuera: hacia la montaña, rampa ancha; hacia el mar, escalón corto.
  const w = 1 - suave(0, alMar > 0.5 ? 90 : 420, d);
  return w * cota + (1 - w) * h;
}

/**
 * **De qué lado del viento cae un punto**: uno en la costa de barlovento, menos
 * uno en la de sotavento y cero de través o en la cumbre.
 *
 * Es lo que pinta el lado verde y el lado seco (#87): el alisio sube por una
 * ladera, se enfría, se le pega la nube y deja la lluvia; baja por la otra
 * seco. En cualquier isla del alisio se ve desde el aire antes que nada, y
 * una isla con el mismo verde alrededor se lee de plástico.
 */
export function ladoDelViento(isla: IslaInventada, x: number, z: number): number {
  const [cx, cz] = isla.centro;
  const dx = x - cx;
  const dz = z - cz;
  const r = Math.hypot(dx, dz);
  // Sin raya en la cumbre: ahí se juntan los dos lados.
  const fuera = suave(300, 1400, r);
  if (fuera <= 0) return 0;
  const rumbo = Math.atan2(dx, -dz);
  return Math.cos(rumbo - (isla.barlovento * Math.PI) / 180) * fuera;
}

/** Paso suave de 0 a 1 entre `a` y `b`. */
function suave(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
