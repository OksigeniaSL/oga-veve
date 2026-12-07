/**
 * **Lo que se dice bajando hacia el destino**: la autorización de descenso
 * con su QNH, la colación de quien vuela y el paso de la altitud de
 * transición. Es el único sitio que decide qué se dice de la bajada por la
 * radio y en qué orden; la megafonía de la bajada es de `audio/megafonia.ts`.
 *
 * ## Por qué
 *
 * En un trayecto entre campos la bajada pasaba cuatro minutos y medio sin que
 * hablara nadie, salvo que tocara turbulencia: medido en el banco, 276 s
 * bajando a La Palma, 273 s a La Gomera y 251 s a Fuerteventura. Y en un vuelo
 * de verdad es de lo más hablado. El juego ya ponía la ventanilla de altitud
 * en la altura del punto de final al empezar a bajar, con un comentario que lo
 * decía tal cual: «la autorización para bajar todavía no la dice nadie por
 * radio». Ahora la dice el control.
 *
 * ## Qué se dice
 *
 * - **Al empezar a bajar, la autorización**: «descend to altitude two thousand
 *   one hundred feet, QNH one zero one eight». La altitud es la misma que se
 *   pone en la ventanilla, la del punto de final, y va con el QNH porque es la
 *   primera vez que se autoriza una altitud por debajo del nivel de
 *   transición (SERA.8015(eb)(3); AIP España, ENR 1.7-1). Lo dice la voz de
 *   la torre del sitio, que hace de todas las dependencias, como en el relevo.
 * - **Detrás, la colación de quien vuela**: lo colacionado primero y el
 *   distintivo al final, «descend to altitude two thousand one hundred feet,
 *   QNH one zero one eight, Zulu Papa…». Las instrucciones de nivel y los
 *   reglajes de altímetro se colacionan siempre (SERA.8015(e)(1)(iii); DINAC
 *   R11, 3.7.3.1 c)).
 * - **Al pasar la altitud de transición bajando**, la instructora en Taguató:
 *   desde ahí la altura se cuenta con la presión del sitio. La de Canarias son
 *   6000 ft (ENR 1.7-1 y el AD 2.17 de cada campo) y la de Paraguay, 3000 ft
 *   (SGAS AD 2.1-17). El nivel de transición no lo publica nadie: lo da el ATS
 *   según el QNH del día, y sin su cifra el juego no lo nombra.
 *
 * ## Cómo se dice
 *
 * El QNH, redondeado al hectopascal de abajo (ENR 1.7-1; DINAC R11, apéndice
 * 9, 6.3 f) 2)) y cifra a cifra: «QNH one zero one eight», como «QNH uno cero
 * uno cero» en la DINAC (R10, vol. II, 5.2.1.4.1.1). La altitud, en millares y
 * centenas: «3 400, tres mil cuatro cientos» (R10, 5.2.1.4.1.1), así que
 * 2 100 ft es «two thousand one hundred feet». Un número que no se puede
 * montar con lo grabado no se dice.
 *
 * Solo de Taguató para arriba, que es donde ya se habla en fraseología y la
 * rueda del altímetro es de quien vuela: en los dos de abajo la gira la
 * instructora y no hay número que dar. Ver `relevoEnFraseologia`.
 *
 * Sin three.js ni DOM: se comprueba sin volar.
 */

/** Las cifras como se dicen por radio. «Niner», no «nine». */
const CIFRA = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "niner"];

/** La pieza «QNH», con ese nombre en cada voz que la dice: va en un hueco. */
export const PIEZA_QNH = "reglaje.qnh";

/** Las piezas de una altitud en pies: los millares, las centenas y «feet». */
export const PIEZA_MILES = "altura.miles";
export const PIEZA_CIENTOS = "altura.cientos";
export const PIEZA_FEET = "altura.feet";

/**
 * La receta de la autorización con la voz de cada torre, sin el habla:
 * `["{c1}"…"{c5}", "torre.solo.descendToAltitude", "{altura}", "{qnh}"]`.
 */
export const AUTORIZACION_DE_BAJADA = "torre.descendTo";

/**
 * Y la de la colación, con la voz de quien vuela:
 * `["piloto.solo.descendToAltitude", "{altura}", "{qnh}", "{c1}"…"{c5}"]`.
 */
export const COLACION_DE_BAJADA = "piloto.colacionBajada";

/** Lo que se oye y las piezas que lo montan, para un hueco de la receta. */
export interface EnRadio {
  readonly dicho: string;
  readonly piezas: string;
}

/**
 * **Una altitud en pies, en millares y centenas**: «two thousand one hundred
 * feet», «six thousand feet», «eight hundred feet». De cien en cien, de cien a
 * nueve mil novecientos; fuera de eso, o sin ser un centenar redondo, `null`.
 */
export function altitudEnPies(pies: number): EnRadio | null {
  if (!Number.isInteger(pies) || pies < 100 || pies > 9900 || pies % 100 !== 0) return null;
  const miles = Math.floor(pies / 1000);
  const cientos = (pies % 1000) / 100;
  const dicho: string[] = [];
  const piezas: string[] = [];
  if (miles > 0) {
    dicho.push(`${CIFRA[miles]} thousand`);
    piezas.push(`${PIEZA_MILES}.${miles}`);
  }
  if (cientos > 0) {
    dicho.push(`${CIFRA[cientos]} hundred`);
    piezas.push(`${PIEZA_CIENTOS}.${cientos}`);
  }
  dicho.push("feet");
  piezas.push(PIEZA_FEET);
  return { dicho: dicho.join(" "), piezas: piezas.join(" ") };
}

/** El QNH como se escribe y como se dice. */
export interface QnhEnRadio extends EnRadio {
  /** Redondeado al hectopascal de abajo, como se escribe: «1018». */
  readonly cifra: string;
}

/**
 * **El QNH dicho por radio**: redondeado al hectopascal de abajo y cifra a
 * cifra, «QNH one zero one eight», «QNH niner niner eight». `null` fuera de lo
 * que marca una rueda de altímetro.
 */
export function qnhEnRadio(qnh: number): QnhEnRadio | null {
  if (!Number.isFinite(qnh)) return null;
  const entero = Math.floor(qnh + 1e-9);
  if (entero < 900 || entero > 1099) return null;
  const cifras = String(entero).split("").map(Number);
  return {
    cifra: String(entero),
    dicho: `QNH ${cifras.map((c) => CIFRA[c]).join(" ")}`,
    piezas: [PIEZA_QNH, ...cifras.map((c) => `cifra.${c}`)].join(" "),
  };
}

/**
 * **La altitud que se autoriza**, pies: la del punto de final, en metros
 * sobre el mar, subida al centenar como se pone en la ventanilla.
 */
export function piesAutorizados(alturaDelFinal: number, piePorMetro: number): number {
  return Math.ceil(alturaDelFinal / piePorMetro / 100 - 1e-9) * 100;
}

/** La autorización, escrita y dicha, y su colación. */
export interface AutorizacionDeBajada {
  readonly pies: number;
  readonly qnh: string;
  /** Lo que escribe la tira: «Zulu Papa…, descend to altitude 2100 feet, QNH 1018». */
  readonly texto: string;
  /** Lo que se oye. */
  readonly dicho: string;
  /** El relleno de la receta de la torre, con las letras. */
  readonly relleno: Readonly<Record<string, string>>;
  readonly colacion: {
    readonly texto: string;
    readonly dicho: string;
    readonly relleno: Readonly<Record<string, string>>;
  };
}

/**
 * **La autorización de descenso con su QNH**, o `null` si la altitud o el QNH
 * no se pueden decir con lo grabado. `indicativo` es como se dice, «Zulu Papa
 * Alfa Romeo Sierra»; `letras`, el relleno de sus letras, `{c1}`…`{c5}`.
 */
export function autorizacionDeBajada(
  pies: number,
  qnh: number,
  indicativo: string,
  letras: Readonly<Record<string, string>>,
): AutorizacionDeBajada | null {
  const altura = altitudEnPies(pies);
  const q = qnhEnRadio(qnh);
  if (!altura || !q) return null;
  const lo = `descend to altitude ${pies} feet, QNH ${q.cifra}`;
  const dicho = `descend to altitude ${altura.dicho}, ${q.dicho}`;
  const huecos = { altura: altura.piezas, qnh: q.piezas };
  return {
    pies,
    qnh: q.cifra,
    texto: `${indicativo}, ${lo}`,
    dicho: `${indicativo}, ${dicho}`,
    relleno: { ...letras, ...huecos },
    colacion: {
      texto: `${lo.charAt(0).toUpperCase()}${lo.slice(1)}, ${indicativo}`,
      dicho: `${dicho}, ${indicativo}`,
      relleno: { ...huecos, ...letras },
    },
  };
}

/** Lo que toca decir de la bajada en un paso. */
export type DeLaBajada = "transicion";

/**
 * **Quién decide cuándo se dice cada cosa de la bajada**, una vez por plan y
 * en su orden: la autorización en el punto de descenso, y el paso de la
 * altitud de transición después, solo si hubo autorización y se pasa de
 * verdad de arriba abajo. Cuando pasa algo, no con el reloj.
 */
export class BajadaHablada {
  /** El plan de la última autorización: otro plan es otra bajada. */
  private de: unknown = null;
  private autorizada = false;
  private porEncima = false;
  private transicionDicha = false;

  /** Vuelo nuevo: se olvida de todo. */
  reiniciar(): void {
    this.de = null;
    this.autorizada = false;
    this.porEncima = false;
    this.transicionDicha = false;
  }

  /**
   * **El punto de descenso de `plan`**: si toca dar la autorización. Una vez
   * por plan; un T/D del mismo plan otra vez no la repite.
   */
  alPuntoDeDescenso(plan: unknown): boolean {
    if (plan === null || plan === undefined || plan === this.de) return false;
    this.de = plan;
    this.autorizada = false;
    this.porEncima = false;
    this.transicionDicha = false;
    return true;
  }

  /** Que la autorización se dio: desde aquí cuenta el paso de la transición. */
  autorizar(): void {
    this.autorizada = true;
  }

  /** Si la bajada de este plan ya tiene su autorización. */
  get conAutorizacion(): boolean {
    return this.autorizada;
  }

  /**
   * Un paso bajando. `pies`, la altitud; `transicion`, la de transición del
   * destino. Devuelve `"transicion"` el paso en que se cruza hacia abajo.
   */
  paso(l: { readonly pies: number; readonly transicion: number; readonly bajando: boolean }): DeLaBajada | null {
    if (!this.autorizada || this.transicionDicha || !l.bajando) return null;
    if (l.pies > l.transicion) {
      this.porEncima = true;
      return null;
    }
    if (!this.porEncima) return null;
    this.transicionDicha = true;
    return "transicion";
  }
}
