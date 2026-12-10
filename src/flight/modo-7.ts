/**
 * *Windshear, windshear, windshear*: **el modo 7 del avisador de terreno**, la
 * cortante de viento que se detecta al entrar en ella.
 *
 * Lo que mira es **cuánta energía le quita el aire al avión**: el viento de
 * cara que se va —o el de cola que crece— y la descendente. Es el factor F de
 * Bowles, la medida con la que la FAA juzga los detectores de cortante:
 *
 *   `F = (dU/dt)/g − w/V`
 *
 * con `U` el viento a lo largo de la trayectoria, positivo de cola, tal como lo
 * va encontrando el avión; `w` lo que sube el aire, negativo bajando; y `V` la
 * velocidad respecto al aire. Un F positivo es la pendiente de subida que el
 * aire le roba: con F = 0,1, un avión que subía al 10 % se queda nivelado con
 * el mismo gas (F. H. Proctor, D. A. Hinton y R. L. Bowles, *A Windshear Hazard
 * Index*, NASA, 2000, ecuaciones 2 y 3).
 *
 * ## Cuándo avisa
 *
 * - **Con la media de un kilómetro**: el F de un instante sube y baja con
 *   cualquier bache, y «such oscillations of F-factor result in perceived
 *   turbulence» sin cambiar la trayectoria; la FAA tomó como medida «the 1-km
 *   average F-factor» (Proctor, Hinton y Bowles, apartado 4). A la velocidad de
 *   una final son unos quince segundos de aire. Ver `TRAMO`.
 * - **Desde 0,13**: la FAA «considers windshear hazardous for F > 0.1, and a
 *   must alert threshold at 0.13» (el mismo, apartado 4, por Hinton, 1994). La
 *   circular de certificación pide que el umbral mire lo que sube el avión con
 *   todo el gas y que no pase de un 15 % de pendiente perdida (FAA, AC 25-12,
 *   1987, 6.d(1)(ii)): 0,13 queda dentro. Ver `UMBRAL_DEL_AVISO`.
 * - **Entre 10 y 1.500 ft** de radioaltímetro, que es donde lo da la caja del
 *   E170: «"Caution windshear" MC or 3x"windshear" MW, 10 .. 1500ft» (C.
 *   Regli, *Embraer EMB190 – Summary*, 2025, p. 1-57). La AC 25-12 pide como
 *   poco de 1.000 a 50 ft en la aproximación (6.f(1)).
 * - **Tres veces «windshear»**, y el aviso sigue puesto mientras el F siga por
 *   encima: «"windshear" should be annunciated for a minimum of 3 aural
 *   cycles», y lo rojo «should remain on at least until the alert drops below
 *   the warning threshold level» (AC 25-12, 6.f(2) y (3)).
 *
 * ## Lo que se simplifica
 *
 * - **Se quita por debajo de 0,1**, donde la FAA deja de llamarla peligrosa, y
 *   no justo en 0,13: con el mismo borde para ponerse y quitarse, una media
 *   que ronda el umbral lo encendería y apagaría a cada bache. El margen es del
 *   juego, con los dos números de la FAA.
 * - **El aire que mira es el del día y el de la tormenta, sin la turbulencia
 *   de Dryden**: la caja de verdad filtra los baches —«reactive systems must
 *   rely on real-time calculations of F-factor and apply gust rejection
 *   filters» (Proctor, Hinton y Bowles, 4.3)— y aquí el juego sabe qué parte
 *   del aire es bache. Quien lo llama le pasa el viento sin la racha.
 * - **La precaución, *caution windshear***, con viento de cara que crece o
 *   ascendente, no se pone: la caja del E170 la lleva, pero su umbral no se
 *   ha leído, y la AC 25-12 no lo fija («although not specifically
 *   required», 6.d(1)(i)).
 *
 * Este módulo no habla ni dibuja: dice cuándo canta la caja. Quién lo dice y qué
 * explica la instructora lo decide `Game`, con la escalera.
 */

/** La gravedad, m/s². */
const G = 9.80665;
/** Un pie, m. */
const PIE = 0.3048;

/** **Desde qué F medio se avisa**: el «must alert threshold» de la FAA. Ver la cabecera. */
export const UMBRAL_DEL_AVISO = 0.13;
/** **Por debajo de qué F medio se quita**: donde la FAA deja de llamarla peligrosa. */
export const SE_QUITA_POR_DEBAJO = 0.1;
/** **Sobre cuánto camino se promedia**, m: el kilómetro de la FAA. */
export const TRAMO = 1000;
/** Entre qué alturas de radioaltímetro avisa, ft: las de la caja del E170. */
export const DESDE_PIES = 10;
export const HASTA_PIES = 1500;

/** **El factor F de un instante**: lo que el aire le quita al avión de pendiente de subida. */
export function factorF(cambioDelVientoDeCola: number, subeElAire: number, velocidad: number): number {
  return cambioDelVientoDeCola / G - subeElAire / Math.max(1, velocidad);
}

/**
 * **El viento de cola a lo largo de la trayectoria**, m/s: la parte del viento
 * que va hacia donde va el avión. `vx` y `vz`, su velocidad respecto al suelo.
 */
export function vientoDeCola(vientoX: number, vientoZ: number, vx: number, vz: number): number {
  const v = Math.hypot(vx, vz);
  if (v < 0.5) return 0;
  return (vientoX * vx + vientoZ * vz) / v;
}

/** Lo que mira la caja del modo 7 en cada paso. */
export interface LecturaDelModo7 {
  readonly enTierra: boolean;
  /** Lo que marca el radioaltímetro, m. */
  readonly radioAltura: number;
  /** El viento a lo largo de la trayectoria, m/s, positivo de cola. Ver `vientoDeCola`. */
  readonly vientoDeCola: number;
  /** Lo que sube el aire, m/s, negativo bajando. */
  readonly subeElAire: number;
  /** La velocidad respecto al aire, m/s. */
  readonly velocidad: number;
  /** La velocidad respecto al suelo, m/s: con ella se cuenta el camino. */
  readonly respectoAlSuelo: number;
  readonly dt: number;
}

/** Lo que canta el modo 7. */
export type CantoDelModo7 = "windshear";

/**
 * **La caja del modo 7, con su memoria**: el viento de cola de antes, el
 * kilómetro de camino con su F, y si tiene el aviso puesto.
 */
export class ModoSiete {
  private anterior: number | null = null;
  private readonly tramo: { f: number; ds: number }[] = [];
  private largo = 0;
  private suma = 0;
  private puesto = false;

  /** Si tiene el aviso puesto. */
  get puestoAhora(): boolean {
    return this.puesto;
  }

  /** **El F medio del último kilómetro**, o `null` si todavía no se ha volado un kilómetro. */
  get media(): number | null {
    return this.largo >= TRAMO * 0.999 ? this.suma / this.largo : null;
  }

  /** Vuelo nuevo, o avión puesto en otro sitio: el camino de antes ya no es de este aire. */
  reiniciar(): void {
    this.anterior = null;
    this.tramo.length = 0;
    this.largo = 0;
    this.suma = 0;
    this.puesto = false;
  }

  /** Lo que canta en este paso, o nada. */
  paso(l: LecturaDelModo7): CantoDelModo7 | null {
    if (l.enTierra || l.dt <= 0) {
      this.reiniciar();
      return null;
    }
    const cambio = this.anterior === null ? 0 : (l.vientoDeCola - this.anterior) / l.dt;
    this.anterior = l.vientoDeCola;
    const ds = Math.max(0, l.respectoAlSuelo * l.dt);
    if (ds > 0) {
      const f = factorF(cambio, l.subeElAire, l.velocidad);
      this.tramo.push({ f, ds });
      this.largo += ds;
      this.suma += f * ds;
      // Lo que se sale por detrás del kilómetro, fuera.
      while (this.tramo.length > 1 && this.largo - this.tramo[0]!.ds >= TRAMO) {
        const viejo = this.tramo.shift()!;
        this.largo -= viejo.ds;
        this.suma -= viejo.f * viejo.ds;
      }
    }
    const media = this.media;
    const pies = l.radioAltura / PIE;
    const dentro = pies >= DESDE_PIES && pies <= HASTA_PIES;
    if (this.puesto) {
      if (!dentro || media === null || media < SE_QUITA_POR_DEBAJO) this.puesto = false;
      return null;
    }
    if (dentro && media !== null && media >= UMBRAL_DEL_AVISO) {
      this.puesto = true;
      return "windshear";
    }
    return null;
  }
}
