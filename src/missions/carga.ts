/**
 * **La carga frágil**: lo que se lleva, y cómo llega.
 *
 * Es el detalle que el issue #29 pone por delante de cualquier número: la
 * suavidad del vuelo se lee en el estado de lo que llevas, no en una
 * puntuación. Aquí no hay puntos. Hay una radio que llega entera, o con la
 * caja abollada, o rota; y eso lo decide lo que le pasa de verdad en el
 * vuelo, leído del propio modelo:
 *
 * - **la toma**: la velocidad vertical al tocar, `touchdownSinkRate`, la misma
 *   que ya decide el sonido de una toma dura y el temblor del mando;
 * - **los tirones**: el factor de carga, `loadFactor`, que es lo que nota
 *   cualquier cosa atada en la bodega cuando la turbulencia sacude o cuando se
 *   tira de la palanca.
 *
 * Nada de castigo (AGENTS.md): la misión se cumple igual con la radio rota.
 * Se ve la consecuencia y se vuelve a intentar. Y **una toma buena se nota
 * tanto como una dura**: no es solo que no pase nada, es que la carga lo
 * celebra.
 *
 * Lógica pura, como `runner.ts`: no sabe del DOM ni del sonido, y así se
 * prueba entera sin navegador.
 */

import type { FlightState } from "../flight/model";

/**
 * Qué se lleva: la radio de «La creciente» o la nevera con la sangre del
 * traslado urgente. El dibujo sale de aquí. La nevera es una cosa y se golpea
 * como una cosa; lo que va dentro no se dibuja nunca roto. Ver
 * `missions/nevera.ts`.
 */
export type QueSeLleva = "radio" | "nevera";

/**
 * **Cómo está**, en tres escalones que se distinguen de un vistazo: entera,
 * golpeada y rota. Tres y no una barra: una barra es una puntuación con otro
 * disfraz, y lo que se quiere es que se vea la cosa.
 */
export type EstadoDeLaCarga = "entera" | "golpeada" | "rota";

/**
 * **Lo que acaba de pasarle**, para quien lo cuente: el HUD lo dibuja y la
 * instructora lo explica. `suave` es la toma buena, que se celebra.
 */
export type LoQueLePasa = "suave" | "golpe" | "rota";

/*
 * ## Los umbrales, y de dónde salen
 *
 * **La toma.** El juego ya separa a 2,5 m/s la toma que suena a golpe de la
 * que no, y las misiones con suavidad piden 2. Las cifras de aquí van por
 * encima y por debajo de esas, con su motivo:
 *
 * - **Hasta 1 m/s, suave** (unos doscientos pies por minuto). Es la toma que
 *   un pasajero apenas nota; no hay norma que la defina, así que se eligió con
 *   criterio: la mitad de lo que piden las misiones con suavidad.
 * - **Por encima de 2 m/s, golpe**: lo mismo que ya piden esas misiones. Una
 *   toma que la misión de las lomas no daría por buena tampoco deja la caja
 *   igual.
 * - **Por encima de 3 m/s, rota**: diez pies por segundo, **la velocidad de
 *   descenso límite con la que se certifica el tren** de un avión de
 *   transporte (CS-25.473 de EASA; la CS-23.473 de las avionetas va de siete
 *   a diez según el peso) y la cifra a partir de la cual las compañías mandan
 *   revisar el avión por toma dura. Si el tren está hecho para aguantar justo
 *   eso, lo que va suelto detrás no sale igual.
 *
 * **Los tirones.** El factor de carga es 1 en vuelo recto; lo que sacude es
 * lo que se aparta de 1. Los partes de turbulencia la gradúan por ese
 * incremento de aceleración vertical: ligera por debajo de medio g, moderada
 * de medio g a uno, fuerte por encima. La moderada es la que «suelta lo que no
 * está atado» en la tabla de turbulencia del AIM de la FAA: eso es un golpe
 * para la carga. **Un viraje de cuarenta y cinco grados son 1,41 g**, así que
 * no cuenta: un viraje normal no rompe nada. Uno de sesenta son dos g, y ése
 * sí. Las cifras en g de la escala no están en el AIM, que la describe con
 * palabras; son las de uso común en meteorología aeronáutica, y aquí se
 * toman como criterio, no como norma.
 */

/** m/s de descenso al tocar: hasta aquí, la toma se celebra. */
export const TOMA_SUAVE = 1;
/** m/s: por encima, la carga se lleva un golpe. */
export const TOMA_FIRME = 2;
/** m/s: por encima, la carga se rompe. Diez pies por segundo. */
export const TOMA_DURA = 3.05;
/** g por encima o por debajo de 1: un tirón de turbulencia moderada. */
export const TIRON = 0.5;
/**
 * g: **por debajo de esto vuelve a contar el siguiente tirón.** Un tirón es
 * un suceso: dura lo que dura la sacudida, y vuelve cuando el avión se ha
 * asentado, no cuando pasa un rato. Sin esto, una ráfaga de medio segundo
 * contaba treinta golpes, uno por fotograma.
 */
export const ASENTADO = 0.2;
/** Golpes que aguanta antes de romperse. Con el tercero, rota. */
export const GOLPES_QUE_AGUANTA = 2;

export class CargaFragil {
  private golpes = 0;
  private rota = false;
  private suave = false;
  /** Si el tirón de ahora ya se contó: hasta asentarse no cuenta otro. */
  private enUnTiron = false;
  /** Si estuvo en el aire: la primera rueda que toca después es una toma. */
  private enElAire = false;

  constructor(readonly que: QueSeLleva) {}

  /** Cómo está ahora. */
  get estado(): EstadoDeLaCarga {
    if (this.rota) return "rota";
    return this.golpes > 0 ? "golpeada" : "entera";
  }

  /** Si la última toma fue suave: la carga lo celebra hasta el próximo golpe. */
  get celebra(): boolean {
    return this.suave && !this.rota;
  }

  /** Vuelve a como salió, para volver a intentarlo. */
  reiniciar(): void {
    this.golpes = 0;
    this.rota = false;
    this.suave = false;
    this.enUnTiron = false;
    this.enElAire = false;
  }

  /**
   * Un paso del vuelo. Devuelve lo que le acaba de pasar, o `null`.
   *
   * Lo de las ruedas va primero y lo del aire después, y **nunca los dos en el
   * mismo paso**: el golpe de la toma también mueve el factor de carga, y
   * contarlo dos veces sería castigar dos veces lo mismo.
   */
  paso(state: Pick<FlightState, "onGround" | "touchdownSinkRate" | "loadFactor" | "crashed">): LoQueLePasa | null {
    if (state.onGround) {
      const toca = this.enElAire;
      this.enElAire = false;
      this.enUnTiron = false;
      return toca ? this.alTocar(state.touchdownSinkRate) : null;
    }
    this.enElAire = true;
    const tiron = Math.abs(state.loadFactor - 1);
    if (this.enUnTiron) {
      if (tiron < ASENTADO) this.enUnTiron = false;
      return null;
    }
    if (tiron < TIRON) return null;
    this.enUnTiron = true;
    return this.golpe();
  }

  private alTocar(caida: number): LoQueLePasa | null {
    if (caida > TOMA_DURA) {
      if (this.rota) return null;
      this.rota = true;
      this.suave = false;
      return "rota";
    }
    if (caida > TOMA_FIRME) return this.golpe();
    if (caida <= TOMA_SUAVE && !this.rota) {
      this.suave = true;
      /*
       * La toma se celebra igual —la radio suena—, pero «llegó como nueva»
       * solo si llega como nueva: con un golpe de antes, la frase mentiría.
       */
      return this.golpes === 0 ? "suave" : null;
    }
    return null;
  }

  private golpe(): LoQueLePasa | null {
    if (this.rota) return null;
    this.suave = false;
    this.golpes++;
    if (this.golpes > GOLPES_QUE_AGUANTA) {
      this.rota = true;
      return "rota";
    }
    return "golpe";
  }
}
