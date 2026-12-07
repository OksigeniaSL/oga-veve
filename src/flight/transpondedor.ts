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
 * Mientras el control no dé otro, el del vuelo es uno de estos. Ver el ADR
 * 0014, enmienda H185.
 *
 * ## El que asigna el control (H186)
 *
 * A un vuelo de línea, con su plan instrumental, el control le da el código
 * en la autorización, detrás del límite: «…, cleared to La Palma, squawk four
 * five two one». Es el orden del SERA.8015 d) y de la DINAC R 11, 3.7.1.1:
 * indicativo, límite, ruta, nivel y lo demás, que es donde va el código; y la
 * frase, «SQUAWK (code)», la del RD 1180/2018, anexo V, 2.3.3, que copia el
 * Doc 4444. Quien vuela colaciona la autorización y el código, con el
 * distintivo al final (SERA.8015 e) 1) i) y iii); DINAC R 11, 3.7.3.1 a) y
 * c)), y lo marca rueda a rueda. Qué código:
 *
 * - **En Paraguay**, de la serie del AIP, ENR 1.6-2, 2.1: los domésticos del
 *   1400 al 1477 y del 1600 al 1677, los internacionales del 5400 al 5477 y
 *   del 7100 al 7177.
 * - **En España** el AIP no publica serie (ENR 1.6-6, 2.2: el plan europeo y
 *   la lista de Network Manager), así que va uno con la primera cifra del 3 al
 *   6, lejos de los bloques donde están todos los reservados: 0000, 1200,
 *   2000, 7000, 7500, 7600 y 7700. Un campo inventado, igual.
 *
 * Ninguno acaba en «00», que es lo que hace discreto un código, y sale siempre
 * el mismo para el mismo vuelo. Ver `codigoAsignado` y el ADR 0014, H186.
 *
 * ## Los de emergencia
 *
 * El 7600, fallo de radio (SERA.13005 a) 2); AIP de Paraguay, ENR 1.6-3, 2.4),
 * ya lo marca `fallo-de-radio.ts`. El 7700, emergencia (SERA.13005 a) 1); AIP
 * de España, ENR 1.6-16, 4.1; AIP de Paraguay, ENR 1.6-3, 2.5), va con el
 * MAYDAY y con el PAN PAN. Las dos normas dicen que quien ya tiene un código
 * asignado lo conserva, y el SERA deja poner el 7700 igual si se cree que es
 * lo mejor; los FCTM de Boeing lo ponen en sus procedimientos, y el juego
 * también. Al acabar el especial vuelve el del vuelo, el asignado si lo hay.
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
 * **El código del vuelo**: el que asignó el control, si lo hay; si no, el del
 * país del campo de salida y de si ese campo tiene control. Ver la cabecera.
 */
export function codigoDelVuelo(
  pais: "es" | "py" | "inventado",
  controlado: boolean,
  asignado: string | null = null,
): string {
  if (asignado !== null) return asignado;
  if (pais === "es" && !controlado) return SIN_CONTROL;
  return SIN_ASIGNAR;
}

/**
 * **Los que no se asignan a un vuelo**: los tres de emergencia y el 2000 del
 * R 10, volumen IV (2.1.4.2 y 2.1.4.4), el 0000 de su nota, el 7000 del
 * SERA.13005 b) 3) y el 1200, que es el visual de los Estados Unidos.
 */
export const RESERVADOS: ReadonlySet<string> = new Set(["0000", "1200", "2000", "7000", "7500", "7600", "7700"]);

/** Las series de donde asigna el control, en octal: de dónde a dónde, ambos dentro. */
const SERIES = {
  /** AIP de Paraguay, ENR 1.6-2, 2.1, vuelos domésticos. */
  domesticoPy: [
    [0o1400, 0o1477],
    [0o1600, 0o1677],
  ],
  /** La misma tabla, vuelos internacionales. */
  internacionalPy: [
    [0o5400, 0o5477],
    [0o7100, 0o7177],
  ],
  /** Sin serie publicada: del 3000 al 6777. Ver la cabecera. */
  sinSerie: [[0o3000, 0o6777]],
} as const;

/** Un número de 32 bits estable para un texto: FNV-1a. */
function huella(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/**
 * **El código que asigna el control a este vuelo**: de la serie del país, sin
 * los que acaban en «00» ni los reservados, y siempre el mismo para la misma
 * `semilla` (el indicativo y el tramo). `internacional`, si el destino es de
 * otro país.
 */
export function codigoAsignado(pais: "es" | "py" | "inventado", internacional: boolean, semilla: string): string {
  const series = pais === "py" ? (internacional ? SERIES.internacionalPy : SERIES.domesticoPy) : SERIES.sinSerie;
  const validos: string[] = [];
  for (const [de, a] of series)
    for (let n = de; n <= a; n++) {
      const codigo = n.toString(8).padStart(4, "0");
      if (!codigo.endsWith("00") && !RESERVADOS.has(codigo)) validos.push(codigo);
    }
  return validos[huella(semilla) % validos.length]!;
}

/** La pieza «squawk», con ese nombre en cada voz que la dice: va en un hueco. */
export const PIEZA_SQUAWK = "transpondedor.squawk";

/**
 * Y la receta de la colación, con la voz de quien vuela:
 * `["piloto.solo.clearedTo", "{destino}", "{squawk}", "{c1}"…"{c5}"]`.
 */
export const COLACION_DE_LA_AUTORIZACION = "piloto.colacionAutorizacion";

/** Las cifras de un código, como se dicen: del 0 al 7, que no hay más. */
const CIFRA = ["zero", "one", "two", "three", "four", "five", "six", "seven"];

/** El código como se escribe, como se dice y con qué piezas: «squawk four five two one». */
export interface SquawkEnRadio {
  readonly escrito: string;
  readonly dicho: string;
  readonly piezas: string;
}

/** **«Squawk» y el código cifra a cifra**, o `null` si no son cuatro cifras del 0 al 7. */
export function squawkEnRadio(codigo: string): SquawkEnRadio | null {
  if (!/^[0-7]{4}$/.test(codigo)) return null;
  const cifras = codigo.split("").map(Number);
  return {
    escrito: `squawk ${codigo}`,
    dicho: `squawk ${cifras.map((c) => CIFRA[c]).join(" ")}`,
    piezas: [PIEZA_SQUAWK, ...cifras.map((c) => `cifra.${c}`)].join(" "),
  };
}

/** La autorización con su código, y su colación. */
export interface AutorizacionConCodigo {
  readonly codigo: string;
  /** Lo que escribe la tira: «Zulu Papa…, cleared to La Palma, squawk 4521». */
  readonly texto: string;
  /** Lo que se oye. */
  readonly dicho: string;
  /** Las piezas del hueco `{squawk?}` de la receta de la torre. */
  readonly squawk: string;
  readonly colacion: {
    readonly texto: string;
    readonly dicho: string;
    readonly relleno: Readonly<Record<string, string>>;
  };
}

/**
 * **La autorización con su código y la colación de quien vuela.**
 * `autorizacion` es la de la torre sin código, «Zulu Papa…, cleared to La
 * Palma»; `limite`, el destino dicho y su pieza; `indicativo`, como se dice;
 * `letras`, el relleno `{c1}`…`{c5}`. `null` si el código no se puede decir.
 */
export function autorizacionConCodigo(
  autorizacion: string,
  limite: { readonly dicho: string; readonly pieza: string },
  codigo: string,
  indicativo: string,
  letras: Readonly<Record<string, string>>,
): AutorizacionConCodigo | null {
  const s = squawkEnRadio(codigo);
  if (!s) return null;
  return {
    codigo,
    texto: `${autorizacion}, ${s.escrito}`,
    dicho: `${autorizacion}, ${s.dicho}`,
    squawk: s.piezas,
    colacion: {
      texto: `Cleared to ${limite.dicho}, ${s.escrito}, ${indicativo}`,
      dicho: `cleared to ${limite.dicho}, ${s.dicho}, ${indicativo}`,
      relleno: { destino: limite.pieza, squawk: s.piezas, ...letras },
    },
  };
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
