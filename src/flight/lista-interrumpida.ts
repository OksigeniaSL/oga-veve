/**
 * **La lista interrumpida, y cómo se retoma** (#95, «los descuidos que le
 * pasan a cualquiera»).
 *
 * La lista de antes de despegar se lee en el punto de espera, y ahí no se está
 * solo: la torre habla —contigo o con otro avión de la frecuencia—, y en el
 * avión con tripulación de cabina, la tripulación llama a la cabina de mando
 * para decir que la cabina está asegurada. Es lo que pasa de verdad, y es
 * también el descuido de manual: alguien habla a mitad de la lista, al acabar
 * se da por hecha o se sigue por la línea de después, y la que estaba a
 * medias se queda sin hacer. Así salió el MD-82 de Spanair de Barajas en 2008
 * con los flaps recogidos (CIAIAC, informe A-032/2008), y así cuenta un piloto
 * en un parte del ASRS que la llamada de la tripulación le cortó la lista de
 * antes de despegar y salió sin flaps (Loukopoulos, Dismukes y Barshi,
 * *AeroSafety World*, agosto de 2009, p. 18). Las fuentes y sus páginas, en el
 * ADR 0027, enmienda H206.
 *
 * Lo que se enseña es **cómo se retoma**, y lo dice la FAA: «If interrupted,
 * restart from the beginning» (AC 120-71B, 5.6.4). Al acabar la
 * interrupción la lista empieza otra vez desde arriba: lo hecho ya está —la
 * palanca está donde va—, y se para en la primera línea sin hacer, que sale
 * otra vez, marcada. No se regaña y no se castiga.
 *
 * - **Qué interrumpe**: otra voz que no es la de la lista —la torre, otro
 *   avión, la comandante por la megafonía, la tripulación— mientras una línea
 *   está pedida y sin hacer, parado en la espera. Y en el avión con
 *   tripulación de cabina, además, su llamada con la cabina asegurada, que en
 *   un avión de línea llega en cada salida y a la hora que llega, no a la que
 *   le viene bien a la lista. Ver `LLAMA_TRAS_PEDIRLA`.
 * - **Cómo se retoma**: cuando todo calla un respiro (`RESPIRO`), la lista
 *   vuelve a empezar y se para en lo primero que falte de lo ya pedido:
 *   `retoma`. Si no falta nada, no hay nada que retomar, y la lista sigue por
 *   donde le toque.
 * - **Se explica una vez por sesión**, en los peldaños donde la instructora
 *   explica; luego la lista se retoma sola, sin explicarlo. En el de cabina la
 *   lista es de quien vuela y no lo explica nadie.
 * - **Una interrupción por salida**: la primera. Retomar la lista detrás de
 *   cada llamada de la frecuencia sería repetir la misma línea en cada hueco.
 *
 * Pura: no habla ni dibuja. `Game` pone la llamada, la tarjeta y la voz.
 */

import { laInstructoraLoExplica, type Peldano } from "./escalera";

/** Las dos líneas de la lista de antes de despegar. Ver `flaps-de-despegue.ts`. */
export type LineaDeLaLista = "flaps" | "compensador";

/**
 * **Lo que calla todo antes de retomar**, s: un segundo y medio. Más que el
 * silencio de 0,8 s que la boca deja entre dos frases (`SILENCIO` en
 * `audio/boca.ts`): una torre que dice dos cosas seguidas no se corta en dos
 * interrupciones.
 */
export const RESPIRO = 1.5;

/**
 * **Lo que tarda la llamada de la tripulación**, desde que la lista calla con
 * una línea pedida y sin hacer, s: un segundo y medio. Llega cuando la
 * tripulación acaba de asegurar la cabina, que no sabe por qué línea va la
 * lista; aquí, en el primer hueco con una línea a medias, que es justo el
 * momento que enseña el descuido.
 */
export const LLAMA_TRAS_PEDIRLA = 1.5;

/**
 * **Lo que dura la interrupción de la llamada como poco**, s: tres, lo que se
 * tarda en coger el interfono y oír «cabina asegurada». Si su frase no suena
 * —sin grabar, en un navegador sin voces—, la tarjeta del interfono se ve
 * este rato y la lista espera lo mismo.
 */
export const DURA_LA_LLAMADA = 3;

/** Lo que mira la lista interrumpida en cada paso. */
export interface LecturaDeLaInterrupcion {
  readonly enTierra: boolean;
  /**
   * La línea pedida y sin hacer, parado en el punto de espera; `null` si no
   * hay ninguna o no se está ahí. Si hay dos, la primera: los flaps.
   */
  readonly pendiente: LineaDeLaLista | null;
  /**
   * Si habla alguien que no es la lista: la torre, otro avión, la comandante
   * o la tripulación. La instructora no cuenta, que es quien lee la lista.
   */
  readonly otraVoz: boolean;
  /** Si habla alguien, quien sea, o espera turno para hablar. */
  readonly hablando: boolean;
  /** Si el avión lleva tripulación de cabina. Ver `conTripulacion` en `audio/megafonia.ts`. */
  readonly conTripulacion: boolean;
  readonly peldano: Peldano;
  readonly dt: number;
}

/**
 * Lo que toca: `llama`, la tripulación llama a la cabina de mando; `retoma`,
 * la lista empieza otra vez y se para en `linea`, y la instructora lo explica
 * si `explica`.
 */
export type LoDeLaInterrupcion =
  | { readonly que: "llama" }
  | { readonly que: "retoma"; readonly linea: LineaDeLaLista; readonly explica: boolean };

/** Lo que pasó en esta salida, en orden. Para el banco y las pruebas. */
export type HechoDeLaInterrupcion =
  | "interrumpe"
  | "llama"
  | "retoma"
  | "retomaYExplica"
  | "sinNadaQueRetomar";

/**
 * **La lista de antes de despegar, interrumpida y retomada.** Una por salida:
 * se rearma al volar. La explicación, una por sesión.
 */
export class ListaInterrumpida {
  /** La línea que estaba a medias cuando llegó la interrupción. */
  private interrumpida: LineaDeLaLista | null = null;
  /** Si esta salida ya tuvo su interrupción. */
  private yaInterrumpida = false;
  private durante = 0;
  private callado = 0;
  private minimo = 0;
  /** Lo que lleva la lista callada con una línea a medias, s. */
  private silencio = 0;
  private explicada = false;
  /** Lo que pasó en esta salida. */
  readonly hechos: HechoDeLaInterrupcion[] = [];

  /** Una salida nueva: lo de la sesión —la explicación— se queda. */
  reiniciar(): void {
    this.interrumpida = null;
    this.yaInterrumpida = false;
    this.durante = 0;
    this.callado = 0;
    this.minimo = 0;
    this.silencio = 0;
    this.hechos.length = 0;
  }

  /**
   * Si la lista está esperando a que acabe una interrupción: mientras tanto
   * no se pide ni se pone nada, que es lo que hace quien la lee.
   */
  get enCurso(): boolean {
    return this.interrumpida !== null;
  }

  /**
   * **La explicación que tocaba y no sonó** —sin su grabación—: vuelve a
   * poder tocar en la próxima interrupción, como un porqué que no se contó.
   */
  noSeExplico(): void {
    this.explicada = false;
  }

  /** Si ya se explicó en esta sesión. */
  get yaExplicada(): boolean {
    return this.explicada;
  }

  paso(l: LecturaDeLaInterrupcion): LoDeLaInterrupcion | null {
    // En el aire, la salida se acabó: la próxima vuelve a poder interrumpirse.
    if (!l.enTierra) {
      if (this.yaInterrumpida || this.interrumpida) this.reiniciar();
      return null;
    }
    if (this.interrumpida) {
      this.durante += l.dt;
      this.callado = l.hablando ? 0 : this.callado + l.dt;
      if (this.durante < this.minimo || this.callado < RESPIRO) return null;
      this.interrumpida = null;
      /*
       * **Desde arriba**: lo primero que falte de lo ya pedido, que puede no
       * ser la línea que se estaba leyendo. Hecho todo mientras tanto, o ya
       * fuera de la espera, no hay nada que retomar.
       */
      const linea = l.pendiente;
      if (!linea) {
        this.hechos.push("sinNadaQueRetomar");
        return null;
      }
      const explica = !this.explicada && laInstructoraLoExplica(l.peldano);
      if (explica) this.explicada = true;
      this.hechos.push(explica ? "retomaYExplica" : "retoma");
      return { que: "retoma", linea, explica };
    }
    if (this.yaInterrumpida || !l.pendiente) {
      this.silencio = 0;
      return null;
    }
    if (l.otraVoz) {
      this.empezar(l.pendiente, 0);
      this.hechos.push("interrumpe");
      return null;
    }
    this.silencio = l.hablando ? 0 : this.silencio + l.dt;
    if (l.conTripulacion && this.silencio >= LLAMA_TRAS_PEDIRLA) {
      this.empezar(l.pendiente, DURA_LA_LLAMADA);
      this.hechos.push("llama");
      return { que: "llama" };
    }
    return null;
  }

  private empezar(linea: LineaDeLaLista, minimo: number): void {
    this.interrumpida = linea;
    this.yaInterrumpida = true;
    this.durante = 0;
    this.callado = 0;
    this.minimo = minimo;
    this.silencio = 0;
  }
}
