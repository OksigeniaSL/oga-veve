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
 * - **Barrancos** que bajan en radio desde la cumbre hasta el mar, de
 *   paredes empinadas y fondo llano, hondos a media ladera, y que en la
 *   costa llegan al agua: en su boca queda una playa. Es lo primero que se ve
 *   de La Gomera o de El Hierro desde el aire, y lo que distingue una isla de
 *   un montón de arena.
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
  /**
   * Cota a la que llegaría la punta del cono, m. No llega: el cráter la corta,
   * y lo más alto de la isla queda en su borde, un centenar de metros más
   * abajo.
   */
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
  /**
   * Las coladas recientes: de qué cono salen, hacia dónde bajan —vector
   * unitario— y cuánto corren. Ver `coladaEn`.
   */
  readonly coladas: readonly {
    readonly x: number;
    readonly z: number;
    readonly ux: number;
    readonly uz: number;
    readonly largo: number;
    readonly fase: number;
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
  /*
   * Las coladas, con su propio sorteo y no con el de arriba: tirar más dados
   * de `azar` movería los conos, y con ellos la isla que todos conocen, solo
   * por pintar unas lenguas negras encima.
   */
  const otro = mulberry32(semilla ^ 0xc01ada);
  const coladas: Preparada["coladas"][number][] = [];
  for (const c of conos) {
    if (otro() > 0.6) continue;
    // Ladera abajo, que en un volcán es hacia fuera, torcida lo que diga el dado.
    const ang = Math.atan2(c.z - cz, c.x - cx) + (otro() - 0.5) * 0.6;
    coladas.push({
      x: c.x,
      z: c.z,
      ux: Math.cos(ang),
      uz: Math.sin(ang),
      largo: 2200 + otro() * 2000,
      fase: otro() * 100,
    });
  }
  return { isla, ruido: new ValueNoise2D(semilla), fase, honduras, conos, coladas };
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
  //
  // Sin punta: dentro del borde del cráter el cono se queda a la cota del
  // borde, y el cráter se cava desde ahí. Ver «El cráter de la cumbre».
  const rc = Math.hypot(largo, ancho);
  const uCono = rc < RADIO_DEL_CRATER ? (u * RADIO_DEL_CRATER) / Math.max(rc, 1) : u;
  let h = uCono < 1 ? isla.cumbre * Math.pow(1 - uCono, 1.25) : 0;

  // La piel: rugosidad que crece con la cota, porque arriba hay roca y coladas
  // y abajo sedimento. Y crestas suaves que rompen la ladera lisa. En la
  // cumbre se calma: con toda su fuerza arriba, el ruido levantaba dos dientes
  // contra el cielo y la cumbre se leía como una sierra y no como un volcán.
  const alto = Math.min(1, h / isla.cumbre);
  const calma = 0.35 + 0.65 * suave(RADIO_DEL_CRATER * 0.5, RADIO_DEL_CRATER + 600, rc);
  h +=
    ((ruido.fbm(x / 650 + 2.1, z / 650 + 8.3, 4) - 0.5) * 90 * Math.sqrt(alto) +
      (ruido.ridged(x / 1500 - 6.6, z / 1500 + 3.9, 3) - 0.45) * 70 * alto) *
    calma;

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
  //
  // Y se apaga hacia la cumbre. Como depende de hacia dónde mira el punto
  // desde el centro, todas las direcciones se juntan en la cumbre: entera
  // hasta arriba, la mitad de barlovento quedaba ciento cincuenta metros por
  // encima de la de sotavento, y en la costura salían los dientes de la
  // cumbre.
  if (u < 1) h += acantilado * (1 - suave(0.965, 1, u)) * suave(0.04, 0.45, u);

  // ── Los barrancos ──
  const { fuerza, hondo } = cauce(p, dx, dz, u, rumbo);
  // Sin cavar por debajo del mar: en la boca, el fondo del barranco llega a
  // la orilla y queda una playa de lo que baja.
  const suelo = 2.5 + 260 * Math.pow(Math.max(0, 1 - u), 2);
  if (h > suelo) h = Math.max(suelo, h - hondo * fuerza);
  // Y las paredes, con espolones: una pared de barranco es coladas apiladas
  // que el agua ha ido comiendo a trozos, no una rampa lisa. Solo a media
  // pared, que es donde se ven; el lomo y el cauce quedan como estaban.
  const pared = 4 * fuerza * (1 - fuerza);
  if (pared > 0 && h > suelo)
    h += (ruido.ridged(x / 260 + 1.7, z / 260 - 5.2, 2) - 0.45) * 45 * pared;

  // ── Los conos ──
  for (const c of p.conos) {
    const d = Math.hypot(x - c.x, z - c.z);
    if (d >= c.radio) continue;
    const k = 1 - d / c.radio;
    // Cono de picón, y el cráter: un cuenco de un tercio del radio. Hondo de
    // verdad: con lo que se restaba antes, el fondo quedaba a seis metros por
    // debajo del borde y desde el aire no había boca.
    h += c.alto * Math.pow(k, 1.25);
    const crater = 1 - d / (c.radio * 0.3);
    if (crater > 0) h -= c.alto * 0.7 * crater * crater;
  }

  // ── El cráter de la cumbre ──
  // Un cuenco cavado desde la cota del borde, con su labio. Antes se restaba
  // un cuenco a la punta del cono, y como la punta subía más de lo que se
  // restaba, la cumbre seguía siendo una punta: no había cráter que ver.
  const dentro = 1 - rc / RADIO_DEL_CRATER;
  if (dentro > 0) h -= 110 * (1 - (1 - dentro) * (1 - dentro));
  h += 22 * Math.exp(-(((rc - RADIO_DEL_CRATER) / 110) ** 2));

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
  const v = Math.max(0, 1 - Math.abs(Math.sin(giro)) / 0.44);
  const tramo = suave(0.22, 0.5, u) * (u < 1.02 ? 1 : 0);
  // De paredes empinadas y fondo llano, como uno de verdad: el agua cava
  // hacia abajo y la pared se cae a trozos, y queda un cauce de callaos entre
  // dos paredes de piedra. En V pura, las paredes salían como rampas suaves
  // del color de la ladera y el barranco no se leía.
  return { fuerza: suave(0, 0.62, v) * tramo, hondo };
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
 * **Picón**: cuánto de cono secundario hay en un punto, de cero en el pie a uno
 * en la boca. Los conos de una isla volcánica no son del color de la ladera:
 * son de lapilli, rojizo y negro, y es lo que los hace leerse como volcanes y
 * no como lomas.
 */
export function conoEn(p: Preparada, x: number, z: number): number {
  let k = 0;
  for (const c of p.conos) {
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < c.radio) k = Math.max(k, 1 - d / c.radio);
  }
  return k;
}

/**
 * **Malpaís**: cuánto de colada reciente hay en un punto, de cero a uno.
 *
 * Una lengua negra que sale de un cono y baja ladera abajo hasta el mar,
 * ensanchándose, culebreando y con el borde en lóbulos. Es lo que más dice
 * «volcán» desde el aire, y lo que nunca sale de una banda por altitud: la
 * lava reciente corta las bandas de arriba abajo.
 */
export function coladaEn(p: Preparada, x: number, z: number): number {
  let m = 0;
  for (const c of p.coladas) {
    const dx = x - c.x;
    const dz = z - c.z;
    const t = dx * c.ux + dz * c.uz;
    if (t < -200 || t > c.largo) continue;
    const s = -dx * c.uz + dz * c.ux;
    const eje = (p.ruido.fbm(t / 900 + c.fase, c.fase * 0.37, 2) - 0.5) * 520;
    const ancho = Math.min(330, 110 + Math.max(0, t) * 0.07);
    // Los lóbulos del borde: una colada no acaba en una raya.
    const lobulo = (p.ruido.fbm(x / 170 + 9.1, z / 170 - 4.4, 2) - 0.5) * 140;
    const d = Math.abs(s - eje) + lobulo;
    const k = (1 - suave(ancho * 0.7, ancho, d)) * suave(-200, 0, t) *
      (1 - suave(c.largo * 0.85, c.largo, t));
    if (k > m) m = k;
  }
  return m;
}

/**
 * **Cuánto de fajana hay en un punto**, de cero fuera a uno dentro. La repisa
 * es una colada vieja: piedra oscura con tierra y matorral encima, y no la
 * ladera parda de al lado. Pintada así se lee desde el mar como lo que es.
 */
export function fajanaEn(p: Preparada, x: number, z: number): number {
  return 1 - suave(-80, 120, bordeDeLaFajana(p.isla, p.ruido, x, z).d);
}

/**
 * Dónde cae un punto respecto de la fajana: `d`, la distancia con signo a su
 * borde —negativa dentro—, y `alMar`, de cero en el lado de la montaña a uno
 * en el del mar.
 */
function bordeDeLaFajana(
  isla: IslaInventada,
  ruido: ValueNoise2D,
  x: number,
  z: number,
): { d: number; alMar: number } {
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
  // ¿Hacia qué lado del ancho queda el mar? Hacia el que está más lejos del
  // centro de la isla.
  const [cx, cz] = isla.centro;
  const haciaFuera =
    (f.x - cx) * Math.cos(t) + (f.z - cz) * Math.sin(t) >= 0 ? 1 : -1;
  const alMar = Math.min(1, Math.max(0, (ancho * haciaFuera) / (2 * f.medioAncho) + 0.5));
  return { d, alMar };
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
  const { d, alMar } = bordeDeLaFajana(isla, ruido, x, z);
  if (d > 420) return h;

  // De cero en el borde de la montaña a uno en el del mar.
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

/** El radio del cráter de la cumbre, m: el borde, no el fondo. */
const RADIO_DEL_CRATER = 400;

/** Paso suave de 0 a 1 entre `a` y `b`. */
function suave(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
