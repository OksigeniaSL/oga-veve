/**
 * **El transpondedor, con su código a la vista** (#83).
 *
 * Es lo que contesta al radar secundario con cuatro cifras, cada una del 0
 * al 7, y con la altitud de presión si va en «ALT» (el modo C). El juego ya
 * marcaba el 7600 del fallo de radio en una tarjeta y decía el 7700 en la
 * tira de la radio, pero ninguna caja del avión enseñaba qué código llevaba.
 * Aquí está el código de cada momento, y lo leen el cuadro plano y la cabina
 * en 3D del mismo sitio, `Game.elTranspondedor`.
 *
 * ## El código del vuelo, si nadie asigna otro
 *
 * - **En España**, el SERA.13005 b): sin instrucciones del control, el 2000 u
 *   otro que fije la autoridad; sin servicio de tránsito aéreo, el 7000. Y la
 *   autoridad lo fija en el AIP, ENR 1.6-6, 2.1: los vuelos controlados, el
 *   2000, y los no controlados, el 7000. Un campo con torre da vuelo
 *   controlado (en su zona de control el visual va con autorización); uno con
 *   AFIS o sin servicio, no.
 * - **En Paraguay**, el AIP, ENR 1.6-2, 2: todo avión que despega de un
 *   aeródromo paraguayo, visual o instrumental, lleva el 2000 hasta que le
 *   asignen otro. Es el código del R 10, volumen IV, 2.1.4.4, para quien no ha
 *   recibido instrucciones. Allí no hay 7000.
 * - **Un campo inventado** no tiene AIP: lleva el 2000 del Anexo 10, que es
 *   la norma de la OACI y la que copia la DINAC.
 *
 * En este juego ninguna dependencia asigna todavía un código discreto, así
 * que el del vuelo es siempre uno de estos. Ver el ADR 0014, enmienda H185.
 *
 * ## Los de emergencia
 *
 * El 7600, fallo de radio (SERA.13005 a) 2); AIP de Paraguay, ENR 1.6-3, 2.4),
 * ya lo marca `fallo-de-radio.ts`. El 7700, emergencia (SERA.13005 a) 1); AIP
 * de España, ENR 1.6-16, 4.1; AIP de Paraguay, ENR 1.6-3, 2.5), va con el
 * MAYDAY y con el PAN PAN. Las dos normas dicen que quien ya tiene un código
 * asignado lo conserva; aquí nadie lo tiene, así que se pone el 7700.
 *
 * **Se marca cifra a cifra**, como en la caja de verdad, que tiene una rueda
 * por cifra: del 2000 al 7600 pasa por el 7000 y el 7600. Y puesto, la
 * ventanilla cambia de color, ámbar y no rojo: es un procedimiento, no una
 * alarma (ver `esDeEmergencia`).
 *
 * Sin three.js ni DOM: se prueba en `transpondedor.test.ts`.
 */

import { CADA_CIFRA } from "./fallo-de-radio";

/** El de emergencia. */
export const CODIGO_DE_EMERGENCIA = "7700";
/** El de quien no ha recibido instrucciones del control. */
export const SIN_ASIGNAR = "2000";
/** El de quien vuela sin control en España: el de conspicuidad del SERA. */
export const SIN_CONTROL = "7000";

/** Lo que tarda cada rueda en marcarse, s: lo mismo que la tarjeta del 7600 de `fallo-de-radio.ts`. */
export const CADA_RUEDA = CADA_CIFRA;

/**
 * **El código del vuelo, si nadie asigna otro**: el país del campo de salida,
 * y si ese campo tiene control. Ver la cabecera.
 */
export function codigoDelVuelo(pais: "es" | "py" | "inventado", controlado: boolean): string {
  if (pais === "es" && !controlado) return SIN_CONTROL;
  return SIN_ASIGNAR;
}

/**
 * **El código mientras se marca**: del `antes` al `nuevo`, una rueda cada
 * `CADA_RUEDA`, de izquierda a derecha. A los cero segundos ya está girada la
 * primera, que es lo que se ve al empezar a marcar.
 */
export function codigoMarcando(antes: string, nuevo: string, segundos: number): string {
  if (!(segundos >= 0)) return antes;
  const cuantas = Math.min(nuevo.length, 1 + Math.floor(segundos / CADA_RUEDA));
  return nuevo.slice(0, cuantas) + antes.slice(cuantas);
}

/**
 * **Si es un código de emergencia**: los tres que el R 10, volumen IV,
 * 2.1.4.2, reserva y que la pantalla de tierra reconoce al instante (2.1.4.3).
 */
export function esDeEmergencia(codigo: string): boolean {
  return codigo === "7700" || codigo === "7600" || codigo === "7500";
}

/** El modo: «ALT» manda el código y la altitud; «STBY», en espera, nada. */
export type ModoDelTranspondedor = "ALT" | "STBY";

/** Lo que enseña la ventanilla. */
export interface Transpondedor {
  /** Las cuatro cifras de ahora, también a medio marcar. */
  readonly codigo: string;
  readonly modo: ModoDelTranspondedor;
  /** Si el código puesto es de emergencia: la ventanilla en ámbar. */
  readonly especial: boolean;
}

/**
 * **Un código especial que se pone encima del del vuelo**: cuál, desde
 * cuándo (en el reloj del juego) y sobre qué código se empezó a marcar.
 */
export interface CodigoPuesto {
  readonly codigo: string;
  readonly desde: number;
  readonly antes: string;
}

/**
 * **El transpondedor de ahora**: el del vuelo, o el especial puesto, marcado
 * hasta donde vaya. El ámbar sale en cuanto las ruedas dicen un código de
 * emergencia; antes, lo que se ve es el número que cambia.
 */
export function elTranspondedor(
  delVuelo: string,
  puesto: CodigoPuesto | null,
  ahora: number,
  modo: ModoDelTranspondedor,
): Transpondedor {
  const codigo = puesto ? codigoMarcando(puesto.antes, puesto.codigo, ahora - puesto.desde) : delVuelo;
  return { codigo, modo, especial: esDeEmergencia(codigo) };
}

/**
 * **El modo**: en «ALT» desde que despega, que es como vuela siempre
 * (SERA.13001 a) y SERA.13010 a)); en espera en tierra antes de despegar y
 * desde que la lista de después del aterrizaje lo pone en espera (ver
 * `flight/despues-de-aterrizar.ts`).
 */
export function modoDelTranspondedor(enElAire: boolean, haDespegado: boolean, listaHecha: boolean): ModoDelTranspondedor {
  if (enElAire) return "ALT";
  if (!haDespegado || listaHecha) return "STBY";
  return "ALT";
}

/**
 * **Si en este peldaño se ve el transpondedor**: desde Taguató, como la radio
 * de hablar, que es el peldaño que da cifras. Ver `seVeLaRadioDeHablar`.
 */
export function seVeElTranspondedor(instrumentos: string): boolean {
  return instrumentos === "numeric" || instrumentos === "full";
}
