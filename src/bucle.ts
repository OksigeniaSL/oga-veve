/**
 * **El bucle del juego**: un fotograma por refresco de pantalla, se pare y
 * se arranque desde donde se pare y se arranque.
 *
 * Hasta la tanda 125 el bucle era el de three.js, `renderer.setAnimationLoop`,
 * y ese bucle pide el refresco siguiente **después** de llamar al fotograma.
 * Si el fotograma lo para desde dentro —el juego se congela al abrir él solo
 * la tarjeta del tiempo, un panel o la pausa—, `cancelAnimationFrame` cancela
 * el refresco que ya está corriendo, no el que se pide justo detrás: la
 * cadena sigue viva, llamando a un fotograma vacío. Al soltar el mundo,
 * `start` arranca otra cadena al lado, y desde ahí **cada fotograma se hace
 * dos veces por refresco**: el reloj del segundo da cero, así que el vuelo no
 * va más deprisa, pero todo cuesta el doble —el paso del juego, el dibujo, el
 * recorrido de la escena—, y una pausa más, el triple.
 *
 * Se vio con viento fuerte de través en Tenerife Norte (27030G45KT), donde
 * la tarjeta del tiempo sale sola en el puesto: con «salir igual», el puesto
 * a ×1 iba a 4,6 ms por cuadro frente a 2,5 con veinte nudos, con la misma
 * CPU —un bucle fijo de prueba tardaba lo mismo— y la misma escena; a ×4,
 * de 19 a 21 ms frente a 10. Y en crucero, cuando colocar el avión volvía a
 * abrir la tarjeta, una carga de cada dos se iba a 46–52 ms (H259). El perfil
 * de CPU no lo decía, porque el doble se repartía por igual entre todo; lo
 * dijo contar cuántas veces se llama la misma función en un mismo refresco
 * (`verificar-rendimiento.mjs`, «Y un solo bucle»).
 *
 * Aquí el refresco siguiente se pide después del fotograma, como en three.js,
 * pero **solo si se sigue queriendo** y no hay ya uno pedido: parar desde
 * dentro deja de pedirlo, y arrancar desde dentro lo deja para cuando acabe
 * el fotograma. Y si el fotograma revienta, no se pide otro, como antes: un
 * juego roto se queda quieto en vez de repetir el error en cada refresco.
 */
export class Bucle {
  /** El refresco pedido, si hay uno. */
  private pedido: number | null = null;
  /** Si se quiere que siga: lo que decide, al acabar un fotograma, si se pide otro. */
  private quiere = false;
  /** Si se está dentro del fotograma, que es cuando no se pide nada. */
  private dentro = false;

  constructor(
    private readonly fotograma: () => void,
    private readonly pedir: (cb: () => void) => number = (cb) => requestAnimationFrame(cb),
    private readonly cancelar: (id: number) => void = (id) => cancelAnimationFrame(id),
  ) {}

  /** Si está en marcha: con un refresco pedido o dentro de un fotograma que va a pedir otro. */
  get enMarcha(): boolean {
    return this.quiere;
  }

  /** Arranca el bucle; si ya andaba, no hace nada. */
  arrancar(): void {
    this.quiere = true;
    if (this.pedido === null && !this.dentro) this.pedido = this.pedir(this.uno);
  }

  /** Para el bucle, también desde dentro del fotograma. */
  parar(): void {
    this.quiere = false;
    if (this.pedido !== null) this.cancelar(this.pedido);
    this.pedido = null;
  }

  private readonly uno = (): void => {
    this.pedido = null;
    this.dentro = true;
    try {
      this.fotograma();
    } finally {
      this.dentro = false;
    }
    if (this.quiere && this.pedido === null) this.pedido = this.pedir(this.uno);
  };
}
