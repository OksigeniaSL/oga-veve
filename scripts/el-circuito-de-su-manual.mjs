/**
 * **El circuito del piloto del vuelo entero, con la velocidad por delante de
 * la altura y el avión configurado en su sitio** (H133). Vive aparte para
 * poder probarlo: el banco lo mete en la página tal cual, como texto, y
 * `el-circuito-de-su-manual.test.mjs` lo mide contra la ficha.
 *
 * Tras irse al aire por toma larga en Los Rodeos, el JAZ 90 voló el viento
 * cruzado con el automático en `FLCH SPD`, el gas quieto al ralentí —el que
 * había al engancharlo— y la altura del circuito veinte metros por encima: el
 * automático del juego no se aparta nunca de la altura pedida, así que el
 * morro la sostuvo con la velocidad hasta que no quedó. De 186 a 105 nudos en
 * cuarenta y cinco segundos, con el tren fuera desde el viento cruzado y los
 * flaps saliendo detrás de la velocidad que caía hasta los de aterrizar:
 * «stall, stall» siete veces y a 49 m del terreno.
 *
 * Un piloto hace lo contrario: primero vuela el avión. Por debajo de la de
 * maniobra de lo que lleva baja el morro y mete gas, y la altura viene
 * después. Y configura el avión donde se lo pide el circuito, no detrás de la
 * velocidad.
 *
 * Sin nada de fuera: el banco lo copia a la página como texto.
 */

/**
 * **Si hay que ir a por la velocidad antes que a por la altura**: por debajo
 * de la de maniobra de lo que se lleva, menos la holgura con que se sacan los
 * flaps (`HOLGURA_AL_SACARLOS`), y hasta volver a ella entera.
 *
 * La holgura es la misma que la de sacar la muesca siguiente, para que las dos
 * reglas no se pisen: cinco nudos por debajo, si el tramo deja sacar más
 * flaps, salen; si no, se recupera con el morro y el gas. Y se sale a la de
 * maniobra entera, no a la que hizo entrar, para que una racha no lo meta y lo
 * saque cada segundo.
 *
 * @param {{
 *   indicada: number,     // la que se lleva, m/s
 *   maniobra: number,     // la de maniobra con los flaps de la palanca, indicada, m/s
 *   holgura: number,      // m/s por debajo de ella a los que se empieza
 *   recuperando: boolean, // si ya se estaba recuperando
 * }} p
 * @returns {boolean}
 */
export function recuperaLaVelocidad(p) {
  if (!(p.maniobra > 0)) return false;
  return p.indicada < (p.recuperando ? p.maniobra : p.maniobra - p.holgura);
}

/**
 * **Lo que pide el circuito en cada sitio**: si va el tren fuera y hasta qué
 * flaps se llega.
 *
 * Es el circuito visual del E-Jet: «1500ft 180kts, start turn», «Ab LDG
 * threshold TC, gear down, F3, 160kts», «20sec F5/Ffull, 140/130kts», «60sec
 * Start turn» y «Mid base Descend, set vAPP» (C. Regli, *Embraer EMB190 –
 * Summary*, 2025, p. 2-25: <http://www.flite.ch/Emb/Summary_E190.pdf>). Los
 * 180 nudos del viento cruzado son los de F2 en su tabla de configurar —F1
 * 210, F2 180, F3 y el tren 160— (p. 2-19). En la palanca de cuatro del juego:
 *
 * - **Hasta pasar el umbral por el través** —la subida, el viento cruzado y
 *   el principio del viento en cola—: tren dentro y la primera muesca como
 *   mucho, la de F1 y F2.
 * - **Por el través del umbral**: el tren y la segunda, la de F3.
 * - **Veinte segundos después, y en la base y la final**: las de aterrizar.
 *
 * El tren salía en cuanto se apuntaba a la esquina de allá —el viento
 * cruzado—, y el comentario de `configurar` ya decía «viento en cola».
 *
 * @param {{
 *   tramo: number,            // el vértice al que se va: 1 fin de la subida, 2 esquina de allá, 3 de acá, 4 entrada en final
 *   pasadoElUmbral: boolean,  // si ya se ha pasado por el través del umbral de aterrizar
 *   desdeElUmbral: number,    // s desde que se pasó, o 0
 *   enFinal: boolean,
 * }} p
 * @returns {{ tren: boolean, tope: 1 | 2 | 3 }} el tren y la muesca más baja que se puede pedir: 1 la primera, 2 la segunda, 3 las de aterrizar
 */
export function loQuePideElCircuito(p) {
  if (p.enFinal || p.tramo >= 4) return { tren: true, tope: 3 };
  if (p.tramo === 3 && p.pasadoElUmbral)
    return { tren: true, tope: p.desdeElUmbral >= LAS_DE_ATERRIZAR_TRAS_EL_UMBRAL ? 3 : 2 };
  return { tren: false, tope: 1 };
}

/** Cuánto después de pasar el umbral por el través salen las de aterrizar, s: «20sec F5/Ffull» (Regli, p. 2-25). */
export const LAS_DE_ATERRIZAR_TRAS_EL_UMBRAL = 20;
