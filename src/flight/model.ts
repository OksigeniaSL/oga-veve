/**
 * Contrato entre el juego y la física de vuelo.
 *
 * Todo lo que el resto del juego sabe de cómo vuela un avión está en este
 * fichero. Esa frontera es deliberada: permite sustituir la implementación
 * —hoy un FDM propio de coeficientes, mañana JSBSim compilado a
 * WebAssembly— sin tocar el render, la UI ni los controles.
 *
 * Ver docs/adr/0002-modelo-de-vuelo-propio.md para el porqué y para los
 * pasos concretos de la integración de JSBSim.
 *
 * Unidades: SI en todo el módulo. Metros, metros por segundo, newtons,
 * kilogramos, radianes. La conversión a nudos, pies y km/h ocurre solo en
 * la capa de presentación.
 */

import type { Quaternion, Vector3 } from "three";
import type { Aire } from "./atmosphere";
import type { EstadoDelMotor } from "./motores";

/** Posición de los mandos, en intención de piloto, no en deflexión física. */
export interface ControlInputs {
  /** Cabeceo. +1 = tirar de la palanca = morro arriba. */
  elevator: number;
  /**
   * **El compensador de profundidad.** −1 a 1, y se queda donde lo dejes.
   *
   * Contado jugando con el de fuselaje ancho: «cuando uso las teclas de
   * flecha el avión no tiene *stops*: o bajo o subo, pero no me deja marcar
   * pequeños pasos, y eso impide que pueda mantener el avión estable. Si
   * subo velocidad, sube el avión; si bajo, baja. Entiendo que debo tener un
   * mando para decidir si a cualquier velocidad puedo mantener el avión a una
   * altitud fija».
   *
   * Y es exactamente eso: **el mando que falta es el compensador**. El
   * cabeceo es un muelle —se suelta la tecla y el timón vuelve al centro—,
   * así que volar nivelado obligaba a tener la tecla medio pulsada para
   * siempre, que no se puede. El compensador no vuelve: mueve el punto de
   * equilibrio del timón y ahí se queda. Es el volante o la rueda que hay en
   * cualquier cabina del mundo, al lado de la pierna del piloto, y es lo
   * primero que se toca después de nivelar.
   *
   * Se suma al mando: el timón que ve el avión es `elevator + trim`. Así, con
   * el compensador puesto, soltar la palanca deja el avión donde estaba en
   * vez de devolverlo al centro — que es justo lo que se pedía.
   *
   * **El modelo sencillo no lo usa.** En Guyrami el cabeceo no es un timón:
   * es directamente cuánto sube el avión, y el avión ya se sostiene solo. Un
   * compensador allí no compensaría nada. Ver `flight/arcade.ts`.
   */
  trim: number;
  /** Alabeo. +1 = alabear a la derecha. */
  aileron: number;
  /** Guiñada. +1 = pie derecho = morro a la derecha. */
  rudder: number;
  /** Motor, 0 a 1. */
  throttle: number;
  /** Frenos de rueda, 0 a 1. Solo tiene efecto en tierra. */
  brakes: number;
  /**
   * ¿Está el motor en marcha?
   *
   * Antes no existía: el motor estaba siempre encendido y bajar el gas lo
   * dejaba a ralentí para siempre. Con el avión parado en la plataforma eso
   * es justo lo que no debe pasar — y de paso faltaba el sonido que marca el
   * final de un vuelo, que es el de los motores apagándose.
   */
  engineOn: boolean;
  /**
   * Dónde están los flaps: 0 recogidos, 1 abajo del todo.
   *
   * Es **la posición y no la palanca**, como el tren: la palanca va de un
   * golpe a su muesca y los flaps tardan unos segundos en llegar. Lo mueve
   * `Input.update` y lo miran el modelo de vuelo —sustenta y frena según
   * esto—, los relojes, el cuadro y el ala del modelo. La palanca es
   * `palancaDeFlaps` en `flight/input.ts`. Ver `flight/flaps.ts`.
   */
  flaps: number;
  /**
   * Dónde está el tren: 0 dentro, 1 fuera y trabado.
   *
   * Es **la posición y no la orden**, porque un tren tarda diez segundos en
   * salir y ese rato es justo lo que hay que aprender a dejar. Lo mueve
   * `Input.update` y lo miran el modelo de vuelo —le cuesta resistencia—, el
   * cuadro de mandos y las patas del modelo. Ver `flight/tren.ts`.
   *
   * En los aviones que no lo meten vale 1 siempre, que es la verdad: sus patas
   * están al aire.
   */
  tren: number;
  /**
   * Reversa, 0 a 1. Solo en tierra y solo en el avión que la lleva.
   *
   * No existía, y se echó de menos jugando: «cuando tomo tierra no tengo
   * reversa». En un avión de línea es la mitad de la parada — el chorro se
   * desvía hacia delante y frena sin gastar frenos ni neumáticos, que es
   * justamente lo que se cuida en una pista mojada o corta.
   *
   * Va aparte del gas y no como un gas negativo porque en la cabina son dos
   * mandos distintos: el gas se deja al ralentí **y entonces** se levantan los
   * gatillos de la reversa. Hacerlo con un solo número enseñaría un avión que
   * no existe.
   *
   * En los mandos es la palanca. Al modelo de vuelo y al sonido les llega **lo
   * que empuja**, que tarda en abrirse y en subir de vueltas: lo cuenta
   * `flight/reversa.ts` y lo pone `game.ts` en la copia que les da.
   */
  reversa: number;
  /**
   * **Cuánto está abierta la reversa**, de 0 a 1: las compuertas que se mueven
   * y se oyen. Solo en la copia que va al sonido. Sin poner, lo que diga
   * `reversa`.
   */
  reversaAbierta?: number;
  /**
   * **Qué parte de la reversa dan los motores que van**, de 0 a 1: el parado no
   * ruge, y el del ave, lo que le deja su palanca. Solo en la copia que va al
   * sonido. Sin poner, todos.
   */
  reversaDeLosQueVan?: number;
  /** Y qué parte de las piezas se abre, que es lo que golpea. Igual. */
  reversaQueSeAbre?: number;
  /**
   * **Si quien lleva el cabeceo y el alabeo es el piloto automático.**
   *
   * El modelo de vuelo tiene dos ayudas que imitan a quien suelta la palanca
   * —el compensador que sostiene la subida y el nivelado de alas— y las
   * enciende al ver el mando cerca del centro. Con el automático puesto el
   * mando lo mueve él, y en vuelo recto lo lleva precisamente cerca del
   * centro, así que sin esto las dos manos se turnaban a los mandos. Lo pone
   * `conElPilotoAutomatico` en `game.ts`, y solo en la copia que va al
   * modelo. Sin poner, es que vuela una persona.
   */
  automatico?: boolean;
  /**
   * **Si la nivelada de los peldaños de abajo lleva la altura.** Como
   * `automatico`, pero solo para el cabeceo: aparta el compensador que
   * sostiene la subida y deja el nivelado de alas. Ver `Tier.nivelada`.
   */
  sostieneLaAltura?: boolean;
  /**
   * **Si la mano de quien vuela sostiene la inclinación** —la del teclado o la
   * del dedo, que se queda donde se deja—. Como `automatico`, pero para el
   * alabeo y puesto por la mano: aparta el nivelado de alas, que si no la
   * deshacía al soltar la tecla. Ver `flight/mano.ts`.
   */
  manoEnElAlabeo?: boolean;
  /**
   * Y **la trayectoria**: aparta el compensador que sostiene la subida, que
   * nunca sostenía una bajada —«o bajo o subo»—. Ver `flight/mano.ts`.
   */
  manoEnElCabeceo?: boolean;
  /**
   * **Los aerofrenos**, de 0 cerrados a 1 abiertos del todo. Es la posición y
   * no la palanca, como los flaps: los paneles tardan un momento en subir.
   * Solo frenan en el avión que los lleva. Ver `aerofrenos` en la ficha y
   * `alternarAerofrenos` en `flight/input.ts`. Sin poner, cerrados.
   *
   * Es **el tope de vuelo**: los paneles que la palanca saca en el aire, a
   * medias. Los de tierra van aparte, abajo.
   */
  aerofrenos?: number;
  /**
   * **Los frenos de tierra**, de 0 abajo a 1 todos los paneles arriba del
   * todo. Los mismos paneles que los aerofrenos, pero todos y del todo, y lo
   * que hacen es matar la sustentación para que frenen las ruedas. Los saca
   * la palanca armada al tocar, o a mano en tierra. Ver
   * `flight/palanca-de-aerofrenos.ts`. Sin poner, abajo.
   */
  frenosDeTierra?: number;
  /**
   * **La deceleración que pide el autofreno**, m/s², o cero si no frena.
   * `Infinity` es el freno a fondo de MAX. El modelo modula el freno para
   * sostenerla, contando lo que ya frenan el aire y la reversa; el pie, si
   * pisa más, manda. Ver `flight/frenada.ts`.
   */
  autofreno?: number;
  /**
   * **El freno del rotor**, en el helicóptero: la palanca amarilla del techo,
   * puesta o quitada. Sin poner, quitada, que es como empieza un vuelo con
   * los motores en marcha. Es lo que se pide; el freno muerde cuando el rotor
   * baja de las vueltas a las que se puede poner, y eso lo decide el modelo
   * (`frenoDelRotor.hasta` en la ficha). Ver
   * `InputManager.alternarFrenoDelRotor`.
   */
  frenoDelRotor?: boolean;
}

/**
 * Lo que se lleva sacado: la palanca de flaps, de 0 a 1, y el tren, de 0
 * dentro a 1 fuera.
 */
export interface LoSacado {
  readonly flaps: number;
  readonly tren: number;
  /** Los aerofrenos de vuelo, de 0 a 1, en el avión que los lleva. */
  readonly aerofrenos?: number;
}

export function neutralControls(): ControlInputs {
  return {
    elevator: 0,
    trim: 0,
    aileron: 0,
    rudder: 0,
    throttle: 0,
    brakes: 0,
    flaps: 0,
    // Fuera, que es como está un avión en su puesto y como están siempre los
    // que no lo meten. Ver `flight/tren.ts`.
    tren: 1,
    reversa: 0,
    aerofrenos: 0,
    frenosDeTierra: 0,
    autofreno: 0,
    engineOn: true,
  };
}

/**
 * Estado completo de la aeronave.
 *
 * Los vectores están en coordenadas de mundo de three.js (Y hacia arriba,
 * X este, Z sur). Las velocidades angulares están en ejes cuerpo
 * aeronáuticos (x adelante, y derecha, z abajo), que es como se escriben
 * las ecuaciones de Euler y como vienen tabulados los coeficientes.
 */
export interface FlightState {
  position: Vector3;
  velocity: Vector3;
  orientation: Quaternion;
  /** Velocidad de alabeo, rad/s, positiva hacia la derecha. */
  rollRate: number;
  /** Velocidad de cabeceo, rad/s, positiva morro arriba. */
  pitchRate: number;
  /** Velocidad de guiñada, rad/s, positiva morro a la derecha. */
  yawRate: number;

  // ── Derivados, recalculados en cada paso ────────────────────────────
  /**
   * Velocidad respecto al aire, m/s: **la que mide el anemómetro**, de la que
   * sale la indicada de todos los relojes. En un avión es la del aire sin más,
   * que le viene casi siempre de frente —y cuando no, lo que marca el reloj sale
   * además de `anguloDelAire`—; en el helicóptero, que baja en vertical
   * y va de lado, es la que va a lo largo del morro, que es lo que le entra al
   * tubo de pitot. Ver `derivados` en `flight/helicoptero.ts`.
   */
  airspeed: number;
  /**
   * Velocidad respecto al **suelo**, m/s. Solo la horizontal.
   *
   * **No es lo mismo que la de arriba, y por eso está.** Mientras el motor de
   * vuelo no conocía el viento eran el mismo número, y medio juego preguntaba
   * «¿se está moviendo?» mirando el anemómetro. En cuanto el viento entró, un
   * avión **parado** con viento de cara marcaba ya la velocidad del viento: el
   * tope de rodaje le cerraba el gas creyendo que iba deprisa, la máquina de
   * fases no le dejaba pasar de «arrancando» porque no se había parado nunca, y
   * el avión se quedaba clavado en la plataforma. Medido en el barrido: tres
   * escenarios enteros sin llegar al punto de espera en quince minutos.
   *
   * La regla es sencilla y no tiene excepciones: **lo que hace volar es el
   * aire; lo que hace avanzar es el suelo.** Sustentación, resistencia,
   * pérdida y el anemómetro de la cabina van con `airspeed`; rodar, frenar,
   * pararse, atropellar y «¿ya se mueve?» van con ésta.
   */
  groundSpeed: number;
  /** Ángulo de ataque, rad. */
  alpha: number;
  /** Ángulo de derrape, rad. Positivo = viento por la derecha. */
  beta: number;
  /**
   * **De dónde viene el aire, contado desde el morro**, rad: 0 de frente, un
   * cuarto de vuelta de costado y media vuelta por detrás. Es lo que el pitot
   * nota y `airspeed` no dice. Sin él, de frente: el modelo sencillo no tiene
   * viento, y en el helicóptero `airspeed` ya es la del morro. Ver `pitot.ts`.
   */
  anguloDelAire?: number;
  /** Altura sobre el terreno, m. */
  heightAboveGround: number;
  /**
   * Si las ruedas están sobre la pista. Lo pone el juego cada fotograma.
   *
   * Lo usa el modelo sencillo para no dejar despegar desde una plataforma. No
   * es física: es la regla del juego —**los aviones despegan de pistas**—, y
   * ese es exactamente el peldaño en el que hay que enseñarla.
   */
  onRunway: boolean;
  /** Velocidad vertical, m/s. Positiva hacia arriba. */
  verticalSpeed: number;
  /** Factor de carga, en g. */
  loadFactor: number;
  /** Rumbo magnético aproximado, rad, 0 = norte, creciendo al este. */
  heading: number;
  onGround: boolean;
  stalled: boolean;
  /**
   * **Si suena el avisador de pérdida**, que no es lo mismo que estar en
   * pérdida: suena antes, por ángulo de ataque y con los flaps que se lleven.
   * Ver `anguloDeAviso` en `flight/avisos-de-actitud.ts`.
   */
  stallWarning: boolean;
  /**
   * Y a qué ángulo de ataque suena ahora mismo, rad: baja con los flaps. En
   * el modelo sencillo, que no entra en pérdida, no suena nunca. Lo mira el
   * piloto del banco para no tirar hasta ahí.
   */
  stallWarningAlpha: number;
  /** Se pone a true cuando el toque ha sido demasiado violento. */
  crashed: boolean;
  /**
   * Segundos que faltan para llegar al suelo si nada cambia, o Infinity si
   * la trayectoria actual no lleva a ninguna parte peligrosa. Mira por
   * delante siguiendo la velocidad, así que detecta la ladera contra la que
   * se va de frente, no solo el descenso vertical.
   */
  secondsToImpact: number;
  /**
   * Velocidad de descenso del último aterrizaje, m/s, **contra el suelo donde
   * se tocó** y no contra el variómetro: lo que se le acercaba, que es lo que
   * carga el tren (H63, ver `caidaContraElSuelo`). Cero mientras no se haya
   * tocado nunca. De ella cuelgan el veredicto de la toma y el percance.
   */
  touchdownSinkRate: number;
}

export interface InitialConditions {
  position: Vector3;
  /** Rumbo inicial, rad. */
  heading: number;
  /** Velocidad inicial respecto al aire, m/s. 0 para arrancar parado. */
  airspeed: number;
  /**
   * **Y si se le pone volando equilibrado**: con el ángulo de ataque que
   * sostiene su peso a esa velocidad, en vez de con el morro en el horizonte.
   *
   * Lo pide quien cambia de peldaño en el aire: el modelo nuevo nace donde
   * estaba el viejo, y sin esto nacía con el ala sin ángulo —sin
   * sustentación—, se caía un buen trozo y el compensador de quien vuela
   * quedaba sosteniendo otro avión. Ver `cycleTier` en `game.ts` y
   * `timonDeEquilibrio`.
   */
  equilibrado?: boolean;
  /**
   * **Con qué flaps está equilibrado**, si los lleva fuera, de 0 a 1 como
   * `ControlInputs.flaps`. Sin él, limpio. Con los de despegue el ala sostiene
   * el peso con menos ángulo —o con más, si la muesca sube poco la recta—, y
   * el avión puesto «recién despegado» con el ángulo del ala limpia no nacía
   * a un g (nota H29e del ADR 0002).
   */
  flapsDelEquilibrio?: number;
  /**
   * **Por qué trayectoria se le coloca**, rad, en negativo bajando: la senda
   * en la final, cero nivelado. Con `equilibrado`, nace con la velocidad por
   * ella.
   *
   * Y en el modelo completo es además **lo que se le pide a la ayuda de
   * subida**: colocar un avión bajando por la senda es pedir esa bajada, como
   * un toque del compensador, y no un transitorio de los que la ayuda no
   * coge al soltar. Sin esto la ayuda cogía «nivelado» y, con el gas de bajar,
   * el avión frenaba por encima de la senda: el JAZ 20 en la final de Taguató,
   * de 96 a 80 nudos y 59 m por encima en cincuenta segundos (ADR 0002, nota
   * H40c). Ver `trimClimb` en `fdm.ts`. Sin él, nivelado y sin petición.
   */
  trayectoria?: number;
  /**
   * **Y lo que se le pide a la ayuda, si no es la trayectoria**, m/s, o
   * `null` para no pedirle nada y que coja al soltar, como siempre. Lo pone
   * `comoIba` al cambiar de peldaño: lo que se pidió es lo que sostenía la
   * ayuda del modelo viejo, si la había, y no la trayectoria de ese momento,
   * que puede ser un transitorio —el gas quitado, un empujón—.
   */
  subidaPedida?: number | null;
}

/**
 * **El avión como iba, para que el modelo nuevo nazca igual**: lo que pide
 * `cycleTier` en `game.ts` al cambiar de peldaño. Volando, equilibrado con los
 * flaps que lleva y con la ayuda de subida sosteniendo lo que sostenía la del
 * modelo viejo (`pedida`, de `subidaQueSostiene`); en el suelo, donde está.
 *
 * Nacía equilibrado con el ala limpia, llevara los flaps que llevara, y la
 * ayuda nueva cogía al soltar: en una final con la ayuda bajando por la senda,
 * «nivelado», y frenaba por encima de ella (ADR 0002, nota H40c).
 *
 * **Lo pedido no es la trayectoria de ese momento, ni nace por ella.** Se
 * probó así, y en el banco del cambio de peldaño
 * (`verificar-cambio-de-peldano.mjs`) el JAZ 120, en final y con el gas
 * quitado un momento en cada cambio, llevaba la bajada de ese gas quitado de
 * un peldaño al siguiente hasta tocar el suelo: es justo el transitorio que la
 * ayuda no coge al soltar. Así que nace nivelado, como siempre, y sin ayuda en
 * el modelo viejo —Taguató Ruvichá, o el sencillo de Guyrami— no hay nada
 * pedido: la nueva coge al soltar.
 */
export function comoIba(s: Readonly<FlightState>, flaps: number, pedida: number | null = null): InitialConditions {
  const base = { position: s.position.clone(), heading: s.heading, airspeed: s.airspeed };
  if (s.onGround) return { ...base, equilibrado: false };
  return { ...base, equilibrado: true, flapsDelEquilibrio: flaps, subidaPedida: pedida };
}

/**
 * **Las fuerzas que mueven el avión en un paso**, en newtons, y el ángulo y los
 * flaps con los que salieron. Son las mismas que se suman en la traslación del
 * modelo: la sustentación, perpendicular al aire que llega, y la resistencia, a
 * favor de él, en el plano de simetría; el empuje, por el eje del avión, ya sin
 * lo que frenan los motores parados; y el peso, hacia abajo.
 */
export interface Fuerzas {
  sustentacion: number;
  resistencia: number;
  empuje: number;
  peso: number;
  /** El ángulo de ataque del paso, rad: el que separa el aire del eje. */
  alpha: number;
  /** La posición de los flaps de ese paso, de 0 a 1, no la palanca. */
  flaps: number;
  /** El tren de ese paso, de 0 dentro a 1 fuera, y los aerofrenos de vuelo, de 0 a 1. */
  tren: number;
  aerofrenos: number;
  /**
   * **La parte del empuje a fondo que pueden dar los motores en marcha**, de 0
   * a 1: uno con todos, la mitad con uno de dos parado y cero sin motor. Es lo
   * que multiplica `empujeLleno` en el paso, y con ello la curva de potencia
   * dibuja lo que da a fondo **este** avión, no el de la ficha.
   */
  motores: number;
  /**
   * **El par de cabeceo que mueve el morro en ese paso**, N·m, positivo morro
   * arriba: el que integran las ecuaciones de Euler, con todo lo que se le suma.
   */
  cabeceo: number;
  /**
   * Y de él, **lo que pone el timón de profundidad**, con el compensador: el
   * término `cmδ·δ` de la suma, en N·m. Lo demás (`cabeceo` menos esto) es lo
   * que pone el resto del avión: la estabilidad del ala y la cola con su
   * ángulo, lo que frena el giro, el suelo y las ayudas del peldaño.
   */
  cabeceoDelTimon: number;
  /**
   * **El ángulo con el que el ala echa el aire hacia abajo en ese paso**, rad:
   * el inducido, `C_L/(π·A)` con el `C_L` del paso (`anguloInducido` en
   * `efecto-suelo.ts`), por lo que le deja el suelo (`1 − σ`), que con el
   * suelo cerca el aire no puede bajar tanto. El mismo aire que tuerce la
   * sustentación hacia atrás y cuesta la inducida. Lo dibujan las gafas.
   */
  aireQueBaja: number;
}

/** Devuelve la cota del terreno, en metros, para unas coordenadas de mundo. */
export type GroundSampler = (x: number, z: number) => number;

/**
 * Implementá esta interfaz para enchufar otro modelo de vuelo.
 *
 * Una implementación sobre JSBSim-WASM traduciría `ControlInputs` a las
 * propiedades `fcs/*` de JSBSim y reconstruiría `FlightState` desde
 * `position/*`, `velocities/*` y `attitude/*`. El resto del juego no
 * necesitaría ni un cambio.
 */
import type { Superficie } from "../world/superficie";

/** Cómo va un motor con un ave dentro. Ver `ponerMotorTocado`. */
export interface MotorTocado {
  readonly motor: number;
  /** Lo que da, sin lo que le quita el petardeo, como gas de 0 a 1. */
  readonly da: number;
  /** Y de eso, lo que da por la reversa, que no pasa de su palanca. */
  readonly enReversa: number;
  /** Lo que le queda de empuje y de vueltas mientras petardea, de 0 a 1. */
  readonly empuje: number;
  readonly vueltas: number;
  /** Cuántos estallidos lleva. */
  readonly estallidos: number;
}

export interface FlightModel {
  readonly state: Readonly<FlightState>;
  /**
   * Dice si las ruedas están sobre la pista. Lo llama el juego cada fotograma.
   *
   * Va como método y no como campo escribible porque `state` es de solo
   * lectura a propósito: el estado lo produce el modelo y lo consume todo lo
   * demás. Esto es lo único que va en sentido contrario, y por eso se ve.
   */
  setOnRunway(enPista: boolean): void;
  /**
   * El empuje que están dando los motores ahora mismo, en newtons.
   *
   * Lo pregunta el combustible, y tiene que preguntarlo **al modelo** y no
   * calcularlo por su cuenta: el empuje de un motor cae con la altura y con
   * la velocidad, y eso es justo lo que hace que volar alto salga a cuenta.
   * Repetir esa cuenta fuera sería tener dos, y el día que una cambiara, el
   * indicador de combustible empezaría a mentir sin que nadie se enterara.
   *
   * Ver `flight/combustible.ts`.
   */
  empujeAhora(): number;
  /**
   * **Lo que da el motor ahora**, como el gas que lo daría en un motor sin
   * inercia, de 0 a 1. No es el gas: un reactor tarda segundos en dar lo que
   * pide la palanca. Lo oyen el sonido y las agujas, que siguen al motor y no
   * a la palanca. Solo lo tiene el modelo de coeficientes; en el sencillo el
   * gas es una palanca de velocidad. Ver `respuesta-del-motor.ts`.
   */
  gasDelMotor?(): number;
  /**
   * **Lo que da aquí esa parte del empuje de despegue**, de 0 a 1, en newtons.
   * Solo lo tiene el modelo cuyo gas es una palanca de velocidad: en él, el gas
   * no dice lo que dan los motores, y quien lo sabe por otro lado —la tripulación
   * de un vuelo largo, ver `empujeQueSeQuema` en `vuelo-de-linea.ts`— pregunta
   * aquí para no repetir la cuenta de la altura. En el modelo completo el empuje
   * ya es de verdad, y con `empujeAhora` basta.
   */
  empujeCon?(fraccion: number): number;
  /**
   * **Las fuerzas del último paso, tal cual las sumó el modelo**: lo que leen
   * las gafas de física (#40). Solo las tiene el modelo que las calcula; el
   * sencillo persigue una velocidad y no tiene fuerzas que enseñar, y dibujarle
   * unas sería inventarlas. Ver `flight/gafas-de-fisica.ts`.
   */
  fuerzas?(): Readonly<Fuerzas>;
  /**
   * **El timón que está sosteniendo el avión ahora mismo**, en unidades de
   * mando: el de quien vuela más el compensador, y más lo que empuje la ayuda
   * que sostiene la subida en los peldaños que la llevan, contado como el
   * timón que haría lo mismo.
   *
   * Lo pregunta el piloto automático al engancharse, para coger el avión
   * **como está**. Tomaba el mando y el compensador, y en los peldaños con
   * ayudas eso no es todo lo que lo sostiene: al engancharse, la ayuda se
   * aparta —ver `ControlInputs.automatico`— y lo que ella empujaba
   * desaparecía de golpe. El JAZ 120, enganchado subiendo en el peldaño de
   * todas las ayudas, pasaba de 1,6 g a cero en un par de segundos.
   *
   * El modelo sencillo no tiene timón que contar: devuelve cero, y allí no hay
   * piloto automático.
   *
   * Va **promediado en dos segundos**, para no coger la cresta de un cabeceo.
   * Por eso no es el que coge el automático al engancharse: ver `timonDelPaso`.
   */
  timonAhora(): number;
  /**
   * **El timón con el que voló el último paso**, sin promediar, en unidades de
   * mando: lo mismo que cuenta `timonAhora` —quien vuela, el compensador y lo
   * que empuja la ayuda—, pero el de ese paso. Es **donde está la superficie**.
   *
   * Es el que coge el automático al engancharse (H57b). Con el promedio, quien
   * acababa de tirar para frenar y soltaba para engancharlo le daba un timón
   * que el avión ya no llevaba: el morro arrancaba con él y el embrague de H57
   * lo paraba, pero el salto del primer fotograma quedaba. Un servo de verdad
   * se embraga donde está el timón —«engagement … may not cause a transient
   * response … any greater than a minor transient», 14 CFR 25.1329(c)— y el
   * automático arranca dando ése: ver `Estado.timon` en
   * `piloto-automatico.ts`.
   *
   * Cero en los modelos que no tienen timón, como `timonAhora`.
   */
  timonDelPaso(): number;
  /**
   * **El timón que sostiene el avión nivelado a la velocidad de ahora**, en
   * unidades de mando: lo que hay que dejar puesto en el compensador para que
   * vuele solo. Solo lo sabe el modelo de coeficientes; el sencillo no tiene
   * timón que contar. Ver `InitialConditions.equilibrado`.
   *
   * Con los flaps que se digan, de 0 a 1 como `ControlInputs.flaps`; sin
   * ellos, limpio. Los pide la final configurada, que se coloca con los de
   * aterrizar (`reiniciarEnFinal` en `game.ts`).
   */
  timonDeEquilibrio?(flaps?: number): number;
  /**
   * **Lo que sostiene ahora la ayuda de subida**, m/s, o `null` si no sostiene
   * nada: sin la ayuda en el peldaño, con el mando en la mano o en el suelo.
   * Lo lleva `comoIba` al modelo nuevo al cambiar de peldaño. Solo el modelo
   * de coeficientes la tiene.
   */
  subidaQueSostiene?(): number | null;
  /**
   * **El ángulo de ataque al que el ala no sostiene nada**, con los flaps del
   * último paso, rad: negativo, y más cuanto más flap. Lo pide el piloto
   * automático para saber cuánto morro pide el ala inclinada —ver
   * `porElViraje` en `piloto-automatico.ts`—. Solo lo sabe el modelo de
   * coeficientes; el sencillo sube con la palanca y no tiene ala que inclinar.
   */
  anguloSinSustentacion?(): number;
  /**
   * **La palanca que pide el picado del suelo**, `−ΔCm/cmδ`, del último paso:
   * lo que hay que sumar en el colchón para sostener el morro. Solo lo sabe el
   * modelo de coeficientes. Ver `momentoDelSuelo` en `efecto-suelo.ts`.
   */
  palancaDelSuelo?(): number;
  /**
   * **Qué palanca da este ritmo de subida**, en el modelo en el que la palanca
   * es cuánto se sube: el sencillo. Ver `mandoParaSubir` en `arcade.ts`.
   */
  mandoParaSubir?(ritmo: number): number;
  /**
   * **Qué alerón dibuja esta inclinación**, rad, en el modelo en el que el
   * alerón es la inclinación que se ve: el sencillo. Sin acotar: más de uno es
   * que no llega. Ver `mandoParaInclinar` en `arcade.ts`.
   */
  mandoParaInclinar?(alabeo: number): number;
  /**
   * Rompe el avión. Lo llama el juego cuando se ha metido en un edificio.
   *
   * Va aquí y por el mismo motivo que `setOnRunway`: `state` es de solo
   * lectura a propósito —lo produce el modelo y lo consume todo lo demás—, y
   * chocar contra un bulto es de las poquísimas cosas que van en sentido
   * contrario. El modelo no sabe nada de la ciudad y no tiene por qué: el
   * mundo lo construye el juego. Ver `world/obstaculos.ts`.
   *
   * El modelo sencillo puede ignorarlo, y lo ignora: en ese peldaño no se
   * puede perder, y quien lo llama ya lo sabe.
   */
  romper(): void;
  /**
   * El viento que sopla aquí: a dónde va, en m/s y en ejes del mundo.
   *
   * **Y hacía falta porque el viento existía en todas partes menos donde
   * importa.** El panel del tiempo lo enseña, la manga lo señala, el aeródromo
   * elige cabecera con él y el METAR lo trae de verdad — y el avión no se
   * enteraba: `integrate` calculaba la velocidad respecto al aire con la
   * velocidad inercial, con un comentario que decía literalmente «sin viento
   * todavía». O sea que despegar con quince nudos de cola y con quince de cara
   * era exactamente lo mismo, y el juego enseña justo lo contrario.
   *
   * Va como método y por el mismo motivo que `setOnRunway`: `state` es de solo
   * lectura a propósito, y esto es de las poquísimas cosas que van en sentido
   * contrario.
   *
   * El modelo sencillo puede ignorarlo, y lo ignora: en ese peldaño el gas
   * **es** la velocidad y meter viento ahí sería enseñar una cuenta que ese
   * modelo no hace.
   */
  ponerViento(x: number, z: number): void;
  /**
   * **El aire del día**: la temperatura y la presión del parte donde está el
   * avión, que mueven la densidad y con ella la sustentación, la resistencia,
   * el empuje, la indicada y el Mach. Lo pone el juego con el mismo reparto
   * entre campos que el viento. Ver `atmosphere.ts` y `tiempoEntreCampos`.
   *
   * El modelo sencillo lo guarda para lo que pregunta el juego —el empuje del
   * combustible, el tope de velocidad—, pero no le cambia la física: allí el
   * gas es la velocidad, como con el viento.
   */
  ponerAire(aire: Aire): void;
  /** Y el aire que tiene puesto, para que los relojes digan lo mismo que él. */
  aireDelDia(): Aire;
  /**
   * **Lo que pesa el avión ahora**, kg: su masa sin combustible más lo que
   * queda en los depósitos. Lo pone el juego cada fotograma desde el
   * combustible —ver `masaConCombustible`—, y sin ponerlo el modelo vuela con
   * la masa de la ficha.
   *
   * Existe porque la masa era la de la ficha y no bajaba al quemar (#91): un
   * vuelo largo tiene que salir más pesado, correr más pista y aterrizar más
   * ligero, «como se hace en el mundo real», que es lo que pidió Enrique.
   * Opcional para los modelos de prueba, que no lo necesitan.
   *
   * **Y cuánto de eso es combustible**, kg, si se sabe: el modelo de
   * coeficientes mueve con él las inercias, el combustible desde las alas y la
   * carga desde el fuselaje (ADR 0019, enmienda H118). El sencillo y el
   * helicóptero no lo miran.
   */
  ponerMasa?(kg: number, combustible?: number): void;
  /** Y la que tiene puesta, kg. */
  masaAhora?(): number;
  /**
   * **Dónde va el centro de gravedad**, m por detrás del de su modelo —el de
   * la carga de su ficha—: lo pone el juego desde la hoja de carga, y sin
   * ponerlo vuela con el de siempre. Solo lo mira el modelo de coeficientes:
   * el sencillo no tiene par de cabeceo que mover. Ver `flight/centrado.ts`.
   */
  ponerCentrado?(dx: number): void;
  /** Y el que tiene puesto, m: el banco mira con él la carga que se suelta. */
  centradoAhora?(): number;
  /**
   * **Lo que va en las ruedas**, de 0 a 1: el peso menos lo que sostiene el
   * aire. Solo lo sabe el modelo de coeficientes; el banco mide la frenada
   * contra eso. Ver `pesoEnLasRuedas` en `fdm.ts`.
   */
  pesoEnLasRuedas?(): number;
  /**
   * **Si la rueda de morro no ha salido**: el ejercicio del tren de morro
   * (#90). Solo lo hace el modelo de coeficientes, y solo con el avión que
   * lleva `morroSinRueda`. Ver el ADR 0014, enmienda H70.
   */
  ponerSinRuedaDeMorro?(sin: boolean): void;
  /** Cómo llegó el morro a la pista sin su rueda, o `null`. Lo lee el banco. */
  readonly morroPosado?: { readonly velocidad: number; readonly bajada: number } | null;
  /** Si la panza del morro va ahora sobre la pista. */
  readonly morroEnLaPista?: boolean;
  /**
   * **De qué lado va una rueda principal reventada**: el ejercicio del
   * reventón (#90). −1 la izquierda, 1 la derecha y 0 ninguna. Solo lo hace el
   * modelo de coeficientes, y solo con el avión que lleva `ruedasPrincipales`.
   * Ver el ADR 0014, enmienda H74.
   */
  ponerNeumaticoReventado?(lado: -1 | 0 | 1): void;
  /** Y el que tiene puesto. */
  readonly neumaticoReventado?: -1 | 0 | 1;
  /**
   * **Un motor con un ave dentro**: el ejercicio del ave (#90). Cuál, hasta
   * dónde le deja ir su palanca, de 0 a 1, y desde qué empuje petardea; `null`,
   * ninguno. Solo lo hace el modelo de coeficientes, y solo con más de un motor.
   * Ver `ave-en-el-motor.ts` y el ADR 0014, enmienda H77.
   */
  ponerMotorTocado?(m: { readonly motor: number; readonly tope: number; readonly umbral: number } | null): void;
  /** Y cómo va ese motor ahora. */
  readonly motorTocado?: MotorTocado | null;
  /**
   * La ráfaga de este instante, en m/s y en ejes del mundo.
   *
   * Va aparte del viento del parte porque son dos cosas distintas: el viento es
   * el dato del día y se mide en el aeropuerto; la ráfaga cambia cada segundo y
   * es lo que hace que volar se sienta. Ver `flight/turbulencia.ts`.
   */
  ponerRacha?(x: number, y: number, z: number, alabeo?: number): void;
  /** Nombre legible de la implementación, para la pantalla de créditos. */
  readonly implementationName: string;
  reset(initial: InitialConditions): void;
  /** Avanza la simulación `dt` segundos. */
  step(dt: number, controls: ControlInputs): void;
  /**
   * Qué gas hace falta, volando, para sostener esta velocidad.
   *
   * Lo pregunta quien coloca el avión en el aire —la lección de aterrizar
   * empieza en final— y lo contesta cada modelo a su manera, porque la
   * relación entre el mando y la velocidad **es** el modelo. Antes había un
   * número fijo del cuarenta y cinco por ciento que valía para uno de los dos
   * y dejaba al otro a media velocidad.
   *
   * `sacado` es lo que se lleva fuera; sin él, lo del último paso. En el
   * modelo sencillo cambia la cuenta —con tren y flaps hace falta más gas—, y
   * quien coloca el avión configurado se lo dice antes del primer paso.
   *
   * `pendiente` es la de la trayectoria, rad, negativa bajando; sin ella,
   * nivelado. En el modelo completo el gas sale de las fuerzas —ver
   * `gasPara` en `fdm.ts`—, y por la senda de una final el peso empuja y
   * hace falta menos. En el sencillo el gas es la velocidad y no la mira.
   */
  gasPara(velocidad: number, sacado?: LoSacado, pendiente?: number): number;
  /**
   * **Lo más rápido que va a fondo con eso sacado**, m/s verdaderos: en el
   * modelo sencillo, que es donde el gas es la velocidad. Lo mira la marca de
   * velocidad para no pedir lo que no se alcanza. Ver `puntaConLoSacado` en
   * `arcade.ts`.
   */
  puntaConLoSacado?(sacado?: LoSacado): number;
  /**
   * **El gas que ni sube ni baja con eso sacado**, en el modelo sencillo. Ver
   * `gasQueNiSubeNiBaja` en `arcade.ts` y la marca del motor.
   */
  gasQueNiSubeNiBaja?(sacado?: LoSacado): number;
  /**
   * Y qué gas hace falta **rodando**, que no es lo mismo ni de lejos.
   *
   * `gasPara` está calibrado para volar: su abanico va de la mínima de vuelo
   * al crucero, así que preguntarle por la velocidad de rodaje devuelve cero
   * —o sea, «pará»—. Se preguntó y el avión se quedó clavado en el puesto: el
   * tope de rodaje le pedía el gas de nueve metros por segundo y el modelo
   * contestaba que para volar a nueve hace falta un gas negativo.
   *
   * En tierra la pregunta es otra —cuánto empuje sostiene esta velocidad de
   * rodaje— y cada modelo la contesta a su manera, igual que la de arriba.
   *
   * **Y con `desde`, cuánto hace falta para llegar a ella** yendo ahora a
   * esa otra velocidad, sin tirones. Rodando, el gas que sostiene nueve metros
   * por segundo apenas mueve un avión parado —lo que frena en el suelo es casi
   * lo mismo a cualquier velocidad—, así que quien conduce por quien juega
   * pide algo más mientras falta y lo va soltando al llegar. Sin `desde`, el
   * de sostenerla.
   */
  gasParaRodar(velocidad: number, desde?: number): number;
  /**
   * A qué velocidad se entra en final, en metros por segundo.
   *
   * También la contesta el modelo, y por lo mismo que `gasPara`: **cada modelo
   * tiene su propio abanico de velocidades**. La lección de aterrizar arrancaba
   * a vez y media la velocidad de aproximación, que en el modelo de
   * coeficientes se sostiene bien y en el sencillo **no existe**: ahí el avión
   * no pasa de dos tercios de su crucero, así que arrancaba con el gas pinzado
   * al cien por cien, frenaba solo cuarenta y cuatro kilómetros por hora sin
   * que nadie tocara nada, y encima subía. Medido.
   *
   * Un número que uno de los dos modelos no puede sostener no es una velocidad
   * de entrada: es una postura inicial que se deshace sola.
   */
  velocidadDeEntradaEnFinal(vref: number): number;
  /**
   * Lo más rápido que sabe volar este modelo, en metros por segundo.
   *
   * Hace falta para juzgar una toma. «Puedo aterrizar a la velocidad que me dé
   * la gana», y era literal: el umbral de toma rápida era vez y cuarto la
   * velocidad de aproximación —cuarenta y un metros por segundo— y el modelo
   * sencillo **no pasa de treinta y siete**. O sea que en el peldaño de los
   * pequeños la toma rápida no existía: se podía llegar a tope de gas y con la
   * palanca a fondo y el juego decía «suave».
   *
   * Un listón que el mundo no puede alcanzar no es un listón.
   */
  velocidadMaxima(): number;
  /**
   * **El tope de verdad: Vmo o Mmo, el que mande a esta altura.**
   *
   * Distinto de `velocidadMaxima`, que es «a esto ya se le llama rápido». Éste
   * es el que rompe el avión, y **cambia con la altura**: abajo lo pone la
   * estructura y arriba el aire. Ver `flight/limites.ts`.
   */
  limiteDeVelocidad(): number;
  /** Cuál de los dos manda aquí, para poder decirlo con un dibujo. */
  quienLimita(): "estructura" | "aire";

  /**
   * A qué régimen de descenso al tocar deja de ser un aterrizaje, m/s.
   *
   * Existe porque el juego llegó a tener **dos** límites para lo mismo: el
   * modelo rompía el avión a partir de seis metros por segundo —hasta veinte
   * con las ayudas puestas— y la pantalla de percance salía a partir de
   * cuatro, escrito aparte. Resultado: una toma firme dejaba el avión entero,
   * volando tan tranquilo, y encima salía el dibujo de la avioneta con la
   * hélice torcida. «Aterricé bien otra vez y me vuelve a decir que estrellé
   * la avioneta.»
   *
   * El límite es uno y lo dice quien simula el avión, que es el único que sabe
   * cuánto aguanta el tren con las ayudas de este peldaño puestas.
   */
  limiteDeCaida(): number;

  /**
   * **Y a qué régimen de descenso al tocar es un aterrizaje duro**, m/s: el
   * que no rompe nada pero ya no es una toma buena. Lo dice el modelo por lo
   * mismo que `limiteDeCaida`: en el que lleva recogida de verdad es el de un
   * tren certificado, y en el de los pequeños, que no la lleva, sería castigar
   * su toma corriente. Ver `Aterrizaje` en `aterrizaje.ts`.
   */
  limiteDeDuro(): number;

  /**
   * De qué está hecho el suelo que hay debajo ahora mismo.
   *
   * Lo dice el juego en cada fotograma, porque el que sabe de aeródromos es
   * él. El modelo solo lo usa para lo que le toca: **rodar por hierba cuesta
   * más que rodar por asfalto**, y por eso una pista de hierba pide más
   * carrera de despegue. Ver `world/superficie.ts`.
   */
  ponerSuperficie(superficie: Superficie): void;
  /**
   * **Si la pista está mojada**: llueve o acaba de llover. La rueda agarra
   * menos, y menos cuanto más deprisa se va —ver `coeficienteDeFrenado` en
   * `flight/frenada.ts`—. Lo dice el juego con el tiempo que hace.
   */
  ponerPistaMojada?(mojada: boolean): void;

  /**
   * **Los motores uno a uno**: cómo está cada uno, pararlo y asegurarlo.
   *
   * Opcionales porque solo el modelo de coeficientes los lleva: el sencillo
   * de Guyrami no tiene pares ni guiñada que sujetar, y en ese peldaño no hay
   * averías que practicar. Ver `flight/motores.ts` y `flight/ejercicios.ts`.
   */
  motoresAhora?(): readonly EstadoDelMotor[];
  pararMotor?(i: number): void;
  asegurarMotor?(i: number): void;
}
