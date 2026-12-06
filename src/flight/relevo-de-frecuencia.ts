/**
 * **El relevo de frecuencia con su cifra, y la colación de quien vuela.**
 *
 * Al dejar la zona de la torre se oía «…, contact departure» sin cifra, y no
 * por descuido: unas cifras inventadas enseñarían algo que no es. Desde que
 * cada campo lleva las frecuencias de su AIP (`world/frecuencias-publicadas.ts`)
 * ya hay de verdad, así que el relevo dice la de su AIP y quien vuela la
 * colaciona, que es lo que pasa en una cabina.
 *
 * ## Qué frecuencia tiene cada relevo
 *
 * - **Salida**: el APP del AD 2.18 del campo de salida.
 * - **Aproximación**: el APP del AD 2.18 del campo al que se llega.
 * - **Torre**: el TWR del campo al que se llega, la misma que rotula la carta
 *   (`frecuenciasDeLaCarta`). Un AFIS no da relevo: ver `Game.relevoDeFrecuencia`.
 * - **Control**: el ACC donde el AIP le publica una. En Paraguay, la del ACC
 *   Asunción en el AD 2.18 de Silvio Pettirossi, «128.4 MHZ ER» (AD 2.1-7).
 *   En Canarias y en Madrid, ninguna: el ENR 2.1 de España (2.1-62 y 2.1-63,
 *   AIRAC AMDT 11/26) da trece frecuencias a «Canarias Control» sin decir de
 *   qué sector es cada una, y elegir una sería inventarla.
 * - **La aproximación del TMA en ruta** (H179): la que su AIP dé para la zona.
 *   La de Canarias, ninguna: el ENR 2.1-67 y 2.1-68 dan a «Canarias
 *   Aproximación» la 125.350, la 126.100, la 128.600 y la 129.300 sin decir de
 *   qué sector es cada una. Ver `TMAS` en `flight/dependencia.ts`.
 *
 * De cada servicio, la primera que no sea secundaria, de reserva, de
 * emergencia, de rodadura ni de autorización; si todas lo son —la única de
 * torre de Los Rodeos viene marcada «Secundaria»—, la primera. Donde el AIP no
 * publica nada, `null`, y ese relevo se dice sin cifra, como antes.
 *
 * ## Cómo se dice
 *
 * La coma, DECIMAL (SERA.14035(a)(5); DINAC R10, vol. II, 5.2.1.4.3.1). Y las
 * cifras, según los canales del sitio:
 *
 * - **Con canales de 8,33 kHz** —España, como toda la UE—, las seis, salvo que
 *   la quinta y la sexta sean cero, y entonces las cuatro primeras
 *   (SERA.14035(a)(6); R10, 5.2.1.7.3.4.3): 124.800 es «one two four decimal
 *   eight» y 125.350, «one two five decimal three five zero».
 * - **Con todos a 25 kHz** —Paraguay—, las cinco, salvo quinta y sexta cero
 *   (R10, 5.2.1.7.3.4.4). La DINAC publica todas con un decimal, así que allí
 *   siempre son cuatro: 119.7, «one one niner decimal seven».
 *
 * En la tira van escritas como en la carta, como las imprime su AIP: «124.800»
 * en España y «119.7» en Paraguay.
 *
 * ## La colación
 *
 * El canal nuevo se colaciona siempre en España (SERA.8015(e)(1)(iii), «newly
 * assigned communication channels»); en Paraguay se colaciona o se acusa
 * recibo (DINAC R11, 3.7.3.1.1), y colacionarlo cumple las dos. Primero lo
 * colacionado y al final el distintivo de la aeronave (R10, 5.2.1.9.2.2):
 * «one two four decimal eight, Echo Charlie…». Sin cifra que repetir, el
 * acuse de recibo es el distintivo (SERA.14075(a)(1); R10, 5.2.1.9.2.1).
 *
 * Solo de Taguató para arriba, que es el peldaño que ya habla en fraseología:
 * en los dos de abajo la instructora lo sigue contando en casa.
 *
 * Sin three.js ni DOM: se comprueba sin volar.
 */

import { accDe, tmaDeRutaDe, type Dependencia } from "./dependencia";
import {
  RADIO,
  frecuenciasDeLaCarta,
  type FrecuenciaPublicada,
} from "../world/frecuencias-publicadas";

/** La frecuencia de un relevo, con lo que hace falta para escribirla y decirla. */
export interface FrecuenciaDelRelevo {
  /** Como la imprime su AIP, sin la unidad: «124.800», «119.7». */
  readonly cifra: string;
  /** Si se dicen las seis cifras (canales de 8,33 kHz) o las cinco (25 kHz). */
  readonly seisCifras: boolean;
  /** De dónde sale: el AIP, la página y su fecha. */
  readonly fuente: readonly string[];
}

/** Lo que no es la frecuencia de trabajo de un servicio. */
const APARTE = /Secondary|Secundaria|BACK|EMERG|Emergencia|GMC|CLR|Clearance/i;

/** España tiene canales de 8,33 kHz; Paraguay, todos a 25. Ver la cabecera. */
const conOchoTresTres = (oaci: string): boolean => /^(GC|LE)/i.test(oaci);

function deUnServicio(oaci: string | null, servicio: string): FrecuenciaDelRelevo | null {
  if (!oaci) return null;
  const radio = RADIO[oaci.toUpperCase()];
  const s = radio?.servicios.find((x) => x.servicio === servicio);
  const f = s?.frecuencias.find((x) => !APARTE.test(x.nota ?? "")) ?? s?.frecuencias[0];
  if (!radio || !f) return null;
  return conSuFuente(f, oaci, radio.fuente);
}

function conSuFuente(
  f: FrecuenciaPublicada,
  oaci: string,
  fuente: readonly string[],
): FrecuenciaDelRelevo {
  return { cifra: f.cifra, seisCifras: f.canal833 === true || conOchoTresTres(oaci), fuente };
}

/** El ACC de Asunción: lo publica el AD 2.18 de Silvio Pettirossi. Ver la cabecera. */
const ACC_ASUNCION = "SGAS";

/**
 * **La frecuencia del relevo a `ahora`**, o `null` si su AIP no la publica.
 *
 * `salida` es el indicativo OACI del campo del que se salió y `aqui`, el del
 * campo montado: el de salida mientras se sale, el de llegada al acercarse.
 */
export function frecuenciaDelRelevo(
  ahora: Dependencia,
  campos: { readonly salida: string | null; readonly aqui: string | null },
): FrecuenciaDelRelevo | null {
  switch (ahora) {
    case "salida":
      return deUnServicio(campos.salida, "APP");
    case "aproximacion":
      return deUnServicio(campos.aqui, "APP");
    case "torre": {
      const oaci = campos.aqui;
      const torre = frecuenciasDeLaCarta(oaci)?.torre;
      if (!oaci || !torre || torre.servicio !== "TWR") return null;
      return conSuFuente(torre.f, oaci, RADIO[oaci.toUpperCase()]!.fuente);
    }
    case "control": {
      const oaci = campos.aqui ?? campos.salida;
      // Fuera de Paraguay el AIP no dice de qué sector es cada frecuencia.
      if (!oaci || conOchoTresTres(oaci)) return null;
      return deUnServicio(ACC_ASUNCION, "ACC");
    }
    case "tma": {
      const oaci = campos.aqui ?? campos.salida;
      const tma = tmaDeRutaDe(oaci);
      if (!oaci || !tma?.frecuencia) return null;
      return { cifra: tma.frecuencia, seisCifras: conOchoTresTres(oaci), fuente: tma.fuente };
    }
    case "tierra":
      return null;
  }
}

/** La pieza grabada de cada relevo, sin el habla: `torre.contactTma`… */
export type PiezaDelRelevo =
  | "contactDeparture"
  | "contactControl"
  | "contactTma"
  | "contactApproach"
  | "contactTower";

/** **La pieza del relevo a `ahora`.** Tierra no da relevo: es la de la torre. */
export function piezaDelRelevo(ahora: Dependencia): PiezaDelRelevo {
  switch (ahora) {
    case "salida":
      return "contactDeparture";
    case "control":
      return "contactControl";
    case "tma":
      return "contactTma";
    case "aproximacion":
      return "contactApproach";
    case "torre":
    case "tierra":
      return "contactTower";
  }
}

/**
 * **Lo que dice el relevo a `ahora`**, sin indicativo ni cifra: «contact
 * departure», «contact Canarias approach». `aqui` es el OACI del campo
 * montado, que dice de qué TMA o de qué control es la ruta (H179).
 *
 * En ruta se dice el distintivo entero, el sitio delante, porque es una
 * dependencia con la que no se ha hablado todavía; el abreviado, «approach» a
 * secas, vale cuando ya hay comunicación y no hay confusión posible (DINAC
 * R10, vol. II, 5.2.1.7.3.3.1). Sin TMA ni ACC que lo diga —los campos
 * inventados—, el control es el de casa, Asunción.
 */
export function loQueDiceElRelevo(ahora: Dependencia, aqui: string | null): string {
  switch (piezaDelRelevo(ahora)) {
    case "contactDeparture":
      return "contact departure";
    case "contactControl":
      return `contact ${accDe(aqui) ?? "Asunción"} control`;
    case "contactTma":
      return `contact ${tmaDeRutaDe(aqui)?.distintivo ?? accDe(aqui) ?? "Asunción"} approach`;
    case "contactApproach":
      return "contact approach";
    case "contactTower":
      return "contact tower";
  }
}

/** Las cifras como se dicen por radio. «Niner», no «nine». */
const CIFRA = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "niner"];

/** Una frecuencia dicha por radio: el texto y las piezas grabadas que la montan. */
export interface FrecuenciaEnRadio {
  /** «one two four decimal eight». */
  readonly dicho: string;
  /** Las piezas, separadas por espacios, para el hueco `{frecuencia}`. */
  readonly piezas: string;
}

/**
 * **La frecuencia dicha cifra a cifra**, con DECIMAL en su sitio y las cifras
 * que tocan según los canales. `decimal` es la pieza de la voz que la dice:
 * cada voz graba la suya, como sus cifras. Ver la cabecera.
 */
export function frecuenciaEnRadio(
  f: Pick<FrecuenciaDelRelevo, "cifra" | "seisCifras">,
  decimal: string,
): FrecuenciaEnRadio | null {
  const m = /^(\d{3})(?:\.(\d{1,3}))?$/.exec(f.cifra.trim());
  if (!m) return null;
  const seis = `${m[1]}${(m[2] ?? "").padEnd(3, "0")}`;
  const cuantas = seis[4] === "0" && seis[5] === "0" ? 4 : f.seisCifras ? 6 : 5;
  const cifras = seis.slice(0, cuantas).split("").map(Number);
  const antes = cifras.slice(0, 3);
  const despues = cifras.slice(3);
  return {
    dicho: [...antes.map((c) => CIFRA[c]), "decimal", ...despues.map((c) => CIFRA[c])].join(" "),
    piezas: [
      ...antes.map((c) => `cifra.${c}`),
      decimal,
      ...despues.map((c) => `cifra.${c}`),
    ].join(" "),
  };
}

/** La pieza DECIMAL de cada voz que dice frecuencias. */
export const DECIMAL = {
  torre: "torre.solo.decimal",
  "torre-canarias": "torre.canario.solo.decimal",
  quienVuela: "piloto.solo.decimal",
} as const;

/**
 * La clave de la colación de quien vuela: la frecuencia, si la hay, y el
 * distintivo detrás. Su receta es `["{frecuencia?}", "{c1}", …, "{c5}"]`.
 */
export const COLACION = "piloto.colacion";

/**
 * **Si en este peldaño el relevo va en fraseología** y quien vuela lo
 * colaciona: de Taguató para arriba, los que tienen cifras en el panel. En los
 * dos de abajo, la instructora lo cuenta en casa. Ver `Game.relevoDeFrecuencia`.
 */
export function relevoEnFraseologia(instrumentos: string): boolean {
  return instrumentos === "numeric" || instrumentos === "full";
}

/** Lo que dice quien vuela al oír su relevo, escrito y por piezas. */
export interface Colacion {
  /** Lo que escribe la tira: «124.800, Echo Charlie Juliett Alfa Zulu». */
  readonly texto: string;
  /** Lo que se oye: «one two four decimal eight, Echo Charlie…». */
  readonly dicho: string;
  /** El relleno de `piloto.colacion`: la frecuencia y las letras. */
  readonly relleno: Readonly<Record<string, string>>;
}

/**
 * **La colación del relevo**: la frecuencia nueva y el distintivo al final, o
 * solo el distintivo si el relevo no la llevaba. `letras` es el relleno de
 * las letras, `{c1}`…`{c5}`: ver `rellenoDe` en `flight/matricula.ts`.
 */
export function colacionDelRelevo(
  f: FrecuenciaDelRelevo | null,
  indicativo: string,
  letras: Readonly<Record<string, string>>,
): Colacion {
  const enRadio = f ? frecuenciaEnRadio(f, DECIMAL.quienVuela) : null;
  if (!f || !enRadio) return { texto: indicativo, dicho: indicativo, relleno: { ...letras } };
  return {
    texto: `${f.cifra}, ${indicativo}`,
    dicho: `${enRadio.dicho}, ${indicativo}`,
    relleno: { frecuencia: enRadio.piezas, ...letras },
  };
}
