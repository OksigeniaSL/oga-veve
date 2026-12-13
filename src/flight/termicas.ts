/**
 * Las térmicas: **las columnas de aire que suben**, ancladas al suelo que
 * calienta, con el anillo que baja alrededor y el cúmulo encima cuando llegan
 * a condensar.
 *
 * Hasta aquí la térmica solo sacudía —ver `termica` en `turbulencia.ts`—: el
 * σ_w de Lenschow dice cuánto se mueve el aire, no dónde sube. Y la lección
 * que pide el #35 es justo la del dónde: **bajo cada cúmulo hay ascendencia**,
 * las aves que giran sin batir un ala la señalan, y quien vira dentro sube.
 *
 * ## El modelo
 *
 * El de Allen, NASA Dryden: *Updraft Model for Development of Autonomous
 * Soaring Uninhabited Air Vehicles*, AIAA 2006-1510 (NASA/TM-2006-213475),
 * con las cuentas de Lenschow y Stephens (*Boundary-Layer Meteorology* 19,
 * 1980) que él usa. Entran la velocidad convectiva `w*` y el grosor de la
 * capa de mezcla `zi` —los mismos de `turbulencia.ts`, que salen del calor
 * del suelo— y la altura sobre el suelo `z`:
 *
 * - **la subida media** de una térmica, ec. (11):
 *   `w̄ = w*·(z/zi)^⅓·(1 − 1,1·z/zi)`. Lo más fuerte, 0,45·w*, a un cuarto de
 *   la capa; nada pegado al suelo y nada a nueve décimas de ella;
 * - **su radio**, ec. (12): `r2 = max(10, 0,102·(z/zi)^⅓·(1 − 0,25·z/zi)·zi)`.
 *   Estrecha abajo y más ancha arriba, como dice el *Glider Flying Handbook*
 *   de la FAA (FAA-H-8083-13A, cap. 9): «thermals expand as they rise», con
 *   un diámetro típico de 500 a 1000 pies;
 * - **su forma**: un trapecio de revolución con el núcleo de radio `r1`,
 *   ec. (13), `r1/r2 = 0,0011·r2 + 0,14`, y el pico que da esa media,
 *   ec. (15), `w_pico = 3·w̄·(r2³ − r2²·r1)/(r2³ − r1³)`; suavizado con la
 *   campana de la ec. (16) y las constantes del código del apéndice B;
 * - **el anillo que baja**: el toroide de la ec. (17) y (18),
 *   `w1 = π/6·sen(π·r/r2)` entre `r1` y `2·r2`, que pesa
 *   `2,5·(z/zi − 0,5)` entre la mitad y las nueve décimas de la capa;
 * - **y el aire de alrededor, que baja**, ec. (21) y (23): lo que sube por
 *   las columnas baja repartido por el resto —la masa se conserva—, y la
 *   campana se estira para llegar a ese descenso en el borde.
 *
 * Con la tarde de verano del juego —`w*` de 2,5 m/s y la capa a dos
 * kilómetros— el núcleo sube de 2,5 a 3 m/s entre trescientos metros y un
 * kilómetro, con un radio de cien a ciento cincuenta: lo de la pregunta del
 * #35 («radio 100-300 m, ascenso de 2-4 m/s») y lo del manual de la FAA, que
 * cuenta térmicas de 200 a 600 pies por minuto (1 a 3 m/s).
 *
 * ## Dónde
 *
 * **Cuántas**: las de Lenschow por Allen, ec. (19) y (20): `N = 0,6·X·Y /
 * (zi·r2)`, con el radio a cuatro décimas de la capa. Se reparten por una
 * rejilla con una por casilla —con calles, una de media: ver «En calles»—,
 * de lado `CELDA`, y dentro de cada casilla en un
 * sitio fijo que sale del sitio: **la misma térmica en el mismo vuelo**, sin
 * azar que cambie con el reloj. La casilla se mide con la capa de la tarde de
 * verano; las mañanas tienen las mismas, más estrechas y más flojas, porque
 * una térmica nace donde el suelo calienta, y ese sitio es el mismo todo el
 * día.
 *
 * **Sobre tierra y con sol**: sobre el agua no hay —se calienta despacio y
 * guarda el calor— y de noche tampoco, que es lo que ya dice `calorDelSuelo`.
 * Y no todas iguales: Allen pide perturbar cada una en fuerza y en radio
 * («the thermals that depart from the norm are most likely the norm
 * itself», Reichmann, que él cita), y eso se hace aquí con el sitio.
 *
 * ## El cúmulo
 *
 * Una térmica que sube por encima del **nivel de condensación** se enciende:
 * el aire que asciende se enfría en seco hasta su punto de rocío y condensa.
 * Ese nivel sale de la temperatura y el rocío del parte, `125 m` por grado de
 * diferencia (Lawrence, *BAMS* 86, 2005, ec. 24; es la regla de Espy: el
 * manual de la FAA da el enfriamiento en seco, tres grados por cada mil pies,
 * y el rocío de la burbuja baja medio). Sin rocío, la base de nubes del
 * parte, que en un día de convección **es** ese nivel medido. La base es
 * plana y la misma para todas —el nivel lo pone el aire, no el sitio—, y por
 * eso sobre el monte se encienden antes: su térmica sale de más arriba.
 *
 * ## Tumbada con el viento
 *
 * Allen pone las columnas rectas y quietas, y lo dice. El manual de
 * planeadores de la FAA no: «thermal plumes also tilt in a steady wind»
 * (cap. 9), y por eso hay que buscarlas **a barlovento de su cúmulo**, más
 * lejos cuanto más viento, más floja la térmica y más abajo se va (cap. 10).
 * Aquí el eje lo sigue el aire que sube por él: cada parcela del eje sube a
 * la velocidad del eje de Allen —el pico de la ec. (15) con la campana de la
 * (16) en el centro, de dos a dos veces y media la media de la sección— y la
 * arrastra el viento de su altura, el de `perfilDeViento`, el mismo que vuela
 * el modelo: **el eje a una altura está corrido a sotavento lo que el viento
 * llevó a ese aire mientras subía hasta ahí**, `U·∫ perfil/w_eje dz`
 * (`tiempoDeViento`). Con veinte nudos y la tarde de verano, dos kilómetros
 * y tercio a quinientos metros, cuatro y medio a media capa y seis a la base
 * de los cúmulos del llano: una pendiente de cuatro a cinco a uno. El manual dice que
 * el viento fuerte rompe las térmicas y las deja «difficult or impossible to
 * work at all», sin una cifra: aquí no se rompen con un umbral inventado, se
 * tumban, y quien vira dentro se sale por sotavento, que es lo mismo. De
 * ocho décimas de la capa arriba, recta: ver `SE_TUMBA_HASTA`.
 *
 * El cúmulo va **encima de lo alto de su columna corrida**, y las aves giran
 * en la columna a su altura.
 *
 * ## Nace, vive y se apaga
 *
 * Cada sitio tiene su fase, que sale del sitio, y con la hora del juego está
 * en su punto de una vida de quince minutos, la mediana medida de los
 * cúmulos de buen tiempo, que crecen y menguan como un seno de medio periodo
 * (ver `VIDA_DE_LA_TERMICA`); en el mismo sitio nace la siguiente, como las
 * «house thermals» del manual. El aire de cada altura es del rato en que
 * salió del suelo: la vida sube por la columna, y el cúmulo de arriba crece y
 * se deshace con el pulso que le llega. Sin azar que cambie con el reloj: la
 * misma hora del mismo vuelo, las mismas térmicas en el mismo estado.
 *
 * ## En calles
 *
 * Con viento y una capa poco inestable, las térmicas se ordenan en **filas a
 * lo largo del viento**, con sus cúmulos en hilera, y entre fila y fila baja
 * el aire: las calles de nubes del manual de la FAA (cap. 9, p. 9-9), «cumulus
 * can become aligned in long bands … aligned parallel to the wind
 * direction», con «updrafts under the clouds and downdrafts in between» y la
 * descendencia entre calles «stronger than typically found away from
 * cumulus».
 *
 * **Cuándo**, con lo que ya se calcula aquí: la inestabilidad `−zi/L =
 * κ·(w* / u*)³`, con `u*` del viento del parte, y el viento mismo. Enteras con
 * `−zi/L` hasta 4,5 (Deardorff, 1972) y ninguna desde 25 (Weckwerth y otros,
 * 1999); ninguna con menos de 3 m/s y enteras desde 5,5 (Weckwerth y otros,
 * 1997 y 1999). Entre medias, a medias, y un nudo de más no salta de sueltas
 * a calles: ver `ordenEnCalles`. Por eso la tarde de verano con diez nudos no
 * las tiene —es convección libre, celdas— y una tarde templada con veinte sí,
 * como dice el manual: «brisk surface winds», el aire frío de detrás de un
 * frente.
 *
 * **Cómo**: de fila a fila, tres veces la capa (`SEPARACION_DE_CALLES`,
 * Kuettner, 1971, y el manual). Cada casilla lleva dos sitios posibles y cada
 * uno se queda según el seno de través del rollo (`Termicas.rollo`): de
 * media sigue saliendo una por casilla, la cuenta de Lenschow, y encima de
 * las filas hay el doble y a media calle ninguna. El aire de alrededor de
 * Allen, el que baja lo que suben las columnas, va por el seno contrario: nada
 * encima de las filas y el doble a media calle, con media uno, así que la masa
 * se conserva. Las filas caen donde dice la semilla: el mismo día, las mismas
 * calles. Sin calles, la térmica de siempre en su sitio de siempre.
 *
 * ## Lo que no se modela
 *
 * La térmica que se junta con la de al lado al subir: Allen tampoco, y lo
 * dice; Lenschow y Stephens cuentan cuántas hay a cada altura, pero no cuáles
 * se juntan ni cómo sube la que queda. La separación de las calles que crece
 * con `−zi/L` (Weckwerth y otros, 1997, sin una cifra que valga aquí), la
 * cortante de diez a veinte nudos que pide el manual —el viento del juego no
 * crece por encima de los diez metros—, la brisa a lo largo del valle y los
 * rotores, aparte (#35).
 *
 * Sin three.js: entra el sitio y sale un número, para poder probarlo sin
 * volar. Unidades SI.
 */

import { perfilDeViento } from "./fdm";
import { CAMPO_ABIERTO, capaDeMezcla, velocidadConvectiva } from "./turbulencia";

/** Lo que hace falta saber del suelo para anclar las térmicas. */
export interface SueloDeTermicas {
  /** Si en ese punto hay agua: mar, lago o río. */
  esAgua(x: number, z: number): boolean;
  /** La altura del terreno, m sobre el mar. */
  suelo(x: number, z: number): number;
}

/** Una térmica puesta en el mundo. */
export interface Termica {
  /** El sitio del suelo del que sale, m del mundo. */
  readonly x: number;
  readonly z: number;
  /** El suelo ahí, m sobre el mar. */
  readonly suelo: number;
  /**
   * Cuánto sube respecto a la media, el `wgain` de Allen: de 0,7 a 1,3. Las
   * que suben más llegan también más alto, ver `techo`.
   */
  readonly fuerza: number;
  /** Cuánto más ancha que la media, el `rgain` de Allen: de 0,8 a 1,2. */
  readonly anchura: number;
  /** Hasta dónde sube, m sobre su suelo: su capa de mezcla. */
  readonly techo: number;
  /**
   * En qué punto de su vida está a medianoche, de 0 a 1: sale del sitio, y
   * con la hora del juego da en qué punto está ahora. Ver `vidaDeLaTermica`.
   */
  readonly fase?: number;
}

/**
 * **El lado de la casilla que lleva una térmica**, m.
 *
 * De Allen, ec. (20): `N = 0,6·X·Y/(zi·r2)` térmicas en un área `X·Y`, con
 * `r2` a cuatro décimas de la capa, que es donde Lenschow las contó. Una por
 * casilla es `X·Y/N = zi·r2/0,6`. Con la capa de la tarde de verano, dos
 * kilómetros, sale una cada seiscientos setenta metros; una avioneta que vuela
 * recto cruza una cada kilómetro y medio, que es la ec. (19), `N·zi/L = 1,2`.
 */
export const CELDA = (() => {
  const zi = capaDeMezcla(1);
  const r2 = radioDeLaTermica(0.4, zi);
  return Math.sqrt((zi * r2) / 0.6);
})();

/** El radio medio de una térmica a la altura `z/zi`, m. Allen, ec. (12). */
export function radioDeLaTermica(zzi: number, zi: number): number {
  return 0.102 * Math.cbrt(zzi) * (1 - 0.25 * zzi) * zi;
}

/**
 * Las constantes de la campana, ec. (16): `r1/r2`, `k1`, `k2`, `k3` y `k4`.
 *
 * **Las del código del apéndice B**, no las de la tabla 3: la tabla del
 * texto copia en la columna `k4` la quinta columna del código (0,0008…),
 * y con ella la campana no llega a cero en el borde. Las del código son las
 * que dan la comprobación de la figura 12 del propio informe.
 */
const CAMPANAS: readonly (readonly [number, number, number, number, number])[] = [
  [0.14, 1.5352, 2.5826, -0.0113, -0.195],
  [0.25, 1.5265, 3.6054, -0.0176, -0.1265],
  [0.36, 1.4866, 4.8356, -0.032, -0.0818],
  [0.47, 1.2042, 7.7904, 0.0848, -0.0445],
  [0.58, 0.8816, 13.972, 0.3404, -0.0216],
  [0.69, 0.7067, 23.994, 0.5689, -0.0099],
  [0.8, 0.6189, 42.7965, 0.7157, -0.0033],
];

/** La campana que toca a esta `r1/r2`: la más cercana, como el código de Allen. */
function campana(r1r2: number): readonly [number, number, number, number, number] {
  for (let i = 0; i < CAMPANAS.length - 1; i++) {
    if (r1r2 < 0.5 * (CAMPANAS[i]![0] + CAMPANAS[i + 1]![0])) return CAMPANAS[i]!;
  }
  return CAMPANAS[CAMPANAS.length - 1]!;
}

/**
 * La fuerza de una térmica va de `FUERZA_MIN` a `FUERZA_MIN + FUERZA_MAS`, y
 * su techo, a la par, de `TECHO_MIN` a `TECHO_MIN + TECHO_MAS` veces la capa:
 * la que más empuja sube más. Ver `Termicas.casilla`.
 */
const FUERZA_MIN = 0.7;
const FUERZA_MAS = 0.6;
const TECHO_MIN = 0.85;
const TECHO_MAS = 0.25;
/** Y su anchura, el `rgain` de Allen, de `ANCHURA_MIN` a `ANCHURA_MIN + ANCHURA_MAS`. */
const ANCHURA_MIN = 0.8;
const ANCHURA_MAS = 0.4;

/** Lo que se puede mover el avión, m de lado y m de alto, sin volver a buscar su franja. Ver `Termicas.cercana`. */
const GUARDA_LADO = 200;
const GUARDA_ALTO = 25;

/** Una casilla sin térmica: la misma lista vacía para todas. */
const NINGUNA: readonly Termica[] = [];

/**
 * **La separación de fila a fila de las calles de nubes**, en veces el grosor
 * de la capa de mezcla: tres.
 *
 * Kuettner (*Cloud bands in the earth's atmosphere*, *Tellus* 23, 1971) da
 * para las calles de cúmulos «width-to-height ratio = 2 to 4», con capas de
 * 0,8 a 2 km y calles de 2 a 8 km; el *Glider Flying Handbook* de la FAA
 * (FAA-H-8083-13A, cap. 9, p. 9-9), «the spacing between streets is
 * typically three times the height of the clouds». Tres es el centro de la
 * franja de Kuettner y lo típico del manual. Weckwerth y otros (*Mon. Wea.
 * Rev.* 125, 1997) ven que crece con `−zi/L`, sin una cifra que se pueda
 * usar aquí: no se modela.
 */
export const SEPARACION_DE_CALLES = 3;

/**
 * **Las dos franjas que deciden si hay calles**, con sus fuentes:
 *
 * - **la inestabilidad**, `−zi/L`: los torbellinos salen alargados con
 *   `−zi/L` de 1,5 y 4,5 y no con 45 (Deardorff, *J. Atmos. Sci.* 29, 1972),
 *   y los rollos solo están bien definidos con menos de unos 25 (Weckwerth,
 *   Horst y Wilson, *Mon. Wea. Rev.* 127, 1999, «consistent with previous
 *   studies»). Enteras hasta 4,5 y ninguna desde 25;
 * - **el viento medio de la capa**, m/s: por debajo de 3 los rollos se hacen
 *   celdas abiertas (Weckwerth y otros, 1999), y hacen falta 5,5 o más
 *   (Weckwerth, Wilson, Wakimoto y Crook, *Mon. Wea. Rev.* 125, 1997, según
 *   el resumen de Santellanes y otros, *Mon. Wea. Rev.* 2021). Ninguna con 3
 *   y enteras con 5,5.
 */
const CALLES_ENTERAS_HASTA = 4.5;
const CALLES_NINGUNA_DESDE = 25;
const CALLES_SIN_VIENTO = 3;
const CALLES_CON_VIENTO = 5.5;

/**
 * **La inestabilidad de la capa de mezcla**, `−zi/L`, con `L` la longitud de
 * Monin-Obukhov: `κ·(w* / u*)³`, que es la definición de las dos escalas
 * (`w*³ = g/θ·flujo·zi` y `L = −u*³/(κ·g/θ·flujo)`). `w*` y `zi` son los de
 * la térmica (`velocidadConvectiva`, `capaDeMezcla`), y `u*`, la velocidad de
 * fricción del viento del parte con la rugosidad de campo abierto, la misma
 * cuenta de la turbulencia mecánica (`turbulencia.ts`). Sin viento, infinita:
 * convección libre.
 */
export function inestabilidadDeLaCapa(wEstrella: number, capa: number, viento: number): number {
  if (!(wEstrella > 0) || !(capa > 0)) return 0;
  const friccion = (0.4 * viento) / Math.log(10 / CAMPO_ABIERTO);
  if (!(friccion > 0)) return Infinity;
  return 0.4 * (wEstrella / friccion) ** 3;
}

/**
 * **Cuánto se ordenan las térmicas en calles**, de 0 a 1, con el viento
 * medio de la capa, m/s, y su `−zi/L`: el producto de las dos franjas de
 * arriba. En la del viento, lineal; en la de la inestabilidad, lineal en
 * `ln(−zi/L)`, que es un cubo de `w* / u*`: así el paso es parejo en la razón
 * de las dos velocidades. Los extremos son de las fuentes; la forma del paso
 * entre ellos, no, y por eso un nudo de más no salta de sueltas a calles.
 *
 * La cortante no entra aparte: Weckwerth y otros (1997) ven calles con la de
 * la capa muy baja, `2·10⁻³ s⁻¹`, y que la de los doscientos metros de abajo
 * es la que cuenta; en el juego toda la cortante está pegada al suelo, y de
 * cero a doscientos metros es `U/200`, que con tres a cinco y medio metros
 * por segundo ya da eso. Y el viento del juego no gira con la altura, que es
 * lo otro que pide el manual de la FAA.
 */
export function ordenEnCalles(viento: number, menosZiSobreL: number): number {
  if (!(viento > CALLES_SIN_VIENTO) || !(menosZiSobreL < CALLES_NINGUNA_DESDE)) return 0;
  const porViento = Math.min(1, (viento - CALLES_SIN_VIENTO) / (CALLES_CON_VIENTO - CALLES_SIN_VIENTO));
  const porCalor =
    menosZiSobreL <= CALLES_ENTERAS_HASTA
      ? 1
      : Math.log(CALLES_NINGUNA_DESDE / menosZiSobreL) / Math.log(CALLES_NINGUNA_DESDE / CALLES_ENTERAS_HASTA);
  return porViento * porCalor;
}

/** Un número de 0 a 1 que sale siempre igual de la casilla y la semilla. */
function azar(semilla: number, i: number, j: number, k: number): number {
  let h = Math.imul(semilla | 0, 0x27d4eb2d) ^ Math.imul(i | 0, 0x165667b1);
  h = Math.imul(h ^ Math.imul(j | 0, 0x9e3779b1), 0x85ebca6b) ^ Math.imul(k, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/**
 * **Las térmicas de un día**: las de un calor, en un suelo y con una semilla.
 *
 * Se rehace cuando cambia el calor —la hora, el parte—, y entonces salen en
 * los mismos sitios con otra fuerza. Las casillas se miran a medida que hacen
 * falta y se guardan: un vuelo de cien kilómetros toca unos cientos.
 */
export class Termicas {
  /** La capa de mezcla media del día, m. Ver `capaDeMezcla`. */
  readonly capa: number;
  /** La velocidad convectiva, m/s. Ver `velocidadConvectiva`. */
  readonly wEstrella: number;
  private readonly casillas = new Map<number, readonly Termica[]>();
  /** El viento que lleva la burbuja, m/s hacia donde va. Ver `ponerViento`. */
  private vientoX = 0;
  private vientoZ = 0;
  /** La hora del juego, s desde medianoche, o `null`. Ver `ponerReloj`. */
  private reloj: number | null = null;
  /**
   * **Cuánto se ordenan en calles**, de 0 a 1, y cómo: la dirección de
   * través —unitaria, a la izquierda del viento—, la separación de fila a
   * fila, m, y dónde cae una fila, m de través desde el origen del mundo. Ver
   * `ordenEnCalles` y `ponerViento`.
   */
  private orden = 0;
  private travesX = 0;
  private travesZ = 0;
  private separacion = 1;
  private filaEn = 0;
  /** Las térmicas de la franja de barlovento, para no pedir memoria cada vez. Ver `enLaFranja`. */
  private readonly franja: Termica[] = [];
  private readonly punto: [number, number] = [0, 0];
  /**
   * **La franja del avión, guardada**: las térmicas que pueden ser la más
   * cercana a un punto, para todo punto a menos de `GUARDA_LADO` de él y toda
   * altura a menos de `GUARDA_ALTO` de la suya. El avión la cruza en
   * segundos, y no hay que recorrer las casillas cada paso. Ver `cercana`.
   */
  private readonly guardada = { x: Number.NaN, z: Number.NaN, alto: Number.NaN, lista: [] as Termica[] };

  constructor(
    /** Cuánto calienta el suelo, de 0 a 1, sin contar el agua. Ver `calorDelSuelo`. */
    readonly calor: number,
    private readonly tierra: SueloDeTermicas,
    private readonly semilla: number,
  ) {
    const c = Math.max(0, Math.min(1, calor));
    this.capa = c > 0 ? capaDeMezcla(c) : 0;
    this.wEstrella = velocidadConvectiva(c);
  }

  /** Si hay térmicas hoy: con el suelo frío no hay ninguna. */
  get hay(): boolean {
    return this.wEstrella > 0;
  }

  /**
   * **El viento que tumba las columnas**, m/s, el vector hacia donde va el
   * aire: el del parte por encima de los diez metros, que es el que lleva la
   * burbuja casi todo el camino. Sin viento, rectas. Ver `tiempoDeViento`.
   */
  ponerViento(x: number, z: number): void {
    this.vientoX = Number.isFinite(x) ? x : 0;
    this.vientoZ = Number.isFinite(z) ? z : 0;
    this.guardada.x = Number.NaN;
    /*
     * **Y las calles**: con este viento y este calor, cuánto se ordenan en
     * filas a lo largo del viento. Qué térmica hay en cada casilla depende de
     * eso, así que las guardadas se olvidan.
     */
    const u = Math.hypot(this.vientoX, this.vientoZ);
    const orden = this.hay ? ordenEnCalles(u, inestabilidadDeLaCapa(this.wEstrella, this.capa, u)) : 0;
    const travesX = u > 0 ? -this.vientoZ / u : 0;
    const travesZ = u > 0 ? this.vientoX / u : 0;
    if (orden === this.orden && travesX === this.travesX && travesZ === this.travesZ) return;
    this.orden = orden;
    this.travesX = travesX;
    this.travesZ = travesZ;
    this.separacion = SEPARACION_DE_CALLES * this.capa;
    // Dónde caen las filas sale de la semilla: el mismo día, las mismas calles.
    this.filaEn = azar(this.semilla, 0, 0, 7) * this.separacion;
    this.casillas.clear();
  }

  /**
   * **Cuánto se ordenan hoy en calles**, de 0 a 1: 0 sueltas, como siempre;
   * 1, en filas. Ver `ordenEnCalles`.
   */
  get calles(): number {
    return this.orden;
  }

  /** La inestabilidad de la capa con el viento puesto, `−zi/L`. Ver `inestabilidadDeLaCapa`. */
  get menosZiSobreL(): number {
    return inestabilidadDeLaCapa(this.wEstrella, this.capa, Math.hypot(this.vientoX, this.vientoZ));
  }

  /** La separación de fila a fila, m, y la dirección de través, unitaria. Para el banco y las pruebas. */
  get filas(): { separacion: number; travesX: number; travesZ: number; filaEn: number } {
    return { separacion: this.separacion, travesX: this.travesX, travesZ: this.travesZ, filaEn: this.filaEn };
  }

  /**
   * **Cuánto hay de rollo aquí**, de −1 a 1: el seno de través de la teoría
   * lineal, uno encima de una fila y menos uno a media calle de ella. Por él
   * van las térmicas que nacen y el aire que baja. Ver `ordenEnCalles`.
   */
  rollo(x: number, z: number): number {
    if (this.orden === 0) return 0;
    const b = x * this.travesX + z * this.travesZ - this.filaEn;
    return Math.cos((2 * Math.PI * b) / this.separacion);
  }

  /**
   * **La hora del juego**, s desde medianoche: con ella cada térmica está en
   * su punto de la vida. Con `null`, todas en su mejor momento, que es como
   * eran antes de tener vida. Ver `vidaDeLaTermica`.
   */
  ponerReloj(segundos: number | null): void {
    this.reloj = segundos !== null && Number.isFinite(segundos) ? segundos : null;
  }

  /** La hora puesta, s desde medianoche, o `null`. */
  get hora(): number | null {
    return this.reloj;
  }

  /** Si hay viento que las tumbe. */
  private get tumbadas(): boolean {
    return this.vientoX !== 0 || this.vientoZ !== 0;
  }

  /**
   * **Dónde está el eje de una térmica** a `alto` metros sobre su suelo, en
   * `salida` como `[x, z]`: corrido a sotavento lo que el viento llevó a la
   * burbuja mientras subía hasta ahí. Ver `tiempoDeViento`.
   */
  eje(t: Termica, alto: number, salida: [number, number] = [0, 0]): [number, number] {
    const s = tiempoDeViento(t, alto, this.wEstrella);
    salida[0] = t.x + this.vientoX * s;
    salida[1] = t.z + this.vientoZ * s;
    return salida;
  }

  /**
   * **Cuánto sube ahora una térmica a `alto` metros sobre su suelo**, de 0 a
   * 1 de lo que da en su mejor momento: el aire que está a esa altura salió
   * del suelo hace lo que tardó en subir, y es de ese rato. Ver
   * `vidaDeLaTermica`.
   */
  vida(t: Termica, alto: number): number {
    if (this.reloj === null) return 1;
    return vidaDeLaTermica(t, this.reloj - tiempoDeSubida(t, alto, this.wEstrella));
  }

  /**
   * **Las térmicas que pueden estar a `radio` de un punto a una altura**, en
   * `salida`: las de su suelo en la franja que va contra el viento desde lo
   * que lleva el viento en `desde` segundos hasta lo que lleva en `hasta`,
   * ensanchada `radio`. Se miran solo las casillas de la franja, no la caja
   * entera.
   */
  private enLaFranja(
    x: number,
    z: number,
    radio: number,
    [desde, hasta]: readonly [number, number],
    salida: Termica[],
  ): void {
    salida.length = 0;
    const x0 = x - this.vientoX * desde;
    const z0 = z - this.vientoZ * desde;
    const dx = -this.vientoX * (hasta - desde);
    const dz = -this.vientoZ * (hasta - desde);
    const porX = Math.abs(dx) >= Math.abs(dz);
    // Se recorre a lo largo del lado más largo de la franja, y de través solo lo que la toca.
    const [a, b, da, db] = porX ? [x0, z0, dx, dz] : [z0, x0, dz, dx];
    const i0 = Math.floor((Math.min(a, a + da) - radio) / CELDA);
    const i1 = Math.floor((Math.max(a, a + da) + radio) / CELDA);
    for (let i = i0; i <= i1; i++) {
      let sa = 0;
      let sb = 1;
      if (da !== 0) {
        const p = (i * CELDA - radio - a) / da;
        const q = ((i + 1) * CELDA + radio - a) / da;
        sa = Math.max(0, Math.min(p, q));
        sb = Math.min(1, Math.max(p, q));
      }
      if (sa > sb) continue;
      const ba = b + sa * db;
      const bb = b + sb * db;
      const j0 = Math.floor((Math.min(ba, bb) - radio) / CELDA);
      const j1 = Math.floor((Math.max(ba, bb) + radio) / CELDA);
      for (let j = j0; j <= j1; j++) {
        for (const t of porX ? this.casilla(i, j) : this.casilla(j, i)) salida.push(t);
      }
    }
  }

  /**
   * **Entre cuánto y cuánto rato lleva el viento el eje** de una térmica a
   * `alto` sobre su suelo, s: la que más tarda es la más floja, que es
   * también la de capa más baja, y la que menos, la más fuerte. Con `alto`
   * desconocido, de nada a lo más alto que se tumba.
   */
  private tiemposDeLaFranja(alto: number | null): readonly [number, number] {
    /*
     * El tiempo es `zi/(w*·fuerza)·J(alto/zi, zi·anchura)`, y `J` crece con
     * los dos: cada factor se toma en su extremo, y así no se queda fuera
     * ninguna. La más lenta, la más floja con la capa más alta, la más baja
     * para el `alto/zi` y la más ancha; la más rápida, al revés.
     */
    const ziMin = TECHO_MIN * this.capa;
    const ziMax = (TECHO_MIN + TECHO_MAS) * this.capa;
    const fMin = FUERZA_MIN;
    const fMax = FUERZA_MIN + FUERZA_MAS;
    const lMin = ziMin * ANCHURA_MIN;
    const lMax = ziMax * (ANCHURA_MIN + ANCHURA_MAS);
    const w = this.wEstrella;
    const lenta = (ziMax / (w * fMin)) * integralDelEje(alto === null ? SE_TUMBA_HASTA : alto / ziMin, lMax);
    if (alto === null) return [0, lenta];
    // Lo que frena el suelo, lo más que puede ser: así el extremo corto nunca se pasa.
    const freno = (Math.cbrt(ziMax) / (w * fMin * FACTOR_MINIMO)) * FRENO_ENTERO;
    const rapida = (ziMin / (w * fMax)) * integralDelEje(alto / ziMax, lMin);
    return [Math.max(0, rapida - freno), lenta];
  }

  /**
   * **Las térmicas de la casilla `(i, j)`**: ninguna si cae en el agua o no
   * hay calor; sin calles, una; con calles, de ninguna a dos.
   */
  casilla(i: number, j: number): readonly Termica[] {
    const clave = (i + 32768) * 65536 + (j + 32768);
    const ya = this.casillas.get(clave);
    if (ya !== undefined) return ya;
    let estas: Termica[] | null = null;
    if (this.hay) {
      /*
       * En cualquier sitio de la casilla, como pide Allen («randomly
       * chosen»): con un margen corto en el borde para que dos vecinas no
       * nazcan una encima de otra. Con un margen ancho salían calles sin
       * térmicas a lo largo de los bordes, y una recta por ahí cruzaba la
       * mitad de las que dice Lenschow.
       */
      const ux = azar(this.semilla, i, j, 1);
      const uz = azar(this.semilla, i, j, 2);
      /*
       * **Con calles, dos sitios posibles por casilla**, y cada uno se queda
       * según el rollo de través: el de siempre con `1 − orden + orden·(1 +
       * rollo)/2`, y el otro, a media casilla de él, con `orden·(1 +
       * rollo)/2`. De media sale una por casilla con cualquier orden, que es
       * la cuenta de Lenschow, y la masa que suben es la misma; con orden 1,
       * el doble encima de las filas y ninguna a media calle. Sin calles, la
       * de siempre y en su sitio de siempre.
       */
      for (let k = 0; k < (this.orden > 0 ? 2 : 1); k++) {
        const x = (i + 0.05 + 0.9 * (k === 0 ? ux : (ux + 0.5) % 1)) * CELDA;
        const z = (j + 0.05 + 0.9 * (k === 0 ? uz : (uz + 0.5) % 1)) * CELDA;
        if (this.orden > 0) {
          const enFila = (this.orden * (1 + this.rollo(x, z))) / 2;
          const queda = k === 0 ? 1 - this.orden + enFila : enFila;
          if (!(azar(this.semilla, i, j, 6 + 10 * k) < queda)) continue;
        }
        if (this.tierra.esAgua(x, z)) continue;
        const a = azar(this.semilla, i, j, 3 + 10 * k);
        (estas ??= []).push({
          x,
          z,
          suelo: this.tierra.suelo(x, z),
          fuerza: FUERZA_MIN + FUERZA_MAS * a,
          anchura: ANCHURA_MIN + ANCHURA_MAS * azar(this.semilla, i, j, 4 + 10 * k),
          // La que más empuja sube más: de 0,85 a 1,1 veces la capa.
          techo: this.capa * (TECHO_MIN + TECHO_MAS * a),
          fase: azar(this.semilla, i, j, 5 + 10 * k),
        });
      }
    }
    const lista = estas ?? NINGUNA;
    this.casillas.set(clave, lista);
    return lista;
  }

  /** La térmica más cercana a un punto, con su distancia, o `null`. */
  cercana(
    x: number,
    z: number,
    /**
     * A qué altura sobre su suelo, m: con viento, la distancia es al eje
     * corrido a esa altura. Sin ella, al sitio del suelo del que sale.
     */
    alto?: number,
  ): { termica: Termica; distancia: number } | null {
    if (!this.hay) return null;
    if (alto !== undefined && this.tumbadas) {
      /*
       * Con viento, el eje de cada una a esta altura está corrido lo suyo, y
       * la más cercana puede salir de un suelo lejano contra el viento: se
       * mira la franja, con dos casillas de ancho, que es lo que abarca el
       * cuadrado de tres por tres de sin viento.
       */
      const g = this.guardada;
      if (!(Math.abs(x - g.x) <= GUARDA_LADO && Math.abs(z - g.z) <= GUARDA_LADO && Math.abs(alto - g.alto) <= GUARDA_ALTO)) {
        /*
         * La de todas las alturas de `alto ± GUARDA_ALTO` —los dos extremos
         * de la franja crecen con la altura—, ensanchada lo que se puede
         * mover el punto sin salirse de ella.
         */
        const [desde] = this.tiemposDeLaFranja(Math.max(0, alto - GUARDA_ALTO));
        const [, hasta] = this.tiemposDeLaFranja(alto + GUARDA_ALTO);
        this.enLaFranja(x, z, 2 * CELDA + GUARDA_LADO * Math.SQRT2, [desde, hasta], g.lista);
        g.x = x;
        g.z = z;
        g.alto = alto;
      }
      let mejor: Termica | null = null;
      let d2 = Infinity;
      for (const t of g.lista) {
        const [ex, ez] = this.eje(t, alto, this.punto);
        const d = (ex - x) ** 2 + (ez - z) ** 2;
        if (d < d2) {
          d2 = d;
          mejor = t;
        }
      }
      return mejor ? { termica: mejor, distancia: Math.sqrt(d2) } : null;
    }
    const ci = Math.floor(x / CELDA);
    const cj = Math.floor(z / CELDA);
    let mejor: Termica | null = null;
    let d2 = Infinity;
    for (let di = -1; di <= 1; di++)
      for (let dj = -1; dj <= 1; dj++)
        for (const t of this.casilla(ci + di, cj + dj)) {
          const d = (t.x - x) ** 2 + (t.z - z) ** 2;
          if (d < d2) {
            d2 = d;
            mejor = t;
          }
        }
    return mejor ? { termica: mejor, distancia: Math.sqrt(d2) } : null;
  }

  /**
   * Las térmicas a menos de `radio` de un punto, en `salida`. Devuelve
   * cuántas. Con `alto` —un número o uno para cada térmica, m sobre su
   * suelo— y viento, la distancia es la del eje corrido a esa altura; sin
   * él, la del sitio del suelo del que sale.
   */
  alrededor(
    x: number,
    z: number,
    radio: number,
    salida: Termica[],
    alto?: number | ((t: Termica) => number),
  ): number {
    salida.length = 0;
    if (!this.hay) return 0;
    if (alto !== undefined && this.tumbadas) {
      this.enLaFranja(x, z, radio, this.tiemposDeLaFranja(typeof alto === "number" ? alto : null), this.franja);
      for (const t of this.franja) {
        const [ex, ez] = this.eje(t, typeof alto === "number" ? alto : alto(t), this.punto);
        if ((ex - x) ** 2 + (ez - z) ** 2 <= radio * radio) salida.push(t);
      }
      return salida.length;
    }
    const i0 = Math.floor((x - radio) / CELDA);
    const i1 = Math.floor((x + radio) / CELDA);
    const j0 = Math.floor((z - radio) / CELDA);
    const j1 = Math.floor((z + radio) / CELDA);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++)
        for (const t of this.casilla(i, j)) if ((t.x - x) ** 2 + (t.z - z) ** 2 <= radio * radio) salida.push(t);
    return salida.length;
  }

  /**
   * **Cuánto sube el aire aquí**, m/s, positivo hacia arriba: el modelo de
   * Allen con la térmica más cercana, como hace su código.
   *
   * `sobreElSuelo` es la altura del avión sobre el terreno, que es la `z` de
   * Allen. Con viento, la térmica más cercana es la del eje corrido a esa
   * altura, y con reloj, sube lo que le toca a esa altura en ese momento de
   * su vida. Sin los dos, lo de antes.
   */
  vertical(x: number, z: number, sobreElSuelo: number): number {
    /*
     * Por encima de lo que sube la térmica de capa más alta no sube ninguna
     * —la media de Allen, ec. (11), se acaba a `zi/1,1`—, y no hay que buscar
     * cuál está más cerca: en crucero, la búsqueda por la franja de
     * barlovento era lo más caro de las térmicas en cada paso, para nada.
     */
    if (!(sobreElSuelo * 1.1 < (TECHO_MIN + TECHO_MAS) * this.capa)) return 0;
    const cerca = this.cercana(x, z, sobreElSuelo);
    if (!cerca) return 0;
    /*
     * Con calles, el aire de alrededor baja por el seno del rollo: nada
     * encima de las filas y el doble a media calle, con media uno, así que la
     * masa se conserva igual que en Allen. El eje se tumba a lo largo del
     * viento, y la distancia de través a la fila es la misma a toda altura.
     */
    const baja = 1 - this.orden * this.rollo(x, z);
    const w = subidaDeAllen(cerca.termica, cerca.distancia, sobreElSuelo, this.wEstrella, baja);
    return w * this.vida(cerca.termica, sobreElSuelo);
  }

  /**
   * **El eje de una térmica a una altura y cuánto sube ahora ahí**, en
   * `salida` como `[x, z, vida, subeEnElEje]`, la última en m/s. Para el
   * corro de las aves y el cúmulo.
   */
  columna(t: Termica, alto: number, salida: number[]): void {
    // El tiempo de subir, una vez para las dos cosas: el eje y la vida.
    const subida = tiempoDeSubida(t, alto, this.wEstrella);
    const s = tiempoDeViento(t, alto, this.wEstrella, subida);
    const vida = this.reloj === null ? 1 : vidaDeLaTermica(t, this.reloj - subida);
    salida[0] = t.x + this.vientoX * s;
    salida[1] = t.z + this.vientoZ * s;
    salida[2] = vida;
    salida[3] = subidaDeAllen(t, 0, alto, this.wEstrella) * vida;
  }
}

/**
 * **Lo que dura la vida de una térmica**, s: quince minutos.
 *
 * Es la mediana de lo que viven los cúmulos de buen tiempo medidos por
 * Romps, Öktem, Endo y Vogelmann (*On the lifecycle of a shallow cumulus
 * cloud: is it a bubble or plume, active or forced?*, *J. Atmos. Sci.* 78,
 * 2021): ciento cincuenta y ocho nubes de doce días en Oklahoma, seguidas con
 * cámaras estereoscópicas cada veinte segundos, y la mediana sale en 15 ± 2
 * minutos. El mismo trabajo da la forma: el radio de la base de la nube
 * crece y mengua **como un seno de medio periodo**, sin meseta (sus
 * percentiles 25, 50 y 75 del radio normalizado, 0,34, 0,68 y 0,90, contra
 * 0,38, 0,71 y 0,92 del seno), y por eso dicen que esas nubes son más
 * burbuja que penacho. El manual de planeadores de la FAA (FAA-H-8083-13A,
 * cap. 10) da las fases —«the Cu forms, matures, and dissipates»— sin
 * minutos, y que las térmicas vuelven a salir del mismo sitio una y otra vez
 * —«house thermals»— cuando el sol vuelve a calentarlo.
 */
export const VIDA_DE_LA_TERMICA = 15 * 60;

/**
 * **En qué punto de su vida está una térmica**, de 0 a 1, en `segundos` de
 * la hora del juego: un seno de medio periodo, que nace en cero, llega a uno
 * a media vida y se apaga, y en el mismo sitio nace la siguiente. Sin azar
 * que cambie con el reloj: la fase sale del sitio, y la misma hora da el
 * mismo estado. Ver `VIDA_DE_LA_TERMICA`.
 */
export function vidaDeLaTermica(t: Pick<Termica, "fase">, segundos: number): number {
  const f = segundos / VIDA_DE_LA_TERMICA + (t.fase ?? 0);
  return Math.sin(Math.PI * (f - Math.floor(f)));
}

/**
 * **Hasta qué parte de su capa se tumba el eje**: de ahí arriba, recto.
 *
 * La subida de Allen, ec. (11), se hace cero a 0,91 de la capa, y el tiempo
 * de subir hasta ahí, infinito: la integral de `1/w` diverge como un
 * logaritmo. Una burbuja de verdad no se para ahí —se pasa y entra en la
 * inversión, que es lo que hace la capa—, pero el modelo no dice cómo. Se
 * corta a ocho décimas, donde la media aún es una cuarta parte de la del
 * máximo.
 */
export const SE_TUMBA_HASTA = 0.8;

/**
 * **Cuánto más sube el eje que la media de la sección**, `w_eje/w̄`, a `s` de
 * la capa en una térmica con `zi·anchura = L` metros: el pico de la ec. (15),
 * `3·(1 − q)/(1 − q³)` con `q = r1/r2` de la (13), por la campana de la (16)
 * en el eje. Es lo mismo que `subidaDeAllen` en `r = 0` dividido por
 * `w̄·fuerza`, y va de 2,6 con la columna estrecha a 1,2 con la de seiscientos
 * metros de radio.
 */
export function factorDelEje(s: number, L: number): number {
  const r2 = Math.max(10, 0.102 * Math.cbrt(s) * (1 - 0.25 * s) * L);
  const q = r2 < 600 ? 0.0011 * r2 + 0.14 : 0.8;
  return (3 * (1 - q) * formaEnElEje(q)) / (1 - q * q * q);
}

/**
 * La campana de la ec. (16) en el eje, `1/(1 + |k1·k3|^k2)`, que solo
 * depende de la fila de la campana: se cuenta una vez por fila y no en cada
 * paso. Ver `campana`.
 */
const FORMA_EN_EL_EJE = CAMPANAS.map(([, k1, k2, k3]) => Math.max(0, 1 / (1 + Math.abs(k1 * k3) ** k2)));
function formaEnElEje(r1r2: number): number {
  for (let i = 0; i < CAMPANAS.length - 1; i++) {
    if (r1r2 < 0.5 * (CAMPANAS[i]![0] + CAMPANAS[i + 1]![0])) return FORMA_EN_EL_EJE[i]!;
  }
  return FORMA_EN_EL_EJE[CAMPANAS.length - 1]!;
}

/**
 * `J(s, L) = ∫₀ˢ ds′ / (s′^⅓·(1 − 1,1·s′)·factorDelEje(s′, L))`: la subida
 * por el eje sin sus escalas, `w*·fuerza` y `zi`. Con `s = u³` no tiene la
 * singularidad del suelo, `∫ 3u/((1 − 1,1·u³)·factorDelEje(u³, L)) du`, y se
 * tabula en `u` hasta `SE_TUMBA_HASTA` y en `L` en escala logarítmica, con
 * Simpson en cada tramo de `u`; entre nodos, bilineal. Contra la integral
 * directa de `1/subidaDeAllen(t, 0, z)` sale a menos de una parte en mil (ver
 * `termicas-tumbadas.test.ts`).
 */
const NU = 160;
const NL = 72;
const L_MIN = 50;
const L_MAX = 8000;
const U_TOPE = Math.cbrt(SE_TUMBA_HASTA);
const LOG_L = Math.log(L_MAX / L_MIN);
const TABLA_DEL_EJE = (() => {
  const tabla = new Float64Array((NU + 1) * (NL + 1));
  const du = U_TOPE / NU;
  for (let j = 0; j <= NL; j++) {
    const L = L_MIN * Math.exp((LOG_L * j) / NL);
    const f = (u: number): number => (3 * u) / ((1 - 1.1 * u * u * u) * factorDelEje(u * u * u, L));
    let a = 0;
    for (let k = 0; k < NU; k++) {
      const u = k * du;
      a += (du / 6) * (f(u) + 4 * f(u + du / 2) + f(u + du));
      tabla[(k + 1) * (NL + 1) + j] = a;
    }
  }
  return tabla;
})();

/** `J(s, L)`, ver `TABLA_DEL_EJE`, con `s` hasta `SE_TUMBA_HASTA`. */
export function integralDelEje(s: number, L: number): number {
  if (!(s > 0)) return 0;
  const ku = (Math.cbrt(Math.min(s, SE_TUMBA_HASTA)) / U_TOPE) * NU;
  const i = Math.min(NU - 1, Math.floor(ku));
  const fu = ku - i;
  const kl = Math.max(0, Math.min(NL, (Math.log(Math.max(L, 1) / L_MIN) / LOG_L) * NL));
  const j = Math.min(NL - 1, Math.floor(kl));
  const fl = kl - j;
  const a = i * (NL + 1) + j;
  const b = a + NL + 1;
  const abajo = TABLA_DEL_EJE[a]! + (TABLA_DEL_EJE[a + 1]! - TABLA_DEL_EJE[a]!) * fl;
  const arriba = TABLA_DEL_EJE[b]! + (TABLA_DEL_EJE[b + 1]! - TABLA_DEL_EJE[b]!) * fl;
  return abajo + (arriba - abajo) * fu;
}

/**
 * **Lo que tarda el aire de una térmica en subir de su suelo a `alto` por su
 * eje**, s: `∫ dz/w_eje`, con la subida de Allen en el eje de esa térmica
 * (`subidaDeAllen` en `r = 0`).
 *
 * El eje de una columna que el viento dobla lo sigue el aire que sube por él:
 * cada parcela del eje va con el viento en horizontal y a la velocidad del
 * eje en vertical, así que `dx/dz = U/w_eje`. No la media de la sección, que
 * es entre dos y tres veces más lenta.
 */
export function tiempoDeSubida(
  t: Pick<Termica, "fuerza" | "techo" | "anchura">,
  alto: number,
  wEstrella: number,
): number {
  if (!(alto > 0) || !(t.techo > 0) || !(wEstrella > 0)) return 0;
  return (t.techo / (wEstrella * t.fuerza)) * integralDelEje(alto / t.techo, t.techo * t.anchura);
}

/**
 * `∫₀ᵃ (1 − perfil(h))·h^(−⅓) dh`, lo que el suelo frena el viento por
 * debajo de los diez metros, con `perfilDeViento` y `h = v³`.
 */
function frenoDelSuelo(a: number): number {
  const tope = Math.cbrt(Math.max(0, a));
  const n = 32;
  let suma = 0;
  for (let k = 0; k < n; k++) {
    const v = ((k + 0.5) / n) * tope;
    suma += 3 * v * (1 - perfilDeViento(v * v * v));
  }
  return (suma * tope) / n;
}
const FRENO_ENTERO = frenoDelSuelo(10);

/** El factor del eje más pequeño que puede salir, el de la columna más ancha. Ver `factorDelEje`. */
const FACTOR_MINIMO = factorDelEje(SE_TUMBA_HASTA, 1e9);

/**
 * **Cuánto rato lleva el viento entero a la burbuja** hasta `alto`, s: el eje
 * a esa altura está corrido el viento del parte por esto.
 *
 * `∫ perfil(z)/w_eje(z) dz`: el aire del eje sube a la velocidad del eje y lo
 * arrastra el viento de su altura, `perfilDeViento`, el mismo que vuela el
 * modelo. Por encima de diez metros es entero; por debajo, el suelo lo frena,
 * y eso se resta con la subida del eje de ahí abajo,
 * `w_eje ≈ w*·fuerza·(z/zi)^⅓·factorDelEje`, con el factor a media altura de
 * esos diez metros (en ellos cambia un 3 %) y sin el `1 − 1,1·z/zi`, que es
 * menos de una parte en cien.
 */
export function tiempoDeViento(
  t: Pick<Termica, "fuerza" | "techo" | "anchura">,
  alto: number,
  wEstrella: number,
  /** Lo que tarda en subir por el eje hasta `alto`, si ya se sabe. Ver `tiempoDeSubida`. */
  subida = tiempoDeSubida(t, alto, wEstrella),
): number {
  if (!(subida > 0)) return 0;
  const abajo = Math.min(alto, 10);
  const freno = alto >= 10 ? FRENO_ENTERO : frenoDelSuelo(alto);
  const factor = factorDelEje(abajo / 2 / t.techo, t.techo * t.anchura);
  return Math.max(0, subida - (Math.cbrt(t.techo) / (wEstrella * t.fuerza * factor)) * freno);
}

/**
 * **La subida de Allen**, m/s, a `r` metros del eje de una térmica y a
 * `alto` metros sobre el suelo. Ec. (11) a (18), (21) y (23), y el código del
 * apéndice B, con la fuerza y la anchura de esa térmica.
 */
export function subidaDeAllen(
  t: Pick<Termica, "fuerza" | "anchura" | "techo">,
  r: number,
  alto: number,
  wEstrella: number,
  /**
   * Cuánto del aire de alrededor baja aquí, en veces lo que baja de media:
   * uno sin calles, y con ellas el del rollo de través. Ver `Termicas.rollo`.
   */
  baja = 1,
): number {
  const zi = t.techo;
  if (!(zi > 0) || !(wEstrella > 0) || !(alto > 0)) return 0;
  const zzi = alto / zi;
  // Por encima de nueve décimas la media de Allen sale negativa: ahí ya no hay
  // columna, y por encima de la capa el aire está quieto.
  const media = Math.cbrt(zzi) * (1 - 1.1 * zzi) * wEstrella;
  if (!(media > 0)) return 0;
  const rMedio = radioDeLaTermica(zzi, zi);
  const r2 = Math.max(10, rMedio * t.anchura);
  const r1r2 = r2 < 600 ? 0.0011 * r2 + 0.14 : 0.8;
  const r1 = r1r2 * r2;
  const wt = media * t.fuerza;
  const pico = (3 * wt * (r2 ** 3 - r2 * r2 * r1)) / (r2 ** 3 - r1 ** 3);
  const rr2 = r / r2;
  const [, k1, k2, k3, k4] = campana(r1r2);
  const forma = Math.max(0, 1 / (1 + Math.abs(k1 * (rr2 + k3)) ** k2) + k4 * rr2);
  // El anillo del toroide, en la mitad de arriba de la capa.
  const w1 = r > r1 && rr2 < 2 ? (Math.PI / 6) * Math.sin(Math.PI * rr2) : 0;
  const swd = zzi > 0.5 && zzi <= 0.9 ? 2.5 * (zzi - 0.5) : 0;
  const wd = Math.min(0, swd * w1);
  const w2 = forma * pico + wd * wt;
  /*
   * Y el aire de alrededor, que baja lo que suben las columnas, ec. (21): la
   * parte del suelo que ocupan es la de una por casilla con el radio medio.
   */
  const ocupan = (Math.PI * rMedio * rMedio) / (CELDA * CELDA);
  const alrededor = Math.min(0, -(ocupan * media * (1 - swd)) / (1 - ocupan)) * baja;
  // Ec. (23): la campana se estira para llegar a ese descenso en el borde.
  return r > r1 ? w2 * (1 - alrededor / pico) + alrededor : w2;
}

/**
 * **El nivel de condensación**, m sobre el suelo: dónde se enciende el cúmulo.
 *
 * Con rocío, `125 m` por grado entre la temperatura y el rocío (Lawrence,
 * *BAMS* 86, 2005, ec. 24). Sin él, la base de las nubes del parte, que en un
 * día de convección es ese mismo nivel medido. Sin ninguna de las dos, no se
 * sabe, y no se pinta un cúmulo que no se sabe dónde va.
 */
export function nivelDeCondensacion(
  temperatura: number,
  rocio: number | undefined,
  baseDelParte: number | null,
): number | null {
  if (rocio !== undefined && Number.isFinite(rocio))
    return 125 * Math.max(0, temperatura - rocio);
  return baseDelParte;
}

/**
 * **Si la térmica llega a hacer su cúmulo**: si su techo, sobre su suelo,
 * pasa de la base, que es la misma para todas (m sobre el mar).
 */
export function haceCumulo(t: Termica, base: number | null): boolean {
  return base !== null && t.suelo + t.techo > base;
}
