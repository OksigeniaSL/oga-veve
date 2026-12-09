/**
 * **Empeñarse en llegar, y lo que lo cura: decidirlo antes** (H219, #95).
 *
 * De los descuidos con nombre, el que la frustrada cura. La FAA lo llama
 * *get-there-itis*: «una fijación con el destino de partida, junto con no
 * hacer caso de ninguna alternativa» (PHAK, FAA-H-8083-25C, p. 2-22). La NASA
 * lo estudió en 19 accidentes de línea como *plan continuation bias*, la
 * tendencia a seguir con el plan aunque lo que pasa pida otro, y lo encontró
 * en al menos nueve; y da el porqué: se arriesga algo grave y muy improbable
 * para no pagar lo seguro y pequeño, el rato y el gasto de una frustrada
 * (Berman y Dismukes, «Pressing the Approach», AviationSafetyWorld, diciembre
 * de 2006, pp. 28-33; American 1420 en Little Rock, NTSB AAR-01/02).
 *
 * Lo que lo evita no es fuerza de voluntad a los doscientos pies, sino haberlo
 * decidido en frío: decir antes de empezar a bajar cuál es la amenaza, cómo se
 * va a notar y qué se hará entonces —el mismo artículo, p. 33—, y al llegar
 * ahí, hacer lo dicho: «when faced with a pre-briefed scenario, respond with
 * the previously briefed set of actions» (FAA, AC 91-79B, 3.12.3).
 *
 * En el juego la situación ya existía: cada campo tiene su tiempo, la capa de
 * nubes cae sobre cada uno a la altura que le toca por su cota, y si queda por
 * debajo de los mínimos, a los mínimos no hay pista y se propone irse al aire
 * (`seVeLaPista`, `la-aproximacion.ts`). También el alternativo, con el
 * combustible para llegar a él cargado en tierra (`alterno.ts`,
 * `cargaParaElPlan`). Lo que faltaba era **lo de antes**: nada decía el punto
 * de dejarlo mientras había calma, y después de irse al aire nada llevaba al
 * alternativo hasta que lo pedía la reserva.
 *
 * Así que, llegando a un destino que hoy está por debajo de los mínimos, una
 * vez por campo y vuelo y en el punto del ATIS, que es donde se prepara la
 * llegada:
 *
 * - **la tarjeta del plan**, en los cuatro peldaños: la nube por encima de la
 *   raya de los mínimos y la flecha que sube; la palabra en el segundo y los
 *   mínimos con el alternativo en el tercero y el cuarto;
 * - **la instructora lo cuenta una vez y con calma** en los tres de abajo;
 * - y en el de cabina no habla nadie más.
 *
 * Y si después se va al aire en ese campo sin pista a la vista, se hace lo
 * decidido: la frustrada se felicita diciéndolo y la flecha pasa al
 * alternativo. Quien sigue bajando no recibe nada nuevo: a los mínimos se le
 * propone irse, como siempre, y abajo está la nube.
 *
 * Sin three.js y sin el juego: una cuenta y un recuerdo, para comprobarlos.
 */

import { seVeLaPista } from "./minimos";
import { SE_DICE_DESDE } from "./la-otra-cabecera";
import { PARTE_DEL_CAMINO, SE_CUENTA_DESDE } from "./la-pista-de-hoy";

/**
 * Por debajo de cuántos metros del campo ya no se cuenta: los diez kilómetros
 * en los que la torre empieza a hablar de la pista en uso. Más cerca ya se
 * está llegando, y decidir con prisa es justo lo que esto quiere evitar.
 */
export const YA_NO_SE_CUENTA = SE_DICE_DESDE;

/** Lo que se mira en cada paso. */
export interface LlegandoConTecho {
  /** El campo al que se va, o `null` si el vuelo no va a otro. */
  readonly campo: string | null;
  /** De qué campo salió el vuelo. */
  readonly salida: string;
  /**
   * La base de la capa de hoy sobre ese campo, m; `null` si no hay capa. Es
   * la misma que mira la aproximación a los mínimos: ver `Game.techoSobre`.
   */
  readonly techo: number | null;
  /** Su alternativo, o `null` si no lo hay. Ver `elAlterno`. */
  readonly alterno: string | null;
  /** Metros que faltan hasta el campo. */
  readonly falta: number;
  /** Metros del camino entero, de campo a campo. */
  readonly camino: number;
  readonly enTierra: boolean;
}

/** El plan dicho: a qué campo se iba y a cuál se va si no se ve la pista. */
export interface PlanDecidido {
  readonly campo: string;
  readonly alterno: string;
}

/**
 * **Cuándo se dice el plan, y si luego se cumplió.**
 *
 * Se dice una vez por campo y vuelo, entre el punto del ATIS y los diez
 * kilómetros, y solo si el campo está hoy por debajo de los mínimos y tiene
 * alternativo: sin otro sitio al que ir no hay plan B que decidir. No se dice
 * al volver al campo de salida, que es la vuelta al campo y no un destino.
 *
 * Un campo abierto no se apunta como contado: si el parte cambia mientras
 * todavía hay tiempo, se dice entonces.
 */
export class DecididoAntes {
  private readonly contados = new Set<string>();
  private readonly decididos = new Map<string, string>();

  paso(a: LlegandoConTecho): PlanDecidido | null {
    if (a.enTierra || !a.campo || a.campo === a.salida) return null;
    if (!a.alterno || a.alterno === a.campo) return null;
    if (this.contados.has(a.campo)) return null;
    if (a.falta > Math.min(SE_CUENTA_DESDE, a.camino * PARTE_DEL_CAMINO)) return null;
    if (a.falta <= YA_NO_SE_CUENTA) {
      this.contados.add(a.campo);
      return null;
    }
    if (seVeLaPista(a.techo)) return null;
    this.contados.add(a.campo);
    this.decididos.set(a.campo, a.alterno);
    return { campo: a.campo, alterno: a.alterno };
  }

  /**
   * **Al irse al aire en `campo`**: si allí se había decidido el plan y la
   * pista sigue sin verse, el alternativo al que se va ahora; si no, `null`.
   *
   * Una vez por campo: cumplido el plan, el vuelo ya va a otro sitio.
   */
  alIrseAlAire(campo: string, techo: number | null): string | null {
    const alterno = this.decididos.get(campo);
    if (!alterno || seVeLaPista(techo)) return null;
    this.decididos.delete(campo);
    return alterno;
  }

  /** Otro vuelo. */
  reiniciar(): void {
    this.contados.clear();
    this.decididos.clear();
  }
}
