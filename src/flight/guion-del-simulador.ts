/**
 * **El guion de la sesión de simulador**: qué falla, en qué orden y con qué
 * tiempo, en Taguató Ruvichá.
 *
 * Hasta aquí la sesión sorteaba un motor en uno de tres momentos y nada más.
 * Una sesión de verdad no se piensa por averías sueltas sino por bloques —el
 * «event set» de la FAA—, y de cómo se mezclan dice tres cosas (AC 120-35D,
 * par. 7-8 a, p. 40):
 *
 * - «A mix of simple and complex problems increases the benefits»: uno
 *   sencillo, que se diagnostica y no deja más consecuencia, y uno complejo,
 *   que se lleva hasta tocar tierra.
 * - De los sencillos, «one or two»; más, y sin relación entre sí, «detracts
 *   from the training».
 * - Los complejos «can be compounded by other events, such as weather or
 *   ATC-induced complications», y nunca hasta saturar a nadie: «LOS scenarios
 *   are most effective if they are straightforward» (7-1 d, p. 33).
 *
 * Y el chequeo de la parte 121 junta en el mismo despegue lo que aquí se junta
 * con el tiempo: «more than one type may be combined where appropriate», el
 * despegue con nube baja, el de viento cruzado con rachas «if practicable» y
 * el motor después de V1 (14 CFR 121, apéndice F, sección II). El motor que se
 * para ya de vuelta es su III (c)(2): «before initiating the final approach
 * course», y parado hasta tocar.
 *
 * Así que un guion es **una o dos averías del catálogo, una detrás de otra y
 * nunca a la vez**, con un tiempo que el avión puede volar. La segunda no se
 * arma hasta que la primera está resuelta —hecha su lista, avisada la torre—:
 * un suceso, una voz. Y si en la primera se para en la pista, se acaba ahí,
 * que renunciar es ganar.
 *
 * **Se elige con semilla**, para poder repetirlo y probarlo: `?guion=` lo pone
 * a mano, y sin él se sortea una vez al cargar. No se dice cuál: la
 * presentación cuenta el tiempo, que se ve, y no lo que va a fallar.
 */

import { conV1 } from "./decide-con-v1";
import type { Averia, AvionDelEjercicio, Ejercicio } from "./ejercicios";
import { DE_SU_CLASE } from "./ficha-tecnica";
import type { Limites } from "./parte-de-salida";
import type { Meteo } from "../world/meteo";

export type GuionId = "parabrisas-y-motor" | "motor-tras-v1" | "abortado" | "motor-en-la-subida";

export interface Guion {
  readonly id: GuionId;
  /** Lo que falla, en orden. La segunda espera a que la primera esté resuelta: ver `Practica`. */
  readonly averias: readonly Averia[];
  /** Con qué aviones: los que tienen cada avería del guion en su catálogo. */
  valePara(a: AvionDelEjercicio): boolean;
}

/**
 * **Lo que se espera desde que la torre sabe lo del ave hasta parar el
 * motor**, s. **Sin fuente**: la norma dice dónde —antes de la final— y no
 * cuándo. Es lo que tarda en acabar de decirse el aviso a la torre y en
 * colocarse para volver; así no se pisan.
 */
export const TRAS_EL_AVISO = 20;

const multimotor = (a: AvionDelEjercicio): boolean => a.motores > 1;
const deTransporte = (a: AvionDelEjercicio): boolean => DE_SU_CLASE[a.id]?.deTransporte === true;

export const GUIONES: readonly Guion[] = [
  {
    /*
     * **Uno sencillo y uno complejo**: el ave contra el parabrisas, subiendo,
     * que con la lista hecha no tiene más consecuencia que volver a que lo
     * revisen; y de vuelta, antes de la final, un motor que se para y se lleva
     * hasta tocar. Solo en los de transporte, que son los que tienen el cristal
     * ensayado contra un ave: ver `parabrisas` en `ejercicios.ts`.
     */
    id: "parabrisas-y-motor",
    averias: [
      { que: "parabrisas", cuando: { en: "subida", metros: 100 } },
      { que: "motor", cuando: { en: "regreso", segundos: TRAS_EL_AVISO } },
    ],
    valePara: (a) => multimotor(a) && deTransporte(a),
  },
  {
    // El motor pasada V1, con la nube baja y las rachas: la sección II entera de una vez.
    id: "motor-tras-v1",
    averias: [{ que: "motor", cuando: { en: "carrera", antesDeV1: false } }],
    valePara: (a) => multimotor(a) && conV1(a),
  },
  {
    /*
     * Y el que se para en la pista, que también es un guion: con el tiempo
     * puesto, parar a tiempo se felicita igual. En el bimotor de pistón es su
     * motor en la carrera, que también se para.
     */
    id: "abortado",
    averias: [{ que: "motor", cuando: { en: "carrera", antesDeV1: true } }],
    valePara: multimotor,
  },
  {
    // Subiendo, ya lejos de la pista: el que en el bimotor de pistón se sigue.
    id: "motor-en-la-subida",
    averias: [{ que: "motor", cuando: { en: "subida", metros: 300 } }],
    valePara: multimotor,
  },
];

/** Los guiones que caben en este avión, en el orden de la lista. */
export function guionesPara(a: AvionDelEjercicio): readonly Guion[] {
  return GUIONES.filter((g) => g.valePara(a));
}

/**
 * **El guion de hoy**, de una semilla: el mismo número da siempre el mismo
 * guion en el mismo avión. `pedido`, el de `?guion=`, manda si le cabe.
 */
export function elegirGuion(a: AvionDelEjercicio, semilla: number, pedido?: string | null): Guion | null {
  const caben = guionesPara(a);
  if (caben.length === 0) return null;
  const elegido = caben.find((g) => g.id === pedido);
  if (elegido) return elegido;
  const i = Math.abs(Math.floor(semilla)) % caben.length;
  return caben[i] ?? null;
}

/**
 * **La sesión de simulador con su guion puesto**: las averías del guion, en
 * orden, en lugar de las tres que se sortean. Lo demás del ejercicio no
 * cambia. Si no hay guion para este avión, la de siempre.
 */
export function conSuGuion(e: Ejercicio, guion: Guion | null): Ejercicio {
  if (e.id !== "simulador" || !guion) return e;
  return { ...e, averias: guion.averias, encadenadas: true, guion: guion.id };
}

/**
 * **El tiempo del guion**: el del sitio, con la capa baja, el agua y las
 * rachas que lo complican, y **siempre dentro de lo que el avión aguanta**.
 *
 * - El techo, a vez y media del mínimo de sus reglas, y nunca por debajo de
 *   trescientos metros: se sale con la nube encima, como el despegue por
 *   instrumentos del chequeo, y el circuito, a doscientos cincuenta, queda
 *   por debajo.
 * - La visibilidad, con el mismo margen: cuatro kilómetros los de
 *   instrumentos, ocho los visuales.
 * - Llovizna, que moja el cristal y no se oye.
 * - Las rachas, diez nudos por encima del viento del sitio, pero sin que el
 *   cruzado con las rachas pase del ochenta por ciento del demostrado. «If
 *   practicable», dice el apéndice: con el sitio en calma no hay rachas que
 *   poner, y si el viento del sitio ya cruza mucho, tampoco.
 */
export function tiempoDelGuion(deCasa: Meteo, limites: Limites, rumboDePista: number): Meteo {
  const techoM = Math.max(limites.techoM * 1.5, 300);
  const visibilidadM = Math.min(deCasa.visibilidadM, Math.max(limites.visibilidadM * 1.6, 4000));
  const tope = limites.cruzadoKt * 0.8;
  let rachaKt: number | undefined;
  if (deCasa.vientoDe !== null && deCasa.vientoKt >= 5) {
    const seno = Math.abs(Math.sin(((deCasa.vientoDe - rumboDePista) * Math.PI) / 180));
    const cabe = seno < 0.05 ? Infinity : tope / seno;
    const racha = Math.min(deCasa.vientoKt + 10, Math.floor(cabe));
    if (racha > deCasa.vientoKt) rachaKt = racha;
  }
  return {
    ...deCasa,
    techoM,
    tapadura: 0.75,
    visibilidadM,
    lluvia: "llovizna",
    fuerzaDeLluvia: 0.5,
    ...(rachaKt !== undefined ? { rachaKt } : {}),
    fuente: "mano",
  };
}
