/**
 * **Con qué radio empieza un vuelo** (H183): la dependencia con la que se
 * habla, la última sintonía y la radio de hablar, puestas donde está el avión
 * cuando empieza, y no donde acabó el vuelo de antes.
 *
 * El juego no ponía a cero todo lo que sabe de la radio. Al empezar otro
 * vuelo se quedaba la dependencia del anterior, y al poner el avión en otro
 * sitio, como hace el banco al arrancar la vuelta y el salto del vuelo largo,
 * no se ponía a cero nada: «tierra» antes del salto y «aproximación» después
 * se leía como un relevo, y sonaba «contact Tenerife Sur approach» sin que
 * nadie hubiera volado hasta allí. Y un vuelo que empieza en el aire salía con
 * la radio de la torre en la activa aunque estuviera a cuarenta millas, en la
 * frecuencia de la aproximación.
 *
 * ## Lo que se pone
 *
 * - **En la frecuencia del campo**, en tierra o en la zona de su torre: la
 *   radio de siempre al salir, la torre o el AFIS que rotula la carta en la
 *   activa y su aproximación en la reserva (`radioAlSalir`). Sin sintonía,
 *   que es la del campo.
 * - **Fuera de la zona**: lo que habrían dejado los relevos de la cadena,
 *   salida, ruta y aproximación, si se hubiera volado hasta ahí desde el campo
 *   de salida. Con los mismos pasos que el relevo de verdad —`alRelevo` y
 *   `relevoQueSobra`—, así que la radio enseña lo mismo que enseñaría el
 *   vuelo entero: a veinte millas de La Gomera viniendo de Los Rodeos, la
 *   127.700 de Tenerife Sur en la activa y la 124.800 de Tenerife Norte en
 *   la reserva. Donde el AIP no da cifra, como Canarias Approach en ruta, la
 *   radio se queda con la última que sí la tenía, como en el vuelo.
 *
 * Sin three.js ni DOM: se comprueba sin volar.
 */

import { seOyeElCampo, tmaDeRutaDe, type Dependencia } from "./dependencia";
import { alRelevo, radioAlSalir, type RadioDeHablar } from "./radio-de-hablar";
import {
  frecuenciaDelRelevo,
  loQueDiceElRelevo,
  relevoQueSobra,
  type Sintonia,
} from "./relevo-de-frecuencia";
import { frecuenciasDeLaCarta } from "../world/frecuencias-publicadas";

/** La radio de un vuelo que empieza: con quién se habla y lo puesto. */
export interface RadioAlEmpezar {
  /** La sintonía del último relevo; `null` en la frecuencia del campo. */
  readonly sintonizado: Sintonia | null;
  readonly radio: RadioDeHablar;
}

/** La radio en un campo: su torre o su AFIS, y su aproximación preparada. */
function enElCampo(oaci: string | null): RadioDeHablar {
  const torre = frecuenciasDeLaCarta(oaci)?.torre?.f.cifra ?? null;
  const salida = frecuenciaDelRelevo("salida", { salida: oaci, aqui: oaci })?.cifra ?? null;
  return radioAlSalir(torre, salida);
}

/**
 * **La radio al empezar en `donde`**, la dependencia de partida. `salida` es
 * el OACI del campo de salida del tramo y `aqui`, el del campo montado, como
 * en `frecuenciaDelRelevo`. Ver la cabecera.
 */
export function radioAlEmpezar(
  donde: Dependencia,
  campos: { readonly salida: string | null; readonly aqui: string | null },
): RadioAlEmpezar {
  if (seOyeElCampo(donde)) return { sintonizado: null, radio: enElCampo(campos.aqui) };
  const salida = campos.salida ?? campos.aqui;
  // La ruta de antes de la aproximación: la del TMA que cubre la ruta, o el control.
  const ruta: Dependencia = tmaDeRutaDe(campos.aqui ?? salida) ? "tma" : "control";
  const cadena: readonly Dependencia[] =
    donde === "salida" ? ["salida"] : donde === "aproximacion" ? ["salida", ruta, "aproximacion"] : ["salida", donde];
  let radio = enElCampo(salida);
  let sintonizado: Sintonia | null = null;
  for (const paso of cadena) {
    // La salida, con el campo de salida montado, como cuando se deja su zona.
    const aqui = paso === "salida" ? salida : campos.aqui;
    const nueva: Sintonia = {
      dice: loQueDiceElRelevo(paso, aqui),
      cifra: frecuenciaDelRelevo(paso, { salida, aqui })?.cifra ?? null,
    };
    if (relevoQueSobra(sintonizado, nueva)) continue;
    sintonizado = nueva;
    radio = alRelevo(radio, nueva.cifra);
  }
  return { sintonizado, radio };
}
