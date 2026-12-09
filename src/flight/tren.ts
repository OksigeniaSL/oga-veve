/**
 * El tren de aterrizaje: **el que se mete y el que no.**
 *
 * Pedido jugando: «¿por qué no guardo el tren de aterrizaje o lo saco? ¿por qué
 * no puedo ponerlo o quitarlo con los botones en los aviones donde eso se
 * hace?». Y la respuesta era que no existía: las luces verdes del cuadro
 * estaban siempre encendidas porque el tren siempre estaba fuera.
 *
 * ## Por qué merece la pena y no es un adorno
 *
 * Porque es el primer mando del juego que **cuesta algo**. Todo lo demás que se
 * toca —el gas, los flaps, el timón— hace lo que promete y ya. El tren enseña
 * la idea que hay detrás de media aviación: *una cosa que te hace falta para
 * aterrizar te estorba para volar*. Fuera, frena; dentro, no. Así que se saca
 * tarde y se mete pronto, y esa decisión es pilotar.
 *
 * Y enseña otra, que es la que hace sonreír: **no todos los aviones lo tienen**.
 * Un entrenador de escuela y un fumigador llevan las patas al aire porque
 * meterlas cuesta peso, piezas y averías, y a ciento cincuenta por hora no
 * compensa. Cambiar de avión cambia el oficio, otra vez.
 *
 * ## Y tarda
 *
 * Un tren no es un interruptor: son unos segundos de motores hidráulicos y
 * compuertas. Ese rato es justo lo que hay que aprender a dejar —«pedilo antes
 * de necesitarlo»— y por eso el cuadro tiene tres estados y no dos: dentro,
 * **moviéndose** y fuera y trabado. El de en medio es el que enseña.
 */

/**
 * Lo que tarda el tren en salir y en meterse, en segundos.
 *
 * **Es de cada avión**, y está en su ficha: ver `tardaElTren` en
 * `aircraft.ts`. Aquí había un número para todos —diez, «uno solo y largo a
 * propósito: lo que hay que aprender es que tarda»— y con él el bimotor de
 * pistón tardaba lo que un avión de línea. Lo que se aprende, que el tren se
 * pide antes de necesitarlo, lo enseña el estado de en medio del cuadro
 * mientras viaja, sea de seis segundos o de diez.
 */
export interface TardaElTren {
  /** De dentro a fuera y trabado. */
  readonly sale: number;
  /** De fuera a dentro y trabado. */
  readonly entra: number;
}

/**
 * Lo más que tarda el tren de cualquier avión de la flota, s. Para quien
 * necesita esperar a que llegue sin saber qué avión es: los bancos y las
 * pruebas del mando.
 */
export const LO_MAS_QUE_TARDA_EL_TREN = 10;

/**
 * El `K_uc` de la correlación de Mair y Birdsall, con los flaps recogidos y con
 * los flaps a tope. Ver `resistenciaDelTren`.
 *
 * Son dos porque **los flaps le quitan resistencia al tren**: bajados, frenan
 * el aire que pasa por debajo del ala, y las patas, que cuelgan justo ahí,
 * reciben menos corriente. Por eso el tren fuera cuesta casi el doble
 * despegando limpio que aterrizando con todo abajo.
 */
const K_UC_LIMPIO = 5.81e-5;
const K_UC_CON_FLAPS = 3.16e-5;

/**
 * Lo que cuesta llevar el tren fuera, en coeficiente de resistencia referido a
 * la superficie alar. **Cero o positivo, nunca negativo.**
 *
 * ## Lo que había, y por qué salía un avión sin rozamiento
 *
 * Aquí había una constante de veinte milésimas que **se restaba** al meter el
 * tren, con la idea de que las fichas estaban medidas «con las patas fuera».
 * No lo estaban: el `cd0` de los retráctiles es el del avión limpio —lo dice
 * la ficha del bimotor, y es lo que publica la polar de cualquier reactor—, así
 * que meter el tren dejaba el JAZ 90 con un `cd0` de **cero** y el JAZ 120 en
 * **−0,003**, un avión al que el aire empuja. Planeaban de más justo donde el
 * planeo es la lección (#170).
 *
 * Ahora es como es: el `cd0` de la ficha es el limpio y **el tren fuera se
 * suma**. Los de tren fijo lo llevan ya dentro de su `cd0` —son las patas con
 * las que vuelan siempre— y aquí dan cero, para no contarlas dos veces.
 *
 * ## De dónde sale el número de cada uno
 *
 * De la correlación de **Mair y Birdsall**, *Aircraft Performance* (Cambridge
 * University Press, 1992), ecuación 6.1, ajustada a los datos de tren de la
 * ESDU:
 *
 *     ΔCD0 = (W/S) · K_uc · m^−0,215      W/S en N/m², m en kg
 *
 * con `K_uc` de 5,81·10⁻⁵ con los flaps recogidos a 3,16·10⁻⁵ con los flaps a
 * tope. Con la masa y el ala de cada ficha salen, recogidos y a tope:
 *
 *     JAZ 40   0,012 → 0,006        JAZ 90    0,026 → 0,014
 *     JAZ 60   0,013 → 0,007        JAZ 120   0,020 → 0,011
 *
 * Y cuadran con la tabla de primeras estimaciones de **Roskam**, *Airplane
 * Design, Part I*, tabla 3.6: tren fuera, de 0,015 a 0,025. El reactor
 * regional sale arriba —patas largas para un ala pequeña— y los dos de hélice,
 * con sus ruedas pequeñas bajo un ala baja, por debajo, que es el lado que
 * Roskam da a los de ala baja.
 *
 * **Por qué una cuenta y no un número en cada ficha**: el tren crece con el
 * peso que tiene que aguantar y el ala con el que tiene que sostener, y de la
 * proporción entre los dos sale lo que pesa uno contra la otra. Escribir la
 * cifra a mano en seis fichas es la manera de que un día no cuadre con su masa.
 *
 * `flapsFuera` es la fracción de la deflexión máxima, de 0 a 1: la de
 * `fraccionDeLosFlaps` en `flaps.ts`, no la de la palanca.
 */
export function resistenciaDelTren(
  a: {
    readonly mass: number;
    readonly wingArea: number;
    readonly trenRetractil: boolean;
  },
  donde: number,
  flapsFuera = 0,
): number {
  if (!a.trenRetractil) return 0;
  const fuera = Math.max(0, Math.min(1, Number.isFinite(donde) ? donde : 1));
  if (fuera === 0) return 0;
  const conFlaps = Math.max(0, Math.min(1, flapsFuera || 0));
  const k = K_UC_LIMPIO + (K_UC_CON_FLAPS - K_UC_LIMPIO) * conFlaps;
  const cargaAlar = (a.mass * GRAVEDAD) / a.wingArea;
  return fuera * cargaAlar * k * Math.pow(a.mass, -0.215);
}

/** La de la atmósfera estándar; se repite para no atar este fichero a ella. */
const GRAVEDAD = 9.80665;

/** Dónde está el tren y qué se le ha pedido. */
export interface Tren {
  /** 0 dentro, 1 fuera y trabado. Lo de en medio es que se está moviendo. */
  readonly donde: number;
  /** Lo que se le ha pedido: `true` fuera. */
  readonly quiero: boolean;
}

/**
 * Adónde llega el tren en este paso de tiempo.
 *
 * No se le pregunta si puede: eso lo decide quien llama —ver `sePuedeMeter`—,
 * porque la regla de «con el avión en el suelo no» no es del tren, es del
 * avión que está apoyado encima.
 */
export function mueveElTren(t: Tren, dt: number, tarda: TardaElTren): number {
  if (t.quiero) return Math.min(1, t.donde + dt / Math.max(0.1, tarda.sale));
  return Math.max(0, t.donde - dt / Math.max(0.1, tarda.entra));
}

/**
 * Si se puede meter el tren ahora mismo.
 *
 * **Con el peso encima, no.** En un avión de verdad hay un interruptor en la
 * pata que lo impide, y existe porque la alternativa es sentarse sobre la
 * panza en mitad de la pista. Aquí vale de lección en el mismo sentido: el
 * mando está, se pulsa, y no pasa nada — y eso enseña que hay un porqué.
 */
export function sePuedeMeter(enElSuelo: boolean): boolean {
  return !enElSuelo;
}

/** Los tres estados que enseña el cuadro. */
export type LuzDeTren = "fuera" | "moviendose" | "dentro";

/**
 * En qué estado está, para las luces.
 *
 * Verde solo cuando está **fuera y trabado**: una luz verde con el tren a
 * medio camino es la clase de mentira que en un avión de verdad se paga cara.
 */
export function luzDeTren(donde: number): LuzDeTren {
  if (donde >= 1) return "fuera";
  if (donde <= 0) return "dentro";
  return "moviendose";
}

/**
 * Cuál de las luces del tren es la de la pata de morro: **la de en medio**.
 *
 * Las luces van en fila, y en fila el avión se lee visto desde arriba: la
 * pata izquierda a la izquierda, la derecha a la derecha y la de morro entre
 * las dos. En el grande, de cinco, igual: las dos del ala, las dos del
 * fuselaje y la de morro en el centro.
 */
export function laDeMorro(patas: number): number {
  return Math.floor(patas / 2);
}

/**
 * Las luces del tren, **una por pata**: lo que pinta el cuadro.
 *
 * ## Por qué una por pata
 *
 * Cada luz verde dice que **su** pata está abajo y trabada, no que lo esté el
 * tren. Lo dice el manual del Seneca III (Piper, VB-1110, p. 7-10a): «The three
 * green lights to the left of the landing gear selector switch illuminate to
 * indicate that each of the three landing gears is down and locked», y «If one
 * or two of the three green lights do not illuminate when the gear down
 * position has been selected, any of the following conditions could exist for
 * each light that is out: (a) The gear is not locked down». Y la roja aparte:
 * «If the gear is in neither the full up nor the full down position, a red
 * warning light on the instrument panel illuminates». Ver `luzRojaDelTren`.
 *
 * El cuadro pintaba las tres con una sola posición del tren, así que con la
 * rueda de morro en su pozo enseñaba **tres verdes**: justo lo que el
 * ejercicio del tren de nariz enseña a no creerse (ADR 0014, enmienda H70b).
 *
 * `donde` es dónde están las principales y `morro` dónde está la de morro,
 * las dos de 0 dentro a 1 fuera y trabada; sin `morro`, la de morro va con
 * las demás, que es lo que hace un tren sano.
 */
export function lucesDeLasPatas(
  patas: number,
  donde: number,
  morro: number = donde,
): LuzDeTren[] {
  const deMorro = laDeMorro(patas);
  return Array.from({ length: Math.max(0, patas) }, (_, k) =>
    luzDeTren(k === deMorro ? morro : donde),
  );
}

/**
 * La luz del mando del tren, el botón de la pantalla: lo mismo que las del
 * cuadro, pero en una sola. Verde solo si **todas** las patas están abajo y
 * trabadas, apagada si todas están dentro, y ámbar si no —también con una
 * pata que se quedó en su pozo—, que es «el tren no está donde lo pediste».
 * Con la rueda de morro dentro se ponía verde: tres verdes en un botón.
 */
export function luzDelMando(donde: number, morro: number = donde): LuzDeTren {
  const luces = lucesDeLasPatas(3, donde, morro);
  if (luces.every((l) => l === "fuera")) return "fuera";
  if (luces.every((l) => l === "dentro")) return "dentro";
  return "moviendose";
}

/**
 * Si la luz roja del tren —la GEAR del panel de avisos— está encendida.
 *
 * ## Qué dice la de verdad
 *
 * Tres verdes es abajo y blocado; nada encendido es arriba y blocado; y el
 * rojo sale cuando **el tren no está donde dice la palanca**: mientras viaja
 * de un sitio a otro, o si se ha quedado a medias. En cuanto llega, se apaga.
 * Y se enciende también con la otra condición que la enciende en cualquier
 * reactor —la del manual del 737 lo dice así: tren no abajo y blocado, gases
 * atrás y cerca del suelo—, que aquí es el mismo aviso de «sacá el tren» que
 * ya dicen la voz y la tarjeta viniendo en final. Ver `avisaDelTren`.
 *
 * ## Lo que decía antes, y por qué estaba mal
 *
 * Miraba «tren dentro, por debajo de trescientos metros y más lento que vez y
 * media la de aproximación». Eso es **toda la subida inicial** de quien hace
 * lo correcto: se despega, se mete el tren y el avión trepa despacio durante
 * minutos por debajo de esa altura. Contado jugando, con el JAZ 60 subiendo
 * por mil cuatrocientos pies a ciento veinte nudos y la luz roja encendida:
 * «¿qué tiene de malo mi tren de aterrizaje?». Nada: la luz castigaba haber
 * metido el tren, que es justo lo que había que hacer. Y al revés, con el
 * tren saliendo seguía apagada la primera mitad del camino, que es cuando el
 * rojo de verdad está encendido.
 *
 * `pedido` es la palanca —ver `trenQueSePide` en `flight/input.ts`—, y en el
 * suelo nunca queda en desacuerdo con el tren por culpa de la tecla: con el
 * peso encima la palanca no se mueve. Ver `sePuedeMeter`.
 */
export function luzRojaDelTren(
  donde: number,
  pedido: boolean,
  aterrizandoSinTren = false,
): boolean {
  const llego = pedido ? donde >= 1 : donde <= 0;
  return !llego || aterrizandoSinTren;
}

/**
 * Si hace falta avisar de que se va a aterrizar sin tren.
 *
 * Bajo, bajando y con el tren que no está fuera. Es el aviso que lleva toda
 * cabina de avión retráctil desde hace setenta años, y suena por lo mismo que
 * aquí: porque **se olvida**, y a quien se le olvida no es a los novatos.
 *
 * ## Y no se avisa de lo que ya se ha hecho
 *
 * `sePide` es lo que el piloto **ya ha pedido**, que no es lo mismo que dónde
 * está el tren: tarda sus segundos en salir. Mirando solo la posición, quien
 * bajaba el tren a trescientos metros y seguía descendiendo cruzaba los
 * doscientos cincuenta con el tren a medio camino y se llevaba la bronca por
 * algo que acababa de hacer. Dicho jugando: «si ya bajé el tren en la
 * aproximación, ¿para qué me dice "sacá el tren"?».
 *
 * Un aviso que salta por lo que todavía no ha terminado de pasar no avisa de
 * nada: enseña a no hacer caso de los avisos.
 *
 * ## Y solo viniendo a aterrizar
 *
 * «Bajo y bajando» describe también **el despegue**: se mete el tren, el avión
 * pega la sacudida de quedarse limpio, baja medio metro por segundo un par de
 * segundos, y como sigue por debajo de los doscientos cincuenta el aviso
 * salta. Contado jugando: «me ha vuelto a poner el icono del tren cuando ya lo
 * había guardado».
 *
 * Un tren se saca **para aterrizar**, así que el aviso solo tiene sentido
 * viniendo en final. `enFinal` lo dice el juego, que es quien sabe dónde está
 * la pista — el mismo embudo que ya usan los mínimos y la orden de frustrar,
 * y por la misma razón escrita allí: «cerca del umbral y acercándose» no
 * distingue una aproximación de un tramo del circuito.
 */
export function avisaDelTren(
  donde: number,
  alturaSobreElSuelo: number,
  bajando: boolean,
  sePide = false,
  enFinal = true,
): boolean {
  if (sePide || !enFinal) return false;
  return donde < 1 && bajando && alturaSobreElSuelo < AVISA_DESDE;
}

/** Desde qué altura sobre el suelo se avisa, en metros. */
export const AVISA_DESDE = 250;

/**
 * **La bocina del tren de un tipo**: lo que la dispara según su manual y cómo
 * pita. Va en `AvisosDeABordo.bocinaDelTren`, con su fuente en la ficha.
 *
 * No es `avisaDelTren`. Aquello es la cuenta del juego —bajo, bajando y en
 * final— y lo dice quien va sentado al lado; esto es un interruptor del avión
 * que mira los gases, los flaps o la altura, y no sabe si hay una pista
 * delante. Por eso suena también bajando con poco gas lejos de cualquier
 * pista, que es lo que hace la de verdad, y por eso no espera a nadie.
 */
export interface BocinaDelTren {
  /**
   * Con el gas por debajo de esto, de 0 a 1, suena si el tren no está abajo y
   * trabado. Es la palanca, no el empuje.
   */
  readonly gasPorDebajoDe: number;
  /**
   * Y lo del gas, solo por debajo de esta altura sobre el suelo, m; `null` si
   * cuenta a cualquier altura, como en el de pistón.
   */
  readonly gasPorDebajoDeLaAltura: number | null;
  /**
   * Si lo del gas solo cuenta con los flaps fuera de arriba, como en el 747:
   * «any thrust lever is retarded to idle with flaps at 1°, 5°, 10°, or 20°»
   * (NASA, RP-1055, 1980, p. 8). Con los flaps arriba, bajar en crucero con
   * el gas al ralentí no la dispara.
   */
  readonly gasSoloConFlaps: boolean;
  /**
   * Desde qué posición de la palanca de flaps, de 0 a 1, suena siempre con el
   * tren sin trabar, con cualquier gas; `null` si los flaps no la disparan.
   */
  readonly flapsDesde: number | null;
  /**
   * Cómo suena: una bocina, sintetizada como la de pérdida, o una voz de la
   * máquina, `VOZ_DEL_TREN` en `audio/cabina.ts`.
   */
  readonly suena: "bocina" | "voz";
  /**
   * Cuántas veces pita por minuto la bocina; `null` en la voz, y en la bocina
   * seguida, la que suena sin cortes: la «steady horn» del 747 (ver
   * `BOCINA_DE_BOEING` en `audio/tonos-de-aviso.ts`).
   */
  readonly pitidosPorMinuto: number | null;
}

/** Qué la ha disparado: los flaps de aterrizaje, o el gas. */
export type PorQueSuena = "flaps" | "gas";

/**
 * **Cuánto pita la bocina antes de que la instructora la explique**, s: dos
 * pitidos a noventa por minuto. Detrás y no a la vez —la regla de la cabecera
 * de `flight/escalera.ts`—, para que lo primero que se oiga sea el avión y lo
 * segundo, a alguien que no se asusta.
 */
export const DETRAS_DE_LA_BOCINA = 1.4;

/** Lo que mira la bocina del tren. Ver `suenaLaBocinaDelTren`. */
export interface LoQueMiraLaBocina {
  /** Dónde están las patas principales, de 0 dentro a 1 fuera y trabadas. */
  readonly donde: number;
  /** Y la de morro, que puede haberse quedado en su pozo. */
  readonly morro: number;
  /** La palanca de gas, de 0 a 1. */
  readonly gas: number;
  /** La palanca de flaps, de 0 a 1. */
  readonly flaps: number;
  /** Metros sobre el suelo. */
  readonly alto: number;
  readonly enElAire: boolean;
}

/**
 * **Si suena ahora la bocina del tren**, con lo que dice el manual de su tipo.
 *
 * Mira las tres patas y no el tren entero: el interruptor es de cada una, y
 * con la rueda de morro en su pozo el tren no está abajo y trabado aunque la
 * palanca diga lo contrario (POH del Seneca III, VB-1110, p. 7-10b: «The gear
 * is not locked down»).
 *
 * **En el suelo no suena.** Con el tren abajo nunca suena, y el otro caso de
 * su manual —la palanca arriba con el avión en el suelo— no puede darse: con
 * el peso encima la palanca no se mueve (`sePuedeMeter`). Lo que queda es el
 * avión ya posado sobre la panza, y eso lo cuenta la pantalla del percance.
 */
export function suenaLaBocinaDelTren(b: BocinaDelTren | null, m: LoQueMiraLaBocina): boolean {
  return porQueSuenaLaBocina(b, m) !== null;
}

/**
 * Y **por qué suena**, o `null` si no suena: los flaps mandan sobre el gas,
 * porque con ellos suena con cualquier gas. Es lo que la instructora cuenta
 * detrás; ver `explicacionDeLaBocina`.
 */
export function porQueSuenaLaBocina(b: BocinaDelTren | null, m: LoQueMiraLaBocina): PorQueSuena | null {
  if (!b || !m.enElAire) return null;
  if (Math.min(m.donde, m.morro) >= 1) return null;
  if (b.flapsDesde !== null && m.flaps >= b.flapsDesde) return "flaps";
  if (b.gasSoloConFlaps && m.flaps < 0.01) return null;
  const bajo = b.gasPorDebajoDeLaAltura === null || m.alto < b.gasPorDebajoDeLaAltura;
  return bajo && m.gas < b.gasPorDebajoDe ? "gas" : null;
}

/**
 * **Lo que dice la instructora detrás**, según lo que la disparó en ese
 * avión: con poco motor; con poco motor cerca del suelo, en el que solo
 * mira el gas por debajo de una altura; o con los flaps de aterrizaje.
 *
 * **Y lejos de la final, con poco motor, no pide el tren.** La del de pistón
 * pita con poco gas a cualquier altura, también bajando en crucero a una
 * velocidad a la que el tren no se saca. Ahí lo que la calla es un poco de
 * motor, y eso es lo que se dice; el «sacá el tren» queda para cuando se
 * viene a aterrizar (`vieneAAterrizar`, que lo cuenta el juego).
 */
export function explicacionDeLaBocina(
  b: BocinaDelTren,
  porque: PorQueSuena,
  vieneAAterrizar = true,
):
  | "vuelo.bocinaDelTren"
  | "vuelo.bocinaDelTren.lejos"
  | "vuelo.bocinaDelTren.cercaDelSuelo"
  | "vuelo.bocinaDelTren.flaps" {
  if (porque === "flaps") return "vuelo.bocinaDelTren.flaps";
  if (b.gasPorDebajoDeLaAltura !== null) return "vuelo.bocinaDelTren.cercaDelSuelo";
  return vieneAAterrizar ? "vuelo.bocinaDelTren" : "vuelo.bocinaDelTren.lejos";
}

/**
 * **Cada cuánto repite su voz la máquina** mientras dura, s, desde que
 * empezó la anterior. La norma pide un aviso «that functions continuously,
 * or is periodically repeated» (14 CFR 25.729 e 2): no es un recordatorio del
 * juego, es la caja, que no para hasta que el tren traba.
 */
export const REPITE_LA_VOZ_DEL_TREN = 3;

/**
 * Lo último que se avisó del tren, para no repetirlo.
 *
 * `pedido` es lo que estaba pedido el mando cuando se dijo —no dónde estaba el
 * tren, que tarda sus segundos en llegar.
 */
export interface LoDichoDelTren {
  readonly que: "mete" | "saca";
  readonly pedido: boolean;
}

/**
 * Si el aviso del tren se vuelve a decir, o ya está dicho.
 *
 * ## El reloj no es el motivo
 *
 * Antes esto era un tiempo de espera: dicho el aviso, treinta segundos callado
 * y vuelta a empezar. Y como subir hasta la altura de crucero lleva minutos,
 * «metélo, el tren» salía **ocho veces en una misma subida** —medido, de
 * trescientos a novecientos metros— sin que hubiera pasado nada nuevo entre
 * una vez y la siguiente. Contado jugando: «me dice que meta el tren, luego
 * que lo saque, luego que lo vuelva a meter, joder».
 *
 * Un aviso que se repite solo porque ha pasado el rato no informa de nada: la
 * segunda vez ya no dice nada que no dijera la primera, y a la tercera se
 * aprende a no escuchar los avisos — justo lo contrario de lo que están para
 * enseñar.
 *
 * ## Lo que sí lo rearma
 *
 * **Tocar el mando.** Si el tren sigue pedido igual que cuando se avisó, el
 * aviso sigue siendo el mismo y ya está dado; en cuanto se mueve —se mete, se
 * saca— la situación es otra y vuelve a tener sentido decirlo. Así el aviso
 * sale una vez por cada decisión, que es cuando sirve.
 *
 * Y no puede oscilar: el mando tiene dos posiciones y las pone quien juega, no
 * un número que tiembla. La velocidad vertical, que es lo que mira la
 * condición de meterlo, sube y baja del metro por segundo sola en cualquier
 * subida; rearmar con ella sería el mismo fallo con otro nombre.
 */
export function seVuelveADecir(
  dicho: LoDichoDelTren | null,
  que: "mete" | "saca",
  pedido: boolean,
): boolean {
  if (!dicho) return true;
  if (dicho.pedido !== pedido) return true;
  return dicho.que !== que;
}

/**
 * **Cuándo se recuerda meter el tren después de despegar**, y cuántas veces.
 *
 * Contado volando en Guyrami con el JAZ 90: «nada más abandonar la pista:
 * "mételo, el tren frena"; hija mía, dame tiempo de soltar el timón. Me parece
 * muy rápido que me pida que quite el tren; debería avisarlo un poquito
 * después y, si me lo dejo puesto, volver a recordar».
 *
 * Lo de verdad es rápido: «positive rate, gear up» a los pocos segundos de
 * rotar, en cuanto el variómetro dice que se sube. Eso se queda en los
 * peldaños de arriba. En el de abajo, quien vuela todavía tiene las dos manos
 * en la palanca y el gas: se le da margen, y el primer recordatorio llega unos
 * metros más arriba.
 *
 * Y el segundo, **cuando cambia algo** y no cuando pasa un rato: al cruzar los
 * mil pies sobre el suelo —la altura a la que un avión de verdad ya está
 * limpio y acelerando— o al acercarse a la velocidad máxima con el tren fuera,
 * la VLE, que es lo que el tren puesto acaba trayendo. Un reloj rearmaría el
 * aviso cada tantos segundos sin que pasara nada nuevo, y a la tercera se
 * aprende a no escucharlo.
 *
 * Función pura: el juego le da lo que ve y lo que ya se dijo en este
 * despegue, y ella dice si toca decir algo. Tocar el suelo lo rearma todo.
 */
export interface LoQueVeElRecordatorio {
  readonly enElAire: boolean;
  /**
   * **Si es la salida**: el tren no se ha metido todavía desde que se dejó el
   * suelo o desde la última frustrada. Es lo único que hace de esto un
   * recordatorio de despegue. Sin ello, con el tren bajado para aterrizar,
   * bastaba un instante subiendo —al corregir para alinearse con la pista— para
   * oír «metélo, el tren te frena» en plena final, que es enseñar justo lo
   * contrario. Contado en Tenerife Sur con el JAZ 120: «¿cómo que "mételo, el
   * tren te frena"? Estoy entrando ya en línea de pista».
   */
  readonly trasDespegar: boolean;
  /** Subiendo de verdad: más de un metro por segundo. */
  readonly subiendo: boolean;
  /** Metros sobre el suelo. */
  readonly alto: number;
  /** Dónde está el tren, de 0 a 1. */
  readonly donde: number;
  /** Si la palanca está abajo. */
  readonly pedido: boolean;
  /** La velocidad indicada, en nudos, y la VLE de su ficha. */
  readonly nudos: number;
  readonly vleKt: number;
  /** A partir de qué altura sobre el suelo se dice la primera vez, m. */
  readonly primeroA: number;
}

export interface LoRecordado {
  readonly primero: boolean;
  readonly segundo: boolean;
}

export const NADA_RECORDADO: LoRecordado = { primero: false, segundo: false };

/** Los mil pies sobre el suelo del segundo recordatorio, m. */
export const SEGUNDO_RECORDATORIO_A = 1000 * 0.3048;

/** Y la parte de la VLE a la que también se recuerda. */
export const CERCA_DE_LA_VLE = 0.9;

/**
 * **El margen del peldaño de abajo**, m: la primera vez, sesenta metros más
 * arriba de donde lo mete su ficha. Con un reactor subiendo a diez o quince
 * metros por segundo son cuatro o cinco segundos más, que es el tiempo de
 * soltar la palanca y mirar; y siempre por debajo de los mil pies del
 * segundo.
 */
export const MARGEN_DEL_PRIMER_PELDANO = 60;

export function recordarElTren(
  e: LoQueVeElRecordatorio,
  dicho: LoRecordado,
): "primero" | "segundo" | null {
  // Ya no está fuera, o ya se ha pedido meterlo: no hay nada que recordar.
  // Y fuera de la salida, el tren abajo es para aterrizar: tampoco.
  if (!e.trasDespegar || !e.enElAire || !e.pedido || e.donde < 0.99) return null;
  if (!dicho.primero) {
    return e.subiendo && e.alto > e.primeroA ? "primero" : null;
  }
  if (dicho.segundo) return null;
  const cruzaLosMil = e.alto > Math.max(SEGUNDO_RECORDATORIO_A, e.primeroA + 30);
  const cercaDelTope = e.vleKt > 0 && e.nudos > e.vleKt * CERCA_DE_LA_VLE;
  return cruzaLosMil || cercaDelTope ? "segundo" : null;
}
