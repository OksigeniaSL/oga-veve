/**
 * **El aviso de sobrevelocidad**: lo que suena en la cabina cuando se pasa
 * de la velocidad que aguanta el avión, en el avión que lo lleva, y como
 * suena en el suyo.
 *
 * La norma de transporte lo pide a todo reactor: «A speed warning device is
 * required for turbine engine powered airplanes ... The speed warning device
 * must give effective aural warning (differing distinctively from aural
 * warnings used for other purposes) to the pilots, whenever the speed exceeds
 * VMO plus 6 knots or MMO + 0.01» (14 CFR 25.1303 c 1). La de los pequeños
 * decía lo mismo para los de turbina (14 CFR 23.1303 e, hasta la reforma de
 * 2017), y a los de pistón sin Vmo no les pedía nada. Seis nudos es el techo:
 * lo que dispara cada caja lo dice su manual.
 *
 * **Y no es una voz que diga «too fast».** El juego cantaba eso con la voz de
 * cabina, y ningún avión lo dice al pasarse de su Vmo. Lo que suena es un
 * claxon, una sirena o una palabra, según el tipo, y en la avioneta nada:
 * ahí lo dice la instructora, que es quien lo diría sentada al lado. Qué
 * lleva cada avión, con su fuente, en `sobrevelocidad` de `AvisosDeABordo`
 * (`flight/aircraft.ts`), y el porqué en el ADR 0027, enmienda H176.
 *
 * Suena mientras dura, por su vía y en el instante, en los cuatro peldaños,
 * como la bocina del tren; la explicación de la instructora va detrás, en los
 * tres de abajo. Ver `atenderALaSobrevelocidad` en `game.ts`.
 */

import { vfeEn } from "./limites";

/**
 * **Cómo avisa de la sobrevelocidad un tipo**: con qué sonido, y de qué más
 * avisa además de la Vmo y el Mmo.
 */
export interface AvisoDeSobrevelocidad {
  /**
   * Cómo suena: el claxon de los reactores de Boeing, el *clacker*, un
   * traqueteo seco muy rápido (ver `CLAXON` en `audio/tonos-de-aviso.ts`).
   */
  readonly suena: "claxon";
  /**
   * Si avisa también de los flaps pasados de su VFE. Hay cajas que lo hacen y
   * cajas que solo miran la Vmo y el Mmo: lo dice su manual.
   */
  readonly flaps: boolean;
  /** Y del tren fuera pasado de su VLE. */
  readonly tren: boolean;
}

/** Qué lo ha disparado: la Vmo, el Mmo, los flaps o el tren. */
export type PorQueSuenaLaSobrevelocidad = "vmo" | "mmo" | "flaps" | "tren";

/** Lo que mira la caja. Ver `porQueSuenaLaSobrevelocidad`. */
export interface LoQueMiraLaSobrevelocidad {
  /** La indicada, nudos: la de la cinta, contra la que se mira la Vmo. */
  readonly indicadaKt: number;
  /** El Mach de ahora. */
  readonly mach: number;
  /** Dónde están los flaps, de 0 a 1: su VFE es la de su posición. */
  readonly flaps: number;
  /** Dónde está el tren, de 0 dentro a 1 fuera. */
  readonly tren: number;
}

/** Lo que hace falta de la ficha del avión. */
export interface TopesDelAvion {
  readonly vmoKt: number;
  readonly mmo: number;
  readonly vleKt: number;
  readonly vfePorMuesca: readonly number[];
  readonly trenRetractil: boolean;
}

/**
 * **Por qué suena ahora el aviso de sobrevelocidad**, o `null` si calla:
 * también en el avión que no lo lleva.
 *
 * Suena al pasar de la Vmo o del Mmo, y se calla al volver por debajo, sin
 * esperar: la caja no espera a que se le pase a nadie, y por eso tampoco el
 * juego. Y de los flaps y el tren, solo en la caja que los mira.
 */
export function porQueSuenaLaSobrevelocidad(
  aviso: AvisoDeSobrevelocidad | null,
  a: TopesDelAvion,
  m: LoQueMiraLaSobrevelocidad,
): PorQueSuenaLaSobrevelocidad | null {
  if (!aviso) return null;
  if (m.indicadaKt > a.vmoKt) return "vmo";
  if (m.mach > a.mmo) return "mmo";
  if (aviso.flaps && m.indicadaKt > vfeEn(a.vfePorMuesca, m.flaps)) return "flaps";
  if (aviso.tren && a.trenRetractil && m.tren > 0.05 && m.indicadaKt > a.vleKt) return "tren";
  return null;
}

/** Lo que el juego dice al pasarse. Ver `atenderALaSobrevelocidad` en `game.ts`. */
export type LoQueSeDiceAlPasarse =
  | "vuelo.sobrevelocidad"
  | "vuelo.sobrevelocidadAire"
  | "vuelo.planeoRapido"
  | "vuelo.flapsPasados"
  | "vuelo.trenPasado";

/**
 * **Lo que dice la instructora detrás del aviso**, en los tres peldaños de
 * abajo: lo mismo que decía el juego al pasarse, empezando por lo que es
 * eso que suena. Sin aviso que suene no hay nada que explicar, y lo dice ella
 * a secas, en todos los peldaños, como en la avioneta.
 */
export function explicacionDeLaSobrevelocidad(
  clave: LoQueSeDiceAlPasarse,
):
  | "vuelo.sobrevelocidad.suena"
  | "vuelo.sobrevelocidadAire.suena"
  | "vuelo.planeoRapido.suena"
  | "vuelo.flapsPasados.suena"
  | "vuelo.trenPasado.suena" {
  return `${clave}.suena`;
}
