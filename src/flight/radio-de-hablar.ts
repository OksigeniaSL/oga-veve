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
 * Sin three.js ni DOM: se comprueba sin volar.
 */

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
