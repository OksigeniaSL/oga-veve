/**
 * **El frío de la nevera**: el reloj del traslado urgente.
 *
 * La sangre viaja en una nevera, y el frío que lleva se acaba: es la urgencia
 * de verdad, la que hace que el vuelo tenga apuro. Pero ese apuro **no se gana
 * volando a lo loco**, y este reloj está hecho para que no empuje a nadie a
 * hacerlo:
 *
 * - **Se carga como el combustible.** La nevera sale con frío para el plan
 *   entero —el viaje, el tramo al alternativo, la maniobra y la reserva—, lo
 *   mismo que el avión sale con combustible para eso. Ver `tiempoDelPlan` en
 *   `flight/combustible.ts`. Una frustrada cuesta un cuarto de hora y un
 *   desvío, el tramo al alternativo: los dos caben dentro, porque para eso se
 *   planean. Lo que no cabe es quedarse parado en tierra una hora o dar
 *   vueltas sin ir a ninguna parte, y eso es justo lo que se quiere enseñar.
 * - **No cuenta hacia atrás.** Se ve como tres copos de nieve encima de la
 *   nevera que se van yendo de a uno, cada tercio del frío; en los peldaños
 *   con cifras, además, los minutos que quedan, sin segundos y sin cambiar de
 *   color. Ni rojo ni parpadeo ni música: el frío se va despacio, como se va
 *   de verdad.
 * - **Y quedarse sin frío no castiga.** La misión se cumple igual; la
 *   instructora lo cuenta con calma una vez —esa sangre vuelve al banco y
 *   sale otra— y se vuelve a intentar.
 *
 * Lógica pura, como `carga.ts`: no sabe del DOM ni del sonido.
 */

/** Los copos que se dibujan con la nevera llena de frío. */
export const COPOS = 3;

/** Lo que acaba de pasar con el frío, para quien lo cuente. */
export type LoQuePasaConElFrio = "copo" | "sinFrio";

export class FrioDeLaNevera {
  private pasado = 0;
  /** Si el reloj ya se paró: al entregar la sangre, no se calienta más. */
  private parado = false;

  /** `aguanta`: el frío que lleva al salir, en segundos. */
  constructor(readonly aguanta: number) {}

  /** Segundos de frío que le quedan. */
  get queda(): number {
    return Math.max(0, this.aguanta - this.pasado);
  }

  /**
   * **Cuántos copos se dibujan**: tres con la nevera recién cargada, y uno
   * menos cada tercio del frío. Con algo de frío queda al menos uno: el último
   * copo se va cuando de verdad no queda nada.
   */
  get copos(): number {
    if (this.aguanta <= 0) return 0;
    return Math.ceil((this.queda / this.aguanta) * COPOS);
  }

  /** Los minutos enteros que quedan, para los peldaños con cifras. */
  get minutos(): number {
    return Math.floor(this.queda / 60);
  }

  /** Para el reloj: la sangre ya está en tierra y en manos de la ambulancia. */
  parar(): void {
    this.parado = true;
  }

  /**
   * Pasa el tiempo del juego. Devuelve si se acaba de ir un copo, o el
   * último, o `null`. El tiempo es el del mundo —con el juego en pausa no
   * pasa—, y corre igual en tierra que en el aire: lo que se tarda en salir
   * también es tiempo del traslado.
   */
  paso(dt: number): LoQuePasaConElFrio | null {
    if (this.parado || !(dt > 0)) return null;
    const antes = this.copos;
    this.pasado += dt;
    const ahora = this.copos;
    if (ahora === antes) return null;
    return ahora === 0 ? "sinFrio" : "copo";
  }
}
