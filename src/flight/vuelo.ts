/**
 * Un vuelo, de principio a fin.
 *
 * Hasta ahora el juego empezaba con el avión ya alineado en la pista y
 * terminaba cuando las ruedas tocaban. Eso no es un vuelo: es el trozo del
 * medio. Lo que pasa antes y después es la mitad de lo que hace un piloto y
 * **es la parte que se puede enseñar sin saber volar**.
 *
 * ── Lo que esto NO es ────────────────────────────────────────────────────
 *
 * La primera versión era una lista de comprobación: catorce fases y cada una
 * daba paso a la siguiente. Duró exactamente hasta que alguien jugó:
 *
 *   «Nada me impide salirme, despegar de manera transversal, y al volver ya
 *    no puedo aterrizar para retomar la guía por la calle de rodadura, ya
 *    estoy en vuelo.»
 *
 * Y era verdad. Una lista tacha pasos en orden y **no sabe qué hacer si te
 * saltas uno**: quien se salía del guion se quedaba fuera para siempre.
 *
 * ── Lo que es ────────────────────────────────────────────────────────────
 *
 * Un navegador. Un GPS de coche no se queda colgado cuando te pasas la
 * salida: **recalcula**. Así que la fase no se avanza, **se deduce**: cada
 * fotograma se mira dónde está el avión, si vuela, si ha volado ya, si está
 * en la pista y si tiene permiso, y de ahí sale qué toca ahora. Despegar en
 * travesía desde una calle de rodaje es algo que se puede hacer, y al volver
 * se retoma por donde se esté.
 *
 * Lo que llevó a la lista era un problema real —deducir cada fotograma hace
 * parpadear la fase en los límites— y se resuelve como se resuelve siempre,
 * igual que con la alarma de pérdida: **una fase nueva tiene que sostenerse
 * un tiempo antes de sustituir a la vieja**. No hace falta prohibir el
 * retroceso; hace falta que no tiemble.
 *
 * ── Y la torre ───────────────────────────────────────────────────────────
 *
 * **La torre habla con luces.** Verde autoriza, rojo manda parar. No es un
 * apaño para quien no lee: es la lámpara de señales de verdad, la que usa una
 * torre con un avión sin radio, y está en el Anexo 2 de OACI desde siempre.
 * Un niño de cuatro años entiende un semáforo, y resulta que un semáforo es
 * exactamente lo que hay.
 *
 * Y saltársela **se nota**. No se castiga —aquí se aprende haciendo y nadie
 * va a reiniciar un vuelo por eso—, pero queda dicho, que es distinto de que
 * no se pueda.
 *
 * Esto es lógica pura: no sabe de three.js, ni del DOM, ni de sonido. Recibe
 * dónde está el avión y devuelve en qué fase va.
 */

import type { FlightState } from "./model";
import { LoRemontado } from "./lo-remontado";
import { luzDeLaSalida } from "./luz-de-la-salida";
import { seVaDeVerdad, TORCIDO_PARA_SALIR } from "./final-de-la-torre";

export type Fase =
  | "estacionado"
  | "arrancando"
  | "rodando"
  | "esperando"
  | "autorizado"
  | "back-taxi"
  | "alineando"
  | "despegando"
  | "comprometido"
  | "en-vuelo"
  | "final"
  | "aterrizado"
  | "abandonando"
  | "a-plataforma"
  | "en-puesto"
  | "apagado";

/** Lo que el juego le cuenta a la máquina en cada fotograma. */
export interface Situacion {
  readonly estado: FlightState;
  /** Metros del avión al eje de la ruta que le toca ahora. */
  readonly alaRuta: number;
  /** Metros que faltan hasta el final de la ruta actual. */
  readonly restante: number;
  /** Metros del avión al eje de la pista. */
  readonly alEjeDePista: number;
  /**
   * Metros a lo largo de la pista desde su centro. Negativo antes de la
   * cabecera de salida, positivo pasado el otro extremo.
   *
   * Hace falta para saber si se está **entrando o saliendo**. Sin esto, un
   * avión cuatro kilómetros pasado el extremo contrario, alejándose y bajando,
   * cumplía las tres condiciones de aproximación final —alineado, descendiendo
   * y cerca del eje prolongado— y el juego decía «bajá suavecito» mientras se
   * iba al monte.
   */
  readonly alLargoDePista: number;
  /** ¿Está el avión sobre el asfalto de la pista? */
  readonly enPista: boolean;
  /**
   * ¿Está haciendo el back-taxi, o sea rodando por la pista hacia la cabecera?
   *
   * Lo dice el plan de vuelo, que es quien ha trazado la ruta y sabe si esta
   * entrada en pista es «cruzo el borde y ya estoy» o «tengo que irme al fondo
   * y dar la vuelta». Desde aquí no se puede deducir: un avión en el eje
   * apuntando al revés puede estar haciendo el back-taxi o puede haberse
   * metido al revés, y lo que hay que decirle es distinto.
   */
  readonly backTaxi: boolean;
  /**
   * Metros de pista que quedan por delante. Cero pasado el final.
   *
   * Es lo que decide el punto de no retorno del despegue. Ver `yaNoSePuedeParar`.
   */
  readonly pistaRestante: number;
  /**
   * Y cuánta pista necesita **este** avión para despegar entero, en metros.
   *
   * El mínimo de verdad —la distancia de despegue de hoy, sin márgenes, con el
   * aire, el viento y el peso del día: `distanciaDeDespegue`—, no el que uno
   * querría tener. Son dos preguntas distintas y el juego tiene las dos:
   * aquélla dice cuánta pista se **quiere** teniéndola y es la que traza el
   * punto de giro del back-taxi; ésta dice cuándo ya no hay alternativa. Para
   * reconocer que alguien está despegando de verdad manda la segunda. Ver
   * `flight/carrera.ts`.
   *
   * Era la regla de qué avión cabe en un campo, que lleva además la toma y los
   * márgenes de la norma; aquí se está saliendo, y la toma no pinta nada.
   */
  readonly pistaQueNecesita: number;
  /** Metros de altura sobre el terreno. */
  readonly sobreElSuelo: number;
  /** ¿Está el motor en marcha? */
  readonly motor: boolean;
  /** Diferencia entre el rumbo del avión y el de la pista, grados, −180..180. */
  readonly desalineado: number;
  /**
   * La velocidad de pérdida de este avión, m/s: por encima, vuela. Ver
   * `velocidadDePerdida` en `aircraft.ts`.
   *
   * Opcional para las pruebas que no van de esto; sin ella, la regla que la
   * usa no se aplica. Ver «Rozar el monte no es llegar» en `deducir`.
   */
  readonly perdida?: number;
  /**
   * **A qué velocidad se toma la salida de pista por la que va la ruta**, m/s,
   * si va por una: la rápida a la suya, la de ángulo a la de viraje. Ver
   * `flight/velocidades-en-tierra.ts`.
   *
   * Opcional para las pruebas que no van de esto; sin ella, la carrera de
   * aterrizaje se deja a velocidad de rodaje, como siempre. Ver
   * `YA_ES_RODAJE`.
   */
  readonly velocidadDeSalida?: number;
  /**
   * **Si el manual de este avión decide el despegue con V1**: ver `conV1` en
   * `decide-con-v1.ts`. En los que no —la avioneta, el fumigador, el bimotor
   * de pistón— no hay fase «comprometido». Ver `yaNoSePuedeParar`.
   *
   * Opcional para las pruebas que no van de esto; sin ella, como uno que sí.
   */
  readonly decideConV1?: boolean;
}

export interface Paso {
  readonly fase: Fase;
  /** Se acaba de cambiar de fase en este fotograma. */
  readonly cambio: boolean;
  /** La torre tiene el semáforo en verde. */
  readonly luzVerde: boolean;
  /**
   * Se ha entrado en la pista sin permiso, y se acaba de detectar.
   *
   * Es la respuesta a «¿y qué pasa si me salto la luz?»: pasa que **se nota**.
   * Ni muro invisible ni vuelo reiniciado — eso sería enseñar que no se puede,
   * cuando lo que hay que enseñar es que no se hace.
   */
  readonly saltoLaLuz: boolean;
  /**
   * **Se acaba de empezar la carrera sin remontar** lo que dijo la torre, y
   * si desde ahí la pista basta: `basta` o `noBasta`. Una vez por vuelo.
   * Ver `vigilarElRemonte`.
   */
  readonly sinRemontar: "basta" | "noBasta" | null;
  /**
   * **Se acaba de empezar la carrera sin la autorización de despegar** (H41j):
   * con la pista dada, pero sin haber visto todavía la verde fija. Una vez por
   * vuelo. Ver `despegueDado`.
   */
  readonly sinAutorizacion: boolean;
  /**
   * La lección de rodar está hecha: se ha parado sobre la doble raya.
   *
   * Solo en esa lección. Ver `acabaEnLaEspera`.
   */
  readonly leccionHecha: boolean;
}

/*
 * ## El punto de no retorno del despegue
 *
 * En aviación se llama V1, y es la velocidad pasada la cual ya no se aborta:
 * si algo va mal a partir de ahí, se despega y se resuelve en el aire, porque
 * frenando no cabes en lo que queda de pista.
 *
 * **No es un número fijo, y ese es justo el interés.** Depende de lo que
 * pesas, de lo rápido que vas y de la pista que te queda — «en avioneta,
 * además, esto ocurre más tarde, supongo; depende del tamaño del avión». Así
 * que aquí no se pone un número: se calcula lo que se tarda en parar y se
 * compara con lo que queda de asfalto. En los tres kilómetros y medio de
 * Tenerife Norte una avioneta no llega a comprometerse casi nunca, y eso es
 * verdad y está bien que se note; en una pista corta llega enseguida.
 *
 * La frenada es la de un avión ligero frenando fuerte en asfalto seco. El
 * margen es lo que se deja de sobra, porque el punto de no retorno se cruza
 * antes de que la cuenta salga justa: cuando ya no sobra, es que era tarde.
 */
const FRENADA = 2.5;
const MARGEN_DE_PARADA = 1.4;
/**
 * Lo que se tarda en decidir, en segundos.
 *
 * Va en la cuenta porque va en la de verdad: entre que algo falla y que el pie
 * está en el freno pasa tiempo, y a cien por hora ese tiempo son treinta
 * metros. Tres segundos es generoso para un piloto y corto para un niño de
 * cuatro años, que es quien va a estar mirando.
 */
const REACCION = 3;

/**
 * Derecho en el eje de la pista y mirando hacia donde se despega: a menos de
 * ocho grados y doce metros. Es lo que pide la fase de despegar.
 */
function alineadoEnLaPista(s: Situacion): boolean {
  return Math.abs(s.desalineado) < 8 && s.alEjeDePista < 12;
}

/*
 * **Y solo en los aviones que deciden con V1** (H44a).
 *
 * «Ya no se puede parar, así que se sigue» es la regla del avión que tiene
 * otro motor con el que seguir y un manual que lo calcula: el turbohélice y
 * el reactor. En los demás, su manual para **aunque no quede pista**. El
 * Seneca: «If inadequate runway remains to stop: Throttles — CLOSED. Brakes —
 * APPLY max braking […] Continue straight ahead, turning to avoid obstacles»
 * (Piper PA-34, sección 3, *Engine Failure During Takeoff*); el 172, gas al
 * ralentí y frenos rodando, y recién despegado, «Land STRAIGHT AHEAD» (Cessna
 * 172S, sección 3). En ninguno de los dos hay un punto pasado el cual un
 * fallo se resuelva siguiendo, así que la tarjeta de «ya despegamos: seguí»
 * en ellos contaba una decisión que su manual no toma. Su carrera es toda
 * «despegando», con su «motor a fondo», hasta que vuelan; y en el bimotor de
 * pistón el «seguí» llega con el tren, ver `lo-que-se-dice-al-despegar.ts`.
 */
function yaNoSePuedeParar(s: Situacion): boolean {
  if (s.decideConV1 === false) return false;
  const v = s.estado.airspeed;
  if (v < RODANDO_YA) return false;
  const paraParar = (v * REACCION + (v * v) / (2 * FRENADA)) * MARGEN_DE_PARADA;
  return paraParar > Math.max(0, s.pistaRestante);
}

/** Quieto de verdad, m/s. Por debajo de esto un avión está parado. */
export const PARADO = 0.6;

/** Velocidad a la que se considera que ya rueda y no está parado, m/s. */
const RODANDO_YA = 2;

/**
 * Altura a la que se da por despegado, m.
 *
 * **Solo para subir.** Para bajar no hay altura que valga: se está en el
 * suelo cuando las ruedas tocan. Ver `pisa`.
 */
const EN_EL_AIRE = 12;

/** Altura que hay que alcanzar antes de poder volver a aterrizar, m. */
const ALTURA_DE_CIRCUITO = 120;

/** Y tiempo mínimo en el aire, s. Ver la nota de la fase «en-vuelo». */
const TIEMPO_MINIMO_EN_VUELO = 15;

/**
 * A cuántos metros del final de la ruta se considera que ya se ha llegado.
 *
 * Cuarenta y cinco, no veinticinco. Con veinticinco, alguien que frena un poco
 * antes de la doble raya —que es lo prudente— se quedaba fuera de la ventana:
 * el avión parado, la ruta terminada delante de las ruedas, y el juego sin
 * pasar de fase ni encender la luz. Un punto de espera de verdad se marca con
 * una raya de treinta centímetros y nadie para al centímetro. La generosidad
 * va en la distancia; lo que no se perdona es no pararse.
 */
const LLEGADA = 45;

/** Cuánto hay que estar quieto en la doble raya antes de que la torre mire, s. */
const ESPERA_MINIMA = 1.5;

/** Cuánto tarda la torre en contestar una vez te ha visto parado, s. */
const TORRE_TARDA = 2.2;

/**
 * **Lo que la lista de antes de despegar puede tener a la torre sin mirarte**,
 * s parado en la doble raya: noventa. Leída entera y sin tocar nada, con las
 * dos líneas y su paciencia, son unos treinta; y la frecuencia habla entre
 * medias, que la lista espera a que calle. Con cuarenta y cinco no bastaba:
 * en Taguató con la JAZ 20 y otro avión en la frecuencia, la torre le dijo
 * «hold short» al otro, a ti la roja y tu «hold short», ofreció la
 * intersección y la TORA —diecisiete segundos ella sola—, y el tope soltó la
 * verde con la línea del compensador por leer. Pasado esto la torre mira
 * igual: si algo deja la lista a medias para siempre, el avión no se queda
 * en la roja para siempre. Ver `listaPorLeer`.
 */
export const LA_LISTA_COMO_MUCHO = 90;

/**
 * A cuánto del eje de pista se considera que ya la has abandonado, m.
 *
 * No vale con salirse del asfalto: la pista tiene una franja de seguridad a los
 * lados y un avión ahí sigue estorbando al que viene detrás. Los setenta y
 * cinco metros son la distancia real a la que está el punto de espera al otro
 * lado, que es donde se considera libre la pista.
 */
const PISTA_LIBRE = 75;

/**
 * A cuánto del eje deja de ser una carrera de despegue, m.
 *
 * Trescientos. Irse un poco de lado en la carrera es normal —el de fuselaje
 * ancho se va treinta y ocho metros en una pista de cuarenta y cinco, ver el
 * #158— y por eso el pestillo de la carrera no mira el rectángulo de la pista.
 * Pero a trescientos metros del eje ya no se está despegando de esa pista.
 */
const FUERA_DE_LA_CARRERA = 300;

/**
 * La velocidad a la que se deja de estar aterrizando, m/s. **Dos números.**
 *
 * Era uno solo, doce, y con un solo número la fase se pone a parpadear: en la
 * carrera de aterrizaje el avión frena y se queda un buen rato rondando
 * justo ese valor, así que cruzaba la raya arriba y abajo cada pocos
 * segundos. Grabado y contado sobre el vídeo: **treinta segundos alternando**
 * entre «frená» y «salí por E4», una orden distinta cada vez. Quien lo mira
 * no ve una duda del juego: ve dos órdenes que se contradicen.
 *
 * Con dos números la cosa se lee sola y además significa algo:
 *
 * - **Se sigue aterrizando** mientras se vaya más rápido de lo que se rueda.
 * - **Se empieza a salir** cuando ya se va a velocidad de rodaje, que es
 *   justo cuando se puede girar hacia una calle sin salirse.
 *
 * Y entre los dos hay una banda muerta: una vez que el juego ha dicho «salí»,
 * no vuelve a decir «frená» porque el avión rebote un metro por segundo.
 *
 * ## Y los dos van por encima de la velocidad de rodaje, siempre
 *
 * Estaban en doce y nueve, calibrados cuando se rodaba a nueve. Al subir el
 * rodaje a trece —«es aburrido pasarse cuatro minutos en una pista»— el avión
 * volvía a casa a once o doce, o sea **por encima del listón**, y la máquina
 * se quedaba clavada en «aterrizado» todo el camino de vuelta: ni «salí de la
 * pista», ni señalero, ni «volvé a tu lugar», y la tarjeta del freno puesta
 * hasta el puesto. Lo cazó el banco del vuelo entero a la primera; ninguna de
 * las pruebas por trozos podía verlo, porque ninguna rodaba de vuelta después
 * de haber aterrizado de verdad.
 *
 * Así que estos dos números **no son independientes** de la velocidad de
 * rodaje: tienen que quedar por encima de ella con holgura, y hay una prueba
 * que lo sujeta. Ver `vuelo-y-rodaje.test.ts`.
 */
export const AÚN_ATERRIZANDO = 22;

/** Y por debajo de esto ya se rueda, así que toca dejar la pista. */
export const YA_ES_RODAJE = 18;

/*
 * **Y estaban en veinte y dieciséis**, por encima de los trece de la recta de
 * entonces con su holgura. Rodar ya no es trece para todos: en una recta larga
 * un avión de línea va a treinta nudos, quince metros y medio por segundo, y
 * el tope de Guyrami le deja algo más. Con dieciséis, rodar a lo que se rueda
 * por la pista hasta la salida volvía a ser aterrizar —«frená»— y frenar un
 * poco, salir —«salí de la pista»—, una y otra vez. Ver
 * `vuelo-y-rodaje.test.ts`.
 *
 * ## Y por una salida rápida, a su velocidad
 *
 * Una salida rápida se toma a cincuenta nudos, veintiséis metros por segundo,
 * que es más que los dos números: con ellos, quien frenaba lo justo para
 * tomarla seguía «aterrizando» al dejar la pista, con «frená» puesto. Así que
 * la carrera se deja a la velocidad de la salida que se va a tomar si es más
 * que la de rodaje, con la misma banda muerta encima. Ver
 * `velocidadDeSalida`.
 */
const BANDA_DE_LA_CARRERA = AÚN_ATERRIZANDO - YA_ES_RODAJE;

/** Por debajo de esto se deja de aterrizar, con la salida que se va a tomar. */
export function dejaDeAterrizar(velocidadDeSalida?: number): number {
  return Math.max(YA_ES_RODAJE, velocidadDeSalida ?? 0);
}

/**
 * Cuánto hay que subir en final para dejar de estar en final, m.
 *
 * «Final» pedía ir bajando, y con eso la fase se iba a «en vuelo» cada vez que
 * el variómetro pasaba por cero: quien corrige la senda baja, se nivela, sube
 * un pelo y vuelve a bajar, y cada nivelada era salir de final y volver. En
 * una final recta a Los Rodeos, treinta y cinco segundos alternando —«estás
 * en final», «estás volando»—, la autorización de aterrizar pedida en cada
 * vuelta y un tramo de circuito cantado a cuatro kilómetros del umbral con el
 * avión alineado. Y cada pieza que se tapaba por su lado —el aviso de
 * terreno, el circuito— volvía a salir por otro, porque todas colgaban del
 * mismo parpadeo.
 *
 * Para **entrar** en final hace falta ir bajando, como siempre. Para **salir**
 * por arriba hace falta subir de verdad: veinte metros por encima de lo más
 * bajo que se estuvo en esta final. Una corrección de senda —«subí suave»—
 * son unos pocos metros, y el vaivén del variómetro de quien está cogiendo la
 * senda, dos o tres; una frustrada pasa los veinte en cuatro o cinco
 * segundos. Salir por los lados —desalinearse, pasar del centro de la pista,
 * subir por encima de los trescientos— sigue siendo inmediato.
 */
const SUBIDA_QUE_SACA_DE_FINAL = 20;

/**
 * Lo lejos del eje de la pista que todavía es estar en su final, m. Más allá
 * no se está entrando en ella, y quien se fue al aire y sale de aquí ya ha
 * dejado esa aproximación. Ver `deducir` y `trasIrse`.
 */
const PASILLO_DE_LA_FINAL = 400;

/**
 * Cuánto tiene que sostenerse una fase nueva para sustituir a la vieja, s.
 *
 * Es lo que permite deducir la fase cada fotograma sin que parpadee. Sin esto,
 * un avión oscilando en el filo de un umbral —parado y no parado, dentro y
 * fuera de la pista— hace que el juego se contradiga varias veces por segundo,
 * que fue exactamente el motivo por el que la primera versión solo avanzaba.
 *
 * Medio segundo basta: lo justo para filtrar el temblor y lo bastante poco
 * para que la respuesta se sienta inmediata.
 */
const HISTERESIS = 0.5;

/** Las fases que no esperan: cuando pasan, pasan. */
/*
 * Las fases que no esperan a la histéresis.
 *
 * La histéresis existe para que el juego no cambie de cartel cada vez que una
 * medida tiembla medio segundo. Pero hay fases que no son una medida: son un
 * interruptor. **El motor está en marcha o no lo está**, y hacer que la tarjeta
 * de «arrancá el motor» siga ahí medio segundo después de arrancarlo es decirle
 * a quien acaba de acertar que no ha pasado nada.
 *
 * Se vio jugando: «pulso la I y no se quita de la pantalla el icono». La I sí
 * arrancaba el motor —está medido— y el cartel se quedaba. Lo que falla en un
 * juego para prelectores no es que la respuesta llegue tarde: es que quien
 * pulsó no sepa si ha hecho algo.
 */
const INMEDIATAS: ReadonlySet<Fase> = new Set<Fase>([
  "arrancando",
  "en-vuelo",
  "apagado",
  "aterrizado",
]);

export class Vuelo {
  private fase: Fase = "estacionado";
  private desde = 0;
  /** La fase que el mundo está pidiendo, y desde cuándo. */
  private candidato: Fase = "estacionado";
  private candidatoDesde = 0;
  /** Segundos parado en la doble raya. */
  private quieto = 0;
  /** Segundos desde que la torre te vio parado. */
  private mirando = 0;
  private verde = false;
  /** Ha estado en el aire alguna vez, aunque sea un salto. */
  private despego = false;
  /** Lo más alto que se ha estado, m sobre el suelo. */
  private techo = 0;
  /**
   * Cuánto se ha subido en esta final sobre lo más bajo que se estuvo, m.
   * Sale del variómetro y no de la altura sobre el suelo, que en una final
   * sobre lomas sube y baja sin que el avión haga nada. Ver
   * `SUBIDA_QUE_SACA_DE_FINAL`.
   */
  private subidoEnFinal = 0;
  /**
   * Lo subido desde lo más bajo de la última final, m, también después de
   * salir de ella, mientras no se deje su pasillo; `null` si no se viene de
   * una final. Es la cuenta con la que se sabe si uno se fue al aire de
   * verdad. Ver `trasIrse`.
   */
  private subidoDesdeLaFinal: number | null = null;
  /**
   * **Si se fue al aire y sigue en la frustrada**: subiendo por delante de la
   * pista o encima de su primera mitad, sin haberse dado la vuelta ni haber
   * dejado el pasillo de la final. Mientras tanto la fase no es «final»,
   * aunque se nivele alineado por debajo de los trescientos.
   *
   * La fase volvía a «final» en la subida de la frustrada: el avión, a 280 m
   * sobre la primera mitad de la pista, nivelaba, el variómetro pasaba de
   * cero a un pelo por debajo, y con eso ya cumplía «alineado, bajando y
   * antes del centro». La torre lo veía en final y le daba el «cleared to
   * land» a quien se estaba yendo: en el banco del JAZ 20 en Los Rodeos, a
   * los 683 s de un vuelo y a los 689 s de otro, siete segundos en «final»
   * a 281 m y 1.329 m pasado el umbral (enmienda H68 del ADR 0029).
   *
   * Quien se va al aire está en la frustrada y luego en el circuito; final es
   * cuando vuelve a estar en final. **Irse de verdad** es lo mismo que mira la
   * torre —subir cien metros sobre lo más bajo de la final, o quince con el
   * gas de despegue o con una orden de irse puesta: `seVaDeVerdad` en
   * `flight/final-de-la-torre.ts`—, y no los veinte que sacan de la fase, que
   * pueden ser una corrección de senda de quien vuela con el teclado: ésa
   * sigue entrando en final en cuanto vuelve a bajar. Y **volver** es lo que
   * deja atrás esa aproximación: darse la vuelta, pasar el centro de la pista
   * o salirse del pasillo de su final, como en la final de la torre. En tierra
   * se olvida.
   */
  private trasIrse = false;
  /**
   * **Si se acaba de despegar y todavía no se ha dado la vuelta**: mientras
   * tanto la fase no es «final», como en la frustrada (`trasIrse`). Recién
   * despegado no hay final ni permiso de aterrizar; la final siguiente
   * empieza volviendo.
   *
   * La fase volvía a «final» en la subida por el eje. Con una pista larga, la
   * avioneta pasa de los ciento veinte metros —ya ha volado, ver `vuelve`—
   * antes del centro de la pista, y ahí un bache que deja el variómetro un
   * momento por debajo de cero cumplía «alineado, bajando y antes del
   * centro»; y una vez en «final», encima del asfalto se sigue en ella
   * (`posandose`), aunque se pase el centro. En el banco del fallo de radio en
   * Gran Canaria, con la pista de 3.104 m, la torre te vio en final a 176 m
   * subiendo y encendió la verde fija: la torre mira la fase del plan antes
   * que su propia final (`faseQueVeLaTorre`), así que cerrar la final de la
   * torre al callarse la radio (`FinalDeLaTorre.despegado`, H71) no bastaba.
   * El sitio era éste, y vale para cualquier vuelo, con radio o sin ella.
   *
   * Se pone al dejar el suelo después de haberlo tocado —un despegue o un
   * toque y despegue, no un bote, que no pasa de `EN_EL_AIRE`— y se quita al
   * darse la vuelta, al salir del pasillo de la final, al estar por delante
   * de la pista —que recién despegado no se está: o se ha dado la vuelta, o
   * la pista es de otro campo, o el avión se puso ahí— o al volver al suelo.
   * Ver `mirarSiAcabaDeDespegar`.
   */
  private recienDespegado = false;
  /** Si el avión ha tocado el suelo desde que empezó el vuelo. Ver `recienDespegado`. */
  private tocado = false;
  /**
   * **El gas y si hay puesta una orden de irse al aire**, para saber si uno se
   * va de verdad. Los pone el juego antes de cada paso, como `pistaDeOtros`.
   * Ver `trasIrse`.
   */
  gas = 0;
  ordenDeIrse = false;
  /** Segundos en el aire desde el despegue. */
  private enElAire = 0;
  /** Ya se ha avisado de que se saltó la luz. Se avisa una vez por vuelo. */
  private avisadoDeLaLuz = false;
  /** Ya se vio empezar la carrera sin remontar. Ver `vigilarElRemonte`. */
  private remonteSaltado = false;
  /** Lo remontado desde que se pisó la pista. Ver `vigilarElRemonte`. */
  private readonly loRemontado = new LoRemontado();
  /**
   * **Si la torre ya te autorizó a despegar**: si la lámpara ya estuvo en
   * verde fija con la pista dada (H41j). No es lo mismo que `verde`, que es
   * que la torre te dio la pista: a quien remonta se la da para rodar por ella
   * —los destellos— y la de despegar llega al dar la vuelta, en «alineando».
   * La decide `luzDeLaSalida`, la misma cuenta que pinta la lámpara y dice el
   * «cleared for take-off» en `game.ts`, así que lo que sabe la máquina de
   * fases es lo que se vio y se oyó. Ver `deducir` y `vigilarLaCarrera`.
   */
  private despegueDado = false;
  /** Ya se vio empezar la carrera sin la autorización de despegar. */
  private carreraSinAutorizacion = false;
  /** Ha usado un permiso. Entrar en pista después de eso no es saltarse nada. */
  private uso = false;

  /**
   * Si la torre no autoriza nunca. Lo pone la lección de rodar.
   *
   * Ver `flight/lecciones.ts`: es lo que convierte «rodar» en una lección con
   * principio y final.
   */
  acabaEnLaEspera = false;

  /**
   * **Si la pista la ocupa otro**: alineado en ella, autorizado a aterrizar o
   * cantando final. Lo pone el juego, que es quien oye la frecuencia.
   *
   * Mientras tanto la torre no te mira: te deja en la roja, y empieza a
   * contar cuando la pista queda libre. La verde no miraba la frecuencia, y
   * con otro autorizado a aterrizar —a veces ya en final corta— la torre lo
   * mandaba al aire para dártela a vos: se oía su «cleared to land», tu
   * «cleared for take-off» por la misma pista, y entre medias nada. Una torre
   * de verdad te deja esperando y aterriza el que viene, que es la lección
   * del guion de la espera. Ver `ocupanLaPista` en `flight/radio.ts`.
   */
  pistaDeOtros = false;

  /**
   * **Si la pista te la dieron detrás del que aterriza** (H115), con la
   * condicional, y él todavía no la ha dejado. Lo pone el juego, como
   * `pistaDeOtros`, que entonces ya no te sujeta en la roja: entras y te
   * alineas con los destellos, y la autorización de despegar —la verde fija—
   * espera a que él la deje. Ver `luzDeLaSalida` y `mirarLaCondicional` en
   * `flight/turno-de-pista.ts`.
   */
  detrasDe = false;

  /**
   * **Si quien vuela todavía está leyendo la lista de antes de despegar**: los
   * flaps y el compensador, en el punto de espera. Lo pone el juego, que es
   * quien la lee. Ver `laListaEstaLeida` en `flight/flaps-de-despegue.ts`.
   *
   * Mientras tanto la torre no te mira, como con la pista ocupada: de verdad
   * la lista se hace parado en el punto de espera, y solo al acabarla se le
   * dice a la torre «listo para salir»; la autorización viene detrás. Aquí la
   * torre miraba a los cuatro segundos de parar, la lista no cabía y sus
   * frases se caían detrás de la roja y de la verde. Como mucho
   * `LA_LISTA_COMO_MUCHO`: una espera tiene que tener salida.
   */
  listaPorLeer = false;

  /** Si ya se paró en la doble raya con la lección de rodar. Ver `Paso`. */
  private rodajeHecho = false;

  /**
   * **Por qué la torre no te está mirando ahora**, para el banco: fuera de la
   * doble raya, la pista de otros, la lista o sin parar todavía; `null` si
   * mira o ya dio la verde. Una roja que no se acaba sin decir por qué no se
   * puede arreglar (H48). Ver `atenderALaTorre`.
   */
  noTeMiraPor: "raya" | "otros" | "lista" | "rodando" | null = null;

  /**
   * **Si el avión pisa el suelo: peso en las ruedas, no una altura.**
   *
   * Esto era `sobreElSuelo <= EN_EL_AIRE`, y con eso el avión se daba por
   * aterrizado **a doce metros del suelo**, en plena recogida: «frená» sonaba
   * antes que «thirty», «twenty» y «ten». Donde más se notaba era en El
   * Hierro, cuya pista está en lo alto de la costa: el radioaltímetro mide
   * sobre lo que haya debajo, y a nueve o diez metros de él el juego ya pedía
   * frenar a un avión que seguía volando.
   *
   * Un avión de verdad sabe que ha tocado por el interruptor del tren —el
   * «weight on wheels»—, que es de donde cuelgan los frenos automáticos, los
   * spoilers y la reversa. Aquí igual: **se baja al suelo tocándolo**.
   *
   * **Y se sube a él con altura, que un bote no es un despegue.** Las ruedas
   * que se separan medio metro en un rebote siguen en la carrera de
   * aterrizaje; para dejar el suelo hay que pasar los doce metros de siempre.
   * Es una histéresis con dos bordes que miden cosas distintas a propósito:
   * el de abajo, el contacto; el de arriba, la altura.
   */
  private pisa = true;

  /** Empieza un vuelo. `desdePista` arranca ya alineado, para el modo de siempre. */
  reiniciar(desdePista = false): void {
    this.fase = desdePista ? "despegando" : "estacionado";
    this.rodajeHecho = false;
    this.candidato = this.fase;
    this.desde = 0;
    this.candidatoDesde = 0;
    this.quieto = 0;
    this.mirando = 0;
    this.verde = desdePista;
    this.despego = false;
    this.techo = 0;
    this.subidoEnFinal = 0;
    this.subidoDesdeLaFinal = null;
    this.trasIrse = false;
    this.recienDespegado = false;
    this.tocado = false;
    this.enElAire = 0;
    this.avisadoDeLaLuz = false;
    this.remonteSaltado = false;
    this.loRemontado.olvidar();
    // Quien empieza en la cabecera, alineado y con la pista, ya está autorizado.
    this.despegueDado = desdePista;
    this.carreraSinAutorizacion = false;
    // Y a «todavía no se ha mirado», que es lo que hace que empezar dentro de
    // la pista no cuente como haber entrado. Ver `vigilarLaLuz`.
    this.estabaEnPista = null;
    this.uso = desdePista;
    // Se empieza en el suelo —en el puesto o en la cabecera— o, en la lección
    // de aterrizar, alto: el primer paso lo corrige.
    this.pisa = true;
  }

  get actual(): Fase {
    return this.fase;
  }

  get autorizado(): boolean {
    return this.verde;
  }

  /**
   * ¿Va hacia la pista o vuelve de volar?
   *
   * **Un salto de rana no cuenta.** Que las ruedas se despeguen doce metros no
   * significa haber volado: con eso bastando, un rebote en la carrera de
   * despegue metía al juego en modo de vuelta —«salí de la pista, volvé a tu
   * lugar»— en mitad del despegue. Para haberse ido hay que haber subido a
   * altura de circuito **y** haber estado un rato arriba; uno solo se engaña,
   * porque se puede subir mucho en poco rato y se puede estar mucho rato a ras
   * de suelo.
   */
  get vuelve(): boolean {
    return this.haVolado;
  }

  private get haVolado(): boolean {
    return (
      this.techo >= ALTURA_DE_CIRCUITO &&
      this.enElAire >= TIEMPO_MINIMO_EN_VUELO
    );
  }

  /** Segundos que se lleva en la fase actual. Sirve para no atosigar con avisos. */
  get enFase(): number {
    return this.desde;
  }

  paso(s: Situacion, dt: number): Paso {
    this.desde += dt;
    // Pisando, y habiendo tocado de verdad: dejarlo así es despegar. Ver `recienDespegado`.
    if (s.estado.onGround) this.tocado = true;
    const pisabaDeVerdad = this.pisa && this.tocado;
    // El contacto manda; y sin él, solo la altura saca del suelo. Ver `pisa`.
    if (s.estado.onGround) this.pisa = true;
    else if (s.sobreElSuelo > EN_EL_AIRE) this.pisa = false;
    if (pisabaDeVerdad && !this.pisa) this.recienDespegado = true;
    this.mirarSiAcabaDeDespegar(s);
    if (s.sobreElSuelo > EN_EL_AIRE) {
      this.despego = true;
      this.enElAire += dt;
    }
    this.techo = Math.max(this.techo, s.sobreElSuelo);
    // Lo subido en esta final, que nunca baja de cero: bajar deja el suelo
    // de la cuenta donde se esté. Ver `SUBIDA_QUE_SACA_DE_FINAL`.
    this.subidoEnFinal =
      this.fase === "final"
        ? Math.max(0, this.subidoEnFinal + s.estado.verticalSpeed * dt)
        : 0;
    this.mirarSiSeVa(s, dt);

    /*
     * **La autorización de despegar, con la lámpara que se vio**: la fase y
     * la verde del paso anterior —lo que el juego acaba de pintar— y la
     * bandera del remonte de ahora. Se mira aquí, antes de deducir, y no al
     * acabar el paso: el remonte se traza al pasar a «autorizado», detrás de
     * este paso (`alCambiarDeFase` en `world/plan-de-vuelo.ts`), y mirado en
     * el mismo fotograma la bandera todavía no está puesta y los destellos
     * parecerían la verde fija.
     */
    if (luzDeLaSalida(this.fase, this.verde, s.backTaxi, this.detrasDe) === "verde")
      this.despegueDado = true;

    this.atenderALaTorre(s, dt);
    const saltoLaLuz = this.vigilarLaLuz(s);
    const sinRemontar = this.vigilarElRemonte(s);

    // ── Deducir, no avanzar ────────────────────────────────────────────────
    const pedida = this.deducir(s);
    if (pedida !== this.candidato) {
      this.candidato = pedida;
      this.candidatoDesde = 0;
    } else {
      this.candidatoDesde += dt;
    }

    const antes = this.fase;
    const yaVale = INMEDIATAS.has(pedida) || this.candidatoDesde >= HISTERESIS;
    let sinAutorizacion = false;
    if (pedida !== this.fase && yaVale) {
      sinAutorizacion = this.vigilarLaCarrera(pedida, s);
      this.fase = pedida;
      this.desde = 0;
      // El permiso se gasta al usarlo: sirve para una entrada en pista y no
      // para todo el rato. Sin esto, quien abandona la pista y vuelve a entrar
      // lo hace con un verde de hace diez minutos.
      //
      // **Y también al verse volando**, aunque no se haya pasado por despegar.
      // Quien se salta la pista y despega de la calle de rodaje no pasa por esa
      // fase, así que el permiso no se gastaba nunca y la lámpara de la torre se
      // quedaba encendida el resto del vuelo: «despegué, pero esa flecha verde
      // sigue ahí… como no lo hice en pista está despistado».
      if (
        pedida === "despegando" ||
        pedida === "comprometido" ||
        pedida === "en-vuelo"
      ) {
        this.verde = false;
        this.uso = true;
        // Y con el permiso, su autorización de despegar: la próxima, otra.
        this.despegueDado = false;
      }
    }

    return {
      fase: this.fase,
      cambio: this.fase !== antes,
      luzVerde: this.verde,
      saltoLaLuz,
      sinRemontar,
      sinAutorizacion,
      leccionHecha: this.rodajeHecho,
    };
  }

  /**
   * **Si uno se ha ido al aire de verdad, y si ya ha dejado esa aproximación.**
   * Lo subido se cuenta desde lo más bajo de la final, también después de
   * salir de ella: la fase sale a los veinte metros y la frustrada se sabe a
   * los quince con el gas de despegue o a los cien sin él. Ver `trasIrse`.
   */
  private mirarSiSeVa(s: Situacion, dt: number): void {
    const vertical = s.estado.verticalSpeed;
    if (this.fase === "final") this.subidoDesdeLaFinal = this.subidoEnFinal;
    else if (this.subidoDesdeLaFinal !== null)
      this.subidoDesdeLaFinal = Math.max(0, this.subidoDesdeLaFinal + vertical * dt);
    const dejada =
      this.pisa ||
      Math.abs(s.desalineado) > TORCIDO_PARA_SALIR ||
      s.alLargoDePista >= 0 ||
      s.alEjeDePista >= PASILLO_DE_LA_FINAL;
    if (dejada && this.fase !== "final") {
      this.subidoDesdeLaFinal = null;
      this.trasIrse = false;
      return;
    }
    if (
      this.subidoDesdeLaFinal !== null &&
      seVaDeVerdad({ vertical, gas: this.gas, ordenDeIrse: this.ordenDeIrse }, this.subidoDesdeLaFinal)
    )
      this.trasIrse = true;
  }

  /**
   * **Y cuándo se deja de estar recién despegado**: dándose la vuelta,
   * saliendo del pasillo de la final, estando por delante de la pista o
   * volviendo al suelo. Pasar el centro de la pista no basta, al revés que en
   * la frustrada: encima del asfalto se seguía en «final» por `posandose`, y
   * la final de una vuelta al campo empieza volviendo. Ver `recienDespegado`.
   */
  private mirarSiAcabaDeDespegar(s: Situacion): void {
    if (!this.recienDespegado) return;
    /*
     * Por delante de la pista es antes de su cabecera más cercana, del lado
     * por el que se llega: la mitad de la pista sale de lo que queda por
     * delante, que es esa mitad menos lo andado desde el centro.
     */
    const mediaPista = s.pistaRestante + s.alLargoDePista;
    const delanteDeLaPista = s.pistaRestante > 0 && s.alLargoDePista < -mediaPista;
    if (
      this.pisa ||
      Math.abs(s.desalineado) > TORCIDO_PARA_SALIR ||
      s.alEjeDePista >= PASILLO_DE_LA_FINAL ||
      delanteDeLaPista
    )
      this.recienDespegado = false;
  }

  /** Si se acaba de despegar y no se ha dado la vuelta: ver `recienDespegado`. */
  get acabaDeDespegar(): boolean {
    return this.recienDespegado;
  }

  /** Si se está en la frustrada: ver `trasIrse`. Lo mira el banco. */
  get enLaFrustrada(): boolean {
    return this.trasIrse;
  }

  /**
   * Qué fase pide el mundo ahora mismo.
   *
   * Se lee de arriba abajo y la primera que encaja gana. El orden es el de la
   * realidad: primero si vuela, después si el motor está parado, y solo al
   * final las distinciones finas de lo que pasa rodando.
   */
  private deducir(s: Situacion): Fase {
    const parado = s.estado.groundSpeed < PARADO;
    const enTierra = this.pisa;

    // ── En el aire ───────────────────────────────────────────────────────
    if (!enTierra) {
      // **Un salto de rana no es un vuelo.** Ver `vuelve`.
      /*
       * **Y encima de la pista, viniendo de final, se sigue en final.**
       *
       * Hasta que se da por aterrizado al tocar —ver `pisa`—, quien flota en
       * la recogida puede pasar el centro de la pista todavía en el aire, y
       * con la regla de abajo sola eso era «estás volando: andá a dar una
       * vuelta» a tres metros del asfalto. Medido en El Hierro, cuya pista
       * mide mil doscientos: el banco tocó a novecientos del umbral. Quien
       * está sobre la pista, alineado y sin subir, está aterrizando; si sube
       * de verdad, sale de final por arriba como siempre.
       */
      const posandose = this.fase === "final" && s.enPista;
      const enFinal =
        this.haVolado &&
        // En la frustrada no se está en final, aunque se nivele alineado. Ver `trasIrse`.
        !this.trasIrse &&
        // Ni recién despegado, subiendo por el eje. Ver `recienDespegado`.
        !this.recienDespegado &&
        // Antes del centro de la pista: quien la ha pasado ya no está
        // entrando, está yéndose.
        (s.alLargoDePista < 0 || posandose) &&
        s.sobreElSuelo < 300 &&
        // Se entra bajando y se sale subiendo de verdad, no al nivelarse.
        (this.fase === "final"
          ? this.subidoEnFinal < SUBIDA_QUE_SACA_DE_FINAL
          : s.estado.verticalSpeed < 0) &&
        Math.abs(s.desalineado) < 30 &&
        s.alEjeDePista < PASILLO_DE_LA_FINAL;
      return enFinal ? "final" : "en-vuelo";
    }

    // ── En el suelo, con el motor parado ─────────────────────────────────
    if (!s.motor) {
      /*
       * Apagar el motor en el suelo termina el vuelo, se esté donde se esté.
       * Es a propósito: «ya aterricé y esto gasta queroseno» es una razón
       * perfectamente válida para terminar, y obligar a rodar hasta el puesto
       * sería un juego, no un simulador.
       *
       * **Menos en la pista.** Ahí no es terminar: es dejar la pista
       * bloqueada con el avión apagado encima, que es de las cosas más graves
       * que pueden pasar en un aeropuerto. Contado jugando: «apago el motor en
       * mitad de la pista y "vuelo terminado", y gano hasta galones, vaya por
       * dios».
       *
       * Y no se castiga —aquí nunca se castiga—: no se da por terminado, se
       * sigue pidiendo lo mismo que se venía pidiendo, que es dejarla libre. El
       * motor se vuelve a arrancar con la misma tecla con la que se apagó, así
       * que no es una trampa sin salida; es la consecuencia, que es lo que
       * este juego enseña en vez de un castigo.
       */
      if (s.enPista && this.despego) return "abandonando";
      return this.despego ? "apagado" : "estacionado";
    }

    // ── En el suelo, volviendo de volar ──────────────────────────────────
    if (this.haVolado) {
      /*
       * Mientras corra a velocidad de carrera, sigue aterrizando. Con
       * histéresis: para **entrar** hace falta ir deprisa y para **salir**
       * hace falta bajar a velocidad de rodaje. Ver `AÚN_ATERRIZANDO`.
       */
      const deja = dejaDeAterrizar(s.velocidadDeSalida);
      const liston =
        this.fase === "aterrizado" ? deja : deja + BANDA_DE_LA_CARRERA;
      /*
       * **Y una vez rodando, se vuelve a la carrera por el suelo, no por el
       * aire.**
       *
       * Los dos listones se escribieron cuando el modelo no conocía el viento
       * y las dos velocidades eran la misma. Con viento de cara no lo son: con
       * veinte nudos, rodar por la pista a los trece que pide el juego marca
       * veintitrés en el anemómetro, por encima de `AÚN_ATERRIZANDO`. Medido
       * en Fuerteventura: el avión volvía a «aterrizado» cada vez que
       * aceleraba hacia su salida y a «abandonando» cada vez que frenaba para
       * tomarla —«frená», «salí», «frená»—, y cada vuelta a «abandonando»
       * rehacía la raya hacia la salida siguiente, hasta el final de la pista.
       *
       * La toma se sigue mirando por el aire, porque viene volando; lo que ya
       * rueda, por el suelo, que es lo que mide el tope de rodaje y lo que
       * dice si se puede girar hacia una calle. Acelerar por la pista como en
       * una carrera sigue siendo volver a ella, que es lo que impide llevarse
       * una velocidad de pista a la salida.
       *
       * **Y la carrera también se deja por el suelo**, con el mismo número en
       * los dos sentidos. Si se saliera de «aterrizado» mirando el aire y se
       * volviera mirando el suelo, con viento de cola el vaivén volvería por el
       * otro lado: con ocho metros por segundo de cola, bajar de dieciséis en
       * el anemómetro es ir a veinticuatro por el suelo, por encima de
       * `AÚN_ATERRIZANDO`, y al fotograma siguiente otra vez a la carrera. Una
       * histéresis solo es una banda muerta si los dos bordes miden lo mismo.
       * Lo único que mira el aire es la toma: la que llega volando.
       */
      const vieneVolando = this.fase === "final" || this.fase === "en-vuelo";
      const velocidad = vieneVolando
        ? s.estado.airspeed
        : s.estado.groundSpeed;
      /*
       * **Rozar el monte no es llegar.**
       *
       * «En tierra» aquí es estar a menos de doce metros del suelo, que al
       * volver a la pista es justo lo que hace falta. Pero fuera de ella, un
       * avión que viene volando y pasa a tres metros de una ladera —o la toca
       * y rebota— con la velocidad de vuelo entera no está rodando hacia
       * ninguna plataforma: está volando, y muy mal. Medido en el banco con el
       * JAZ 90 en Los Rodeos: a ciento dieciséis metros por segundo sobre las
       * estribaciones de Anaga el plan pasó a «a-plataforma», con su
       * megafonía de llegada, y luego volvió a «en vuelo».
       *
       * Así que fuera de la pista, mientras se venga del aire y por encima de
       * la de pérdida, se sigue en la fase de vuelo. Si fue un contacto, el
       * percance lo pone el juego en ese mismo instante —ver
       * `percanceAlTocar`—; si solo fue pasar bajo, se sigue volando, que es
       * lo que se estaba haciendo. Por debajo de la de pérdida el ala ya no
       * lleva el avión y lo de abajo vale como siempre.
       */
      if (
        vieneVolando &&
        !s.enPista &&
        s.perdida !== undefined &&
        s.estado.airspeed >= s.perdida
      )
        return this.fase;
      /*
       * **Y en el aire no se sale de la pista.**
       *
       * Quien roza la pista y mete gas —la ida al aire tras tocar, con la toma
       * larga propuesta— sigue «pisando» hasta los doce metros, que es lo que
       * hace que un bote no sea un despegue. Pero si en esos metros se aparta
       * del rectángulo de la pista, lo de abajo lo daba por saliendo de ella:
       * el 747 del banco en Los Rodeos rozó a 615 m, metió gas y pasó dos
       * segundos en «abandonando», a 75 m/s y subiendo, antes de «en vuelo».
       * Es la fase en la que manda el plan, se rehace la raya hacia la salida
       * y sale la tarjeta de dejar la pista libre: lo contrario de lo que se
       * está haciendo. De la pista se sale rodando, con las ruedas en el
       * suelo; en el aire se sigue en la carrera hasta que se sube de verdad o
       * se vuelve a tocar.
       */
      if (this.fase === "aterrizado" && !s.estado.onGround && !s.enPista) return this.fase;
      /*
       * **Y aterrizando se está en la pista. Fuera de ella, ya se rueda.**
       *
       * Esto solo miraba la velocidad, así que un avión que salía del asfalto
       * todavía deprisa seguía «aterrizado» **por toda la plataforma**, y en
       * esa fase el tope de rodaje es un trinquete: impide acelerar y no
       * frena. Resultado medido en Tenerife Norte, dos vuelos de cada seis:
       * el avión dejaba la pista a **veintisiete metros por segundo**
       * —noventa y siete por hora—, cruzaba la plataforma a esa velocidad y se
       * metía dentro de la terminal. Percance «edificio», y con toda la razón.
       *
       * Es la misma queja que ya se oyó con otras palabras: «a toda leche me
       * pasé E5 y nada me avisó, puedo ir a la velocidad que me da la gana por
       * la pista después de un aterrizaje».
       *
       * Fuera del rectángulo de la pista no se aterriza: se rueda, y rodando
       * hay un tope que sí frena. La histéresis de la velocidad se queda para
       * lo suyo, que es no salirse de la carrera por un bote.
       *
       * **Y no es lo contrario del despegue**, aunque lo parezca. Allí salirse
       * del rectángulo **no** deshace la carrera, porque lo que hace falta en
       * una carrera de despegue es que nadie te quite el gas. Aquí lo que hace
       * falta es lo otro: que nadie te deje llevarte a la plataforma una
       * velocidad de pista. Una regla protege lo que necesitás; la otra te
       * quita lo que ya no te toca.
       */
      if (s.enPista && velocidad >= liston) return "aterrizado";
      /*
       * **Y haber llegado gana a estar saliendo.**
       *
       * Esto preguntaba primero por la pista, y con eso un avión que ya está
       * parado en su puesto seguía «abandonando» si el puesto cae a menos de
       * setenta y cinco metros del eje. En La Gomera cae a sesenta y nueve: la
       * plataforma está pegada a la pista porque el campo mide lo que mide.
       *
       * Y no era solo una etiqueta equivocada: el juego le pedía **las dos
       * cosas a la vez** —«frená» y «salí de la pista»— alternándolas, con el
       * avión quieto, hasta que se acababa el tiempo. Cuatrocientos noventa y
       * seis segundos para recorrer doscientos noventa y seis metros. Es la
       * contradicción que ya se oyó en otro sitio: «"salí de la pista, viene
       * otro", "más despacio" — o salgo de la pista o me doy prisa».
       *
       * Un puesto está donde está el puesto. Si el aeropuerto lo puso a
       * sesenta y nueve metros del eje, llegar ahí es llegar.
       */
      /*
       * **Y parado en la pista no es haber llegado.**
       *
       * Faltaba `!s.enPista`, y sin eso pararse sobre el asfalto para dar la
       * vuelta contaba como estacionar: «llegaste, apagá el motor — pero si
       * estoy en la pista todavía». Es un error gordo y de los que enseñan lo
       * contrario de lo que hay que enseñar, porque **la pista se deja libre**:
       * hay otro detrás, y ese es el motivo por el que existe el punto de
       * espera y la doble raya.
       *
       * No vale exigir además que esté lejos del eje: un puesto está donde
       * está el puesto, y en La Gomera cae a sesenta y nueve metros porque el
       * campo mide lo que mide. Lo que no puede caer nunca dentro del
       * rectángulo de la pista es un puesto de estacionamiento.
       */
      if (parado && !s.enPista && s.restante < LLEGADA) return "en-puesto";
      // La pista hay que dejarla libre: hay otro detrás.
      if (s.alEjeDePista <= PISTA_LIBRE) return "abandonando";
      return "a-plataforma";
    }

    /*
     * ── En el suelo, con la carrera de despegue ya empezada ──────────────
     *
     * **Una carrera empezada no se deshace por salirse un poco del eje.**
     *
     * Todo lo de abajo cuelga de `s.enPista`, que es un rectángulo con su
     * margen; en cuanto el avión se sale de él, esta función caía hasta el
     * final y devolvía «rodando». Y «rodando» es una de las fases en las que el
     * tope de rodaje **cierra el gas**, así que un avión a cincuenta y siete
     * metros por segundo con el gas a fondo se encontraba con que el juego se
     * lo quitaba, y ya no volvía a subir: no llegaba a la velocidad de
     * rotación y no despegaba nunca.
     *
     * Es el #158 —«el turbohélice no despega con ayudas puestas: se come 3.400
     * m de pista»— y por eso solo le pasaba a los grandes: son los que se van
     * del eje en la carrera. Medido en Tenerife Sur con el JAZ 120: 38 m de
     * desvío máximo en una pista de 45, punta 57 m/s y Vr en 86.
     *
     * A cincuenta y siete metros por segundo por el suelo nadie está rodando.
     * Se sale de la carrera **por abajo** —frenando hasta velocidad de rodaje—
     * o **por arriba**, volando; no por irse de lado. Es la misma histéresis
     * que ya tenía la carrera de aterrizaje, en el otro extremo del vuelo.
     */
    const enLaCarrera =
      this.fase === "despegando" || this.fase === "comprometido";
    /*
     * **Y una carrera se hace en la pista o cerca de ella.**
     *
     * El pestillo de arriba sostiene la carrera mientras se corra, y eso está
     * bien mientras se corra **por donde se corre**. En Fuerteventura —cuyo
     * grafo de calles se va del campo, ver #163— el avión salía del puesto, no
     * llegaba nunca a la pista y acababa dando vueltas a tres kilómetros al
     * norte del aeropuerto, a treinta y un metros por segundo y en fase
     * «comprometido», con la tarjeta de «ya no podés parar» puesta, hasta que
     * se acababa el tiempo.
     *
     * Un avión a trescientos metros del eje no está despegando de esa pista,
     * esté a la velocidad que esté. Y trescientos son de sobra: el de fuselaje
     * ancho se va treinta y ocho metros de lado en la carrera —era el #158— y
     * eso tiene que seguir contando como carrera.
     */
    if (
      enLaCarrera &&
      s.alEjeDePista < FUERA_DE_LA_CARRERA &&
      s.estado.airspeed >= YA_ES_RODAJE
    )
      return yaNoSePuedeParar(s) ? "comprometido" : "despegando";

    // ── En el suelo, yendo hacia la pista ────────────────────────────────
    if (s.enPista) {
      /*
       * **Ir hasta el fondo por la propia pista no es alinearse.**
       *
       * Cuando la plataforma está en un extremo y hay que despegar por el
       * otro, la única forma de llegar a la cabecera es rodar por la pista y
       * dar la vuelta al final: el back-taxi. Durante todo ese trecho el avión
       * está sobre el asfalto y con el morro apuntando justo al revés que la
       * pista, que es exactamente la señal que esta función usaba para decir
       * «ponete derechito en el eje». Y ponerse derechito ahí es lo que **no**
       * hay que hacer: lo que hay que hacer es seguir hasta el fondo.
       *
       * En cuanto se pasa el punto donde toca girar, el plan baja la bandera y
       * esto vuelve a ser lo de siempre: alinearse y despegar.
       */
      const alineado = alineadoEnLaPista(s);
      /*
       * **Pero despegar es un hecho, y el back-taxi solo un plan.**
       *
       * Esto devolvía «back-taxi» sin mirar nada más, dando por supuesto que se
       * rueda hasta el punto de giro que trazó el plan. Y ese punto se calcula
       * con la pista que uno **querría** tener —`pistaQueHaceFalta`, casi cinco
       * veces la carrera de despegue: sitio para el despegue, para uno mal
       * hecho y para arrepentirse a mitad—, que en una pista larga queda muy
       * atrás. En Pettirossi, con 3359 m, el Pykasu tiene que volver 920 metros
       * para ganar los 1200 que el plan le quiere dejar delante.
       *
       * Nadie hace eso. Quien tiene tres kilómetros por delante se alinea y se
       * va, y hace bien. Pero como la bandera seguía puesta, el juego pensaba
       * que aquello era rodaje: **ni V1, ni Vr, ni la flecha de tirar**, que son
       * las tres cosas que marcan ese medio minuto. Se ve en el banco: en
       * Pettirossi las fases de un vuelo entero van «autorizado → back-taxi →
       * en vuelo» y no pasan por ninguna de las tres de despegue.
       *
       * Así que el hecho gana al plan: derecho en el eje y más rápido de lo que
       * rueda nadie, esto es un despegue lo diga quien lo diga. La misma regla
       * que ya hizo falta para que un cuatrimotor no volviera a «rodando» a
       * mitad de carrera por irse un poco del eje.
       */
      /*
       * **Y con pista suficiente por delante, que si no esto es una trampa.**
       *
       * Sin esta condición, el hecho ganaba al plan en cuanto alguien se
       * alineaba y aceleraba — y con ello se levantaba el tope de velocidad de
       * rodaje, que era lo único que impedía despegar desde donde no se puede.
       * Medido: el bimotor en Tenerife Norte empezaba la carrera a mitad del
       * back-taxi, rotaba justo encima de un edificio y se lo llevaba por
       * delante a cuarenta y seis metros por segundo.
       *
       * Así que el hecho gana al plan, pero no a la pista: sin el mínimo
       * delante, esto sigue siendo rodaje y el tope sigue puesto.
       */
      const despegandoYa =
        alineado &&
        s.estado.airspeed >= YA_ES_RODAJE &&
        s.pistaRestante >= s.pistaQueNecesita;
      if (s.backTaxi && !despegandoYa) return "back-taxi";
      if (!alineado) return "alineando";
      /*
       * **Y en el eje sin la autorización de despegar, se espera en
       * «alineando»** (H41j).
       *
       * Esa autorización —la verde fija y su «cleared for take-off»— se da
       * en «alineando», que es cuando quien remontó ya ha dado la vuelta
       * (`luzDeLaSalida`). Y la fase solo cambia si lo que se pide se
       * sostiene medio segundo (`HISTERESIS`): quien ponía el morro en el eje
       * de golpe, al acabar el remonte antes del lazo o en el lazo mismo,
       * pasaba del back-taxi a «despegando» sin haber estado en «alineando»,
       * la lámpara saltaba de los destellos a apagada y la autorización no
       * llegaba nunca. Despegaba sin que la torre le autorizara, y el juego
       * lo daba por bueno: en una pista con torre no se despega sin «cleared
       * for take-off» (Doc 4444, 7.9.3.4 y 12.3.4.11).
       *
       * Así que en el eje y con la pista dada, mientras no se haya visto la
       * verde fija, la fase es «alineando»: ahí se enciende, y en el paso
       * siguiente ya es un despegue. Venga como venga el avión: de remontar,
       * del lazo o de una entrada a la que se llega derecho.
       *
       * **Salvo que ya esté corriendo**: derecho en el eje y más rápido de lo
       * que rueda nadie, eso es un despegue lo diga quien lo diga, como con el
       * remonte (el hecho gana al plan). No se castiga; se cuenta. Ver
       * `vigilarLaCarrera`. Correr se mide por el suelo: parado de cara a
       * mucho viento, el anemómetro ya marca, y eso no es haber empezado.
       */
      if (this.verde && !this.despegueDado && s.estado.groundSpeed < YA_ES_RODAJE)
        return "alineando";
      return yaNoSePuedeParar(s) ? "comprometido" : "despegando";
    }
    if (parado && s.restante < LLEGADA)
      return this.verde ? "autorizado" : "esperando";
    if (this.verde) return "autorizado";
    if (s.estado.groundSpeed > RODANDO_YA) return "rodando";
    // Motor en marcha, quieto y lejos de la doble raya: acaba de arrancar. Y
    // si ya venía rodando, sigue rodando: un semáforo en rojo a mitad de calle
    // no te devuelve al puesto.
    return this.fase === "rodando" ? "rodando" : "arrancando";
  }

  /**
   * La torre mira, y contesta.
   *
   * **Mira si estás parado, no si has llegado.** Lo primero que se probó fue
   * autorizar al llegar a la raya, y entonces no hacía falta parar: se cruzaba
   * a toda velocidad y la lección desaparecía.
   */
  private atenderALaTorre(s: Situacion, dt: number): void {
    // En la lección de rodar la torre no autoriza nunca, y eso es lo que le da
    // final: del puesto a la doble raya, parar encima, y ya está. Sin esto,
    // aprender a rodar no se acaba nunca — o se acaba despegando, que es otra
    // lección.
    //
    // **Y ese final tiene que llegar a verse.** La torre callaba y ahí se
    // acababa todo: el avión parado en la raya con la mano roja para siempre,
    // sin panel ni galón, y quien lo hizo bien sin enterarse de que lo había
    // hecho bien. Parar encima el mismo rato que la torre pide para mirarte
    // es terminar la lección.
    if (this.haVolado || this.verde) {
      this.noTeMiraPor = null;
      return;
    }
    const enLaRaya = s.restante < LLEGADA && !s.enPista && this.pisa;
    if (!enLaRaya) {
      this.noTeMiraPor = "raya";
      this.quieto = 0;
      this.mirando = 0;
      return;
    }
    this.quieto = s.estado.groundSpeed < PARADO ? this.quieto + dt : 0;
    if (this.acabaEnLaEspera) {
      if (this.quieto > ESPERA_MINIMA) this.rodajeHecho = true;
      return;
    }
    if (this.pistaDeOtros || (this.listaPorLeer && this.quieto < LA_LISTA_COMO_MUCHO)) {
      this.noTeMiraPor = this.pistaDeOtros ? "otros" : "lista";
      this.mirando = 0;
      return;
    }
    this.noTeMiraPor = this.quieto > ESPERA_MINIMA ? null : "rodando";
    if (this.quieto > ESPERA_MINIMA) this.mirando += dt;
    if (this.mirando > TORRE_TARDA) this.verde = true;
  }

  /**
   * ¿Se ha metido en la pista sin permiso? Se avisa una vez por vuelo.
   *
   * Hay que mirar también si **ya usó un permiso**, no solo si lo tiene ahora:
   * el verde se gasta al entrar en pista, así que un fotograma después de
   * usarlo legítimamente el avión está en la pista y sin permiso, que es
   * exactamente la pinta de habérselo saltado. Sin esto, quien hacía las cosas
   * bien recibía la reprimenda.
   */
  /**
   * Si se acaba de **entrar** en la pista sin la luz verde.
   *
   * ## Entrar, no estar
   *
   * Esto miraba `s.enPista` a secas, así que saltaba con solo **estar** en la
   * pista. Y media flota empieza ahí: la lección de despegue coloca el avión
   * en la cabecera, alineado y listo. O sea que meter gas rompía el avión por
   * incursión en pista y el vuelo volvía a empezar — medido volando un
   * despegue entero en Lanzarote con el de fuselaje ancho: **tres veces en un
   * minuto**, con el mismo percance cada vez.
   *
   * Una incursión es cruzar la doble raya viniendo de fuera. Si el avión ya
   * estaba dentro cuando empezó el vuelo, no ha cruzado nada: sólo se mira el
   * **canto de subida** de `enPista`, y la primera lectura se toma como punto
   * de partida y no como cruce.
   *
   * La lámpara, la doble raya y el punto de espera siguen sirviendo para lo
   * que servían, y quien de verdad se salte el rojo rodando desde la calle lo
   * sigue pagando. Ver `sinpermiso` en `game.ts`.
   */
  private vigilarLaLuz(s: Situacion): boolean {
    const entra = s.enPista && this.estabaEnPista === false;
    // Se apunta siempre, incluso cuando lo de abajo corta: lo que interesa es
    // el canto, y un canto se pierde si se deja de mirar un fotograma.
    this.estabaEnPista = s.enPista;
    if (this.haVolado || this.verde || this.uso || this.avisadoDeLaLuz)
      return false;
    if (!entra || !this.pisa) return false;
    this.avisadoDeLaLuz = true;
    return true;
  }

  /**
   * **Si se acaba de empezar la carrera sin remontar** (H41f): con un remonte
   * trazado y todavía sin dar la vuelta, derecho en el eje hacia donde se
   * despega y más rápido de lo que rueda nadie. Es el mismo hecho que en
   * `deducir` gana al plan si queda la pista que el avión necesita sin
   * márgenes; aquí se apunta una vez, con si bastaba, para que se cuente.
   *
   * La torre dijo «backtrack» y se despegó desde la boca. De verdad eso es no
   * hacer lo autorizado, y no es lo que se enseña; pero aquí nunca se castiga
   * (AGENTS.md, «Las normas se muestran, no se imponen»): la máquina de fases
   * sigue como estaba —despegue si la pista basta, rodaje si no, y entonces el
   * aviso de que se acaba la pista— y el juego lo cuenta. Ver
   * `decirQueNoSeRemonto` en `game.ts`.
   */
  private vigilarElRemonte(s: Situacion): "basta" | "noBasta" | null {
    // Dónde se pisó la pista y lo más hacia la cabecera que se ha ido desde ahí.
    this.loRemontado.mirar(s.enPista, s.alLargoDePista);
    if (!s.enPista) return null;
    if (this.remonteSaltado || !this.pisa || !s.backTaxi) return null;
    if (!alineadoEnLaPista(s) || s.estado.airspeed < YA_ES_RODAJE) return null;
    /*
     * Y solo si no se fue hacia la cabecera: quien remontó y dio la vuelta un
     * poco antes del lazo dibujado sí hizo lo que dijo la torre, y la bandera
     * del remonte se le baja en cuanto mira pista abajo (H41i). Es la
     * misma regla que la baja: ver `flight/lo-remontado.ts` y `situacion` en
     * `plan-de-vuelo.ts`.
     */
    if (this.loRemontado.remonto) return null;
    this.remonteSaltado = true;
    return s.pistaRestante >= s.pistaQueNecesita ? "basta" : "noBasta";
  }

  /**
   * **Si se empieza la carrera sin la autorización de despegar** (H41j): se
   * pasa a «despegando» con la pista dada y sin haber visto la verde fija.
   * Una vez por vuelo.
   *
   * Con `deducir` esperando en «alineando» a quien está en el eje y quieto,
   * solo pasa si el avión llega al eje ya corriendo. Como con quien no
   * remonta (H41f), la fase no castiga y el juego lo cuenta: ver
   * `decirQueNoTeAutorizaron` en `game.ts`. Lo de quien no remontó lo cuenta
   * `vigilarElRemonte`, que es el porqué de esa carrera: con la bandera del
   * remonte puesta aquí no se apunta nada, que un suceso es una voz. Y quien
   * entró sin la pista —sin `verde`— es el percance de la luz.
   */
  private vigilarLaCarrera(pedida: Fase, s: Situacion): boolean {
    if (pedida !== "despegando" && pedida !== "comprometido") return false;
    if (!this.verde || this.despegueDado || s.backTaxi) return false;
    if (this.carreraSinAutorizacion) return false;
    this.carreraSinAutorizacion = true;
    return true;
  }

  /**
   * Si en la lectura anterior estaba en la pista. `null` es «todavía no se ha
   * mirado», y por eso un vuelo que **empieza** en la pista no cuenta como
   * entrada: no hay lectura anterior desde fuera.
   */
  private estabaEnPista: boolean | null = null;
}

/**
 * Qué le toca hacer ahora, en una clave de traducción y un icono.
 *
 * Va aquí y no en el HUD porque **es parte de la lección, no de la pintura**:
 * la frase que se le dice a alguien en cada momento del vuelo es contenido, y
 * tenerla junto a la máquina de estados evita que las dos se separen.
 */
/**
 * Las fases cuya tarjeta **espera a que alguien haga algo**, y por eso no
 * caduca: arrancar, parar en la doble raya, frenar, salir de la pista, apagar.
 *
 * Hace falta en dos sitios: para ponerlas con `Infinity` y para
 * **devolverlas** cuando un aviso de paso se las lleva por delante.
 *
 * Y vive aquí, junto al `GUION` y a la máquina de fases, por lo mismo que el
 * guión: **cuánto dura una orden es parte de la orden**, no de la pintura.
 * Estaba en el juego, donde no se podía probar sin montar three.js entero, y
 * por eso los huecos se descubrían de uno en uno y con el banco de vuelo.
 */
export const SE_QUEDAN: ReadonlySet<Fase> = new Set<Fase>([
  "estacionado",
  /*
   * **Y arrancado, hasta que se echa a andar.** Se dejó fuera porque «arrancar
   * dura lo que tarda la hélice en coger vueltas», y no es lo que mide la
   * fase: es motor en marcha y quieto, y dura hasta que quien juega suelta el
   * freno y anda. Detrás de un tractor, además, el plan puede tenerte quieto
   * detrás de otro de tu fila: en La Palma, con el 787, «Soltá el freno y andá
   * despacito» se apagaba a los seis segundos de soltarse el avión y la
   * pantalla se quedaba en blanco 25 y 29,5 s, hasta que el de delante dejaba
   * sitio. Es la quinta vez que se arregla por el mismo camino.
   */
  "arrancando",
  "en-puesto",
  "esperando",
  "aterrizado",
  "abandonando",
  /*
   * **Y rodar también se queda puesto**, que costó verlo.
   *
   * «Seguí la raya verde» y «volvé a tu lugar» duraban seis segundos y después
   * la pantalla se quedaba en blanco: en el banco del vuelo entero, **sesenta
   * y ocho segundos seguidos** rodando hacia la plataforma sin una sola
   * tarjeta. No es una fase de paso como despegar o virar: es una orden que
   * sigue siendo verdad durante todo el rato que dura, igual que «frená».
   */
  "rodando",
  "a-plataforma",
  /*
   * Y las dos de entrar en pista: «luz verde, entrá» y «ponete derechito en el
   * eje» duran lo que tarde quien juega en hacerlo, que es la maniobra más
   * delicada del rodaje. También se quedaban en blanco a los seis segundos.
   */
  "autorizado",
  "alineando",
  /*
   * **Y la carrera de despegue, que era el último hueco.**
   *
   * «Motor a fondo» y «¡Ya no se puede frenar, volá!» son órdenes que siguen
   * siendo verdad todo el rato que dura la carrera, igual que «seguí la raya»
   * — y duraban seis segundos. Medido en el banco del vuelo entero, en Yvytu
   * Rape: **nueve segundos seguidos con la pantalla en blanco**, corriendo por
   * el asfalto a treinta y cuatro metros por segundo, entre que se apagaba la
   * tarjeta del gas y aparecía la flecha de tirar.
   *
   * Son justo los segundos que el comentario de las dos velocidades llama «la
   * lección»: ya no puedo parar y todavía no vuelo. Enseñarlos en blanco es no
   * enseñarlos.
   */
  "despegando",
  "comprometido",
  /*
   * Y el back-taxi, que es el trecho más largo que se rueda de una vez: se
   * entra por el borde, se va hasta el fondo de la pista y se da la vuelta.
   * En Encarnación y en Mariscal Estigarribia es la operación normal del
   * campo. «Andá hasta el fondo y date la vuelta» sigue siendo verdad todo
   * ese rato.
   */
  "back-taxi",
]);

export const GUION: Record<
  Fase,
  { readonly clave: string; readonly icono: string }
> = {
  estacionado: { clave: "vuelo.estacionado", icono: "llave" },
  arrancando: { clave: "vuelo.arrancando", icono: "helice" },
  rodando: { clave: "vuelo.rodando", icono: "amarillo" },
  esperando: { clave: "vuelo.esperando", icono: "mano" },
  autorizado: { clave: "vuelo.autorizado", icono: "verde" },
  "back-taxi": { clave: "vuelo.backTaxi", icono: "media-vuelta" },
  alineando: { clave: "vuelo.alineando", icono: "eje" },
  despegando: { clave: "vuelo.despegando", icono: "motor" },
  comprometido: { clave: "vuelo.comprometido", icono: "nopara" },
  "en-vuelo": { clave: "vuelo.enVuelo", icono: "ala" },
  final: { clave: "vuelo.final", icono: "senda" },
  aterrizado: { clave: "vuelo.aterrizado", icono: "freno" },
  abandonando: { clave: "vuelo.abandonando", icono: "salida" },
  "a-plataforma": { clave: "vuelo.aPlataforma", icono: "acasa" },
  "en-puesto": { clave: "vuelo.enPuesto", icono: "llave" },
  apagado: { clave: "vuelo.apagado", icono: "llave" },
};

/**
 * **El guion donde contesta un AFIS**: nadie da permiso, pero hay quien
 * informa. Ver `Aerodrome.afis`.
 *
 * Lo que cambia son las dos frases de la lámpara, que aquí no existe. En el
 * punto de espera no se espera una luz: se para, se escucha lo que dice la
 * radio —el viento y si viene alguien— y se mira. Y cuando la pista está
 * libre, entrar lo decide quien vuela. Es la lección entera de un AFIS dicha
 * en una línea, en los peldaños que no leen fraseología; en los de arriba la
 * dice la radio. El resto del guion es el de siempre: en un AFIS hay tráfico,
 * y «salí de la pista, que viene otro» es verdad.
 */
export function guionAfis(
  fase: Fase,
): { readonly clave: string; readonly icono: string } {
  switch (fase) {
    case "esperando":
      return { clave: "vuelo.esperandoAfis", icono: "manga" };
    /*
     * **Y sin la luz verde dibujada**: un AFIS no tiene lámpara ni da
     * permisos, y la tarjeta con el círculo verde y su flecha es el dibujo de
     * la lámpara. En Mariscal Estigarribia se leyó así —«luego me dan luz
     * verde»—, aunque la lámpara no se encendía. Lo que hay es la pista libre
     * y quien vuela decidiendo entrar: el dibujo de ponerse en el eje.
     */
    case "autorizado":
      return { clave: "vuelo.autorizadoAfis", icono: "eje" };
    default:
      return GUION[fase];
  }
}

/**
 * **El guion en una pista particular**, sin torre y sin más tráfico que el
 * tuyo: lo que cambia del de siempre, que son tres frases.
 *
 * El de siempre está escrito para un aeropuerto, y en la pista de hierba de
 * casa dos de sus frases eran mentira y la tercera metía prisa sin motivo.
 * «Esperá la luz» con una lámpara que no tiene nadie que la encienda, «luz
 * verde» con la misma lámpara, y «salí de la pista, que viene otro» donde no
 * viene nadie: «una cosa es soñar y otra creer que en casa vamos a tener
 * varios aviones como el que tiene varios coches».
 *
 * Y lo que se enseña en su lugar es lo que se hace de verdad en una pista
 * así antes de entrar: **pararse y mirar**. La manga, que dice el viento; los
 * animales, que en un campo sin valla son lo que se cruza; y la pista, que
 * esté libre. Nadie te da permiso: te lo das vos, mirando. Y al salir, sin
 * apuro — dejar la pista sigue siendo lo que se hace, pero no porque nadie
 * espere detrás. Donde sale alguien a buscarte en bici, se dice quién es.
 *
 * **Y no todas las pistas sin torre son la de casa.** Ayolas es pública y no
 * tiene a nadie en la radio, así que vale todo lo de arriba menos el final:
 * allí no se vuelve a casa, se va a la plataforma. `enCasa` lo distingue.
 */
export function guionSinTorre(
  fase: Fase,
  conBici: boolean,
  enCasa = true,
): { readonly clave: string; readonly icono: string } {
  switch (fase) {
    case "esperando":
      return { clave: "vuelo.esperandoMirando", icono: "manga" };
    // Sin lámpara que encender, tampoco su dibujo. Ver `guionAfis`.
    case "autorizado":
      return { clave: "vuelo.autorizadoSinTorre", icono: "eje" };
    case "abandonando":
      return {
        clave: conBici
          ? "vuelo.abandonandoConLaBici"
          : enCasa
            ? "vuelo.abandonandoSinPrisa"
            : "vuelo.abandonandoSinTorre",
        icono: "salida",
      };
    default:
      return GUION[fase];
  }
}
