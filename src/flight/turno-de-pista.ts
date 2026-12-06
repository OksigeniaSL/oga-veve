/**
 * **Tu turno de pista**: lo que se hace entre la frecuencia, el tráfico
 * dibujado, la boca y tu vuelo para que la pista sea de uno por vez.
 *
 * Vivía repartido por `game.ts` —la lámpara que espera a que aterrice el que
 * viene, la orden que le quita la pista a otro antes de dártela, tu «cleared
 * to land» cuando toca, el número dos— y **no lo vigilaba nada automático**.
 * La prueba de la pista compartida montaba su propia copia del cableado, así
 * que si el juego dejaba de hacer una de esas cosas, la prueba seguía en
 * verde. Ahora el juego y las pruebas usan esto mismo, y lo único que queda en
 * `game.ts` es decir las cosas con su voz.
 *
 * No dibuja ni habla: pregunta a la frecuencia, al dibujo y a la boca, y pide
 * lo que hay que decir por las funciones de `AlrededorDelTurno`.
 */

import { explicaLaEspera, sueltaLaPista, type Urgencia } from "../audio/boca";
import {
  daLaPistaAOtro,
  esDeLaFrecuencia,
  esDeLaLampara,
  esTuContinua,
  esTuFraseologiaDeAterrizar,
  esTuPermisoDeAterrizar,
} from "../audio/torre";
import { ALTURA_DE_DECISION, type PorQueMandaron } from "./minimos";
import { separacionDeSalida, type CategoriaDeEstela } from "./estela";
import {
  giradoEntre,
  noLaEstaDando,
  RED_DE_LA_SALIDA,
  remedioParaTuSalida,
  seVaAntes,
  TOPE_DE_LA_VUELTA,
  VUELTA_HECHA,
  type RemedioDeTuSalida,
  type TuLlegadaALaPista,
} from "./salida-tapada";
import {
  LIBRE_ANTES_DEL_UMBRAL,
  TU,
  type QuienEstorbaTuSalida,
  type QuienTapaTuSalida,
} from "../world/trafico";
import {
  CON_SALUDO,
  EMPIEZA_A_RODAR,
  laQueSeDice,
  PIDE_EL_POWER_BACK,
  PIDE_EL_POWER_BACK_CON_SALUDO,
  PISTA_TUYA,
  RETENIDO,
  type Frecuencia,
  type Momento,
  type Transmision,
} from "./radio";

/** Lo que se le pide a la boca. Ver `audio/boca.ts`. */
export interface BocaDelTurno {
  /** Quita de la cola lo que ya no es verdad. */
  retirar(sobra: (clave: string | undefined, urgencia: Urgencia) => boolean): void;
  /** Si esa frase sigue esperando turno. */
  espera(clave: string): boolean;
  /** Si alguna de esa clase sigue esperando turno. Ver `sueltaLaPista`. */
  esperaAlguna(de: (clave: string | undefined, urgencia: Urgencia) => boolean): boolean;
}

/** Lo que se le pide al tráfico dibujado. Ver `world/trafico.ts`. */
export interface DibujoDelTurno {
  anuncia(matricula: string, clave: string, puedeAterrizar?: boolean): void;
  /** Si sale en power-back y aún no tiene el permiso (H166). Sin esto, nadie. Ver `pedirElPowerBack`. */
  pideElPowerBack?(matricula: string): boolean;
  /** Y la torre se lo da (H166). */
  autorizarElPowerBack?(matricula: string): void;
  paso(dt: number, alLlegarSinPermiso?: (matricula: string) => boolean): string[];
  todaviaNo(matricula: string, clave: string, retenido?: boolean): boolean;
  enFinal(matricula: string): number | null;
  /**
   * Quién de los dibujados está encima de la pista. Sin esto se da por que
   * nadie. Ver `ocupanLaPista` en `world/trafico.ts`.
   */
  ocupanLaPista?(): string[];
  /**
   * Lo que falta para que la pista te quede libre, s. Sin esto no se sabe, y a
   * la decisión con alguien en ella se va uno al aire. Ver `libreDentroDe` en
   * `world/trafico.ts` y `quedaLibreATiempo`.
   */
  libreDentroDe?(alUmbral: number): number;
  /**
   * Quién no deja darte la pista todavía: el que llegaría a la decisión
   * contigo en ella, o el que vuela por delante. Sin esto, nadie. Ver
   * `estorbanTuSalida` en `world/trafico.ts`.
   */
  estorbanTuSalida?(): readonly QuienEstorbaTuSalida[];
  /**
   * **Si el de esa matrícula está en el mundo.** Sin esto se da por que sí,
   * que es lo que hacía todo antes de mirarlo. Ver `retirarLosQueNoEstan`.
   */
  dibujado?(matricula: string): boolean;
  /**
   * Quién de los dibujados que van a despegar está parado esperándote, detrás
   * de ti. Sin esto se da por que nadie. Ver `esperanPorTi` en
   * `world/trafico.ts`.
   */
  esperanPorTi?(): string[];
  /**
   * Los dibujados que esperan su salida desde antes que tú, en orden. Sin
   * esto, nadie. Ver `delanteEnLaSalida` en `world/trafico.ts`.
   */
  delanteEnLaSalida?(): string[];
  /** La última salida de los dibujados, para su estela. Ver `ultimaSalida`. */
  ultimaSalida?(): { matricula: string; estela: CategoriaDeEstela; hace: number } | null;
  /**
   * Quién aterriza por la doble raya del que va a salir, si no se le deja
   * rodar. Sin esto, nadie. Ver `quienDejaLaPistaPorSuRaya` en
   * `world/trafico.ts`.
   */
  quienDejaLaPistaPorSuRaya?(matricula: string): string | null;
  /**
   * **Si el que aterriza ya ha pasado por delante de tu sitio** (H115). Sin
   * esto, no: sin saberlo no hay condicional. Ver `pasoPorDelante` en
   * `world/trafico.ts` y `condicionalDetrasDe`.
   */
  pasoPorDelante?(matricula: string, x: number, z: number, vista?: number): boolean;
  /** Y quién le tapa la salida al que va a llegar. Ver `quienTapaSuSalida`. */
  quienTapaSuSalida?(matricula: string): string | null;
  /**
   * Lo que le queda por remontar de pista al que sale, m. Sin esto, nada.
   * Ver `remonta` en `world/trafico.ts`.
   */
  remonta?(matricula: string): number;
  /** Los que esperan en una doble raya de tu salida. Ver `enTuSalida`. */
  enTuSalida?(): string[];
  /**
   * Y todos los de tu salida, les dé tiempo o no, con lo que tardan. Sin
   * esto, nadie. Ver `tapanTuSalida` en `world/trafico.ts`.
   */
  tapanTuSalida?(): readonly QuienTapaTuSalida[];
  /**
   * Y si a uno de ésos se le puede dar la salida ya, sin contarte a ti. Sin
   * esto, no. Ver `puedeSalirSinEsperarte` en `world/trafico.ts`.
   */
  puedeSalirSinEsperarte?(matricula: string): boolean;
  /**
   * Que los que llegan le cedan el turno a ese que sale. Sin esto, nadie cede.
   * Ver `cederleElTurno` en `world/trafico.ts`.
   */
  cederleElTurno?(matricula: string | null): void;
  /**
   * Y si el que sale se habría ido —remonte incluido— antes de que llegues.
   * Sin esto, sí: lo de antes. Ver `seVaAntesQueTu` en `world/trafico.ts`.
   */
  seVaAntesQueTu?(matricula: string): boolean;
}

/** Con quién se turna la pista, y cómo se dice lo que hay que decir. */
export interface AlrededorDelTurno {
  readonly radio: Frecuencia;
  readonly boca: BocaDelTurno;
  /** El tráfico dibujado del campo de ahora, si lo hay: cambia con el campo. */
  trafico(): DibujoDelTurno | null;
  /** Si la lección tiene torre. */
  torre(): boolean;
  /**
   * Si el campo montado no tiene torre —el particular, o uno público sin
   * servicio—: ni torre ni frecuencia. Ver `sinTorre` en `world/aerodrome.ts`.
   */
  privado(): boolean;
  /**
   * Si en el campo de ahora, con la pista en uso, **no hay más que una calle**
   * entre la plataforma y la pista. Ver `unaSolaCalle` en
   * `world/suelo-del-trafico.ts`.
   */
  calleUnica?(): boolean;
  /** Metros de tu avión al umbral de aterrizar del campo de ahora. */
  alUmbral(): number;
  /**
   * **La categoría de estela de tu avión.** Sin esto, la más pesada, que no
   * espera a nadie: ver `esperaPorEstela`.
   */
  miEstela?(): CategoriaDeEstela;
  /** Tu altura sobre la pista, m. */
  alto(): number;
  /**
   * **Dónde estás, en el plano**, m: lo que mira la torre para saber si el que
   * aterriza ya te ha pasado por delante. Sin esto no se sabe, y no hay
   * condicional. Ver `condicionalDetrasDe`.
   */
  tuSitio?(): { readonly x: number; readonly z: number } | null;
  /**
   * **Lo que se ve desde el campo**, m: la visibilidad de su parte. Sin esto,
   * todo. Ver `condicionalDetrasDe`: la condicional solo se da con el otro a
   * la vista.
   */
  vista?(): number;
  /**
   * Si estás en el suelo. Sin esto, se mira la altura: a menos de un metro.
   * Ver `mirarTuSalida` y `retenidos`.
   */
  enTierra?(): boolean;
  /**
   * La torre le dice a otro lo que le quita la pista. Devuelve con qué clave
   * espera turno en la boca —ver `turnoDe`—, o `null` si no se pudo montar.
   */
  decirAOtro(dice: Transmision): string | null;
  /**
   * Tu permiso para aterrizar: la verde en vuelo, con su tarjeta, su
   * castellano y su fraseología. Ver `autorizarElAterrizaje` en `game.ts`.
   */
  autorizarte(): void;
  /**
   * **Con la pista ocupada al llegar a final, lo que se te dice**: un AFIS, que
   * está ocupada, que es lo que hay; una torre, que sigas, «continue approach»,
   * y el permiso llega cuando la tengas libre (Doc 4444, 12.3.4.15 d).
   * Opcional. `conPermiso`, si ya se te había dado y se ocupó después.
   */
  avisarteOcupada?(conPermiso: boolean): void;
  /**
   * **Tu permiso para aterrizar se retiró sin haberse oído**: se dejó la
   * final con él todavía esperando turno en la boca. Sin «cleared to land»
   * oído no hay permiso, así que tampoco luz verde: se apaga, y en la final
   * siguiente se da otra vez, con su voz. Ver `paso`.
   */
  retirarteElPermiso?(): void;
  /**
   * **Si tu permiso está dado y todavía no ha empezado a sonar.** Sin
   * «cleared to land» oído no hay permiso, y el permiso no se oye cuando se
   * pide sino cuando suena. Ver `paso`. Sin esto se da por que no.
   */
  permisoSinOir?(): boolean;
  /**
   * **Tu permiso, a la vista ya**: la lámpara verde y su tarjeta en el acto,
   * sin esperar a que su voz encuentre hueco, y lo que de él quede por sonar
   * se retira —un «cleared to land» a veinte metros del suelo no se dice—.
   * La luz verde fija a un avión en vuelo es «autorizado para aterrizar» en
   * las señales de luz de verdad (OACI, Anexo 2, apéndice 1), así que es un
   * permiso dado, no un adorno. Ver `paso`.
   */
  darteElPermisoYa?(): void;
  /**
   * La torre te manda al aire porque la pista está ocupada; `sigue` dice si
   * lo sigue estando.
   *
   * **Solo por eso.** Mandaba también «sin permiso» cuando a los mínimos no
   * se había oído tu «cleared to land» con la pista libre, o sea por su propio
   * retraso, y eso no lo hace ninguna torre: con la pista libre, la torre te
   * la da. Ver `paso`.
   */
  mandarteAlAire(alto: number, sigue: () => boolean): void;
  /**
   * Si hay puesta una orden de irse al aire, sea de quien sea. Ver `paso`.
   * Sin esto se da por que no.
   */
  mandanFrustrar?(): boolean;
  /**
   * Si hay voz grabada para decirle a ese avión que espere en su puesto. Sin
   * esto, no. Ver `RETENIDO` en `flight/radio.ts`.
   */
  sabeRetener?(matricula: string): boolean;
  /**
   * **Si quien contesta aquí es un AFIS**, que informa y no manda. Sin esto,
   * una torre. Ver `Aerodrome.afis`.
   */
  afis?(): boolean;
  /**
   * **Tu llegada como la ve la torre**: cuánto te falta para el umbral, por
   * dónde vienes y a qué altura, o `null` si no vienes a aterrizar aquí. Con
   * el circuito, no solo con la final: es lo que deja ver con tiempo a quien
   * tapa tu salida. Sin esto, no se mira. Ver `flight/salida-tapada.ts`.
   */
  tuLlegada?(): TuLlegadaALaPista | null;
  /**
   * **Si te quedaste sin radio**: entonces no hay quien te diga que sigas, y la
   * pista es tuya con la verde fija; ni quien te pida una vuelta. Sin esto, no.
   * Ver `quedaLibreATiempo` y `mirarTuSalida`.
   */
  sinRadio?(): boolean;
  /** Tu rumbo, rad: para saber si la vuelta que se te pidió está dada. */
  rumbo?(): number;
  /**
   * **La torre te pide una vuelta entera** porque el de tu salida no se
   * iría antes de que llegues. Sin esto no se pide.
   */
  darteUnaVuelta?(porQuien: string): void;
  /** Y la vuelta se acabó: dada, o dejada de esperar. Ver `TOPE_DE_LA_VUELTA`. */
  acabarTuVuelta?(dada: boolean): void;
  /**
   * **La torre te manda al aire** porque el de tu salida no se iría a tiempo
   * y ya no hay sitio para una vuelta; `sigue` dice si todavía está por
   * irse. Sin esto no se manda.
   */
  mandarteAlAirePorTuSalida?(alto: number, porQuien: string, sigue: () => boolean): void;
  /** **Un AFIS te cuenta quién hay en tu salida**: tráfico que sale. */
  contarteTuSalida?(porQuien: string): void;
  /** Y en la final, la instructora propone irse al aire, con calma. */
  proponerteIrtePorTuSalida?(porQuien: string): void;
}

/**
 * **Las fases en las que la única calle es tuya, y en qué sentido**: saliendo,
 * de arrancar en el puesto a esperar en su doble raya; volviendo, de la final
 * a llegar al puesto. Ver `Momento.calleOcupada`.
 *
 * Final está a propósito: el que empieza a rodar con vos en final llega a la
 * doble raya cuando estás dejando la pista, y en una sola calle esa doble raya
 * está en tu camino.
 */
export const USAN_LA_CALLE: Readonly<Record<string, "saliendo" | "volviendo">> = {
  arrancando: "saliendo",
  rodando: "saliendo",
  esperando: "saliendo",
  final: "volviendo",
  aterrizado: "volviendo",
  abandonando: "volviendo",
  "a-plataforma": "volviendo",
};

/**
 * **Por qué se espera en el punto de espera**, si es por alguien: uno que
 * viene a aterrizar —autorizado, o cantando final— o uno alineado en la pista
 * esperando su despegue.
 */
export type PorQueEsperas = "aterriza" | "despega" | "fila" | "estela";

/**
 * **Lo que esperas en la roja detrás de uno de la fila antes de dejar de
 * esperarle**, s.
 *
 * Es un candado entre dos sistemas —el dibujo dice quién está listo, la
 * frecuencia le da la salida—, y todo candado lleva su red: si por lo que sea
 * la frecuencia no llegara a darle la suya, la roja sería para siempre. Tres
 * minutos: más que lo más largo medido de autorizarle detrás de uno que
 * aterriza —ciento cincuenta segundos, en Tenerife Sur— y mucho menos que la
 * paciencia de quien espera. Pasados, la torre te da la salida a ti, como
 * cambiaría el orden una de verdad con uno que no está listo (Doc 4444,
 * 7.9.1).
 *
 * Son tres minutos **de la fila sola**: lo que el de delante y tú esperáis
 * por lo mismo —la pista ocupada, una estela, uno que llega, el canal
 * ocupado— no cuenta (H107c). Ver `contarLaFila`.
 */
export const PACIENCIA_EN_LA_FILA = 180;

/**
 * **Las piezas de la roja que son la fila misma**, para `PACIENCIA_EN_LA_FILA`:
 * la fila, y la calle única, que en una sola calle es el de delante esperando
 * en ella. Con cualquier otra, el de delante y tú esperáis lo mismo, y eso no
 * gasta la paciencia (H107c). Ver `piezasDeLaPistaDeOtros`.
 */
const SOLO_LA_FILA: ReadonlySet<string> = new Set(["fila", "calle"]);

/**
 * **Lo más que se espera en la roja por los que llegan**, s, sin contar lo que
 * ya la ocupa (H94). Es un candado entre el dibujo y tu vuelo, y lleva su red:
 * con el hueco de `huecoParaTuSalida` pasa una llegada y sales, así que tres
 * minutos son más de lo que hace falta; pasados, la torre te da la pista, y al
 * que llega lo manda al aire por el lado. Ver `alAirePorElLado` en
 * `world/trafico.ts`.
 */
export const LO_QUE_SE_ESPERA_POR_QUIEN_LLEGA = 180;

/**
 * **Lo más que la torre retiene a uno en su puesto, o fuera del circuito,
 * por la salida de otro**, s. Ver `retenidos`.
 *
 * Es un candado entre la frecuencia y el dibujo, y lleva su red: si quien
 * aterriza se queda parado en su salida, o el que rueda no llega nunca a
 * irse, el otro no puede esperar para siempre. Siete minutos: más que lo más
 * largo de verdad —tú entrando en la final del plan a dos minutos y medio
 * del umbral, frenando, dejando la pista y rodando hasta pasar la doble raya,
 * y uno del tráfico que aterriza detrás de ti y aparca—, medido en Concepción
 * en cinco; y la frecuencia sigue hablando mientras tanto.
 * Pasados, se le deja ir, que es lo que haría una torre con uno que no se
 * mueve; lo de después lo reparte el suelo. Ver `repartirLosTramos` en
 * `world/trafico.ts`.
 *
 * **Y se cuenta por quien retiene**, no por el reloj de quien espera: el
 * retenido por uno del tráfico y después por ti empieza otra cuenta contigo.
 * Y contigo ya en el suelo, rodando hacia su doble raya, no corre: soltarle
 * entonces es encontrártelo ahí. Ver `retenidos`.
 */
export const RETENCION_MAXIMA = 420;

/**
 * **Y lo más que se retiene a uno por ti si vienes sin radio**, s.
 *
 * Sin radio no hay vuelta que pedirte ni «continúe» que decirte: la torre
 * te espera con la lámpara, y en Encarnación, con su única calle, entre la
 * subida, los destellos, el circuito y una roja por la pista ocupada, de la
 * primera final a la segunda se pasa de los siete minutos. Soltar entonces al
 * retenido es mandarlo a la doble raya de tu calle justo antes de que
 * vuelvas, y la lámpara te da otra roja por él: medido en el banco de la
 * radio, dos avionetas sueltas a los 406 y 410 s del fallo, y la roja en la
 * final. Una torre de verdad no deja salir a nadie hacia tu calle con un 7600
 * en el circuito. Pero sigue siendo un candado, y lleva su red: veinte
 * minutos, tres circuitos con sus rojas, por si quien juega no viene nunca.
 */
export const RETENCION_SIN_RADIO = 1200;

/**
 * **Lo más que la roja espera a que suene lo que le suelta la pista a otro**,
 * s parado en la doble raya (H48).
 *
 * Es un candado entre dos sistemas: la frecuencia da la pista por libre en
 * cuanto pide el «pista libre», el «cleared for take-off» o el «go around» de
 * otro, y la roja sigue hasta que la boca lo dice —ver `pistaDeOtros` y
 * `sueltaLaPista` en `audio/boca.ts`—, porque la verde antes que eso es la
 * torre dándosela a dos de viva voz. Y esa frase, a propósito, no caduca ni se
 * cae de la cola. Así que si la boca no llegara a decirla nunca, la roja
 * sería para siempre, y **sin nadie a quien nombrar**: ni en la pista ni en la
 * frecuencia hay ya nadie por quien esperar, y la instructora no tiene nada
 * que contar. En el aire hay salida —la altura de decisión—; en el suelo no
 * la había. Es la roja de Pettirossi otra vez, por otro sitio.
 *
 * Treinta segundos: lo que se oye en la doble raya mientras tanto —la lista,
 * el «hold short», el porqué de la instructora— son tres o cuatro frases, y
 * lo de los demás va detrás de ellas; mucho menos de lo que tarda un niño en
 * pensar que el juego se ha colgado. Pasados, la frase se retira: lo que
 * decía pasó hace rato, y sonando detrás de tu verde diría otra cosa.
 */
export const LO_QUE_SUELTA_COMO_MUCHO = 30;

/**
 * **Las piezas de la roja que son el que aterriza y nada más** (H115): él con
 * su permiso en la frecuencia, él encima de la pista en el dibujo, y su «pista
 * libre» por sonar. Con cualquier otra —la fila, una estela, otro que llega, la
 * calle única— hay alguien más con la pista antes que tú, y no hay
 * condicional. Ver `condicionalDetrasDe`.
 */
const SOLO_EL_QUE_ATERRIZA: ReadonlySet<string> = new Set(["frecuencia", "dibujo", "pista libre por sonar"]);

/**
 * Las fases en las que se espera detrás del que aterriza con la condicional
 * dada: en la doble raya hasta que la pista es tuya, y entrando y alineado
 * hasta que él la deja. Ver `mirarLaCondicional`.
 */
const DETRAS_DEL_QUE_ATERRIZA: ReadonlySet<string> = new Set(["esperando", "autorizado", "alineando"]);

/** Las llamadas con las que uno que llega entra en la frecuencia. */
const ENTRA_A_ATERRIZAR: ReadonlySet<string> = new Set(["otro.enCola", "otro.final"]);

/** Por qué se espera y por quién, si se sabe. Ver `porQueEsperasDe`. */
export interface EsperaPor {
  readonly porque: PorQueEsperas;
  readonly matricula: string | null;
  /**
   * En la fila de salida, **qué número eres**: dos con uno delante, tres con
   * dos. Ver `salenAntes`.
   */
  readonly numero?: number;
}

/**
 * Cómo lo dice la torre, en fraseología: la orden y la información de
 * tráfico detrás, que es como se da. Ver `CLAVE_DE_TORRE` en `audio/torre.ts`.
 */
export const HOLD_SHORT_POR: Readonly<Record<PorQueEsperas, string>> = {
  aterriza: "hold short of the runway, landing traffic",
  despega: "hold short of the runway, departing traffic",
  /*
   * En la fila, con tu número: el dos es el de uno delante, y con dos delante
   * lo pone `holdShortEnLaFila`. Es información, no una autorización (Doc
   * 4444, 12.3.4.14 b).
   */
  fila: "hold short of the runway, number two for departure",
  // Y detrás de una salida que deja estela (Doc 4444, 12.3.4.19 e).
  estela: "hold short of the runway, caution wake turbulence",
};

/** La espera de la fila con tu número: dos con uno delante, tres con dos. */
export function holdShortEnLaFila(numero = 2): string {
  return numero >= 3
    ? "hold short of the runway, number three for departure"
    : HOLD_SHORT_POR.fila;
}

/**
 * Y cómo lo cuenta la instructora en los peldaños de abajo, en una línea
 * tranquila: qué se espera y a quién. Ver `vuelo.esperaQue*` en
 * `i18n/es-PY.ts`.
 */
export const EXPLICA_LA_ESPERA = {
  aterriza: "vuelo.esperaQueAterrice",
  despega: "vuelo.esperaQueDespegue",
  fila: "vuelo.esperaTurnoDeSalida",
  estela: "vuelo.esperaLaEstela",
} as const satisfies Record<PorQueEsperas, string>;

/**
 * Lo que la torre te dice al levantarte la orden de irte al aire.
 *
 * - `aterrizar`: sigues en final. La verde a un avión en vuelo es «puede
 *   aterrizar», y se dice **por el mismo camino que el permiso de la final**:
 *   la lámpara, la tarjeta verde, «autorizado para aterrizar» en los cuatro
 *   peldaños y el «cleared to land» con el viento de Taguató para arriba. Es
 *   el mismo permiso y no puede sonar a otra cosa. Ver `autorizarte`.
 * - `volver`: **subiendo en la frustrada o ya en el circuito.** Una torre de
 *   verdad no autoriza a aterrizar a quien se está yendo al aire: le deja
 *   volver por el circuito, y la autorización llega en la final nueva, que es
 *   donde se da siempre. Ver `pedirAterrizaje`.
 * - `nada`: en tierra. Se aterrizó con la orden puesta; ya no describe nada, y
 *   ni «autorizado a despegar» ni «cleared for take-off» —que es lo que dice
 *   la verde en tierra— tienen nada que ver con eso.
 *
 * La de la pista ocupada es siempre `volver` en el aire: se levanta al subir o
 * al alejarse —ver `mirarSiMandanFrustrar`—, o sea yéndose. Se oía la torre
 * decir «autorizado para aterrizar» y «cleared to land» en pleno ascenso de la
 * frustrada, en cuanto el de delante dejaba la pista.
 */
export function alLevantarLaOrden(
  porque: PorQueMandaron,
  fase: string,
  enTierra: boolean,
): "aterrizar" | "volver" | "nada" {
  if (enTierra) return "nada";
  /*
   * La de la otra punta tampoco se levanta en final: se levanta yéndose, y lo
   * que toca es volver por el circuito a la buena. Ver
   * `flight/la-otra-cabecera.ts`.
   */
  if (
    porque === "pistaOcupada" ||
    porque === "otraCabecera" ||
    porque === "salidaTapada" ||
    fase !== "final"
  )
    return "volver";
  return "aterrizar";
}

export class TurnoDePista {
  /**
   * **El que va delante en final con su permiso**, mientras tú vienes detrás
   * sin el tuyo: eres el número dos. `null` si no hay nadie delante.
   *
   * La torre no te autoriza hasta que él deja la pista —su «pista libre»— y,
   * si llegas a la altura de decisión antes, te manda al aire, que es lo que
   * se hace de verdad con la pista ocupada. Ver `paso`.
   */
  private numeroDos: string | null = null;

  /** Tu «cleared to land», esperando su momento. Ver `paso`. */
  private aterrizajeSinAutorizar = false;

  /** Si en el paso anterior se estaba en final. Ver `paso`. */
  private enFinal = false;

  /**
   * **Detrás de quién te ha dejado alinearte la torre** (H115): la matrícula
   * del que aterriza, desde que la condicional se da hasta que deja la pista.
   * Ver `mirarLaCondicional`.
   */
  private detrasDe: string | null = null;

  /**
   * La orden que le quita la pista a otro, **mientras espera turno en la
   * boca**: su clave con la matrícula, como la ve la boca. Ver `turnoDe`.
   *
   * Tu «cleared to land» no se pide hasta que ésta ha empezado a sonar.
   * Pedidas a la vez, con la boca ocupada, la tuya esperaba lo que quedara de
   * la frase de antes más la de ellos entera, y a los doce segundos caducaba
   * sin sonar. Pedida al empezar la de ellos, espera solo esa.
   */
  private despejeSinDecir: string | null = null;

  /** Si en esta final ya se te dijo que la pista está ocupada. Ver `paso`. */
  private ocupadaDicha = false;

  /** Si en esta final ya se te mandó al aire desde aquí. Ver `paso`. */
  private alAireEnEstaFinal = false;

  /**
   * **Cuánto lleva retenido cada uno**, s, mientras dure lo que lo retiene.
   * Ver `retenidos`.
   */
  private readonly retenidoDesde = new Map<
    string,
    { clave: string; porQuien: string; lleva: number }
  >();

  /** La retención más larga vista en este vuelo, s: para el banco. */
  retencionMasLarga = 0;

  /**
   * **Lo que la torre te ha pedido por el que tapa tu salida**, mientras
   * dura: la vuelta, con lo girado, o la orden de irse al aire. Ver
   * `mirarTuSalida`.
   */
  private tapada: {
    readonly por: string;
    readonly como: Exclude<RemedioDeTuSalida, "aviso">;
    girado: number;
    rumbo: number | null;
    lleva: number;
    /** Si al pedirla se cayó tu permiso, dado o pedido: se vuelve a pedir al acabar. */
    readonly quitoElPermiso: boolean;
    /** Los segundos que te faltaban para el umbral al pedirla. Ver `noLaEstaDando`. */
    readonly alPedirla: number;
  } | null = null;

  /**
   * **Cuántas vueltas se te han pedido en esta llegada, y cuánto te ha
   * retrasado todo esto**, s: la red de verdad, que no es de un avión sino
   * tuya. Con salidas nuevas que ruedan mientras das la vuelta, una por cada
   * una era no aterrizar nunca: medido en Encarnación, seis vueltas y dos
   * frustradas en cuarenta minutos. Se vuelve a cero al tocar tierra.
   */
  private vueltasEnEstaLlegada = 0;
  private retrasoEnEstaLlegada = 0;
  /** Los que la torre ha dejado en su doble raya en esta llegada. Ver `retener`. */
  private readonly retenidosEnEstaLlegada = new Set<string>();
  /**
   * **Y por los que ya te mandó al aire en esta llegada** (H100): a ésos se les
   * da la pista en cuanto queda libre, les dé tiempo o no. Ver `mirarTuSalida`.
   */
  private readonly alAirePorEnEstaLlegada = new Set<string>();

  /** A quién ya te contó un AFIS, y por quién propuso irse la instructora. */
  private readonly contadoDe = new Set<string>();
  private readonly propuestoPor = new Set<string>();

  /** El reloj de la frecuencia, s, y cuándo se miró tu salida por última vez. */
  private reloj = 0;
  private relojDeTuSalida = 0;

  /**
   * Lo que se te ha pedido por tu salida en este vuelo, para el banco. Y
   * `retenidos`: los que la torre dejó en su doble raya para que aterrizaras
   * tú, uno por avión y llegada.
   */
  readonly porTuSalida: {
    vueltas: number;
    alAire: number;
    avisos: number;
    propuestas: number;
    retenidos: number;
  } = {
    vueltas: 0,
    alAire: 0,
    avisos: 0,
    propuestas: 0,
    retenidos: 0,
  };

  /** Si ahora mismo te tienen dando una vuelta por tu salida. */
  get dandoLaVuelta(): boolean {
    return this.tapada?.como === "vuelta";
  }

  /**
   * Quién tapa ahora tu salida, si alguien: con él se explica la roja que
   * da la lámpara sin radio. Para el banco.
   */
  get tapadaPor(): string | null {
    return this.tapada?.por ?? null;
  }

  /**
   * **A quién no deja moverse la torre todavía**, por la salida de la pista
   * de otro: el que va a salir, mientras uno que aterriza tiene que pasar por
   * su doble raya —tú o uno del tráfico—; y el que va a llegar, mientras uno
   * que sale rueda hacia una doble raya que está en su salida.
   *
   * Es lo que hace una torre de verdad en un campo de una sola salida:
   * «hold position» al que sale, hasta que el que aterriza ha pasado, o le da
   * la pista antes si le da tiempo a irse —ver `tiempoParaIrse` en
   * `world/trafico.ts`—. Y con su red: nadie se queda retenido más de
   * `RETENCION_MAXIMA`, o de `RETENCION_SIN_RADIO` si es por ti y vienes sin
   * radio.
   */
  private retenidos(dt: number): ReadonlySet<string> {
    const trafico = this.de.trafico();
    const retenidos = new Set<string>();
    if (!trafico || this.de.privado()) {
      this.retenidoDesde.clear();
      return retenidos;
    }
    const ahora = new Set<string>();
    for (const m of this.de.radio.matriculas) {
      const toca = this.de.radio.loQueToca(m);
      if (!toca) continue;
      const porQuien =
        toca.clave === EMPIEZA_A_RODAR
          ? trafico.quienDejaLaPistaPorSuRaya?.(m)
          : toca.primera && ENTRA_A_ATERRIZAR.has(toca.clave)
            ? trafico.quienTapaSuSalida?.(m)
            : null;
      if (!porQuien) continue;
      ahora.add(m);
      /*
       * Por la misma llamada y por el mismo: otra llamada es otro vuelo, y
       * otro que aterriza es otra espera, y cuentan de cero. La red es por lo
       * que retiene, no por el reloj de quien espera: retenido por uno del
       * tráfico y después por ti, se le soltaba a los siete minutos de lo
       * primero, contigo ya rodando hacia su doble raya. Medido en Pilar: uno
       * suelto a medio minuto de pasar a su lado.
       */
      const antes = this.retenidoDesde.get(m);
      const mismo = antes?.clave === toca.clave && antes.porQuien === porQuien;
      /*
       * **Y contigo ya en el suelo, no corre**: vas a pasar por su doble
       * raya, rodando, y soltarle es encontrártelo ahí. La red es para el que
       * aterriza y se queda quieto en la pista; si eres tú quien se para, él
       * espera en su puesto, que no tapa a nadie, y sale en cuanto pases.
       * Ver `RETENCION_MAXIMA`.
       */
      const corre = !(porQuien === TU && this.enTierra);
      const lleva = (mismo ? antes.lleva : 0) + (corre ? dt : 0);
      this.retenidoDesde.set(m, { clave: toca.clave, porQuien, lleva });
      /*
       * **Y por ti sin radio, en el aire, la red larga**: ver
       * `RETENCION_SIN_RADIO`.
       */
      const tope =
        porQuien === TU && !this.enTierra && this.de.sinRadio?.() ? RETENCION_SIN_RADIO : RETENCION_MAXIMA;
      if (lleva > tope) continue;
      this.retencionMasLarga = Math.max(this.retencionMasLarga, lleva);
      retenidos.add(m);
    }
    for (const m of [...this.retenidoDesde.keys()])
      if (!ahora.has(m)) this.retenidoDesde.delete(m);
    return retenidos;
  }

  constructor(private readonly de: AlrededorDelTurno) {
    /*
     * **Y la frecuencia le pregunta al dibujo si el que va a hablar ya está
     * donde dice**: «pista libre» fuera de la pista, «en final» en final. Ver
     * `todaviaNo` en `flight/radio.ts`.
     */
    de.radio.todaviaNo = (m, clave, retenido) =>
      de.trafico()?.todaviaNo(m, clave, retenido) ?? false;
    // Y si el que sale remonta la pista: ver `remonta` en `flight/radio.ts`.
    de.radio.remonta = (m) => (de.trafico()?.remonta?.(m) ?? 0) > 0;
    // Y si hay con qué decirle al retenido que espere: ver `RETENIDO`.
    de.radio.sabeRetener = (m) => de.sabeRetener?.(m) ?? false;
  }

  /** Si estás en el suelo. Ver `AlrededorDelTurno.enTierra`. */
  private get enTierra(): boolean {
    return this.de.enTierra?.() ?? this.de.alto() < 1;
  }

  /** Si aquí hay torre que te turne la pista. */
  private get conTorre(): boolean {
    return this.de.torre() && !this.de.privado();
  }

  /** Si aquí hay torre y una sola calle que turnar. Ver `USAN_LA_CALLE`. */
  private get conCalleUnica(): boolean {
    return this.conTorre && (this.de.calleUnica?.() ?? false);
  }

  /**
   * **Si la pista la ocupa otro**: alineado en ella, autorizado a aterrizar o
   * cantando final. Es lo que mira la lámpara del punto de espera: la torre te
   * deja en la roja y aterriza el que viene. Ver `pistaDeOtros` en
   * `flight/vuelo.ts`.
   */
  get pistaDeOtros(): boolean {
    /*
     * **Y mientras no se haya oído que la dejan libre, tampoco es tuya.** La
     * frecuencia la suelta al pedir la frase, y la frase espera su turno en la
     * boca: la verde saliendo antes que el «pista libre» del otro es la torre
     * dándosela a dos. Ver `sueltaLaPista`.
     */
    return (
      this.conTorre &&
      (this.de.radio.pistaOcupada ||
        this.de.boca.esperaAlguna(sueltaLaPista) ||
        /*
         * **Y la que se ve**: el que despegó suelta la pista para la
         * frecuencia al oír su «cleared for take-off», y sigue corriendo por
         * ella un minuto. Con la verde entonces, entrabas detrás de él.
         */
        this.ocupadaEnElDibujo ||
        /*
         * **Y los que esperaban su salida antes que tú salen antes.** Ver
         * `salenAntes`.
         */
        this.salenAntes.length > 0 ||
        // Y detrás de uno más grande, sus dos minutos de estela.
        this.esperaPorEstela !== null ||
        // Y con uno en la base que llegaría a la decisión contigo en la pista.
        this.estorbanTuSalida.length > 0 ||
        /*
         * **Y en una sola calle, el que ya está en ella va primero.** Espera
         * en la misma doble raya que vos, así que hasta que no entra en la
         * pista y se va no hay sitio para otro. Ver `USAN_LA_CALLE`.
         *
         * **Salvo que esté detrás de ti**, esperándote: el dibujado ya no te
         * atraviesa, se para detrás —ver `cedeA` en `world/trafico.ts`—, y
         * con él esperando a que pases y tú esperando a que pase él no
         * pasaría nadie nunca. El primero de la fila es el primero, llegara
         * quien llegara antes a la calle.
         */
        (this.conCalleUnica &&
          this.de.radio.alguienEnLaCalle &&
          !this.teEsperanEnLaCalle))
    );
  }

  /**
   * **De qué está hecha `pistaDeOtros` ahora**, pieza a pieza, para el banco:
   * la roja sin porqué de Los Rodeos con el JAZ 90 no decía cuál de ellas la
   * sujetaba (H48).
   */
  get piezasDeLaPistaDeOtros(): string[] {
    if (!this.conTorre) return [];
    const piezas: string[] = [];
    if (this.de.radio.pistaOcupada) piezas.push("frecuencia");
    if (this.de.boca.esperaAlguna(sueltaLaPista)) piezas.push("pista libre por sonar");
    if (this.ocupadaEnElDibujo) piezas.push("dibujo");
    if (this.salenAntes.length > 0) piezas.push("fila");
    if (this.esperaPorEstela !== null) piezas.push("estela");
    if (this.estorbanTuSalida.length > 0) piezas.push("llega");
    if (this.conCalleUnica && this.de.radio.alguienEnLaCalle && !this.teEsperanEnLaCalle)
      piezas.push("calle");
    return piezas;
  }

  /**
   * **Los que salen antes que tú**, en orden: los dibujados que esperaban
   * listos en su doble raya cuando llegaste a la tuya y a los que la
   * frecuencia todavía no ha dado la salida.
   *
   * Con la tuya en la roja, la frecuencia no podía darles la suya —la fase de
   * esperar calla la radio— y en cuanto la pista quedaba libre la verde era
   * para ti: en Tenerife Sur, con el JAZ 60 en el punto de espera B y dos por
   * salir, «nada, me dejaron salir a mí antes». Las salidas se autorizan en
   * el orden en que están listas (Doc 4444, 7.9); ahora el primero de la fila
   * habla aunque la fase calle —ver `delanteEnLaFila` en `flight/radio.ts`— y
   * tú esperas tu número.
   *
   * Solo los que la frecuencia tiene todavía por salir: un dibujo sin vuelo en
   * la radio no recibiría nunca su salida, y con él delante la roja no se
   * apagaría.
   */
  get salenAntes(): string[] {
    return this.enLaFila.filter(
      (m) => (this.esperandoTrasDe.get(m) ?? 0) <= PACIENCIA_EN_LA_FILA,
    );
  }

  /** Los de la fila sin la red de `PACIENCIA_EN_LA_FILA`. */
  private get enLaFila(): string[] {
    if (!this.conTorre) return [];
    const delante = this.de.trafico()?.delanteEnLaSalida?.() ?? [];
    return delante.filter((m) => this.de.radio.vaASalir(m));
  }

  /**
   * **Cuánto llevas esperando en la roja detrás de cada uno de la fila**, s.
   * Ver `PACIENCIA_EN_LA_FILA`.
   */
  private readonly esperandoTrasDe = new Map<string, number>();

  /**
   * **Lo que lleva la roja esperando a que suene lo que suelta la pista**, s.
   * Ver `LO_QUE_SUELTA_COMO_MUCHO`.
   */
  private sueltaSinSonar = 0;

  /**
   * La red de `LO_QUE_SUELTA_COMO_MUCHO`: parado en la doble raya, lo que
   * suelta la pista y no ha sonado en ese rato se retira, y con ello la roja
   * que sujetaba.
   */
  private soltarLoQueNoSuena(dt: number, fase: string): void {
    if (fase !== "esperando" || !this.conTorre || !this.de.boca.esperaAlguna(sueltaLaPista)) {
      this.sueltaSinSonar = 0;
      return;
    }
    this.sueltaSinSonar += dt;
    if (this.sueltaSinSonar <= LO_QUE_SUELTA_COMO_MUCHO) return;
    this.de.boca.retirar(sueltaLaPista);
    this.sueltaSinSonar = 0;
  }

  /**
   * Lo que se lleva esperando detrás de cada uno, en cada paso. **Solo cuenta
   * el rato en que lo único que te tiene en la roja es la fila** —ni la pista
   * ocupada, ni la estela, ni uno que llega— **y el canal está libre** (H107c).
   *
   * La red es para el de delante al que la frecuencia no da su salida
   * pudiendo dársela. Contaba también lo que esperabais los dos por lo mismo:
   * en Encarnación, uno remontando la pista doscientos cuarenta segundos con
   * el de delante y tú detrás, y al dejarla libre la paciencia ya se había
   * gastado y la verde era para ti, antes que él. Y con el canal ocupado la
   * frecuencia no le puede decir nada a nadie: en el banco de La Palma, a
   * ×12, de los 182 s de roja 144 fueron con voz sonando.
   */
  private contarLaFila(dt: number, ahora: Omit<Momento, "esperandoLaPista">): void {
    if (ahora.fase !== "esperando") {
      this.esperandoTrasDe.clear();
      return;
    }
    const fila = this.enLaFila;
    for (const m of [...this.esperandoTrasDe.keys()])
      if (!fila.includes(m)) this.esperandoTrasDe.delete(m);
    if (!fila.length) return;
    const cuenta =
      !ahora.instructorHablando &&
      !ahora.canalOcupado &&
      this.piezasDeLaPistaDeOtros.every((p) => SOLO_LA_FILA.has(p));
    for (const m of fila)
      this.esperandoTrasDe.set(m, (this.esperandoTrasDe.get(m) ?? 0) + (cuenta ? dt : 0));
  }

  /**
   * **La salida de delante cuya estela todavía se espera**: su matrícula, o
   * `null`. Dos minutos detrás de una más pesada, contados desde que se fue al
   * aire (Doc 4444, 5.8.3.1). Ver `separacionDeSalida`.
   */
  get esperaPorEstela(): string | null {
    if (!this.conTorre || !this.de.miEstela) return null;
    const ultima = this.de.trafico()?.ultimaSalida?.();
    if (!ultima) return null;
    const espera = separacionDeSalida(ultima.estela, this.de.miEstela());
    return ultima.hace < espera ? ultima.matricula : null;
  }

  /**
   * **Los que no dejan darte la pista** (H94), vistos por última vez, y lo que
   * llevas esperando por ellos, s. Se mira dos veces por segundo, parado en la
   * doble raya. Ver `estorbanTuSalida` en `world/trafico.ts`.
   */
  private estorbos: readonly QuienEstorbaTuSalida[] = [];
  private esperandoPorEllos = 0;
  private mirarEstorbos = 0;

  /** Los mismos, con la red de `LO_QUE_SE_ESPERA_POR_QUIEN_LLEGA`. */
  private get estorbanTuSalida(): readonly QuienEstorbaTuSalida[] {
    if (!this.conTorre || this.esperandoPorEllos > LO_QUE_SE_ESPERA_POR_QUIEN_LLEGA) return [];
    return this.estorbos;
  }

  /** Quién estorba, en cada paso de la roja. */
  private contarLosQueLlegan(dt: number, fase: string): void {
    if (fase !== "esperando" || !this.conTorre) {
      this.estorbos = [];
      this.esperandoPorEllos = 0;
      this.mirarEstorbos = 0;
      return;
    }
    this.mirarEstorbos -= dt;
    if (this.mirarEstorbos <= 0) {
      this.mirarEstorbos = 0.5;
      this.estorbos = this.de.trafico()?.estorbanTuSalida?.() ?? [];
    }
    if (this.estorbos.length) this.esperandoPorEllos += dt;
  }

  /** Si hay alguien de la calle parado detrás de ti. Ver `pistaDeOtros`. */
  private get teEsperanEnLaCalle(): boolean {
    return (this.de.trafico()?.esperanPorTi?.().length ?? 0) > 0;
  }

  /**
   * **Y por qué**, para decirlo. La luz roja podía durar tres minutos y solo
   * se oía «esperá acá» y «hold short»: una espera larga sin explicación, que
   * a los cuatro años es un juego que se ha colgado. La fraseología de verdad
   * dice el motivo —«hold short, landing traffic»—, y la instructora lo cuenta
   * en castellano en los peldaños de abajo.
   *
   * Si hay uno que aterriza y otro alineado, manda el que aterriza: es el que
   * viene, y el alineado no sale hasta que él la deje.
   */
  get porQueEsperas(): PorQueEsperas | null {
    return this.porQueEsperasDe?.porque ?? null;
  }

  /**
   * **Lo mismo, con quién**: la matrícula del avión por el que se espera, si
   * se sabe. Es lo que permite decir el porqué una vez **por avión** —el
   * segundo que llega a la final es otro porqué, aunque se llame igual— y
   * comprobar que el avión que se nombra está en el mundo. Ver
   * `explicarSiCambiaElPorque` en `game.ts`.
   */
  get porQueEsperasDe(): EsperaPor | null {
    if (!this.conTorre) return null;
    const ocupan = this.de.radio.ocupanLaPista;
    const aterriza = ocupan.find(
      (o) => o.orden === "torre.clearedLand" || o.orden === "otro.final",
    );
    if (aterriza) return { porque: "aterriza", matricula: aterriza.matricula };
    const alineado = ocupan.find((o) => o.orden === "torre.lineUpWait");
    if (alineado) return { porque: "despega", matricula: alineado.matricula };
    // Y el primero de la fila de salida, con tu número. Ver `salenAntes`.
    const fila = this.salenAntes;
    if (fila.length)
      return { porque: "fila", matricula: fila[0] ?? null, numero: fila.length + 1 };
    // Y quien espera detrás de ti en la calle única no va primero: ver
    // `teEsperanEnLaCalle`.
    if (
      this.conCalleUnica &&
      this.de.radio.alguienEnLaCalle &&
      !this.teEsperanEnLaCalle
    )
      return { porque: "despega", matricula: this.de.radio.quienEstaEnLaCalle() };
    // Encima sin tenerla es el que ya corre su despegue. Ver `pistaDeOtros`.
    const encima = this.de.trafico()?.ocupanLaPista?.() ?? [];
    if (encima.length) return { porque: "despega", matricula: encima[0] ?? null };
    const estela = this.esperaPorEstela;
    if (estela) return { porque: "estela", matricula: estela };
    // Y el que viene por la base, que todavía no ha cantado final.
    const [estorba] = this.estorbanTuSalida;
    if (estorba) return { porque: estorba.llega ? "aterriza" : "despega", matricula: estorba.matricula };
    return null;
  }

  /**
   * **Detrás de quién puede la torre dejarte alinear ya** (H115): la
   * matrícula del que aterriza, o `null`.
   *
   * La roja más larga de Pettirossi con el JAZ 20 era ésta: saliendo por una
   * intersección, uno a cinco kilómetros y medio que viene a aterrizar no
   * deja salir —hay que pasar el final de la pista antes de que él cruce su
   * umbral (Doc 4444, 7.10.1)—, y la torre retiene, que está bien. Pero
   * después él toca, pasa por delante de tu intersección y rueda uno o dos
   * kilómetros frenando suave, y te dejaba en la roja otro minuto y medio,
   * hasta que dejaba la pista: 177 s, dos veces, en las rondas de las tandas
   * 29 y 35. Lo que hace una torre en cuanto ha pasado por delante es la
   * autorización condicional: «behind the landing traffic, line up and wait,
   * behind», y el despegue cuando la deja.
   *
   * Y con sus condiciones, que son las del Doc 4444 (capítulo 12, las
   * autorizaciones condicionales): una sola condición y de un solo
   * movimiento, el primero que pasa por delante de ti; con él visto por la
   * torre y por quien vuela, y por radio, que es como se colaciona (DINAC
   * R11, 3.7.3.1.1). Así que solo si:
   *
   * - hay torre que hable contigo —un AFIS no hace esperar a nadie en el eje—
   *   y te queda radio;
   * - esperas por uno que aterriza, y **toda la roja es él**: en la frecuencia
   *   y encima de la pista no hay nadie más, ni fila, ni estela, ni otro que
   *   llega, ni la calle única ocupada;
   * - **nadie más vuela la final**: un segundo en final corta tiene la pista
   *   antes que tú;
   * - y **ya ha pasado por delante de tu punto de espera**: desde una
   *   intersección, rodando por delante de ella; desde la cabecera, ya en el
   *   suelo. Ver `pasoPorDelante` en `world/trafico.ts`;
   * - **y se le ve**: a no más de la visibilidad del campo de ti. Lo que ve la
   *   torre se da por lo mismo: el juego no tiene la torre en otro sitio que
   *   el campo.
   */
  get condicionalDetrasDe(): string | null {
    if (!this.conTorre || this.de.afis?.() || this.de.sinRadio?.()) return null;
    const trafico = this.de.trafico();
    const donde = this.de.tuSitio?.();
    if (!trafico?.pasoPorDelante || !donde) return null;
    const por = this.porQueEsperasDe;
    const m = por?.porque === "aterriza" ? por.matricula : null;
    if (!m) return null;
    if (this.de.radio.ocupanLaPista.some((o) => o.matricula !== m)) return null;
    if ((trafico.ocupanLaPista?.() ?? []).some((otro) => otro !== m)) return null;
    if (this.piezasDeLaPistaDeOtros.some((p) => !SOLO_EL_QUE_ATERRIZA.has(p))) return null;
    for (const otro of this.de.radio.matriculas)
      if (otro !== m && trafico.enFinal(otro) !== null) return null;
    return trafico.pasoPorDelante(m, donde.x, donde.z, this.de.vista?.()) ? m : null;
  }

  /**
   * **Detrás de quién esperas con la condicional dada**, o `null`. Mientras
   * tanto la pista te la han dado para entrar y alinearte, y no para
   * despegar: la lámpara destella y el despegue espera a que él la deje. Ver
   * `luzDeLaSalida` y `Vuelo.detrasDe`.
   */
  get esperasDetrasDe(): string | null {
    return this.detrasDe;
  }

  /**
   * **La condicional, en cada paso, antes del de tu vuelo** (H115). En la
   * doble raya se mira entera cada vez —si llega otro a la final antes de que
   * la pista sea tuya, ya no vale—; dada, se queda hasta que el que aterriza
   * deja la pista, en la frecuencia y en el dibujo, y su «pista libre» ha
   * sonado. O hasta que ya no estés saliendo. Ver `condicionalDetrasDe`.
   */
  mirarLaCondicional(
    fase: string,
    /**
     * Y si quien pregunta puede darla: con su frase en el idioma de quien
     * juega, y sin un remonte por delante. Solo se pregunta si toca. Ver
     * `avanzarPlan` en `game.ts`.
     */
    puede: () => boolean = () => true,
  ): void {
    if (!DETRAS_DEL_QUE_ATERRIZA.has(fase)) {
      this.detrasDe = null;
      return;
    }
    if (fase === "esperando") {
      const m = this.condicionalDetrasDe;
      this.detrasDe = m && puede() ? m : null;
      return;
    }
    const m = this.detrasDe;
    if (!m) return;
    const sigue =
      this.de.radio.ocupanLaPista.some((o) => o.matricula === m) ||
      (this.de.trafico()?.ocupanLaPista?.() ?? []).includes(m) ||
      this.de.boca.esperaAlguna(sueltaLaPista);
    if (!sigue) this.detrasDe = null;
  }

  /** Los segundos que te faltan para el umbral, si vuelas la final y te pueden hablar; si no, `null`. */
  private get alUmbralEnFinal(): number | null {
    if (this.de.sinRadio?.()) return null;
    const llegada = this.de.tuLlegada?.() ?? null;
    return llegada?.donde === "final" ? llegada.segundos : null;
  }

  /**
   * **Si la pista te va a quedar libre antes del umbral** (H96), con el margen
   * de `LIBRE_ANTES_DEL_UMBRAL`. Al llegar a la decisión con alguien en ella te
   * mandaba al aire siempre, aunque la estuviera dejando. Una torre te dice que
   * sigas y te da el permiso por debajo: se autoriza con seguridad razonable de
   * que al cruzar el umbral el de delante la habrá dejado (OACI, Doc 4444,
   * 7.10.2; AMC18 ATS.TR.210(a)(3)); y el AIP de España lo publica para Tenerife
   * Sur y Barajas: «Even if the runway is temporarily occupied by other traffic,
   * landing clearance may be issued» (AD 2-GCTS, 20.2). Se mira en cada paso,
   * así que si deja de estar claro, al aire; y a esos segundos del umbral, o
   * está libre, o al aire.
   */
  private get quedaLibreATiempo(): boolean {
    const alUmbral = this.alUmbralEnFinal;
    const falta = alUmbral === null ? undefined : this.de.trafico()?.libreDentroDe?.(alUmbral);
    return alUmbral !== null && falta !== undefined && falta + LIBRE_ANTES_DEL_UMBRAL <= alUmbral;
  }

  /** Si el que iba delante ya aterrizó y dejó la pista, aunque no lo haya cantado. */
  private yaLaDejo(matricula: string): boolean {
    const trafico = this.de.trafico();
    if (!trafico?.ocupanLaPista || !trafico.dibujado?.(matricula)) return false;
    return (
      trafico.enFinal(matricula) === null && !trafico.ocupanLaPista().includes(matricula)
    );
  }

  /** Si algún avión dibujado está encima de la pista. Ver `ocupanLaPista`. */
  private get ocupadaEnElDibujo(): boolean {
    return (this.de.trafico()?.ocupanLaPista?.().length ?? 0) > 0;
  }

  /**
   * **El tráfico que conoce quien informa**, para un AFIS: el porqué de la
   * espera si lo hay, y si no, uno que viene a aterrizar aunque todavía vaya
   * por el viento en cola, o uno que rueda hacia la pista. `null` es «sin
   * tráfico conocido», que un AFIS solo dice cuando es verdad.
   *
   * Una torre no lo necesita: te deja en la roja o te da la verde, y el
   * porqué va con la roja. Un AFIS no te para, así que lo que te da es esto,
   * y con esto decidís vos. Ver `DICE_UN_AFIS` en `audio/torre.ts`.
   */
  get traficoConocido(): PorQueEsperas | null {
    return this.traficoConocidoDe?.porque ?? null;
  }

  /** Lo mismo, con la matrícula de quien se informa. Ver `porQueEsperasDe`. */
  get traficoConocidoDe(): EsperaPor | null {
    if (this.de.privado()) return null;
    const porQue = this.porQueEsperasDe;
    if (porQue) return porQue;
    const viene = this.de.radio.quienViene();
    if (viene) return { porque: "aterriza", matricula: viene };
    const enLaCalle = this.de.radio.quienEstaEnLaCalle();
    if (enLaCalle) return { porque: "despega", matricula: enLaCalle };
    return null;
  }

  /**
   * Si estás **esperando a que te den la pista**: en el punto de espera con
   * la lámpara de la torre, o de número dos en final. Ver
   * `Momento.esperandoLaPista`.
   */
  esperandoLaPista(fase: string): boolean {
    return (
      (fase === "esperando" && this.de.torre()) ||
      (fase === "final" && this.numeroDos !== null) ||
      /*
       * **Y alineándote detrás del que aterriza** (H115): lo que se espera es su
       * «pista libre», y en estas fases la frecuencia calla; sin esto no la
       * decía nunca y el despegue no llegaba. Ver `mirarLaCondicional`.
       */
      (this.detrasDe !== null && DETRAS_DEL_QUE_ATERRIZA.has(fase))
    );
  }

  /** El que va delante de ti en final, si eres el número dos. */
  get vaDelante(): string | null {
    return this.numeroDos;
  }

  /** Si la pista es tuya ahora mismo: su fase, y que no seas el número dos. */
  laPistaEsTuya(fase: string): boolean {
    return PISTA_TUYA.has(fase) && this.numeroDos === null;
  }

  /**
   * **Pasa el tiempo en la frecuencia y en su dibujo**, y devuelve lo que se
   * oye ahora, o `null`. Quien lo dice lo pone el juego, con su voz.
   *
   * Tres cosas y en este orden. Los que llegaron a la decisión sin permiso se
   * fueron al aire, y la frecuencia lo apunta **antes de hablar**: si no, en
   * ese mismo paso podía autorizarle a aterrizar a uno que ya se estaba
   * yendo. Ver `seFueAlAire` en `flight/radio.ts`. Luego habla quien toque.
   * Y lo primero que se hace con una llamada es **colocar a quien la hace**,
   * antes de decidir cómo suena, porque eso es lo que la vuelve verdad: se
   * anuncia y el avión está ahí.
   */
  oir(
    dt: number,
    ahora: Omit<Momento, "esperandoLaPista">,
  ): Transmision | null {
    this.reloj += dt;
    this.contarLaFila(dt, ahora);
    this.contarLosQueLlegan(dt, ahora.fase);
    this.soltarLoQueNoSuena(dt, ahora.fase);
    const momento: Momento = {
      ...ahora,
      esperandoLaPista: this.esperandoLaPista(ahora.fase),
      calleOcupada: this.conCalleUnica ? (USAN_LA_CALLE[ahora.fase] ?? null) : null,
      delanteEnLaFila: ahora.fase === "esperando" ? this.salenAntes : undefined,
      retenidos: this.retenidos(dt),
    };
    const trafico = this.de.trafico();
    let alAire: Transmision | null = null;
    /*
     * **Y al que llega a la decisión sin su permiso con la pista libre, se le
     * da ahora**, dicho si la frecuencia puede y callado si no. Ver
     * `autorizarAlLlegar` en `flight/radio.ts`.
     */
    let autorizado: Transmision | null = null;
    const tuya = this.laPistaEsTuya(ahora.fase);
    const alLlegar = (m: string): boolean => {
      const dado = this.de.radio.autorizarAlLlegar(m, momento, tuya);
      if (dado === null) return false;
      if (dado !== "callado") autorizado = dado;
      return true;
    };
    const alAireYa = trafico?.paso(dt, alLlegar) ?? [];
    this.retirarLosQueNoEstan();
    for (const m of alAireYa) {
      const dice = this.de.radio.seFueAlAire(m, momento);
      /*
       * **Y al que tenía el permiso se le dice, siempre**: se oyó su «cleared
       * to land», y lo que lo anula no puede quedarse sin decir. Va por donde
       * va lo que le quita la pista a otro, en `mando`. Ver `seFueAlAire`.
       */
      if (dice?.quitaPermiso) {
        trafico?.anuncia(m, dice.clave, false);
        this.de.decirAOtro(dice);
      } else alAire = dice ?? alAire;
    }
    const dice = this.de.radio.update(dt, momento) ?? alAire ?? autorizado;
    /*
     * Y al que la torre retiene, en su puesto y quieto: la marca de su
     * «rodando» lo sacaría a rodar. Ver `RETENIDO` en `flight/radio.ts`.
     */
    if (dice)
      trafico?.anuncia(
        dice.de.matricula,
        dice.enSuPuesto ? RETENIDO : dice.clave,
        this.de.radio.puedeAterrizar(dice.de.matricula),
      );
    /*
     * **Y lo que se dice de alguien, se dice de alguien que está.** Si después
     * de colocarle el dibujo no lo tiene —una llamada sin marca, un camino que
     * no se pudo trazar—, la frase no suena y ese avión deja la frecuencia:
     * una radio que nombra a quien no está en el mundo es la que enseña que
     * la radio es un adorno.
     */
    if (dice && trafico?.dibujado && !trafico.dibujado(dice.de.matricula)) {
      this.de.radio.retirar(dice.de.matricula);
      return null;
    }
    return dice && this.pedirElPowerBack(dice);
  }

  /** Los que pidieron el power-back y esperan la respuesta de la torre (H166). */
  private readonly pidieronElPowerBack = new Set<string>();

  /**
   * **El power-back del tráfico, pedido y autorizado** (H166). El turbohélice que sale marcha atrás de un «R» de Los
   * Rodeos no anuncia que rueda: pide el power-back, «solicito power-back», y la torre se lo da, «power-back approved»,
   * en el sitio de la llamada con la que sale y de lo primero que le contesta («hold short of the runway»). Es la
   * petición y el permiso «in real time» de la casilla 20.1.2 H; la marca que le mueve es la de siempre, ya puesta. Sin
   * oírlo, sale igual pasada su red (`RED_DEL_POWER_BACK`).
   */
  private pedirElPowerBack(dice: Transmision): Transmision {
    const m = dice.de.matricula;
    const trafico = this.de.trafico();
    if (dice.voz === "otro" && (dice.clave === EMPIEZA_A_RODAR || dice.clave === CON_SALUDO) && trafico?.pideElPowerBack?.(m)) {
      this.pidieronElPowerBack.add(m);
      return { ...dice, clave: dice.clave === CON_SALUDO ? PIDE_EL_POWER_BACK_CON_SALUDO : PIDE_EL_POWER_BACK };
    }
    if (dice.voz === "torre" && dice.clave === "torre.holdShort" && this.pidieronElPowerBack.delete(m)) {
      trafico?.autorizarElPowerBack?.(m);
      return { ...dice, clave: "torre.powerBack" };
    }
    return dice;
  }

  /**
   * **Quien la radio ya nombró y el dibujo ya no tiene, deja la frecuencia.**
   *
   * El dibujo retira a quien se cansa de esperar en su doble raya —ver
   * `OLVIDO_ESPERANDO` en `world/trafico.ts`— o se queda quieto en la pista,
   * y no se lo decía a nadie: la frecuencia seguía con él y la torre te dejaba
   * en la roja por un avión que ya no estaba, para darle la salida minutos
   * después y verlo aparecer «de la nada» a mitad de pista, ya corriendo. Se
   * mira en cada paso, antes de que nadie hable, y también antes de darte la
   * pista. Sin dibujo —las pruebas que no lo montan— no se mira nada.
   */
  private retirarLosQueNoEstan(): void {
    const trafico = this.de.trafico();
    if (!trafico?.dibujado) return;
    for (const m of this.de.radio.aMedias)
      if (!trafico.dibujado(m)) this.de.radio.retirar(m);
  }

  /**
   * Quién va **delante de ti en final con su permiso**, o `null`.
   *
   * El permiso lo dice la frecuencia y dónde está lo dice el dibujo: tiene que
   * verse volando la final —ya girado de la base— o en la pista, y más cerca
   * del umbral que tú. Ver `vaDelante` en `flight/radio.ts`.
   */
  private quienVaDelante(): string | null {
    const trafico = this.de.trafico();
    if (!trafico) return this.de.radio.vaDelante();
    const mio = this.de.alUmbral();
    return this.de.radio.vaDelante((m) => {
      const suyo = trafico.enFinal(m);
      return suyo !== null && suyo < mio;
    });
  }

  /**
   * **La pista pasa a ser tuya: se le quita a quien la tuviera.**
   *
   * Dos cosas, y en este orden:
   *
   * - Lo que la torre les dio a los demás y todavía espera turno en la boca
   *   **ya no se dice**. La frecuencia dejaba de dar la pista en cuanto era
   *   tuya, pero una orden dada un segundo antes podía esperar hasta doce
   *   —`CADUCA_LA_ORDEN`— y tu autorización, en `mando`, se le colaba
   *   delante: en Pettirossi se oyó tu «cleared to land» y seis segundos y
   *   medio después un «line up and wait» a otro. Ver `daLaPistaAOtro`.
   * - Y al que la ocupaba —alineado en el eje, autorizado a aterrizar, o
   *   cantando final sin permiso— la torre le dice que despegue o que se vaya
   *   al aire, **antes** de dártela a ti. Ver `despejarLaPista` en
   *   `flight/radio.ts`.
   *
   * **Menos al que va delante en final con su permiso**, llegando tú a
   * aterrizar: ése aterriza primero, y tú quedas de número dos hasta que la
   * deja libre. Mandarlo al aire en final corta para dártela a ti no lo hace
   * ninguna torre. Ver `quienVaDelante`.
   *
   * Saliendo, esto no manda a nadie al aire: la lámpara no se pone verde
   * mientras alguien ocupa la pista —ver `pistaDeOtros`—, así que al llegar
   * aquí ya está libre. Solo queda para quien entra sin pasar por la lámpara.
   *
   * Se dibuja todo y **se dice una**: la que anula un permiso que se oyó, si
   * la hay. Ver `laQueSeDice`. Y se dice **siempre**, también con la boca
   * ocupada: callarla dejaba oír el «cleared to land» del otro y enseguida el
   * tuyo por la misma pista, sin nada entre medias. Lo que no puede pasar es
   * que tu autorización caduque detrás de ella, y por eso la tuya no se pide
   * hasta que ésta empieza a sonar: ver `despejeSinDecir`.
   */
  alSerTuya(fase: string): void {
    this.de.boca.retirar(daLaPistaAOtro);
    // En un campo sin torre no hay frecuencia a la que quitarle nada.
    if (this.de.privado()) return;
    // A quien no está no se le quita nada: ver `retirarLosQueNoEstan`.
    this.retirarLosQueNoEstan();
    this.numeroDos =
      fase === "final" && this.de.torre() ? this.quienVaDelante() : null;
    /*
     * **Y al que aterriza delante de ti con la condicional, nada** (H115): la
     * pista te la dan para entrar detrás de él, y sigue siendo suya hasta que
     * la deja. Mandarle al aire con las ruedas en el suelo no lo hace nadie.
     * Ver `mirarLaCondicional`.
     */
    const respetar = this.numeroDos ?? (fase === "final" ? null : this.detrasDe);
    /*
     * **Y al de la calle, la salida con la pista libre.** La frecuencia da
     * por suelta la pista en cuanto dice «cleared for take-off», y el que lo
     * recibió todavía la corre su medio minuto largo: eso solo lo sabe el
     * dibujo. De Los Rodeos a La Gomera, el que esperaba en la doble raya
     * recibía su salida al entrar tú en final y entraba detrás del que
     * despegaba: «dos encima de la pista», más de cuatrocientas muestras.
     * Con otro encima espera en su doble raya sin perder el turno, que es lo
     * que se hace de verdad: la pista es de uno por vez.
     */
    /*
     * **Y lo mismo con el que espera en una doble raya de tu salida**, en un
     * campo con más calles: está donde vas a dejar la pista, y o se va antes
     * o no la dejas. Ver `enTuSalida` en `world/trafico.ts`.
     */
    const enTuSalida = this.de.trafico()?.enTuSalida?.() ?? [];
    const laCalle = this.ocupadaEnElDibujo
      ? false
      : this.conCalleUnica
        ? this.losDeLaCalleQueSeVanAntes()
        : this.conTorre && enTuSalida;
    const dichas = this.de.radio.despejarLaPista(respetar, laCalle);
    const trafico = this.de.trafico();
    for (const dice of dichas)
      trafico?.anuncia(
        dice.de.matricula,
        dice.clave,
        this.de.radio.puedeAterrizar(dice.de.matricula),
      );
    const dice = laQueSeDice(dichas);
    if (dice) this.despejeSinDecir = this.de.decirAOtro(dice);
  }

  /**
   * **Los de la única calle a los que les da tiempo a irse antes que tú**, o
   * `true` —todos los de la calle, como antes— si el dibujo no lo sabe.
   *
   * Se le daba la salida al de la calle sin mirar cuánto tardaba en irse, y
   * en un campo de una sola calle eso puede ser remontar la pista entera. En
   * La Gomera, llegando por la ruta del plan, la torre te ve en el tramo
   * final, a unos diez kilómetros: al de la doble raya de la A le sonaba
   * «runway free for take-off» en ese mismo instante, remontaba mil metros
   * a paso de calle, daba la vuelta y despegaba más de tres minutos después,
   * con tu avión ya en la decisión y la pista ocupada. Nadie que oye a otro
   * en final a cinco millas entra a remontar: espera, y lo de tu salida lo
   * cuenta quien informa. Es la misma cuenta que la de `enTuSalida`.
   */
  private losDeLaCalleQueSeVanAntes(): boolean | string[] {
    const trafico = this.de.trafico();
    if (!trafico?.seVaAntesQueTu) return true;
    return this.de.radio.matriculas.filter((m) => trafico.seVaAntesQueTu!(m));
  }

  /**
   * **Y al que espera en una doble raya de tu salida, la pista en cuanto
   * esté libre**, mientras le dé tiempo a irse antes de que llegues.
   *
   * Al darte la pista se le da también —ver `alSerTuya`—, pero solo si en
   * ese momento nadie la ocupa: en Pilar, con otro todavía corriendo su
   * despegue al entrar tú en final, el de la doble raya se quedaba en ella
   * toda tu toma, y al dejar la pista pasabas a su lado. Se le da en cuanto
   * se puede, como al primero de la fila, y si ya no le da tiempo no se le
   * da: ver `enTuSalida` en `world/trafico.ts`.
   */
  private despejarTuSalida(): void {
    if (!this.conTorre || this.numeroDos || this.ocupadaEnElDibujo) return;
    const trafico = this.de.trafico();
    const pendientes = (trafico?.enTuSalida?.() ?? []).filter((m) =>
      this.de.radio.vaASalir(m),
    );
    if (!pendientes.length) return;
    const dichas = this.de.radio.despejarLaPista(null, pendientes);
    for (const dice of dichas)
      trafico?.anuncia(dice.de.matricula, dice.clave, this.de.radio.puedeAterrizar(dice.de.matricula));
    const dice = laQueSeDice(dichas);
    if (!dice) return;
    const clave = this.de.decirAOtro(dice);
    // Y tu permiso, si todavía no se dio, detrás del suyo.
    if (this.aterrizajeSinAutorizar) this.despejeSinDecir = clave;
  }

  /**
   * **El que tapa tu salida, visto con tiempo.** Ver `flight/salida-tapada.ts`.
   *
   * En cada paso, mientras vienes a aterrizar —por el circuito o por la
   * final—, se mira a los que ruedan o esperan en una doble raya de tu salida:
   *
   * - **si le da tiempo a irse antes que tú**, la torre le da la pista en
   *   cuanto está libre, también contigo en el viento en cola: no espera a
   *   que entres en final para dársela, que entonces ya no le da tiempo. En
   *   la final lo hace `despejarTuSalida`, como antes;
   * - **si no**, te retrasa a ti —una vuelta— o, si ya no hay sitio, te manda
   *   al aire, y le da la pista a él en cuanto queda libre. Un AFIS te lo
   *   cuenta, y en la final la instructora propone irse.
   *
   * Una cosa por vez: mientras dura lo pedido no se pide otra. Y con su red.
   */
  private mirarTuSalida(fase: string): void {
    const dt = this.reloj - this.relojDeTuSalida;
    this.relojDeTuSalida = this.reloj;
    const trafico = this.de.trafico();
    if (!trafico?.tapanTuSalida || this.de.privado() || !this.de.torre()) {
      this.tapada = null;
      return;
    }
    // Solo los que la frecuencia tiene: a uno sin vuelo no se le da la pista.
    const tapan = trafico
      .tapanTuSalida()
      .filter((q) => this.de.radio.indicativoDe(q.matricula) !== null);
    const llegada = this.de.tuLlegada?.() ?? null;
    /*
     * **Y sin radio, los que llegan ceden el turno al que ya te mandó al aire**
     * (H102). Se le da la pista en cuanto queda libre (H100), pero en
     * Encarnación remontarla le lleva más de cinco minutos, y con alguien
     * llegando cada pocos a menudo no quedaba un hueco así: esperaba en su raya
     * hasta que volvías, y la lámpara te daba otra roja por él. A quien no oye no se le
     * puede pedir nada, y al que oye sí: «aircraft which are in contact with the
     * controller may be instructed by the controller to give way» (OACI, Doc
     * 4444, 7.7.3.1). Ver `suTurnoDeSalir` en `world/trafico.ts`.
     */
    if (this.de.sinRadio?.() && !this.enTierra) {
      const cede = tapan.find((q) => this.alAirePorEnEstaLlegada.has(q.matricula));
      if (cede) trafico.cederleElTurno?.(cede.matricula);
    }
    if (this.tapada) {
      this.seguirConTuSalida(dt, tapan, llegada);
      return;
    }
    if (this.enTierra) {
      this.vueltasEnEstaLlegada = 0;
      this.retrasoEnEstaLlegada = 0;
      this.retenidosEnEstaLlegada.clear();
      this.alAirePorEnEstaLlegada.clear();
    }
    if (!llegada) return;
    const quien = this.de.afis?.() ? "afis" : "torre";
    for (const q of tapan) {
      if (seVaAntes(llegada, q)) {
        if (fase !== "final") this.darleLaPista(q);
        continue;
      }
      /*
       * **Y al que ya te mandó al aire, la pista en cuanto quede libre**, le dé
       * tiempo o no (H100). Se le daba mientras durara la orden de irte, que se
       * levanta al subir: si en ese rato la pista no estaba libre, ya solo se
       * le daba si se iba antes que tú, y con la remontada de cinco minutos de
       * Encarnación eso no pasa nunca. «Sale él y vuelves por el circuito» es
       * que salga mientras das la vuelta. Si a tu final todavía está en la
       * pista, lo que toca es lo de la pista ocupada; y si sigue en su raya,
       * otra vez lo de aquí.
       */
      if (fase !== "final" && this.alAirePorEnEstaLlegada.has(q.matricula)) {
        this.darleLaPista(q);
        continue;
      }
      // Pasada la red, ya no se te retrasa más: se aterriza.
      if (this.retrasoEnEstaLlegada > RED_DE_LA_SALIDA) continue;
      const teOyen = !this.de.sinRadio?.();
      const remedio = remedioParaTuSalida(llegada, q, quien, this.vueltasEnEstaLlegada, teOyen);
      /*
       * **Retenido en su doble raya**: no se le da la pista —ni aquí, ni en
       * `despejarTuSalida`, que cuenta lo mismo— y a ti no se te pide nada.
       * Se cuenta una vez por avión y llegada, para el banco.
       */
      /*
       * **Ya en la pista**: ya no tapa tu salida, la ocupa, y lo que toca es
       * que se vaya. Se le da la salida si no la tiene, y tú sigues; si al
       * llegar a la decisión todavía está, te manda al aire la pista ocupada.
       */
      if (remedio === "despegar") {
        this.darleLaPista(q);
        continue;
      }
      if (remedio === "retener") {
        if (!this.retenidosEnEstaLlegada.has(q.matricula)) {
          this.retenidosEnEstaLlegada.add(q.matricula);
          this.porTuSalida.retenidos++;
        }
        continue;
      }
      if (remedio === "aviso") {
        this.avisarDeTuSalida(q.matricula, llegada);
        continue;
      }
      if (remedio === "vuelta" && this.de.darteUnaVuelta) {
        const quitoElPermiso = this.aterrizajeSinAutorizar || this.enFinal;
        this.tapada = {
          por: q.matricula,
          como: "vuelta",
          girado: 0,
          rumbo: this.de.rumbo?.() ?? null,
          lleva: 0,
          quitoElPermiso,
          alPedirla: llegada.segundos,
        };
        this.porTuSalida.vueltas++;
        /*
         * Tu permiso, si lo había, deja de valer: «orbit» es no aterrizar
         * todavía. Se pide otra vez al volver a la final —ver
         * `pedirAterrizaje`—, o al dejar de esperarla si no se salió de ella.
         */
        if (quitoElPermiso) this.de.retirarteElPermiso?.();
        this.aterrizajeSinAutorizar = false;
        this.de.darteUnaVuelta(q.matricula);
        return;
      }
      if (remedio === "alAire" && this.de.mandarteAlAirePorTuSalida && !this.de.mandanFrustrar?.()) {
        this.tapada = {
          por: q.matricula,
          como: "alAire",
          girado: 0,
          rumbo: null,
          lleva: 0,
          quitoElPermiso: true,
          alPedirla: llegada.segundos,
        };
        this.porTuSalida.alAire++;
        this.alAirePorEnEstaLlegada.add(q.matricula);
        this.aterrizajeSinAutorizar = false;
        this.despejeSinDecir = null;
        this.alAireEnEstaFinal = true;
        const por = q.matricula;
        /*
         * La orden se levanta cuando él se ha ido, y con su red: si no llega
         * a irse —un aterrizaje detrás de otro—, a los siete minutos se
         * levanta igual, que una orden puesta para siempre es un juego colgado.
         */
        const sigue = (): boolean =>
          this.tapada?.como === "alAire" &&
          this.tapada.lleva < RED_DE_LA_SALIDA &&
          this.sigueSinIrse(por);
        this.de.mandarteAlAirePorTuSalida(llegada.alto, por, sigue);
        return;
      }
    }
  }

  /** Lo pedido por tu salida, mientras dura. Ver `mirarTuSalida`. */
  private seguirConTuSalida(
    dt: number,
    tapan: readonly QuienTapaTuSalida[],
    llegada: TuLlegadaALaPista | null,
  ): void {
    const t = this.tapada!;
    t.lleva += dt;
    this.retrasoEnEstaLlegada += dt;
    if (t.como === "vuelta") {
      const rumbo = this.de.rumbo?.();
      if (rumbo !== undefined) {
        if (t.rumbo !== null) t.girado += giradoEntre(t.rumbo, rumbo);
        t.rumbo = rumbo;
      }
      const dada = t.girado >= VUELTA_HECHA;
      /*
       * **Y quien no la da y sigue hacia la pista**, ya en la final corta,
       * ya no la va a dar: se deja de esperar y se mira otra vez, que desde
       * ahí lo que queda es el permiso o irse al aire. Sin esto la vuelta
       * pedida tapaba lo de después hasta tocar. Ver `noLaEstaDando`.
       */
      const sinDarla = noLaEstaDando(llegada, t.girado, t.alPedirla);
      // Y sin radio desde que se pidió, no se espera a que la dé quien no la oyó.
      if (dada || sinDarla || t.lleva > TOPE_DE_LA_VUELTA || this.de.sinRadio?.()) {
        this.vueltasEnEstaLlegada++;
        this.tapada = null;
        /*
         * **Y el permiso que se cayó al pedirla se vuelve a pedir** (H98), si
         * se sigue en la misma final. Solo lo pedía entrar en ella: quien no
         * daba la vuelta llegaba a la decisión sin permiso y sin orden, con
         * radio y sin ella. Si la final se dejó dándola, se pide al volver.
         */
        if (t.quitoElPermiso && this.enFinal && !this.alAireEnEstaFinal)
          this.aterrizajeSinAutorizar = true;
        this.de.acabarTuVuelta?.(dada);
        return;
      }
    } else if (!this.de.mandanFrustrar?.()) {
      // La orden se levantó —subiendo, alejándote o tocando—: lo de después, de cero.
      this.tapada = null;
      return;
    }
    const suyo = tapan.find((q) => q.matricula === t.por);
    if (suyo) this.darleLaPista(suyo);
  }

  /**
   * **Si el que tapaba tu salida todavía no se ha ido**: sigue con su salida
   * por delante en la frecuencia, o está encima de la pista. Es lo que
   * sostiene la orden de irse al aire: se levanta cuando sale. Ver
   * `mandarIrsePorTuSalida` en `flight/la-aproximacion.ts`.
   */
  private sigueSinIrse(matricula: string): boolean {
    const trafico = this.de.trafico();
    if (trafico?.dibujado && !trafico.dibujado(matricula)) return false;
    return (
      this.de.radio.vaASalir(matricula) ||
      (trafico?.ocupanLaPista?.() ?? []).includes(matricula)
    );
  }

  /**
   * **Un AFIS te cuenta quién hay en tu salida**, una vez por avión, y en la
   * final la instructora propone irse al aire. No le da la pista a nadie: si
   * te vas, tu llegada vuelve a estar lejos y él sale, que es lo que haría
   * quien lo oye. Ver `seVaAntes`.
   */
  private avisarDeTuSalida(matricula: string, llegada: TuLlegadaALaPista): void {
    if (!this.contadoDe.has(matricula) && this.de.contarteTuSalida) {
      this.contadoDe.add(matricula);
      this.porTuSalida.avisos++;
      this.de.contarteTuSalida(matricula);
    }
    if (
      llegada.donde === "final" &&
      !this.propuestoPor.has(matricula) &&
      this.de.proponerteIrtePorTuSalida
    ) {
      this.propuestoPor.add(matricula);
      this.porTuSalida.propuestas++;
      this.de.proponerteIrtePorTuSalida(matricula);
    }
  }

  /**
   * **La pista al que tapa tu salida, en cuanto está libre**: con él ya en
   * su doble raya, sin nadie que aterrice por medio ni corriendo por ella, sin
   * otro del tráfico que llegue antes de que se haya ido y con la estela de la
   * salida de delante pasada (Doc 4444, 5.8.3.1); a ti no se te cuenta, que
   * para eso te retrasan. Si hay uno alineado esperando, primero ése: la
   * pista es de uno por vez. Ver `puedeSalirSinEsperarte` en
   * `world/trafico.ts`.
   */
  private darleLaPista(q: QuienTapaTuSalida): void {
    if (this.numeroDos) return;
    const radio = this.de.radio;
    const ocupan = radio.ocupanLaPista;
    // Con uno que aterriza por medio, se espera a que la deje.
    if (ocupan.some((o) => o.orden !== "torre.lineUpWait")) return;
    const alineado = ocupan[0]?.matricula ?? null;
    if (!alineado && !radio.vaASalir(q.matricula)) return;
    const trafico = this.de.trafico();
    if (!trafico?.puedeSalirSinEsperarte?.(alineado ?? q.matricula)) return;
    const dichas = radio.despejarLaPista(null, alineado ? false : [q.matricula]);
    for (const dice of dichas)
      trafico.anuncia(dice.de.matricula, dice.clave, radio.puedeAterrizar(dice.de.matricula));
    const dice = laQueSeDice(dichas);
    if (dice) this.de.decirAOtro(dice);
  }

  /**
   * Entraste en final: tu autorización para aterrizar, **cuando toque**. Ver
   * `paso`.
   */
  pedirAterrizaje(): void {
    this.aterrizajeSinAutorizar = true;
  }

  /**
   * **Tu autorización para aterrizar, cuando toca y no antes.**
   *
   * Se pide al entrar en final y se dice en cuanto se pueda, que es casi
   * siempre enseguida. Espera a dos cosas:
   *
   * - A que suene lo que le quita la pista a otro, si se le quitó. Ver
   *   `despejeSinDecir`.
   * - A que el que va delante la deje libre, si eres el número dos. Si en vez
   *   de eso llegas a la altura de decisión, la torre te manda al aire: con la
   *   pista ocupada no se aterriza. Renunciar es ganar, y la frustrada se
   *   felicita igual.
   *
   * Y deja de esperar si dejas la final —te fuiste al aire, o tocaste—: una
   * autorización para una final que ya no existe no se dice.
   */
  paso(fase: string): void {
    // Antes que nada, quien tapa tu salida: lo que se decida ahí manda. Ver `mirarTuSalida`.
    this.mirarTuSalida(fase);
    if (fase === "final") this.despejarTuSalida();
    if (fase !== "final") {
      /*
       * **Y si ya se pidió y todavía espera turno en la boca, tampoco.** Con
       * la boca ocupada el permiso espera en la cola —ver `noSePierde`—, y
       * en una final corta eso puede ser más que lo que queda hasta tocar: en
       * Tenerife Norte sonó «cleared to land» con el avión ya rodando por la
       * pista.
       */
      /*
       * **Y si se retira sin haber sonado, no se dio.** La luz se había
       * puesto verde al darlo, y la voz esperaba turno; retirada la voz, la
       * luz seguía verde, y al volver a final —la fase puede ir y volver en
       * un segundo en el borde de la final— el permiso nuevo no sonaba,
       * porque la lámpara solo habla cuando cambia. Llegando a Los Rodeos:
       * «torre.canario.aterrizar: ya no es verdad» y se aterrizó sin oír
       * ningún permiso. Ver `retirarteElPermiso`.
       */
      if (this.enFinal && this.de.boca.esperaAlguna(esTuPermisoDeAterrizar)) {
        this.de.boca.retirar(esTuPermisoDeAterrizar);
        this.de.retirarteElPermiso?.();
      }
      // Ni se te dice que sigas en una final que ya no existe.
      if (this.enFinal) this.de.boca.retirar(esTuContinua);
      this.enFinal = false;
      this.aterrizajeSinAutorizar = false;
      this.numeroDos = null;
      this.ocupadaDicha = false;
      this.alAireEnEstaFinal = false;
      return;
    }
    this.enFinal = true;
    if (!this.aterrizajeSinAutorizar) {
      /*
       * **Y con el permiso dado, la pista tiene que seguir libre.**
       *
       * La vigilancia de la pista se acababa al darte el permiso: lo que la
       * ocupara después no lo miraba nadie, y se llegaba a la altura de
       * decisión con un avión encima y la verde puesta. Gran Canaria, de
       * noche, con el JAZ 120: «tengo un avión en la pista y nadie me dice que
       * frustre, ya lo hago yo». Lo de verdad es lo mismo que sin permiso: con
       * la pista ocupada no se aterriza, y si a la decisión sigue ocupada la
       * torre te manda al aire, que anula el permiso que hubiera. Una vez por
       * final: la orden se queda puesta hasta que se resuelve.
       */
      const ocupada = (): boolean => this.ocupadaEnElDibujo;
      if (this.conTorre && !this.alAireEnEstaFinal && ocupada()) {
        this.decirQueEstaOcupada(true);
        const alto = this.de.alto();
        if (
          alto < ALTURA_DE_DECISION &&
          !this.quedaLibreATiempo &&
          !this.de.mandanFrustrar?.()
        ) {
          this.alAireEnEstaFinal = true;
          this.de.mandarteAlAire(alto, ocupada);
          return;
        }
      }
      /*
       * **Y a la altura de decisión, el permiso tiene que verse.**
       *
       * Se daba por bueno al pedirlo, y su frase podía esperar turno: en La
       * Palma llegó con el avión en la cabecera y la máquina contando «one
       * hundred». Después se arregló mandándote al aire si a esa altura no
       * había empezado a sonar, y eso era la torre castigándote por su propio
       * retraso, con la pista libre: Enrique, con el JAZ 120 en Guyrami, «si
       * la torre no me manda al aire a la primera, sí lo hubiera metido». Lo
       * real es que la torre, con la pista libre, te la da (OACI, Doc 4444,
       * capítulo 7: la autorización para aterrizar se da en cuanto se sabe que la
       * pista estará libre). Así que a los mínimos se da **a la vista**: la
       * lámpara verde y su tarjeta en el acto, y lo que de ella quede por
       * sonar ya no se dice. Ver `darteElPermisoYa`.
       */
      const alto = this.de.alto();
      if (
        alto < ALTURA_DE_DECISION &&
        this.de.permisoSinOir?.() &&
        !this.de.mandanFrustrar?.()
      ) {
        this.de.darteElPermisoYa?.();
        return;
      }
      /*
       * **Y lo que de tu permiso todavía espera turno a los mínimos, ya no se
       * dice.** El permiso ya se oyó —la lámpara y su castellano—, pero de
       * Taguató para arriba detrás va su fraseología, con el viento, y esa
       * podía esperar detrás de lo que fuera: «cleared to land» a veinte
       * metros del suelo. Es la regla de la cuenta del radioaltímetro: lo que
       * ya no puede sonar a su altura, no se dice.
       */
      if (alto < ALTURA_DE_DECISION && this.de.boca.esperaAlguna(esTuFraseologiaDeAterrizar))
        this.de.boca.retirar(esTuFraseologiaDeAterrizar);
      return;
    }
    /*
     * **Y con una orden de irse al aire puesta, el permiso pendiente se cae.**
     *
     * Quien levanta la orden sabe lo que toca decir —ver `alLevantarLaOrden`—
     * y aquí no se sabe. El permiso puede estar esperando turno —el despeje
     * del otro, el «pista libre» del de delante— cuando llega una orden por
     * otro motivo, y en cuanto dejaba de esperar sonaba «autorizado para
     * aterrizar» con la orden de irse puesta: la verde encima de la roja. Si
     * la orden se levanta en final, el permiso lo da quien la levanta; si no,
     * se pide otra vez en la final nueva.
     */
    if (this.de.mandanFrustrar?.()) {
      this.aterrizajeSinAutorizar = false;
      return;
    }
    const alto = this.de.alto();
    // «Continúe aproximación» a doscientos pies ya no dice nada: se decide.
    if (alto < ALTURA_DE_DECISION && this.de.boca.esperaAlguna(esTuContinua))
      this.de.boca.retirar(esTuContinua);
    if (this.numeroDos && this.de.radio.laTiene(this.numeroDos)) {
      this.decirQueEstaOcupada();
      if (alto >= ALTURA_DE_DECISION) return;
      const delante = this.numeroDos;
      /*
       * **Por debajo de la decisión, la torre mira la pista**: si la está
       * dejando y al umbral va a estar libre, sigues —ver
       * `quedaLibreATiempo`—; y si ya la dejó, no se espera a que lo cante.
       */
      if (this.alUmbralEnFinal !== null && this.yaLaDejo(delante))
        this.de.radio.dejoLaPista(delante);
      else if (this.quedaLibreATiempo) return;
      if (this.de.radio.laTiene(delante)) {
        this.aterrizajeSinAutorizar = false;
        this.alAireEnEstaFinal = true;
        this.de.mandarteAlAire(alto, () => this.de.radio.laTiene(delante));
        return;
      }
    }
    /*
     * **Y la pista que se ve, además de la que se oye.** Lo de arriba mira
     * quién la tiene según la frecuencia, y eso no basta: uno que despegó
     * sigue corriendo por ella, uno que dijo «pista libre» se la dijo a su
     * hora de radio. Con alguien encima no se te da, ni «cleared to land» ni
     * «pista libre»: en La Gomera sonó «pista libre» con el otro todavía en la
     * pista, a mil noventa metros del umbral. Se espera, y si a la decisión
     * sigue ocupada, al aire.
     */
    const ocupada = (): boolean => this.ocupadaEnElDibujo;
    if (ocupada()) {
      this.decirQueEstaOcupada();
      if (alto < ALTURA_DE_DECISION && !this.quedaLibreATiempo) {
        this.aterrizajeSinAutorizar = false;
        this.despejeSinDecir = null;
        this.alAireEnEstaFinal = true;
        this.de.mandarteAlAire(alto, ocupada);
      }
      return;
    }
    if (this.numeroDos) {
      /*
       * **Y se fue: ahora sí es tuya.** Lo de antes de dártela se hace ahora,
       * que es cuando te la dan: si mientras tanto alguien la ocupó, se le
       * quita, y se dice antes que lo tuyo.
       */
      this.numeroDos = null;
      this.alSerTuya("");
    }
    /*
     * **Y lo que la suelta, que se oiga antes que lo tuyo.** El «pista libre»
     * del que aterrizó antes va en voz baja y tu permiso en `mando`: pedidos
     * en ese orden, sonaba primero el tuyo —o solo el tuyo, si el otro se
     * caía de la cola—. Ver `sueltaLaPista`.
     */
    const despeje = this.despejeSinDecir;
    const todaviaNoEsTuya = (): boolean =>
      (despeje !== null && this.de.boca.espera(despeje)) ||
      this.de.boca.esperaAlguna(sueltaLaPista);
    if (todaviaNoEsTuya()) {
      if (alto >= ALTURA_DE_DECISION) return;
      /*
       * **Y sin permiso a la altura de decisión, al aire.** Esperar a que se
       * oiga lo que suelta la pista tenía un fallo: la espera no miraba la
       * altura. El número dos pasaba la decisión con el de delante todavía
       * en la pista —aquí arriba sí se mira—, el de delante la dejaba a los
       * cincuenta metros, su «pista libre» esperaba turno en la boca y tu
       * permiso llegaba detrás, a once metros del suelo, en Los Rodeos. Una
       * torre de verdad no autoriza a quien ya está tocando: a la altura de
       * decisión, o la pista es tuya y lo sabes, o te vas. Y quien se va,
       * vuelve por el circuito y la tiene en la final siguiente.
       *
       * **Menos con la pista ya libre a la vista** (H96): por debajo de la
       * decisión el permiso se da a la vista y sin voz, así que lo que queda por
       * oír no le tapa a nadie el suyo. Lo que solo suelta la pista —el «pista
       * libre» del que ya salió de ella— se retira, que detrás de tu verde
       * contaría otra cosa; y lo que se le dice a otro para quitársela puede
       * sonar todavía, mientras quepa antes del umbral.
       */
      const alUmbral = this.alUmbralEnFinal;
      const porOir = despeje !== null && this.de.boca.espera(despeje);
      if (alUmbral === null || (porOir && alUmbral <= LIBRE_ANTES_DEL_UMBRAL)) {
        this.aterrizajeSinAutorizar = false;
        this.despejeSinDecir = null;
        this.alAireEnEstaFinal = true;
        this.de.mandarteAlAire(alto, todaviaNoEsTuya);
        return;
      }
      if (porOir) return;
      this.de.boca.retirar(sueltaLaPista);
    }
    /*
     * **Y dando la vuelta que te pidieron, todavía no.** Es para que salga el
     * de tu salida: autorizarte en medio sería dársela a dos. Se queda pedido
     * y se da al volver, si toca. Lo de arriba sí vale: con la pista ocupada
     * a la decisión, al aire, hayas dado la vuelta o no. Ver `mirarTuSalida`.
     */
    if (this.tapada?.como === "vuelta") return;
    this.despejeSinDecir = null;
    this.aterrizajeSinAutorizar = false;
    /*
     * **Con la pista libre, se da, también a los mínimos.** Se pide en la
     * final de la torre, a millas —ver `flight/final-de-la-torre.ts`—, así que
     * llegar aquí abajo sin él es un retraso de la torre —la final cogida muy
     * tarde, una boca ocupada—, y por ese retraso no se manda a nadie al aire:
     * lo hacía, con la pista vacía. Por debajo de los mínimos se da a la
     * vista, sin la frase entera a destiempo: ver `darteElPermisoYa`.
     */
    this.de.autorizarte();
    if (alto < ALTURA_DE_DECISION) this.de.darteElPermisoYa?.();
  }

  /**
   * Si tu permiso para aterrizar está pedido y todavía no se ha dado: espera a
   * lo que le toque. Para el banco, que vuela a tiempo real mientras tanto.
   */
  get pidiendoAterrizaje(): boolean {
    return this.aterrizajeSinAutorizar;
  }

  /**
   * **Que la pista está ocupada, dicho una vez por final**: un AFIS lo informa
   * y una torre te dice que sigas. Ver `avisarteOcupada`.
   */
  private decirQueEstaOcupada(conPermiso = false): void {
    if (this.ocupadaDicha || this.de.privado()) return;
    this.ocupadaDicha = true;
    this.de.avisarteOcupada?.(conPermiso);
  }

  /**
   * **La lámpara cambió de color: lo que decía la de antes, si todavía espera
   * turno, se retira.** Solo lo que va a tu matrícula —`mia`, como va en la
   * clave—: lo que la torre le dice a otro en el mismo fotograma no es de tu
   * lámpara. Ver `esDeLaLampara` y `luzDeTorre` en `game.ts`.
   *
   * Y la instructora explicando por qué se espera, que es de la roja: dicha
   * con la luz ya en verde contaría una espera que se acabó.
   */
  alCambiarLaLuz(mia: string): void {
    this.de.boca.retirar(
      (clave, urgencia) =>
        esDeLaLampara(clave, urgencia, mia) || explicaLaEspera(clave),
    );
  }

  /**
   * **Otro campo, otra frecuencia.** Lo que la de aquí dejó esperando turno en
   * la boca se va con ella: se oía ya en el campo nuevo, con la pista del
   * viejo —llegando a Gando, un «cleared to land» a un avión de Los Rodeos
   * por la 12—, porque la frase se monta con su pista al decirse la llamada y
   * no al sonar. Ver `esDeLaFrecuencia`.
   *
   * Y el número dos de allí no es nadie aquí.
   */
  cambiarDeCampo(aerodromo: string | null | undefined): void {
    this.reiniciar(aerodromo);
  }

  /**
   * **Se deja de oír esta frecuencia**: se ha salido de la zona de la torre.
   * Lo suyo que esperaba turno en la boca ya no suena —se oiría en otra
   * frecuencia, la de salida o la de control—, y la frecuencia sigue igual:
   * sus aviones siguen volando, solo que ya no se les oye. Ver
   * `flight/dependencia.ts`.
   */
  dejarDeOir(): void {
    this.de.boca.retirar(esDeLaFrecuencia);
  }

  /**
   * **Volver a empezar es empezar de cero**, también en la frecuencia.
   *
   * El vuelo nuevo reiniciaba la frecuencia —otras matrículas— y dejaba aquí
   * lo del anterior: el número dos, tu permiso pedido, lo que la torre tenía
   * a medio decir. Con eso y el dibujo de antes todavía en pantalla, tras un
   * percance en Pettirossi la avioneta seguía parada junto al punto de espera
   * y la roja encendida. Lo que no es de este vuelo no se queda.
   */
  reiniciar(aerodromo: string | null | undefined): void {
    this.de.boca.retirar(esDeLaFrecuencia);
    this.de.radio.reiniciar(aerodromo);
    this.numeroDos = null;
    this.detrasDe = null;
    this.despejeSinDecir = null;
    this.aterrizajeSinAutorizar = false;
    this.enFinal = false;
    this.ocupadaDicha = false;
    this.esperandoTrasDe.clear();
    this.sueltaSinSonar = 0;
    this.retenidoDesde.clear();
    this.retencionMasLarga = 0;
    this.tapada = null;
    this.vueltasEnEstaLlegada = 0;
    this.retrasoEnEstaLlegada = 0;
    this.retenidosEnEstaLlegada.clear();
    this.alAirePorEnEstaLlegada.clear();
    this.contadoDe.clear();
    this.propuestoPor.clear();
    this.porTuSalida.vueltas = 0;
    this.porTuSalida.alAire = 0;
    this.porTuSalida.avisos = 0;
    this.porTuSalida.propuestas = 0;
    this.porTuSalida.retenidos = 0;
  }
}
