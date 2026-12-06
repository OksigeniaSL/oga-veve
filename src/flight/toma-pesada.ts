/**
 * **La toma por encima del peso máximo de aterrizaje** (#90, H178).
 *
 * Un avión de línea puede despegar con más peso del que puede aterrizar: la
 * diferencia es el combustible que va a quemar por el camino. Si algo obliga a
 * volver enseguida —un pasajero que se pone malo—, el avión pesa casi lo de
 * despegar y se aterriza así, porque la seguridad va primero. Pero la toma
 * tiene que ser más suave, y no por manía: **el tren de un avión de transporte
 * se calcula para tocar a diez pies por segundo con su peso máximo de
 * aterrizaje, y a seis con el de despegue** (CS 25.473 y 14 CFR 25.473
 * (a)(2) y (a)(3)). Seis pies por segundo son 360 pies por minuto, y una toma
 * corriente va a dos o tres: «even a "hard" landing rarely exceeds 6 feet per
 * second» (Boeing, *AERO* 2007/3, «Overweight Landing? Fuel Jettison? What to
 * Consider», p. 17). Y después de una toma pesada, por suave que fuera, el
 * manual de mantenimiento manda una revisión: «required any time an overweight
 * landing occurs, regardless of how smooth the landing» (p. 20).
 *
 * La norma da esos dos puntos y nada en medio; aquí se unen con una recta por
 * el peso, que respeta los dos y es lo más sencillo que no se inventa nada.
 *
 * **Solo en los de transporte.** La norma de las avionetas y de los de
 * cercanías, la 23 (en su redacción anterior a la enmienda 64, que es con la
 * que se certificaron los de la flota), no tiene el segundo punto: deja bajar
 * el peso de cálculo de la toma hasta el 95 % del de despegue si el avión
 * lleva combustible para quemar la diferencia en media hora, y no dice a qué
 * caída se toca por encima. En ellos el juez sigue como siempre y no hay
 * ejercicio. Ver el ADR 0019, enmienda H178.
 */

import { masaDe, type AircraftConfig } from "./aircraft";
import { DE_SU_CLASE } from "./ficha-tecnica";
import { DURO_DE_TRANSPORTE } from "./aterrizaje";

/** Pie por segundo, en m/s. */
const PIE_POR_SEGUNDO = 0.3048;

/**
 * **La caída con la que se calcula el tren al peso de despegue**, m/s: seis
 * pies por segundo, «a limit descent velocity of 6 fps at the design takeoff
 * weight» (14 CFR 25.473 (a)(3); CS 25.473 dice lo mismo).
 */
export const DURO_AL_PESO_DE_DESPEGUE = 6 * PIE_POR_SEGUNDO;

/** Los dos pesos que deciden la toma pesada, kg. */
export interface PesosDeLaToma {
  /** El máximo al aterrizar. */
  readonly aterrizaje: number;
  /** El máximo al despegar. */
  readonly despegue: number;
}

/**
 * **Los pesos de la toma pesada de este tipo**, o `null` si no la tiene: el de
 * transporte cuyo peso máximo al aterrizar está por debajo del de despegue.
 * Los dos salen de su ficha técnica, `DE_SU_CLASE`, con su fuente.
 */
export function pesosDeLaToma(id: string): PesosDeLaToma | null {
  const c = DE_SU_CLASE[id];
  if (!c?.deTransporte || c.mlw === undefined || c.mtow === null || c.mlw >= c.mtow) return null;
  return { aterrizaje: c.mlw, despegue: c.mtow };
}

/**
 * **Desde qué caída es dura la toma con esta masa**, m/s.
 *
 * Hasta el peso máximo al aterrizar, la de siempre (`duro`). Por encima, baja
 * por la recta que va de los diez pies por segundo de ese peso a los seis del
 * de despegue, y no pasa de ahí. Lo de siempre, `duro`, es el del modelo con
 * recogida de verdad: el del tren certificado. Ver `limiteDeDuro` en `fdm.ts`.
 */
export function duroConElPeso(
  masa: number,
  pesos: PesosDeLaToma | null,
  duro = DURO_DE_TRANSPORTE,
): number {
  if (!pesos || masa <= pesos.aterrizaje) return duro;
  const f = Math.min(1, (masa - pesos.aterrizaje) / (pesos.despegue - pesos.aterrizaje));
  return Math.min(duro, DURO_DE_TRANSPORTE + (DURO_AL_PESO_DE_DESPEGUE - DURO_DE_TRANSPORTE) * f);
}

/** **Si con esta masa la toma es pesada**: por encima del peso máximo al aterrizar. */
export function esTomaPesada(masa: number, pesos: PesosDeLaToma | null): boolean {
  return !!pesos && masa > pesos.aterrizaje;
}

/** **El límite de este avión con lo que pesa ahora**, m/s. Lo pregunta el modelo de vuelo. */
export function duroDeEsteAvion(a: AircraftConfig): number {
  return duroConElPeso(masaDe(a), pesosDeLaToma(a.id));
}

/** **Si puede vaciar combustible en vuelo**: lo dice su ficha técnica. */
export function puedeVaciar(id: string): boolean {
  return DE_SU_CLASE[id]?.vaciado ?? false;
}
