/**
 * **Las velocidades de un despegue con un motor de menos**: Vmc, V1, Vr y V2,
 * sacadas del mismo avión que vuela.
 *
 * Cada una es una respuesta a una pregunta, y así se enseñan:
 *
 * - **Vmc**, *velocidad mínima de control*: por debajo, con un motor parado y
 *   el otro a tope, el timón ya no puede sujetar el morro. Sale del timón de
 *   la ficha contra el par de los motores —ver `flight/motores.ts`—, igual en
 *   el suelo que en el aire, porque el timón es el mismo.
 * - **V1**, *la decisión*: la más rápida desde la que todavía cabe parar en
 *   lo que queda de pista. Antes de ella, si algo falla, se para; pasada, se
 *   vuela. **No es una velocidad: es el momento en que la decisión ya está
 *   tomada.** Y depende de la pista, del aire y del avión: por eso se calcula.
 * - **Vr**, *rotar*: la de la ficha. Es a la que el timón de profundidad
 *   levanta el morro, y no cambia con la pista.
 * - **V2**, *la de subir con un motor menos*: la que se sostiene después de
 *   despegar con uno parado, con margen sobre la pérdida y sobre la Vmc.
 *
 * Las reglas son las de certificación —la CS-25 de EASA y la parte 25 de la
 * FAA, que dicen lo mismo—, con el avión de este juego dentro:
 *
 * - V1 no puede ser menor que la Vmc en tierra (25.107 a): si fallara un motor
 *   antes, no se podría seguir recto para parar.
 * - Vr no menor que V1, y V2 no menor que Vr.
 * - V2 no menor que 1,13 veces la pérdida con los flaps de despegue ni que 1,1
 *   veces la Vmc (25.107 b y c). La pérdida de un modelo como éste es la de
 *   un g, la de referencia de la norma nueva; la vieja decía 1,2 veces la
 *   mínima de la maniobra, que es un 6 % más lenta, y da lo mismo. Ver
 *   `V2_SOBRE_LA_PERDIDA`. Y donde el tipo publica su V2, la suya.
 *
 * El bimotor de pistón no se certifica así —es de otra norma, la parte 23, y
 * no tiene V2—. Lo que se vuela en él con un motor es la **línea azul**, la
 * Vyse: la velocidad a la que sube más con uno solo. Se calcula igual, de la
 * polar y del empuje. Ver `conUnMotor`.
 *
 * Todas salen **indicadas**, en m/s, que es como se leen en el anemómetro y
 * como vienen en una ficha. Con menos aire —calor, altura— las cuentas se
 * hacen en verdadera y se devuelven indicadas: V1 y la carrera cambian, la Vr
 * y la V2 no.
 */

import { masaDe, vrefDelDia, type AircraftConfig } from "./aircraft";
import { SEA_LEVEL_DENSITY, GRAVITY } from "./atmosphere";
import { empujeLleno } from "./fdm";
import {
  areaDelMotor,
  llevaBandera,
  motorCritico,
  parDeLosMotores,
  resistenciaDelTimon,
  type EstadoDelMotor,
} from "./motores";
import { resistenciaDelTren } from "./tren";
import {
  anguloDePerdida,
  flapsDeDespegue,
  fraccionDeLosFlaps,
  muescaDeAterrizaje,
  muescasDeLaPalanca,
  resistenciaDeLosFlaps,
  sustentacionDeLosFlaps,
} from "./flaps";
import { deceleracionRodando, loQueTiraLaCuesta } from "./frenada";
import { MARGEN_DEL_AVISADOR } from "./avisos-de-actitud";
import { ROZAMIENTO } from "../world/superficie";

/**
 * **Lo que tarda en decidirse y empezar a parar**, s.
 *
 * Dos segundos a V1, que es lo que da la norma para el reconocimiento y los
 * primeros gestos (CS-25.109: la distancia de «dos segundos a V1»). En ellos
 * el avión sigue corriendo, y eso son ciento cincuenta metros en un reactor.
 */
export const DECIDIR = 2;

/*
 * La palanca de flaps con la que despega cada avión, la de su primera muesca,
 * es `flapsDeDespegue` en `flaps.ts`: un tercio en la palanca de cuatro y la
 * mitad en la del 1900D. Era una constante, un tercio para todos.
 */

/**
 * **La Vr de un avión de transporte, sobre su pérdida con los flaps de
 * despegue**: 1,1.
 *
 * Es la regla de la que sale: el avión tiene que irse del suelo, con todos los
 * motores, a no menos de 1,1 veces su velocidad mínima de despegue (CS
 * 25.107 e 1 iv y 14 CFR 25.107 e 1 iv), y esa velocidad mínima, la VMU, es la
 * pérdida con los flaps de despegue y la cola a punto de tocar. En un modelo
 * sin efecto suelo como éste, las dos son la misma, y se rota a la vez que se
 * llega a ella.
 *
 * Las Vr de la flota estaban escritas a mano, y las de los tres reactores eran
 * las de su peso máximo al despegar puestas en una ficha más ligera: por encima
 * de su propia V2. Con esta regla, la del 747-100 sale en 145 nudos a 255.826
 * kg, que es lo que dicen a la vez su V2 publicada —169 nudos a su peso máximo,
 * 147 a éste— y la pista que pide Boeing a este peso. Ver `aircraft.ts` y el
 * ADR 0027. La comprueba `despegue-y-toma-del-manual.test.ts`.
 *
 * **Es la regla para el que no publica la suya.** El 787-9 lleva la Vr de su
 * tipo, 172 nudos a 253.400 kg con los flaps a cinco (AAIB, *Bulletin*
 * 11/2020), que a su peso son 150 donde esta regla daba 138: con la primera
 * muesca de flaps de este modelo, que sustenta poco, 1,1 veces esa pérdida le
 * pedía para irse del suelo más actitud de la que deja su cola. En el 747 la
 * regla y su tipo dicen lo mismo: 164 nudos con flaps a diez y 708.002 lb
 * (NTSB, AAR-72-17), 146 a su peso, y la regla, 145. Enmienda H10b del ADR
 * 0027.
 */
export const VR_SOBRE_LA_PERDIDA = 1.1;

/**
 * **La V2 más baja que deja la norma, sobre la pérdida con los flaps de
 * despegue**: 1,13.
 *
 * Es la V2MIN de un reactor sin soplado de flaps, tenga los motores que
 * tenga, y de un bimotor o trimotor de hélice (CS 25.107 b 1 y 14 CFR 25.107
 * b 1), sobre la pérdida de referencia, la de un g, que es la que
 * calcula `perdidaCon`: el ala a su ángulo de pérdida sosteniendo el peso.
 * La norma de antes de 2002 decía 1,2 veces la pérdida mínima de la maniobra,
 * y la FAA bajó los factores un 6 % al cambiar de referencia porque «the 1-g
 * stall speed for these airplanes is approximately 6 percent higher than the
 * minimum speed obtained in the stalling maneuver» (enmienda 25-108, 67 FR
 * 70812, 2002). Así que sobre la pérdida de un modelo son 1,13 se certificara
 * el tipo con una norma o con otra; se usaba 1,2, que sobre la de un g es un
 * 6 % de más.
 *
 * **Es el suelo, y la del manual suele ir por encima**: el fabricante la elige
 * para subir con un motor parado con la pendiente que pide la norma. Por eso
 * el que publica la suya la lleva en su ficha (`takeoffSafetySpeed`).
 * Enmienda H10e del ADR 0027.
 */
export const V2_SOBRE_LA_PERDIDA = 1.13;

/** **Y sobre la Vmc**: 1,1 (CS 25.107 b 2). */
export const V2_SOBRE_LA_VMC = 1.1;

const GRADO = Math.PI / 180;

/**
 * **Lo que la norma pide poder virar sin que suene el avisador de pérdida**,
 * rad: la tabla de la 14 CFR 25.143(h), en un viraje coordinado.
 *
 * Se añadió con la enmienda 25-108, la de la pérdida de un g, porque los
 * factores sobre esa pérdida —el 1,13 de la V2, el 1,23 de la Vref— podían no
 * bastar para maniobrar: la norma pide «a minimum bank angle capability in a
 * coordinated turn without encountering stall warning» (FAA, AC 25-7D, 2018,
 * 5.1.1). Y la V2 y la Vref no pueden bajar de la velocidad que la da (14 CFR
 * 25.107 c 3 y 25.125 b 2 ii C). Boeing lo escribe en su manual de
 * entrenamiento: «V2 is the minimum takeoff safety speed and provides at
 * least 30° bank capability (15° + 15° overshoot) for all takeoff flaps» (*737
 * Flight Crew Training Manual*, 2008, «Reference Bugs», p. 1.20).
 */
export const ALABEO_SIN_AVISO = {
  /** A la V2, con los flaps de despegue y un motor parado. */
  v2: 30 * GRADO,
  /** A la V2 y su incremento, la de subida inicial con todos los motores. */
  subidaConTodos: 40 * GRADO,
  /** En ruta, a la VFTO, con los flaps recogidos. */
  enRuta: 40 * GRADO,
  /** A la Vref, con los de aterrizar. */
  vref: 40 * GRADO,
} as const;

/**
 * **La velocidad a la que un viraje coordinado y nivelado de `alabeo` lleva
 * el ala justo al avisador**, con estos flaps, indicada, m/s.
 *
 * Nivelado a ese alabeo, el ala sostiene `1/cos φ` veces el peso, y el
 * avisador suena cuando da lo que daría volando recto a `MARGEN_DEL_AVISADOR`
 * veces la pérdida (`anguloDeAviso`): así que suena a esa velocidad por la
 * raíz de la carga. Por debajo, ese viraje lo hace sonar.
 */
export function avisaVirandoA(a: AircraftConfig, flaps: number, alabeo: number): number {
  return (perdidaCon(a, flaps) * MARGEN_DEL_AVISADOR) / Math.sqrt(Math.cos(alabeo));
}

/** Todo lo que dice este fichero de un despegue, en m/s indicados. */
export interface VelocidadesDeDespegue {
  /**
   * V1, o `null` si esta pista no deja ninguna: la parada desde la Vmc ya no
   * cabe. Un avión así no debería despegar de aquí con este aire.
   */
  readonly v1: number | null;
  readonly vr: number;
  /**
   * V2, o la Vyse en el bimotor de pistón. Ver `conUnMotor`. `null` en un
   * monomotor: no tiene un motor de sobra con el que seguir, y su manual no da
   * ni la una ni la otra. Salía la «línea azul» de un avión sin motor, que es
   * su velocidad de menor caída: 49 nudos en el 172, pegada a su pérdida.
   */
  readonly v2: number | null;
  /** Vmc, o `null` en un monomotor. */
  readonly vmc: number | null;
  /** Hasta dónde podría llegar V1 en esta pista: la parada justa. */
  readonly v1Maxima: number;
}

/** El alargamiento, que va en todas las cuentas de la resistencia inducida. */
function alargamiento(a: AircraftConfig): number {
  return (a.wingSpan * a.wingSpan) / a.wingArea;
}

/**
 * **La Vmc**, indicada, m/s. `null` en un monomotor.
 *
 * El timón a fondo contra el par del motor crítico parado y los demás a tope:
 * `q·S·b·Cnδr = (T + D)·y`, con `T` lo que da cada motor a esa velocidad, `D`
 * lo que frena el parado y `y` su distancia al eje. El timón crece con la
 * presión dinámica y el empuje casi no cambia, así que por debajo de un punto
 * ya no llega: ése es el número.
 *
 * El motor parado, como lo pide la norma para la Vmc en vuelo: en molinete, o
 * en bandera si el avión la pone solo. Y sin el alabeo de cinco grados hacia
 * el motor bueno que la norma deja usar: aquí el derrape es cero, que es lo
 * que ese alabeo consigue, así que la cuenta ya es la de ese caso.
 */
export function vmc(
  a: AircraftConfig,
  densidad: number = SEA_LEVEL_DENSITY,
): number | null {
  const k = motorCritico(a);
  if (k < 0) return null;
  const brazo = Math.abs(a.motoresA[k]!);
  const n = a.motoresA.length;
  const area = areaDelMotor(
    a,
    a.motorParado.autoBandera && llevaBandera(a) ? "bandera" : "molinete",
  );
  const sobra = (v: number): number => {
    const q = 0.5 * densidad * v * v;
    const timon = q * a.wingArea * a.wingSpan * a.aero.cnRudder;
    const tuerce = brazo * (empujeLleno(a, densidad, v) / n + q * area);
    return timon - tuerce;
  };
  let lento = 0.5;
  let rapido = 400;
  if (sobra(rapido) < 0) return Infinity;
  for (let i = 0; i < 60; i++) {
    const medio = (lento + rapido) / 2;
    if (sobra(medio) >= 0) rapido = medio;
    else lento = medio;
  }
  return rapido * Math.sqrt(densidad / SEA_LEVEL_DENSITY);
}

/**
 * La resistencia en el suelo, como el modelo de vuelo la ve rodando: el ala
 * sin ángulo, el tren fuera y los flaps que lleve. N a `v` verdadera.
 */
function frenaElAire(
  a: AircraftConfig,
  densidad: number,
  v: number,
  flaps: number,
): number {
  const cl = a.aero.cl0 + sustentacionDeLosFlaps(a, flaps);
  const cd =
    a.aero.cd0 +
    (cl * cl) / (Math.PI * alargamiento(a) * a.aero.oswald) +
    resistenciaDelTren(a, 1, fraccionDeLosFlaps(a, flaps)) +
    resistenciaDeLosFlaps(a, flaps);
  return 0.5 * densidad * v * v * a.wingArea * cd;
}

/**
 * **Lo que se recorre hasta llegar a `v`**, verdadera, con todos los motores
 * a tope, m. Como `carreraHastaVr` en `carrera.ts` pero con el empuje del
 * modelo de vuelo —el de chorro para los reactores— y su rodadura, que no
 * mira cuánto peso lleva ya el ala: esta cuenta tiene que decir lo mismo que
 * el avión, porque de ella sale dónde se decide.
 */
export function hastaLlegarA(
  a: AircraftConfig,
  v: number,
  densidad: number = SEA_LEVEL_DENSITY,
  flaps = 0,
  /** La pendiente de la pista por delante, en fracción: positiva cuesta arriba. Ver `acelerarYParar`. */
  pendiente = 0,
): number {
  const mu = ROZAMIENTO.asfalto;
  const cuesta = loQueTiraLaCuesta(pendiente);
  const pasos = 300;
  const dv = v / pasos;
  let s = 0;
  for (let i = 0; i < pasos; i++) {
    const u = (i + 0.5) * dv;
    const acc =
      (empujeLleno(a, densidad, u) - frenaElAire(a, densidad, u, flaps)) /
        masaDe(a) -
      mu * GRAVITY -
      cuesta;
    if (acc <= 0) return Infinity;
    s += (u / acc) * dv;
  }
  return s;
}

/**
 * **Lo que se recorre parando desde `v`**, verdadera, m: gas al mínimo, freno
 * a fondo y el motor parado frenando en molinete. Sin reversa —la norma no la
 * cuenta en pista seca, y lo que se quiere saber es si cabe **sin** ella— y
 * sin frenos de tierra, que solo salen solos si se han armado.
 *
 * **Con la frenada del avión que vuela**, `deceleracionRodando`: el freno de
 * su tipo sobre el peso que cargan las ruedas. Era un 0,28 de todo el peso
 * para todos, «el mismo que aplica el modelo de vuelo», y el modelo de vuelo
 * dejó de aplicarlo cuando cada tipo tuvo su freno (ADR 0016): la V1 prometía
 * una parada que no era la del avión. Con la Vr de su peso, en el JAZ 120 esa
 * parada vieja no cabía desde su Vmc en la pista que le pide el hangar (ADR
 * 0027).
 */
export function hastaPararDesde(
  a: AircraftConfig,
  v: number,
  densidad: number = SEA_LEVEL_DENSITY,
  flaps = 0,
  /** La pendiente de la pista por delante, en fracción. Ver `acelerarYParar`. */
  pendiente = 0,
): number {
  const cuesta = loQueTiraLaCuesta(pendiente);
  const molinete = a.motoresA.length > 1 ? a.motorParado.molinete : 0;
  const mandos = { freno: 1, frenosDeTierra: 0, reversa: 0, flaps };
  const suelo = { superficie: "asfalto" as const, mojada: false, densidad };
  const pasos = 300;
  const dv = v / pasos;
  let s = 0;
  for (let i = 0; i < pasos; i++) {
    const u = (i + 0.5) * dv;
    const frena =
      deceleracionRodando(a, u, mandos, suelo) +
      (0.5 * densidad * u * u * molinete) / masaDe(a) +
      cuesta;
    if (!(frena > 0)) return Infinity;
    s += (u / frena) * dv;
  }
  return s;
}

/**
 * **La distancia de acelerar y parar**: correr hasta `v` con todos, dos
 * segundos decidiendo a esa velocidad y frenar hasta pararse, m. `v`
 * verdadera. Es la cuenta que dice si cabe abortar.
 *
 * **Con la pendiente de la pista por delante** (H229), en fracción y positiva
 * cuesta arriba: la parte del peso que va a lo largo de la pista, g·sen θ,
 * frena la carrera y ayuda a parar cuesta arriba, y al revés cuesta abajo. Es
 * como la da el manual de un avión de transporte: la distancia de acelerar y
 * parar de la 25.109 es de los datos de despegue de la 25.105, que llevan «the
 * effective runway gradients» (14 CFR y CS 25.105 d 2), y el operador la cuenta
 * con «the runway slope in the direction of take-off» (CAT.POL.A.205 c 4). Las
 * dos mitades casi se comen: cuesta arriba se llega a la V1 más tarde y se para
 * antes. Lo que queda es poco, y es lo que hay. Ver el ADR 0019, enmienda H229.
 */
export function acelerarYParar(
  a: AircraftConfig,
  v: number,
  densidad: number = SEA_LEVEL_DENSITY,
  flaps = 0,
  pendiente = 0,
): number {
  return (
    hastaLlegarA(a, v, densidad, flaps, pendiente) +
    v * DECIDIR +
    hastaPararDesde(a, v, densidad, flaps, pendiente)
  );
}

/**
 * La pérdida con estos flaps, indicada, m/s: el ala a su ángulo de pérdida con
 * esos flaps —el de la ficha, o más con slats o Krueger; ver `anguloDePerdida`—
 * y lo que añaden los flaps, sosteniendo el peso.
 */
export function perdidaCon(a: AircraftConfig, flaps = 0): number {
  const clMax =
    a.aero.cl0 +
    a.aero.clAlpha * anguloDePerdida(a, flaps) +
    sustentacionDeLosFlaps(a, flaps);
  return Math.sqrt(
    (2 * masaDe(a) * GRAVITY) / (SEA_LEVEL_DENSITY * a.wingArea * clMax),
  );
}

/**
 * **La de maniobra sobre la pérdida**: 1,3.
 *
 * Es lo más despacio que se vuela con unos flaps **virando**, y no es la V2
 * —1,13, `V2_SOBRE_LA_PERDIDA`—, que se vuela recto y con quince grados de
 * alabeo como mucho. En el E-Jet es el punto verde de la cinta: «ideal
 * slat/flap extension SPD for current mass. Full bank protected […] ≥ 1.3vSS»,
 * y la tripulación «lower flaps before going below green dot SPD»; lo de
 * debajo es la franja ámbar, cuyo techo, 1,13 veces la pérdida, es donde
 * «stick shaker may activate» (C. Regli, *Embraer EMB190 – Summary*, 2025, pp.
 * 1-38 y 2-19: <http://www.flite.ch/Emb/Summary_E190.pdf>). Los manuales de
 * Boeing dan lo mismo en otra forma, la velocidad de maniobra de cada muesca
 * sobre la Vref: la escalera de la llegada (`escalera-de-velocidades.ts`) pide
 * la Vref y veinte con los segundos flaps, y en el E170 eso son 1,31 veces su
 * pérdida con ellos.
 *
 * Con el avisador al 1,07 (`MARGEN_DEL_AVISADOR`), a 1,3 veces la pérdida se
 * vira a cuarenta y siete grados antes de que suene: los cuarenta de un viraje
 * de veinticinco con quince de propina, que es lo que se le pide a esa
 * velocidad, y sobra.
 */
export const MANIOBRA_SOBRE_LA_PERDIDA = 1.3;

/**
 * **La de maniobra con estos flaps**, indicada, m/s: `MANIOBRA_SOBRE_LA_PERDIDA`
 * veces su pérdida. Es la que se lleva con unos flaps hasta poner los
 * siguientes, y la que lleva el banco del vuelo entero en el viento en cola.
 */
export function maniobraCon(a: AircraftConfig, flaps = 0): number {
  return MANIOBRA_SOBRE_LA_PERDIDA * perdidaCon(a, flaps);
}

/**
 * **Lo más despacio que está bien volar con estos flaps fuera de la final**,
 * indicada, m/s: la de maniobra de lo que lleva sacado (`maniobraCon`), y la
 * Vref solo con los de aterrizar.
 *
 * Es lo que la banda del circuito pinta de verde. La pintaba desde la Vref con
 * cualquier muesca, y la Vref es de los flaps de aterrizar: con la segunda
 * muesca del JAZ 90 eso es 1,13 veces su pérdida, el techo de la franja ámbar
 * del E-Jet, donde «stick shaker may activate», y virando a veinticinco grados
 * ahí suena el avisador. El juego le decía a quien volaba que esa velocidad
 * estaba bien. Lo real es la regla del punto verde: «lower flaps before going
 * below green dot SPD» (C. Regli, *Embraer EMB190 – Summary*, 2025, p. 2-19:
 * <http://www.flite.ch/Emb/Summary_E190.pdf>), o sea que con unos flaps se va
 * a su de maniobra o más, y para ir más despacio se sacan los siguientes. Con
 * los de aterrizar, la que se vuela es la Vref (y su margen de viento), que es
 * la que esa configuración tiene para eso: la final.
 *
 * En el avión sin flaps no hay muesca que contar: la de aterrizar es la
 * limpia, y manda su Vref. Y nunca por debajo de la Vref, con los flaps que
 * sea. La Vref es la de la masa que lleve `a` (`vrefDelDia`, H114): baja con el
 * peso igual que la de maniobra.
 */
export function minimaConFlaps(a: AircraftConfig, flaps: number): number {
  const vref = vrefDelDia(a);
  if (!a.llevaFlaps) return vref;
  const deAterrizar = muescasDeLaPalanca(a)[muescaDeAterrizaje(a)] ?? 1;
  /*
   * Con la palanca ya en la de aterrizar y los flaps llegando: a una centésima
   * del recorrido, que es lo que tiembla una posición que viene de sumar pasos
   * de tiempo.
   */
  if (flaps >= deAterrizar - 0.01) return vref;
  return Math.max(vref, maniobraCon(a, flaps));
}

/**
 * **Lo más despacio que deja ir el automático, sobre la pérdida con los flaps
 * que lleva**: 1,2.
 *
 * Es la protección de velocidad baja de los gases automáticos del E-Jet, que
 * ajustan el empuje «to remain above MIN SPD»: 1,2 veces la pérdida por debajo
 * de veinte mil pies con cualquier configuración, limpio o con flaps (C.
 * Regli, *Embraer EMB190 – Summary*, 2025, p. 1-15:
 * <http://www.flite.ch/Emb/Summary_E190.pdf>). Queda por encima de la franja
 * ámbar de la cinta, cuyo techo es 1,13 —«stick shaker may activate», p.
 * 1-38—, y por debajo del punto verde, 1,3 (`MANIOBRA_SOBRE_LA_PERDIDA`), que
 * es la velocidad a la que se vuela con unos flaps y no la red del automático.
 *
 * Y con el avisador al 1,07 (`MARGEN_DEL_AVISADOR`), a 1,2 veces la pérdida
 * se vira a treinta y siete grados antes de que suene: el automático, que no
 * pasa de veinticinco (`ALABEO_MAXIMO`), no mete el ala en el avisador
 * virando a su mínima.
 */
export const MINIMA_DEL_AUTOMATICO_SOBRE_LA_PERDIDA = 1.2;

/**
 * **La velocidad mínima del automático** con estos flaps, indicada, m/s: por
 * debajo baja el morro, y los gases no piden menos. Ver `Objetivos.minima` en
 * `piloto-automatico.ts`.
 *
 * La de siempre era la Vref por `1,1 − 0,15 · flaps`: un diez por ciento sobre
 * la Vref limpio y un cinco por debajo con los de aterrizar, para que la final
 * a su velocidad no la toque. Con la Vref del E170 de la FAA (ADR 0027,
 * enmienda H20e), que es de los flaps de aterrizar y está a 1,23 veces su
 * pérdida con ellos, en el JAZ 90 limpio eso eran 129 nudos con la pérdida
 * limpia en 135: el automático lo dejaba entrar en pérdida antes de bajar el
 * morro. La Vref no dice nada de la pérdida con otros flaps; la mínima de un
 * automático de verdad se cuenta con la pérdida de la configuración que lleva
 * y con la masa de ahora, como la cinta. Así que es la mayor de las dos: la de
 * siempre, que no se mueve donde ya protegía —con los de aterrizar, la final—,
 * y 1,2 veces la pérdida con los flaps que lleva.
 *
 * `a`, con lo que pesa ahora (`conMasa`): la pérdida es la de esa masa, y la
 * Vref también (`vrefDelDia`, H114).
 */
export function minimaDelAutomatico(a: AircraftConfig, flaps: number): number {
  const f = Math.max(0, Math.min(1, flaps));
  /*
   * En el avión sin flaps, la limpia es la de aterrizar: con la cuenta de
   * siempre le tocaba la Vref y un diez, por encima de su final a la Vref y
   * cinco, y el automático le habría bajado el morro en ella.
   */
  const deSiempre = vrefDelDia(a) * (1.1 - 0.15 * (a.llevaFlaps ? f : 1));
  return Math.max(deSiempre, MINIMA_DEL_AUTOMATICO_SOBRE_LA_PERDIDA * perdidaCon(a, f));
}

/**
 * **Lo que sube con un motor menos** a `v` indicada, m/s: el tren dentro, los
 * flaps que se digan, los demás a tope y el parado como quede asegurado —en
 * bandera si se puede, en molinete si no—. Al nivel del mar y con el derrape
 * a cero, que es como se vuela.
 *
 * **Y con el pie que lo sujeta**: el timón que hace falta contra el par de
 * los motores, y lo que ese timón frena (`resistenciaDelTimon`). Sin él la
 * cuenta y el avión subían unos 70 ft/min más que el Seneca II con uno. ADR
 * 0027, enmienda H37b.
 */
export function subidaConUnMotor(
  a: AircraftConfig,
  v: number,
  flaps = 0,
  parado: "asegurado" | "molinete" = "asegurado",
): number {
  const n = a.motoresA.length;
  if (n < 2) return -Infinity;
  const rho = SEA_LEVEL_DENSITY;
  const q = 0.5 * rho * v * v;
  const peso = masaDe(a) * GRAVITY;
  const cl = peso / (q * a.wingArea);
  const cd =
    a.aero.cd0 +
    (cl * cl) / (Math.PI * alargamiento(a) * a.aero.oswald) +
    resistenciaDeLosFlaps(a, flaps);
  const estado: EstadoDelMotor =
    parado === "asegurado" && llevaBandera(a) ? "bandera" : "molinete";
  const area = areaDelMotor(a, estado);
  const cadaUno = empujeLleno(a, rho, v) / n;
  const empuje = cadaUno * (n - 1);
  const k = motorCritico(a);
  const estados = a.motoresA.map((_, i): EstadoDelMotor => (i === k ? estado : "marcha"));
  const par = parDeLosMotores(a, estados, cadaUno, q);
  const pie = par / (q * a.wingArea * a.wingSpan * a.aero.cnRudder);
  const resistencia = q * (a.wingArea * (cd + resistenciaDelTimon(pie)) + area);
  return ((empuje - resistencia) * v) / peso;
}

/**
 * **La línea azul**: la Vyse, la velocidad a la que más sube con un motor
 * parado y asegurado, indicada, m/s. La que se pinta de azul en el anemómetro
 * de un bimotor ligero, y la que se vuela en él con un motor.
 */
export function lineaAzul(a: AircraftConfig): number {
  const desde = perdidaCon(a) * 1.05;
  let mejor = desde;
  let masSube = -Infinity;
  for (let v = desde; v < a.cruiseSpeed * 1.2; v += 0.25) {
    const sube = subidaConUnMotor(a, v);
    if (sube > masSube) {
      masSube = sube;
      mejor = v;
    }
  }
  return mejor;
}

/**
 * **Qué velocidad se vuela con un motor parado** y cómo se llama en ese
 * avión: la V2 en los que se certifican como de transporte —el turbohélice y
 * los reactores—, y la línea azul en el bimotor de pistón.
 *
 * **La V2 es la de sus flaps de despegue**, `flapsDeDespegue`, se lleve la
 * palanca donde se lleve: es la de la tarjeta de ese despegue, una cifra, y la
 * misma en la tarjeta, en el ejercicio del motor parado y en el banco. Salía
 * de la pérdida sin flaps —118 nudos en el 1900D, donde su manual da 108—.
 *
 * La que publica el tipo, si la publica (`takeoffSafetySpeed`), con la raíz de
 * la masa de hoy; si no, el suelo de la norma, `V2_SOBRE_LA_PERDIDA`. Y en las
 * dos, nunca por debajo de 1,1 veces la Vmc del avión que vuela ni de su Vr
 * (CS 25.107 b y c). La norma pide además la Vr con lo que gana hasta los
 * treinta y cinco pies (25.107 c 2), y eso no se cuenta: el 787 se queda en su
 * Vr. Enmienda H10e del ADR 0027.
 *
 * **Ni de la que deja virar treinta grados sin que suene el avisador** con
 * los flaps de despegue, que es el tercer suelo de la norma: «a speed that
 * provides the maneuvering capability specified in § 25.143(h)» (14 CFR
 * 25.107 c 3, citado en la AC 25-7D de la FAA, 2018, 4.2.6.1). Con el
 * avisador al 1,07, son 1,15 veces la pérdida con esos flaps (`avisaVirandoA`),
 * y el 1,13 de la V2 más baja no los da: a ella sonaba virando a 26°. Lo
 * encontró el banco en el E170, a la V2 justa y con una racha, con un «stall,
 * stall» que un avión de verdad no da ahí. Enmienda H241 del ADR 0027.
 */
export function conUnMotor(
  a: AircraftConfig,
): { readonly nombre: "V2" | "VYSE"; readonly velocidad: number } {
  if (a.sound.engine === "piston")
    return { nombre: "VYSE", velocidad: lineaAzul(a) };
  const suelo = Math.max(
    perdidaCon(a, flapsDeDespegue(a)) * V2_SOBRE_LA_PERDIDA,
    (vmc(a) ?? 0) * V2_SOBRE_LA_VMC,
    a.rotationSpeed,
    avisaVirandoA(a, flapsDeDespegue(a), ALABEO_SIN_AVISO.v2),
  );
  const publicada =
    a.takeoffSafetySpeed === undefined
      ? 0
      : a.takeoffSafetySpeed * Math.sqrt(masaDe(a) / a.mass);
  return { nombre: "V2", velocidad: Math.max(publicada, suelo) };
}

/**
 * **La de la subida inicial con todos los motores**, indicada, m/s: la que
 * se lleva puesta en tierra al despegar.
 *
 * La Vr y veinte nudos, que en los de transporte cae de once a veinte por
 * encima de su V2. Y nunca por debajo de la que deja virar cuarenta grados con
 * los flaps de despegue sin que suene el avisador: es la fila «V2 + XX» de la
 * 14 CFR 25.143(h), donde V2 + XX es la «airspeed approved for
 * all-engines-operating initial climb» (FAA, AC 25-7D, 2018, 7.3.1.4.3). A la masa de la ficha la Vr y
 * veinte ya la da en toda la flota; con más peso la pérdida sube y la Vr no.
 *
 * `a`, con la masa de hoy (`conMasa`).
 */
export function subidaInicialConTodos(a: AircraftConfig): number {
  const nudo = 0.514444;
  return Math.max(
    a.rotationSpeed + 20 * nudo,
    a.llevaFlaps
      ? avisaVirandoA(a, flapsDeDespegue(a), ALABEO_SIN_AVISO.subidaConTodos)
      : 0,
  );
}

/**
 * **V1, Vr y V2 para esta pista y este aire.** Ver la cabecera.
 *
 * `pista`, los metros que hay por delante al empezar a correr; `densidad`, la
 * del aire del día en la pista; `flaps`, la palanca con la que se cuenta la
 * parada de la V1. Y el peso es el que lleve `a`: con `conMasa`, el de hoy con
 * su combustible, que es la tercera cosa de «pesado, caliente, alto y corto».
 * Ver el ADR 0019.
 *
 * La V2 no mira `flaps`: es la de los flaps de despegue de ese avión. Ver
 * `conUnMotor`.
 *
 * La V1 es la de la ficha —la que lleva el tipo en una pista larga— salvo que
 * la pista no dé para parar desde ella: entonces baja hasta la que sí da, y si
 * ni desde la Vmc cabe parar, no hay V1.
 */
export function velocidadesDeDespegue(
  a: AircraftConfig,
  pista: number,
  densidad: number = SEA_LEVEL_DENSITY,
  flaps = 0,
  /**
   * La pendiente de la pista que queda por delante, en fracción: positiva
   * cuesta arriba. La V1 es la más rápida desde la que se para en lo que
   * queda, y en una pista que baja se para peor (H229). Ver `acelerarYParar`.
   */
  pendiente = 0,
): VelocidadesDeDespegue {
  const sigma = Math.max(0.05, densidad / SEA_LEVEL_DENSITY);
  const aVerdadera = (ias: number): number => ias / Math.sqrt(sigma);
  const aIndicada = (tas: number): number => tas * Math.sqrt(sigma);
  const vr = a.rotationSpeed;
  // La más rápida desde la que se para en la pista, sin pasar de la Vr.
  let lento = 0;
  let rapido = aVerdadera(vr);
  if (acelerarYParar(a, rapido, densidad, flaps, pendiente) <= pista) lento = rapido;
  else
    for (let i = 0; i < 50; i++) {
      const medio = (lento + rapido) / 2;
      if (acelerarYParar(a, medio, densidad, flaps, pendiente) <= pista) lento = medio;
      else rapido = medio;
    }
  const v1Maxima = aIndicada(lento);
  const m = vmc(a, densidad);
  const v1 = Math.min(a.decisionSpeed, v1Maxima);
  return {
    v1: m !== null && v1 < m ? null : v1,
    vr,
    v2: a.motores > 1 ? conUnMotor(a).velocidad : null,
    vmc: m,
    v1Maxima,
  };
}
