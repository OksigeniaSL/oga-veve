/**
 * **Los avisos de a bordo que no hablan**: cómo suena cada uno, en números.
 *
 * Un avión de transporte no lo dice todo con voz. El automático de un Boeing
 * se suelta con una sirena, la pérdida se anuncia con el sacudidor de palanca
 * —un motor con una masa descentrada que hace temblar los cuernos y traquetea
 * en toda la cabina— y una precaución, con un pitido. Aquí están las
 * formas de esos sonidos, sin Web Audio, para poder comprobarlas sin
 * navegador; los toca `audio.ts`.
 *
 * Se sintetizan como todo el sonido del juego que no es una voz —«ni una
 * muestra grabada», `CREDITOS.md`—, y por eso son **formas y no copias**: lo
 * que se tiene que reconocer el día que se oiga uno de verdad es la clase de
 * sonido —una sirena que arranca una y otra vez, un traqueteo, unos pitidos—, y eso es
 * lo que fijan las cifras. De dónde sale cada una, al lado. Qué avión lleva
 * cuál, en `AvisosDeABordo` de `flight/aircraft.ts`.
 */

/** Los tonos de una vez. Ver `TONO_DE_A_BORDO` en `audio/cabina.ts`. */
export type TonoDeABordo =
  | "tono.sirenaDelAutomatico"
  | "tono.pitidoDePrecaucion"
  | "tono.rotorBajo"
  | "tono.bocinaDeDespegue";

/**
 * Un tono de una vez: notas que se suceden, cada una con su principio, su
 * duración y su frecuencia, y si la frecuencia se desliza hasta otra.
 */
export interface FormaDeTono {
  readonly notas: readonly {
    /** Desde el principio del tono, s. */
    readonly en: number;
    readonly dura: number;
    /** Hz al empezar la nota. */
    readonly desde: number;
    /** Y al acabar, si se desliza; si no, la misma. */
    readonly hasta: number;
  }[];
  /** La forma de onda del oscilador. */
  readonly onda: OscillatorType;
  /** Cuánto pega, de 0 a 1, antes del bus de avisos. */
  readonly fuerza: number;
  /**
   * La banda del espectro que deja oír, si el sonido tiene una medida: un
   * filtro de banda en `hz` con su `q`. Sin ella, el oscilador tal cual.
   */
  readonly banda?: { readonly hz: number; readonly q: number };
}

/** Lo que dura un tono entero, s: hasta que acaba su última nota. */
export function duracionDe(f: FormaDeTono): number {
  return f.notas.reduce((fin, n) => Math.max(fin, n.en + n.dura), 0);
}

/**
 * **La sirena de desconexión del automático de Boeing**: ráfagas que suben de
 * tono, dos y media por segundo.
 *
 * Es la única de estas formas que está medida. R. D. Patterson analizó los
 * avisos de un simulador de 747 para la CAA británica (*Guidelines for
 * auditory warning systems on civil aircraft*, CAA Paper 82017, 1982, tabla
 * B1): «Disconnected autopilot | 747 | 2.5-Hz repetition rate. 260-ms bursts
 * separated by 140-ms gaps. | Broad line-spectrum with rising frequency. |
 * Siren being started repeatedly». Y en el texto: el espectro tiene muchos
 * armónicos y «they glide up in frequency throughout the burst of sound».
 * Así que aquí son ráfagas de 260 ms cada 400, de un diente de sierra —un
 * espectro de rayas ancho— que sube de tono en cada una. Las frecuencias no
 * están en el informe: se eligen en la banda en la que suena una sirena.
 *
 * Cinco ráfagas, dos segundos: en el 747-400 suena «for a minimum of one
 * second» y hasta que se vuelve a apretar el botón (FCOM D6-30151-400,
 * 4.10.17), que es lo que tarda quien vuela en callarla.
 */
const SIRENA: FormaDeTono = {
  onda: "sawtooth",
  fuerza: 0.16,
  notas: Array.from({ length: 5 }, (_, i) => ({ en: i * 0.4, dura: 0.26, desde: 450, hasta: 950 })),
};

/**
 * **El pitido de precaución de Boeing**: el *beeper* que acompaña a un mensaje
 * ámbar de EICAS, como AIRSPEED LOW. «Beeper | Master CAUTION lights | New
 * EICAS caution message» (FCOM del 747-400, 15.20.6, y el del 787, 15.20).
 * Cómo suena no está publicado: aquí es lo que dice su nombre, unos pitidos
 * cortos de la misma nota, que no se confunden con la sirena ni con una
 * campanada de la cabina de pasaje.
 */
const PITIDO: FormaDeTono = {
  onda: "square",
  fuerza: 0.1,
  notas: [0, 0.2, 0.4, 0.6].map((en) => ({ en, dura: 0.1, desde: 1100, hasta: 1100 })),
};

/**
 * **El aviso de vueltas bajas del rotor del Super Puma.** Que lo lleva lo dice
 * la AAIB: en el AS332L2 G-CHCF, al caer las vueltas del rotor en una toma de
 * entrenamiento, «the low rotor speed aural warning activated» (AAIB Bulletin
 * 2/2009, EW/C2007/11/03). Cómo suena no está publicado; aquí es un tono grave
 * que se repite deprisa, que no se confunde con el pitido agudo de una
 * precaución ni con la sirena del automático. Ver `vigilarLasVueltas` en
 * `game.ts`.
 */
const ROTOR_BAJO: FormaDeTono = {
  onda: "square",
  fuerza: 0.12,
  notas: [0, 0.3, 0.6, 0.9].map((en) => ({ en, dura: 0.2, desde: 620, hasta: 620 })),
};

/**
 * **La bocina de un Boeing de los de antes de las pantallas**: la del aviso de
 * configuración de despegue y la del tren son la misma bocina, intermitente
 * la una y seguida la otra.
 *
 * Está medida, en dos aviones de su época. Patterson, para la CAA británica
 * (*Guidelines for auditory warning systems on civil aircraft*, CAA Paper
 * 82017, 1982, p. 19), en el 727: «The two loudest warnings on the
 * flight-deck of a 727 are the takeoff and undercarriage warnings, which are
 * intermittent, and continuous horns», «a set of harmonics of a fundamental
 * close to 0.6 kHz. The warnings are produced by the same physical horn», con
 * lo fuerte «in the region 2.4 to 3.7 kHz». Y el ritmo de la intermitente, en
 * el BAC 1-11, el único que da (tabla B1, p. 25): «Take-off | 2.5-Hz
 * repetition rate. 300-ms bursts separated by 100-ms gaps. | 2 dominant
 * components at 3.1 and 3.6 kHz | Intermittent horn».
 *
 * Que el 747 lleva esas dos lo dice la NASA con su manual de operaciones (el
 * de Pan Am): «A steady horn is sounded when the gear is not down and
 * locked…», y la bocina intermitente de la configuración de despegue es de las
 * que «are similar on the three wide-body aircraft» (RP-1055, 1980, pp. 8 y
 * 17). Así que aquí es un diente de sierra en la fundamental, que trae todos
 * sus armónicos, por un filtro de banda que deja los de 2,4 a 3,7 kHz.
 */
export const BOCINA_DE_BOEING = {
  /** La fundamental, Hz. */
  fundamental: 600,
  /** El centro de la banda fuerte, Hz: entre 2,4 y 3,7 kHz. */
  banda: Math.sqrt(2400 * 3700),
  /** Y su anchura, como Q: el centro entre lo que va de 2,4 a 3,7 kHz. */
  q: Math.sqrt(2400 * 3700) / (3700 - 2400),
  /** Cuánto pega, de 0 a 1: el filtro se come la fundamental, que es lo más fuerte. */
  fuerza: 0.5,
  /** Las ráfagas de la intermitente, s. */
  rafaga: 0.3,
  /** Y el silencio entre dos, s: 300 y 100 son 400 ms, dos y media por segundo. */
  hueco: 0.1,
} as const;

/**
 * **El aviso de configuración de despegue de un Boeing de los de antes**: la
 * bocina intermitente, cinco ráfagas.
 *
 * El de verdad suena hasta que se arregla, se para o se rota (14 CFR 25.703
 * b); en el juego es de una vez, como la sirena, y la instructora explica
 * detrás (`AvisoDeConfiguracion` en `flight/flaps-de-despegue.ts`). Cinco
 * ráfagas son dos segundos, lo que dura la sirena.
 */
const BOCINA_DE_DESPEGUE: FormaDeTono = {
  onda: "sawtooth",
  fuerza: BOCINA_DE_BOEING.fuerza,
  banda: { hz: BOCINA_DE_BOEING.banda, q: BOCINA_DE_BOEING.q },
  notas: Array.from({ length: 5 }, (_, i) => ({
    en: i * (BOCINA_DE_BOEING.rafaga + BOCINA_DE_BOEING.hueco),
    dura: BOCINA_DE_BOEING.rafaga,
    desde: BOCINA_DE_BOEING.fundamental,
    hasta: BOCINA_DE_BOEING.fundamental,
  })),
};

export const FORMAS: Readonly<Record<TonoDeABordo, FormaDeTono>> = {
  "tono.sirenaDelAutomatico": SIRENA,
  "tono.pitidoDePrecaucion": PITIDO,
  "tono.rotorBajo": ROTOR_BAJO,
  "tono.bocinaDeDespegue": BOCINA_DE_DESPEGUE,
};

/**
 * **El sacudidor de palanca**, que suena mientras dura la pérdida y no de una
 * vez.
 *
 * Es un motor pequeño con una masa descentrada atornillado a la columna: hace
 * temblar los cuernos y suena a traqueteo seco por toda la cabina —«Sound of
 * stick shaker», tres segundos y luego dos, en el registrador del 747-400 de
 * Japan Airlines 356 (JTSB, AA2006-1, apéndice 1)—. Sus cifras no están
 * publicadas como sonido; lo que lo hace reconocible es que no es un
 * tono sino un golpeteo grave y rápido. Por eso aquí es un diente de sierra
 * grave —la vuelta del motor— recortado y pasado por un filtro de banda, que
 * es lo que deja de él la chapa de la cabina.
 */
export const SACUDIDOR = {
  /** Las vueltas del motor, Hz: el golpeteo. */
  golpeteo: 24,
  /** Y lo que deja oír la cabina de él, Hz: un traqueteo, no un zumbido. */
  banda: 320,
  /** Cuánto pega a fondo, de 0 a 1. */
  fuerza: 0.22,
} as const;

/**
 * **La bocina del tren**, que pita mientras dura: tren sin trabar abajo y lo
 * que la dispare en su tipo. Qué tipo la lleva y a qué ritmo pita está en su
 * ficha, `bocinaDelTren` en `flight/aircraft.ts`.
 *
 * Del manual sale el ritmo: «The gear warning horn emits a 90 cycle per
 * minute beeping sound» (POH del Seneca III, VB-1110, p. 7-10a), pitidos con
 * su silencio en medio, y por eso aquí el tono se abre y se cierra a ese
 * ritmo, mitad y mitad. Y que no se parezca a la de pérdida, que en la misma
 * cabina es «a continuous sounding horn» y «has a different sound from that
 * of the gear warning horn» (pp. 7-35 y 7-36). La nota no está publicada: va
 * más grave que la de pérdida —ochocientos hercios en `audio.ts`— y sin su
 * temblor, para que se oigan dos avisos y no uno.
 */
export const BOCINA_DEL_TREN = {
  /** La nota, Hz, de una onda cuadrada: una bocina, no un pitido limpio. */
  nota: 520,
  /** Cuánto pega a fondo, de 0 a 1: lo de la bocina de pérdida. */
  fuerza: 0.16,
} as const;

/** Cuántas veces por segundo se abre la bocina del tren, con sus pitidos por minuto. */
export function pitidosPorSegundo(porMinuto: number): number {
  return Math.max(0.1, porMinuto) / 60;
}

/**
 * **El claxon de sobrevelocidad**, el *clacker*: suena mientras se va más
 * rápido de lo que aguanta el avión, y se calla al volver por debajo. Qué
 * tipo lo lleva está en su ficha, `sobrevelocidad` en `flight/aircraft.ts`.
 *
 * Está medido. Patterson analizó para la CAA británica el de un BAC 1-11:
 * «Overspeed | BAC 1-11 | 17-Hz repetition rate. 35-ms triangular pulses
 * separated by 25-ms gaps. | Broad spectrum with broad hump near 2.4 kHz. |
 * Clacker» (*Guidelines for auditory warning systems on civil aircraft*, CAA
 * Paper 82017, 1982, tabla B1, p. 25). No es un tono: es un tren de golpes
 * secos, tan seguidos que suenan a carraca, y por eso aquí es ruido pasado
 * por un filtro de banda en los 2,4 kHz y abierto en pulsos triangulares de
 * 35 ms con 25 de silencio. Es la clase de sonido del 747 —«The 747 uses a
 * "clacker" for overspeed warning» (NASA, RP-1055, 1980, p. 8)—, uno de los
 * avisos que ya entonces se reconocían por costumbre en todos los aviones
 * que lo llevaban. Que no se confunde con la bocina del tren ni con
 * la de pérdida, que son tonos, lo pide la norma: «differing distinctively
 * from aural warnings used for other purposes» (14 CFR 25.1303 c 1).
 */
export const CLAXON = {
  /** Lo que dura cada golpe, s. */
  pulso: 0.035,
  /** Y el silencio entre dos, s: 35 + 25 son 60 ms, diecisiete golpes por segundo. */
  hueco: 0.025,
  /** Dónde está la joroba de su espectro, Hz. */
  banda: 2400,
  /**
   * Cuánto pega a fondo, de 0 a 1. Más que la bocina del tren, porque el
   * filtro de banda deja pasar poco del ruido y los golpes abren menos de la
   * mitad del tiempo: así suenan parecido de fuertes.
   */
  fuerza: 0.9,
} as const;

/**
 * **Los golpes del claxon por segundo**, con su pulso y su hueco: diecisiete,
 * los de la medida.
 */
export function golpesDelClaxon(): number {
  return 1 / (CLAXON.pulso + CLAXON.hueco);
}

/**
 * **La curva que convierte un triángulo en los golpes del claxon.**
 *
 * Un triángulo de -1 a 1 con su cresta recortada por encima de un umbral deja
 * pulsos triangulares, y el umbral decide cuánto dura cada uno: la fracción
 * del periodo por encima de `u` es `(1 - u) / 2`. Con 35 ms de 60, el umbral
 * queda en -1/6. Por debajo, cero; por encima, de cero a uno.
 */
export function curvaDelClaxon(puntos = 257): Float32Array<ArrayBuffer> {
  const enPulso = CLAXON.pulso / (CLAXON.pulso + CLAXON.hueco);
  const umbral = 1 - 2 * enPulso;
  const curva = new Float32Array(puntos);
  for (let i = 0; i < puntos; i++) {
    const x = -1 + (2 * i) / (puntos - 1);
    curva[i] = x <= umbral ? 0 : (x - umbral) / (1 - umbral);
  }
  return curva;
}
