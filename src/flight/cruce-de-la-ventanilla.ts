/**
 * **La altitud que pone uno y comprueba el otro** (H232, #81): la
 * verificación cruzada como algo que hace quien vuela, no solo la tripulación
 * de cabina con sus puertas.
 *
 * ## Lo de verdad
 *
 * - Cuando el control da una altitud, quien vigila la puede poner en la
 *   ventanilla sin que se la pidan, pero la dice en voz alta, «such as,
 *   "HEADING 170 SET"», y quien vuela tiene que enterarse (FCTM del 737,
 *   edición de 2008, p. 1.44; con el automático puesto, en la misma página:
 *   «the PM may select new altitudes, but must ensure the PF is aware»).
 * - La ventanilla de altitud es un punto crítico: lo que pone uno lo confirma
 *   el otro por su cuenta (AC 120-71B, 5.2.2.5). Quien vuela lo mira en su
 *   instrumento y contesta (FCTM, p. 1.24).
 * - Quien ve que el otro hace algo distinto, se lo dice (AC 120-71B,
 *   5.2.2.2), y decírselo al comandante está bien visto (AC 120-51E, apéndice
 *   3, f y g). El porqué: comprobarse uno al otro puede ser la última barrera
 *   antes de un accidente (AC 120-51E, 16.a; AC 120-71B, 6.1).
 *
 * ## Cómo entra
 *
 * En el peldaño de cabina y en el avión de dos pilotos —los de procedimiento
 * leído, ver `llevaPrimerOficial`—, tras un escalón de la torre **la pone el
 * primer oficial** y la anuncia con la forma de la fuente: lo que se pone y
 * «set». «Altitude six thousand set» por debajo de la transición y «flight
 * level one one zero set» por encima, como «HEADING 170 SET». Quien juega la
 * comprueba **tocando la ventanilla**, que late con un aro suave hasta que se
 * toca. La palabra con que contesta quien vuela no es de todas las compañías
 * —la FAA nombra métodos de operador, como «Verbalize, Verify, and Monitor»
 * (AC 120-71B, 6.9.1.1), y ninguna fuente da un «checked» de todos—, así que
 * no se enseña ninguna: tocarla es la contestación. Si no se toca, no pasa
 * nada; el aro se apaga con el escalón siguiente o al empezar a bajar.
 *
 * Y si quien juega gira la ventanilla a otra altitud y la deja ahí, el primer
 * oficial le dice la autorizada: «we are cleared to flight level one one
 * zero». Una vez por autorización: lo rearma la siguiente, no un reloj. No
 * toca nada, que la ventanilla es de quien vuela y el avión va adonde diga.
 *
 * Abajo la pone la instructora, como hasta ahora. En Taguató, el peldaño de
 * las cifras, cuenta además con calma el porqué y pide tocarla, hasta que se
 * sabe: hasta que quien juega la ha comprobado tocándola `YA_SE_SABE` veces.
 * En Guyrami y Tukã no, que ahí la ventanilla no se lee por su cifra y
 * comprobar es comparar dos números.
 *
 * Sin three.js ni DOM: se comprueba sin volar.
 */

import type { AircraftConfig } from "./aircraft";
import { canalesDe, laInstructoraLoExplica, type Peldano } from "./escalera";
import { llevaPrimerOficial } from "./el-primer-oficial";
import { MILES_EN_PIES } from "./autorizacion-de-altitud";

/** Quién pone en la ventanilla la altitud que da la torre. */
export type QuienLaPone = "instructora" | "primerOficial" | "quienVuela";

/**
 * **Quién pone la ventanilla** en este peldaño y en este avión: abajo la
 * instructora; arriba el primer oficial si lo hay, y si no, quien vuela.
 */
export function quienPoneLaVentanilla(
  peldano: Peldano,
  avion: Pick<AircraftConfig, "cantosDeLaCarrera">,
): QuienLaPone {
  if (laInstructoraLoExplica(peldano)) return "instructora";
  return llevaPrimerOficial(avion) ? "primerOficial" : "quienVuela";
}

/**
 * **Si se pide comprobarla**: lo que pone el primer oficial, siempre; lo que
 * pone la instructora, solo donde la ventanilla se lee por su cifra. Lo que
 * pone quien vuela no lo comprueba nadie: no hay otro.
 */
export function seComprueba(peldano: Peldano, quien: QuienLaPone): boolean {
  if (quien === "primerOficial") return true;
  return quien === "instructora" && canalesDe(peldano).cifra;
}

/** La receta del anuncio, en la voz «cabina»: `["{altura}", "cabina.solo.set"]`. */
export const ANUNCIO_DE_LA_ALTITUD = "cabina.altitudSet";
/** Y la del recordatorio: `["cabina.solo.weAreClearedTo", "{altura}"]`. */
export const RECORDATORIO_DE_LA_ALTITUD = "cabina.clearedTo";
/** Lo que dice el primer oficial de la ventanilla, para la prueba de la cabina. */
export const LO_QUE_DICE_DE_LA_VENTANILLA = [ANUNCIO_DE_LA_ALTITUD, RECORDATORIO_DE_LA_ALTITUD] as const;

/** Las cifras como se dicen en una cabina. «Niner», no «nine». */
const CIFRA = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "niner"];

/**
 * **Las piezas con que se rellena la altitud**, en la voz «cabina»: la palabra,
 * los millares y las cifras del nivel. Cada una lleva también su receta propia,
 * como las letras y las cifras de la comandante, porque el horno pide que toda
 * pieza grabada entre en alguna receta; quien las pide es el relleno de
 * `laAltitud`, no una clave suelta.
 */
export const PIEZAS_DE_LA_ALTITUD: readonly string[] = [
  "altura.altitude",
  "altura.nivel",
  ...MILES_EN_PIES.map((m) => `altura.miles.${m}`),
  ...CIFRA.map((_, i) => `cifra.${i}`),
];

/** Lo que dice el primer oficial: el texto y el relleno de su receta. */
export interface DichoDelPrimerOficial {
  readonly dicho: string;
  readonly relleno: Readonly<Record<string, string>>;
}

/**
 * La altitud como la dice el primer oficial: nivel cifra a cifra por encima
 * de la transición, millares por debajo. `null` si no se puede montar con lo
 * grabado, los mismos millares que la torre: un número que no puede sonar a
 * su altura no se dice.
 */
function laAltitud(
  pies: number,
  transicion: number,
): { readonly nivel: boolean; readonly dicho: string; readonly piezas: string } | null {
  if (pies > transicion) {
    const nivel = Math.round(pies / 100);
    if (nivel < 10 || nivel > 999) return null;
    const cifras = String(nivel).padStart(3, "0").split("").map(Number);
    return {
      nivel: true,
      dicho: `flight level ${cifras.map((c) => CIFRA[c]).join(" ")}`,
      piezas: ["altura.nivel", ...cifras.map((c) => `cifra.${c}`)].join(" "),
    };
  }
  const miles = pies / 1000;
  if (!Number.isInteger(miles) || !(MILES_EN_PIES as readonly number[]).includes(miles)) return null;
  return { nivel: false, dicho: `${CIFRA[miles]} thousand`, piezas: `altura.miles.${miles}` };
}

/**
 * **El anuncio**: «altitude six thousand set», «flight level one one zero
 * set». La palabra de lo que se pone, el valor y «set», como el «HEADING 170
 * SET» del FCTM; el nivel ya lleva su palabra.
 */
export function anuncioDeLaAltitud(pies: number, transicion: number): DichoDelPrimerOficial | null {
  const a = laAltitud(pies, transicion);
  if (!a) return null;
  return a.nivel
    ? { dicho: `${a.dicho} set`, relleno: { altura: a.piezas } }
    : { dicho: `altitude ${a.dicho} set`, relleno: { altura: `altura.altitude ${a.piezas}` } };
}

/** **El recordatorio**: «we are cleared to six thousand», «… to flight level one one zero». */
export function recordatorioDeLaAltitud(pies: number, transicion: number): DichoDelPrimerOficial | null {
  const a = laAltitud(pies, transicion);
  if (!a) return null;
  return { dicho: `we are cleared to ${a.dicho}`, relleno: { altura: a.piezas } };
}

/**
 * **Cuántas veces comprobada se da por sabida**: dos. Una puede ser tocarla
 * por tocar; dos, en dos escalones distintos, ya es saber que se mira.
 */
export const YA_SE_SABE = 2;

/**
 * **Cuánto tiene que estar quieta la rueda** para que lo girado se dé por
 * puesto, s. No rearma nada: es esperar a que la mano acabe, que una rueda se
 * gira de diente en diente y a medio camino siempre marca otra cosa.
 */
export const MANO_QUIETA = 2;

/** Lo que pasa en un paso de la ventanilla. */
export interface PasoDelCruce {
  /** Lo que marca ahora, pies, o `null`. */
  readonly ventanilla: number | null;
  /** Segundos desde que la mano tocó la rueda por última vez. */
  readonly desdeLaMano: number;
}

/**
 * **La ventanilla que pone uno y comprueba el otro**, una autorización cada
 * vez. No habla ni dibuja: dice si late, si toca recordar y si toca explicar.
 */
export class CruceDeLaVentanilla {
  /** La altitud que puso el otro, pies, o `null` si ahora no hay ninguna. */
  private puesta: number | null = null;
  private quien: QuienLaPone | null = null;
  private porComprobar = false;
  /** Si quien juega giró la rueda después de que el otro la pusiera. */
  private giradaDespues = false;
  private recordada = false;
  /** Las veces que quien juega la comprobó tocándola, en toda la sesión. */
  private comprobadas = 0;
  private explicadaEnEsteVuelo = false;

  /**
   * **El otro pone la altitud autorizada.** Se comprueba si `comprobar`, y
   * desde aquí cuenta lo que gire quien juega.
   */
  poner(pies: number, quien: QuienLaPone, comprobar: boolean): void {
    this.puesta = pies;
    this.quien = quien;
    this.porComprobar = comprobar;
    this.giradaDespues = false;
    this.recordada = false;
  }

  /** La que puso el otro, pies, o `null`. */
  get autorizada(): number | null {
    return this.puesta;
  }

  /** Si la ventanilla late esperando que la toquen. */
  get pendiente(): boolean {
    return this.porComprobar;
  }

  /** Las veces que se comprobó tocándola. */
  get vecesComprobada(): number {
    return this.comprobadas;
  }

  /**
   * **Quien juega toca la ventanilla**: la comprueba. Devuelve si había algo
   * que comprobar; tocarla otra vez no cuenta dos.
   */
  tocar(): boolean {
    if (!this.porComprobar) return false;
    this.porComprobar = false;
    this.comprobadas++;
    return true;
  }

  /**
   * **Quien juega gira la rueda.** La está mirando, así que el aro se apaga;
   * y si la deja en otra altitud, el primer oficial se lo dice. Ver `paso`.
   */
  girar(): void {
    if (this.puesta === null) return;
    this.porComprobar = false;
    this.giradaDespues = true;
  }

  /**
   * **Un paso**: la altitud autorizada que recuerda el primer oficial, pies,
   * o `null`. Solo lo que puso él, solo si quien juega la giró y la dejó
   * quieta en otra, y una vez por autorización.
   */
  paso(l: PasoDelCruce): number | null {
    if (this.puesta === null || this.quien !== "primerOficial") return null;
    if (!this.giradaDespues || this.recordada || l.ventanilla === null) return null;
    if (l.desdeLaMano < MANO_QUIETA) return null;
    // La dejó en la buena: lo girado ya no es otra altitud.
    if (l.ventanilla === this.puesta) {
      this.giradaDespues = false;
      return null;
    }
    this.recordada = true;
    return this.puesta;
  }

  /**
   * **Si la instructora cuenta el porqué en este escalón**: una vez por vuelo,
   * y hasta que se sabe. No lo da por contado: ver `contada`.
   */
  get tocaExplicar(): boolean {
    return !this.explicadaEnEsteVuelo && this.comprobadas < YA_SE_SABE;
  }

  /** Que se contó: hasta el vuelo siguiente, no se cuenta otra vez. */
  contada(): void {
    this.explicadaEnEsteVuelo = true;
  }

  /**
   * **Se acabó lo de esta autorización**: empieza la bajada, que pone la
   * ventanilla sola. El aro se apaga y no se recuerda nada.
   */
  olvidar(): void {
    this.puesta = null;
    this.quien = null;
    this.porComprobar = false;
    this.giradaDespues = false;
    this.recordada = false;
  }

  /** Vuelo nuevo: lo de la autorización, fuera; lo que se sabe, se sigue sabiendo. */
  nuevoVuelo(): void {
    this.olvidar();
    this.explicadaEnEsteVuelo = false;
  }
}
