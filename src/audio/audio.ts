/**
 * Sonido del juego, sintetizado entero.
 *
 * No hay ni un fichero de audio: todo sale de osciladores, ruido generado en
 * memoria y filtros de la Web Audio API. Eso son **cero bytes en el paquete**
 * —que importa cuando el juego tiene que abrir en la conexión de un colegio—
 * y cero licencias que auditar, que es la regla 6 de AGENTS.md. Cuando haya
 * presupuesto para grabar un motor de verdad y encargar la música, esto
 * seguirá siendo el plan B y el modo de bajo consumo.
 *
 * Lo grabado son las voces —ver `instructor-grabado.ts`— y la música de
 * embarque, que suena por el altavoz del techo: ver `hilo-musical.ts`.
 *
 * Tres ideas gobiernan el diseño:
 *
 * 1. **El motor enseña física antes de que nadie la explique.** El tono sube
 *    con el gas, y en la pérdida el viento late a diez hercios *antes* de que
 *    el HUD diga nada. Se aprende de oído.
 * 2. **El audio nunca es el único canal.** Habrá veinte tablets en un aula y
 *    la mitad en silencio. Criterio de aceptación: el juego entero, en mudo,
 *    jugado por alguien que no sabe leer, sin perder información.
 * 3. **Nada suena hasta que alguien toca algo.** Los navegadores no dejan
 *    sonar sin gesto previo, y una pantalla de «activa el sonido» es fea. El
 *    contexto nace dormido y despierta con la primera tecla o el primer dedo,
 *    que en este juego llegan de todos modos.
 */

import type { LoQueSuenaElRotor } from "./rotor";
import type { ControlInputs, FlightState } from "../flight/model";
import type { AircraftSound } from "../flight/aircraft";
import {
  capasDe,
  sonidoDelMotor,
  type CapaPropia,
  type Familia,
  type LoQueSuenaElMotor,
} from "./receta-del-motor";
import {
  BOCINA_DE_BOEING,
  BOCINA_DEL_TREN,
  CLAXON,
  FORMAS,
  SACUDIDOR,
  curvaDelClaxon,
  duracionDe,
  golpesDelClaxon,
  pitidosPorSegundo,
  type TonoDeABordo,
} from "./tonos-de-aviso";
import { indicatedAirspeed } from "../flight/atmosphere";
import type { Lluvia } from "../world/meteo";
import { FIRME_LISO, type Firme } from "../world/firme";
import {
  OidoDelVuelo,
  type AvionQueSuena,
  type Niveles,
  type Oido,
} from "./ruidos";
import { Enchufe, RuidosEnElAire, type Medida } from "./ruidos-en-el-aire";
import type { RuidoDeLaGente } from "./gente-del-pasaje";
import {
  AGUDA,
  GRAVE,
  comoSeOyeLaTripulacion,
  esTonoDeCabina,
  fuerzaDelTono,
  type PorAltavoz,
} from "./tonos-de-cabina";
import type { Volumen as Paso } from "../ui/ajustes";
import {
  DE_FABRICA,
  alternar,
  conPaso,
  conPosicion,
  enElMando,
  gananciaDe,
  guardarVolumen,
  leerVolumen,
  pasoDe,
  type Volumen,
} from "./volumen";
import { elegirFormato } from "./banco-de-voz";
import { bucleDe, ficheroDe, type Musica } from "./hilo-musical";
import { ficheroDeLaCancion, type Cancion, type PedidoDeCancion } from "./cancion";
import { suenaLaCarta, tocarRuidoDeLaCarta, type RuidoDeLaCarta } from "./ruidos-de-la-carta";
import { tocarMorse, type Golpe } from "./morse";
import { cualTrueno, ficheroDelTrueno, TRUENOS, velocidadDelTrueno, volumenDelTrueno, type Trueno } from "./truenos";
import {
  Agachado,
  BUSES,
  TARDA_EN_BAJAR,
  TARDA_EN_SUBIR,
  nivelesAhora,
  type Bus,
} from "./mezcla";

/**
 * Régimen de ralentí y máximo, en revoluciones por minuto.
 *
 * La frecuencia de encendido que sale de aquí —entre 23 y 90 Hz— está por
 * debajo o al filo de lo que reproduce el altavoz de un portátil o de una
 * tablet, que no baja de unos 200 Hz. Un motor de pistón se oye en un
 * altavoz pequeño **por sus armónicos**, no por su fundamental, y la primera
 * versión los cortaba con un paso bajo a 320 Hz: el motor sonaba correcto en
 * unos cascos y era inaudible en cualquier otro sitio. El filtro va ahora
 * entre 900 y 4100 Hz, que es donde el oído lo encuentra.
 */
const DEFAULT_ENGINE: AircraftSound = {
  engine: "piston",
  cylinders: 4,
  idleRpm: 700,
  maxRpm: 2700,
  growlHz: 300,
  growlRise: 320,
  ruidos: {
    tren: 0,
    flaps: "electricos",
    limpias: false,
    apu: false,
    aire: "nada",
    aislamiento: 0.15,
  },
};
/** Velocidad indicada, en m/s, a la que el viento llega a su tope. */
const WIND_REFERENCE = 75;
/** Frecuencia del bataneo de pérdida, en hercios. */
const BUFFET_HZ = 10.5;

/** Motivos cortos del idioma sonoro. Ver `cue`. */
export type Cue =
  | "success"
  | "achieved"
  | "error"
  /**
   * **Atención**: esto no salió bien, o hay algo que hacer ahora.
   *
   * El veredicto de una toma rápida, la orden de frenar. Informa, no manda:
   * lo que manda es `peligro`, y son cosas distintas. Llegó a significar seis
   * cosas a la vez y de ahí salieron `peligro`, `perdida` y `mision`.
   */
  | "attention"
  | "touchdown"
  /** Los dos momentos del despegue: la decisión y la acción. Ver `cue`. */
  | "v1"
  | "rotar"
  /**
   * Un aro de la senda, cruzado por dentro. Dos notas que suben.
   *
   * Va aparte de `success` porque **un aro no es un logro**: pasa muchas veces
   * seguidas en una aproximación, y el sonido de haber conseguido algo repetido
   * ocho veces deja de significar nada. Este es más corto y más agudo: un
   * «tic» de que vas por el sitio.
   */
  | "aro"
  /**
   * El *ding* del cartel del cinturón: **una nota grave**, al encenderse y al
   * apagarse.
   *
   * Es el sonido de un avión de línea y no de un juego, y eran dos notas, que
   * no es lo que suena en ninguno: el de dos notas es la llamada de la
   * tripulación. Va con la megafonía y solo en los aviones que llevan pasaje.
   * Ver `audio/tonos-de-cabina.ts`, que tiene los cuatro y de dónde salen.
   */
  | "cinturon"
  /** Un pasajero que llama a la tripulación: una nota aguda. */
  | "llamadaPasajero"
  /** La cabina de mando llama a la tripulación: aguda y grave. */
  | "llamadaTripulacion"
  /** Y la de emergencia: aguda y grave, tres veces. */
  | "llamadaEmergencia"
  /**
   * **La tripulación de cabina llama a la cabina de mando**: una nota aguda,
   * la del 737 NG y la del E-Jet en ese sentido (ver `audio/tonos-de-cabina.ts`).
   * No es un tono del pasaje: suena en la cabina de mando, y desde el asiento
   * de pasaje no se oye. Ver `Game.llamaLaTripulacion`.
   */
  | "llamadaACabina"
  /**
   * **Algo cambió en el cuadro**: la marca de la velocidad, la ventanilla de
   * la altitud o un modo del automático. Una nota sola, suave y corta, que no
   * se parece a ningún aviso ni a ningún tono de cabina: dice «mirá, eso es
   * nuevo» y nada más. Ver `flight/lo-que-cambia.ts`.
   */
  | "cambio"
  /**
   * Y un aro que se ha perdido. Dos notas que bajan.
   *
   * **No suena a error.** Perder un aro no es un fallo, es información: te
   * dice que eso de ahí contaba y se te escapó. Suena distinto y ya está — la
   * misma pareja de notas del bueno, en orden inverso, que es lo que hace que
   * se reconozcan como las dos caras de la misma cosa.
   */
  | "aroFallado"
  /**
   * **Peligro**: terreno, un edificio delante, entrar en pista sin permiso.
   *
   * Iba con `attention`, y `attention` significaba a la vez pérdida, misión
   * empezada, vas bajo sobre el terreno, frená y te has colado en la pista.
   * Siete motivos para dieciocho eventos: para quien depende del sonido como
   * segundo canal, que la alarma de pérdida suene igual que «has empezado una
   * misión» no es una imprecisión, es dejarle sin el canal.
   *
   * Tres notas rápidas y bajando, repetidas. Es el único motivo del juego que
   * interrumpe: los demás informan, este manda.
   */
  | "peligro"
  /**
   * **Pérdida**: el ala ha dejado de volar.
   *
   * Un avión de verdad lleva para esto una bocina o una chicharra, no una
   * melodía: un tono fijo que no se parece a nada más de la cabina y que no
   * hay que interpretar. Aquí es lo mismo — dos notas iguales, secas y
   * repetidas—, y por eso no comparte motivo con ningún otro aviso.
   */
  | "perdida"
  /**
   * **Empieza una misión.** No es un aviso: es que arranca algo.
   *
   * Sonaba con el mismo motivo que la alarma de pérdida. Sube, porque lo que
   * viene después es volar.
   */
  | "mision"
  /**
   * La campanada de precaución de una cabina de pantallas: un motor parado.
   * Solo en los aviones que la llevan, y no en los Boeing, que lo avisan con
   * su pitido de precaución. Ver `fallaElMotor` en `game.ts` y `motorParado`
   * en `AvisosDeABordo`.
   */
  | "precaucion"
  /*
   * ## Y los cuatro de la concha, que son de otra naturaleza
   *
   * Los doce de arriba cuentan algo que pasó en el vuelo. Estos cuatro no
   * cuentan nada: **acusan recibo**. Suenan porque alguien tocó, y lo único
   * que dicen es «te he oído». Por eso son más cortos, más agudos y pegan
   * menos de la mitad que los demás: si un menú suena tan fuerte como una
   * alarma de pérdida, el idioma sonoro del juego deja de tener graves.
   *
   * Es lo que pide #70 —«sonido al abrir, al moverse por las opciones y al
   * confirmar»— y lo que le da a esto aire de consola y no de formulario.
   */
  /** Se abre un panel: dos notas subiendo, deprisa. */
  | "abrir"
  /** Y se cierra: las mismas dos al revés. El gesto de vuelta. */
  | "cerrar"
  /**
   * El foco pasa de un mando al siguiente.
   *
   * Una sola nota, la más corta y la más floja de todas. Suena una vez por
   * cada tecla que se pulsa recorriendo un panel, así que cualquier cosa con
   * cuerpo se volvería un martilleo.
   */
  | "mover"
  /** Se elige algo. Sube, que en este juego es «hecho». */
  | "elegir"
  /**
   * **Un clic del compensador**, que también acusa recibo.
   *
   * Es de la familia de la concha y no de la del vuelo: no cuenta nada que
   * haya pasado, dice que el toque de flecha se ha oído y ha dejado el morro
   * puesto. Un clic seco y agudo, como la rueda de una cabina al girarla un
   * diente. Ver `flight/palanca-de-teclado.ts`.
   */
  | "compensador"
  /**
   * **El avisador de altitud**: el acorde de una caja del avión.
   *
   * Es el «C-chord» de los avisadores de altitud de Boeing —do, mi y sol casi a
   * la vez— y suena al acercarse a la altura de la ventanilla y al irse de
   * ella. No manda agacharse a nadie: es «mirá», no «actuá ya». Ver
   * `flight/altitud-seleccionada.ts`.
   */
  | "altitud";

/**
 * Un motivo: qué notas, a qué ritmo y con cuánto cuerpo.
 *
 * Estaba repartido entre una tabla de notas y **dos ternarios anidados** —uno
 * para el paso y otro para la duración— con las excepciones escritas por
 * nombre. Añadir un motivo eran tres sitios y era fácil dejarse el tercero;
 * añadir los cuatro de la concha habría dejado ternarios de ocho ramas.
 * Ahora cada motivo es una fila.
 */
export interface Motivo {
  /** Las notas, en hercios y en orden. */
  readonly notas: readonly number[];
  /** Cuánto se tarda de una nota a la siguiente, en segundos. */
  readonly paso: number;
  /** Cuánto dura cada nota. */
  readonly dura: number;
  /** Cuánto pega, de 0 a 1. Por omisión, `FUERZA`. */
  readonly fuerza?: number;
  /** Si manda agacharse a todo lo demás. Solo las alarmas y los avisos. */
  readonly manda?: boolean;
}

/** Los dos buses que suenan solos, sin que nadie toque nada. */
const EL_MUNDO: readonly Bus[] = ["motor", "ambiente"];

/** Lo que pega una nota si nadie dice otra cosa. */
export const FUERZA = 0.22;
/**
 * Y lo que pega la concha, que es menos de la mitad.
 *
 * Un menú que suena tan fuerte como una alarma de pérdida no es sonido de
 * consola: es ruido. Acusar recibo se hace por debajo de lo que se cuenta.
 */
export const FUERZA_DE_CONCHA = 0.1;

/**
 * Los motivos, uno por fila.
 *
 * Notas de una pentatónica, no pitidos: la gramática es **subir es bien,
 * bajar es corregir**, y con eso un niño distingue acierto de error sin que
 * nadie se lo enseñe. Cuando haya arpa paraguaya grabada, estos motivos se
 * sustituyen por las mismas frases tocadas de verdad.
 */
export const MOTIVOS: Record<Cue, Motivo> = {
  success: { notas: [523.25, 783.99], paso: 0.14, dura: 0.35 },
  achieved: {
    notas: [523.25, 659.25, 783.99, 1046.5],
    paso: 0.11,
    dura: 0.35,
  },
  error: { notas: [440, 349.23], paso: 0.14, dura: 0.35 },
  attention: { notas: [659.25, 659.25], paso: 0.14, dura: 0.35, manda: true },
  touchdown: { notas: [130.81], paso: 0.14, dura: 0.5 },
  /*
   * **V1 es una nota sola y grave, y Vr son dos que suben.**
   *
   * No es adorno: son los dos momentos del despegue y son de naturaleza
   * distinta. V1 es una **decisión** que ya está tomada —a partir de ahí se
   * vuela pase lo que pase—, así que suena una vez, abajo, y se acabó. Vr es
   * una **acción** que toca hacer ahora, así que sube, que en la gramática de
   * este juego es «hacé algo». Entre las dos pasan unos segundos, y esos
   * segundos son la lección: ya no puedo parar y todavía no vuelo.
   */
  v1: { notas: [392], paso: 0.14, dura: 0.35 },
  rotar: { notas: [587.33, 880], paso: 0.14, dura: 0.35 },
  /*
   * **Y los dos aros no se distinguen solo por el orden.**
   *
   * Eran las mismas dos notas al derecho y al revés, 0,25 s en total, con el
   * motor debajo: separar el contorno de dos notas tan cortas exige atención
   * dirigida, y quien juega está mirando la pista. Ahora son dos gestos
   * distintos: el bueno sube en tres saltos y el perdido son dos notas más
   * graves, más largas y hacia abajo. Sigue sin ser un castigo —el timbre de
   * `error` no se toca— pero ya no hay que adivinarlo. Y van más rápidos que
   * los demás: suenan al vuelo y no pueden entretenerse.
   */
  aro: { notas: [659.25, 880, 1174.66], paso: 0.07, dura: 0.18 },
  /*
   * **Los tonos de la cabina de pasaje**, los de Boeing y Airbus: el cinturón
   * una grave, el pasajero una aguda, la tripulación aguda y grave y la
   * emergencia tres veces eso. Largos y sin prisa, como un timbre que se
   * apaga solo; ninguno manda callar a nadie. Ver `audio/tonos-de-cabina.ts`.
   */
  cinturon: { notas: [GRAVE], paso: 0.5, dura: 1.1 },
  llamadaPasajero: { notas: [AGUDA], paso: 0.5, dura: 1.1 },
  llamadaTripulacion: { notas: [AGUDA, GRAVE], paso: 0.55, dura: 1 },
  /*
   * Y la de la tripulación a la cabina de mando, la misma nota aguda por otro
   * altavoz, el de la cabina de mando: más seca que la del techo del pasaje,
   * que ninguna se confunda con otra (H206).
   */
  llamadaACabina: { notas: [AGUDA], paso: 0.5, dura: 0.8 },
  llamadaEmergencia: {
    notas: [AGUDA, GRAVE, AGUDA, GRAVE, AGUDA, GRAVE],
    paso: 0.45,
    dura: 0.8,
  },
  /*
   * Y lo que cambia en el cuadro: un si, solo, corto. Ni sube ni baja, que en
   * este idioma sonoro sería decir «bien» o «corregí»; un cambio de marca no
   * es ninguna de las dos cosas.
   */
  cambio: { notas: [987.77], paso: 0.1, dura: 0.28 },
  altitud: { notas: [523.25, 659.25, 783.99], paso: 0.02, dura: 0.9 },
  aroFallado: { notas: [440, 349.23], paso: 0.16, dura: 0.3 },
  /*
   * El peligro y la pérdida van más rápidos que nada: lo que distingue una
   * alarma de un aviso es el ritmo, antes que la altura de las notas.
   */
  peligro: {
    notas: [880, 698.46, 587.33, 880, 698.46, 587.33],
    paso: 0.09,
    dura: 0.16,
    manda: true,
  },
  perdida: {
    notas: [622.25, 622.25, 622.25],
    paso: 0.09,
    dura: 0.16,
    manda: true,
  },
  mision: { notas: [523.25, 659.25, 880], paso: 0.14, dura: 0.35 },
  /*
   * **La campanada de precaución**: una nota sola, que es lo que suena en
   * una cabina de pantallas cuando algo pide atención sin prisa —un motor
   * parado es eso—. No son las tres rápidas de la pérdida ni la escalera del
   * peligro: una, y larga, y el mensaje escrito al lado. La máquina avisa y
   * no se repite; lo demás lo cuenta quien va sentado al lado.
   */
  precaucion: { notas: [987.77], paso: 0.1, dura: 0.7, manda: true },

  // ── La concha ────────────────────────────────────────────────────────
  abrir: {
    notas: [659.25, 987.77],
    paso: 0.05,
    dura: 0.18,
    fuerza: FUERZA_DE_CONCHA,
  },
  cerrar: {
    notas: [987.77, 659.25],
    paso: 0.05,
    dura: 0.14,
    fuerza: FUERZA_DE_CONCHA,
  },
  mover: {
    notas: [1318.51],
    paso: 0.05,
    dura: 0.05,
    fuerza: FUERZA_DE_CONCHA * 0.7,
  },
  elegir: {
    notas: [880, 1318.51],
    paso: 0.045,
    dura: 0.16,
    fuerza: FUERZA_DE_CONCHA,
  },
  // Un diente de rueda: más agudo y más corto que `mover`, para no
  // confundirse con recorrer un panel.
  compensador: {
    notas: [1760],
    paso: 0.03,
    dura: 0.03,
    fuerza: FUERZA_DE_CONCHA * 0.8,
  },
};

export interface AudioLevel {
  id: "normal" | "bajo" | "mudo";
  gain: number;
}

/*
 * El dibujo de cada nivel lo pone el HUD —ver `ALTAVOZ` en ui/hud.ts—: eran
 * emoji, y un emoji lo pinta cada sistema a su manera.
 *
 * **Y el nivel ya no es un paso de tres, es un deslizador y un silencio.** Los
 * tres pasos siguen existiendo como lectura —el dibujo del altavoz y la fila
 * de los ajustes—, pero lo que suena sale de la posición fina. Ver
 * `audio/volumen.ts`.
 */

/**
 * **Si la página ya recibió un gesto de quien juega**: un clic, un toque o
 * una tecla, en cualquier momento desde que se abrió.
 *
 * Es lo que deja sonar el audio en un navegador, y vale para toda la página:
 * el clic de «despegar» del hangar desbloquea el audio del vuelo aunque el
 * vuelo todavía no existiera. Ver dónde se usa, en `Game`.
 */
export function yaHuboGesto(): boolean {
  try {
    const n = navigator as Navigator & {
      userActivation?: { readonly hasBeenActive: boolean };
    };
    return !!n.userActivation?.hasBeenActive;
  } catch {
    return false;
  }
}

/**
 * **El altavoz del techo de una cabina de pasaje**, hacia `destino`: sin
 * graves —uno pequeño no los da—, con su bocina alrededor de los tres
 * kilohercios y el rebote de los demás altavoces del pasillo, unas centésimas
 * más tarde. Devuelve por dónde se entra. Lo usan la megafonía y el hilo
 * musical, que suenan por el mismo sitio. Ver dónde se arma en `build`.
 */
export function altavozDelTecho(ctx: BaseAudioContext, destino: AudioNode): BiquadFilterNode {
  const sinGraves = ctx.createBiquadFilter();
  sinGraves.type = "highpass";
  sinGraves.frequency.value = 220;
  sinGraves.Q.value = 0.7;
  const sinAgudos = ctx.createBiquadFilter();
  sinAgudos.type = "lowpass";
  sinAgudos.frequency.value = 5500;
  sinAgudos.Q.value = 0.7;
  const bocina = ctx.createBiquadFilter();
  bocina.type = "peaking";
  bocina.frequency.value = 2800;
  bocina.Q.value = 1;
  bocina.gain.value = 3;
  const pasillo = ctx.createDelay(0.1);
  pasillo.delayTime.value = 0.028;
  const rebote = ctx.createGain();
  rebote.gain.value = 0.22;
  sinGraves.connect(sinAgudos).connect(bocina).connect(destino);
  bocina.connect(pasillo).connect(rebote).connect(destino);
  return sinGraves;
}

/**
 * **La puerta de la cabina de mando** delante de algo que suena en el pasaje:
 * más lejos y sin agudos desde la cabina de mando, abierta desde fuera y desde
 * el asiento. Ver `comoSeOyeLaTripulacion`.
 */
export function conLaPuerta(
  ctx: BaseAudioContext,
  hacia: AudioNode,
  oido: Oido,
): { readonly puerta: BiquadFilterNode; readonly lejos: GainNode } {
  const puerta = ctx.createBiquadFilter();
  puerta.type = "lowpass";
  puerta.Q.value = 0.7;
  const lejos = ctx.createGain();
  const comoAhora = comoSeOyeLaTripulacion(oido);
  puerta.frequency.value = comoAhora.corte;
  lejos.gain.value = comoAhora.fuerza;
  puerta.connect(lejos).connect(hacia);
  return { puerta, lejos };
}

/** Lo que tarda en entrar el hilo musical, s: sin sobresalto. */
const ENTRA_LA_MUSICA = 2.5;
/**
 * Y lo que tarda en callarse, s: casi de golpe, como cuando la tripulación
 * coge el micrófono, pero sin chasquido.
 */
const SE_CALLA_LA_MUSICA = 0.5;
/**
 * **Lo que puede estar callada una música y seguir por donde iba**, s: lo que
 * dura un anuncio largo, con su respiro. Más que eso ya no es una pausa, es
 * otra vez. Ver `ponerMusica`.
 */
const SIGUE_POR_DONDE_IBA = 60;
/**
 * **Lo que tarda en irse la canción del juego** cuando se deja —se cierra el
 * kit, la tripulante lo recoge—, s: un fundido suave, que se note que se va y
 * no que se corta. Ver `ponerCancion`.
 */
const SE_VA_LA_CANCION = 2;

/** Lo que el navegador dice que puede tocar de un tipo de audio. */
function puedeTocar(mime: string): string {
  try {
    return document.createElement("audio").canPlayType(mime) ?? "";
  } catch {
    return "";
  }
}

/**
 * **Las capas propias montadas** de la familia que suena. Las de las demás
 * familias no existen: ver `montarLaReceta`.
 */
interface RecetaMontada {
  readonly familia: Familia;
  readonly capas: readonly CapaPropia[];
  /** Todo lo montado, para desmontarlo al cambiar de familia. */
  readonly nodos: AudioNode[];
  readonly osciladores: OscillatorNode[];
  ciclo?: { readonly ciclo: OscillatorNode; readonly fuerza: GainNode };
  sierra?: { readonly sierra: OscillatorNode; readonly hasta: BiquadFilterNode; readonly fuerza: GainNode };
}

/**
 * **Cuánto pesa cada capa propia en la mezcla del motor.** No son datos del
 * motor sino de la mezcla, como el 0,14 de la nota o el 0,075 de la hélice: se
 * ajustan midiendo con `scripts/oir-los-motores.mjs`, no se sacan de un manual.
 */
const MEZCLA_DEL_MOTOR = {
  /**
   * Las líneas del ciclo del radial, contra la nota, que entra a uno. A la par:
   * con la mitad, medidas en el banco quedaban catorce decibelios por debajo de
   * las de encendido y el radial seguía midiendo casi lo mismo que el pistón.
   */
  ciclo: 1,
  /** El buzz-saw a tope: medido, unos nueve decibelios por debajo del silbido del fan. */
  sierra: 0.1,
} as const;

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export class Audio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  /**
   * Los ocho buses de mezcla, entre las fuentes y el maestro.
   *
   * Antes las veinte fuentes iban todas al maestro con su ganancia a mano, y
   * la única defensa era el compresor del final — que no distingue lo que hay
   * que entender de lo que hay que sentir. Ver `audio/mezcla.ts`.
   */
  private buses: Record<Bus, GainNode> | null = null;

  /**
   * Por dónde entra lo que tiene que sonar a radio.
   *
   * Es la cabeza de la cadena de filtros, no el bus: quien quiera sonar a
   * radio se conecta aquí y el bus queda al final. Ver dónde se arma.
   */
  private entradaDeRadio: BiquadFilterNode | null = null;
  /**
   * Y por dónde entra lo que suena por el altavoz del techo: la megafonía de
   * cabina. Ver dónde se arma, justo después de la radio.
   */
  private entradaDeAltavoz: BiquadFilterNode | null = null;
  /**
   * Y la de la tripulación de cabina, que es el mismo altavoz con **la puerta
   * de la cabina de mando** delante según desde dónde se oiga. Ver
   * `comoSeOyeLaTripulacion` en `audio/tonos-de-cabina.ts`.
   */
  private entradaDeLaTripulacion: BiquadFilterNode | null = null;
  private lejosDeLaTripulacion: GainNode | null = null;
  /**
   * **Y el hilo musical**, por el mismo altavoz y con la misma puerta, pero
   * al bus de la música: ver `ponerMusica`.
   */
  private entradaDeLaMusica: BiquadFilterNode | null = null;
  private lejosDeLaMusica: GainNode | null = null;
  /** Lo que suena del hilo musical, con su fundido, o `null`. */
  private musica: { cual: Musica; fuente: AudioBufferSourceNode; fundido: GainNode } | null = null;
  /** Las músicas bajadas y descodificadas, o lo que les pasa todavía. */
  private readonly musicas = new Map<Musica, AudioBuffer | "bajando" | "no-llega">();
  /**
   * **Por dónde va cada música**: cuándo habría empezado su vuelta si no se
   * hubiera callado, y cuándo se calló, en el reloj del contexto. Ver
   * `SIGUE_POR_DONDE_IBA`.
   */
  private readonly relojDeLaMusica = new Map<Musica, { empezo: number; callada: number | null }>();
  /** **La canción del juego** que suena, con su fundido, o `null`. Ver `ponerCancion`. */
  private cancion: { cual: Cancion; vez: number; fuente: AudioBufferSourceNode; fundido: GainNode; empezo: number } | null = null;
  /** Las canciones bajadas y descodificadas, o lo que les pasa todavía. */
  private readonly canciones = new Map<Cancion, AudioBuffer | "bajando" | "no-llega">();
  /** La última vez que se puso a sonar: una vez sonada, no vuelve aunque se pida. */
  private cancionSonada = -1;
  /** La que se está yendo, con su fundido: para el banco. */
  private cancionQueSeVa: { fundido: GainNode; hasta: number } | null = null;
  /** Cuánta gente está hablando ahora mismo. Manda el ducking. */
  private readonly hablando = new Agachado();
  /**
   * Si el mundo está callado porque hay algo abierto encima del vuelo.
   *
   * No es lo mismo que suspender el contexto, que es lo que se hace cuando
   * nadie mira la pestaña. Con un panel abierto el vuelo está congelado —ver
   * `Game.congelarElMundo`— y el motor no puede seguir rugiendo, pero **la concha
   * sí tiene que sonar**: es justo entonces cuando alguien está recorriendo
   * opciones. Callar el contexto entero dejaba el menú mudo.
   */
  private mundoCallado = false;
  /**
   * El volumen: dónde está el deslizador y si está callado.
   *
   * Eran tres pasos y no un deslizador, porque un deslizador exige precisión
   * con el dedo y no dice de un vistazo dónde está. Eso sigue valiendo para
   * callar, y callar sigue siendo un toque en el altavoz. Lo que no valía era
   * para convivir con música de fondo: ver `audio/volumen.ts`.
   */
  private volumen: Volumen = DE_FABRICA;
  /** Ficha sonora de la aeronave que se está volando. */
  private engineSpec: AircraftSound = DEFAULT_ENGINE;

  // Motor
  private engineGain: GainNode | null = null;
  /**
   * **El helicóptero**: lo que suena, que cuenta `audio/rotor.ts`, y sus voces,
   * que se montan la primera vez que hace falta. Con él, las del motor de avión
   * callan.
   */
  private sonidoDelRotor: LoQueSuenaElRotor | null = null;
  private vocesDelRotor: {
    readonly soplido: GainNode;
    readonly golpe: GainNode;
    readonly latido: OscillatorNode;
    readonly cola: OscillatorNode;
    readonly colaGain: GainNode;
    readonly turbina: OscillatorNode;
    readonly turbinaGain: GainNode;
  } | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineTone: OscillatorNode | null = null;
  private growl: BiquadFilterNode | null = null;
  private engineHarmonic: OscillatorNode | null = null;
  private propGain: GainNode | null = null;
  private propFilter: BiquadFilterNode | null = null;
  /**
   * **Por donde sale el motor entero**, todas sus capas juntas, hacia su bus.
   * Es también donde el banco le pone el oído: ver `scripts/oir-los-motores.mjs`.
   */
  private salidaDelMotor: GainNode | null = null;
  /**
   * **Las capas propias de la familia del motor**, montadas para la que suena:
   * ver `CAPAS_DE` en `receta-del-motor.ts`. Se montan al cambiar de familia y
   * se desmontan al dejarla, así que un avión solo paga las suyas.
   */
  private receta: RecetaMontada | null = null;

  // Viento
  private windBody: BiquadFilterNode | null = null;
  private windWhistle: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  /** La lluvia: el siseo agudo y el cuerpo grave. Ver el montaje de los nodos. */
  private rainGain: GainNode | null = null;
  private rainBody: BiquadFilterNode | null = null;
  private rainBodyGain: GainNode | null = null;
  /** Y el trueno, que es un golpe de ruido muy grave con cola. */
  private thunderGain: GainNode | null = null;
  /** Por donde suena el trueno: la pared de la vista, como la lluvia. Ver `trueno`. */
  private paredDelTrueno: AudioNode | null = null;
  /** Los truenos grabados, bajados la primera vez que hacen falta. Ver `truenos.ts`. */
  private readonly truenos = new Map<Trueno, AudioBuffer | "bajando" | "no-llega">();
  private buffetGain: GainNode | null = null;
  private buffetOscillator: OscillatorNode | null = null;

  /** Rodadura: solo con ruedas en el suelo. */
  private rollGain: GainNode | null = null;
  /**
   * Y los enchufes de las tres capas de siempre que pasan la mayor parte del
   * vuelo calladas: la lluvia, el trueno y la rodadura. Callada, una capa se
   * desenchufa y no cuesta. Ver `Enchufe` en `ruidos-en-el-aire.ts`.
   */
  private enchufeDeLaLluvia: Enchufe | null = null;
  private enchufeDelTrueno: Enchufe | null = null;
  private enchufeDeLaRodadura: Enchufe | null = null;

  /**
   * **Los ruidos del vuelo**: la lluvia según dónde se esté, el granizo, las
   * juntas, el tren, el chirrido, la reversa, los aerofrenos, los flaps, la
   * APU y el aire. Lo que suena está en `ruidos-en-el-aire.ts` y lo que se
   * decide en `ruidos.ts`; aquí solo se juntan.
   */
  private ruidos: RuidosEnElAire | null = null;
  private oidoDelVuelo: OidoDelVuelo | null = null;
  /** Desde dónde se escucha: lo pone el juego con la vista. */
  private oido: Oido = "fuera";
  /** El firme que hay debajo de las ruedas. Ver `world/firme.ts`. */
  private firme: Firme = FIRME_LISO;
  /** Cuánto graniza donde está el avión, de 0 a 1. */
  private granizoAqui = 0;
  /** El viento de aquí con la ráfaga, y la ráfaga sola, m/s. Ver `ponerElViento`. */
  private vientoAqui = 0;
  private rachaAqui = 0;
  /** La lluvia que hay, puesta por `ponerLluvia`. */
  private lluviaAhora: { clase: Lluvia; fuerza: number; aqui: number } = {
    clase: "nada",
    fuerza: 0,
    aqui: 1,
  };
  /** El reloj del audio en el último paso: de ahí sale el `dt` del oído. */
  private ultimoPaso = 0;
  /** Lo último que se decidió. Para el banco. */
  private ultimosNiveles: Niveles | null = null;

  /**
   * Bocina de pérdida.
   *
   * Es el único aviso sonoro que lleva de verdad una avioneta de escuela: una
   * lengüeta en el borde de ataque que sopla cuando el ángulo de ataque se
   * acerca al crítico, y suena **antes** de la pérdida, no durante. Todo lo
   * demás que se oye en los vídeos de aterrizajes —los cantos de altura, el
   * «retard», el TCAS, el EGPWS— es equipo de avión de línea y aquí sería
   * mentira. Ver el issue de la escalera de comunicación.
   */
  private hornGain: GainNode | null = null;
  private hornPulse: OscillatorNode | null = null;
  /** Lo metido que va el aviso de pérdida, de 0 a 1: con más de cero, suena. Ver `suenaUnAviso`. */
  private margenDePerdida = 0;
  /** Hasta cuándo suena el último aviso de los que se tocan de una vez, en el reloj del audio. */
  private avisoHasta = 0;
  /** El sacudidor de palanca, en el tipo que avisa la pérdida con él. */
  private shakerGain: GainNode | null = null;
  /**
   * **Qué suena con la pérdida en el avión de hoy**: la bocina o el sacudidor
   * de palanca. Lo pone el juego al cambiar de avión. Ver `AvisosDeABordo`.
   */
  private perdidaSuena: "bocina" | "sacudidor" = "bocina";
  /**
   * **La bocina del tren**: su volumen y el pulso que la abre y la cierra a
   * los pitidos por minuto de su tipo. Ver `ponerBocinaDelTren`.
   */
  private gearHornGain: GainNode | null = null;
  private gearHornPulse: OscillatorNode | null = null;
  /**
   * **La bocina seguida del tren**, la del tipo que no pita sino que suena sin
   * cortes: el 747. Va enchufada solo mientras suena. Ver `BOCINA_DE_BOEING`.
   */
  private bocinaSeguidaGain: GainNode | null = null;
  private enchufeDeLaBocinaSeguida: Enchufe | null = null;
  /** Si la bocina del tren está sonando. Ver `suenaUnAviso`. */
  private bocinaDelTrenSuena = false;
  /**
   * **El claxon de sobrevelocidad**: su volumen, y el enchufe que lo conecta
   * solo mientras suena, que el ruido filtrado cuesta aunque esté callado.
   * Ver `ponerAvisoDeSobrevelocidad`.
   */
  private claxonGain: GainNode | null = null;
  private enchufeDelClaxon: Enchufe | null = null;
  /** Si el claxon de sobrevelocidad está sonando. Ver `suenaUnAviso`. */
  private claxonSuena = false;

  get available(): boolean {
    return this.context !== null;
  }

  /**
   * **Si el audio ya puede sonar**: el contexto en marcha, que en un navegador
   * de verdad es después del primer gesto. Lo que se pida antes espera —ver
   * `estaLista` en `audio/instructor-grabado.ts`—: una grabación tocada en un
   * contexto dormido no suena, y se daba por dicha.
   */
  get despierto(): boolean {
    return this.context?.state === "running";
  }

  get level(): AudioLevel {
    return { id: pasoDe(this.volumen), gain: gananciaDe(this.volumen) };
  }

  /** Lo que enseña el deslizador, de 0 a 1: callado, abajo del todo. */
  get enElMando(): number {
    return enElMando(this.volumen);
  }

  /**
   * Crea el contexto, dormido. Se llama al arrancar; no suena nada todavía.
   * Si el navegador no soporta Web Audio, el juego sigue funcionando mudo.
   */
  prepare(): void {
    if (this.context) return;
    // El volumen guardado, aunque no haya audio: el deslizador lo enseña igual.
    this.volumen = leerVolumen();
    try {
      this.context = new AudioContext();
    } catch {
      return;
    }
    this.build();
  }

  /**
   * Pone la lluvia que se oye: cuánta y de qué clase.
   *
   * Y **sube con la velocidad**, que es lo que la hace lluvia de cabina y no
   * lluvia de ventana: parado bajo un aguacero se oye un siseo; a doscientos
   * por hora, el agua contra el morro suena como grava.
   *
   * Aquí solo se apunta: cómo suena depende también de **dónde se escucha**
   * —fuera, en la cabina o en el pasaje— y eso lo decide el paso de cada
   * fotograma con todo lo demás. Ver `audio/ruidos.ts`.
   */
  ponerLluvia(
    clase: string,
    fuerza: number,
    /** Ya no hace falta: la velocidad la trae el paso. Se queda por quien llama. */
    _velocidad?: number,
    /**
     * Cuánta de la lluvia del parte cae donde está el avión, de 0 a 1: encima
     * de las nubes, nada. Ver `lluviaALaAltura` en `world/capa-de-nubes.ts`.
     */
    aqui = 1,
  ): void {
    this.lluviaAhora = { clase: clase as Lluvia, fuerza, aqui };
    // Con lluvia puede haber tormenta: los truenos, bajados antes del primero.
    if (fuerza > 0) this.bajarLosTruenos();
  }

  /**
   * **Los truenos grabados, una vez.** Si no llegan —sin red y sin copia—,
   * suena el sintetizado de siempre: un trueno no es nada que haga falta para
   * volar. Ver `truenos.ts`.
   */
  private bajarLosTruenos(): void {
    const ctx = this.context;
    if (!ctx || this.truenos.size > 0) return;
    const formato = elegirFormato(puedeTocar);
    for (const t of TRUENOS) {
      const url = formato ? ficheroDelTrueno(t, formato) : null;
      if (!url) {
        this.truenos.set(t, "no-llega");
        continue;
      }
      this.truenos.set(t, "bajando");
      void fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(`${r.status}`);
          return r.arrayBuffer();
        })
        .then((b) => ctx.decodeAudioData(b))
        .then((buffer) => this.truenos.set(t, buffer))
        .catch(() => this.truenos.set(t, "no-llega"));
    }
  }

  /** Cuánto graniza donde está el avión, de 0 a 1. Ver `granizoAqui` en `game.ts`. */
  ponerGranizo(cuanto: number): void {
    this.granizoAqui = Math.max(0, Math.min(1, cuanto));
  }

  /**
   * **El viento que sopla donde está el avión**, m/s, con la ráfaga dentro, y
   * la ráfaga sola: los mismos números que empujan y sacuden el avión en el
   * modelo de vuelo. Lo pone `game.ts` en cada fotograma, al lado de
   * `ponerRacha`. Ver «El viento fuerte y sus rachas» en `audio/ruidos.ts`.
   */
  ponerElViento(vientoAqui: number, racha: number): void {
    this.vientoAqui = Number.isFinite(vientoAqui) ? Math.max(0, vientoAqui) : 0;
    this.rachaAqui = Number.isFinite(racha) ? Math.max(0, racha) : 0;
  }

  /**
   * **Desde dónde se escucha**: fuera, en la cabina de mando o en el pasaje.
   * Lo pone el juego con la vista. Ver `oidoDe` en `audio/ruidos.ts`.
   */
  ponerOido(oido: Oido): void {
    if (oido === this.oido) return;
    this.oido = oido;
    this.ponerLaPuerta();
  }

  /**
   * La puerta de la cabina de mando, delante de la voz de la tripulación: se
   * cierra o se abre al cambiar de vista. Con un deslizamiento corto para que
   * el cambio no chasque en mitad de una frase.
   */
  private ponerLaPuerta(): void {
    const ctx = this.context;
    if (!ctx || !this.entradaDeLaTripulacion || !this.lejosDeLaTripulacion) return;
    const { fuerza, corte } = comoSeOyeLaTripulacion(this.oido);
    const ahora = ctx.currentTime;
    this.entradaDeLaTripulacion.frequency.setTargetAtTime(corte, ahora, 0.05);
    this.lejosDeLaTripulacion.gain.setTargetAtTime(fuerza, ahora, 0.05);
    // La música suena en el mismo techo: desde la cabina de mando, tras la puerta.
    this.entradaDeLaMusica?.frequency.setTargetAtTime(corte, ahora, 0.05);
    this.lejosDeLaMusica?.gain.setTargetAtTime(fuerza, ahora, 0.05);
  }

  /** El firme que hay debajo de las ruedas. Ver `world/firme.ts`. */
  ponerFirme(firme: Firme): void {
    this.firme = firme;
  }

  /**
   * **El avión que suena**, entero: lo que dice su ficha del tren, los flaps,
   * los limpias, la APU, el aire y lo que aísla. Ver `avionQueSuena`.
   */
  ponerAvion(avion: AvionQueSuena): void {
    if (this.oidoDelVuelo) this.oidoDelVuelo.ponerAvion(avion);
    else this.oidoDelVuelo = new OidoDelVuelo(avion);
  }

  /**
   * Un trueno, ahora. `fuerza` es lo cerca que cayó, de 0 a 1.
   *
   * **El grabado, si ya está bajado** (#66): el de cerca, el de en medio o el
   * de lejos según la fuerza (`cualTrueno`), cada uno un poco más grave o más
   * agudo (`velocidadDelTrueno`), por la misma pared que la lluvia —entero
   * fuera, apagado dentro— y en el bus de ambiente, que se agacha cuando
   * habla alguien: un trueno no es una orden.
   *
   * **Y si no, el sintetizado**: un golpe de ruido muy grave que se abre en
   * cincuenta milisegundos y tarda dos segundos y medio en irse.
   */
  trueno(fuerza = 1): void {
    if (!this.thunderGain || !this.context) return;
    this.bajarLosTruenos();
    const ahora = this.context.currentTime;
    const grabado = this.truenos.get(cualTrueno(fuerza));
    if (grabado instanceof AudioBuffer && this.paredDelTrueno) {
      const fuente = this.context.createBufferSource();
      fuente.buffer = grabado;
      fuente.playbackRate.value = velocidadDelTrueno(Math.random());
      const volumen = this.context.createGain();
      volumen.gain.value = volumenDelTrueno(fuerza);
      fuente.connect(volumen).connect(this.paredDelTrueno);
      fuente.addEventListener("ended", () => volumen.disconnect());
      fuente.start(ahora);
      return;
    }
    const pico = 0.5 + 0.5 * Math.max(0, Math.min(1, fuerza));
    this.enchufeDelTrueno?.seguir(true, ahora);
    const g = this.thunderGain.gain;
    g.cancelScheduledValues(ahora);
    g.setValueAtTime(0, ahora);
    g.linearRampToValueAtTime(pico, ahora + 0.05);
    g.exponentialRampToValueAtTime(0.001, ahora + 2.5);
    g.setValueAtTime(0, ahora + 2.55);
  }

  /** Cambia el motor al de otra aeronave. */
  setEngine(spec: AircraftSound): void {
    this.engineSpec = spec;
  }

  /** Despierta el contexto. Se llama desde el primer gesto del jugador. */
  unlock(): void {
    if (!this.context) this.prepare();
    void this.context?.resume().catch(() => undefined);
  }

  /**
   * **El toque del altavoz**: calla, o devuelve lo que había.
   *
   * Recorría los tres pasos —normal, bajo, mudo— y ahora el bajo lo da el
   * deslizador. Al altavoz le queda lo que un niño de cuatro años necesita de
   * él: un toque, silencio; otro toque, vuelve.
   */
  alternarSilencio(): AudioLevel {
    return this.ponerVolumen(alternar(this.volumen), true);
  }

  /**
   * Pone un paso concreto. Lo usa la fila de sonido de los ajustes.
   *
   * Callar desde la fila no pierde la posición del deslizador, igual que
   * callar desde el altavoz. Y guarda las dos claves: la fila ya guardó el
   * paso, pero la posición fina tiene que ir con él o al volver discreparían.
   */
  ponerNivel(id: Paso): AudioLevel {
    if (pasoDe(this.volumen) === id) return this.level;
    return this.ponerVolumen(conPaso(id, this.volumen), true);
  }

  /**
   * El deslizador, de 0 a 1. `guardar` al soltarlo: mientras se arrastra se
   * oye, y se recuerda cuando se deja.
   */
  ponerPosicion(posicion: number, guardar: boolean): AudioLevel {
    return this.ponerVolumen(conPosicion(posicion), guardar);
  }

  private ponerVolumen(v: Volumen, guardar: boolean): AudioLevel {
    this.volumen = v;
    this.applyMasterGain();
    if (guardar) guardarVolumen(v);
    return this.level;
  }

  /** Silencia al ocultar la pestaña y devuelve el sonido al volver. */
  setActive(active: boolean): void {
    if (!this.context) return;
    if (active) void this.context.resume().catch(() => undefined);
    else void this.context.suspend().catch(() => undefined);
  }

  /**
   * Sigue al avión. Se llama una vez por fotograma.
   *
   * Todo se mueve con `setTargetAtTime`, que interpola exponencialmente en el
   * hilo de audio: si se escribieran los valores a pelo cada fotograma se
   * oirían escalones, y a 30 fps el motor sonaría a robot.
   */
  /**
   * @param stallWarnAt ángulo de ataque, en radianes, al que empieza a sonar
   *   la bocina de pérdida
   */
  update(
    state: FlightState,
    controls: ControlInputs,
    stallWarnAt = 0.24,
    /**
     * Y por dónde se está rodando, que hasta hoy la rodadura no lo sabía.
     *
     * Sonaba igual rodar por el asfalto de una pista que por un campo. Es la
     * mitad sonora de lo mismo que ya cambió en la física: el suelo tiene
     * tipo. Ver `world/superficie.ts`.
     */
    traqueteo = 1,
    /**
     * **Qué parte de los motores está en marcha**, de 0 a 1.
     *
     * Con uno parado en un bimotor, el que queda suena igual —mismas vueltas,
     * mismo gas— y el parado no suena: se oye la mitad de motor. Es la primera
     * pista de qué ha pasado, antes que cualquier aguja, y en un bimotor de
     * pistón es casi la única. Ver `flight/motores.ts`.
     */
    enMarcha = 1,
  ): void {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running") return;
    this.seguir(state, controls, stallWarnAt, traqueteo, enMarcha);
  }

  /**
   * Lo mismo que `update`, **sin preguntar si el contexto suena**.
   *
   * Es para medir: un contexto sin altavoz —el de `medirElCoste`— no está
   * nunca en marcha antes de renderizar, y lo que se quiere medir es justo
   * lo que costaría si lo estuviera.
   */
  seguir(
    state: FlightState,
    controls: ControlInputs,
    stallWarnAt = 0.24,
    traqueteo = 1,
    // Qué parte de los motores va. Ver `enMarcha` en `update`.
    enMarcha = 1,
  ): void {
    const ctx = this.context;
    if (!ctx) return;
    const now = ctx.currentTime;

    /*
     * **Los ruidos del vuelo, primero**: lo que deciden también toca al motor
     * —con la reversa puesta, las vueltas suben— y al viento y la lluvia de
     * siempre, que ahora suenan distinto según dónde se escuche.
     */
    const dt = now - this.ultimoPaso;
    this.ultimoPaso = now;
    const decidido = this.oidoDelVuelo?.paso(dt, {
      oido: this.oido,
      // La indicada y no la verdadera: lo que suena es el aire que pega, y a
      // diez mil metros hay la mitad.
      ias: indicatedAirspeed(state.airspeed, state.position.y),
      gs: state.groundSpeed,
      enElSuelo: state.onGround,
      vs: state.verticalSpeed,
      derrape: state.beta,
      motor: controls.engineOn,
      gas: controls.throttle,
      tren: controls.tren,
      flaps: controls.flaps,
      reversa: controls.reversa,
      ...(controls.reversaAbierta === undefined
        ? {}
        : { reversaAbierta: controls.reversaAbierta }),
      ...(controls.reversaDeLosQueVan === undefined
        ? {}
        : { reversaDeLosQueVan: controls.reversaDeLosQueVan }),
      ...(controls.reversaQueSeAbre === undefined
        ? {}
        : { reversaQueSeAbre: controls.reversaQueSeAbre }),
      aerofrenos: Math.max(controls.aerofrenos ?? 0, controls.frenosDeTierra ?? 0),
      lluvia: this.lluviaAhora,
      granizo: this.granizoAqui,
      firme: this.firme,
      traqueteo,
      vientoAqui: this.vientoAqui,
      racha: this.rachaAqui,
    });
    const n = decidido?.niveles ?? null;
    this.ultimosNiveles = n;
    if (n && this.ruidos) {
      this.ruidos.aplicar(n);
      for (const s of decidido!.sucesos) this.ruidos.tocar(s);
    }

    // ── Motor ───────────────────────────────────────────────────────────
    // El régimen sigue al gas pero con inercia: un motor de pistón no sube
    // de vueltas instantáneamente, y esa demora es la mitad de su carácter.
    const spec = this.engineSpec;
    // Apagado, las vueltas caen a cero y con ellas todo lo demás. La bajada
    // no es instantánea porque una hélice tiene inercia: sigue girando un
    // rato, cada vez más despacio, y ese sonido es el que marca el final de
    // un vuelo. Y con la reversa, las que pida la reversa: ver `gasDelMotor`.
    const gas = n ? n.gasDelMotor : controls.engineOn ? controls.throttle : 0;
    /*
     * **La receta de su familia**: qué suena y a cuánto. Ver
     * `receta-del-motor.ts`, que es quien sabe en qué se distingue un radial de
     * un turbofán; aquí solo se monta y se escribe.
     *
     * La nota es la frecuencia de encendido en un pistón y el paso de las palas
     * en una turbina, con las vueltas de la misma cuenta que la aguja del
     * cuadro —ver `vueltasDelMotor`—, salvo la hélice de un turbohélice en
     * vuelo, que gira a las del regulador.
     */
    const motor = sonidoDelMotor(spec, {
      gas,
      enMarcha: controls.engineOn,
      enElSuelo: state.onGround,
      altura: state.position.y,
    });
    const receta = this.montarLaReceta(ctx, spec.engine);
    const firing = motor.notaHz;

    /*
     * **El viraje se oye.**
     *
     * En un viraje mantenido el ala tiene que sostener más peso que el del
     * avión —a cuarenta y cinco grados de alabeo, un cuarenta por ciento más—,
     * y eso es más resistencia. Con el gas quieto, un motor de hélice de paso
     * fijo pierde vueltas: la nota baja un pelo y el motor se oye trabajar. Es
     * pequeño y es de las cosas que se notan sin saber que se notan.
     *
     * Se pide sin bajar de cero por si un descenso pronunciado deja el factor
     * de carga por debajo de uno; ahí el motor no se alivia, sencillamente no
     * pasa nada.
     */
    const carga = clamp(state.loadFactor - 1, 0, 1.2);
    // Un dos por ciento a 1,4 g, que es lo que pierde de vueltas de verdad.
    const enViraje = firing * (1 - carga * 0.05);
    this.engineTone?.frequency.setTargetAtTime(enViraje, now, 0.14);
    this.engineHarmonic?.frequency.setTargetAtTime(enViraje * 2.02, now, 0.14);
    // El gas cerrado tapa el motor: respuesta inmediata al oído aunque las
    // vueltas todavía estén bajando.
    this.engineFilter?.frequency.setTargetAtTime(900 + gas * 3200, now, 0.06);

    // La resonancia sube con las vueltas. Es lo que de verdad se oye cambiar
    // en un altavoz pequeño: el fundamental está por debajo de lo que
    // reproduce, así que si el timbre no se mueve, el motor suena plano por
    // mucho que la nota suba.
    this.growl?.frequency.setTargetAtTime(
      // Y el timbre se abre un poco en el viraje: es el motor cargado.
      spec.growlHz + gas * spec.growlRise + carga * 26,
      now,
      0.12,
    );

    // Esfuerzo: el motor canta distinto trepando que en descenso, aunque el
    // gas no se toque. Es carga aerodinámica, y se oye.
    const load = clamp(state.verticalSpeed / 6, -1, 1);
    /*
     * **Una sola escritura, y con la constante rápida.**
     *
     * Esto se programaba **dos veces por fotograma**: una arriba con el gas
     * solo y constante de una décima —«respuesta inmediata al oído aunque las
     * vueltas todavía estén bajando»— y otra aquí con el esfuerzo añadido y
     * constante de segundo y medio. La segunda anulaba a la primera, así que
     * la respuesta inmediata era código muerto y el gas tardaba segundo y
     * medio en oírse: cerrar gases en corta final no sonaba a cerrar gases.
     *
     * Un nodo de ganancia tiene un valor y una constante, así que se escribe
     * una vez con el objetivo entero. Y la constante es la rápida: los
     * términos de esfuerzo —régimen de ascenso y carga en viraje— se mueven
     * despacio por sí solos, así que no pierden nada, y el gas gana lo que
     * llevaba perdido.
     */
    // La parte que suena: con uno de dos parado, la mitad. Ver `enMarcha`.
    const parte = clamp(enMarcha, 0, 1);
    // Con el helicóptero, el motor de avión calla: suenan su rotor y sus turbinas.
    const deAvion = this.sonidoDelRotor ? 0 : 1;
    const nota =
      ((controls.engineOn ? 0.1 : 0) + gas * 0.14 + load * 0.03 + carga * 0.02) *
      parte *
      deAvion;
    this.engineGain?.gain.setTargetAtTime(nota, now, 0.1);
    // La capa de aire: la hélice, o el chorro de un turbofán. Ver `aire` en la receta.
    this.propGain?.gain.setTargetAtTime(motor.aire.fuerza * parte * deAvion, now, 1.4);
    this.sonarElRotor(now);
    this.propFilter?.frequency.setTargetAtTime(motor.aire.hz, now, 0.1);
    if (receta) this.sonarLaReceta(receta, motor, parte * deAvion, now);

    // ── Viento ──────────────────────────────────────────────────────────
    // El viento sube con la velocidad y además con el derrape: volar de lado
    // hace más ruido, y es la única pista sonora de que el viraje va sucio.
    // Cuánto y cómo, según dónde se escuche: ver `curvaDelViento`.
    if (n) {
      this.windGain?.gain.setTargetAtTime(n.viento.nivel, now, 0.12);
      this.windWhistle?.frequency.setTargetAtTime(n.viento.silbidoHz, now, 0.12);
      this.fijar(this.windWhistle?.gain, n.viento.silbido, now, 0.3);
      this.windBody?.frequency.setTargetAtTime(n.viento.cuerpoHz, now, 0.15);
    } else {
      const speed = Math.min(1, state.airspeed / WIND_REFERENCE);
      const slip = Math.min(1, Math.abs(state.beta) * 5);
      this.windGain?.gain.setTargetAtTime(
        speed * speed * 0.34 * (1 + slip * 0.5),
        now,
        0.12,
      );
      this.windWhistle?.frequency.setTargetAtTime(600 + speed * 1900, now, 0.12);
      this.windBody?.frequency.setTargetAtTime(420 + slip * 340, now, 0.15);
    }

    // ── Lluvia de fuera ─────────────────────────────────────────────────
    // El siseo y el cuerpo de siempre, que dentro entran por la pared.
    if (n) {
      this.enchufeDeLaLluvia?.seguir(n.lluvia.siseo > 1e-4, now);
      this.fijar(this.rainGain?.gain, n.lluvia.siseo, now, 0.4);
      // El cuerpo grave solo con lluvia de verdad: la llovizna es siseo y ya.
      this.fijar(this.rainBodyGain?.gain, n.lluvia.cuerpo, now, 0.4);
      // Y el grave se abre al correr: más agua por segundo contra el mismo morro.
      this.fijar(this.rainBody?.frequency, n.lluvia.cuerpoHz, now, 0.4);
    }

    // ── Bocina de pérdida ───────────────────────────────────────────────
    // Suena a partir del ochenta y cinco por ciento del ángulo crítico, que
    // es donde la pone un fabricante: da unos segundos para bajar el morro.
    const margin = clamp((Math.abs(state.alpha) - stallWarnAt) / 0.06, 0, 1);
    /*
     * **Y es bocina o sacudidor, según el avión.** La bocina es la de una
     * avioneta y la del 1900D; un avión de línea de Boeing o de Embraer avisa
     * con el sacudidor de palanca, que traquetea, y no lleva bocina. Ver
     * `ponerAvisoDePerdida`.
     */
    const conBocina = this.perdidaSuena === "bocina";
    this.margenDePerdida = margin;
    this.hornGain?.gain.setTargetAtTime(conBocina ? margin * 0.16 : 0, now, 0.05);
    this.shakerGain?.gain.setTargetAtTime(conBocina ? 0 : margin * SACUDIDOR.fuerza, now, 0.03);

    // ── Bataneo de pérdida ──────────────────────────────────────────────
    // Late antes de que el HUD avise: el aire tiembla cuando el flujo empieza
    // a desprenderse, y eso enseña a bajar el morro sin una sola palabra.
    const buffet = state.stalled ? 0.55 : 0;
    this.buffetGain?.gain.setTargetAtTime(buffet, now, 0.08);

    // ── Rodadura ────────────────────────────────────────────────────────
    // Más fuerte cuanto más blando el suelo: un campo suena a campo. Con tope,
    // que un ruido de rodadura por encima del motor deja de ser rodadura. Y
    // con la velocidad **del suelo**: ver `rodadura.rumor` en `ruidos.ts`.
    const rolling = state.onGround ? Math.min(1, state.groundSpeed / 32) : 0;
    const rumor = n ? n.rodadura.rumor : Math.min(0.34, rolling * rolling * 0.2 * traqueteo);
    this.enchufeDeLaRodadura?.seguir(rumor > 1e-4, now);
    this.fijar(this.rollGain?.gain, rumor, now, 0.08);
    // Y el trueno se desenchufa solo cuando acaba: ver `trueno`.
    this.enchufeDelTrueno?.seguir(false, now);
  }

  /**
   * Escribe una perilla **solo si ha cambiado**: la lluvia, la rodadura y el
   * silbido pasan casi todo el vuelo quietos, y cada `setTargetAtTime` es un
   * suceso más en la línea de tiempo del parámetro y un rato del fotograma.
   */
  private fijar(
    param: AudioParam | undefined,
    valor: number,
    ahora: number,
    constante: number,
  ): void {
    if (!param) return;
    const antes = this.escrito.get(param);
    if (antes !== undefined && Math.abs(valor - antes) < Math.max(1e-4, Math.abs(antes) * 0.01))
      return;
    this.escrito.set(param, valor);
    param.setTargetAtTime(valor, ahora, constante);
  }
  private readonly escrito = new Map<AudioParam, number>();

  /**
   * **Lo que suena ahora en cada capa, medido**: el valor eficaz de cada una
   * en decibelios, y lo que se decidió para ellas. Para el banco de sonidos:
   * la reproducción de verdad no se puede oír desde un banco, pero se puede
   * medir. Ver `scripts/verificar-sonidos.mjs`.
   */
  medirLosRuidos(): { oido: Oido; medida: Medida; niveles: Niveles | null } | null {
    if (!this.ruidos) return null;
    return { oido: this.oido, medida: this.ruidos.medir(), niveles: this.ultimosNiveles };
  }

  /** El espectro de una capa de los ruidos, para el banco. Ver `RuidosEnElAire.espectro`. */
  espectroDeLosRuidos(nombre: string): { fs: number; db: number[] } | null {
    return this.ruidos?.espectro(nombre) ?? null;
  }

  /** Y la forma de onda de una capa, para el banco. Ver `RuidosEnElAire.muestras`. */
  muestrasDeLosRuidos(nombre: string): { fs: number; datos: number[] } | null {
    return this.ruidos?.muestras(nombre) ?? null;
  }

  /** Lo que suena del helicóptero ahora, o `null` en un avión. Para el banco. */
  rotorQueSuena(): LoQueSuenaElRotor | null {
    return this.sonidoDelRotor;
  }

  /** Y los golpes sueltos que han sonado desde la última vez. Para el banco. */
  ruidosTocados(): string[] {
    return this.ruidos?.sacarTocados() ?? [];
  }

  /**
   * **Un ruido de la gente de la cabina**: una hebilla o alguien que se
   * levanta, al llegar al puesto. Lo pide `game.ts` con lo que dice la
   * escena de pasaje. Ver `audio/gente-del-pasaje.ts`.
   */
  ruidoDeLaGente(r: RuidoDeLaGente): void {
    this.ruidos?.tocarLaGente(r);
  }

  /**
   * Cómo anda el sonido por dentro. Para los bancos.
   *
   * Lo que hay que poder mirar desde fuera es que el contexto sigue **vivo**
   * con un panel abierto: si se suspendiera, `cue` no tocaría nada y la concha
   * sería muda sin que ningún banco se enterara, porque no hay nada que mirar
   * en la pantalla. Ver `callarElMundo`.
   */
  comoVa(): { contexto: string; mundoCallado: boolean; bocinaDelTren: boolean; sobrevelocidad: boolean } {
    return {
      contexto: this.context?.state ?? "sin contexto",
      mundoCallado: this.mundoCallado,
      // Y si pita la bocina del tren: el banco no la oye, pero la puede mirar.
      bocinaDelTren: this.bocinaDelTrenSuena,
      // Y lo mismo el claxon de sobrevelocidad.
      sobrevelocidad: this.claxonSuena,
    };
  }

  /** Toca uno de los motivos del idioma sonoro. Están en `MOTIVOS`. */
  cue(kind: Cue): void {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running" || !this.master) return;
    const m = MOTIVOS[kind];
    /*
     * **Los que avisan van por el bus de avisos, y los demás por el de
     * interfaz.**
     *
     * No es una etiqueta: el bus de avisos manda agacharse a todo lo demás y
     * suena por encima. Un «lo conseguiste» no tiene que taparle el motor a
     * nadie; una alarma de pérdida sí, y por eso están separados.
     */
    const suBus: Bus = m.manda ? "avisos" : "interfaz";
    if (m.manda) this.agacharUnRato(m.notas.length * 0.2);
    /*
     * **Los tonos de la cabina suenan donde están**: en el techo del pasaje.
     * Desde ahí van por el altavoz de la megafonía, que es el que los toca en
     * un avión; desde la cabina de mando y desde fuera se oyen más flojos, y
     * el de un pasajero que llama, solo en el pasaje. Ver `fuerzaDelTono`.
     */
    const delTecho = esTonoDeCabina(kind);
    const fuerza = (m.fuerza ?? FUERZA) * (delTecho ? fuerzaDelTono(kind, this.oido) : 1);
    if (fuerza <= 0) return;
    const porElAltavoz = delTecho && this.oido === "pasaje" ? this.entradaDeAltavoz : null;
    m.notas.forEach((frecuencia, i) => {
      this.pluck(
        frecuencia,
        ctx.currentTime + i * m.paso,
        m.dura,
        suBus,
        fuerza,
        porElAltavoz,
      );
    });
  }

  /**
   * **Qué suena con la pérdida en este avión**: la bocina o el sacudidor de
   * palanca. Ver `AvisosDeABordo.perdida` en `flight/aircraft.ts`.
   */
  ponerAvisoDePerdida(suena: "bocina" | "sacudidor"): void {
    this.perdidaSuena = suena;
  }

  /**
   * **La bocina del tren**, sonando o callada, y a cuántos pitidos por minuto;
   * `null`, la seguida, sin pitidos, la del 747.
   *
   * Como la de pérdida, suena mientras dura y no de una vez: la decide el
   * juego en cada paso con lo que mira el interruptor de su tipo —ver
   * `suenaLaBocinaDelTren` en `flight/tren.ts`— y aquí solo se abre o se
   * cierra. Por el bus de avisos y sin pedir turno a nadie: es del avión.
   */
  ponerBocinaDelTren(suena: boolean, pitidosPorMinuto: number | null = 90): void {
    const ctx = this.context;
    this.bocinaDelTrenSuena = suena;
    if (!ctx) return;
    const now = ctx.currentTime;
    const seguida = suena && pitidosPorMinuto === null;
    const aPitidos = suena && pitidosPorMinuto !== null;
    this.fijar(this.gearHornPulse?.frequency, pitidosPorSegundo(pitidosPorMinuto ?? 90), now, 0.01);
    this.fijar(this.gearHornGain?.gain, aPitidos ? BOCINA_DEL_TREN.fuerza : 0, now, 0.02);
    this.enchufeDeLaBocinaSeguida?.seguir(seguida, now);
    this.fijar(this.bocinaSeguidaGain?.gain, seguida ? BOCINA_DE_BOEING.fuerza : 0, now, 0.02);
  }

  /**
   * **El aviso de sobrevelocidad**, sonando o callado: el claxon, en el tipo
   * que avisa con él, o `null` callado.
   *
   * Como la bocina del tren, suena mientras dura: lo decide el juego en cada
   * paso con lo que mira la caja de su tipo —ver `porQueSuenaLaSobrevelocidad`
   * en `flight/aviso-de-sobrevelocidad.ts`— y aquí solo se abre o se cierra.
   * Por el bus de avisos y sin pedir turno a nadie: es del avión.
   */
  ponerAvisoDeSobrevelocidad(suena: "claxon" | null): void {
    const ctx = this.context;
    this.claxonSuena = suena === "claxon";
    if (!ctx) return;
    const now = ctx.currentTime;
    this.enchufeDelClaxon?.seguir(this.claxonSuena, now);
    this.fijar(this.claxonGain?.gain, this.claxonSuena ? CLAXON.fuerza : 0, now, 0.01);
  }

  /**
   * **Un aviso de a bordo que no habla**, sintetizado y de una vez: la sirena
   * del automático de Boeing o su pitido de precaución. Ver
   * `audio/tonos-de-aviso.ts`.
   *
   * Lo pide la voz de la máquina como pediría una grabación, y por eso cumple
   * lo mismo que `encadenarVoz`: devuelve con qué cortarlo, o `null` si ahora
   * no puede sonar, y `alAcabar` llega al terminar, también si se corta. Por
   * el bus de avisos, como las voces de las cajas.
   */
  tocarTonoDeABordo(clave: string, alAcabar: () => void): (() => void) | null {
    const ctx = this.context;
    const forma = FORMAS[clave as TonoDeABordo];
    if (!ctx || ctx.state !== "running" || !this.master || !forma) return null;
    const empieza = ctx.currentTime + 0.02;
    const salida = ctx.createGain();
    salida.gain.value = forma.fuerza;
    // Con su banda medida, por un filtro que la deja oír; si no, tal cual.
    let entrada: AudioNode = salida;
    if (forma.banda) {
      const banda = ctx.createBiquadFilter();
      banda.type = "bandpass";
      banda.frequency.value = forma.banda.hz;
      banda.Q.value = forma.banda.q;
      banda.connect(salida);
      entrada = banda;
    }
    salida.connect(this.bus("avisos"));
    const fuentes: OscillatorNode[] = [];
    for (const n of forma.notas) {
      const o = ctx.createOscillator();
      o.type = forma.onda;
      o.frequency.setValueAtTime(n.desde, empieza + n.en);
      if (n.hasta !== n.desde)
        o.frequency.linearRampToValueAtTime(n.hasta, empieza + n.en + n.dura);
      const g = ctx.createGain();
      // Entra y sale en cinco milisegundos: sin el chasquido de un corte seco.
      g.gain.setValueAtTime(0, empieza + n.en);
      g.gain.linearRampToValueAtTime(1, empieza + n.en + 0.005);
      g.gain.setValueAtTime(1, empieza + n.en + n.dura - 0.005);
      g.gain.linearRampToValueAtTime(0, empieza + n.en + n.dura);
      o.connect(g).connect(entrada);
      o.start(empieza + n.en);
      o.stop(empieza + n.en + n.dura + 0.01);
      fuentes.push(o);
    }
    const dura = duracionDe(forma);
    this.agacharUnRato(dura);
    /*
     * El final lo da la última nota, como en `encadenarVoz`: un reloj de fuera
     * se adelanta o se retrasa con un fotograma largo.
     */
    let avisado = false;
    const acabo = (): void => {
      if (avisado) return;
      avisado = true;
      alAcabar();
    };
    fuentes[fuentes.length - 1]?.addEventListener("ended", acabo);
    return () => {
      for (const f of fuentes) {
        try {
          f.stop();
        } catch {
          // Ya había acabado. Cortar lo que no suena no es un fallo.
        }
      }
      salida.disconnect();
      if (entrada !== salida) entrada.disconnect();
      acabo();
    };
  }

  // ── Construcción del grafo ────────────────────────────────────────────

  private build(): void {
    const ctx = this.context!;

    // Compresor siempre en el bus principal: altavoz de tablet más veinte
    // fuentes son picos garantizados.
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.ratio.value = 4;
    compressor.knee.value = 12;

    this.master = ctx.createGain();
    this.master.gain.value = this.level.gain;
    this.master.connect(compressor);
    /*
     * **Y un limitador detrás del compresor, que no son lo mismo.**
     *
     * El compresor de arriba pega la mezcla —sube lo bajo y baja lo alto, con
     * calma—. El limitador es la red: relación veinte a uno, ataque de tres
     * milisegundos y umbral en menos tres, para que un pico no llegue nunca
     * al altavoz de una tablet, que es donde recortar suena a rotura.
     */
    const limitador = ctx.createDynamicsCompressor();
    limitador.threshold.value = -3;
    limitador.ratio.value = 20;
    limitador.knee.value = 0;
    limitador.attack.value = 0.003;
    limitador.release.value = 0.1;
    compressor.connect(limitador);
    limitador.connect(ctx.destination);

    // Los ocho buses, cada uno a su nivel. Ver `audio/mezcla.ts`.
    const niveles = nivelesAhora(false, this.level.gain);
    this.buses = Object.fromEntries(
      BUSES.map((nombre) => {
        const bus = ctx.createGain();
        bus.gain.value = niveles[nombre];
        bus.connect(this.master!);
        return [nombre, bus];
      }),
    ) as Record<Bus, GainNode>;

    /*
     * ── Y la radio suena a radio ──────────────────────────────────────
     *
     * Una radio de aviación no es una voz más floja: es una voz **estrecha**.
     * El canal va de unos trescientos hercios a unos dos mil quinientos, y ese
     * recorte es lo que hace que se reconozca al instante — quita el cuerpo
     * grave de la voz y le deja el filo. Pedido jugando: «las voces de radio
     * deben sonar más a radio y no tan altas».
     *
     * Y son los números de verdad, no un efecto: el ancho de banda de una
     * radio VHF aeronáutica es ése. Quien lo oiga aquí y luego oiga una de
     * verdad va a reconocer la misma voz.
     *
     * Dos filtros en cadena y no uno de paso de banda: con un solo biquad, la
     * caída a cada lado es la misma y demasiado suave. Con un paso alto y un
     * paso bajo se elige cada lado por separado, que es lo que hace la
     * diferencia entre «voz apagada» y «voz por radio».
     *
     * Lo que pasa por aquí son las **grabaciones**. La voz del navegador no
     * puede: `speechSynthesis` toca por su cuenta y no entra en el grafo de
     * audio, así que a ésa se le baja el volumen y nada más. Un motivo más
     * para acabar grabando todas las frases de radio.
     */
    const agudo = ctx.createBiquadFilter();
    agudo.type = "highpass";
    agudo.frequency.value = 300;
    agudo.Q.value = 0.7;
    const grave = ctx.createBiquadFilter();
    grave.type = "lowpass";
    grave.frequency.value = 2500;
    grave.Q.value = 0.7;
    /*
     * Y un poco de realce alrededor de los dos kilohercios, que es donde está
     * la inteligibilidad de una consonante. Una radio recorta y **a la vez**
     * empuja ahí: sin eso, estrechar la banda solo suena a tapado.
     */
    const filo = ctx.createBiquadFilter();
    filo.type = "peaking";
    filo.frequency.value = 2000;
    filo.Q.value = 1.2;
    filo.gain.value = 4;
    agudo.connect(grave).connect(filo).connect(this.buses.radio);
    this.entradaDeRadio = agudo;

    /*
     * ── Y la megafonía suena a megafonía ──────────────────────────────
     *
     * Que es otra cosa que la radio, y por eso otra cadena. La radio es
     * **estrecha**; la megafonía de una cabina de pasaje es ancha pero sin
     * cuerpo —un altavoz pequeño en el techo no da graves— y se oye con el
     * rebote de los demás altavoces del pasillo, que llegan unas centésimas
     * más tarde. Eso es lo que se reconoce en cualquier avión antes de
     * entender una palabra: «señores pasajeros» dicho desde el techo.
     *
     * Sin esto la comandante sonaba sentada al lado, igual que la instructora,
     * y con la tripulación de cabina hablando también por ahí hacía falta que
     * las dos vías se distinguieran de oído. Va al bus de voz y no al de radio:
     * se agacha y se levanta como la voz, porque es voz de dentro del avión.
     */
    const sinGraves = altavozDelTecho(ctx, this.buses.voz);
    this.entradaDeAltavoz = sinGraves;
    /*
     * **Y la tripulación, por el mismo altavoz con la puerta delante.** Habla
     * desde la cabina de pasaje: desde la de mando se oye a través de la
     * puerta, más lejos y sin agudos. Ver `comoSeOyeLaTripulacion`.
     */
    const tripulacion = conLaPuerta(ctx, sinGraves, this.oido);
    this.entradaDeLaTripulacion = tripulacion.puerta;
    this.lejosDeLaTripulacion = tripulacion.lejos;
    /*
     * **Y el hilo musical, por otro altavoz igual que va al bus de la
     * música**: suena como la megafonía —es el mismo techo— pero se mezcla
     * como música, dieciocho decibelios por debajo de la voz y agachándose
     * cuando alguien habla. Por el bus de la voz no se agacharía nunca. Ver
     * `ponerMusica`.
     */
    const musica = conLaPuerta(ctx, altavozDelTecho(ctx, this.buses.musica), this.oido);
    this.entradaDeLaMusica = musica.puerta;
    this.lejosDeLaMusica = musica.lejos;

    const noise = this.noiseBuffer();

    /*
     * ── Los ruidos del vuelo, y la pared ─────────────────────────────
     *
     * Van antes que el viento y la lluvia porque estos dos entran ahora por
     * **la pared**: lo que suena fuera del avión se oye desde dentro a través
     * del fuselaje, apagado y sin agudos. Ver `audio/ruidos-en-el-aire.ts`.
     */
    this.ruidos = this.sinRuidos
      ? null
      : new RuidosEnElAire(ctx, noise, this.bus("ambiente"));
    const pared = this.ruidos?.pared ?? this.bus("ambiente");

    // ── Motor: dos tonos y una capa de ruido de hélice ──────────────────
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = "lowpass";
    this.engineFilter.Q.value = 1.1;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.salidaDelMotor = ctx.createGain();
    this.salidaDelMotor.connect(this.bus("motor"));
    this.engineFilter.connect(this.engineGain).connect(this.salidaDelMotor);

    // Resonancia en la banda en la que el oído sitúa un motor. Sin ella, en
    // un altavoz pequeño el motor se oye como un soplido sin carácter.
    const growl = ctx.createBiquadFilter();
    growl.type = "peaking";
    growl.frequency.value = 420;
    growl.Q.value = 2.2;
    growl.gain.value = 11;
    this.growl = growl;
    this.engineFilter.disconnect();
    this.engineFilter.connect(growl).connect(this.engineGain);

    this.engineTone = ctx.createOscillator();
    this.engineTone.type = "sawtooth";
    this.engineTone.connect(this.engineFilter);
    this.engineTone.start();

    // Un segundo tono ligeramente desafinado: sin él suena a sierra y no a
    // motor. El batido entre los dos es lo que da la aspereza.
    this.engineHarmonic = ctx.createOscillator();
    this.engineHarmonic.type = "square";
    const harmonicGain = ctx.createGain();
    harmonicGain.gain.value = 0.32;
    this.engineHarmonic.connect(harmonicGain).connect(this.engineFilter);
    this.engineHarmonic.start();

    this.propFilter = ctx.createBiquadFilter();
    this.propFilter.type = "bandpass";
    this.propFilter.Q.value = 1.6;
    this.propGain = ctx.createGain();
    this.propGain.gain.value = 0;
    this.loopNoise(noise)
      .connect(this.propFilter)
      .connect(this.propGain)
      .connect(this.salidaDelMotor);
    this.receta = null;

    // ── Viento: cuerpo grave y silbido agudo ────────────────────────────
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    this.windGain.connect(pared);

    this.windBody = ctx.createBiquadFilter();
    this.windBody.type = "bandpass";
    this.windBody.frequency.value = 520;
    this.windBody.Q.value = 0.7;

    this.windWhistle = ctx.createBiquadFilter();
    this.windWhistle.type = "peaking";
    this.windWhistle.Q.value = 7;
    this.windWhistle.gain.value = 14;

    const windSource = this.loopNoise(noise);
    windSource
      .connect(this.windBody)
      .connect(this.windWhistle)
      .connect(this.windGain);

    // Bataneo: un oscilador lento que modula la ganancia del viento.
    this.buffetOscillator = ctx.createOscillator();
    this.buffetOscillator.frequency.value = BUFFET_HZ;
    this.buffetGain = ctx.createGain();
    this.buffetGain.gain.value = 0;
    this.buffetOscillator.connect(this.buffetGain).connect(this.windGain.gain);
    this.buffetOscillator.start();

    // ── Bocina de pérdida: onda cuadrada pulsada, como una lengüeta ─────
    const horn = ctx.createOscillator();
    horn.type = "square";
    horn.frequency.value = 800;
    this.hornGain = ctx.createGain();
    this.hornGain.gain.value = 0;
    const hornShape = ctx.createGain();
    hornShape.gain.value = 0;
    horn.connect(hornShape).connect(this.hornGain).connect(this.bus("avisos"));
    horn.start();

    // El pulso: una lengüeta real no da un tono limpio, tiembla.
    this.hornPulse = ctx.createOscillator();
    this.hornPulse.frequency.value = 6.5;
    const pulseDepth = ctx.createGain();
    pulseDepth.gain.value = 0.5;
    this.hornPulse.connect(pulseDepth).connect(hornShape.gain);
    hornShape.gain.value = 0.5;
    this.hornPulse.start();

    /*
     * ── La bocina del tren: pitidos, no un tono seguido ─────────────────
     *
     * Una cuadrada que un pulso de su mismo tipo de onda abre y cierra: la
     * cuadrada del pulso va de menos uno a uno, y con la mitad de ganancia
     * sobre una base de un medio deja la bocina en cero o en uno, mitad y
     * mitad. Ver `BOCINA_DEL_TREN` en `audio/tonos-de-aviso.ts`.
     */
    const bocinaDelTren = ctx.createOscillator();
    bocinaDelTren.type = "square";
    bocinaDelTren.frequency.value = BOCINA_DEL_TREN.nota;
    const abreLaBocina = ctx.createGain();
    abreLaBocina.gain.value = 0.5;
    this.gearHornGain = ctx.createGain();
    this.gearHornGain.gain.value = 0;
    bocinaDelTren.connect(abreLaBocina).connect(this.gearHornGain).connect(this.bus("avisos"));
    bocinaDelTren.start();
    this.gearHornPulse = ctx.createOscillator();
    this.gearHornPulse.type = "square";
    this.gearHornPulse.frequency.value = pitidosPorSegundo(90);
    const mitad = ctx.createGain();
    mitad.gain.value = 0.5;
    this.gearHornPulse.connect(mitad).connect(abreLaBocina.gain);
    this.gearHornPulse.start();

    /*
     * ── La bocina seguida del tren, la del 747: un tono sin cortes ───────
     *
     * Un diente de sierra en su fundamental, con todos sus armónicos, por un
     * filtro de banda que deja los fuertes de la medida. Es la misma bocina
     * que la del aviso de configuración de despegue, pero sin cortes. Va
     * enchufada solo mientras suena. Ver `BOCINA_DE_BOEING` en
     * `audio/tonos-de-aviso.ts`.
     */
    const bocinaSeguida = ctx.createOscillator();
    bocinaSeguida.type = "sawtooth";
    bocinaSeguida.frequency.value = BOCINA_DE_BOEING.fundamental;
    const bandaDeLaBocina = ctx.createBiquadFilter();
    bandaDeLaBocina.type = "bandpass";
    bandaDeLaBocina.frequency.value = BOCINA_DE_BOEING.banda;
    bandaDeLaBocina.Q.value = BOCINA_DE_BOEING.q;
    this.bocinaSeguidaGain = ctx.createGain();
    this.bocinaSeguidaGain.gain.value = 0;
    bocinaSeguida.connect(bandaDeLaBocina).connect(this.bocinaSeguidaGain);
    bocinaSeguida.start();
    this.enchufeDeLaBocinaSeguida = new Enchufe(this.bocinaSeguidaGain, this.bus("avisos"), 1);

    /*
     * ── El claxon de sobrevelocidad: golpes de ruido, no un tono ─────────
     *
     * Ruido por un filtro de banda en la joroba de su espectro, abierto por
     * un triángulo de diecisiete por segundo al que una curva le deja solo la
     * cresta: pulsos triangulares de 35 ms con 25 de silencio. Va enchufado
     * solo mientras suena. Ver `CLAXON` en `audio/tonos-de-aviso.ts`.
     */
    const joroba = ctx.createBiquadFilter();
    joroba.type = "bandpass";
    joroba.frequency.value = CLAXON.banda;
    joroba.Q.value = 1.2;
    const golpes = ctx.createGain();
    golpes.gain.value = 0;
    this.claxonGain = ctx.createGain();
    this.claxonGain.gain.value = 0;
    this.loopNoise(noise).connect(joroba).connect(golpes).connect(this.claxonGain);
    const triangulo = ctx.createOscillator();
    triangulo.type = "triangle";
    triangulo.frequency.value = golpesDelClaxon();
    const cresta = ctx.createWaveShaper();
    cresta.curve = curvaDelClaxon();
    triangulo.connect(cresta).connect(golpes.gain);
    triangulo.start();
    this.enchufeDelClaxon = new Enchufe(this.claxonGain, this.bus("avisos"), 1);

    // ── El sacudidor de palanca: un golpeteo grave, no un tono ─────────
    // Ver `SACUDIDOR` en `audio/tonos-de-aviso.ts`.
    const motorDelSacudidor = ctx.createOscillator();
    motorDelSacudidor.type = "sawtooth";
    motorDelSacudidor.frequency.value = SACUDIDOR.golpeteo;
    const chapa = ctx.createBiquadFilter();
    chapa.type = "bandpass";
    chapa.frequency.value = SACUDIDOR.banda;
    chapa.Q.value = 0.8;
    this.shakerGain = ctx.createGain();
    this.shakerGain.gain.value = 0;
    motorDelSacudidor.connect(chapa).connect(this.shakerGain).connect(this.bus("avisos"));
    motorDelSacudidor.start();

    /*
     * ── Lluvia: ruido filtrado, y un trueno que es el mismo ruido ────────
     *
     * Pedida con el resto del tiempo —«lluvia, tormenta»— y aquí no había nada,
     * aunque la cabecera de `mezcla.ts` lleva desde el primer día diciendo «con
     * motor, **lluvia**, viento y una voz de cabina a la vez».
     *
     * Dos capas, que es lo que distingue la llovizna del aguacero para el oído:
     * un siseo agudo —las gotas pequeñas contra el cristal— y un cuerpo grave
     * —el agua contra el fuselaje—. La llovizna es casi todo siseo; un aguacero
     * tiene los dos y el grave manda.
     */
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0;
    this.enchufeDeLaLluvia = new Enchufe(this.rainGain, pared, 2);

    const rainHiss = ctx.createBiquadFilter();
    rainHiss.type = "highpass";
    rainHiss.frequency.value = 2200;
    this.loopNoise(noise).connect(rainHiss).connect(this.rainGain);

    this.rainBody = ctx.createBiquadFilter();
    this.rainBody.type = "bandpass";
    this.rainBody.frequency.value = 420;
    this.rainBody.Q.value = 0.6;
    this.rainBodyGain = ctx.createGain();
    this.rainBodyGain.gain.value = 0;
    this.loopNoise(noise)
      .connect(this.rainBody)
      .connect(this.rainBodyGain)
      .connect(this.rainGain);

    /*
     * **Y el trueno sintetizado**, para cuando el grabado no ha llegado: un
     * golpe de ruido muy grave con una cola larga. Va al bus de ambiente, no
     * al de avisos: un trueno no es una orden. El grabado va por la misma
     * pared (`paredDelTrueno`). Ver `trueno` y `truenos.ts`.
     */
    const thunderFilter = ctx.createBiquadFilter();
    thunderFilter.type = "lowpass";
    thunderFilter.frequency.value = 180;
    thunderFilter.Q.value = 0.9;
    this.thunderGain = ctx.createGain();
    this.thunderGain.gain.value = 0;
    this.loopNoise(noise)
      .connect(thunderFilter)
      .connect(this.thunderGain);
    // Lo que dura un trueno y un poco más: ver `trueno`.
    this.enchufeDelTrueno = new Enchufe(this.thunderGain, pared, 3);
    this.paredDelTrueno = pared;

    // ── Rodadura ────────────────────────────────────────────────────────
    const rollFilter = ctx.createBiquadFilter();
    rollFilter.type = "lowpass";
    rollFilter.frequency.value = 260;
    this.rollGain = ctx.createGain();
    this.rollGain.gain.value = 0;
    this.loopNoise(noise).connect(rollFilter).connect(this.rollGain);
    this.enchufeDeLaRodadura = new Enchufe(this.rollGain, this.bus("ambiente"), 1);

    // Y las capas de siempre, para que el banco las mida junto a las nuevas.
    this.ruidos?.anotar("viento", this.windGain);
    this.ruidos?.anotar("lluvia", this.rainGain);
    this.ruidos?.anotar("rumor", this.rollGain);
    // El motor entero, y sus dos capas comunes por separado: la nota y el aire.
    this.ruidos?.anotar("motor", this.salidaDelMotor);
    this.ruidos?.anotar("motorNota", this.engineGain);
    this.ruidos?.anotar("motorAire", this.propGain);
    this.ruidos?.anotar("todo", limitador);
  }

  /**
   * **Para medir**: monta el grafo entero en el contexto que se le dé —uno
   * sin altavoz, de los que renderizan más deprisa que el reloj— en vez de
   * en el del navegador. Con `sinRuidos`, sin los ruidos del vuelo: lo que
   * cuestan sale de comparar los dos montajes. Ver `medirElCoste` en
   * `dev/sondas.ts`.
   */
  montarEn(ctx: BaseAudioContext, sinRuidos = false): void {
    this.sinRuidos = sinRuidos;
    this.context = ctx as AudioContext;
    this.build();
  }
  private sinRuidos = false;

  /**
   * **Lo que suena del helicóptero en este fotograma**, o `null` en un avión. Lo
   * pone el juego cada fotograma; ver `sonidoDelRotor` en `audio/rotor.ts`.
   */
  ponerRotor(s: LoQueSuenaElRotor | null): void {
    this.sonidoDelRotor = s;
  }

  /**
   * **Las voces del helicóptero**: el soplido grave del rotor que late con el paso
   * de las palas, la nota del rotor de cola y el silbido de las turbinas.
   *
   * El latido es un oscilador al ritmo de las palas, afilado para que cada pasada
   * sea un golpe corto y no una ola, que modula la ganancia del soplido. Es la
   * forma barata del «flap-flap»: dos nodos, sin muestras grabadas.
   */
  private sonarElRotor(now: number): void {
    const s = this.sonidoDelRotor;
    const ctx = this.context;
    if (!ctx) return;
    if (!s && !this.vocesDelRotor) return;
    const v = this.vocesDelRotor ?? (this.vocesDelRotor = this.montarElRotor(ctx));
    const rotor = s?.rotor ?? 0;
    const golpe = s?.golpe ?? 0;
    v.latido.frequency.setTargetAtTime(Math.max(0.1, s?.golpesHz ?? 0.1), now, 0.1);
    // La base del soplido, y encima los golpes: cuanto más marcados, menos soplido liso.
    v.soplido.gain.setTargetAtTime(rotor * 0.07 * (1 - golpe * 0.5), now, 0.15);
    v.golpe.gain.setTargetAtTime(rotor * 0.22 * golpe, now, 0.15);
    v.cola.frequency.setTargetAtTime(Math.max(1, s?.colaHz ?? 1), now, 0.1);
    v.colaGain.gain.setTargetAtTime((s?.cola ?? 0) * 0.025, now, 0.2);
    v.turbina.frequency.setTargetAtTime(s?.turbinaHz ?? 900, now, 0.3);
    v.turbinaGain.gain.setTargetAtTime((s?.turbina ?? 0) * 0.012, now, 0.3);
  }

  private montarElRotor(ctx: BaseAudioContext): NonNullable<typeof this.vocesDelRotor> {
    const motor = this.bus("motor");
    // El soplido: ruido por debajo de unos cuatrocientos hercios.
    const grave = ctx.createBiquadFilter();
    grave.type = "lowpass";
    grave.frequency.value = 380;
    grave.Q.value = 0.7;
    const soplido = ctx.createGain();
    soplido.gain.value = 0;
    this.loopNoise(this.noiseBuffer()).connect(grave).connect(soplido).connect(motor);
    // El latido: una onda que es casi cero y sube en un pico corto en cada pala.
    const latido = ctx.createOscillator();
    latido.type = "sine";
    latido.frequency.value = 1;
    const afilar = ctx.createWaveShaper();
    const curva = new Float32Array(512);
    for (let i = 0; i < curva.length; i++) curva[i] = Math.pow(i / (curva.length - 1), 6);
    afilar.curve = curva;
    const golpe = ctx.createGain();
    golpe.gain.value = 0;
    latido.connect(afilar).connect(golpe).connect(soplido.gain);
    latido.start();
    // El rotor de cola: una nota grave y zumbona.
    const cola = ctx.createOscillator();
    cola.type = "sawtooth";
    cola.frequency.value = 1;
    const colaFiltro = ctx.createBiquadFilter();
    colaFiltro.type = "lowpass";
    colaFiltro.frequency.value = 700;
    const colaGain = ctx.createGain();
    colaGain.gain.value = 0;
    cola.connect(colaFiltro).connect(colaGain).connect(motor);
    cola.start();
    // Las turbinas: un silbido agudo y bajito.
    const turbina = ctx.createOscillator();
    turbina.type = "sine";
    turbina.frequency.value = 900;
    const turbinaGain = ctx.createGain();
    turbinaGain.gain.value = 0;
    turbina.connect(turbinaGain).connect(motor);
    turbina.start();
    // Y cada voz por separado, para que el banco la mida (`scripts/oir-el-rotor.mjs`): solo anota, no suena distinto.
    this.ruidos?.anotar("rotor", soplido);
    this.ruidos?.anotar("rotorCola", colaGain);
    this.ruidos?.anotar("rotorTurbina", turbinaGain);
    return { soplido, golpe, latido, cola, colaGain, turbina, turbinaGain };
  }

  /**
   * **Monta las capas propias de la familia del motor**, si no son ya las que
   * hay: las de `CAPAS_DE` en `receta-del-motor.ts`. Al cambiar de avión a otra
   * familia se desmontan las de la anterior —sus osciladores se paran—, así que
   * cada avión paga solo lo suyo.
   */
  private montarLaReceta(ctx: BaseAudioContext, familia: Familia): RecetaMontada | null {
    if (this.receta?.familia === familia) return this.receta;
    const salida = this.salidaDelMotor;
    if (!salida || !this.engineGain || !this.engineFilter || !this.propFilter) return null;
    if (this.receta) {
      for (const o of this.receta.osciladores) o.stop();
      for (const n of this.receta.nodos) n.disconnect();
    }
    const capas = capasDe({ engine: familia });
    const nodos: AudioNode[] = [];
    const osciladores: OscillatorNode[] = [];
    const oscilador = (tipo: OscillatorType): OscillatorNode => {
      const o = ctx.createOscillator();
      o.type = tipo;
      o.frequency.value = 1;
      o.start();
      osciladores.push(o);
      nodos.push(o);
      return o;
    };
    const ganancia = (): GainNode => {
      const g = ctx.createGain();
      g.gain.value = 0;
      nodos.push(g);
      return g;
    };
    const filtro = (tipo: BiquadFilterType, q: number): BiquadFilterNode => {
      const f = ctx.createBiquadFilter();
      f.type = tipo;
      f.Q.value = q;
      nodos.push(f);
      return f;
    };
    const r: RecetaMontada = { familia, capas, nodos, osciladores };

    /*
     * La capa de aire cambia de forma con la familia: una banda alrededor de
     * la frecuencia de la hélice, o el chorro, que es ruido que cae por encima
     * de su pico. Es el mismo filtro con otra forma, sin un nodo más.
     */
    this.propFilter.type = familia === "turbofan" ? "lowpass" : "bandpass";
    this.propFilter.Q.value = familia === "turbofan" ? 0.7 : 1.6;

    if (capas.includes("ciclo")) {
      // Las líneas del ciclo: una sierra a la mitad de las vueltas, por el mismo timbre que la nota.
      const ciclo = oscilador("sawtooth");
      const fuerza = ganancia();
      /*
       * **Sin lo de debajo de veinte hercios**, que es el suelo de lo que oye una
       * persona (ver `motor.test.ts`): la sierra empieza en cuatro o cinco
       * hercios a ralentí, y eso no sale por ningún altavoz; solo gastaría margen
       * del compresor del bus y engordaría la medida sin que se oyera nada.
       */
      const oible = filtro("highpass", 0.7);
      oible.frequency.value = 20;
      ciclo.connect(fuerza).connect(oible).connect(this.engineFilter);
      r.ciclo = { ciclo, fuerza };
      this.ruidos?.anotar("motorCiclo", fuerza);
    }
    if (capas.includes("sierra")) {
      // El buzz-saw: una sierra al giro del fan, que lleva todos sus múltiplos, hasta el paso de pala.
      const sierra = oscilador("sawtooth");
      const hasta = filtro("lowpass", 0.7);
      const fuerza = ganancia();
      sierra.connect(hasta).connect(fuerza).connect(salida);
      r.sierra = { sierra, hasta, fuerza };
      this.ruidos?.anotar("motorSierra", fuerza);
    }
    this.receta = r;
    return r;
  }

  /** Escribe lo que pide la receta en las capas propias montadas. */
  private sonarLaReceta(r: RecetaMontada, m: LoQueSuenaElMotor, cuanto: number, now: number): void {
    if (r.ciclo) {
      r.ciclo.ciclo.frequency.setTargetAtTime(Math.max(0.1, m.ciclo.hz), now, 0.14);
      // Entra antes de la ganancia de la nota: sube y baja con ella, y calla con ella.
      r.ciclo.fuerza.gain.setTargetAtTime(m.ciclo.fuerza * MEZCLA_DEL_MOTOR.ciclo, now, 0.1);
    }
    if (r.sierra) {
      r.sierra.sierra.frequency.setTargetAtTime(Math.max(1, m.sierra.hz), now, 0.14);
      r.sierra.hasta.frequency.setTargetAtTime(Math.max(20, m.sierra.hastaHz), now, 0.14);
      r.sierra.fuerza.gain.setTargetAtTime(m.sierra.fuerza * MEZCLA_DEL_MOTOR.sierra * cuanto, now, 0.2);
    }
  }

  /** Dos segundos de ruido blanco generados en memoria. Cero bytes de red. */
  private noiseBuffer(): AudioBuffer {
    const ctx = this.context!;
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private loopNoise(buffer: AudioBuffer): AudioBufferSourceNode {
    const source = this.context!.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.start();
    return source;
  }

  /** Una nota corta con caída exponencial, que es lo que hace una cuerda. */
  private pluck(
    frequency: number,
    at: number,
    duration: number,
    bus: Bus = "interfaz",
    fuerza = FUERZA,
    /** Por dónde sale, si no es por su bus: el altavoz del techo, por ejemplo. */
    porDonde: AudioNode | null = null,
  ): void {
    const ctx = this.context!;
    const oscillator = ctx.createOscillator();
    oscillator.type = "triangle";
    oscillator.frequency.value = frequency;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(fuerza, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);

    oscillator.connect(gain).connect(porDonde ?? this.bus(bus));
    oscillator.start(at);
    oscillator.stop(at + duration + 0.05);
  }

  /**
   * El bus donde enchufar una fuente.
   *
   * Antes de que existiera el grafo devuelve el maestro, que es lo que había:
   * si algo suena antes de construir la mezcla, mejor que suene mal que que
   * no suene.
   */
  private bus(cual: Bus): AudioNode {
    return this.buses?.[cual] ?? this.master!;
  }

  /**
   * Descodifica un trozo de voz grabada, o `null` si no se puede.
   *
   * Falla en silencio a propósito, y de las dos maneras que falla esto: sin
   * contexto de audio —el navegador no trae Web Audio, o nadie ha tocado la
   * pantalla todavía— y con un fichero que no se puede leer. Ninguna de las
   * dos puede romper un vuelo; lo que pasa es que habla el navegador.
   */
  async decodificar(bytes: ArrayBuffer): Promise<AudioBuffer | null> {
    if (!this.context) return null;
    try {
      // De una copia: `decodeAudioData` se queda con lo que se le da y lo deja
      // vacío, y el banco de voces guarda su copia bajada para volver a
      // descodificarla (`TOPE_DESCODIFICADO` en `instructor-grabado.ts`).
      return await this.context.decodeAudioData(bytes.slice(0));
    } catch {
      return null;
    }
  }

  /**
   * El chasquido del pulsador de la radio.
   *
   * Dos ruidos distintos y los dos muy cortos, porque en una radio de verdad
   * son dos cosas distintas: al abrir, el «clac» seco del pulsador; al cerrar,
   * el «kshh» de la portadora cayendo, que dura un pelo más y se apaga.
   *
   * Ruido blanco por un paso de banda de trescientos a tres mil, que es el
   * ancho de una radio de aviación —y de un teléfono—, con una campana subida
   * alrededor de los dos mil para que suene metálico. Ese recorte es lo que la
   * oreja reconoce como «esto viene por un aparato» aunque la voz que va en
   * medio no esté filtrada, que es la limitación con la que hay que vivir
   * mientras hable el sintetizador del navegador. Ver `audio/radio.ts`.
   *
   * Va por el bus de avisos y no por el de voz: el de voz se agacha cuando
   * alguien habla —ver `empiezaLaVoz`— y el chasquido de cierre suena
   * justamente cuando la voz acaba, así que se quedaría a medias.
   */
  /**
   * **Lo que suena en la vuelta al avión**, hecho aquí mismo con Web Audio:
   * sin ficheros que licenciar.
   *
   * - `funda`: el soplo de la funda que sale volando, ruido que sube.
   * - `calzo`: el golpe seco de la cuña de goma contra el asfalto.
   * - `cierre`: el clac de una tapa que se cierra y se traba.
   * - `mirar`: la nota suave de «esto está bien».
   * - `glup`: el combustible en el vasito de la purga.
   *
   * Por el bus de interfaz, como un toque de la pantalla: no son avisos, son
   * respuestas a lo que se toca.
   */
  ruidoDeLaVuelta(que: "funda" | "calzo" | "cierre" | "mirar" | "glup"): void {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime;
    const salida = this.bus("interfaz");
    if (que === "mirar") {
      this.pluck(783.99, t, 0.3, "interfaz", FUERZA * 0.7);
      this.pluck(1046.5, t + 0.09, 0.35, "interfaz", FUERZA * 0.6);
      return;
    }
    if (que === "glup") {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(220, t);
      o.frequency.exponentialRampToValueAtTime(520, t + 0.12);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(salida);
      o.start(t);
      o.stop(t + 0.2);
      return;
    }
    const largo = que === "funda" ? 0.42 : que === "calzo" ? 0.14 : 0.08;
    const fuente = ctx.createBufferSource();
    fuente.buffer = this.noiseBuffer();
    const filtro = ctx.createBiquadFilter();
    filtro.type = que === "funda" ? "bandpass" : "lowpass";
    filtro.Q.value = que === "funda" ? 1.4 : 0.7;
    if (que === "funda") {
      filtro.frequency.setValueAtTime(500, t);
      filtro.frequency.exponentialRampToValueAtTime(3200, t + largo);
    } else filtro.frequency.value = que === "calzo" ? 420 : 2600;
    const sobre = ctx.createGain();
    sobre.gain.setValueAtTime(0.0001, t);
    sobre.gain.linearRampToValueAtTime(que === "calzo" ? 0.35 : 0.16, t + (que === "funda" ? 0.08 : 0.004));
    sobre.gain.exponentialRampToValueAtTime(0.0001, t + largo);
    fuente.connect(filtro).connect(sobre).connect(salida);
    fuente.start(t, Math.random() * 1.2, largo + 0.05);
    fuente.stop(t + largo + 0.08);
    // Y el calzo, con su cuerpo: un golpe grave debajo del ruido.
    if (que === "calzo") this.pluck(98, t, 0.18, "interfaz", FUERZA * 0.9);
  }

  /**
   * **Si suena ahora un aviso que no habla**: un motivo de los que mandan, un
   * tono de a bordo o la bocina —o el sacudidor— de pérdida. Las voces de las
   * cajas las sabe la máquina (`VozDeLaMaquina.ocupada`), y el juego junta las
   * dos cosas. Lo pregunta la carta, que con un aviso sonando se calla.
   */
  get suenaUnAviso(): boolean {
    const ctx = this.context;
    if (!ctx) return false;
    return (
      this.margenDePerdida > 0 ||
      this.bocinaDelTrenSuena ||
      this.claxonSuena ||
      ctx.currentTime < this.avisoHasta
    );
  }

  /**
   * **El papel y el clic de la carta**, por el bus de interfaz: son
   * respuestas a la mano, y se agachan como todo lo demás cuando alguien
   * habla. Y si suena un aviso, ni eso: no suenan. Ver
   * `audio/ruidos-de-la-carta.ts`.
   */
  ruidoDeLaCarta(que: RuidoDeLaCarta): void {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running" || !suenaLaCarta(this.suenaUnAviso)) return;
    tocarRuidoDeLaCarta(ctx, this.bus("interfaz"), que);
  }

  /** Con qué cortar el morse que suena, si suena uno. Ver `audio/morse.ts`. */
  private cortarElMorse: (() => void) | null = null;

  /**
   * **El identificador de una radioayuda en morse**, por el bus de la radio:
   * es la radio de navegación en los cascos, y se agacha como la otra cuando
   * habla alguien. Cuándo puede sonar lo decide el juego con `TurnoDelMorse`;
   * aquí solo suena, y uno nuevo corta el anterior.
   */
  morse(golpes: readonly Golpe[]): void {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running") return;
    this.callarElMorse();
    this.cortarElMorse = tocarMorse(ctx, this.bus("radio"), golpes);
  }

  /** Corta el morse que suene, ya. */
  callarElMorse(): void {
    this.cortarElMorse?.();
    this.cortarElMorse = null;
  }

  /**
   * **El golpe de un ave en el motor**: sordo y corto, lejos, que es en la
   * góndola y no en la cabina. «The flight crew may notice a thud, bang or
   * vibration» (FAA, *Airplane Turbofan Engine Operation and Malfunctions*,
   * p. 23). Ver el ADR 0014, enmienda H77.
   */
  golpeDeAve(): void {
    this.golpeSeco(190, 0.16, 0.3, 55);
  }

  /**
   * **Un ave contra el parabrisas**: un golpe seco y cercano, delante de la
   * cara, más agudo que el del motor, que va lejos en la góndola. Sin cola y
   * por debajo de las voces, como los demás golpes de los ejercicios: lo que
   * se enseña es la calma. Ver el ADR 0014, enmienda H227.
   */
  golpeEnElParabrisas(): void {
    this.golpeSeco(480, 0.11, 0.34, 73.42);
  }

  /**
   * **Las palas que tocan la pista** al bajar la nariz sin su rueda: un golpe
   * sordo y grave, por debajo de las voces, sin cola ni chirrido. Los informes
   * no dicen cómo suena; dicen que se para y que nadie se hace daño, y lo que
   * se enseña es la calma. Ver el ADR 0014, enmienda H233.
   */
  golpeDeLasPalas(): void {
    this.golpeSeco(240, 0.24, 0.3, 61.74);
  }

  /**
   * **Un estallido del petardeo**: seco y corto, por encima del motor y por
   * debajo de las voces. De verdad es «a very loud bang», más fuerte que nada
   * que se haya oído en ese avión (la misma guía, p. 18); aquí se queda en lo
   * que se reconoce, espaciado y sin cola: lo que se enseña es la calma, y
   * nadie tiene que dar un bote. Ver el ADR 0014, enmienda H77.
   */
  estallidoDelMotor(): void {
    this.golpeSeco(620, 0.13, 0.34, 82.41);
  }

  /** Un golpe de ruido filtrado y una nota grave, por el bus de interfaz, que se agacha cuando alguien habla. */
  private golpeSeco(corte: number, largo: number, nivel: number, nota: number): void {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime;
    const fuente = ctx.createBufferSource();
    fuente.buffer = this.noiseBuffer();
    const filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.Q.value = 0.7;
    filtro.frequency.value = corte;
    const sobre = ctx.createGain();
    sobre.gain.setValueAtTime(0.0001, t);
    sobre.gain.linearRampToValueAtTime(nivel, t + 0.005);
    sobre.gain.exponentialRampToValueAtTime(0.0001, t + largo);
    fuente.connect(filtro).connect(sobre).connect(this.bus("interfaz"));
    fuente.start(t, Math.random() * 1.2, largo + 0.05);
    fuente.stop(t + largo + 0.08);
    this.pluck(nota, t, largo + 0.04, "interfaz", FUERZA * 0.8);
  }

  /**
   * **El golpe de una rueda que revienta**, en la carrera: un golpe seco,
   * grave y corto, debajo del suelo de la cabina, por el bus de interfaz, que
   * se agacha cuando alguien habla. Ni estallido ni cola: es lo que se oye
   * desde dentro —«may just be a loud noise, or may not be heard» (*Takeoff
   * Safety Training Aid* de la FAA, p. 2.26)— y lo que se enseña es la calma.
   * Menos que el calzo, que se oye al lado. Ver el ADR 0014, enmienda H74.
   */
  golpeDeRueda(): void {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime;
    const largo = 0.2;
    const fuente = ctx.createBufferSource();
    fuente.buffer = this.noiseBuffer();
    const filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.Q.value = 0.7;
    filtro.frequency.value = 320;
    const sobre = ctx.createGain();
    sobre.gain.setValueAtTime(0.0001, t);
    sobre.gain.linearRampToValueAtTime(0.32, t + 0.006);
    sobre.gain.exponentialRampToValueAtTime(0.0001, t + largo);
    fuente.connect(filtro).connect(sobre).connect(this.bus("interfaz"));
    fuente.start(t, Math.random() * 1.2, largo + 0.05);
    fuente.stop(t + largo + 0.08);
    this.pluck(65.41, t, 0.24, "interfaz", FUERZA * 0.8);
  }

  chasquido(cual: "abre" | "cierra"): void {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime;
    const abre = cual === "abre";
    const largo = abre ? 0.045 : 0.11;

    const fuente = ctx.createBufferSource();
    fuente.buffer = this.noiseBuffer();
    // Desde un sitio cualquiera del ruido: dos chasquidos seguidos idénticos
    // suenan a grabación, y estos suenan muchas veces por vuelo.
    const desde = Math.random() * (fuente.buffer.duration - largo - 0.01);

    const banda = ctx.createBiquadFilter();
    banda.type = "bandpass";
    banda.frequency.value = 1500;
    banda.Q.value = 0.9;

    const metal = ctx.createBiquadFilter();
    metal.type = "peaking";
    metal.frequency.value = 2100;
    metal.Q.value = 3;
    metal.gain.value = 9;

    const sobre = ctx.createGain();
    sobre.gain.setValueAtTime(0.0001, t);
    if (abre) {
      // El pulsador: ataque instantáneo y corte. Es un golpe, no un soplo.
      sobre.gain.linearRampToValueAtTime(0.16, t + 0.004);
      sobre.gain.exponentialRampToValueAtTime(0.0001, t + largo);
    } else {
      // La portadora al soltar: entra deprisa y se va apagando.
      sobre.gain.linearRampToValueAtTime(0.1, t + 0.012);
      sobre.gain.exponentialRampToValueAtTime(0.0001, t + largo);
    }

    fuente
      .connect(banda)
      .connect(metal)
      .connect(sobre)
      .connect(this.bus("avisos"));
    fuente.start(t, desde, largo + 0.02);
    fuente.stop(t + largo + 0.05);
  }

  /**
   * Toca una cadena de piezas de voz, una detrás de otra, por el bus de voz.
   *
   * **Se programan todas de una vez y en el reloj del audio**, no una detrás
   * de otra con temporizadores: entre una pieza y la siguiente no puede haber
   * ni un hueco ni un solape, y un `setTimeout` de un navegador ocupado llega
   * tarde con toda tranquilidad. Es exactamente lo que hace un GPS, y es lo
   * que hace que ocho trozos suenen como una frase y no como ocho trozos.
   *
   * Devuelve con qué cortarla —el instructor lo llama al callar— o `null` si
   * no hay dónde tocar.
   */
  encadenarVoz(
    piezas: readonly AudioBuffer[],
    alAcabar: () => void,
    /**
     * Si esta voz llega por radio: se va por la cadena de filtros en vez de
     * por el bus de voz. Ver dónde se arma la cadena.
     */
    porRadio = false,
    /**
     * Si suena por el altavoz del techo: la megafonía de cabina. Ver dónde se
     * arma su cadena. `"desde-el-pasaje"` es la tripulación de cabina, que
     * además lleva la puerta de la cabina de mando según la vista.
     */
    porAltavoz: PorAltavoz = false,
    /**
     * Si la dice una caja del avión —la cuenta, el *terrain*, el *stall*—:
     * va por el bus de avisos, que es el que no baja del mínimo audible
     * cuando se baja el volumen. Ver `MINIMO_DE_AVISOS` en `audio/mezcla.ts`.
     */
    porLaCaja = false,
    /**
     * Cuánto se oye, de 0 a 1: el aviso suave del modo 5, que la caja da a
     * media voz. Ver `A_MEDIA_VOZ` en `audio/cabina.ts`.
     */
    ganancia = 1,
  ): (() => void) | null {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running" || piezas.length === 0) return null;
    const fuentes: AudioBufferSourceNode[] = [];
    let cuando = ctx.currentTime + 0.02;
    const destino =
      porRadio && this.entradaDeRadio
        ? this.entradaDeRadio
        : porAltavoz === "desde-el-pasaje" && this.entradaDeLaTripulacion
          ? this.entradaDeLaTripulacion
          : porAltavoz && this.entradaDeAltavoz
            ? this.entradaDeAltavoz
            : this.bus(porLaCaja ? "avisos" : "voz");
    let entrada: AudioNode = destino;
    if (ganancia !== 1) {
      const g = ctx.createGain();
      g.gain.value = ganancia;
      g.connect(destino);
      entrada = g;
    }
    for (const pieza of piezas) {
      const fuente = ctx.createBufferSource();
      fuente.buffer = pieza;
      fuente.connect(entrada);
      fuente.start(cuando);
      cuando += pieza.duration;
      fuentes.push(fuente);
    }
    /*
     * Y **el aviso de que ha terminado lo da la última pieza**, no un reloj de
     * fuera. La mezcla se agacha mientras habla el instructor y se levanta
     * cuando calla; si el aviso llegara por temporizador, un fotograma largo
     * dejaría el motor agachado de más, o peor, para siempre.
     */
    const ultima = fuentes[fuentes.length - 1]!;
    let avisado = false;
    const acabo = (): void => {
      if (avisado) return;
      avisado = true;
      this.acabaLaVoz();
      alAcabar();
    };
    ultima.addEventListener("ended", acabo);
    this.empiezaLaVoz();
    return () => {
      for (const f of fuentes) {
        try {
          f.stop();
        } catch {
          // Ya había acabado. Cortar lo que no suena no es un fallo.
        }
      }
      acabo();
    };
  }

  /**
   * Alguien empieza a hablar: todo lo demás se agacha.
   *
   * Lo llaman las dos voces del juego —el instructor y el otro avión— desde
   * `audio/voz.ts`, y los avisos desde aquí mismo. **La voz del navegador no
   * pasa por Web Audio**, así que el ducking no lo puede disparar el sonido:
   * lo dispara el evento. Las grabaciones sí pasan por el bus de voz, y esas
   * lo disparan con el sonido. Ver `encadenarVoz`.
   */
  empiezaLaVoz(): void {
    if (this.hablando.entra()) this.ponerNiveles();
  }

  /** Y se calla: la mezcla se levanta cuando se calla el último. */
  acabaLaVoz(): void {
    if (this.hablando.sale()) this.ponerNiveles();
  }

  /**
   * **El hilo musical**: lo que tiene que sonar ahora, o `null`. Se llama en
   * cada fotograma con lo que decide `HiloMusical`; aquí se baja la música la
   * primera vez que se pide —y no antes—, se toca en bucle por el altavoz del
   * techo, entra fundiéndose y se calla en medio segundo. Lo que se pide con
   * el audio dormido espera al primer gesto, como las voces. Ver
   * `audio/hilo-musical.ts`.
   */
  ponerMusica(cual: Musica | null): void {
    const ctx = this.context;
    if (!ctx || !this.entradaDeLaMusica) return;
    if (this.musica && this.musica.cual !== cual) this.callarLaMusica();
    if (!cual || this.musica || ctx.state !== "running") return;
    const bajada = this.musicas.get(cual);
    if (bajada === undefined) {
      this.bajarLaMusica(ctx, cual);
      return;
    }
    if (bajada === "bajando" || bajada === "no-llega") return;
    /*
     * **La vuelta, y no el fichero entero**: el fichero lleva medio segundo de
     * más a cada lado para que el silencio que mete el códec al empezar no
     * caiga dentro del bucle. Ver `scripts/hacer-musica.mjs`.
     */
    const { desde, dura } = bucleDe(cual);
    const fuente = ctx.createBufferSource();
    fuente.buffer = bajada;
    fuente.loop = true;
    fuente.loopStart = desde;
    fuente.loopEnd = desde + dura;
    const fundido = ctx.createGain();
    const ahora = ctx.currentTime;
    fundido.gain.setValueAtTime(0, ahora);
    fundido.gain.linearRampToValueAtTime(1, ahora + ENTRA_LA_MUSICA);
    fuente.connect(fundido).connect(this.entradaDeLaMusica);
    /*
     * **Y por donde iba**, si se calló hace poco: lo que la calla en la
     * llegada es un anuncio, y en un avión el anuncio tapa la música, que
     * sigue por debajo. Volver a empezar la canción después de cada anuncio
     * no lo hace ningún avión. Si estuvo callada un buen rato, es otra vez, y
     * se empieza por el principio.
     */
    const reloj = this.relojDeLaMusica.get(cual);
    const sigue = !!reloj && reloj.callada !== null && ahora - reloj.callada < SIGUE_POR_DONDE_IBA;
    const empezo = sigue ? reloj!.empezo : ahora;
    this.relojDeLaMusica.set(cual, { empezo, callada: null });
    fuente.start(ahora, desde + ((ahora - empezo) % dura));
    this.musica = { cual, fuente, fundido };
  }

  /** Se calla lo que suena del hilo musical, fundiéndose. */
  private callarLaMusica(): void {
    const ctx = this.context;
    const m = this.musica;
    this.musica = null;
    if (!ctx || !m) return;
    const ahora = ctx.currentTime;
    const reloj = this.relojDeLaMusica.get(m.cual);
    if (reloj) reloj.callada = ahora;
    const g = m.fundido.gain;
    g.cancelScheduledValues(ahora);
    g.setValueAtTime(g.value, ahora);
    g.linearRampToValueAtTime(0, ahora + SE_CALLA_LA_MUSICA);
    m.fuente.addEventListener("ended", () => m.fundido.disconnect());
    try {
      m.fuente.stop(ahora + SE_CALLA_LA_MUSICA + 0.05);
    } catch {
      // Ya estaba parada.
    }
  }

  /**
   * **Se baja y se descodifica una vez.** Si no llega —sin red y sin copia—,
   * no suena, y el vuelo sigue igual: la música no es nada que haga falta.
   */
  private bajarLaMusica(ctx: AudioContext, cual: Musica): void {
    const formato = elegirFormato(puedeTocar);
    const url = formato ? ficheroDe(cual, formato) : null;
    if (!url) {
      this.musicas.set(cual, "no-llega");
      return;
    }
    this.musicas.set(cual, "bajando");
    void fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`${r.status}`);
        return r.arrayBuffer();
      })
      .then((b) => ctx.decodeAudioData(b))
      .then((buffer) => this.musicas.set(cual, buffer))
      .catch(() => this.musicas.set(cual, "no-llega"));
  }

  /** **Si suena ahora el hilo musical**, de verdad: empezado y sin callarse. */
  get suenaLaMusica(): boolean {
    return this.musica !== null;
  }

  /**
   * **Lo que suena del hilo musical**, para el banco: cuál, lo bajado, por
   * dónde suena y cuánto ha entrado el fundido.
   */
  get musicaParaBanco(): {
    readonly suena: Musica | null;
    readonly bajadas: Readonly<Record<string, string>>;
    readonly porElTecho: boolean;
    readonly bus: Bus;
    readonly fundido: number | null;
    readonly vuelta: { readonly desde: number; readonly hasta: number } | null;
  } {
    const m = this.musica;
    return {
      suena: m?.cual ?? null,
      bajadas: Object.fromEntries(
        [...this.musicas].map(([k, v]) => [k, v instanceof AudioBuffer ? `${v.duration.toFixed(2)} s` : v]),
      ),
      porElTecho: !!m && this.entradaDeLaMusica !== null,
      bus: "musica",
      fundido: m ? m.fundido.gain.value : null,
      vuelta: m ? { desde: m.fuente.loopStart, hasta: m.fuente.loopEnd } : null,
    };
  }

  /**
   * **La canción del juego**: lo que pide el kit en cada fotograma, o `null`.
   * Se baja en cuanto se pide —con el juego de la torre abierto, antes de que
   * haga falta—, suena una vez cada vez que se gana, por su bus, y si deja de
   * pedirse mientras suena, se va con un fundido suave. Ver `audio/cancion.ts`.
   */
  ponerCancion(pedido: PedidoDeCancion | null): void {
    const ctx = this.context;
    if (!ctx || !this.buses) return;
    const c = this.cancion;
    if (c && (!pedido || !pedido.suena || pedido.vez !== c.vez)) this.irseLaCancion();
    if (!pedido) return;
    const bajada = this.canciones.get(pedido.cual);
    if (bajada === undefined) {
      this.bajarLaCancion(ctx, pedido.cual);
      return;
    }
    if (!pedido.suena || this.cancion || pedido.vez <= this.cancionSonada || ctx.state !== "running") return;
    if (bajada === "bajando" || bajada === "no-llega") return;
    this.cancionSonada = pedido.vez;
    const fuente = ctx.createBufferSource();
    fuente.buffer = bajada;
    const fundido = ctx.createGain();
    // El trozo ya trae su fundido de entrada: esto es solo para que no chasquee.
    const ahora = ctx.currentTime;
    fundido.gain.setValueAtTime(0, ahora);
    fundido.gain.linearRampToValueAtTime(1, ahora + 0.05);
    fuente.connect(fundido).connect(this.buses.cancion);
    const sonando = { cual: pedido.cual, vez: pedido.vez, fuente, fundido, empezo: ahora };
    fuente.addEventListener("ended", () => {
      fundido.disconnect();
      if (this.cancion === sonando) this.cancion = null;
    });
    fuente.start(ahora);
    this.cancion = sonando;
  }

  /** Se va la canción, con su fundido. */
  private irseLaCancion(): void {
    const ctx = this.context;
    const c = this.cancion;
    this.cancion = null;
    if (!ctx || !c) return;
    const ahora = ctx.currentTime;
    const g = c.fundido.gain;
    g.cancelScheduledValues(ahora);
    g.setValueAtTime(g.value, ahora);
    g.linearRampToValueAtTime(0, ahora + SE_VA_LA_CANCION);
    this.cancionQueSeVa = { fundido: c.fundido, hasta: ahora + SE_VA_LA_CANCION };
    try {
      c.fuente.stop(ahora + SE_VA_LA_CANCION + 0.05);
    } catch {
      // Ya estaba parada.
    }
  }

  /** Como el hilo musical: se baja una vez, y si no llega, no suena y no pasa nada. */
  private bajarLaCancion(ctx: AudioContext, cual: Cancion): void {
    const formato = elegirFormato(puedeTocar);
    const url = formato ? ficheroDeLaCancion(cual, formato) : null;
    if (!url) {
      this.canciones.set(cual, "no-llega");
      return;
    }
    this.canciones.set(cual, "bajando");
    void fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`${r.status}`);
        return r.arrayBuffer();
      })
      .then((b) => ctx.decodeAudioData(b))
      .then((buffer) => this.canciones.set(cual, buffer))
      .catch(() => this.canciones.set(cual, "no-llega"));
  }

  /**
   * **Lo que suena de la canción**, para el banco: cuál, por dónde va, su
   * fundido, y cómo está su bus —agachado si alguien habla—.
   */
  get cancionParaBanco(): {
    readonly suena: Cancion | null;
    readonly vez: number | null;
    readonly bajadas: Readonly<Record<string, string>>;
    readonly va: number | null;
    readonly fundido: number | null;
    readonly bus: number | null;
    readonly agachado: boolean;
    readonly seVa: { readonly fundido: number; readonly queda: number } | null;
  } {
    const c = this.cancion;
    const v = this.cancionQueSeVa;
    const ahora = this.context?.currentTime ?? 0;
    return {
      suena: c?.cual ?? null,
      vez: c?.vez ?? null,
      bajadas: Object.fromEntries(
        [...this.canciones].map(([k, v]) => [k, v instanceof AudioBuffer ? `${v.duration.toFixed(2)} s` : v]),
      ),
      va: c && this.context ? this.context.currentTime - c.empezo : null,
      fundido: c ? c.fundido.gain.value : null,
      bus: this.buses ? this.buses.cancion.gain.value : null,
      agachado: this.hablando.activo,
      seVa: v && ahora < v.hasta + 0.5 ? { fundido: v.fundido.gain.value, queda: v.hasta - ahora } : null,
    };
  }

  /**
   * Calla el mundo —el motor y el ambiente— y deja viva la concha.
   *
   * Lo pide el vuelo congelado: ver `mundoCallado`. Los dos buses que se
   * callan son los dos que suenan **solos**, sin que nadie toque nada; los
   * demás solo suenan cuando pasa algo, y con el vuelo parado no pasa nada
   * salvo lo que hace quien está delante.
   */
  callarElMundo(callado: boolean): void {
    if (this.mundoCallado === callado) return;
    this.mundoCallado = callado;
    this.ponerNiveles();
  }

  /** Todos callados de golpe. Al reiniciar el vuelo o al poner en mudo. */
  callarLasVoces(): void {
    if (this.hablando.vaciar()) this.ponerNiveles();
  }

  /**
   * Se agacha por un rato y se levanta solo.
   *
   * Es para los avisos, que sí pasan por Web Audio pero no tienen un evento
   * de «he terminado»: se sabe cuánto duran porque los toca el propio juego.
   */
  private agacharUnRato(segundos: number): void {
    if (this.context) this.avisoHasta = Math.max(this.avisoHasta, this.context.currentTime + segundos);
    this.empiezaLaVoz();
    window.setTimeout(() => this.acabaLaVoz(), segundos * 1000);
  }

  /**
   * Pone cada bus donde le toca ahora mismo.
   *
   * Bajar deprisa y subir despacio: cincuenta milisegundos es lo que tarda en
   * no oírse el escalón, y cuatro décimas lo que tarda en no oírse la vuelta.
   * Al revés se nota, y lo que se nota distrae.
   */
  private ponerNiveles(): void {
    if (!this.buses || !this.context) return;
    const agachado = this.hablando.activo;
    // Con el maestro de ahora: el bus de avisos no baja del mínimo audible.
    // Ver `MINIMO_DE_AVISOS`.
    const niveles = nivelesAhora(agachado, this.level.gain);
    const ahora = this.context.currentTime;
    // `setTargetAtTime` va a un tercio de la constante por cada tramo, así
    // que la constante es el tiempo pedido entre tres.
    const constante = (agachado ? TARDA_EN_BAJAR : TARDA_EN_SUBIR) / 3;
    for (const nombre of BUSES) {
      // Y el mundo callado manda sobre el nivel que le tocaría. Ver
      // `callarElMundo`.
      const callado = this.mundoCallado && EL_MUNDO.includes(nombre);
      this.buses[nombre].gain.setTargetAtTime(
        callado ? 0 : niveles[nombre],
        ahora,
        constante,
      );
    }
  }

  private applyMasterGain(): void {
    if (!this.master || !this.context) return;
    // Los buses primero: el refuerzo de los avisos va con el maestro.
    this.ponerNiveles();
    this.master.gain.setTargetAtTime(
      this.level.gain,
      this.context.currentTime,
      0.05,
    );
  }
}
