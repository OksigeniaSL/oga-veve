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
 * rejilla con una por casilla, de lado `CELDA`, y dentro de cada casilla en un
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
 * ## Lo que no se modela
 *
 * La térmica que se tumba con el viento, la que se junta con la de al lado
 * al subir y la que nace y se apaga en veinte minutos: Allen tampoco, y lo
 * dice. Las calles de nubes, la ladera y la brisa de valle, aparte (#35).
 *
 * Sin three.js: entra el sitio y sale un número, para poder probarlo sin
 * volar. Unidades SI.
 */

import { capaDeMezcla, velocidadConvectiva } from "./turbulencia";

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
  private readonly casillas = new Map<number, Termica | null>();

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

  /** La térmica de la casilla `(i, j)`, o `null` si cae en el agua o no hay calor. */
  casilla(i: number, j: number): Termica | null {
    const clave = (i + 32768) * 65536 + (j + 32768);
    const ya = this.casillas.get(clave);
    if (ya !== undefined) return ya;
    let t: Termica | null = null;
    if (this.hay) {
      /*
       * En cualquier sitio de la casilla, como pide Allen («randomly
       * chosen»): con un margen corto en el borde para que dos vecinas no
       * nazcan una encima de otra. Con un margen ancho salían calles sin
       * térmicas a lo largo de los bordes, y una recta por ahí cruzaba la
       * mitad de las que dice Lenschow.
       */
      const x = (i + 0.05 + 0.9 * azar(this.semilla, i, j, 1)) * CELDA;
      const z = (j + 0.05 + 0.9 * azar(this.semilla, i, j, 2)) * CELDA;
      if (!this.tierra.esAgua(x, z)) {
        const a = azar(this.semilla, i, j, 3);
        t = {
          x,
          z,
          suelo: this.tierra.suelo(x, z),
          fuerza: 0.7 + 0.6 * a,
          anchura: 0.8 + 0.4 * azar(this.semilla, i, j, 4),
          // La que más empuja sube más: de 0,85 a 1,1 veces la capa.
          techo: this.capa * (0.85 + 0.25 * a),
        };
      }
    }
    this.casillas.set(clave, t);
    return t;
  }

  /** La térmica más cercana a un punto, con su distancia, o `null`. */
  cercana(x: number, z: number): { termica: Termica; distancia: number } | null {
    if (!this.hay) return null;
    const ci = Math.floor(x / CELDA);
    const cj = Math.floor(z / CELDA);
    let mejor: Termica | null = null;
    let d2 = Infinity;
    for (let di = -1; di <= 1; di++)
      for (let dj = -1; dj <= 1; dj++) {
        const t = this.casilla(ci + di, cj + dj);
        if (!t) continue;
        const d = (t.x - x) ** 2 + (t.z - z) ** 2;
        if (d < d2) {
          d2 = d;
          mejor = t;
        }
      }
    return mejor ? { termica: mejor, distancia: Math.sqrt(d2) } : null;
  }

  /** Las térmicas a menos de `radio` de un punto, en `salida`. Devuelve cuántas. */
  alrededor(x: number, z: number, radio: number, salida: Termica[]): number {
    salida.length = 0;
    if (!this.hay) return 0;
    const i0 = Math.floor((x - radio) / CELDA);
    const i1 = Math.floor((x + radio) / CELDA);
    const j0 = Math.floor((z - radio) / CELDA);
    const j1 = Math.floor((z + radio) / CELDA);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const t = this.casilla(i, j);
        if (t && (t.x - x) ** 2 + (t.z - z) ** 2 <= radio * radio) salida.push(t);
      }
    return salida.length;
  }

  /**
   * **Cuánto sube el aire aquí**, m/s, positivo hacia arriba: el modelo de
   * Allen con la térmica más cercana, como hace su código.
   *
   * `sobreElSuelo` es la altura del avión sobre el terreno, que es la `z` de
   * Allen.
   */
  vertical(x: number, z: number, sobreElSuelo: number): number {
    const cerca = this.cercana(x, z);
    if (!cerca) return 0;
    return subidaDeAllen(
      cerca.termica,
      cerca.distancia,
      sobreElSuelo,
      this.wEstrella,
    );
  }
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
  const alrededor = Math.min(0, -(ocupan * media * (1 - swd)) / (1 - ocupan));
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
