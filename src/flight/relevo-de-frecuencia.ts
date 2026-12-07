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
 *   (`frecuenciasDeLaCarta`), o su AFIS si no tiene torre (H182).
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
 * ## Con qué distintivo (H180)
 *
 * Se oía «contact departure» al salir de cualquier campo, y en Canarias no
 * hay ninguna dependencia con ese distintivo: la salida de cada campo es su
 * aproximación, y cada una tiene el suyo en la columna «Call sign» de su
 * AD 2.18, «Tenerife Norte APP», «Canarias APP». Cada relevo dice el de su
 * AIP, leído del mismo sitio que su frecuencia. Ver `distintivoDelRelevo`.
 *
 * ## El relevo a un AFIS y desde él (H182)
 *
 * Un AFIS no controla, pero sí tiene distintivo y frecuencia, y el relevo a él
 * lo da el control que lleva el vuelo: la dependencia ATS avisa al AFIS de
 * cada llegada con la «indicación de que la aeronave ha sido instruida para
 * ponerse en comunicación» con él, y para cada salida le pasa «la frecuencia y
 * la dependencia con la que la aeronave deberá comunicarse posterior al
 * despegue», que el AFIS retransmite (DINAC R11, apéndice 9, 8.3.1 a) 5) y b)
 * 2); AIP España, AD 1.1, 5.6.1 E). Así que llegando a La Gomera se oye
 * «contact La Gomera information one one eight decimal three seven five», y
 * al dejar su zona, el AFIS pasa a quien toque.
 *
 * El servicio de información de vuelo se llama «information» en inglés (DINAC
 * R10, vol. II, 5.2.1.7.1.2). La DINAC escribe «PILAR AFIS» y ENAIRE «La
 * Gomera Información»: con el sitio tal cual, «Pilar information» y «La Gomera
 * information». Ver `distintivoDelRelevo`.
 *
 * La Gomera no tiene APP en su AD 2.18, pero su carta de área dice cuál la
 * sirve: Tenerife Sur. Los AFIS de Paraguay no tienen ninguna, y cerca de
 * ellos se sigue con la de ruta. Ver `APROXIMACION_QUE_LO_SIRVE`.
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

import { accDe, seOyeElCampo, tmaDeRutaDe, type Dependencia } from "./dependencia";
import { comoSeDiceAqui, type Habla } from "../i18n/habla";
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

/**
 * **La aproximación que sirve a un campo cuyo AD 2.18 no la publica**, con la
 * carta que lo dice (H182). La Gomera es un AFIS sin APP, y su carta de área
 * pone en la caja de comunicaciones «TENERIFE SUR APP 127.700 MHz» y manda sus
 * llegadas y salidas por «la ruta autorizada por TENERIFE SUR APP». Los AFIS
 * de Paraguay no tienen ninguna: fuera del TMA de Asunción se habla con
 * Asunción Control hasta su frecuencia.
 */
export const APROXIMACION_QUE_LO_SIRVE: Readonly<
  Record<string, { readonly oaci: string; readonly fuente: readonly string[] }>
> = {
  GCGM: { oaci: "GCTS", fuente: ["AIP España, ENAIRE", "AD 2-GCGM ARR/DEP 1.1", "WEF 11-JUN-26"] },
};

/**
 * **El campo cuya aproximación sirve a este**: él mismo si su AD 2.18 la
 * publica, el de `APROXIMACION_QUE_LO_SIRVE` si no, y `null` si no hay
 * ninguna.
 */
export function campoDeSuAproximacion(oaci: string | null): string | null {
  if (!oaci) return null;
  const o = oaci.toUpperCase();
  if (RADIO[o]?.servicios.some((s) => s.servicio === "APP")) return o;
  return APROXIMACION_QUE_LO_SIRVE[o]?.oaci ?? null;
}

/**
 * **Si cerca de este campo no hay aproximación que dé relevo**: un AFIS sin
 * APP en su AD 2.18 ni carta que diga cuál lo sirve, como los de Paraguay.
 * Ahí se sigue con la dependencia de ruta hasta la frecuencia del AFIS. Los
 * campos con torre y sin APP, Encarnación y Cuatro Vientos, siguen como en la
 * H180. Ver `sinAproximacion` en `flight/dependencia.ts`.
 */
export function afisSinAproximacion(oaci: string | null): boolean {
  return frecuenciasDeLaCarta(oaci?.toUpperCase() ?? null)?.torre?.servicio === "AFIS" && !campoDeSuAproximacion(oaci);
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
      return deUnServicio(campoDeSuAproximacion(campos.salida), "APP");
    case "aproximacion":
      return deUnServicio(campoDeSuAproximacion(campos.aqui), "APP");
    case "torre": {
      // La torre del campo, o su AFIS si no la tiene (H182).
      const oaci = campos.aqui;
      const torre = frecuenciasDeLaCarta(oaci)?.torre;
      if (!oaci || !torre) return null;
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
 * **El sitio de un distintivo de su AD 2.18**, sin el servicio: «Tenerife
 * Norte» de «Tenerife Norte APP», «Asunción» de «Asunción Aproximación». La
 * DINAC escribe alguno en mayúsculas, «ENCARNACIÓN TWR», y se dice igual que
 * los demás.
 */
export function sitioDelDistintivo(indicativo: string): string {
  const sitio = indicativo
    .replace(/\s+(?:APP|TWR|ACC|AFIS|Aproximación|Torre|Control|Información|Information)$/iu, "")
    .trim();
  if (sitio !== sitio.toUpperCase()) return sitio;
  return sitio.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, antes: string, l: string) => antes + l.toUpperCase());
}

/** El distintivo del servicio de su AD 2.18, dicho en inglés: «Canarias approach». */
function delAd218(oaci: string | null, servicio: string, enIngles: string): string | null {
  const s = oaci ? RADIO[oaci.toUpperCase()]?.servicios.find((x) => x.servicio === servicio) : undefined;
  return s?.indicativo ? `${sitioDelDistintivo(s.indicativo)} ${enIngles}` : null;
}

/**
 * **El distintivo de la dependencia del relevo a `ahora`**, como se dice en
 * la frecuencia en inglés: «Tenerife Norte approach», «La Palma tower»,
 * «Canarias approach» (H180). `null` donde el AIP no lo da: Encarnación y
 * Cuatro Vientos no tienen APP en su AD 2.18, y los campos inventados no
 * tienen AIP.
 *
 * - **Salida y aproximación**: el APP del AD 2.18 del campo montado, que es el
 *   de salida al salir y el de llegada al llegar. En Canarias no hay ninguna
 *   dependencia «Departure»: la salida de Los Rodeos es «Tenerife Norte APP»,
 *   y la de La Palma, «Canarias APP». La de La Gomera, que no tiene, es la de
 *   Tenerife Sur, la de su carta (`APROXIMACION_QUE_LO_SIRVE`).
 * - **Torre**: el TWR del campo de llegada, el mismo que da su frecuencia. Y
 *   donde no hay torre, su AFIS, que es «information» (H182): «La Gomera
 *   information», «Pilar information».
 * - **En ruta**, el de `TMAS` y `ACC` (H179). Sin TMA ni ACC que lo diga —los
 *   campos inventados—, el control es el de casa, Asunción.
 *
 * El sitio va tal como lo imprime el AIP y el servicio en inglés, como lo
 * escribe el ENR 2.1 de España: «Tenerife Norte Aproximación // Approach».
 */
export function distintivoDelRelevo(ahora: Dependencia, aqui: string | null): string | null {
  switch (ahora) {
    case "salida":
    case "aproximacion":
      return delAd218(campoDeSuAproximacion(aqui), "APP", "approach");
    case "torre":
    case "tierra": {
      // Un AFIS publicado en la casilla de la torre no es una torre: «information».
      const torre = frecuenciasDeLaCarta(aqui?.toUpperCase() ?? null)?.torre;
      if (!torre?.indicativo) return null;
      const servicio = torre.servicio === "AFIS" ? "information" : "tower";
      return `${sitioDelDistintivo(torre.indicativo)} ${servicio}`;
    }
    case "tma":
      return `${tmaDeRutaDe(aqui)?.distintivo ?? accDe(aqui) ?? "Asunción"} approach`;
    case "control":
      return `${accDe(aqui) ?? "Asunción"} control`;
  }
}

/**
 * **Lo que dice el relevo a `ahora`**, sin indicativo ni cifra: «contact
 * Tenerife Norte approach», «contact Canarias approach». `aqui` es el OACI del
 * campo montado. Ver `distintivoDelRelevo`.
 *
 * Se dice el distintivo entero, el sitio delante, porque es una dependencia
 * con la que no se ha hablado todavía (Doc 4444, 12.3.1.4 a, «CONTACT (unit
 * call sign) (frequency)»); el abreviado, «approach» a secas, vale cuando ya
 * hay comunicación y no hay confusión posible (DINAC R10, vol. II,
 * 5.2.1.7.3.3.1). Donde el AIP no da distintivo, como antes de H180.
 */
export function loQueDiceElRelevo(ahora: Dependencia, aqui: string | null): string {
  const distintivo = distintivoDelRelevo(ahora, aqui);
  if (distintivo) return `contact ${distintivo}`;
  switch (piezaDelRelevo(ahora)) {
    case "contactDeparture":
      return "contact departure";
    case "contactApproach":
      return "contact approach";
    default:
      return "contact tower";
  }
}

/**
 * La receta del relevo con su distintivo, sin el habla: `["{c1}"…"{c5}",
 * "{dependencia}", "{frecuencia?}"]`. El hueco `{dependencia}` lleva la pieza
 * de su distintivo, así que se graba un distintivo por pieza y no una frase
 * por campo. Ver `comoSeDiceElRelevo`.
 */
export const RELEVO = "torre.relevo";

/**
 * Las piezas que ya estaban grabadas con su distintivo dentro antes de H180,
 * con el nombre de su dependencia: dicen lo mismo y no se graban otra vez.
 */
const YA_GRABADAS: Readonly<Record<string, string>> = {
  "torre.solo.contact.asuncionControl": "torre.solo.contactControl",
  "torre.canario.solo.contact.canariasControl": "torre.canario.solo.contactControl",
  "torre.canario.solo.contact.canariasApproach": "torre.canario.solo.contactTma",
};

/**
 * **La pieza grabada de un distintivo** con la voz de la torre de `habla`:
 * «contact Tenerife Norte approach» es `torre.canario.solo.contact.tenerifeNorteApproach`.
 */
export function piezaDelDistintivo(distintivo: string, habla: Habla): string {
  const palabras = distintivo.normalize("NFD").replace(/\p{M}/gu, "").split(/\s+/).filter(Boolean);
  const nombre = palabras
    .map((p, i) => (i === 0 ? p.toLowerCase() : p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()))
    .join("");
  const pieza = `${comoSeDiceAqui("torre.solo", habla)}.contact.${nombre}`;
  return YA_GRABADAS[pieza] ?? pieza;
}

/** Una forma de decir el relevo con la voz de la torre: su clave y su relleno. */
export interface ComoSeDiceElRelevo {
  readonly clave: string;
  readonly relleno: Readonly<Record<string, string>>;
}

/**
 * **Cómo se dice el relevo a `ahora`**, por orden de preferencia: la receta
 * con el distintivo en su hueco y, si su pieza ya estaba grabada antes de
 * H180 —«contact Canarias approach», «contact Asunción control»—, la receta de
 * esa pieza, que dice lo mismo: `torre.canario.contactTma` monta
 * `torre.canario.solo.contactTma`, también al salir de La Palma o al llegar a
 * ella. Sin distintivo, la de su dependencia, como antes. `letras` es el
 * relleno del indicativo, `{c1}`…`{c5}`.
 *
 * Nunca una receta que diga otra cosa que la tira: «contact departure» no
 * suena donde se lee «contact Tenerife Norte approach».
 */
export function comoSeDiceElRelevo(
  ahora: Dependencia,
  aqui: string | null,
  habla: Habla,
  letras: Readonly<Record<string, string>>,
): ComoSeDiceElRelevo[] {
  const distintivo = distintivoDelRelevo(ahora, aqui);
  if (!distintivo)
    return [{ clave: comoSeDiceAqui(`torre.${piezaDelRelevo(ahora)}`, habla), relleno: { ...letras } }];
  const suya = piezaDelDistintivo(distintivo, habla);
  const conSuDistintivo = { clave: comoSeDiceAqui(RELEVO, habla), relleno: { ...letras, dependencia: suya } };
  const yaGrabada = Object.values(YA_GRABADAS).includes(suya);
  return yaGrabada
    ? [conSuDistintivo, { clave: suya.replace(".solo.", "."), relleno: { ...letras } }]
    : [conSuDistintivo];
}

/** Con quién se está hablando: el distintivo y la frecuencia del último relevo. */
export interface Sintonia {
  /** Lo que dijo el relevo, «contact Canarias approach». */
  readonly dice: string;
  readonly cifra: string | null;
}

/**
 * **Si un relevo sobra**: el que pasa a la misma dependencia sin frecuencia
 * nueva. Al salir de La Palma se habla con Canarias approach en la 126.100, y
 * en ruta, dentro del TMA, la dependencia sigue siendo Canarias approach, sin
 * cifra; «contact Canarias approach» ahí no dice nada. De Lanzarote a
 * Fuerteventura, Canarias approach en la 129.300 a los dos lados: tampoco.
 */
export function relevoQueSobra(antes: Sintonia | null, ahora: Sintonia): boolean {
  return antes !== null && antes.dice === ahora.dice && (ahora.cifra === null || ahora.cifra === antes.cifra);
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

/** Lo que cuenta la instructora de un relevo en los dos de abajo, y si es al volver. */
export interface RelevoEnCasa {
  /** Si se vuelve a oír un campo; si no, se deja el de salida. */
  readonly vuelve: boolean;
  readonly clave:
    | "vuelo.radio.otraFrecuencia"
    | "vuelo.radio.otraFrecuenciaAfis"
    | "vuelo.radio.otraVezLaTorre"
    | "vuelo.radio.otraVezAfis";
}

/**
 * **El relevo contado en casa**, en los dos peldaños que no leen fraseología:
 * al dejar la frecuencia del campo y al volver a oír la de otro. `afis`, si el
 * campo montado contesta con un AFIS. `null` si en ese paso no hay nada que
 * contar: de la salida a la ruta, o de la ruta a la aproximación, la
 * instructora no dice nada nuevo.
 *
 * Las dos frases de una torre hablan de ella, y un AFIS no lo es: quien lo
 * atiende cuenta el viento, la pista y quién vuela, y no da permisos (DINAC
 * R11, apéndice 9, 5.1). Callaba en los AFIS por eso (H182); desde H183 lleva
 * las suyas, que no nombran la torre.
 */
export function relevoEnCasa(antes: Dependencia, ahora: Dependencia, afis: boolean): RelevoEnCasa | null {
  const vuelve = ahora === "torre";
  if (!vuelve && !seOyeElCampo(antes)) return null;
  if (vuelve) return { vuelve, clave: afis ? "vuelo.radio.otraVezAfis" : "vuelo.radio.otraVezLaTorre" };
  return { vuelve, clave: afis ? "vuelo.radio.otraFrecuenciaAfis" : "vuelo.radio.otraFrecuencia" };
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
