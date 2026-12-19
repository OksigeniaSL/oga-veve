/**
 * El indicativo del otro avión, y por qué cambia.
 *
 * La radio del circuito decía siempre lo mismo: «Zulu Papa Alfa Bravo Charlie»
 * escrito a mano en las cinco frases, vuelo tras vuelo y aeropuerto tras
 * aeropuerto. Quien juega lo nota enseguida —«hay unas pocas frases y en cada
 * vuelo dice lo mismo»— y lo que aprende de ahí son cinco palabras sueltas, no
 * una fraseología.
 *
 * Y había algo peor escondido dentro: **ZP- es la matrícula de Paraguay**. En
 * Tenerife, en La Palma o en Lanzarote el que hacía circuitos contigo era
 * siempre el mismo avión paraguayo.
 *
 * ## Lo que hace que esto enseñe algo
 *
 * El indicativo se sortea por vuelo y se **monta** con el alfabeto fonético,
 * letra a letra. Así el alfabeto se oye una y otra vez y siempre en contexto,
 * que es como se aprende de verdad: no hay que estudiarlo, se pega. Con
 * veintiséis piezas de una sílaba salen todos los indicativos posibles, que es
 * exactamente lo que hace un GPS con el nombre de la calle. Ver `recetaDe` en
 * `audio/banco-de-voz.ts`.
 *
 * ## Y el prefijo es el del país de verdad
 *
 * Por el indicativo OACI del aeródromo, que es un dato y no una opinión
 * nuestra: la misma regla con la que se decide si la torre vosea. `SG` es
 * Paraguay y su matrícula es **ZP-**; `GC` son Canarias y `LE` la península, y
 * las dos son España, o sea **EC-**. Ver `i18n/habla.ts`.
 *
 * Así, en Asunción te acompaña un ZP- y en Tenerife un EC-, y eso es cierto.
 */

/** Las letras del alfabeto aeronáutico, en orden. */
export const FONETICO = [
  "alfa",
  "bravo",
  "charlie",
  "delta",
  "echo",
  "foxtrot",
  "golf",
  "hotel",
  "india",
  "juliett",
  "kilo",
  "lima",
  "mike",
  "november",
  "oscar",
  "papa",
  "quebec",
  "romeo",
  "sierra",
  "tango",
  "uniform",
  "victor",
  "whiskey",
  "xray",
  "yankee",
  "zulu",
] as const;

export type Letra = (typeof FONETICO)[number];

/** Cómo se escribe cada una en la tarjeta. */
const ESCRITA: Record<Letra, string> = {
  alfa: "Alfa",
  bravo: "Bravo",
  charlie: "Charlie",
  delta: "Delta",
  echo: "Echo",
  foxtrot: "Foxtrot",
  golf: "Golf",
  hotel: "Hotel",
  india: "India",
  juliett: "Juliett",
  kilo: "Kilo",
  lima: "Lima",
  mike: "Mike",
  november: "November",
  oscar: "Oscar",
  papa: "Papa",
  quebec: "Quebec",
  romeo: "Romeo",
  sierra: "Sierra",
  tango: "Tango",
  uniform: "Uniform",
  victor: "Victor",
  whiskey: "Whiskey",
  xray: "X-ray",
  yankee: "Yankee",
  zulu: "Zulu",
};

/** De la letra escrita a su palabra: `Z` es `zulu`. */
const POR_INICIAL = new Map<string, Letra>(
  FONETICO.map((l) => [ESCRITA[l][0]!.toUpperCase(), l]),
);
// La equis del alfabeto se dice «x-ray», así que su inicial escrita es la X.
POR_INICIAL.set("X", "xray");

/** Las cifras como se dicen por radio, una a una. */
const CIFRA_EN_RADIO = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "niner",
] as const;

/**
 * **El nombre de una calle de rodaje, como se dice por radio**: «E-2» es
 * «Echo two», y «A», «Alfa». Las letras con el alfabeto aeronáutico y las
 * cifras una a una. `null` si no hay nombre que decir.
 */
export function calleDicha(ref: string | null | undefined): string | null {
  const limpia = (ref ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!limpia) return null;
  const piezas: string[] = [];
  for (const c of limpia) {
    const l = POR_INICIAL.get(c);
    if (l) piezas.push(ESCRITA[l]);
    else if (c >= "0" && c <= "9") piezas.push(CIFRA_EN_RADIO[Number(c)]!);
  }
  return piezas.length ? piezas.join(" ") : null;
}

/**
 * **Una distancia en metros, como la dice una torre**: redondeada hacia abajo
 * a la centena —una torre redondea siempre a la baja la pista que queda desde
 * una intersección (FAA, AIM 4-3-10 c, a los cincuenta pies)— y dicha con
 * «thousand» y «hundred», que es como se dicen los números redondos por radio
 * (OACI, Anexo 10, vol. II, 5.2.1.4.1.2). 1.234 m son «one thousand two
 * hundred».
 */
export function metrosDichos(metros: number): string {
  const centenas = Math.max(0, Math.floor(metros / 100));
  const miles = Math.floor(centenas / 10);
  const cientos = centenas % 10;
  const piezas: string[] = [];
  if (miles > 0) piezas.push(`${miles >= 10 ? String(miles) : CIFRA_EN_RADIO[miles]!} thousand`);
  if (cientos > 0) piezas.push(`${CIFRA_EN_RADIO[cientos]!} hundred`);
  return piezas.length ? piezas.join(" ") : "zero";
}

/**
 * **La misma calle, en piezas del pack de la torre**, para un hueco: «E-2»
 * son `fonetico.echo cifra.2`. Las letras y las cifras ya están grabadas en
 * las dos torres —son las de las matrículas y las pistas—. `null` si no hay
 * nombre que decir, como `calleDicha`.
 */
export function calleEnPiezas(ref: string | null | undefined): string | null {
  const limpia = (ref ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const piezas: string[] = [];
  for (const c of limpia) {
    const l = POR_INICIAL.get(c);
    if (l) piezas.push(`fonetico.${l}`);
    else if (c >= "0" && c <= "9") piezas.push(`cifra.${c}`);
  }
  return piezas.length ? piezas.join(" ") : null;
}

/**
 * **Y los metros, en piezas**, con la misma cuenta que `metrosDichos`: las
 * cifras de la torre y dos palabras, `metros.thousand` y `metros.hundred`,
 * que se llaman igual en las dos torres porque van en un hueco y el hueco no
 * sabe qué torre habla —como el viento—. `null` por encima de nueve mil
 * novecientos, que ninguna pista del juego tiene y que se diría con dos
 * cifras delante del «thousand».
 */
export function metrosEnPiezas(metros: number): string | null {
  const centenas = Math.max(0, Math.floor(metros / 100));
  const miles = Math.floor(centenas / 10);
  const cientos = centenas % 10;
  if (miles >= 10) return null;
  const piezas: string[] = [];
  if (miles > 0) piezas.push(`cifra.${miles}`, "metros.thousand");
  if (cientos > 0) piezas.push(`cifra.${cientos}`, "metros.hundred");
  return piezas.length ? piezas.join(" ") : null;
}

/**
 * El prefijo de matrícula que le toca a un aeródromo, en letras.
 *
 * `SGAS` → `ZP`. `GCXO` y `LECU` → `EC`. Sin indicativo, el del juego.
 */
export function prefijoDe(id: string | null | undefined): string {
  const oaci = id?.toUpperCase() ?? "";
  if (oaci.startsWith("GC") || oaci.startsWith("LE")) return "EC";
  return "ZP";
}

/** Un indicativo montado: lo que se oye, lo que se lee y de dónde es. */
export interface Indicativo {
  /** Las cinco letras, como palabras del alfabeto: piezas de audio. */
  readonly letras: readonly Letra[];
  /** Lo que se escribe en la tarjeta: «Zulu Papa Alfa Bravo Charlie». */
  readonly dicho: string;
  /** Y la matrícula de verdad, que es lo que lleva pintado: «ZP-ABC». */
  readonly matricula: string;
}

/**
 * Sortea un indicativo para este aeródromo.
 *
 * Tres letras libres detrás del prefijo del país, que es como se matriculan
 * los aviones de verdad. `azar` se recibe de fuera para que el banco de
 * pruebas pueda pedir siempre el mismo y comprobar lo que monta.
 */
export function sortearIndicativo(
  id: string | null | undefined,
  azar: () => number = Math.random,
): Indicativo {
  const prefijo = prefijoDe(id);
  const letras: Letra[] = [];
  for (const c of prefijo) letras.push(POR_INICIAL.get(c)!);
  const sueltas: string[] = [];
  for (let i = 0; i < 3; i++) {
    const cual = FONETICO[Math.floor(azar() * FONETICO.length)] ?? "alfa";
    letras.push(cual);
    sueltas.push(ESCRITA[cual][0]!.toUpperCase());
  }
  return {
    letras,
    dicho: letras.map((l) => ESCRITA[l]).join(" "),
    matricula: `${prefijo}-${sueltas.join("")}`,
  };
}

/**
 * **Y la matrícula de cada avión de la flota, que no se sortea.**
 *
 * Al otro avión de la frecuencia se le sortea el indicativo porque es otro cada
 * vez. El tuyo no: es **tu** avión, lleva su matrícula pintada y la torre te
 * llama por ella. Se pidió así —«al menos una matrícula para cada avión»— y es
 * lo que hace que la radio deje de ser ruido de fondo: cuando dicen tu nombre,
 * te están hablando a vos.
 *
 * Las tres letras son las de su nombre, que es lo que un hangar hace de verdad con
 * sus aviones. Y el prefijo es ZP-, de Paraguay, en los diez: la
 * flota es de allí y **un avión no cambia de matrícula al cruzar una frontera**
 * —por eso en Tenerife te llamarán «Zulu Papa…» y estará bien—.
 */
const MATRICULAS: Readonly<Record<string, string>> = {
  "jaz-20": "ZP-PYK",
  "jaz-25": "ZP-MBY",
  "jaz-40": "ZP-PNB",
  // El JAZ 45 Chahã, con el identificador de su ficha del rotor: C, H y A, la
  // «ch» del guaraní entera y su vocal. Ningún otro de la flota empieza por C.
  "uh-1h": "ZP-CHA",
  // Tujuju: T, U y J. No TJT, que es la del JAZ 110 Tijereta.
  "jaz-50": "ZP-TUJ",
  "jaz-60": "ZP-ARS",
  // El helicóptero, el JAZ 70 Kirikiri'i: con el identificador de su ficha del rotor.
  "super-puma": "ZP-KRK",
  "jaz-90": "ZP-ARI",
  "jaz-110": "ZP-TJT",
  "jaz-120": "ZP-YVA",
};

/** De una matrícula escrita —«ZP-PYK»— al indicativo que se dice y se monta. */
export function indicativoDe(matricula: string): Indicativo {
  const limpia = matricula.toUpperCase().replace(/[^A-Z]/g, "");
  const letras: Letra[] = [];
  for (const c of limpia) {
    const l = POR_INICIAL.get(c);
    if (l) letras.push(l);
  }
  return {
    letras,
    dicho: letras.map((l) => ESCRITA[l]).join(" "),
    matricula,
  };
}

/**
 * La matrícula de este avión de la flota.
 *
 * Sin ficha —o con una que no está en la tabla— sale una del país del sitio,
 * que es lo honesto: antes que callar, decir algo verdadero.
 */
export function matriculaDe(
  avion: string | null | undefined,
  aerodromo?: string | null,
): Indicativo {
  const suya = avion ? MATRICULAS[avion] : undefined;
  if (suya) return indicativoDe(suya);
  return sortearIndicativo(aerodromo, () => 0);
}

/** Cómo se dice cada cifra por radio: «niner», no «nine». */
const CIFRA_DICHA: Readonly<Record<string, string>> = {
  "0": "zero",
  "1": "one",
  "2": "two",
  "3": "three",
  "4": "four",
  "5": "five",
  "6": "six",
  "7": "seven",
  "8": "eight",
  "9": "niner",
};

/**
 * **El viento de la autorización**, en piezas y en palabras.
 *
 * Una torre de verdad da el viento al autorizar a despegar y a aterrizar,
 * porque es lo último que hace falta saber antes de hacerlo: «wind zero five
 * zero degrees, one two knots, runway zero five, cleared to land». Y lo da
 * como se da todo número por radio, cifra a cifra (OACI, Anexo 10, vol. II,
 * 5.2.1.4).
 *
 * Tres cosas que no son un gusto, y que se aprenden aquí para no tener que
 * desaprenderlas:
 *
 * - **En magnéticos.** El METAR da el viento en grados verdaderos y la torre
 *   en magnéticos, que es en lo que van las pistas: con el 050 verdadero en
 *   Asunción, trece grados de declinación oeste, la torre dice 060. Por eso
 *   un piloto puede comparar el viento con el número de la pista sin cuentas.
 * - **Redondeado a la decena**, y el norte es 360, no 000.
 * - **Sin viento no hay dirección**: «wind calm». Y con viento sin dirección
 *   fija, «wind variable» y la fuerza.
 *
 * `declinacion` es la del campo, positiva al oeste —magnético = verdadero +
 * declinación—, que es como la lleva `Scenario.magneticVariation`. El relleno
 * va con las piezas separadas por espacios, que es como un hueco lleva varias
 * —ver `recetaDe`—, y las palabras se llaman igual en las dos torres, como las
 * cifras: `viento.wind`, `viento.knots`…
 */
export function vientoEnPiezas(
  vientoDe: number | null,
  nudos: number,
  declinacion: number,
): { relleno: string; dicho: string } {
  const pieza = (p: "wind" | "degrees" | "knots" | "calm" | "variable") =>
    `viento.${p}`;
  const fuerza = Math.round(nudos);
  if (fuerza < 1) {
    return {
      relleno: [pieza("wind"), pieza("calm")].join(" "),
      dicho: "wind calm",
    };
  }
  const deFuerza = String(fuerza).split("");
  const fuerzaEnPiezas = deFuerza.map((c) => `cifra.${c}`);
  const fuerzaDicha = deFuerza.map((c) => CIFRA_DICHA[c]!).join(" ");
  if (vientoDe === null) {
    return {
      relleno: [
        pieza("wind"),
        pieza("variable"),
        ...fuerzaEnPiezas,
        pieza("knots"),
      ].join(" "),
      dicho: `wind variable, ${fuerzaDicha} knots`,
    };
  }
  const magnetico = (((vientoDe + declinacion) % 360) + 360) % 360;
  const decena = Math.round(magnetico / 10) * 10;
  const rumbo = String(decena === 0 ? 360 : decena).padStart(3, "0");
  const deRumbo = rumbo.split("");
  return {
    relleno: [
      pieza("wind"),
      ...deRumbo.map((c) => `cifra.${c}`),
      pieza("degrees"),
      ...fuerzaEnPiezas,
      pieza("knots"),
    ].join(" "),
    dicho:
      `wind ${deRumbo.map((c) => CIFRA_DICHA[c]!).join(" ")} degrees, ` +
      `${fuerzaDicha} knots`,
  };
}

/**
 * El número de pista, en piezas: `{r1}`, `{r2}` y de qué lado.
 *
 * «03L» son dos cifras y un lado. La cifra se dice una a una —«zero three», no
 * «three»— porque es lo que se pinta en el asfalto y lo que se dice por radio,
 * y el lado solo existe donde hay pistas paralelas. Devuelve también el sufijo
 * de la receta, que es lo que elige la versión con lado o sin él.
 */
export function pistaEnPiezas(cabecera: string | null | undefined): {
  relleno: Record<string, string>;
  sufijo: string;
  dicho: string;
} | null {
  const m = /^(\d{1,2})([LCR])?$/.exec((cabecera ?? "").trim().toUpperCase());
  if (!m) return null;
  const cifras = m[1]!.padStart(2, "0");
  const lado = m[2] ?? "";
  const nombres: Record<string, string> = {
    L: "left",
    C: "center",
    R: "right",
  };
  const comoSeDice: Record<string, string> = {
    "0": "zero",
    "1": "one",
    "2": "two",
    "3": "three",
    "4": "four",
    "5": "five",
    "6": "six",
    "7": "seven",
    "8": "eight",
    "9": "niner",
  };
  return {
    relleno: { r1: `cifra.${cifras[0]}`, r2: `cifra.${cifras[1]}` },
    sufijo: lado ? `.${lado}` : "",
    dicho:
      `${comoSeDice[cifras[0]!]} ${comoSeDice[cifras[1]!]}` +
      (lado ? ` ${nombres[lado]}` : ""),
  };
}

/**
 * **La pista en uso, en castellano**: «pista dos cero», para lo que la torre
 * dice en casa. Ver `pistaEnPiezas` para la de la fraseología en inglés.
 *
 * La torre en castellano autorizaba sin nombrar la pista, y la fraseología de
 * verdad la nombra: «pista dos cero, autorizado a aterrizar», y lo mismo al
 * despegar. Es el número que está pintado delante del morro mientras se oye,
 * y en castellano se dice con las cifras de aquí —«cero», «dos»—, no con las
 * de la radio en inglés. Se monta por piezas, como la matrícula: diez cifras
 * grabadas dicen cualquier pista. Los huecos son `{p1}` y `{p2}`, y el lado de
 * las paralelas va en la clave, como en inglés.
 *
 * `dicho` es lo que se lee en voz alta —la voz del navegador, sin pack— y
 * `escrito`, lo que se lee en la tarjeta: el número tal como está pintado.
 */
export function pistaEnCastellano(cabecera: string | null | undefined): {
  relleno: Record<string, string>;
  sufijo: string;
  dicho: string;
  escrito: string;
} | null {
  const m = /^(\d{1,2})([LCR])?$/.exec((cabecera ?? "").trim().toUpperCase());
  if (!m) return null;
  const cifras = m[1]!.padStart(2, "0");
  const lado = (m[2] ?? "") as "" | keyof typeof LADOS_EN_CASTELLANO;
  return {
    relleno: { p1: `cifra.es.${cifras[0]}`, p2: `cifra.es.${cifras[1]}` },
    sufijo: lado ? `.${lado}` : "",
    dicho:
      `${CIFRAS_EN_CASTELLANO[Number(cifras[0])]} ${CIFRAS_EN_CASTELLANO[Number(cifras[1])]}` +
      (lado ? ` ${LADOS_EN_CASTELLANO[lado]}` : ""),
    escrito: `${cifras}${lado}`,
  };
}

/**
 * Las cifras como se dicen por radio en castellano, del cero al nueve. Sin
 * «nueve» de ninguna otra forma: el «niner» es del inglés, donde «nine» y
 * «five» se confunden con ruido; en castellano no hay con qué confundirlo.
 */
export const CIFRAS_EN_CASTELLANO = [
  "cero",
  "uno",
  "dos",
  "tres",
  "cuatro",
  "cinco",
  "seis",
  "siete",
  "ocho",
  "nueve",
] as const;

/** Y los lados de las paralelas, en castellano. Ver `pistaEnCastellano`. */
export const LADOS_EN_CASTELLANO = {
  L: "izquierda",
  C: "central",
  R: "derecha",
} as const;

/**
 * El relleno de la receta grabada: `{c1}`…`{c5}` a sus piezas.
 *
 * Las piezas del alfabeto se llaman `fonetico.<letra>` y las graba cualquier
 * voz que tenga que decir un indicativo. Ver `frases-para-grabar.mjs`.
 */
export function rellenoDe(i: Indicativo): Record<string, string> {
  const r: Record<string, string> = {};
  i.letras.forEach((l, n) => {
    r[`c${n + 1}`] = `fonetico.${l}`;
  });
  return r;
}
