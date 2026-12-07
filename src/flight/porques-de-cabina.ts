/**
 * **Dos porqués que el juego ya hace y no contaba**: la cabina estéril y los
 * nudos (#95).
 *
 * El juego cumple la cabina estéril —la comandante solo cuenta cosas en
 * crucero, y al empezar la bajada se calla, ver `momentos-de-crucero.ts`—, y
 * desde el peldaño de las cifras la ruta se mide en millas. Las dos cosas son
 * de verdad y las dos se veían sin que nadie dijera por qué. Aquí se decide
 * **cuándo** lo cuenta la instructora; qué dice está en el diccionario.
 *
 * - **`esteril`**: con pasaje, bajando hacia el destino y por debajo de diez
 *   mil pies. La comandante ya se calló al empezar la bajada; lo que dice la
 *   regla es que por debajo de diez mil pies, en la salida y en la llegada, en
 *   la cabina solo se habla del vuelo (14 CFR 121.542 y 135.100; en Paraguay,
 *   las «fases críticas de vuelo» de la DINAC R 91). En un salto que cruza
 *   por debajo de esa altura toca al empezar a bajar, y en un reactor, al
 *   pasarla. Se cuenta como una regla que cuida, sin regañar a nadie.
 * - **`nudos`**: la primera vez que hay millas o nudos a la vista en el aire
 *   y fuera de la cabina estéril. Medido de Los Rodeos a La Palma, se contaba
 *   a trescientos metros recién despegado, que es justo la fase de trabajo
 *   del otro porqué: la instructora no explica millas donde la comandante no
 *   cuenta curiosidades. Una milla náutica es un minuto de arco de meridiano, 1.852 m por
 *   definición, y un nudo es una milla por hora: con ella la carta y el reloj
 *   cuadran, porque los grados de la carta ya son millas.
 *
 * Cada porqué, **una vez por sesión**, como lo que el aire enseña por el
 * camino —ver `lecciones-del-aire.ts`—: la segunda vez ya se sabe, y repetirlo
 * en cada vuelo es un sermón. Y se da por contado cuando se cuenta: lo que
 * espera su hueco y deja de ser verdad, o no llega a sonar, vuelve a poder
 * tocar.
 *
 * Sin three.js ni audio, para comprobarlo sin navegador.
 */

import { canalesDe, laInstructoraLoExplica, type Peldano } from "./escalera";
import { DIEZ_MIL_PIES } from "./lo-que-se-ve";

/** Los dos porqués. */
export type Porque = "esteril" | "nudos";

/** Lo que hace falta saber del vuelo en cada paso. */
export interface LecturaDelPorque {
  readonly enTierra: boolean;
  /** Altitud, m sobre el mar. */
  readonly altitud: number;
  /** Altura sobre el campo, m. */
  readonly sobreElCampo: number;
  /** Si el avión lleva pasaje, y con él una comandante que habla por la megafonía. */
  readonly conPasaje: boolean;
  /** Si ya se empezó a bajar hacia el destino. Ver `bajandoAlDestino` en `audio/megafonia.ts`. */
  readonly bajandoAlDestino: boolean;
  /** Si hay millas o nudos a la vista: en el panel, en la flecha del destino o en la carta. */
  readonly unidadesDelAire: boolean;
  /** La cabina estéril de ahora. Ver `enFaseDeTrabajo` en `lo-que-se-ve.ts`. */
  readonly enFaseDeTrabajo: boolean;
}

/**
 * Por debajo de esto, sobre el campo, ya no se cuenta nada, m.
 *
 * Trescientos, unos mil pies: es donde empieza la final de un avión de línea,
 * y ahí la instructora habla de aterrizar. Lo de la cabina estéril contado en
 * la final pisaría justo lo que explica.
 */
export const YA_EN_LA_FINAL = 300;

/**
 * **En qué peldaños se cuenta cada porqué.**
 *
 * La cabina estéril, en los tres de abajo, que es donde la instructora
 * explica: también a quien no lee, porque lo que cuenta se oye —la comandante
 * se calla— y no hace falta un número para entenderlo. En el de cabina ya no
 * explica nadie.
 *
 * Los nudos, solo en el que da cifras y todavía explica: Taguato. Abajo no
 * hay millas ni nudos en pantalla, y en el de cabina los hay desde el primer
 * fotograma pero ya no explica nadie. Ver `laInstructoraLoExplica`.
 */
export function seCuentaEn(p: Porque, peldano: Peldano): boolean {
  if (!laInstructoraLoExplica(peldano)) return false;
  return p === "esteril" || canalesDe(peldano).cifra;
}

/**
 * **La clave de cada porqué en su peldaño.** La cabina estéril, con su cifra
 * —diez mil pies— desde el peldaño que lee números; abajo, sin ella.
 */
export function claveDelPorque(
  p: Porque,
  peldano: Peldano,
): "vuelo.porque.esteril" | "vuelo.porque.esterilConCifras" | "vuelo.porque.nudos" {
  if (p === "nudos") return "vuelo.porque.nudos";
  return canalesDe(peldano).cifra ? "vuelo.porque.esterilConCifras" : "vuelo.porque.esteril";
}

/**
 * **Si un porqué que ya tocaba sigue siendo verdad**, para contarlo un rato
 * después. Espera su hueco como las lecciones del aire —ver `Huecos` en
 * `audio/turnos.ts`—, y la cabina estéril contada en tierra, o las millas con
 * la pantalla ya sin ellas, no lo son.
 */
export function sigueValiendo(p: Porque, l: LecturaDelPorque): boolean {
  if (l.enTierra || l.sobreElCampo < YA_EN_LA_FINAL) return false;
  switch (p) {
    case "esteril":
      return l.conPasaje && l.bajandoAlDestino && l.altitud < DIEZ_MIL_PIES;
    case "nudos":
      return l.unidadesDelAire && !l.enFaseDeTrabajo;
  }
}

/**
 * Y cuánto se espera como mucho a que haya hueco, s: tres minutos, como las
 * lecciones del aire. Pasado eso ya no es contarlo cuando se ve; y si sigue
 * siendo verdad, vuelve a tocar.
 */
export const ESPERA_SU_HUECO = 180;

/**
 * **Cuándo toca cada porqué.** Pura: se le da el vuelo en cada paso y dice
 * qué porqué toca ahora, si toca alguno. Uno por paso.
 */
export class PorquesDeCabina {
  private readonly dichos = new Set<Porque>();

  /** Si este porqué ya se contó en esta sesión. */
  yaDicho(p: Porque): boolean {
    return this.dichos.has(p);
  }

  /**
   * **Un porqué que tocaba y no llegó a contarse**: se le pasó el momento
   * esperando su hueco, o no estaba grabado. Vuelve a poder tocar.
   */
  noSeConto(p: Porque): void {
    this.dichos.delete(p);
  }

  paso(l: LecturaDelPorque): Porque | null {
    if (sigueValiendo("esteril", l) && !this.dichos.has("esteril")) return this.decir("esteril");
    if (sigueValiendo("nudos", l) && !this.dichos.has("nudos")) return this.decir("nudos");
    return null;
  }

  private decir(p: Porque): Porque {
    this.dichos.add(p);
    return p;
  }
}
