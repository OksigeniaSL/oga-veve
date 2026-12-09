/**
 * *Too low gear*, *too low flaps*, *too low terrain*: **el modo 4 del
 * avisador de terreno**.
 *
 * El modo 4 avisa de ir cerca del suelo **sin estar puesto para aterrizar**:
 * con el tren arriba, con los flaps sin los de aterrizar, o demasiado deprisa
 * para la altura que se lleva. Es el que caza la toma sin ruedas y el vuelo en
 * crucero hacia un suelo que no sube lo bastante deprisa para el modo 2. Lo
 * que enseña va antes que el aviso: **cerca del suelo se va configurado, o no
 * se va**.
 *
 * ## De dónde salen los números
 *
 * De la guía del piloto de la caja de transporte de Honeywell (*MK V and MK
 * VII EGPWS Pilot's Guide*, 060-4241-000, rev. D, 2000, pp. 15-18):
 *
 * - **4A, con el tren arriba**: por debajo de 500 ft y a menos de 190 kt,
 *   «TOO LOW GEAR»; por encima de 190 kt, «TOO LOW TERRAIN», con el borde en
 *   rampa de 500 ft a 190 kt a 1.000 ft a 250 kt (p. 16).
 * - **4B, con el tren abajo y los flaps sin los de aterrizar**: por debajo de
 *   245 ft y a menos de 159 kt, «TOO LOW FLAPS»; por encima de 159 kt, «TOO
 *   LOW TERRAIN», en rampa de 245 ft a 159 kt a 1.000 ft a 250 kt (pp. 16-17).
 * - **4C, en la fase de despegue** y sin el tren o los flaps de aterrizar: un
 *   suelo mínimo que sube al 75 % del radioaltímetro medio y no baja, con el
 *   tope del 4A; si el radioaltímetro baja hasta él, «TOO LOW TERRAIN» (p.
 *   18). Ese suelo y esa fase son los que ya lleva la caja de los modos 3 y 5
 *   (`modos-3-y-5.ts`): son de la misma caja.
 * - **Se repite** solo si se entra un 20 % más en el sobre, y se calla al
 *   salir de él (pp. 16-17). Ni avisa ni repite por debajo de 30 ft: la
 *   *Product Specification* 965-1180-601, por la emulación del MK VIII de
 *   FlightGear (`mk_viii.cxx`, `Mode4Handler`).
 * - **Con el tren arriba y los flaps de aterrizar**, el sobre es el del 4B y
 *   la voz sigue siendo la del tren: «The Mode 4B envelope can also be
 *   selected by setting flaps to landing configuration» (la especificación,
 *   6.2.4.1, por la misma emulación).
 *
 * ## Lo que se simplifica
 *
 * - **El borde del modo 4 no baja a 800 ft** al sobrevolar otro avión por
 *   encima de 250 kt (p. 15): en el juego no se vuela por encima de otro avión
 *   a mil pies.
 * - **El botón FLAP OVERRIDE** no lo tiene el juego: *too low flaps* no se
 *   puede callar a mano.
 * - **Con TAD, el modo 4 de las cajas nuevas no se ensancha con la
 *   velocidad** (p. 15, «-210-210 and later»). Qué versión lleva cada avión no
 *   se ha leído; va la de la guía, la que se ensancha.
 * - **El aviso puesto se quita un poco más arriba de donde se puso**, como el
 *   suave del modo 5: el radioaltímetro sobre un terreno con lomas tiembla, y
 *   con el mismo borde para ponerse y quitarse, volar nivelado a 480 ft sería
 *   un *too low gear* a cada loma. La caja lo quita al salir del sobre; el
 *   margen es del juego (`SE_QUITA`).
 *
 * Este módulo no habla ni dibuja: dice qué canta la caja y cuándo. Quién lo
 * dice y qué explica la instructora lo decide `Game`, con la escalera.
 */

import { SE_QUITA } from "./avisos-de-actitud";
import { MODO_3_DEL_MK_V } from "./modos-3-y-5";

/** Un pie, m. */
const PIE = 0.3048;

/**
 * **Un sobre del modo 4**: por debajo de `lentoKt`, el borde está en
 * `lentoPies`; por encima, sube en recta hasta `rapidoPies` a `rapidoKt`, y
 * de ahí no pasa.
 */
export interface SobreDelModo4 {
  readonly lentoKt: number;
  readonly lentoPies: number;
  readonly rapidoKt: number;
  readonly rapidoPies: number;
}

/** **El modo 4 de una caja**: el sobre del 4A y el del 4B. El 4C usa el tope del 4A. */
export interface Modo4 {
  readonly a: SobreDelModo4;
  readonly b: SobreDelModo4;
}

/**
 * **El de la caja de un avión de transporte**, el MK V (o el MK VII). El 4A
 * es el mismo techo con el que su caja da el despegue por acabado
 * (`MODO_3_DEL_MK_V.techoDelDespegue`): es el mismo borde de la misma guía
 * (p. 16), y se escribe una vez.
 */
export const MODO_4_DEL_MK_V: Modo4 = {
  a: MODO_3_DEL_MK_V.techoDelDespegue,
  b: { lentoKt: 159, lentoPies: 245, rapidoKt: 250, rapidoPies: 1000 },
};

/** Lo que canta el modo 4. */
export type CantoDelModo4 = "too low terrain" | "too low gear" | "too low flaps";

/** Por debajo de esto no avisa ni repite, ft de radioaltímetro. */
const DESDE_PIES = 30;

/** El borde de este sobre a esta velocidad, ft. */
export function bordeDelSobre(s: SobreDelModo4, indicadaKt: number): number {
  if (indicadaKt <= s.lentoKt) return s.lentoPies;
  if (indicadaKt >= s.rapidoKt) return s.rapidoPies;
  return s.lentoPies + ((indicadaKt - s.lentoKt) / (s.rapidoKt - s.lentoKt)) * (s.rapidoPies - s.lentoPies);
}

/** Lo que mira el modo 4, sin memoria. */
export interface Configurado {
  /** Lo que marca el radioaltímetro, ft. */
  readonly pies: number;
  /** La indicada, kt. */
  readonly indicadaKt: number;
  readonly trenAbajo: boolean;
  readonly flapsDeAterrizar: boolean;
  /** Si la caja está en su fase de despegue. Ver `ModosTresYCinco.enLaFaseDeDespegue`. */
  readonly enLaFaseDeDespegue: boolean;
  /** El suelo mínimo de la fase de despegue, ft. Ver `ModosTresYCinco.sueloDelDespegue`. */
  readonly sueloDelDespegue: number;
}

/**
 * **En qué sobre del modo 4 está el avión, y dónde está su borde**, o `null`
 * fuera de todos. En la fase de despegue, el 4C; fuera de ella, el 4A con el
 * tren arriba y el 4B con el tren abajo o los flaps de aterrizar. Con los dos
 * de aterrizar no mira: «gear and flaps not in the landing configuration»
 * (guía, p. 15).
 */
export function sobreDelModo4(
  m: Modo4,
  c: Configurado,
): { readonly canto: CantoDelModo4; readonly borde: number } | null {
  if (c.pies <= DESDE_PIES || (c.trenAbajo && c.flapsDeAterrizar)) return null;
  if (c.enLaFaseDeDespegue) {
    // El suelo del 4C no pasa del tope del 4A: «limited to 500 feet AGL for airspeed less than 190 knots» (p. 18).
    const borde = Math.min(c.sueloDelDespegue, bordeDelSobre(m.a, c.indicadaKt));
    return c.pies < borde ? { canto: "too low terrain", borde } : null;
  }
  const s = c.trenAbajo || c.flapsDeAterrizar ? m.b : m.a;
  if (c.indicadaKt < s.lentoKt) {
    if (c.pies >= s.lentoPies) return null;
    return { canto: c.trenAbajo ? "too low flaps" : "too low gear", borde: s.lentoPies };
  }
  const borde = bordeDelSobre(s, c.indicadaKt);
  return c.pies < borde ? { canto: "too low terrain", borde } : null;
}

/**
 * **Cuánto hay que entrar para repetirlo**: el sesgo sube de 0,2 en 0,2
 * mientras la altura esté por debajo de `borde × (1 − sesgo)`, y no por debajo
 * de 30 ft. Es la cuenta de la especificación (`get_bias` en la emulación).
 */
export function sesgoDelModo4(pies: number, borde: number, desde: number): number {
  let s = Math.max(0, desde);
  if (pies <= DESDE_PIES) return s;
  while (pies < borde * (1 - s) && s < 1) s = Math.round((s + 0.2) * 10) / 10;
  return s;
}

/** Lo que mira la caja del modo 4 en cada paso. */
export interface LecturaDelModo4 extends Omit<Configurado, "pies"> {
  readonly enTierra: boolean;
  /** Lo que marca el radioaltímetro, m. */
  readonly radioAltura: number;
}

/**
 * **El modo 4, con su memoria**: qué aviso tiene puesto y cuánto se ha
 * entrado. La fase de despegue y su suelo los pone la caja de los modos 3 y
 * 5, que es la misma caja.
 */
export class ModoCuatro {
  private puesto: { canto: CantoDelModo4; sesgo: number } | null = null;

  constructor(private readonly m: Modo4) {}

  /** El aviso que tiene puesto ahora, o `null`: lo que el juego ya no dice por su cuenta. */
  get puestoAhora(): CantoDelModo4 | null {
    return this.puesto?.canto ?? null;
  }

  /** Vuelo nuevo, o avión puesto en otro sitio. */
  reiniciar(): void {
    this.puesto = null;
  }

  /** Lo que canta en este paso, o nada. */
  paso(l: LecturaDelModo4): CantoDelModo4 | null {
    if (l.enTierra) {
      this.puesto = null;
      return null;
    }
    const pies = l.radioAltura / PIE;
    const dentro = sobreDelModo4(this.m, { ...l, pies });
    // Lo puesto sigue hasta salir del sobre con su margen: ver la cabecera.
    const sigue = this.puesto ? sobreDelModo4(this.m, { ...l, pies: pies * SE_QUITA }) : null;
    if (this.puesto && sigue && sigue.canto === this.puesto.canto) {
      // «Subsequent alert messages occur only if penetration of the envelope increases by 20%» (p. 16).
      const sesgo = sesgoDelModo4(pies, sigue.borde, this.puesto.sesgo);
      if (sesgo <= this.puesto.sesgo) return null;
      this.puesto.sesgo = sesgo;
      return this.puesto.canto;
    }
    if (!dentro) {
      this.puesto = null;
      return null;
    }
    this.puesto = { canto: dentro.canto, sesgo: sesgoDelModo4(pies, dentro.borde, 0.2) };
    return dentro.canto;
  }
}
