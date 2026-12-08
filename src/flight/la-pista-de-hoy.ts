/**
 * **Ver lo que esperabas ver: hoy la pista en uso no es la de siempre** (H216,
 * #95).
 *
 * De los descuidos con nombre, el más común: se ve lo que se espera ver. El
 * NTSB lo define en el informe del A320 de Air Canada que se alineó con una
 * calle de rodaje en San Francisco (AIR-18/01, 2.3.2): lo que se percibe se
 * acomoda a lo esperado, y la creencia equivocada aguanta aunque haya pruebas
 * en contra. El parte 406 del ASRS trae el caso que es el de este juego: una
 * tripulación que esperaba despegar por la 35 porque había aterrizado por la
 * 35. Y lo que lo evita es lo de siempre en una cabina: decir y comprobar la
 * pista en uso contra lo que dicen el ATIS, la torre y la colación, no contra
 * la memoria.
 *
 * En el juego la situación ya existía: cada campo tiene su cabecera
 * preferente y la mantiene con poco viento de cola (`conViento`); con más,
 * se opera por la otra. Y la consecuencia también: quien se alinea con la
 * otra punta oye la pista en uso y, si sigue, la torre lo envía al aire
 * (`la-otra-cabecera.ts`). Lo que faltaba era **lo de antes del error**: nada
 * decía ni enseñaba que hoy la pista del destino no era la de siempre, y lo
 * primero que se oía era ya la corrección.
 *
 * Así que, llegando a un campo que hoy opera por la otra punta, una vez por
 * campo y vuelo, con tiempo para preparar la llegada —el mismo punto que el
 * ATIS— y antes de que la otra cabecera tenga nada que decir:
 *
 * - **el dibujo de la pista de hoy**, en los cuatro peldaños: la flecha
 *   llena entra por la punta de hoy y la de siempre queda apagada;
 * - **la instructora lo cuenta una vez y con calma** en los tres peldaños de
 *   abajo;
 * - **y en el de cabina no habla nadie más**: lo dicen el ATIS de la tira,
 *   la autorización de aproximación de la torre y la colación de quien vuela.
 *
 * Nada se inventa: la pista de hoy es la que el viento ya elegía, y el que
 * se va a la de siempre se encuentra lo que ya le pasaba.
 *
 * Sin three.js y sin el juego: una cuenta y un recuerdo, para comprobarlos.
 */

import type { Scenario } from "../world/scenarios";
import { cabeceraEnUso } from "../world/cabecera-en-uso";
import { SE_DICE_DESDE } from "./la-otra-cabecera";

/**
 * Desde cuántos metros del campo se cuenta, como mucho. Los mismos sesenta
 * kilómetros del ATIS del destino —ver `Game.darElAtis`—: es cuando se
 * prepara la llegada, lo bastante lejos para hacerlo con calma.
 */
export const SE_CUENTA_DESDE = 60000;

/**
 * Y en una ruta corta, a partir de qué parte del camino: la misma del ATIS,
 * un poco pasada la mitad.
 */
export const PARTE_DEL_CAMINO = 0.6;

/** La pista de hoy y la de siempre, cuando no son la misma. */
export interface PistaDeHoy {
  readonly hoy: string;
  readonly deSiempre: string;
}

/**
 * **Si hoy el campo opera por otra punta que la de siempre**, y cuáles son.
 * `null` si es la misma, o si el campo no tiene dos cabeceras situadas.
 */
export function hoyNoEsLaDeSiempre(escenario: Scenario): PistaDeHoy | null {
  const hoy = cabeceraEnUso(escenario);
  const deSiempre = escenario.cabeceraDeSiempre ?? hoy;
  if (!hoy || !deSiempre || hoy === deSiempre) return null;
  return { hoy, deSiempre };
}

/** Lo que se mira en cada paso. */
export interface LlegandoA {
  /** El campo al que se va, o `null` si el vuelo no va a otro. */
  readonly campo: string | null;
  /** De qué campo salió el vuelo. */
  readonly salida: string;
  /** Su pista de hoy, si no es la de siempre. Ver `hoyNoEsLaDeSiempre`. */
  readonly pista: PistaDeHoy | null;
  /** Metros que faltan hasta el campo. */
  readonly falta: number;
  /** Metros del camino entero, de campo a campo. */
  readonly camino: number;
  readonly enTierra: boolean;
}

/**
 * **Cuándo se cuenta la pista de hoy**: una vez por campo y vuelo.
 *
 * No se cuenta al volver al campo de salida: ahí ya se despegó por la de hoy,
 * y lo esperado ya es lo que hay. Y si se llega tarde —colocado ya dentro de
 * los diez kilómetros en los que la otra cabecera dice la pista en uso—,
 * tampoco: un suceso, una voz, y ahí la que habla es la torre.
 */
export class LaPistaDeHoy {
  private readonly contados = new Set<string>();

  paso(a: LlegandoA): PistaDeHoy | null {
    if (a.enTierra || !a.campo || a.campo === a.salida || !a.pista) return null;
    if (this.contados.has(a.campo)) return null;
    if (a.falta > Math.min(SE_CUENTA_DESDE, a.camino * PARTE_DEL_CAMINO)) return null;
    this.contados.add(a.campo);
    return a.falta > SE_DICE_DESDE ? a.pista : null;
  }

  /** Otro vuelo. */
  reiniciar(): void {
    this.contados.clear();
  }
}
