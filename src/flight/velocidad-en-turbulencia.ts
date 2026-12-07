/**
 * **A qué velocidad se vuela con el aire movido**, por tipo (#95).
 *
 * Con turbulencia se va más despacio, y no por comodidad. Una ráfaga que sube
 * le cambia de golpe al ala el ángulo con que le llega el aire, y con él lo
 * que sostiene: la carga sube con la velocidad. Por debajo de una velocidad
 * el ala entra en pérdida antes de que esa carga pueda romper nada; por
 * encima, la ráfaga puede pasarse de lo que la estructura aguanta. Esa
 * velocidad es la de maniobra, **VA**: la de pérdida por la raíz del factor de
 * carga de su categoría, `VS·√n` (14 CFR 23.335(c)), que en las fichas
 * certificadas desde 1993 es la **VO**, la de maniobra de operación, «not
 * greater than VS√n» (14 CFR 23.1507, Amdt. 23-45). Es la de los pequeños.
 *
 * En los de línea es otra: la de penetración de turbulencia, **VRA** y su
 * Mach, **MRA** (14 CFR 25.1517), que antes era la VB. No sale de la pérdida
 * sino de los dos márgenes: lo bastante por debajo de la VMO para que una
 * ráfaga no haga saltar el aviso de sobrevelocidad a cada rato —«VRA must be
 * less than VMO minus 35 KTAS» donde no manda el Mach— y, arriba, donde manda,
 * el Mach con el mejor margen entre las dos sacudidas, la de la pérdida y la
 * de la compresibilidad (25.1517 (b) y (c)).
 *
 * **Y la VA baja con el peso.** La pérdida va con la raíz del peso, así que
 * con el avión más ligero el ala entra antes en pérdida y la velocidad que
 * protege es más baja. Cómo lo dice cada manual es suyo: el del 172R da una
 * tabla por pesos, y donde la fuente leída da una sola cifra es la de su masa
 * máxima, y por debajo se baja con la raíz del peso, que es de donde sale.
 *
 * Cada avión lleva la suya en su ficha (`enTurbulencia` en `aircraft.ts`) con
 * su fuente al lado, y **el que no la tiene leída en una fuente no la lleva**:
 * no se pide una cifra que alguien tenga que desaprender. Lo usan la marca de
 * la velocidad que toca, que la tripulación pone en la de turbulencia, y la
 * instructora que la pide. Ver `laVelocidadQueToca` y
 * `pedirLaVelocidadEnTurbulencia` en `game.ts`.
 */

import type { AircraftConfig } from "./aircraft";
import { masaDe } from "./aircraft";
import { AIRE_ESTANDAR, type Aire } from "./atmosphere";
import { ALTITUD_DEL_TOPE, indicadaDeUnMach, type Tramo } from "./escalera-de-velocidades";
import type { Intensidad } from "./turbulencia-del-vuelo";

/** Una fila de una tabla por pesos: la masa, kg, y la indicada, kt. */
export interface PesoYVelocidad {
  readonly masa: number;
  readonly kt: number;
}

/**
 * **La velocidad de turbulencia de un tipo**, tal como la da su fuente. Ver
 * la cabecera.
 */
export interface VelocidadEnTurbulencia {
  /** La de maniobra (VA o VO) o la de penetración de turbulencia (VRA, MRA). */
  readonly cual: "maniobra" | "penetracion";
  /**
   * **La indicada por peso**, kt, de más a menos masa. Entre filas, en línea
   * recta, que es como piden interpolar los manuales que la dan en tabla. Con
   * una sola fila, es la de esa masa, y por debajo se baja con la raíz del
   * peso. Por encima de la primera fila, la de la primera. `null` si no va
   * con el peso.
   */
  readonly porPeso: readonly PesoYVelocidad[] | null;
  /** La indicada que no va con el peso, kt; por encima de diez mil pies si hay `bajoEl100`. */
  readonly kt: number | null;
  /** La indicada por debajo de diez mil pies, si su manual da otra, kt. */
  readonly bajoEl100: number | null;
  /**
   * **El Mach**, si su fuente lo da: se vuela la menor de las dos, la
   * indicada o la de este Mach. Si no hay indicada, el Mach solo vale donde
   * la VMO la limita el Mach, que es donde 25.1517 (c) lo pone: abajo, sin
   * indicada leída, no se pide nada.
   */
  readonly mach: number | null;
  /**
   * **Si su manual la pone en una placa junto al anemómetro**: la VA del
   * 172R, «MANEUVERING SPEED - 99 KIAS». En la esfera no la marca ninguno.
   */
  readonly enLaPlaca: boolean;
}

/** Lo que toca volar con turbulencia ahora: la indicada, y el Mach si manda. */
export interface VelocidadDeTurbulencia {
  readonly kt: number;
  readonly mach: number | null;
  readonly cual: "maniobra" | "penetracion";
}

/** La indicada de una tabla por pesos a esta masa, kt. Ver `porPeso`. */
export function indicadaPorPeso(tabla: readonly PesoYVelocidad[], masa: number): number | null {
  const primera = tabla[0];
  if (!primera) return null;
  if (masa >= primera.masa) return primera.kt;
  for (let i = 1; i < tabla.length; i++) {
    const arriba = tabla[i - 1]!;
    const abajo = tabla[i]!;
    if (masa >= abajo.masa) {
      const f = (masa - abajo.masa) / (arriba.masa - abajo.masa);
      return abajo.kt + f * (arriba.kt - abajo.kt);
    }
  }
  // Por debajo de la última fila, con la raíz del peso desde ella.
  const ultima = tabla[tabla.length - 1]!;
  return ultima.kt * Math.sqrt(Math.max(0, masa) / ultima.masa);
}

/**
 * **La velocidad de turbulencia de este avión aquí y ahora**, o `null` si su
 * ficha no la tiene o su fuente no la da a esta altitud.
 *
 * Con la masa de ahora si `a` la lleva (`conMasa`), y en la atmósfera del
 * día para pasar el Mach a indicada, con la misma cuenta que el anemómetro.
 */
export function velocidadEnTurbulencia(
  a: AircraftConfig,
  altitud: number,
  aire: Aire = AIRE_ESTANDAR,
): VelocidadDeTurbulencia | null {
  const t = a.enTurbulencia;
  if (!t) return null;
  let kt: number | null = null;
  if (t.porPeso) kt = indicadaPorPeso(t.porPeso, masaDe(a));
  else if (t.bajoEl100 !== null && altitud < ALTITUD_DEL_TOPE) kt = t.bajoEl100;
  else kt = t.kt;
  if (t.mach === null) return kt === null ? null : { kt, mach: null, cual: t.cual };
  const delMach = indicadaDeUnMach(t.mach, altitud, aire);
  if (kt === null) {
    // Solo el Mach: vale donde la VMO la limita el Mach. Ver `mach`.
    const mandaElMach = indicadaDeUnMach(a.mmo, altitud, aire) < a.vmoKt;
    return mandaElMach ? { kt: delMach, mach: t.mach, cual: t.cual } : null;
  }
  return delMach < kt
    ? { kt: delMach, mach: t.mach, cual: t.cual }
    : { kt, mach: null, cual: t.cual };
}

/**
 * Lo que hay que bajar como poco para que se pida, kt: con la marca ya a un
 * par de nudos de la de turbulencia no hay nada que pedir.
 */
export const BAJA_COMO_POCO = 3;

/** Cómo va el vuelo, para saber si toca la de turbulencia. */
export interface AhoraConTurbulencia {
  /** La intensidad del episodio del camino de ahora, o `null` si no hay. */
  readonly intensidad: Intensidad | null;
  /** Si el episodio sacude a la altura que se va. */
  readonly sacude: boolean;
  /** En el aire, y despegado ya. */
  readonly enElAire: boolean;
  /** El tramo de la escalera de velocidades. */
  readonly tramo: Tramo;
  /** La marca que toca sin turbulencia, kt. */
  readonly marcaKt: number;
}

/**
 * **Si la marca pasa a la velocidad de turbulencia, y cuál**, o `null`.
 *
 * Con turbulencia de verdad, la de más de la ligera: con la ligera se sirve
 * y se anda por la cabina (AIM 7-1-21), y no se cambia de velocidad. Dentro
 * del episodio y a la altura en la que sacude, que es cuando se nota, y en la
 * subida y en el crucero: bajando, la llegada tiene su escalera y sus flaps,
 * y la marca ya va por debajo. Y solo si baja algo: ir ya más despacio es ir
 * bien.
 */
export function marcaEnTurbulencia(
  t: VelocidadDeTurbulencia | null,
  ahora: AhoraConTurbulencia,
): VelocidadDeTurbulencia | null {
  if (!t || !ahora.enElAire || !ahora.sacude) return null;
  if (ahora.intensidad === null || ahora.intensidad === "ligera") return null;
  if (ahora.tramo !== "subida" && ahora.tramo !== "crucero") return null;
  return t.kt <= ahora.marcaKt - BAJA_COMO_POCO ? t : null;
}
