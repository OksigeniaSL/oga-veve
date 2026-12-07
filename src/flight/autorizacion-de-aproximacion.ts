/**
 * **La autorización de aproximación**: entre la bajada y el relevo a la
 * torre, el control autoriza el procedimiento que se va a volar, «Zulu Papa…,
 * cleared ILS Zulu approach runway three zero», y quien vuela la colaciona con
 * su distintivo al final. Es el único sitio que decide qué aproximación se
 * autoriza, cuándo y cómo se dice.
 *
 * ## Por qué
 *
 * Desde la H184 el control da la bajada con su QNH en el punto de descenso, y
 * de ahí al relevo a la torre no decía nada nadie: 251 s callados bajando a
 * Fuerteventura en el banco. En un vuelo de verdad en ese tramo se autoriza la
 * aproximación.
 *
 * ## La frase
 *
 * «CLEARED (type of approach) APPROACH [RUNWAY (number)]» (RD 1180/2018,
 * anexo V, 1.3.2 f). El tipo es el de la carta, con su letra si la pista
 * tiene dos del mismo tipo: «ILS Z RWY 30» es «ILS Zulu approach runway three
 * zero», que sin la letra no dice cuál de las dos. Una carta sin pista en el
 * nombre, como la RNP A de La Palma, que es de circuito, va sin ella. Lo dice
 * la voz de la torre del destino, que hace de todas las dependencias, como en
 * el relevo y la bajada.
 *
 * ## Cuál
 *
 * La que vuela el juego (`world/procedimientos.ts`), si está en servicio. Las
 * RNP «LPV ONLY» de Canarias no lo están: los SUP 155/26 a 159/26 dejan sus
 * mínimos LPV fuera de servicio hasta septiembre de 2027 (ver las notas de
 * `world/aproximaciones-publicadas.ts`). Ahí el control da la ILS de esa
 * pista, la Z si hay dos, o la RNP que sí está en servicio si no tiene ILS:
 * ver `EN_SU_LUGAR`. La final de las dos va por el eje de la misma pista.
 * Una pista sin aproximación publicada en el juego, como La Gomera o El
 * Hierro, que hacen una final calculada, no tiene ninguna que autorizar.
 *
 * ## Cuándo
 *
 * Después de la autorización de bajada (RCA 4.3.12.1, en la redacción del RD
 * 1180/2018) y antes del primer punto del procedimiento, con margen para
 * cumplirla (SERA.8015(a)(3)): a `ANTES_DEL_PRIMER_PUNTO` de él por la ruta,
 * o al ir hacia él si ya se está más cerca. Nunca ya en la torre.
 *
 * Sin «report established»: eso se le pide a quien llega guiado por vectores
 * a interceptar la final (RCA 4.6.9.4.1), y en el juego se vuela el
 * procedimiento por sus puntos, sin vectores. Pedirlo sería inventarlos.
 *
 * ## La colación
 *
 * La pista se colaciona siempre (SERA.8015(e)(1)(ii) y (iii); DINAC R 11,
 * 3.7.3.1 c)), y lo demás se colaciona o se acusa (SERA.8015(e)(2); R 11,
 * 3.7.3.1.1): «cleared ILS Zulu approach runway three zero, Zulu Papa…», con
 * el distintivo al final (DINAC R10, vol. II, 5.2.1.9.2.2).
 *
 * Solo de Taguató para arriba y detrás de la autorización de bajada, que ya
 * pide lo mismo: ver `Game.autorizarLaBajada`.
 *
 * Sin three.js ni DOM: se comprueba sin volar.
 */

import { procedimientosDe, type CartaPublicada } from "../world/procedimientos";
import { FONETICO, pistaEnPiezas } from "./matricula";
import type { Fijo } from "./ruta";

/** De dónde sale la aproximación que se da en lugar de una «LPV ONLY». */
const INDICE_26_NOV_26 = [
  "AIP España, ENAIRE",
  "índice del AD 2, 26-NOV-26",
  "AIRAC 11/26 y AMDT 413/26",
] as const;

/**
 * **La aproximación que da el control donde la del juego está fuera de
 * servicio**: las RNP «LPV ONLY» de Canarias, cuyos mínimos LPV dejan sin
 * servicio los SUP 155/26 a 159/26 [03SEP26/03SEP27EST]. La ILS Z de esa pista
 * y, en La Palma, que no tiene ILS, la RNP Y. Las cartas, del índice del AIP
 * de ENAIRE de 26-NOV-26.
 */
export const EN_SU_LUGAR: Readonly<Record<string, Readonly<Record<string, CartaPublicada>>>> = {
  GCXO: { "12": ["AD 2-GCXO IAC 3", "ILS Z RWY 12"], "30": ["AD 2-GCXO IAC 8", "ILS Z RWY 30"] },
  GCTS: { "07": ["AD 2-GCTS IAC 3", "ILS Z RWY 07"], "25": ["AD 2-GCTS IAC 9", "ILS Z RWY 25"] },
  GCLP: { "03L": ["AD 2-GCLP IAC 2", "ILS Z RWY 03L"], "21R": ["AD 2-GCLP IAC 15", "ILS Z RWY 21R"] },
  GCRR: { "03": ["AD 2-GCRR IAC 3", "RWY 03 ILS"] },
  GCLA: { "36": ["AD 2-GCLA IAC 2", "RNP Y RWY 36"] },
};

/** Si la carta no se puede volar hoy: una «LPV ONLY» con sus mínimos LPV sin servicio. */
export function fueraDeServicio(titulo: string): boolean {
  return /LPV ONLY/i.test(titulo);
}

/** La aproximación que se autoriza, como la nombra su carta. */
export interface AproximacionAutorizada {
  /** El tipo, con su letra si la lleva: «ILS Z», «RNP», «RNP A». */
  readonly tipo: string;
  /** La pista del nombre, «30», «03L»; `null` en una de circuito, como la RNP A. */
  readonly pista: string | null;
  readonly carta: CartaPublicada;
  /** De dónde sale: la del juego, o la de `EN_SU_LUGAR`. */
  readonly fuente: readonly string[];
}

/**
 * **El tipo y la pista del título de una carta**: «ILS Z RWY 30» es «ILS Z» y
 * «30»; «RWY 03 ILS», «ILS» y «03»; «RNP A (en circuito a la 18)», «RNP A» y
 * ninguna. Lo de entre paréntesis y la maniobra visual que acompaña no son
 * del nombre del procedimiento.
 */
export function tipoYPista(titulo: string): { tipo: string; pista: string | null } {
  const limpio = titulo
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+y\s+VPT.*$/i, " ")
    .replace(/\s+/g, " ")
    .trim();
  const delante = /^RWY (\d{2}[LCR]?) (.+)$/.exec(limpio);
  if (delante) return { tipo: delante[2]!, pista: delante[1]! };
  const detras = /^(.+?) RWY (\d{2}[LCR]?)$/.exec(limpio);
  if (detras) return { tipo: detras[1]!, pista: detras[2]! };
  return { tipo: limpio, pista: null };
}

/**
 * **La aproximación que autoriza el control a esa cabecera**, o `null` si el
 * juego no vuela ninguna publicada ahí. La del juego si está en servicio; si
 * no, la de `EN_SU_LUGAR`, y sin ella ninguna: no se autoriza lo que no se
 * puede volar.
 */
export function aproximacionQueSeAutoriza(
  oaci: string | null,
  cabecera: string | null,
): AproximacionAutorizada | null {
  if (!oaci || !cabecera) return null;
  const o = oaci.toUpperCase();
  const delJuego = procedimientosDe(o)?.aproximaciones[cabecera];
  if (!delJuego) return null;
  const enServicio = !fueraDeServicio(delJuego.carta[1]);
  const carta = enServicio ? delJuego.carta : EN_SU_LUGAR[o]?.[cabecera];
  if (!carta) return null;
  const fuente = enServicio ? [procedimientosDe(o)!.fuente, carta[0]] : [...INDICE_26_NOV_26, carta[0]];
  return { ...tipoYPista(carta[1]), carta, fuente };
}

/** Lo que se oye y las piezas que lo montan, para un hueco de la receta. */
export interface EnRadio {
  readonly dicho: string;
  readonly piezas: string;
}

/** Las piezas de cada tipo de aproximación, las mismas en las tres voces. */
export const PIEZA_DEL_TIPO: Readonly<Record<string, string>> = {
  ILS: "aproximacion.ils",
  RNP: "aproximacion.rnp",
};

/** Y la de «approach», detrás del tipo. */
export const PIEZA_APPROACH = "aproximacion.approach";

/** «Runway» y «cleared» de cada voz que dice la autorización. */
export const DE_CADA_VOZ = {
  torre: { cleared: "torre.solo.cleared", runway: "torre.solo.runway" },
  "torre-canarias": { cleared: "torre.canario.solo.cleared", runway: "torre.canario.solo.runway" },
  quienVuela: { cleared: "piloto.solo.cleared", runway: "piloto.solo.runway" },
} as const;

const LADO: Readonly<Record<string, string>> = { L: "left", C: "center", R: "right" };

/**
 * **La aproximación dicha por radio**, sin «cleared»: «ILS Zulu approach
 * runway three zero». `runway` es la pieza de la voz que la dice. `null` si
 * el tipo no tiene pieza: entonces solo se escribe.
 */
export function aproximacionEnRadio(a: Pick<AproximacionAutorizada, "tipo" | "pista">, runway: string): EnRadio | null {
  const dicho: string[] = [];
  const piezas: string[] = [];
  for (const palabra of a.tipo.split(" ")) {
    if (/^[A-Z]$/.test(palabra)) {
      const letra = FONETICO[palabra.charCodeAt(0) - 65]!;
      dicho.push(letra.charAt(0).toUpperCase() + letra.slice(1));
      piezas.push(`fonetico.${letra}`);
      continue;
    }
    const pieza = PIEZA_DEL_TIPO[palabra];
    if (!pieza) return null;
    dicho.push(palabra);
    piezas.push(pieza);
  }
  dicho.push("approach");
  piezas.push(PIEZA_APPROACH);
  if (a.pista) {
    const p = pistaEnPiezas(a.pista);
    if (!p) return null;
    dicho.push("runway", p.dicho);
    piezas.push(runway, p.relleno.r1!, p.relleno.r2!);
    const lado = /[LCR]$/.exec(a.pista)?.[0];
    if (lado) piezas.push(`lado.${LADO[lado]}`);
  }
  return { dicho: dicho.join(" "), piezas: piezas.join(" ") };
}

/** La receta de la autorización con la voz de cada torre, sin el habla. */
export const AUTORIZACION_DE_APROXIMACION = "torre.clearedApproach";

/** Y la de la colación, con la voz de quien vuela. */
export const COLACION_DE_APROXIMACION = "piloto.colacionAproximacion";

/** La autorización, escrita y dicha, y su colación. */
export interface AutorizacionDeAproximacion {
  readonly aproximacion: AproximacionAutorizada;
  /** Lo que escribe la tira: «Zulu Papa…, cleared ILS Z approach runway 30». */
  readonly texto: string;
  /** Lo que se oye, o `null` si no se puede montar con piezas. */
  readonly dicho: string;
  readonly relleno: Readonly<Record<string, string>> | null;
  readonly colacion: {
    readonly texto: string;
    readonly dicho: string;
    readonly relleno: Readonly<Record<string, string>> | null;
  };
}

/**
 * **La autorización de aproximación y su colación**. `indicativo` es como se
 * dice, «Zulu Papa Alfa Romeo Sierra»; `letras`, el relleno de sus letras,
 * `{c1}`…`{c5}`; `voz`, la de la torre que la dice.
 */
export function autorizacionDeAproximacion(
  a: AproximacionAutorizada,
  indicativo: string,
  letras: Readonly<Record<string, string>>,
  voz: "torre" | "torre-canarias",
): AutorizacionDeAproximacion {
  const escrito = `cleared ${a.tipo} approach${a.pista ? ` runway ${a.pista}` : ""}`;
  const suya = aproximacionEnRadio(a, DE_CADA_VOZ[voz].runway);
  const mia = aproximacionEnRadio(a, DE_CADA_VOZ.quienVuela.runway);
  const dicho = `cleared ${suya?.dicho ?? escrito.slice("cleared ".length)}`;
  return {
    aproximacion: a,
    texto: `${indicativo}, ${escrito}`,
    dicho: `${indicativo}, ${dicho}`,
    relleno: suya ? { ...letras, aproximacion: suya.piezas } : null,
    colacion: {
      texto: `${escrito.charAt(0).toUpperCase()}${escrito.slice(1)}, ${indicativo}`,
      dicho: `${dicho}, ${indicativo}`,
      relleno: mia ? { aproximacion: mia.piezas, ...letras } : null,
    },
  };
}

/** A cuánto del primer punto de la aproximación se autoriza, m: diez millas. */
export const ANTES_DEL_PRIMER_PUNTO = 10 * 1852;

/** Los papeles de los puntos de una aproximación publicada. */
const DE_LA_APROXIMACION: ReadonlySet<string> = new Set(["iaf", "if", "faf"]);

/**
 * **El primer punto de la aproximación publicada del plan**, su índice, o
 * `null` si el plan acaba en una final calculada, que no es de ninguna carta.
 */
export function primerPuntoDeLaAproximacion(fijos: readonly Fijo[]): number | null {
  for (let i = 1; i < fijos.length; i++) {
    const f = fijos[i]!;
    if (DE_LA_APROXIMACION.has(f.papel) && f.calculado !== true) return i;
  }
  return null;
}

/** La cabecera de llegada del plan: la del umbral, «RW30» es «30». */
export function cabeceraDelPlan(fijos: readonly Fijo[]): string | null {
  const u = fijos[fijos.length - 1];
  if (!u || u.papel !== "umbral") return null;
  const m = /^RW(\d{2}[LCR]?)$/.exec(u.nombre);
  return m ? m[1]! : null;
}

/**
 * **Si ya toca autorizar la aproximación**: a `ANTES_DEL_PRIMER_PUNTO` del
 * primero de la aproximación por la ruta, o pasado él.
 * `indice` es el punto al que se va; `restante`, lo que falta hasta el umbral
 * por la ruta, m.
 */
export function tocaAutorizarLaAproximacion(l: {
  readonly fijos: readonly Fijo[];
  readonly acumulado: readonly number[];
  readonly total: number;
  readonly indice: number;
  readonly restante: number;
}): boolean {
  const k = primerPuntoDeLaAproximacion(l.fijos);
  if (k === null) return false;
  // Ya pasado, y sin ella: mejor tarde, mientras no se esté en la torre.
  if (l.indice > k) return true;
  const delPrimeroAlUmbral = l.total - (l.acumulado[k] ?? l.total);
  return l.restante - delPrimeroAlUmbral <= ANTES_DEL_PRIMER_PUNTO;
}
