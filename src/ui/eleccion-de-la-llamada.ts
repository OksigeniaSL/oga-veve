/**
 * **La tarjeta de elegir qué se dice por la radio** en un campo sin nadie en
 * ella, en el peldaño alto (H230, #177).
 *
 * Tres botones, uno por frase, y cada uno con **el dibujo de su momento** —el
 * mismo de su tarjeta de siempre: el eje, el viento en cola, la base, la senda,
 * la salida—, para que se pueda elegir mirando dónde está el avión y no
 * leyendo. Debajo del dibujo, la frase en inglés, que es como se dice por
 * radio (regla 3 de AGENTS.md), y en pequeño su glosa.
 *
 * Al elegir, la buena se pone en verde y la elegida, si no era, se queda con
 * su borde: se ve cuál era y se sigue, sin rojo ni castigo. Se quita sola al
 * rato, o cuando llega el momento siguiente.
 *
 * Es DOM y CSS, como el resto del HUD. Ver `flight/autoinformacion.ts` y
 * `Game.ofrecerLaLlamada`.
 */

import type { PosicionCantada } from "../flight/autoinformacion";
import { ponerLasMedidas } from "./medidas-del-hud";

/** Una de las frases que se ofrecen. */
export interface OpcionDeLlamada {
  readonly posicion: PosicionCantada;
  /** El dibujo, un `<svg>` entero. Ver `DIBUJOS` en `senal.ts`. */
  readonly dibujo: string;
  /** La frase como se dice: «downwind runway 13». */
  readonly frase: string;
  /** Su glosa, en el idioma de quien juega: «viento en cola». */
  readonly glosa: string;
}

/** Lo que se queda a la vista la respuesta, ms, antes de quitarse. */
const SE_VE_LA_RESPUESTA_MS = 4000;

export class EleccionDeLaLlamada {
  private caja: HTMLElement | null = null;
  private quitarLuego = 0;

  constructor(private readonly raiz: HTMLElement) {}

  /** Si está a la vista y esperando que se elija. */
  get esperando(): boolean {
    return !!this.caja && !this.caja.classList.contains("llamada--respondida");
  }

  mostrar(opciones: readonly OpcionDeLlamada[], titulo: string, alElegir: (p: PosicionCantada) => void): void {
    this.quitar();
    const caja = document.createElement("div");
    caja.className = "llamada";
    caja.setAttribute("role", "group");
    caja.setAttribute("aria-label", titulo);
    caja.dataset.hud = "llamada";
    for (const o of opciones) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "llamada__opcion";
      b.dataset.posicion = o.posicion;
      b.innerHTML = `<span class="llamada__dibujo" aria-hidden="true">${o.dibujo}</span>`;
      const frase = document.createElement("span");
      frase.className = "llamada__frase";
      frase.textContent = o.frase;
      const glosa = document.createElement("span");
      glosa.className = "llamada__glosa";
      glosa.textContent = o.glosa;
      b.append(frase, glosa);
      /*
       * Con `pointerdown`, como el tirador del cuadro: en una tableta el dedo
       * que resbala un píxel no da `click`. Ver el constructor de `Hud`.
       */
      b.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (caja.classList.contains("llamada--respondida")) return;
        alElegir(o.posicion);
      });
      caja.append(b);
    }
    this.raiz.append(caja);
    // Se coloca debajo de la barra con `--arriba-alto`, que el HUD escribe en quien la lee y ella no estaba.
    ponerLasMedidas(this.raiz, caja);
    this.caja = caja;
  }

  /** La respuesta: la buena en verde y la elegida marcada; se quita sola. */
  marcar(toca: PosicionCantada, elegida: PosicionCantada): void {
    const caja = this.caja;
    if (!caja) return;
    caja.classList.add("llamada--respondida");
    for (const b of caja.querySelectorAll<HTMLElement>(".llamada__opcion")) {
      b.classList.toggle("llamada__opcion--buena", b.dataset.posicion === toca);
      b.classList.toggle("llamada__opcion--elegida", b.dataset.posicion === elegida && elegida !== toca);
    }
    window.clearTimeout(this.quitarLuego);
    this.quitarLuego = window.setTimeout(() => this.quitar(), SE_VE_LA_RESPUESTA_MS);
  }

  quitar(): void {
    window.clearTimeout(this.quitarLuego);
    this.quitarLuego = 0;
    this.caja?.remove();
    this.caja = null;
  }
}
