/**
 * **Arrancado y parado detrás del de delante, la tarjeta no dice «andá».**
 *
 * La fase «arrancando» es motor en marcha y quieto, y su tarjeta es «Soltá el
 * freno y andá despacito». Se queda hasta que se echa a andar (`SE_QUEDAN` en
 * `vuelo.ts`). Pero el plan puede tenerte quieto: suelto del tractor, o recién
 * arrancado, con otro de tu fila parado delante en la calle, la raya se corta
 * antes de él y la velocidad que pide el plan es cero. En La Palma, con el
 * 787, fueron treinta segundos así (la traza de H114). Decirle «andá» a quien
 * tiene un avión delante de la nariz es enseñar lo contrario de lo que se
 * enseña, y quien tiene cuatro años lo hace.
 *
 * Ahí la tarjeta es la de rodar, «Seguí la raya verde», que es lo que dice la
 * fase de rodar cuando el de delante te para: la raya acaba antes que él, y el
 * dibujo dice que no hay por dónde. Cuando se abre, vuelve la de arrancar, con
 * su voz, que es la noticia. Al pararse, solo la tarjeta: estar quieto no es
 * un suceso que haya que contar.
 *
 * **Con dos segundos de margen** para cambiar, en los dos sentidos: el de
 * delante avanza a tirones y la raya se abre y se cierra con él, y una
 * tarjeta que parpadea no dice nada. Al entrar en la fase, sin margen: la
 * primera tarjeta ya es la que toca.
 */

/** Lo que mira, en cada paso. */
export interface LoQueVeAlArrancar {
  /** La fase del plan. */
  readonly fase: string;
  /** Si el tractor lleva la salida: entonces la tarjeta es la suya. Ver `elRemolqueLlevaLaSalida`. */
  readonly conElTractor: boolean;
  /** Si hay alguien en tu raya delante: `detrasDeQuien` del plan. */
  readonly detras: boolean;
  /** La velocidad que pide el plan, m/s. */
  readonly sugerida: number;
  /** Lo que se rueda, m/s. */
  readonly porElSuelo: number;
}

/** Lo que tiene que durar un cambio para darlo por bueno, s. */
export const MARGEN_PARA_CAMBIAR = 2;

/** Por debajo de esto, la velocidad que pide el plan es pararse, m/s; la misma que la paciencia de la cola del plan. */
const PIDE_PARAR = 0.5;

export class RetenidoAlArrancar {
  private si = false;
  private enLaFase = false;
  private distinto = 0;

  /** Si ahora mismo se está retenido: la tarjeta es la de rodar. */
  get retenido(): boolean {
    return this.si;
  }

  /**
   * Un paso. Devuelve `"parado"` o `"suelto"` si cambia en este paso, y
   * `null` si no. Al entrar en la fase no cambia nada: se mira sin margen y
   * la tarjeta de la fase ya sale bien (ver `retenido`).
   */
  paso(dt: number, v: LoQueVeAlArrancar): "parado" | "suelto" | null {
    if (v.fase !== "arrancando" || v.conElTractor) {
      this.si = false;
      this.enLaFase = false;
      this.distinto = 0;
      return null;
    }
    const ahora = v.detras && v.sugerida < PIDE_PARAR && Math.abs(v.porElSuelo) < PIDE_PARAR;
    if (!this.enLaFase) {
      this.enLaFase = true;
      this.si = ahora;
      this.distinto = 0;
      return null;
    }
    if (ahora === this.si) {
      this.distinto = 0;
      return null;
    }
    this.distinto += dt;
    if (this.distinto < MARGEN_PARA_CAMBIAR) return null;
    this.si = ahora;
    this.distinto = 0;
    return ahora ? "parado" : "suelto";
  }
}
