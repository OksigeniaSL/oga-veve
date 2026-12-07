/**
 * **La radio de hablar (COM), con su frecuencia puesta.**
 *
 * El juego ya decía cada relevo con la frecuencia de su AIP y quien vuela la
 * colacionaba (H174), pero ninguna radio del avión enseñaba qué frecuencia
 * estaba puesta: la nueva se leía solo en la tira. En cualquier cabina la
 * radio de hablar lleva dos ventanillas, la frecuencia activa, que es la que
 * se oye y por la que se habla, y la de reserva, donde se prepara la
 * siguiente; un botón las cambia. Es igual en la caja COM/NAV de una avioneta
 * (la COM a la izquierda, con su «STBY»), en la barra de arriba de la PFD de
 * un G1000 («134.000 118.000 COM1», FAA-H-8083-15B, figura 1-6) y en el panel
 * de radio del pedestal de un avión de línea (ACTIVE y STANDBY con el
 * conmutador de transferencia). Cambia el sitio y el nombre; el gesto no.
 *
 * ## Lo que hace el relevo
 *
 * Quien vuela pone la frecuencia nueva en la de reserva y aprieta el cambio:
 * la nueva pasa a activa y la de antes se queda en la reserva, que es por
 * donde se vuelve si nadie contesta. Lo hace sola al colacionar, porque el
 * relevo no se puede jugar sin leer la cifra. Ver `alRelevo`.
 *
 * ## Lo que hace tocar la carta
 *
 * Tocar una frecuencia de hablar en la carta la deja en la de reserva, que es
 * donde se prepara una frecuencia en una cabina: la activa sigue siendo la de
 * la dependencia con la que se habla, así que se la sigue oyendo, que es lo
 * que pasa de verdad con una frecuencia preparada y sin cambiar. Si es la del
 * relevo que viene, el relevo la encuentra puesta. Ver `alTocarLaCarta`.
 *
 * ## Lo que hace el botón de cambio
 *
 * Intercambia las dos, de un toque, como el *flip-flop* de la KX 155 o la
 * FLIP/FLOP de la GTR 225 (H192). Si la que queda activa no es la de quien
 * te lleva, no se le oye: ver `LoQueNoSeOye`.
 *
 * Sin three.js ni DOM: se comprueba sin volar.
 */

import { LA_TORRE_SE_DA_CUENTA } from "./fallo-de-radio";

/** Las dos ventanillas de la radio de hablar. */
export interface RadioDeHablar {
  /** La que se oye y por la que se habla, como la imprime su AIP: «118.700», «118.1». */
  readonly activa: string | null;
  /** La preparada, que el botón de cambio pasa a activa. */
  readonly reserva: string | null;
}

/** La radio apagada: sin nada puesto todavía. */
export const SIN_SINTONIZAR: RadioDeHablar = { activa: null, reserva: null };

/**
 * **La radio al empezar en un campo**: en la activa, la frecuencia que la
 * carta rotula junto al campo —su torre, o su AFIS—, que es con quien se
 * habla en tierra; en la reserva, la del relevo de salida, si su AIP la
 * publica, que es lo que se deja preparado antes de despegar.
 */
export function radioAlSalir(torre: string | null, salida: string | null): RadioDeHablar {
  return { activa: torre, reserva: salida ?? null };
}

/** El botón de cambio: la activa a la reserva y la reserva a la activa. */
export function cambiar(r: RadioDeHablar): RadioDeHablar {
  return { activa: r.reserva, reserva: r.activa };
}

/**
 * **El relevo, en la radio**: la frecuencia nueva en la de reserva y el
 * cambio. La de antes queda en la reserva. Sin cifra en el relevo no hay nada
 * que poner y la radio se queda como estaba: el juego no inventa la
 * frecuencia que su AIP no da. Con la nueva ya activa, tampoco cambia nada.
 */
export function alRelevo(r: RadioDeHablar, cifra: string | null): RadioDeHablar {
  if (!cifra || r.activa === cifra) return r;
  return cambiar({ activa: r.activa, reserva: cifra });
}

/** **Tocar una frecuencia de hablar en la carta**: a la reserva. Ver la cabecera. */
export function alTocarLaCarta(r: RadioDeHablar, cifra: string): RadioDeHablar {
  return { activa: r.activa, reserva: cifra };
}

/**
 * **La cifra de una frecuencia rotulada en la carta**, «TWR 118.700» da
 * «118.700», tal como va escrita, que es como la imprime su AIP y como la
 * enseña la radio. `null` si el rótulo no lleva una.
 */
export function cifraDelRotulo(rotulo: string): string | null {
  return /\b(1[1-3]\d\.\d{1,3})\b/.exec(rotulo)?.[1] ?? null;
}

/**
 * **Si en este peldaño se ve la radio de hablar**: desde Taguató, el que ya
 * da cifras en el cuadro y el primero en el que el relevo se dice con la de
 * su AIP. Abajo no hay cifra que enseñar: la instructora cuenta el relevo en
 * casa. Ver `relevoEnFraseologia` en `flight/relevo-de-frecuencia.ts`.
 */
export function seVeLaRadioDeHablar(instrumentos: string): boolean {
  return instrumentos === "numeric" || instrumentos === "full";
}

/**
 * **Si la activa está en otra** que la de la dependencia que te lleva (H192):
 * la que dejó el último relevo, o la del campo al empezar. Con el botón de
 * cambio apretado de más, la activa es la de antes, que quedó en la reserva
 * para volver por ella, y en esa no se oye a quien te habla ahora. Sin
 * dependencia con cifra no hay con qué comparar: nunca está en otra.
 */
export function enOtra(r: RadioDeHablar, deQuienTeLleva: string | null): boolean {
  return deQuienTeLleva !== null && r.activa !== deQuienTeLleva;
}

/**
 * **Lo que no se oye con la activa en otra** (H192), y lo que hace el control
 * cuando no contestás.
 *
 * Con la activa en otra frecuencia, lo que dice la dependencia que te lleva
 * no llega: ni su voz, ni tu colación, ni lo escrito en la tira. No se
 * castiga ni se rompe nada: el turno de pista y las autorizaciones siguen
 * como iban, y lo que tenía para vos espera aquí, en orden. **Al volver** con
 * el botón, se dice. Es lo que se enseña a quien vuela: si nadie contesta en
 * la nueva, se vuelve a la de antes (DINAC R10, vol. II, 5.2.2.7.1.1; SERA.14085
 * a)), que por eso quedó en la reserva.
 *
 * **Y con tope**, que es lo que hace el control de verdad: llama por las
 * frecuencias en que cree que escuchás y, si no contestás, pide a la
 * dependencia de la frecuencia que tenés puesta que te llame y te pase
 * (SERA.14087 a) 1); DINAC R10, vol. II, 5.2.2.7.2.1 a)). Cuánto espera lo
 * fija cada autoridad y no está publicado (5.2.2.7.2.2): es
 * `LA_TORRE_SE_DA_CUENTA`, el mismo que espera la torre sin radar para darse
 * cuenta de que no contestás en el fallo de radio, contado desde lo primero
 * que no oíste. Los permisos no se transmiten a ciegas (RD 1180/2018,
 * 10.5.2.2.7.2.2): se dicen al volver.
 *
 * Aquí solo la cola y el reloj, sin audio: quién se calla y quién llama lo
 * decide `Game`.
 */
export class LoQueNoSeOye {
  private readonly cola: (() => void)[] = [];
  /** El reloj de lo primero que no se oyó, o `null` sin nada guardado. */
  private desde: number | null = null;

  /** Se queda con algo que no se oyó, a la hora `reloj`, para decirlo al volver. */
  guardar(reloj: number, otraVez: () => void): void {
    if (this.desde === null) this.desde = reloj;
    this.cola.push(otraVez);
  }

  /** Cuántas cosas esperan. */
  get cuantas(): number {
    return this.cola.length;
  }

  /**
   * **Si el control ya te llama por la que tenés puesta**: con algo esperando
   * desde hace `LA_TORRE_SE_DA_CUENTA` segundos o más.
   */
  teLlamanPorLaPuesta(reloj: number): boolean {
    return this.desde !== null && reloj - this.desde >= LA_TORRE_SE_DA_CUENTA;
  }

  /** Lo guardado, en el orden en que no se oyó, y la cola vacía. */
  soltar(): (() => void)[] {
    this.desde = null;
    return this.cola.splice(0);
  }

  /** Otro vuelo: lo de antes ya no es de nadie. */
  vaciar(): void {
    this.soltar();
  }
}
