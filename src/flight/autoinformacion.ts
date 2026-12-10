/**
 * **Cantar la posición propia donde no hay nadie en la radio** (H230, #177).
 *
 * En un campo sin torre ni AFIS —Ayolas, la pista de Yvytu Rape— no contesta
 * nadie, y eso no quiere decir que se vuele callado: quien vuela dice en la
 * frecuencia dónde está y qué va a hacer, para que lo oiga cualquiera que ande
 * cerca. No pide nada y nadie le contesta; tampoco le da preferencia sobre
 * nadie. Es información, como mirar la manga antes de entrar.
 *
 * ## Cómo se dice
 *
 * Igual en la FAA (AIM 4-1-9 g; AC 90-66C, 9.8 y 9.11.2) y en la CAA del Reino
 * Unido (CAP 413, 4.182 a 4.195): primero a quién, el nombre del campo con
 * «traffic»; luego quién, el distintivo; luego dónde, el tramo y la pista con
 * su número —nunca «active runway»—; y al final el nombre del campo otra vez,
 * que en una frecuencia común es lo que dice de qué campo se habla.
 *
 *     Ayolas traffic, Zulu Papa Tango Bravo Charlie, downwind runway one three, Ayolas
 *
 * Se canta en cinco momentos, los que piden las dos fuentes:
 *
 * - **al alinearse para salir**, «lining up for departure runway…» (CAP 413,
 *   4.193);
 * - **en el viento en cola**, que es también donde se entra al circuito,
 *   «downwind runway…» (CAP 413, 4.195; AC 90-66C, 9.11.2);
 * - **en la base**, «base runway…»;
 * - **en final**, «final runway…»;
 * - **con la pista ya libre**, «clear of runway…» (AIM 4-1-9 g).
 *
 * La subida y el tramo cruzado no se cantan: ninguna de las dos lo pide.
 *
 * ## En inglés, y sin frecuencia
 *
 * La DINAC no publica una fraseología de autoinformación, y su R10 deja hablar
 * en castellano o en inglés (vol. II, 5.2.1.2.1). El juego habla la radio en
 * inglés en todas partes —ver `i18n/habla.ts` y la regla 3 de AGENTS.md—, y
 * esto también. Ayolas sale en el AD 3 sin frecuencia publicada y la granja no
 * sale en ningún AIP, así que no se dice ninguna: no se inventa.
 *
 * ## Una vez por tramo
 *
 * Lo que la vuelve a armar es **cambiar de tramo**, nunca el reloj: quien
 * alarga el viento en cola tres minutos lo canta una vez. Un momento sin tramo
 * —volando lejos, la subida, rodando— no rearma nada, así que la final que
 * tiembla un instante a «en vuelo» no se canta dos veces.
 *
 * Sin three.js ni DOM: se comprueba sin volar.
 */

import type { Fase } from "./vuelo";

/** Dónde se canta la posición: los cinco momentos de la cabecera. */
export type PosicionCantada = "alineando" | "encola" | "base" | "final" | "libre";

/** Los cinco, en el orden en que se vuelan. */
export const POSICIONES: readonly PosicionCantada[] = ["alineando", "encola", "base", "final", "libre"];

/**
 * **Lo que se dice en cada momento**, delante del número de pista. Es la pieza
 * `autoinfo.solo.<posición>` de cada voz que lo dice.
 */
export const LO_QUE_SE_DICE: Readonly<Record<PosicionCantada, string>> = {
  alineando: "lining up for departure runway",
  encola: "downwind runway",
  base: "base runway",
  final: "final runway",
  libre: "clear of runway",
};

/**
 * **Quién la dice**: quien vuela, por la radio, en el peldaño alto; la
 * instructora por quien vuela en los de abajo. Son dos claves, una por voz:
 * el pack busca una receta por su clave en todos los manifiestos y se queda con
 * el primero que la tenga, así que la misma clave en dos voces sonaría siempre
 * con una.
 */
export type QuienLaDice = "quienVuela" | "instructora";

/** La clave de la llamada de cada momento, que es una receta. Ver `recetaDeLaLlamada`. */
export function claveDeLaLlamada(p: PosicionCantada, quien: QuienLaDice = "quienVuela"): string {
  return quien === "instructora" ? `autoinfo.instructora.${p}` : `autoinfo.${p}`;
}

/** La pieza grabada de lo que se dice en cada momento. */
export function piezaDeLaPosicion(p: PosicionCantada): string {
  return `autoinfo.solo.${p}`;
}

/** La pieza de «traffic», detrás del nombre del campo. */
export const PIEZA_TRAFFIC = "autoinfo.solo.traffic";

/**
 * **El tramo del circuito que se canta**: el viento en cola y la base. La
 * subida y el cruzado, no. Ver la cabecera.
 */
export function posicionDelTramo(tramo: string | null | undefined): PosicionCantada | null {
  return tramo === "encola" || tramo === "base" ? tramo : null;
}

/**
 * **El momento que trae un cambio de fase**, o `null`.
 *
 * - Alinearse viniendo de la autorización o del back-taxi, que es ponerse a
 *   salir. Volver a «alineando» desde la carrera es corregir un bandazo, no
 *   salir otra vez (ver la autorización al alinearse en `game.ts`).
 * - Entrar en final.
 * - Dejar la pista: de «abandonando» a la plataforma o al puesto.
 */
export function posicionDeLaFase(antes: string | null, ahora: Fase): PosicionCantada | null {
  if (ahora === "alineando" && (antes === "autorizado" || antes === "back-taxi")) return "alineando";
  if (ahora === "final" && antes !== "final") return "final";
  if (antes === "abandonando" && (ahora === "a-plataforma" || ahora === "en-puesto")) return "libre";
  return null;
}

/**
 * **La cuenta de qué toca cantar**: una vez por momento, y lo rearma pasar a
 * otro. Ver «Una vez por tramo».
 */
export class Autoinformacion {
  private ultima: PosicionCantada | null = null;

  /**
   * Lo que toca cantar ahora, o `null`. `sinNadie` es si el campo de ahora no
   * tiene a nadie en la radio: en uno con torre o con AFIS no se canta nada, y
   * tampoco cuenta como dicho.
   */
  paso(posicion: PosicionCantada | null, sinNadie: boolean): PosicionCantada | null {
    if (!sinNadie || posicion === null || posicion === this.ultima) return null;
    this.ultima = posicion;
    return posicion;
  }

  /** Lo último que se cantó. */
  get dicha(): PosicionCantada | null {
    return this.ultima;
  }

  /** Otro vuelo, otra cuenta. */
  olvidar(): void {
    this.ultima = null;
  }
}

/**
 * **Las dos que se ofrecen además de la buena**, en el peldaño alto. Son las
 * de al lado en el vuelo, que es con lo que se confunde quien empieza: la base
 * con el viento en cola y con la final, la pista libre con la final.
 */
const VECINAS: Readonly<Record<PosicionCantada, readonly [PosicionCantada, PosicionCantada]>> = {
  alineando: ["encola", "libre"],
  encola: ["base", "final"],
  base: ["encola", "final"],
  final: ["base", "libre"],
  libre: ["alineando", "final"],
};

/**
 * **Las tres frases entre las que elige quien vuela**, en el orden del vuelo:
 * así la buena no sale siempre en el mismo sitio, y sin sorteo, que se puede
 * comprobar.
 */
export function opcionesDe(toca: PosicionCantada): readonly PosicionCantada[] {
  const tres = new Set<PosicionCantada>([toca, ...VECINAS[toca]]);
  return POSICIONES.filter((p) => tres.has(p));
}

/** Lo que pasa al elegir: si era la que tocaba. Sin castigo: ver `Game.elegirLaLlamada`. */
export function eraLaQueTocaba(toca: PosicionCantada, elegida: PosicionCantada): boolean {
  return toca === elegida;
}

/** Lo que necesita la llamada del campo y de quien vuela. */
export interface DeLaLlamada {
  /** El nombre del campo, como lo nombra la torre: «Ayolas». */
  readonly campo: string;
  /** Su id, el de `lugar.*`: «ayolas», «yvytu-rape». */
  readonly campoId: string;
  /** El distintivo dicho: «Zulu Papa Tango Bravo Charlie». */
  readonly indicativo: string;
  /** El relleno de sus letras, `{c1}`…`{c5}`. Ver `rellenoDe` en `matricula.ts`. */
  readonly letras: Readonly<Record<string, string>>;
  /** La pista en piezas y dicha. Ver `pistaEnPiezas` en `matricula.ts`. */
  readonly pista: { readonly relleno: Readonly<Record<string, string>>; readonly dicho: string; readonly numero: string };
}

/** Una llamada lista para decir: lo que se oye, lo que se lee y su relleno. */
export interface Llamada {
  readonly clave: string;
  /** Lo que se oye, cifra a cifra: «…, downwind runway one three, Ayolas». */
  readonly dicho: string;
  /** Lo que escribe la tira, con la pista en cifras: «…, downwind runway 13, Ayolas». */
  readonly texto: string;
  readonly relleno: Readonly<Record<string, string>>;
}

/**
 * **La llamada de un momento**, con su receta:
 * `["{campo}", "autoinfo.solo.traffic", "{c1}"…"{c5}", "autoinfo.solo.<posición>", "{r1}", "{r2}", "{campo}"]`.
 * El nombre del campo es la pieza `destino.<id>`, la misma con que quien vuela
 * colacionaba ya el destino de la autorización.
 */
export function laLlamada(p: PosicionCantada, de: DeLaLlamada, quien: QuienLaDice = "quienVuela"): Llamada {
  const que = LO_QUE_SE_DICE[p];
  return {
    clave: claveDeLaLlamada(p, quien),
    dicho: `${de.campo} traffic, ${de.indicativo}, ${que} ${de.pista.dicho}, ${de.campo}`,
    texto: `${de.campo} traffic, ${de.indicativo}, ${que} ${de.pista.numero}, ${de.campo}`,
    relleno: { campo: `destino.${de.campoId}`, ...de.letras, ...de.pista.relleno },
  };
}

/** La receta de la llamada, igual en las dos voces que la dicen, cada una con su clave. */
export function recetaDeLaLlamada(p: PosicionCantada): readonly string[] {
  return ["{campo}", PIEZA_TRAFFIC, "{c1}", "{c2}", "{c3}", "{c4}", "{c5}", piezaDeLaPosicion(p), "{r1}", "{r2}", "{campo}"];
}

/** El dibujo de cada momento en la tarjeta de elegir: el mismo de su tarjeta de siempre. */
export function dibujoDeLaPosicion(p: PosicionCantada, derecha: boolean): string {
  switch (p) {
    case "alineando":
      return "eje";
    case "encola":
    case "base":
      return `circuito-${derecha ? "derecha-" : ""}${p}`;
    case "final":
      return "senda";
    case "libre":
      return "salida";
  }
}
