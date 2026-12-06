/**
 * **La mano de Ara contando las filas hasta la salida**, encima del respaldo
 * de verdad (#81).
 *
 * Asomada al pasillo, Ara toca el respaldo de cada fila de delante y dice el
 * número. Lo que se ve es su mano sobre lo alto de ese respaldo, en la esquina
 * del pasillo, y encima el número grande, en el mismo círculo de los dibujos
 * de la ventanita (`numero` en `dibujos-del-pasaje.ts`): un número, sin
 * palabra, que es lo que se entiende antes de saber leer. La mano es otra que
 * la que señala qué tocar (`MANO_QUE_SENALA` en `inicio.ts`): esa pide algo a
 * quien juega, y esta es la de Ara haciendo lo que pide la tripulación. Un
 * dibujo, un significado.
 *
 * El respaldo lo pone el mundo —`PasilloDePasaje.respaldos`— y el juego lleva
 * su punto a la pantalla en cada fotograma; esto solo lo pinta. Va debajo del
 * velo de los planos, que en un corte la tapa con todo lo demás del mundo.
 */

/** Dónde cae en la pantalla el respaldo que se toca, px, y lo grande que se ve la mano a esa distancia. */
export interface DondeSeToca {
  readonly x: number;
  readonly y: number;
  /** El ancho de la mano, px: más pequeña cuanto más lejos queda la fila. */
  readonly mano: number;
}

/**
 * **El ancho de la mano**, px: el de la fila de delante y el más pequeño, para
 * que la del fondo se siga viendo. El dibujo ocupa la mitad de su caja, así
 * que la mano que se ve mide la mitad: con 30 px de tope, de la segunda fila
 * en adelante quedaba en unos 15, un punto al fondo del pasillo que no se
 * reconocía como mano (06-12-2026, la foto del banco de la H173).
 */
export const MANO = { cerca: 96, lejos: 60 } as const;

/** El ancho de la mano para un respaldo a `metros` de los ojos: como se ve una mano de verdad, entre los dos topes. */
export function anchoDeLaMano(metros: number): number {
  return Math.max(MANO.lejos, Math.min(MANO.cerca, 72 / Math.max(metros, 0.1)));
}

/**
 * La mano derecha con la palma hacia abajo, vista desde detrás, apoyada en lo
 * alto del respaldo: el dorso abajo, los cuatro dedos hacia delante y el
 * pulgar a la izquierda. Su punto de apoyo, los nudillos sobre el borde del
 * respaldo, es el (0, 0) del dibujo.
 */
const MANO_SOBRE_EL_RESPALDO = `
  <g class="cuenta-de-filas__dorso">
    <rect x="-4" y="-2.4" width="12" height="4.8" rx="2.4" transform="translate(-9 8) rotate(-140)" />
    <rect x="-10.2" y="-12" width="4.8" height="15" rx="2.4" />
    <rect x="-5" y="-14.5" width="4.8" height="17" rx="2.4" />
    <rect x="0.2" y="-13.5" width="4.8" height="16" rx="2.4" />
    <rect x="5.4" y="-10.5" width="4.8" height="13" rx="2.4" />
    <rect x="-10.8" y="-1" width="21.6" height="17" rx="7" />
  </g>`;

export class CuentaDeFilas {
  private readonly raiz: HTMLElement | null;
  private numero = 0;
  private visible = false;

  constructor(raiz: HTMLElement | null = typeof document === "undefined" ? null : document.getElementById("cuenta-de-filas")) {
    this.raiz = raiz;
  }

  /** Pone la mano en `donde` con el número `n`, o la quita con `null`. */
  poner(donde: DondeSeToca | null, n: number): void {
    const r = this.raiz;
    if (!r) return;
    if (!donde || n < 1) {
      if (this.visible) r.hidden = true;
      this.visible = false;
      return;
    }
    if (n !== this.numero) {
      this.numero = n;
      // Se monta otra vez para que el toque y el número nuevo se animen desde el principio.
      r.innerHTML = `<span class="cuenta-de-filas__numero">${n}</span>
        <svg class="cuenta-de-filas__mano" viewBox="-24 -16 48 36" aria-hidden="true">${MANO_SOBRE_EL_RESPALDO}</svg>`;
    }
    r.style.transform = `translate(${donde.x.toFixed(1)}px, ${donde.y.toFixed(1)}px)`;
    r.style.setProperty("--mano", `${donde.mano.toFixed(1)}px`);
    if (!this.visible) r.hidden = false;
    this.visible = true;
  }

  /** El número que se ve ahora, o 0 sin mano. Para el banco. */
  get loQueSeVe(): number {
    return this.visible ? this.numero : 0;
  }
}
