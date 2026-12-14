import { nombreEnteroDe } from "./flota";
import { airDensity, SEA_LEVEL_DENSITY } from "./atmosphere";
import type { EquipoTcas } from "./tcas";
import type { FrenosDelTipo } from "./frenada";
import type { BocinaDelTren, TardaElTren } from "./tren";
import type { AvisoDeSobrevelocidad } from "./aviso-de-sobrevelocidad";
import type { VelocidadEnTurbulencia } from "./velocidad-en-turbulencia";
import type { PiesDeLaCuenta } from "./avisos-de-altura";
import type { FichaDeHelicoptero } from "./helicoptero";
import { MK_VI, type TerrInhibit } from "./inhibir-terreno";
import { MODO_3_DEL_MK_V, MODO_3_DEL_MK_VI, type ModosDelAvisador } from "./modos-3-y-5";
import { MODO_4_DEL_MK_V, type Modo4 } from "./modo-4";
import { exponenteDelEmpuje, type RespuestaDelMotor } from "./respuesta-del-motor";

/**
 * Fichas técnicas de las aeronaves.
 *
 * Los coeficientes son adimensionales y siguen la convención aeronáutica
 * estándar (ejes cuerpo: x adelante, y derecha, z abajo). Los signos no son
 * decorativos: `cmAlpha` negativo es lo que hace que el avión sea
 * estable en cabeceo, y `clP` negativo lo que amortigua el alabeo. Si
 * alguno cambia de signo, el avión deja de volar.
 *
 * Las aeronaves son diseños genéricos originales con nombres del universo
 * de Granja Óga. No reproducimos modelos reales: los fabricantes protegen
 * sus nombres y sus siluetas como marca registrada, y esto se vende.
 * Ver CREDITOS.md.
 *
 * ## Y originales no quiere decir inventados
 *
 * Durante mucho tiempo estos números estaban «en el orden de magnitud de una
 * avioneta ligera real» y en ningún sitio decía **cuál** ni **cuáles**. Ahora
 * sí: `referencia.ts` trae el juego completo de derivadas del Navion, de la
 * NASA CR-96008, que es dominio público, y `referencia.test.ts` mide cada
 * ficha contra él.
 *
 * Lo que se compara es lo que la física manda que se parezca —el margen
 * estático, los amortiguamientos, la autoridad de los mandos por grado de
 * deflexión—; lo que la configuración manda que no se parezca, como que un ala
 * alta tenga más efecto diedro que un ala baja, queda dicho con su motivo.
 * Ver #54.
 */

export interface AeroCoefficients {
  /** Sustentación a ángulo de ataque nulo. */
  cl0: number;
  /** Pendiente de la curva de sustentación, por radián. */
  clAlpha: number;
  /** Ángulo de ataque de entrada en pérdida, rad. */
  alphaStall: number;
  /** Resistencia parásita. */
  cd0: number;
  /** Factor de eficiencia de Oswald, para la resistencia inducida. */
  oswald: number;
  /** Fuerza lateral por derrape. Negativo: se opone al derrape. */
  cyBeta: number;

  /** Momento de cabeceo a ángulo de ataque nulo (trimado). */
  cm0: number;
  /** Estabilidad estática longitudinal. Debe ser negativo. */
  cmAlpha: number;
  /** Amortiguamiento de cabeceo. Negativo. */
  cmQ: number;
  /**
   * Autoridad del elevador. Positivo: tirar levanta el morro.
   *
   * El valor está calibrado contra `cmAlpha`: el ángulo de ataque de
   * equilibrio es (cm0 + cmElevator·mando) / -cmAlpha. La regla de diseño es
   * que a fondo se pueda entrar en pérdida —hace falta para el aterrizaje y
   * para aprender lo que es una pérdida— pero que a medio recorrido no.
   */
  cmElevator: number;

  /** Efecto diedro: alabeo por derrape. Negativo. */
  clBeta: number;
  /** Amortiguamiento de alabeo. Negativo. */
  clP: number;
  /**
   * Autoridad de alerones. Positivo.
   *
   * Como `cmElevator`, está expresado **por unidad de mando normalizado**, no
   * por radián de deflexión. Los valores tabulados en la literatura son por
   * radián y hay que multiplicarlos por el recorrido máximo del mando —unos
   * 0,35 rad para un alerón— antes de usarlos aquí. Copiarlos tal cual
   * triplica la autoridad: el avión rodaba a 250 grados por segundo, ritmo
   * de caza, y bastaba rozar una flecha para perderlo.
   *
   * Regla de calibración: el ritmo estabilizado es clAileron/|clP| · 2V/b.
   * Para una ligera de escuela debe salir entre 60 y 80 grados por segundo.
   *
   * **Y esos sesenta a ochenta ya no son una opinión.** El Navion de la NASA
   * CR-96008, con los recorridos de alerón de su propio certificado de tipo
   * —veinticinco arriba y diecisiete abajo, o sea veintiún grados de media—,
   * sale a **72 °/s** por esta misma fórmula. Está en el medio de la banda, y
   * la banda tiene ahora un avión de verdad detrás. Ver `referencia.ts`.
   */
  clAileron: number;

  /** Estabilidad direccional (efecto veleta). Positivo. */
  cnBeta: number;
  /** Amortiguamiento de guiñada. Negativo. */
  cnR: number;
  /** Autoridad del timón, por unidad de mando. Ver `clAileron`. */
  cnRudder: number;
  /** Guiñada adversa: los alerones guiñan al contrario. Negativo y pequeño. */
  cnAileron: number;
}

/**
 * Cómo se ve una aeronave.
 *
 * Está aquí, junto a los coeficientes, porque la forma y la aerodinámica
 * describen el mismo avión: un biplano tiene dos alas y más resistencia, y
 * las dos cosas tienen que contarse a la vez o acaban divergiendo. Cuando
 * entren los modelos en glTF, esto se queda como referencia de silueta y de
 * paleta.
 */
export interface AircraftAppearance {
  /*
   * **La silueta no está aquí**, y no es un olvido: la dice la tabla de la
   * flota, `flota.ts`, junto al número y al pájaro. Estaba en los dos sitios y
   * eran dos listas que podían discrepar — un avión que en su ficha era ala
   * alta y en la flota bimotor. Una silueta, un sitio.
   */
  /**
   * Colores del casco, del capó y de los detalles.
   *
   * El capó es más que el capó: es el material `capo` del modelo, que en la
   * librea de la casa es lo terracota —la franja del costado, y además lo que
   * la ilustración de cada avión pinta de ese color: las alas y el anillo del
   * capó del fumigador, las góndolas del JAZ 90—. Y los detalles son la raya
   * fina que acompaña a la franja. Todos salen de `LIBREA`: ver allí.
   */
  body: number;
  accent: number;
  trim: number;
  /**
   * **El color de la deriva, si no es el del capó.**
   *
   * La cola de una compañía de verdad no va del color de su franja: franja
   * de un color y cola de otro, que en la casa son el terracota y el verde.
   * Sin esto, la deriva sale del color del capó.
   */
  cola?: number;
  /**
   * **El color de los remates**: las aletas de las puntas de ala, que es
   * donde una compañía pone su color —una aleta es una cola pequeña que se ve
   * de frente y desde la ventanilla—. Lo pinta el material `remate` del
   * modelo —ver `exterior.py`—, y sin esto sale del color del capó.
   */
  remate?: number;
  /** Cuántas palas lleva la hélice. */
  blades: number;
  /**
   * **El motivo de la casa en la cola**, en los que lo llevan. Ver
   * `world/librea.ts`.
   *
   * No lo lleva toda la flota, y no por pereza: los que llevan pasaje van
   * vestidos de compañía —el sol en la deriva y la firma junto a la puerta—,
   * y una avioneta de escuela o un fumigador no se visten así en ningún sitio
   * del mundo. El `.glb` dice en qué superficie va (su material `cola`); esto
   * dice qué lleva.
   */
  motivo?: MotivoDeCola;
}

/**
 * Qué lleva la deriva.
 *
 * - `sol`: el sol solo, naciendo en la raíz. Es el de toda la flota, porque
 *   la cola de la casa es verde y en ella las hojas no se verían: la deriva
 *   misma hace de hoja.
 * - `sol-y-hojas`: el sol del logotipo entre sus dos hojas, para una cola que
 *   no fuera verde. Hoy no lo lleva ninguno; si alguien lo pide sobre una
 *   cola verde, `motivoQueSeLee` pinta el sol solo.
 */
export type MotivoDeCola = "sol-y-hojas" | "sol";

/**
 * **Los colores de la compañía**, que son los del logotipo de Granja Óga.
 *
 * El logotipo tiene tres —el ocre del sol, el terracota del tejado y el verde
 * bosque de las hojas— y con el crema del casco esa es la paleta entera de la
 * flota. El JAZ 60 y el JAZ 120 iban de azul marino, de antes de que la flota
 * llevara la librea de la casa, y se notó en cuanto la llevaron: «Granja Óga
 * no tiene azul en su logo, el avión no parece de la granja». No lo parecía.
 *
 * Cómo se reparten por el avión lo dice `LIBREA`, y **el ocre no va en
 * ninguna pieza**: es el del sol del motivo y el del logotipo, y nada más.
 * Pintado en grande —un fumigador entero, una franja, la T de una cola— el
 * ocre se lee naranja, y «el color de la granja es terracota y no naranja».
 *
 * Son los mismos que `--ocre`, `--terracota` y `--verde-bosque` de la hoja de
 * estilos, y un pelo más cálidos que los del SVG (`#db913f`, `#bd5c37`,
 * `#2e5141`): la diferencia no se ve y así hay un solo juego de valores.
 */
export const CASA = {
  ocre: 0xdd923f,
  terracota: 0xbe5d38,
  verde: 0x2f5243,
} as const;

/**
 * **La librea de la compañía: una sola para toda la flota**, la misma que
 * llevan los aviones en sus ilustraciones.
 *
 * Casco crema, cola verde y franja terracota con la raya fina en verde; y las
 * aletas de las puntas, en terracota. Así viste una compañía aérea de verdad
 * a todos sus aviones, de la avioneta al cuatrimotor.
 *
 * Antes cada avión repartía los colores a su manera —uno con la cola
 * terracota, otro entero en ocre, otro con la franja verde y la raya ocre—
 * para no confundirse con el de al lado en la fila del hangar. Puestos junto a
 * sus ilustraciones, que llevan todas la misma, no casaban: «intenta que
 * queden homogéneos, el color de la granja es terracota y no naranja». Y lo
 * que distingue a un avión de otro no es la pintura sino **la silueta** —ala
 * alta o baja, una hélice o dos, cola en T, dos motores o cuatro—, que es lo
 * que cada uno enseña y lo que se reconoce el día que se ve uno de verdad.
 *
 * Dónde va cada color lo dice el modelo, con sus materiales —ver
 * `modelos/exterior.py`—, siguiendo la ilustración de cada avión: en el
 * fumigador el terracota son las alas y el anillo del capó, y en el JAZ 90,
 * además de la franja, las góndolas. Los colores son estos en todos, y
 * `librea.test.ts` lo comprueba.
 *
 * Y un solo crema: eran tres, uno por tamaño de avión, y en la fila se veían
 * tres blancos distintos.
 */
export const LIBREA = {
  body: 0xecece6,
  accent: CASA.terracota,
  trim: CASA.verde,
  cola: CASA.verde,
  remate: CASA.terracota,
} as const;

/**
 * Cómo suena una aeronave.
 *
 * Va en su ficha por el mismo motivo que la silueta: un motor de pistón y una
 * turbina no se parecen en nada, y describir el mismo avión en tres sitios
 * distintos —aerodinámica, forma y sonido— solo funciona si los tres viven
 * juntos. Con esto, añadir un motor nuevo es rellenar datos, no escribir
 * código de audio.
 */
export interface AircraftSound {
  /** Qué clase de motor. Decide qué capas construye el sintetizador. */
  engine: "piston" | "radial" | "turboprop" | "turbofan";
  /**
   * Cilindros. La frecuencia de encendido de un cuatro tiempos son las
   * revoluciones por minuto entre sesenta, por cilindros, entre dos: es lo
   * que hace que un radial de siete cilindros suene grave y golpeado donde
   * un cuatro cilindros suena a moto.
   */
  cylinders: number;
  /**
   * Palas del fan o de la hélice, para el tono de una turbina.
   *
   * **Un motor de turbina no tiene cilindros**, así que los tres de la flota
   * que la llevan tenían `cylinders: 0` — y la frecuencia de encendido es
   * `vueltas × cilindros / 2`, o sea **cero hercios**. Un oscilador a cero
   * hercios no suena: el turbohélice y los dos reactores volaban sin tono de
   * motor y nadie lo apuntó porque lo que sí sonaba era el resto de capas.
   *
   * Lo que canta en una turbina es el paso de las palas: las del fan en un
   * turbofán y las de la hélice en un turbohélice. Son un dato real del motor
   * —cuarenta y seis un JT9D, veintiocho un CF34, cuatro la hélice de un
   * PT6— y con él la cuenta es la misma que la de los cilindros, solo que con
   * el número que corresponde.
   */
  palasDeFan?: number;
  /**
   * **El diámetro del fan**, en metros, en un turbofán.
   *
   * Con él y las vueltas sale lo deprisa que va la punta de la pala, y por
   * encima de la velocidad del sonido el fan suena a sierra: el *buzz-saw* del
   * despegue. Ver `machDeLaPunta` en `audio/receta-del-motor.ts`.
   */
  diametroDelFan?: number;
  idleRpm: number;
  maxRpm: number;
  /**
   * Resonancia característica en reposo, en hercios, y cuánto sube a plena
   * potencia. Es la banda en la que el oído sitúa el motor, y la única que de
   * verdad reproduce el altavoz de una tablet.
   */
  growlHz: number;
  growlRise: number;
  /**
   * **Lo que suena además del motor**: el tren, los flaps, los limpias, la
   * APU, el aire de la cabina y lo que aísla el fuselaje.
   *
   * Va aquí por la misma razón que el motor: es de este avión y de ningún
   * otro, y con ello un avión nuevo suena entero rellenando datos. Ver
   * `audio/ruidos.ts`, que es quien los lee.
   */
  ruidos: RuidosDelAvion;
}

/**
 * Lo que suena de un avión que no es el motor, dato a dato.
 *
 * Cada campo es un hecho de su clase de avión y no una preferencia de mezcla:
 * un entrenador de ala alta no lleva limpiaparabrisas ni APU, y si sonaran
 * serían la clase de mentira que este juego no se permite —un aviso sonoro
 * solo se pone en el avión que lo llevaría, y un ruido igual—.
 */
export interface RuidosDelAvion {
  /**
   * Cuánto se oye el tren al soltarse, al trabarse y con las patas al aire,
   * de 0 a 1. Cero en el tren fijo: no se mueve, no suena.
   *
   * Lo que decide si un tren es ruidoso o discreto no es su tamaño, es
   * **dónde va metido respecto a quien escucha** y cuánto aísla lo que hay en
   * medio: el de un turbohélice de diecinueve plazas se mete en las góndolas,
   * a un metro del pasaje y sin forro; el de un cuatrimotor de fuselaje ancho
   * es enorme, pero va bajo un suelo grueso y una cabina hecha para no oírlo.
   */
  tren: number;
  /**
   * Con qué se mueven los flaps: un motor eléctrico —que zumba agudo— o la
   * hidráulica —que zumba más grave y más largo—. `null` si no los lleva.
   */
  flaps: "electricos" | "hidraulicos" | null;
  /** Si lleva limpiaparabrisas. Los aviones de transporte sí; las avionetas, no. */
  limpias: boolean;
  /**
   * Si lleva APU: la turbina pequeña de la cola que da luz y aire con los
   * motores parados. Los reactores sí; este turbohélice y las avionetas, no.
   */
  apu: boolean;
  /**
   * Con qué se ventila la cabina: `packs` es el aire sangrado de los motores
   * o de la APU, el soplido que se oye al embarcar; `ventilacion`, los
   * ventiladores de un turbohélice pequeño, que solo van con motor; `nada`,
   * las tomas de aire de una avioneta, que no suenan.
   */
  aire: "packs" | "ventilacion" | "nada";
  /**
   * Cuánto aísla el fuselaje de lo de fuera, de 0 a 1: la chapa desnuda de
   * un fumigador es casi cero, el forro y el suelo de un fuselaje ancho casi
   * uno. Decide cuánto se apaga y cuánto se oscurece desde dentro lo que
   * suena fuera —el viento, la lluvia, las patas—.
   */
  aislamiento: number;
}

/**
 * Si este avión empuja con un chorro o con una hélice.
 *
 * **La diferencia manda en el empuje disponible**, y no es un matiz: una
 * hélice que ya va deprisa muerde menos aire y pierde empuje rápido con la
 * velocidad; un turbofán casi no lo pierde, porque lo que acelera es el aire
 * que él mismo traga. Con la ley de la hélice aplicada a los dos reactores, el
 * JAZ 120 necesitaba 4.404 m para irse del suelo —más que la pista más larga
 * del juego, que son los 3.516 de Mariscal Estigarribia— y el JAZ 90, 3.057.
 * O sea: no despegaban en ningún sitio.
 *
 * Un turbohélice es una turbina que mueve una hélice, así que para esto cuenta
 * como hélice: lo que decide la ley no es qué quema el motor, es qué empuja el
 * aire. Por eso la pregunta es «de chorro» y no «de turbina».
 *
 * El dato vive en el bloque de sonido porque es de donde salió —el
 * sintetizador necesita los cuatro tipos para montar sus capas— y se deriva
 * aquí en vez de copiarse: el mismo número en dos sitios es el fallo clásico
 * de esta casa.
 */
export function esDeChorro(a: AircraftConfig): boolean {
  return a.sound.engine === "turbofan";
}

/**
 * **Qué mueve la palanca de este aparato**: el gas de una hélice, el de un
 * reactor o el colectivo de un rotor. Es lo que dibujan sus botones, su tecla
 * y la palanca de la pantalla: ver `dibujoDelMotor` en `ui/pictogramas.ts`.
 *
 * Era un sí o no —reactor o hélice— hasta que llegó el helicóptero, y con dos
 * respuestas el Super Puma salía con una hélice en el colectivo.
 */
export type Propulsion = "helice" | "chorro" | "rotor";

export function propulsionDe(a: AircraftConfig): Propulsion {
  if (a.helicoptero) return "rotor";
  return esDeChorro(a) ? "chorro" : "helice";
}

/**
 * **Las vueltas del motor con el gas puesto**, en las de su ficha.
 *
 * En un motor de pistón o de hélice, en línea recta entre el ralentí y el
 * tope: el gas abre la mariposa o el combustible y las vueltas siguen. **En
 * un turbofán, no.** El gas de este juego es la parte del empuje que puede dar
 * el motor a esa altura, y el empuje de un fan crece como el cuadrado o el
 * cubo de sus vueltas; así que las vueltas son la raíz del empuje: con la
 * mitad del empuje el fan va al 80 % largo, no al 60. Es lo que se ve en
 * cualquier cabina: ralentí por el 20 %, aproximación por el 60–70 % y
 * crucero por el 85–90 %, aunque el crucero pida bastante menos de la mitad
 * del empuje. Contado por Enrique, que lo sabía: «lo real a FL290, N1 del
 * 85–90 %»; el juego marcaba 69.
 *
 * Una sola cuenta para la aguja y para el sonido: ver `regimen` en
 * `ui/cuadro.ts` y la nota del motor en `audio/audio.ts`.
 */
export function vueltasDelMotor(
  s: Pick<AircraftSound, "engine" | "idleRpm" | "maxRpm">,
  gas: number,
): number {
  const g = Math.max(0, Math.min(1, gas));
  // El exponente, dos y medio en el turbofán —entre el cuadrado y el cubo con
  // que crece su empuje con las vueltas del fan—, es el mismo con el que el
  // motor acelera: ver `respuesta-del-motor.ts`.
  const parte = Math.pow(g, 1 / exponenteDelEmpuje(s));
  return s.idleRpm + parte * (s.maxRpm - s.idleRpm);
}

/**
 * ¿Tiene reversa este avión?
 *
 * Los turbofanes la tienen —las compuertas que desvían el chorro hacia
 * delante— y los turbohélices también, aunque la suyą es otra cosa: la hélice
 * cambia el paso y empuja al revés, y por eso en una cabina de ATR el mando de
 * potencia baja por debajo del ralentí en vez de tener un gatillo aparte.
 *
 * **Los de pistón no.** Una avioneta para con los frenos y con la pista que
 * tenga, y esa es justamente la lección de por qué necesita menos pista y por
 * qué un 747 no puede aterrizar donde ella.
 *
 * Se decide por el motor y no por una lista, que es la misma regla con la que
 * el cuadro decide si la aguja marca RPM, par o N1. Ver `ui/cuadro.ts`.
 *
 * **Y el helicóptero tampoco**, aunque suene a turbina: sus motores mueven un
 * rotor, no una hélice que cambie de paso hacia atrás.
 */
export function tieneReversa(a: AircraftConfig): boolean {
  if (a.helicoptero) return false;
  return a.sound.engine === "turbofan" || a.sound.engine === "turboprop";
}

/**
 * **Lo que da el motor con este aire**, como fracción de lo que da al nivel
 * del mar en un día estándar: la densidad a la 0,7, la ley de los libros de
 * proyecto para el empuje de una turbina. Ver el ADR 0011.
 *
 * **Y el de pistón con turbo, entero hasta su altitud crítica.** Hasta ahí el
 * turbo le da el aire de nivel del mar y el motor da lo mismo; por encima, lo
 * que da cae con la densidad que le queda respecto a la de esa altura, como en
 * las curvas de su fabricante: el TSIO-360-E de la clase del JAZ 40 pasa de
 * unos 215 hp a 12.000 pies a unos 133 a 25.000 (Continental, X30583, figura
 * 2), y esta cuenta le deja dos tercios de los 200 de nivel del mar. Ver
 * `alturaCritica`.
 *
 * **Y el turbohélice, entero hasta donde llega su régimen plano**, con la
 * misma cuenta: hasta esa altura da la potencia limitada de su placa, y por
 * encima cae con la densidad. Sin ella, el JAZ 50 no corría arriba más que
 * abajo, y el suyo va a 170 nudos al nivel del mar y a 182 a diez mil pies
 * (ADR 0027, enmienda H37c).
 *
 * **Y con el aire del día**, que es lo que faltaba: el motor no sabe a qué
 * altura está, solo cuánto aire le entra, y en una tarde de calor le entra
 * menos. Ver `atmosphere.ts`.
 *
 * Vive en un solo sitio porque la preguntan tres: el modelo de vuelo, el
 * combustible del modelo sencillo y la cuenta de la carrera de despegue. Si
 * cada uno llevara la suya, la carrera que se anuncia y la que se vuela
 * dirían cosas distintas.
 *
 * **Y el de pistón sin compresor, con la ley de Gagg y Farrar**,
 * `σ − (1 − σ)/7,55`: pierde más deprisa que la densidad, porque además de
 * entrarle menos aire tiene que mover sus pistones y sus bombas con lo que
 * queda. Le deja el 70 % a diez mil pies y el 65 % a doce mil, donde la de
 * las turbinas le dejaba el 81 y el 77; el manual del 172R pone la fila más
 * alta de su tabla de crucero en el 72 y el 69 % (figura 5-8), algo más por el
 * aire que la marcha le mete en la toma. Con la de todos, la avioneta subía a
 * 22.400 ft y el fumigador a 20.000, donde el 172R se queda en 13.500 y el Ag
 * Cat en trece o catorce mil (ADR 0027, enmienda H37g). Se decide por el
 * motor, como la reversa: el de pistón y el radial; el turbohélice y el
 * turbofán siguen con la de todos.
 *
 * Lo que no cuenta: el calor del día también le quita al de turbo —el uno por
 * ciento cada seis grados Fahrenheit sobre la estándar de su manual—, y aquí
 * solo se sabe la densidad, no qué parte de ella es temperatura.
 */
export function loQueDaElMotor(
  ac: Pick<AircraftConfig, "alturaCritica" | "caidaSobreLaCritica" | "sound">,
  sigma: number,
): number {
  if (ac.alturaCritica !== null) {
    const enLaCritica = airDensity(ac.alturaCritica) / SEA_LEVEL_DENSITY;
    if (sigma >= enLaCritica) return 1;
    // Por encima, con la caída de su clase: ver `caidaSobreLaCritica`.
    return Math.pow(Math.max(0, sigma) / enLaCritica, ac.caidaSobreLaCritica ?? 1);
  }
  if (esDePiston(ac)) return Math.max(0, sigma - (1 - sigma) / GAGG_Y_FARRAR);
  return Math.pow(Math.max(0, sigma), 0.7);
}

/**
 * **El 7,55 de Gagg y Farrar**: lo que cuesta mover el motor por dentro, en
 * la forma en que lo escriben los libros de proyecto. Ver `loQueDaElMotor`.
 */
const GAGG_Y_FARRAR = 7.55;

/** Si su motor es de pistón —en línea o radial— y no un turbohélice ni un turbofán. */
function esDePiston(ac: Pick<AircraftConfig, "sound">): boolean {
  return ac.sound.engine === "piston" || ac.sound.engine === "radial";
}

/**
 * **La velocidad a la que la recta del empuje de una hélice llega a cero**,
 * m/s: la de su ficha, o 2,4 veces su crucero. Vive aquí y no en cada sitio
 * que cuenta el empuje porque son tres —el motor en vuelo, la carrera de
 * despegue y el ascenso de la ficha— y con una cifra en cada uno el avión
 * corría en uno lo que no corría en otro. Ver `empujeLleno`.
 */
export function velocidadSinEmpuje(
  a: Pick<AircraftConfig, "cruiseSpeed" | "heliceSinEmpujeA">,
): number {
  return a.heliceSinEmpujeA ?? 2.4 * a.cruiseSpeed;
}

/**
 * **Lo blando que es el paso del empuje parado al de potencia constante** en
 * una hélice de paso variable: el exponente con que se juntan las dos leyes
 * en `parteDelEmpuje`. Con uno muy alto el empuje sería una esquina, y la Vx
 * y la Vy caerían las dos en ella, en la misma velocidad; con dos o tres, el
 * empuje empieza a caer ya rodando y la Vx se va hacia la pérdida. Seis es el
 * que pone a la vez la Vx y la subida del JAZ 40 donde las pone su manual
 * (ADR 0027, enmienda H37a): no es una cifra del avión, es la forma de la
 * curva.
 */
export const CODO_DE_LA_HELICE = 6;

/**
 * **Lo que empuja una hélice a esa velocidad verdadera**, como parte de lo que
 * empuja parada (`maxThrust`). Vive aquí y no en cada sitio que cuenta el
 * empuje porque son tres —el motor en vuelo (`empujeLleno`), la carrera de
 * despegue y el ascenso de la ficha— y con una ley en cada uno el avión
 * corría en uno lo que no corría en otro.
 *
 * - **De paso fijo**, la recta: el empuje cae con la velocidad hasta cero en
 *   `velocidadSinEmpuje`. Es la hélice del 172, y con ella el JAZ 20 sube
 *   más empinado a 60 nudos y más deprisa a 76, donde su manual dice 62 y 74.
 * - **De paso variable** (`potenciaUtil`), dos leyes juntas: parada empuja lo
 *   suyo, y en cuanto anda empuja su potencia útil entre la velocidad, porque
 *   el gobernador sostiene las vueltas y el motor da lo mismo a cualquier
 *   velocidad. Lo que sube un avión es lo que le sobra de potencia, y con
 *   esta ley la que tiene casi no crece pasada la de subir: con la recta
 *   crecía un 37 % de 90 a 187 nudos, y el JAZ 40 subía más deprisa a 107.
 *
 * El empuje cae con la densidad aparte, en `loQueDaElMotor`: con un motor que
 * da menos, la hélice empuja menos parada y tiene menos potencia, y la forma
 * de la curva es la misma.
 */
export function parteDelEmpuje(
  a: Pick<AircraftConfig, "cruiseSpeed" | "heliceSinEmpujeA" | "potenciaUtil" | "maxThrust">,
  velocidad: number,
): number {
  if (a.potenciaUtil !== undefined) {
    const x = (a.maxThrust * Math.max(0, velocidad)) / a.potenciaUtil;
    return Math.pow(1 + Math.pow(x, CODO_DE_LA_HELICE), -1 / CODO_DE_LA_HELICE);
  }
  return Math.max(0.2, 1 - velocidad / velocidadSinEmpuje(a));
}

/**
 * **La velocidad de pérdida con todo fuera**, m/s: por encima, el ala lleva
 * el avión; por debajo, lo llevan las ruedas.
 *
 * No hace falta otro número en la ficha: la Vref **es** 1,3 veces esta —es
 * la definición, y es como están puestas casi todas las de la flota—, así que
 * sale de ella. Sirve para saber si un avión que toca el suelo estaba rodando
 * o volando: ver `percanceAlTocar` en `percance.ts`.
 *
 * **El E170 no**: con la Vref de la FAA la tiene a 1,23 veces su pérdida de un
 * g, el suelo de la norma de transporte de hoy (ADR 0027, enmienda H20e), y
 * esta cuenta le da una pérdida un 5 % por debajo de la de su ficha.
 */
/**
 * **La Vref con la que se cuenta su categoría de aproximación**, m/s: la de
 * su masa máxima al aterrizar, con la raíz de la masa. La categoría —A, B, C,
 * D— no cambia con lo que se cargue ese día, y es la que dice qué circuito
 * publicado vuela y hasta dónde puede ir en él.
 *
 * El E170 es el que lo necesita: a la masa de la ficha cruza el umbral a
 * 117,7 nudos, que serían de la B, y es de la C, con 124 a su máximo al
 * aterrizar (FAA, *Aircraft Characteristics Data*, y Transport Canada, OER de
 * los E-Jets, § 13.4). ADR 0027, enmienda H20e.
 */
export function vrefDeSuCategoria(a: {
  readonly approachSpeed: number;
  readonly mass: number;
  readonly masaMaximaAlAterrizar?: number;
}): number {
  const maxima = a.masaMaximaAlAterrizar ?? a.mass;
  return a.approachSpeed * Math.sqrt(Math.max(a.mass, maxima) / a.mass);
}

/**
 * **La Vref de hoy**, m/s: la de la ficha con la raíz de la masa que lleva `a`
 * —con `conMasa`, la de ahora con su combustible y su carga—. Con la ficha
 * misma, la de la ficha.
 *
 * La Vref es 1,23 veces la pérdida de un g con los flaps de aterrizar **a la
 * masa de aterrizaje de ese vuelo** (CS 25.125 y 14 CFR 25.125), y la pérdida
 * va con la raíz de la masa: un E170 vacío con su reserva, 21 t, cruza el
 * umbral a 99 nudos y no a los 118 de la ficha; lleno hasta su máximo al
 * despegue y de vuelta enseguida, a 131. El modelo de vuelo ya sostiene el ala
 * con esa masa; pedirle la Vref de otra era cruzar rápido y flotar al ligero, y
 * al pesado acercarlo a la pérdida. Es lo mismo que la V2 de `conUnMotor`.
 * ADR 0027, enmienda H114.
 *
 * La categoría de aproximación no: esa es del tipo, a su masa máxima al
 * aterrizar, y no cambia con la carga. Ver `vrefDeSuCategoria`.
 */
export function vrefDelDia(a: {
  readonly approachSpeed: number;
  readonly mass: number;
  readonly masaDeAhora?: number;
}): number {
  return a.approachSpeed * Math.sqrt(masaDe(a) / a.mass);
}

/** Las categorías de aproximación de la OACI; la H es la de los helicópteros. */
export type CategoriaDeAproximacion = "A" | "B" | "C" | "D" | "E" | "H";

/**
 * **La categoría de aproximación de un tipo**: la columna de la tabla de
 * mínimos de una carta que es la suya. Por su velocidad en el umbral a la masa
 * máxima al aterrizar (`vrefDeSuCategoria`): menos de 91 nudos, la A; hasta
 * 120, la B; hasta 140, la C; hasta 165, la D; y hasta 210, la E (PANS-OPS,
 * Doc 8168, vol. I, parte I, sección 4, cap. 1, tabla I-4-1-2). Un helicóptero
 * es la H, que no va por velocidad.
 */
export function categoriaDeAproximacion(a: {
  readonly approachSpeed: number;
  readonly mass: number;
  readonly masaMaximaAlAterrizar?: number;
  readonly helicoptero?: unknown;
}): CategoriaDeAproximacion {
  if (a.helicoptero) return "H";
  const nudos = vrefDeSuCategoria(a) / 0.514444;
  return nudos < 91 ? "A" : nudos < 121 ? "B" : nudos < 141 ? "C" : nudos < 166 ? "D" : "E";
}

export function velocidadDePerdida(a: {
  readonly approachSpeed: number;
}): number {
  return a.approachSpeed / 1.3;
}

/**
 * **La presurización de un tipo**: lo que aguanta su fuselaje y si lo avisa
 * con voz.
 *
 * La cabina no se lleva a presión de suelo: el fuselaje es un globo, y cuanta
 * más diferencia entre dentro y fuera, más pesa la estructura que la aguanta.
 * Cada tipo se diseña con **un diferencial máximo**, y con él y la regla de
 * los ocho mil pies sale todo lo demás. Ver `flight/cabina-presurizada.ts`.
 */
export interface Presurizacion {
  /**
   * La diferencia de presión máxima entre la cabina y fuera, Pa. Es el número
   * de la placa del tipo, en psi en los manuales: 1 psi son 6894,76 Pa.
   */
  readonly diferencialMaximo: number;
  /**
   * **Hasta dónde deja subir la cabina el programa**, m.
   *
   * Ocho mil pies es la regla de los aviones de transporte (CS 25.841 y 14 CFR
   * 25.841), y eso es un tope, no una obligación: un fuselaje de fibra de
   * carbono aguanta más diferencia y puede llevar la cabina más baja. Por eso
   * va en la ficha y no era verdad que fuera un número para todos. Ver
   * `OCHO_MIL_PIES`.
   */
  readonly topeDeCabina: number;
  /**
   * **Si el aviso de altitud de cabina habla**: la voz de una caja que dice
   * *cabin* cuando la cabina pasa de diez mil pies.
   *
   * No lo lleva todo avión con voz en sus avisos, y por eso va aparte de
   * `avisosHablados`: la familia de Embraer lo dice con voz —«CABIN» con la
   * cabina por encima de diez mil pies, en el AOM del EMB-145—, y Boeing, en
   * el 737 y en el 747, con una bocina intermitente. Un turbohélice de
   * diecinueve plazas lleva la luz roja y nada más. Donde no habla, lo dice
   * la instructora, que es quien lo diría sentada al lado. Ver `loDiceElAvion`
   * en `audio/cabina.ts`.
   */
  readonly avisoHablado: boolean;
}

/** Un psi, en pascales: los manuales de presurización van en psi. */
export const PSI = 6894.757;
/** Una libra, en kilos. */
const LIBRA = 0.45359237;

/**
 * La regla de los aviones de transporte para la cabina, m. Estaba en dos mil
 * cuatrocientos redondos; son 2438,4.
 */
export const OCHO_MIL_PIES = 8000 * 0.3048;

/**
 * **Lo que pesa este avión ahora**, kg: el de la copia con su combustible, o
 * el de la ficha si es la ficha. Es la masa que acelera, la que sostiene el
 * ala y la que frenan las ruedas. Ver `masaDeAhora`.
 */
export function masaDe(a: {
  readonly mass: number;
  readonly masaDeAhora?: number;
}): number {
  return a.masaDeAhora ?? a.mass;
}

/**
 * **Este avión con esta masa**: la misma ficha, que pesa `masa` kilos.
 *
 * Es una copia y no la ficha, así que no sirve para comparar por identidad
 * —`elQueQuepa` y la tarjeta lo hacen con las de la flota—: es para las
 * cuentas de física, que leen la masa con `masaDe`. Con la masa de la ficha
 * devuelve la ficha misma.
 */
export function conMasa(a: AircraftConfig, masa: number): AircraftConfig {
  const deLaFicha = !(masa > 0) || Math.abs(masa - a.mass) < 0.5;
  if (deLaFicha && a.masaDeAhora === undefined) return a;
  return { ...a, masaDeAhora: deLaFicha ? a.mass : masa };
}

/**
 * **Las inercias de este avión con esta masa**, kg·m²: las de la ficha más lo
 * que añade o quita el combustible desde sus depósitos y la carga desde el
 * fuselaje, cada uno con su radio (`inerciaDelCombustible`,
 * `inerciaDeLaCarga`).
 *
 * Con `combustible` se sabe qué es cada cosa: la carga es lo demás. Sin él,
 * todo lo que va de la masa de la ficha a esta es combustible, que es lo que
 * pasa sin hoja de carga —la carga es la de la ficha y lo que cambia es lo que
 * se quema—.
 *
 * Ni el combustible ni la carga pueden quitar más de lo que pesan: el suelo es
 * medio avión vacío, que ninguna cuenta lineal debería alcanzar. ADR 0019,
 * enmienda H118.
 */
export function inerciasDelDia(
  a: AircraftConfig,
  masa: number,
  combustible?: number,
): { xx: number; yy: number; zz: number } {
  const enLaFicha = a.mass - a.masaSinCombustible;
  const conCombustible = combustible !== undefined && Number.isFinite(combustible);
  const dc = conCombustible ? Math.max(0, combustible) - enLaFicha : masa - a.mass;
  const dp = conCombustible ? masa - Math.max(0, combustible) - a.masaSinCombustible : 0;
  const f = a.inerciaDelCombustible;
  const c = a.inerciaDeLaCarga;
  const eje = (k: "xx" | "yy" | "zz") =>
    Math.max(0.5 * a.inertia[k], a.inertia[k] + (f ? dc * f[k] : 0) + (c ? dp * c[k] : 0));
  return { xx: eje("xx"), yy: eje("yy"), zz: eje("zz") };
}

/**
 * **Lo que se ha ido el centro de gravedad del de su modelo**, m, positivo
 * hacia la cola; cero con la carga de su ficha. Ver `flight/centrado.ts`.
 */
export function centradoDe(a: { readonly centradoDeAhora?: number }): number {
  return a.centradoDeAhora ?? 0;
}

/**
 * **Este avión con el centro de gravedad `dx` metros por detrás del de su
 * modelo.** Como `conMasa`: una copia para las cuentas de física, y sin
 * desplazamiento —la carga de su ficha— la misma ficha que entra, para que
 * con la carga de siempre nada cambie ni por una coma flotante.
 */
export function conCentrado(a: AircraftConfig, dx: number): AircraftConfig {
  const nada = !Number.isFinite(dx) || Math.abs(dx) < 1e-6;
  if (nada && a.centradoDeAhora === undefined) return a;
  return { ...a, centradoDeAhora: nada ? undefined : dx };
}

/**
 * **Lo que frena un motor que se ha parado**, según lo que le quede delante.
 *
 * Un motor parado no es un motor que no está: sigue metido en la corriente y
 * frena. Cuánto depende de qué hace con el aire:
 *
 * - **En molinete**, la hélice o el fan giran movidos por el viento. Una
 *   hélice así, con las palas en paso fino, es un disco que se come el aire:
 *   «a propeller windmilling at high speed in the low range of blade angles
 *   can produce parasite drag as great as the parasite drag of the entire
 *   airframe», y hasta que se pone en bandera «airplane climb performance is
 *   marginal or even non-existent» (FAA, *Airplane Flying Handbook*,
 *   FAA-H-8083-3C, pp. 13-3 y 13-30). En el bimotor de la flota son unos
 *   doscientos cuarenta pies por minuto, casi toda la subida que tiene con
 *   uno. El fan de un
 *   turbofán en molinete frena bastante menos: la cuenta de Torenbeek
 *   (*Synthesis of Subsonic Airplane Design*, 1982, apéndice G), con la toma
 *   y la tobera de su motor.
 * - **En bandera**, las palas giradas de canto al viento y la hélice quieta:
 *   casi nada. Por eso poner en bandera es de lo primero que se hace con un
 *   motor parado en un bimotor de hélice, y por eso los turbohélices de línea
 *   lo hacen solos.
 *
 * Una hélice de paso fijo —la de una avioneta de escuela, la de un
 * fumigador— no se puede poner en bandera, y un fan tampoco: `bandera` es
 * `null`.
 */
export interface MotorParado {
  /** En molinete, m² por motor. */
  readonly molinete: number;
  /** En bandera, m² por motor, o `null` si ese motor no se puede poner. */
  readonly bandera: number | null;
  /**
   * Si la hélice se pone en bandera sola al pararse el motor: la *autofeather*
   * de los turbohélices de línea, armada para despegar. Ver `AUTOBANDERA` en
   * `flight/motores.ts`.
   */
  readonly autoBandera: boolean;
}

/**
 * **Cómo suenan en este avión tres avisos de a bordo**: la pérdida, la
 * velocidad baja y la desconexión del piloto automático.
 *
 * No suenan igual en todos los aviones que llevan cajas que hablan, y por eso
 * no cuelgan de `avisosHablados`: el avisador de terreno y el radioaltímetro
 * hablan en los cuatro aviones de transporte de la flota, pero la pérdida de
 * un Boeing es el sacudidor de palanca, sin voz, y la de un Beech 1900D, una
 * bocina; y el automático de un Boeing se suelta con una sirena. Un aviso
 * suena como suena en su tipo, o no se pone (regla 4 de `AGENTS.md`). Cada
 * ficha lleva su fuente al lado. Ver `loDiceElAvion` en `audio/cabina.ts` y
 * el ADR 0027, enmienda H10a.
 */
export interface AvisosDeABordo {
  /**
   * **La pérdida**: lo que suena mientras dura —la bocina, o el sacudidor de
   * palanca con su traqueteo— y si una voz la dice además.
   */
  readonly perdida: { readonly suena: "bocina" | "sacudidor"; readonly voz: boolean };
  /**
   * **La velocidad baja**: con voz —*airspeed low*—, con el pitido de
   * precaución de Boeing y su mensaje ámbar, o sin aviso sonoro propio
   * (`null`): ahí avisa la pérdida, cuando llega.
   */
  readonly velocidadBaja: "voz" | "pitido" | null;
  /**
   * **La desconexión del automático**: con la voz que dice su tipo —«autopilot
   * disconnect», o «autopilot» como los E-Jets de Embraer—, con la sirena de
   * Boeing, o sin aviso sonoro (`null`).
   */
  readonly automatico: "autopilot disconnect" | "autopilot" | "sirena" | null;
  /**
   * **El motor parado**, en los que tienen pantallas: con el pitido de
   * precaución de Boeing, que es el de su mensaje ámbar ENG FAIL, o con la
   * campanada larga del juego donde no se ha encontrado cómo suena. En el
   * bimotor de pistón no suena nada —no tiene con qué—: ver `fallaElMotor` en
   * `game.ts` y el ADR 0027, enmienda H10e.
   */
  readonly motorParado: "pitido" | "campanada";
  /**
   * **El aviso de configuración de despegue**: lo que suena si se mete gas
   * para despegar con los flaps fuera de su rango de despegue. `null` si no
   * lo lleva **o si no se ha encontrado cómo suena**: un aviso suena como en
   * su tipo, o no se pone. La norma se lo pide a todo avión de transporte
   * (14 CFR 25.703), así que en esos el `null` es de sonido sin fuente, y su
   * ficha lo dice. Ver `AvisoDeConfiguracion` en `flight/flaps-de-despegue.ts`
   * y el ADR 0027, enmienda H14a.
   */
  readonly configuracionDeDespegue: "sirena" | "bocina" | null;
  /**
   * **La bocina del tren**: lo que la dispara según el manual de su tipo y
   * cómo pita, o `null` si no lo lleva **o si no se ha encontrado qué la
   * dispara o cómo suena**: un aviso suena como en su tipo, o no se pone. La
   * norma de transporte se la pide a todos (14 CFR 25.729 e), así que en ésos
   * el `null` es de fuente que falta, y su ficha lo dice. Suena en los cuatro
   * peldaños, por su vía y en el instante; ver `suenaLaBocinaDelTren` en
   * `flight/tren.ts` y el ADR 0027, enmienda H170.
   */
  readonly bocinaDelTren: BocinaDelTren | null;
  /**
   * **El aviso de sobrevelocidad**: cómo suena al pasar de la Vmo o del Mmo,
   * y si mira también los flaps y el tren, o `null` si no lo lleva **o si no
   * se ha encontrado cómo suena**: un aviso suena como en su tipo, o no se
   * pone. La norma se lo pide a todo reactor y a todo avión de turbina
   * (14 CFR 25.1303 c 1, y 23.1303 e hasta 2017), así que en ésos el `null`
   * es de fuente que falta, y su ficha lo dice. Suena en los cuatro
   * peldaños, por su vía y en el instante; ver
   * `porQueSuenaLaSobrevelocidad` en `flight/aviso-de-sobrevelocidad.ts` y
   * el ADR 0027, enmienda H176.
   */
  readonly sobrevelocidad: AvisoDeSobrevelocidad | null;
}

/**
 * Lo que suena en el avión que no lleva `avisosDeABordo` en su ficha: la
 * bocina de pérdida de una avioneta y nada más. Es la de los que no tienen
 * cajas que hablen —ver `avisosHablados`—, y en ellos lo demás lo dice la
 * instructora, sentada al lado. La campanada del motor parado solo suena
 * donde hay pantallas, y de éstos solo las tiene el helicóptero.
 */
export const AVISOS_DE_UNA_AVIONETA: AvisosDeABordo = {
  perdida: { suena: "bocina", voz: false },
  velocidadBaja: null,
  automatico: null,
  motorParado: "campanada",
  // Ni la avioneta, ni el fumigador, ni el bimotor de pistón: la norma que
  // lo pide es la de transporte, y el manual de la avioneta solo describe la
  // bocina de pérdida (Cessna 172S *Information Manual*, sección 7).
  configuracionDeDespegue: null,
  // Ni tren que meter: la avioneta y el fumigador lo llevan fijo.
  bocinaDelTren: null,
  /*
   * Ni aviso de sobrevelocidad: son de pistón y sin Vmo —su tope es la VNE,
   * la raya roja del anemómetro—, y la norma solo se lo pedía a los de
   * turbina y a los que tienen Vmo (14 CFR 23.1303 e, hasta 2017). El manual
   * de la avioneta no describe más aviso sonoro que la bocina de pérdida
   * (Cessna 172S *Information Manual*, sección 7).
   */
  sobrevelocidad: null,
};

/** Cómo suenan los avisos de a bordo de este avión. Ver `AvisosDeABordo`. */
export function avisosDeABordo(a: { readonly avisosDeABordo?: AvisosDeABordo }): AvisosDeABordo {
  return a.avisosDeABordo ?? AVISOS_DE_UNA_AVIONETA;
}

export interface AircraftConfig {
  id: string;
  /** Nombre visible. No se traduce: es un nombre propio. */
  name: string;
  /** Descripción corta, clave de i18n. */
  descriptionKey: string;

  /**
   * **La masa de la ficha**, kg: con la que se midieron sus prestaciones y la
   * de despegue de un vuelo típico del juego. Es la que decide en qué campo
   * cabe —ver `cabeEn`— y la que dimensiona lo que no cambia en vuelo: el
   * tren, los depósitos, si lleva pasaje.
   *
   * **La del avión que vuela es otra**: la de sin combustible más lo que lleve
   * en los depósitos, que baja al quemarlo. Ver `masaSinCombustible` y
   * `masaDe`.
   */
  mass: number;
  /**
   * **La masa sin combustible**, kg: el avión en orden de operaciones —con su
   * tripulación— y su carga, que es el pasaje con su equipaje, la bodega o lo
   * que lleve la tolva. Lo que pesa el avión que vuela es esto más lo que haya
   * en los depósitos. Ver `masaConCombustible` en `combustible.ts`.
   *
   * Pedido por Enrique, sobre cuánta pista hace falta: «como se hace en el
   * mundo real, según tipo de avión, peso, viento, etc., en cada momento».
   * La masa era la de la ficha y no bajaba al quemar (#91).
   *
   * **Cómo se ha elegido la carga**: la que deja el vuelo típico del juego
   * —la mediana de lo que se carga en todas sus rutas— con la masa de la
   * ficha, que es con la que se midió todo lo demás; o menos, si con esa
   * **algún vuelo pasaría del peso máximo al despegue de su clase** o la masa
   * sin combustible de la máxima de su clase donde se ha podido leer. Así
   * salen el JAZ 20, el JAZ 40 y el JAZ 60, entre un 5 y un 7 % por debajo de
   * su ficha en su vuelo típico. Cada ficha dice qué carga es. Lo comprueba
   * `peso.test.ts`.
   */
  masaSinCombustible: number;
  /**
   * **Lo que pesa ahora**, kg, si no es lo de la ficha. Solo lo llevan las
   * copias que hace `conMasa` —las del modelo de vuelo y las cuentas del día—;
   * las fichas de la flota, nunca. Se lee con `masaDe`.
   *
   * Va aparte y no encima de `mass` porque hay cosas que no adelgazan al
   * quemar: el tren se dimensiona con el peso de la ficha —ver
   * `resistenciaDelTren`— y los depósitos también.
   */
  readonly masaDeAhora?: number;
  /**
   * **Dónde va ahora el centro de gravedad**, m por detrás del centrado para
   * el que está ajustado su modelo —el de la carga de su ficha—, si no es
   * ese: positivo hacia la cola. Solo lo llevan las copias que hace
   * `conCentrado`; se lee con `centradoDe`. Ver `flight/centrado.ts`.
   */
  readonly centradoDeAhora?: number;
  /** Superficie alar, m². */
  wingArea: number;
  /** Envergadura, m. */
  wingSpan: number;
  /** Cuerda media aerodinámica, m. */
  chord: number;
  /**
   * Momentos de inercia en ejes cuerpo, kg·m², **con la masa de la ficha**: su
   * carga (`masaSinCombustible`) y su combustible (`mass` menos esa). Con otra
   * masa, ver `inerciasDelDia`.
   */
  inertia: { xx: number; yy: number; zz: number };
  /**
   * **Lo que mueve las inercias cada kilo de combustible**, m²: el cuadrado del
   * radio de giro de lo que se añade o se quita, por eje. `ΔI = Δm · r²`. Va
   * desde donde va el combustible —en un reactor, en las alas: lejos del eje
   * de alabeo, y en cabeceo según la flecha—, y no desde el avión entero. Sin
   * él, el combustible no mueve las inercias. Con su fuente en cada ficha;
   * ADR 0019, enmienda H118.
   */
  inerciaDelCombustible?: { readonly xx: number; readonly yy: number; readonly zz: number };
  /**
   * **Y cada kilo de carga** —pasaje y bodega, a lo largo del fuselaje—, m²,
   * contada desde la de la ficha. Solo cambia con la hoja de carga del hangar.
   * Sin él, la carga no mueve las inercias.
   */
  inerciaDeLaCarga?: { readonly xx: number; readonly yy: number; readonly zz: number };
  /** Empuje estático a nivel del mar, N. */
  maxThrust: number;
  /**
   * **Lo que cabe en los depósitos**, kg, si se ha leído de su hoja de tipo. Sin
   * decir, la proporción de su clase: ver `loQueCabe` en `combustible.ts`.
   */
  combustibleUtilizable?: number;
  /**
   * Cuántos motores lleva.
   *
   * Está en el modelo de vuelo como empuje total —lo que empuja es la suma— y
   * hace falta aparte para **la cabina**: un cuadro de mandos tiene una aguja
   * por motor, y cuatro agujas es la mitad de lo que hace que un avión grande
   * parezca un avión grande.
   */
  motores: number;
  /**
   * **Cómo llega la palanca a la profundidad**: por cables y varillas, o por
   * un ordenador. Decide qué sostiene el avión cuando quien vuela suelta la
   * palanca, y por eso qué hace la mano del teclado. Ver `flight/mano.ts`.
   *
   * - `convencionales`: la palanca mueve la profundidad y el compensador la
   *   descarga. Suelto y compensado, el avión **vuelve a la velocidad a la
   *   que se compensó**: es la estabilidad de velocidad que la norma exige a
   *   todo avión certificado —14 CFR 23.173 y 25.173: soltando poco a poco el
   *   mando, la velocidad vuelve a menos de un 10 % de la de compensación en
   *   subida, aproximación y aterrizaje—. Quitar gas lo baja a esa velocidad;
   *   ponerlo lo sube. «El gas, para subir o bajar; el morro, para la
   *   velocidad» (FAA, *Airplane Flying Handbook*, FAA-H-8083-3C).
   * - `electricos`: la palanca le pide al ordenador un cambio de trayectoria y,
   *   suelta, **el avión sostiene la trayectoria** y se compensa solo, sin
   *   estabilidad de velocidad: la ley normal de Airbus desde el A320 (FCOM,
   *   *Flight Controls — Normal Law — Pitch*) y la de los Embraer E2.
   */
  mandos: "convencionales" | "electricos";
  /**
   * **Dónde va cada motor**: su distancia al plano de simetría, en metros,
   * de izquierda a derecha y negativa a la izquierda. `[0]` en un monomotor.
   *
   * Mientras todos empujan igual da lo mismo, porque se anulan. **Con uno
   * parado es el número que manda**: el que queda empuja por un lado, el
   * parado frena por el otro, y el avión guiña hacia el parado con un par que
   * es ese empuje por esta distancia. Es lo que tiene que sujetar el timón, y
   * de ahí sale la Vmc. Ver `flight/motores.ts`.
   *
   * No es un número libre: tiene que decir lo mismo que el modelo que se
   * dibuja —`MOTOR`, `QUIEBRO` o `MOTORES` en `modelos/*.py`—, y lo comprueba
   * `motores.test.ts` leyendo el guion de cada uno.
   */
  motoresA: readonly number[];
  /**
   * **Hasta qué altura sostiene el motor la potencia de nivel del mar**, m, o
   * `null` en el que la pierde en cuanto sube.
   *
   * Un motor de pistón atmosférico pierde potencia en cuanto sube, porque le
   * entra menos aire; con turbocompresor, el turbo aprieta el aire de la
   * admisión hasta la presión de nivel del mar y la potencia se queda donde
   * estaba hasta su **altitud crítica**. Por encima, el turbo ya va a fondo y
   * el motor pierde como uno atmosférico. Ver `loQueDaElMotor`.
   *
   * **El turbohélice también la tiene, por otro camino: su régimen plano.** Su
   * turbina podría dar más de lo que se le deja —el par que aguantan la caja
   * reductora y la hélice—, así que al nivel del mar va limitada, y al subir
   * sostiene esa potencia hasta que el aire ya no le deja más. Es la misma
   * definición de la norma: «the maximum altitude at which, in standard
   * atmosphere, it is possible to maintain… a specified power» (14 CFR 1.1,
   * *critical altitude*), que no distingue motores. ADR 0027, enmienda H37c.
   */
  alturaCritica: number | null;
  /**
   * **Lo deprisa que pierde por encima de su altura crítica**: el exponente
   * de la densidad que le queda respecto a la de esa altura. Sin él, uno, que
   * es el del motor de pistón con turbo y lo que dicen las curvas del
   * TSIO-360-E del JAZ 40. Ver `loQueDaElMotor`.
   *
   * El turbohélice pierde más deprisa, y no es solo la turbina: lo que se
   * cuenta aquí es empuje, y arriba la hélice va con menos aire en cada pala.
   * Sin él el JAZ 50 subía a 32.000 ft a su peso máximo, y el suyo se queda en
   * 25.000 a 14.000 lb (ADR 0027, enmienda H37d).
   */
  caidaSobreLaCritica?: number;
  /**
   * **Si las hélices giran una contra otra.** Lo normal es que todas giren
   * igual, a la derecha vistas desde el asiento —«conventional, clockwise
   * rotation as viewed from the pilot's seat» (FAA, *Airplane Flying
   * Handbook*, FAA-H-8083-3C, p. 13-23)—; con `true`, las de la derecha giran
   * al revés, y el bimotor se queda **sin motor crítico**: «no engine is more
   * critical than the other» (p. 13-24). Ver `signoDelGiro` en
   * `world/giro-de-las-helices.ts`.
   */
  helicesContrarrotativas: boolean;
  /**
   * **Lo que frena un motor parado**, como área equivalente: `D = q·A`, m².
   * Ver `MotorParado`.
   */
  motorParado: MotorParado;
  /**
   * Velocidad de crucero de referencia, m/s. Sin `heliceSinEmpujeA`, modula
   * también la caída de empuje: ver `velocidadSinEmpuje`.
   */
  cruiseSpeed: number;
  /**
   * **A qué velocidad dejaría de empujar la hélice**, m/s: dónde llega a cero
   * la recta con la que `empujeLleno` hace caer el empuje de una hélice. Sin
   * decir, 2,4 veces el crucero.
   *
   * Hace falta cuando el crucero de la ficha es el de verdad y la recta, con
   * él, deja ir el avión a fondo más deprisa que el de verdad: el crucero y
   * el tope son dos números del mismo avión, y una sola cifra no puede dar
   * los dos. Ver el JAZ 50.
   */
  heliceSinEmpujeA?: number;
  /**
   * **La potencia útil de una hélice de paso variable**, W: la del motor —la
   * de todos— por el rendimiento de su hélice. Con ella el empuje deja de
   * caer en recta y sigue la ley de esa hélice: ver `parteDelEmpuje`.
   *
   * Sin decir, la hélice es de paso fijo, como la del 172: la recta de
   * `heliceSinEmpujeA`. Es un dato del avión y no del modelo: el gobernador de
   * una hélice de paso variable sostiene las vueltas, y el motor da su
   * potencia entera a cualquier velocidad; en una de paso fijo las vueltas, y
   * con ellas la potencia, suben con la velocidad. ADR 0027, enmienda H37a.
   */
  potenciaUtil?: number;
  /**
   * **La potencia al eje de sus motores**, W: la de todos juntos, la de su
   * placa al nivel del mar. Es de la que sale lo que gasta un avión de hélice,
   * porque un motor de hélice gasta por la potencia que da y no por lo que
   * empuja: ver `quemaPorSegundo` en `combustible.ts`.
   *
   * Sin decir, el avión gasta por el empuje, que es como gasta un reactor.
   * Distinta de `potenciaUtil`, que es esta por el rendimiento de la hélice y
   * solo la llevan las de paso variable. ADR 0027, enmienda H37h.
   */
  potenciaAlEje?: number;
  /**
   * **La potencia con la que se cruza**, fracción de la de nivel del mar: la
   * fila de la tabla de crucero de su manual con la que se planea un tramo.
   *
   * Sin decir, el 75 %, que es la de un manual de avioneta de pistón. Un
   * turbohélice no tiene fila del 75 %: su tabla va por crucero máximo,
   * económico y de más autonomía, y la del crucero de la ficha es la máxima.
   * Ver `velocidadDeCrucero` en `gas-que-toca.ts` y el JAZ 50. ADR 0027,
   * enmienda H37j.
   */
  potenciaDeCrucero?: number;
  /**
   * A qué altura se hace ese crucero, m.
   *
   * **La cifra de crucero de un avión es verdad arriba y no abajo**, y sin esta
   * segunda mitad la primera engaña: el peldaño de Guyrami enseñaba un avión de
   * fuselaje ancho que no pasaba de quinientos por hora, «cuando ese pájaro pasa
   * de los 800». Los dos números son del mismo avión —quinientos a ras de suelo,
   * ochocientos a once kilómetros— y lo que faltaba era la altura a la que se
   * cumple el segundo. Ver `punta` en `arcade.ts`.
   */
  alturaDeCrucero: number;
  /**
   * **Con qué reglas vuela**: mirando por la ventana o por instrumentos.
   *
   * No es una preferencia, es lo que el avión puede hacer. La avioneta de
   * escuela y el fumigador vuelan con reglas visuales —ni llevan con qué
   * volar dentro de una nube ni una licencia de escuela ni una de
   * fumigación lo piden—, y su techo queda por debajo de lo que la regla de
   * los vuelos por instrumentos pide entre las islas del oeste: el Teide más
   * seiscientos metros. Lo que hacen de verdad es ir por la costa, a la
   * altura que se pueda. El bimotor, el turbohélice y los reactores vuelan
   * por instrumentos, que es como vuela todo el que lleva pasaje.
   *
   * Cambia el plan: el margen sobre el relieve y el medio nivel del crucero.
   * Ver `MARGEN_VISUAL` en `ruta.ts` y `MEDIO_NIVEL` en `nivel-de-crucero.ts`.
   */
  reglasDeVuelo: "visual" | "instrumentos";
  /**
   * **Cómo va soplada la cabina**, o `null` si no va.
   *
   * No es un detalle de ficha: **es lo que decide a qué altura puede ir la
   * gente de dentro**. Por encima de unos tres mil metros el aire ya no da
   * para ir mucho rato sin oxígeno, y un avión sin presurizar que sube más
   * lo lleva en botellas; uno presurizado cruza a once mil con la cabina por
   * debajo de dos mil quinientos. Es la misma razón por la que sus
   * `alturaDeCrucero` son las que son.
   *
   * Ver `flight/cabina-presurizada.ts`, que es donde se convierte en la
   * altitud de cabina que se lee en el cuadro, y `Presurizacion`.
   */
  presurizacion: Presurizacion | null;
  /**
   * **Lo que frenan los aerofrenos abiertos del todo**: lo que suman al
   * coeficiente de resistencia. `null` en el que no los lleva.
   *
   * Son los paneles que se levantan encima del ala para frenar en el aire, y
   * los llevan los reactores: un ala limpia de avión de línea planea
   * diecisiete a uno, y sin algo que frene no hay forma de bajar deprisa sin
   * pasarse de velocidad. Es la mitad de la maniobra del descenso de
   * emergencia —ver `flight/despresurizacion.ts`— y la otra mitad es el gas al
   * ralentí.
   *
   * Los de hélice de esta flota no los llevan, y es verdad de su clase: ni un
   * turbohélice de diecinueve plazas ni una avioneta. Ellos frenan con la
   * hélice al ralentí, que ya frena mucho, y con el tren.
   *
   * **En el aire levantan resistencia y nada más.** En el avión de verdad
   * también quitan algo de sustentación, y el ala la recupera con un poco más
   * de ángulo; eso en vuelo aquí no está, y lo que se nota —cuánto más deprisa
   * se baja— sale igual. **En tierra es al revés**: lo que importa es la
   * sustentación que matan. Ver `frenosDeTierra`.
   */
  aerofrenos: number | null;
  /**
   * **Los frenos de tierra**: los mismos paneles, todos y del todo, al tocar.
   * `null` en el que no los lleva.
   *
   * En vuelo, la palanca saca solo los paneles de fuera y a medias —el tope de
   * vuelo—; en tierra se levantan todos hasta arriba, y para lo que sirven no
   * es tanto para frenar con el aire como para **matar la sustentación**: un
   * reactor que toca a su Vref con los flaps de aterrizaje todavía lleva en el
   * ala las tres cuartas partes de su peso, y una rueda que no carga no frena.
   * Con los paneles arriba el peso pasa a las ruedas y los frenos muerden. Por
   * eso se arman antes de aterrizar y salen solos al tocar.
   *
   * - `resistencia`: lo que suman al coeficiente de resistencia, del todo
   *   arriba. Un panel de un 15 % de cuerda en la mitad de la envergadura,
   *   levantado a cincuenta o sesenta grados, es una placa contra el aire: del
   *   orden de siete centésimas sobre el ala entera, unas tres veces lo que
   *   frenan en el tope de vuelo.
   * - `sustentacion`: la parte de la sustentación del ala que se pierde, del
   *   todo arriba. Rompen la corriente encima de los flaps, que es donde está
   *   casi toda la sustentación de más; se quedan las raíces y las puntas.
   *
   * Ver `flight/frenada.ts` y `flight/palanca-de-aerofrenos.ts`.
   */
  frenosDeTierra: { resistencia: number; sustentacion: number } | null;
  /**
   * **Cómo frenan sus ruedas.** Ver `FrenosDelTipo` en `flight/frenada.ts`.
   *
   * No es el mismo número para los seis, y no lo era: un freno de avioneta
   * sin antideslizante, uno de carbono con antideslizante modulado y las
   * dieciséis ruedas de un cuatrimotor frenan distinto, y frenan distinto en
   * mojado sobre todo.
   */
  frenos: FrenosDelTipo;
  /**
   * **Si lleva autofreno**: el selector LO, MED y MAX que se arma antes de
   * aterrizar. Los dos reactores, como cualquier avión de línea; ni el
   * turbohélice de diecinueve plazas ni las avionetas lo llevan.
   */
  autofreno: boolean;
  /**
   * **Qué cantos de la carrera de aterrizaje dice quien no vuela**, o `null`
   * si ninguno.
   *
   * Los dice quien vigila (PM) al tocar, y cada fabricante tiene los suyos:
   * no son de una caja, son del procedimiento de la tripulación, y suben por
   * la escalera como «V one» o «gear up». Ver `contarLaCarrera` en `game.ts` y
   * `DE_LA_CARRERA` en `audio/cabina.ts`.
   *
   * - `boeing`: los del procedimiento normal de Boeing, *Landing Roll* —
   *   «speedbrakes up» o «speedbrakes not up» y «sixty knots»—. Los canta el
   *   JAZ 120, de la clase del 747. Fuente: el FCOM del 747-400, NP.21.53.
   * - `embraer`: los de los E-Jets, que en la carrera no cantan nada: el SOPM
   *   de Embraer (3-40) pone acciones —mirar los ground spoilers, la reversa
   *   y la velocidad— y ningún canto. Es el JAZ 90, de la clase del E170. Ver
   *   `CANTOS_DE_LA_CARRERA` en `audio/cabina.ts`.
   * - `null` en los demás. En los de hélice no hay nada que cantar de esto:
   *   unas llamadas de memoria, o las de otro fabricante, serían enseñar algo
   *   que luego habría que desaprender.
   *
   * Y la misma familia dice qué canta además en la carrera de **despegue**,
   * que también es de su procedimiento: los ochenta nudos del E-Jet, por
   * ahora. Ver `CANTOS_DEL_DESPEGUE` en `audio/cabina.ts` (H44a).
   */
  cantosDeLaCarrera: "boeing" | "embraer" | null;
  /**
   * **Qué TCAS lleva, si lleva alguno.** `null` si ninguno.
   *
   * El TCAS es el aparato que escucha los transpondedores de los aviones de
   * alrededor, los pinta en la pantalla de navegación y avisa —*traffic,
   * traffic*— cuando uno se acerca de verdad. Y no lo lleva todo el mundo: lo
   * lleva quien la norma obliga a llevarlo, que es justo lo que hay que poder
   * reconocer el día que se suba uno a una cabina.
   *
   * - **TCAS II** en los reactores y en el turbohélice. La OACI obliga a
   *   llevar ACAS II a todo avión de turbina de más de 5 700 kg o con más de
   *   diecinueve pasajeros (Anexo 6, parte I; en Europa, Reglamento
   *   1332/2011). Da el aviso de tráfico y además la maniobra para apartarse,
   *   el RA. El JAZ 60 pasa la raya por el peso: es un Beech 1900D de 7.766
   *   kg. Con los 5.600 del Twin Otter se quedaba debajo, y llevaba el TCAS I.
   * - **TCAS I**, ninguno ahora. Es el que exige la norma de EE. UU. para los
   *   de turbina de pasaje de diez a treinta plazas por debajo de esa raya
   *   (14 CFR 135.180), y **solo avisa** —el tráfico, dónde y a qué altura—
   *   sin dar maniobra.
   * - **Ninguno** en la avioneta de escuela, el fumigador y el bimotor de
   *   pistón. Ninguna norma se lo pide y ninguno lo lleva de serie: en ellos
   *   el tráfico se busca por la ventanilla y se oye por la radio.
   *
   * Fuente de los dos primeros: *Introduction to TCAS II Version 7.1*, FAA,
   * 2011, y la guía ACAS II de EUROCONTROL. Ver `flight/tcas.ts`.
   */
  tcas: EquipoTcas | null;
  /**
   * **Si su transpondedor emite el ADS-B**: dice él solo, una vez por segundo
   * como poco, quién es, dónde está (de su GPS), a qué altura y a qué
   * velocidad, y eso es lo que recogen las antenas en tierra de las
   * aplicaciones de seguir aviones (FAA, AIM 4-5-7; 14 CFR 91.227 (d) y (e)).
   *
   * Lo lleva quien la norma obliga y quien se sabe que sale así de fábrica:
   *
   * - **Sí**, en los de más de 5.700 kg: en Europa lo exige desde junio de 2020
   *   el Reglamento de Ejecución 1207/2011, art. 5.5, con la redacción del
   *   2017/386, a los aviones de ala fija de más de 5.700 kg o más de 250 kt
   *   que vuelan IFR. Son el JAZ 60 y los tres reactores.
   * - **Sí**, en el fumigador: los tres paquetes de aviónica de fábrica de Air
   *   Tractor marcan «ADS-B Out» (hoja «Ag Aircraft Avionics», pág. 4), el
   *   mismo papel que da su transpondedor.
   * - **No** en la avioneta, el bimotor de pistón ni el Twin Otter: ninguna
   *   norma de España ni de Paraguay se lo pide (la DINAC pide el transpondedor
   *   con altitud, R 91, 91.845, y no el ADS-B), y no se ha encontrado que lo
   *   lleven de serie. El Seneca III lleva un transpondedor de modo C sin él.
   *
   * Ver el ADR 0014, enmienda H199, y el porqué `adsb` en
   * `flight/porques-de-cabina.ts`.
   */
  adsB: boolean;
  /**
   * **Si lleva avisos que hablan**: el radioaltímetro que canta la altura en
   * la toma y el avisador de terreno (GPWS o TAWS).
   *
   * Es lo que decide si en el peldaño de cabina se oye «five hundred… fifty…
   * ten» o «terrain, pull up», y la regla es la de la casa: un aviso sonoro
   * solo se pone en un avión que lo llevaría. Ver `DE_LOS_AVISADORES` en
   * `audio/cabina.ts`.
   *
   * La pérdida, la velocidad baja y el automático **no cuelgan de aquí**: un
   * avión con terreno que habla puede avisar la pérdida con una bocina o con
   * el sacudidor de palanca, sin voz. Van en `avisosDeABordo`.
   *
   * - **Sí**, el turbohélice de diecinueve plazas y los dos reactores. El TAWS
   *   de clase A es obligatorio en todo avión de turbina con seis asientos de
   *   pasaje o más (14 CFR 135.154), y el de un avión de línea lleva además
   *   la cuenta de altura del radioaltímetro.
   * - **No**, la avioneta de escuela, el fumigador y el bimotor de pistón.
   *   Ninguna norma se lo pide y no lo llevan: en ellos la altura se mira en
   *   el altímetro, la pérdida la avisa una bocina y quien canta la toma es
   *   la persona sentada al lado. En el juego, la instructora.
   */
  avisosHablados: boolean;
  /**
   * **Si su avisador de terreno lleva el botón TERR INHIBIT**, y con qué base
   * de pistas. Sin él, ninguno.
   *
   * Es el que apaga la mirada de delante del TAWS —la precaución y el aviso de
   * delante y el relieve de la pantalla— al llegar a un campo que no está en
   * su base de datos, y deja encendidos los modos básicos. Ver
   * `flight/inhibir-terreno.ts`.
   *
   * Va solo en el avión cuyo equipo tiene fuente: el JAZ 50, con el MK VI de
   * su equipo de serie. Los reactores y el 1900D también llevan TAWS, pero de
   * cuál y de cómo se llama su botón no hay aquí fuente leída, y ninguno de
   * ellos cabe en la única pista del juego que no está en la base, la de la
   * granja (ADR 0027, enmienda H14d).
   */
  terrInhibit?: TerrInhibit;
  /**
   * **Los modos 3 y 5 de su avisador de terreno**: *don't sink* después de
   * despegar y *glideslope* por debajo de la senda del ILS, con los números
   * de la caja que lleva. Sin él, ninguno: el avión sin avisador, y el que lo
   * lleva pero sin una fuente que diga cómo avisa. Ver `flight/modos-3-y-5.ts`
   * y el ADR 0027, enmienda H175.
   */
  modosDelAvisador?: ModosDelAvisador;
  /**
   * **El modo 4 de su avisador de terreno**: *too low gear*, *too low flaps*
   * y *too low terrain* cerca del suelo sin estar puesto para aterrizar, con
   * los sobres de la caja que lleva. Sin él, ninguno: el avión sin avisador, y
   * el que lo lleva sin una fuente que diga con qué números avisa el suyo. Va
   * solo con el modo 3, que es quien lleva la fase de despegue de la caja. Ver
   * `flight/modo-4.ts` y el ADR 0027, enmienda H226.
   */
  modo4DelAvisador?: Modo4;
  /**
   * **El modo 7 de su avisador**, la cortante de viento que detecta al entrar
   * en ella: «windshear» tres veces cuando el aire le quita al avión más
   * pendiente de la que puede recuperar. Sin él, ninguno: el avión sin
   * avisador, y el que lo lleva sin una fuente que diga que el suyo lo tiene,
   * que no todas las cajas lo traen. Ver `flight/modo-7.ts` y el ADR 0027,
   * enmienda H244.
   */
  modo7DelAvisador?: true;
  /**
   * **Cómo suenan su pérdida, su velocidad baja y su automático**, en el avión
   * que lleva cajas que hablan. Sin él, los de una avioneta. Ver
   * `AvisosDeABordo`.
   */
  avisosDeABordo?: AvisosDeABordo;
  /**
   * **Los números que canta su radioaltímetro en la toma**, en pies, o `null`
   * en el avión sin caja que los cante.
   *
   * No hay una cuenta para todos: los números son un menú del avisador de
   * terreno, y cada tipo —y cada operador— lleva la suya. Aquí va la de su
   * clase, con la fuente al lado de cada avión, y solo lo que la fuente dice:
   * un número que su clase no canta no se canta. Ver `laCuentaDe` en
   * `flight/avisos-de-altura.ts`.
   */
  cuentaDeLaToma: readonly PiesDeLaCuenta[] | null;
  /**
   * **Si esa cuenta se canta solo sin ILS delante**, en las aproximaciones de
   * no precisión.
   *
   * Es la del avión cuya cuenta no sale de su manual sino de la norma del
   * TAWS, que la pide así: «Descent of the airplane to 500 feet above the
   * terrain or nearest runway elevation (voice callout "Five Hundred") during
   * a non-precision approach» (FAA, AC 23-18, 2000, §3.d, sobre el
   * TSO-C151a). Con un ILS delante esa norma no pide nada, y cantarlo ahí es
   * enseñar una llamada que ese avión no tiene por qué dar. Ver `soloSinIls`
   * en `flight/avisos-de-altura.ts` y `tieneIls` en
   * `world/sendas-publicadas.ts`.
   */
  cuentaSoloSinIls: boolean;
  /**
   * **Si su avisador canta *minimums*** al llegar a la altura de decisión.
   *
   * No es de las llamadas que pide la norma del TAWS sino de las que elige
   * quien lo instala —«Altitude Call Outs "Approaching Minimums," or other
   * features not required by TSO-C151a» (FAA, AC 23-18, 2000, §7.o.(8))—,
   * así que va con la fuente de su clase o no va. Sin ella, a la altura de
   * decisión lo dice quien va sentado al lado, que es la instructora. Ver
   * `loDiceElAvion` en `audio/cabina.ts`.
   */
  cantaLosMinimos: boolean;
  /**
   * **Cómo se oscurecen las ventanillas del pasaje**, o `null` sin pasaje.
   *
   * - `persiana`: la de siempre, de plástico, que sube y baja cada uno con la
   *   mano. Para despegar y aterrizar se sube —se la pide la tripulación—, y
   *   en crucero se baja quien quiera.
   * - `electrocromica`: sin persiana; el cristal se oscurece con un botón, en
   *   cinco pasos. Es la del 787 y la del 777X, los de largo radio de esta
   *   generación. Para despegar y aterrizar **la tripulación las aclara todas
   *   a la vez** desde su panel, y el pasajero no puede cambiarlas.
   *
   * El porqué de las dos cosas es el mismo: que se vea fuera si pasa algo —un
   * motor, fuego— y que los ojos estén hechos a la luz de fuera si hay que
   * salir. No se explica en cada vuelo; se ve pasar. Ver
   * `world/cabina-de-pasaje.ts`.
   */
  ventanillas: "persiana" | "electrocromica" | null;
  /**
   * **Cómo va el pasaje por dentro, si no es de un pasillo.** Solo lo dice el que
   * tiene su cabina hecha: el JAZ 110, tres, tres y tres con dos pasillos y una
   * pantalla en cada respaldo. El JAZ 120 también tiene dos pasillos de verdad,
   * pero su cabina no está dibujada, y por no decirlo se queda como estaba. Ver
   * `world/cabina-333.ts`.
   */
  disposicionDelPasaje?: "3-3-3";
  /**
   * **El ala que se dobla**, en el avión cuya ala se ve doblarse desde la
   * ventanilla; sin poner, en los demás.
   *
   * Pedido por Enrique, que ha volado mucho de pasajero: «en los grandes y
   * modernos, el ala que se dobla vista desde la ventanilla mientras dentro
   * casi no se nota». En vuelo las puntas suben con la carga y en tierra
   * caen; con las ráfagas se doblan de más y oscilan.
   *
   * - `porG`: cuánto sube la punta por cada g de carga, m, desde como está en
   *   tierra parado, que es como la dibuja el modelo.
   * - `hz`: la frecuencia de su primer modo de flexión, con la que oscila.
   *
   * La cifra que hay publicada es la del 787: en el ensayo de carga última de
   * 2010 sus puntas subieron **unos 7,6 m (25 pies) al 150 % de la carga
   * máxima** (Boeing, 28-3-2010); con la carga límite de un avión de
   * transporte, 2,5 g (14 CFR 25.337), eso es 7,6 / 3,75 = **2,03 m por g**,
   * un 6,7 % de su semienvergadura de 30,06 m. Es del mismo orden que la que
   * dan la NASA y Boeing para un ala así en crucero, alrededor del 10 % de la
   * semienvergadura (Nguyen et al., AIAA Aviation 2014), que no dice desde qué
   * forma la mide; se toma la del ensayo, que sí lo dice.
   *
   * Para el A320 y el 747 no hay cifra publicada que se pueda citar, así que
   * se escala desde esa con la cuenta de una viga: con la misma deformación en
   * la raíz y el mismo espesor relativo, la flexión partida por la
   * semienvergadura va con el alargamiento (`δ/L ∝ L/h ∝ b²/S`). El del 787,
   * alrededor de diez. Ver `flexionEscalada` en `world/ala-que-se-dobla.ts`,
   * que es donde se comprueba la cuenta.
   *
   * Las frecuencias, en la horquilla que da Airbus para el primer modo de
   * flexión del ala de un avión de línea, «generalmente entre 1,1 y 1,5 Hz»
   * (patente US 8.649.919 B2, 2014): el ala corta, en el extremo rígido; la
   * larga, en el blando.
   */
  alaQueSeDobla?: { readonly porG: number; readonly hz: number };
  /**
   * **Vmo**: velocidad indicada máxima, en nudos.
   *
   * Es un límite de **estructura**: lo que aguanta un fuselaje es presión
   * dinámica, y eso es justo lo que mide el anemómetro. Manda abajo, donde el
   * aire es denso. Ver `flight/limites.ts`.
   */
  vmoKt: number;
  /**
   * Lo más rápido que se puede ir **con el tren fuera**, en nudos indicados.
   *
   * Es un límite distinto del de la estructura entera y mucho más bajo: unas
   * compuertas y unas patas metidas en la corriente aguantan bastante menos
   * que el fuselaje. En un avión de línea son unos doscientos setenta nudos
   * contra los trescientos sesenta y cinco del avión limpio.
   *
   * Existe porque el juego ya enseña la mitad de esta lección —el tren frena—
   * y le faltaba la otra mitad: **el tren también se rompe**. Ir a trescientos
   * con las patas fuera no es solo ineficiente, es pasarse de lo que aguantan.
   *
   * En los que no lo meten no hay límite que dar: sus patas están calculadas
   * para todo su rango. Ver `trenRetractil`.
   */
  vleKt: number;
  /**
   * **La VFE de cada muesca de flaps**, en nudos indicados: lo más rápido que
   * se puede ir con los flaps en esa posición.
   *
   * Una cifra por muesca **sacada**, en el orden de `muescasDeFlaps` sin su
   * cero —recogidos no hay tope de flaps—; vacía en el que no los lleva. La
   * última es la de aterrizaje y es siempre la más baja.
   *
   * **Era un solo número, y un solo número mentía.** Con el JAZ 90 a ciento
   * setenta y tres nudos y la primera muesca, la instructora pedía
   * recogerlos: su único tope era el de los flaps de aterrizaje. En un avión
   * de verdad los topes van en una placa de la cabina, uno por posición, y la
   * primera de un reactor de ese tamaño aguanta doscientos cincuenta: es un
   * flap que apenas baja y casi todo sale hacia atrás. Solo la de aterrizaje
   * obliga a ir despacio.
   *
   * Cada ficha lleva la placa del tipo real cuyas muescas copia, y la fuente
   * al lado. Donde el avión de verdad no tiene una muesca intermedia, la placa
   * se lee **por grados**, que es como están escritas: «de diez a treinta,
   * ochenta y cinco» vale para la de veinte. Ver `vfeEn` en `limites.ts`.
   */
  vfePorMuesca: readonly number[];
  /**
   * **Si sube los flaps solo cuando se pasa de su tope**: el alivio de carga
   * de los flaps, *flap load relief*.
   *
   * Lo llevan los reactores de línea. En el 737, con los flaps de aterrizaje
   * y la velocidad un nudo por encima de su placa, los flaps suben a la muesca
   * anterior **sin que la palanca se mueva**, y vuelven a bajar solos en
   * cuanto la velocidad cae por debajo; el 747-400 hace lo mismo con sus dos
   * últimas posiciones. Es el avión protegiéndose de quien se pasa, que es
   * justo la consecuencia que hay que enseñar: no se rompe nada, pero el
   * avión deja de hacer lo que se le pidió hasta que se le pide bien.
   *
   * Una avioneta no lo lleva: sus flaps los mueve un motor eléctrico y nadie
   * vigila la velocidad por ella. Ahí la consecuencia es otra —ver
   * `flight/carga-de-flaps.ts`—.
   */
  alivioDeFlaps: boolean;
  /**
   * **Mmo**: el Mach máximo.
   *
   * Es un límite **aerodinámico** —por encima, el aire se comprime sobre el ala
   * y el avión hace cosas feas— y manda arriba, donde el frío baja la velocidad
   * del sonido. En una avioneta de hélice no se alcanza jamás y va puesto de
   * todas formas: la ficha dice lo que es el avión, no lo que le va a pasar.
   */
  mmo: number;
  /**
   * **A qué velocidad se vuela con turbulencia**: la de maniobra en los
   * pequeños y la de penetración de turbulencia en los de línea, con la masa
   * si su manual la da por pesos. Ver `flight/velocidad-en-turbulencia.ts`.
   *
   * **`null` es «no se ha leído en una fuente»**, y entonces no se pide: el
   * juego no enseña una cifra que alguien tenga que desaprender. Cada ficha
   * dice al lado de dónde sale la suya, o por qué no la lleva.
   */
  enTurbulencia: VelocidadEnTurbulencia | null;
  /**
   * Velocidad de aproximación, m/s. **Vref.**
   *
   * A la que hay que cruzar el umbral. Es el número que más veces estropea un
   * aterrizaje y el que menos se dice: rápido, el avión no quiere posarse y se
   * come la pista; lento, se cae los últimos metros.
   *
   * Va por aeronave porque **es** de la aeronave: sale de su velocidad de
   * pérdida, y una avioneta y un avión grande no se parecen en nada aquí.
   *
   * **Es la de la masa de la ficha** (`mass`). La que se vuela es la del peso
   * de ese día, con la raíz de la masa: `vrefDelDia`, con la que el juego pinta
   * la marca, cuenta la final y juzga la toma desde la enmienda H114 del ADR
   * 0027. En el modelo sencillo de Guyrami no, porque allí lo más despacio que
   * vuela el avión sale de esta cifra y no se mueve con la masa.
   */
  approachSpeed: number;
  /**
   * **Su masa máxima al aterrizar**, kg, en el avión cuya ficha pesa menos:
   * la que dice su categoría de aproximación, que se cuenta con la Vref a esa
   * masa y no a la del día (PANS-OPS; FAA, InFO 23001). Sin ella, la de la
   * ficha. Ver `vrefDeSuCategoria`.
   */
  masaMaximaAlAterrizar?: number;
  /**
   * **A qué se vuela el circuito de tráfico**, m/s.
   *
   * No es la de crucero ni la de aproximación: es la de ir despacio y
   * configurado alrededor de una pista, con los flaps del viento en cola
   * fuera. Faltaba, y sin ella nadie decía a qué se vuela la vuelta: el
   * piloto del banco subía con el gas a tope y hacía el viento en cola de
   * Los Rodeos con el JAZ 90 a doscientos treinta nudos, que viran con tres
   * kilómetros de radio, y se metía en las estribaciones de Anaga. Ningún
   * circuito dibujado aguanta eso, y ningún piloto de verdad lo vuela así.
   *
   * Las dos cotas son de verdad:
   *
   * - **Por arriba, el tope de su categoría** en PANS-OPS (OACI, Doc 8168):
   *   la categoría sale de la velocidad a la que se cruza el umbral —A por
   *   debajo de 91 nudos, B hasta 120, C hasta 140, D hasta 165— y el
   *   circuito visual no pasa de 100, 135, 180 y 205 nudos respectivamente.
   *   Y nunca por encima de la VFE de los flaps de aterrizaje —la última de
   *   `vfePorMuesca`—, que el circuito se vuela con flaps.
   * - **En la práctica, bastante menos**: el viento en cola de un avión de
   *   línea se vuela a la de maniobra de sus flaps intermedios, que en los
   *   manuales de los fabricantes queda treinta o cuarenta nudos por encima
   *   de Vref; el de una avioneta de escuela, a los ochenta y pico nudos de
   *   siempre.
   *
   * Un número por avión, como la Vref, y con el mismo motivo: el de verdad
   * depende del peso de ese día. Lo sujeta `velocidad-de-circuito.test.ts`.
   */
  velocidadDeCircuito: number;
  /**
   * **El gas de la subida de su manual**, de 0 a 1, en la hélice que no sube a
   * fondo. Sin él, a fondo. Ver `gasDeSubida` en `gases-automaticos.ts`.
   */
  gasDeSubida?: number;
  /**
   * Velocidad de decisión, m/s. **V1.**
   *
   * El último instante de la carrera en que todavía queda pista para
   * detenerse. Pasada, el despegue está comprometido: se vuela, aunque algo
   * vaya mal, porque ya no hay dónde parar.
   *
   * Por eso el freno deja de ofrecerse justo aquí, y no cuando las ruedas se
   * despegan del suelo. La desaparición del botón **es** la explicación de
   * qué significa V1, y llega antes de que haga falta entenderla.
   *
   * En un avión de línea es un número calculado para cada despegue —peso,
   * pista, temperatura—. Aquí es uno por aeronave, que es todo lo que este
   * simulador puede sostener honestamente.
   */
  decisionSpeed: number;
  /**
   * Velocidad de rotación, m/s. **Vr.**
   *
   * La velocidad a la que se tira de los mandos para levantar el morro. Es, de
   * todas las uves, la única que un piloto de avioneta usa cada vez que vuela
   * —V1 es de aviones grandes—, y es además la que se puede enseñar sin
   * palabras: llega el momento, se marca en la pantalla, y lo que hay que
   * hacer es tirar.
   *
   * Cincuenta y cinco nudos en un 172 de verdad, que son veintiocho metros por
   * segundo. Va un par por encima de la de decisión, como en el avión real: se
   * pasa el punto de no retorno y enseguida se rota.
   */
  rotationSpeed: number;
  /**
   * **La V2 que publica su tipo**, m/s indicados, a la masa de la ficha
   * (`mass`), con sus flaps de despegue. Solo en los que tienen una cifra con
   * su masa y su fuente; con otro peso va con la raíz de la masa, como la Vr.
   * En los demás sale de su norma, y en todos nunca baja de los suelos de la
   * norma con el avión del modelo. Ver `conUnMotor` y el ADR 0027, enmienda
   * H10e.
   */
  takeoffSafetySpeed?: number;
  /**
   * **De la rodadura a la distancia de despegue**, la de su manual, si lo
   * publica con las dos cifras al lado. Sin ella, la de su clase: ver
   * `deRodarADespegar` en `carrera.ts`.
   */
  readonly deRodarADespegar?: number;
  /**
   * La batalla: del tren de morro al principal, en metros.
   *
   * **Es lo que decide cómo gira en el suelo**, y no estaba. El radio de un
   * avión rodando sale de la misma geometría que el de un coche —`R = batalla /
   * tan δ`—, así que con la misma cuenta para los seis, un 747 giraba igual que
   * una avioneta: medido, los seis daban 45°/s con un tercio de palanca y
   * radios de 5,6 a 8,5 metros, el de fuselaje ancho incluido, y a fondo
   * pivotaban a 72°/s clavándose en el sitio.
   *
   * Con la batalla de cada uno, el radio y el ritmo salen correctos solos y no
   * hace falta ningún tope escrito a mano. Los números son los publicados de su
   * clase: 1,65 m un 172, 7,21 un Beech 1900D, 11,5 un E-170, 25,6 un 747. El
   * biplano es de rueda atrás y su batalla se mide del principal a la de cola,
   * que es lo que gobierna su giro.
   *
   * Ver `esteGiro` en `fdm.ts`.
   */
  batalla: number;
  /** Distancia del centro de gravedad al tren, m. */
  gearHeight: number;
  /**
   * **A qué altura va el ala sobre el centro de gravedad**, m, en los ejes del
   * avión: positiva por encima, la del ala alta; negativa, la del ala baja.
   *
   * Es lo que mira el efecto suelo, que depende de la altura del ala sobre el
   * suelo y no de la del centro: con las ruedas en la pista el ala del JAZ 20
   * va a 2,6 m y la del JAZ 40, a 1,5, con el mismo tren. Ver
   * `flight/efecto-suelo.ts`.
   *
   * **Es la del dibujo** (`modelos/*.py`), como el tren: la altura media de
   * la superficie del ala pesada por lo que mide vista desde arriba, que es
   * donde sustenta, y no la de la raíz ni la de la punta. Así el diedro cuenta
   * lo que cuenta y un winglet, de canto, no pesa. En el biplano, la de los
   * dos planos juntos, cada uno por su planta. Lo comprueba
   * `efecto-suelo.test.ts` contra el `.glb`.
   */
  alturaDelAla: number;
  /**
   * **La cola en T**, si la lleva: a qué altura va el plano horizontal sobre
   * el suelo con el avión parado, y cuánto por detrás del ala, m (del cuarto
   * de la cuerda media del ala al del plano). Una cola en T va por encima del
   * aire que el ala echa hacia abajo y nota menos el suelo: ver
   * `loQueNotaLaCola` en `efecto-suelo.ts`. Sin ella, la cola es baja, como
   * la del 747 del que sale el picado.
   */
  colaEnT?: { readonly altura: number; readonly brazo: number };
  /**
   * **Por dónde apoya el avión al levantar el morro en el suelo**: cuánto va
   * por detrás del centro de gravedad el eje de la rueda principal de más
   * atrás, m.
   *
   * Un avión que rota gira sobre esas ruedas, que se quedan en el asfalto, y
   * su centro de gravedad **sube**. El modelo de vuelo lo giraba sobre el
   * centro de gravedad a `gearHeight` del suelo, así que al levantar el morro
   * las ruedas de atrás se hundían en la pista: el 787 a sus 9,7°, 0,38 m,
   * medido en el juego; el 747 a sus 12,5°, 0,77 sobre su dibujo colocado
   * como lo coloca el juego, porque apoya en el bogie de la panza, cuatro
   * metros por detrás. Ver `alturaSobreLasRuedas` en `flight/apoyo.ts`.
   *
   * **Es la del dibujo**, `modelos/*.py`, que pone el tren donde lo tiene su
   * tipo, y `apoyo.test.ts` la compara con el `.glb`. No es el brazo con el
   * que el peso carga las ruedas principales, `mainGearAft`: en un bogie, el
   * eje de atrás va medio bogie por detrás de su centro, y el 747 apoya en el
   * de la panza, no en el centro de los cuatro.
   *
   * **Negativo en el de rueda de cola**: sus principales van por delante del
   * centro, que es lo que lo sienta en la de cola. Ver `actitudEnTresPuntos`.
   */
  mainWheelsAft: number;
  /**
   * **Lo que va por detrás del centro de gravedad el centro del tren
   * principal**, m: el brazo con el que su peso carga esas ruedas, que es el
   * par que el timón tiene que vencer para levantar el morro. Ver
   * `brazoDelTren` en `flight/apoyo.ts`.
   *
   * Sin decir, `mainWheelsAft`: con un eje por pata, el apoyo y el centro son
   * el mismo punto. Hace falta en un bogie, que apoya en su eje de atrás y
   * carga en su centro, y en el 747, cuyas cuatro patas reparten el peso entre
   * las del ala y las de la panza. Sale del dibujo, como `mainWheelsAft`; y
   * con ella la carga de la rueda de morro, que es este brazo partido por la
   * batalla.
   */
  mainGearAft?: number;
  /**
   * **La actitud en tres puntos**, rad: el cabeceo con las principales y la
   * rueda de cola en el suelo y el avión parado. Solo la lleva el de rueda de
   * cola, y con ella el modelo de vuelo lo sienta en la de cola —ver
   * `momentoDelTren` en `fdm.ts`— y lo coloca así al ponerlo en el suelo.
   *
   * Es también su `maxGroundPitch`: más allá, la cola no baja.
   */
  actitudEnTresPuntos?: number;
  /**
   * Si el tren se mete.
   *
   * No lo lleva todo el mundo, y esa es media lección: meter las patas cuesta
   * peso, piezas y averías, y por debajo de cierta velocidad no compensa. Un
   * entrenador de escuela y un fumigador las llevan al aire a propósito.
   * Ver `flight/tren.ts`.
   */
  trenRetractil: boolean;
  /**
   * A cuánto sobre el suelo se mete el tren, m. `null` si no se mete.
   *
   * **Y esto es por tipo, no un número para todos**, que es como estaba: una
   * constante de trescientos metros en `game.ts` con la explicación de que es
   * «la altura a la que un despegue deja de poder volver a la pista». El
   * razonamiento es bonito y mezcla dos cosas distintas — la altura del viraje
   * imposible y el momento de meter el tren— y no es lo que se hace en ningún
   * avión.
   *
   * Lo que se hace, y es lo que hay que poder reconocer el día que se vea de
   * verdad:
   *
   * - **Transporte** —turbohélice y reactores—: «positive rate, gear up». El
   *   tren entra a los pocos segundos de despegar, en cuanto el variómetro
   *   dice que se sube. Un avión de línea no vuela trescientos metros con las
   *   patas fuera: sobrepasaría su propia velocidad de tren.
   * - **Avioneta retráctil**: cuando ya no queda pista donde posarse delante.
   *   Es la regla que se enseña en escuela, y son decenas de metros, no
   *   cientos: mientras haya asfalto por delante el tren es un seguro, y en
   *   cuanto no lo hay pasa a ser un lastre.
   *
   * Y por eso no es el mismo número: un JAZ 40 sale de una pista corta y
   * pasa un buen rato con pista debajo; un reactor se va de la suya en
   * segundos.
   */
  meteElTrenA: number | null;
  /**
   * **Lo que tarda el tren en salir y en entrar**, s; `null` en el de tren
   * fijo.
   *
   * Eran diez segundos para todos y en los dos sentidos, puestos largos a
   * propósito «para que se note que tarda». Y eso enseñaba un avión que no
   * existe: el bimotor de pistón tardaba lo de un avión de línea, y quien lo
   * vuela lo notó —«tarda mucho en ponerse y quitarse; creo que en los
   * aviones tarda poco»—. Lo que hay que aprender, que el tren se pide antes
   * de necesitarlo, ya lo enseña el estado de en medio del cuadro mientras se
   * mueve; no hace falta alargarlo.
   *
   * Dos números y no uno porque son dos maniobras: al salir ayudan el peso y
   * el aire, y al entrar los dos están en contra. Donde el manual de la clase
   * da una sola cifra para las dos, se pone la misma en las dos. Cada ficha
   * dice de dónde sale la suya. Ver `mueveElTren` en `flight/tren.ts`.
   */
  tardaElTren: TardaElTren | null;
  /**
   * Cabeceo máximo con las ruedas en el suelo, rad. Lo impone la geometría
   * del tren: más allá, la cola toca. Sin este límite el avión rota hasta
   * ponerse de pie en la pista y se queda en pérdida sin llegar a despegar.
   */
  maxGroundPitch: number;
  /**
   * Y cuánto puede bajar el morro con las ruedas en el suelo, rad. Negativo.
   *
   * **También por avión, que era un número para todos.** Había un `-0.035`
   * suelto en el modelo de vuelo —dos grados— mientras el tope de morro arriba
   * sí salía de la ficha. Dos grados en una avioneta de ocho metros son diez
   * centímetros de pata; en un reactor de treinta y uno, **treinta y siete**, y
   * eso no es una pata comprimiéndose: es la rueda de morro dentro del
   * asfalto. Medido con el avión parado en Tenerife Sur: el JAZ 90 hundido
   * 0,37 m y el JAZ 120, 0,20.
   *
   * Con las tres ruedas apoyadas, la actitud de un avión de tren triciclo la
   * fija su geometría y no se puede elegir. Lo único que da algo de juego es
   * **la pata de morro comprimiéndose al frenar**, y eso es un palmo largo de
   * recorrido, no dos grados.
   *
   * Así que el número sale de una cuenta y no de un gusto: el recorrido que se
   * le admite a la pata, partido por lo que la rueda de morro está adelantada
   * respecto al centro. Cuanto más largo el avión, menos grados — que es justo
   * lo contrario de tratarlos a todos igual.
   */
  minGroundPitch: number;
  /**
   * **Hasta dónde baja el morro cuando su rueda no ha salido**, rad, negativo:
   * el cabeceo al que, girando sobre las principales, lo primero que no es
   * tren —la panza del morro— llega a la pista. **Es la del dibujo**, como el
   * tope de cola: la mide `sin-rueda-de-morro.test.ts` en el `.glb`.
   *
   * Solo lo lleva el avión que tiene el ejercicio del tren de morro que no
   * sale (#90), y por eso es opcional: sin él no se le ofrece. Ver
   * `ponerSinRuedaDeMorro` en `fdm.ts`.
   */
  morroSinRueda?: number;
  /**
   * **A qué cabeceo tocan la pista las palas** con la rueda de morro en su
   * pozo, rad, negativo morro abajo: girando sobre las principales, una pala
   * abajo llega al suelo antes que la panza en los que llevan las hélices
   * por delante y bajas. Medido en su dibujo (`sin-rueda-de-morro.test.ts`).
   * Lo mira el juego para doblarlas: ver `world/palas-dobladas.ts` y el ADR
   * 0014, enmienda H233.
   */
  palasTocanA?: number;
  /**
   * **Las ruedas del tren principal**: cuántas son, con freno cada una, y a
   * qué distancia del eje va el centro de cada pata, m —la media vía de su
   * dibujo, la `VIA` de su `.py`—. Solo la lleva el avión que tiene el
   * ejercicio del reventón (#90), y por eso es opcional: sin ella no se le
   * ofrece. Ver `ponerNeumaticoReventado` en `fdm.ts`.
   */
  ruedasPrincipales?: { readonly cuantas: number; readonly mediaVia: number };
  /**
   * **Hasta qué velocidad se puede probar la extensión de emergencia** del
   * tren, m/s indicados: la de su manual. Más deprisa, el aire no deja caer
   * las patas, y el manual lo prohíbe. Solo la lleva el avión del ejercicio
   * del tren de morro (#90).
   */
  extensionDeEmergenciaHasta?: number;
  /**
   * **Si lleva flaps.**
   *
   * Casi todos, y no todos: un biplano fumigador de esta clase lleva alerones
   * en sus dos alas y nada más. Donde no los hay no hay palanca, ni botón, ni
   * reloj, ni regla en el cuadro, ni el tutor los pide —igual que el tren
   * fijo no lleva palanca de tren, ver `trenRetractil`—: un mando que se
   * pulsa y no mueve nada en el ala enseña que los mandos son decoración, y
   * un reloj que marca diez grados con el ala quieta enseña que los relojes
   * mienten.
   */
  llevaFlaps: boolean;
  /**
   * Sustentación y resistencia extra con flaps a tope. Cero en el que no los
   * lleva: no hay nada que las dé.
   */
  flapsLift: number;
  flapsDrag: number;
  /**
   * **Lo que suman los flaps a la sustentación en cada muesca**, con el mismo
   * ángulo de ataque, si no es la recta de `flapsLift` con la palanca. Una
   * cifra por muesca sacada, en el orden de `muescasDeFlaps` sin su cero; la
   * última, la de aterrizar, es `flapsLift`. Ver `sustentacionDeLosFlaps` en
   * `flaps.ts`.
   */
  sustentacionPorMuesca?: readonly number[];
  /**
   * **Lo que lleva en el borde de ataque**, si lleva algo: slats o Krueger, y
   * el ángulo de pérdida que le dan en cada muesca, rad, una cifra por muesca
   * sacada como `vfePorMuesca`. Salen con la palanca de flaps, que es como
   * salen en los reactores de la flota. Sin él, la pérdida es la de `aero` con
   * cualquier muesca: un ala sin nada en el borde de ataque no gana ángulo.
   * Ver `anguloDePerdida` en `flaps.ts`.
   */
  bordeDeAtaque?: {
    readonly dispositivo: "slats" | "krueger";
    readonly perdidaPorMuesca: readonly number[];
  };
  /**
   * **Los grados de los flaps en cada muesca de la palanca**, empezando por el
   * cero de recogidos. Una cifra por muesca, o ninguna en el que no los lleva.
   *
   * **Y cuántas cifras, cuántas muescas tiene su palanca**: cuatro en casi
   * toda la flota y tres en el 1900D, que va arriba, a 17,5° y a 35°. Ver
   * `muescasDeLaPalanca` en `flaps.ts`.
   *
   * No son los mismos en toda la flota, y por eso están aquí: el primer tope
   * de un reactor son cinco grados casi sin ángulo —el flap sale hacia atrás
   * por sus carriles— y el de una avioneta son diez. La regla de flaps del
   * cuadro los rotulaba 0, 10, 20 y 30 para los seis, y eso en un avión de
   * línea era enseñar un tope que no tiene.
   *
   * Tienen que decir lo mismo que las `muescas` del modelo —ver
   * `flaps_moviles` en `modelos/exterior.py`—, y lo comprueba
   * `world/flaps-del-modelo.test.ts` leyendo el `.glb`.
   */
  muescasDeFlaps: readonly number[];
  /**
   * **Lo que tardan los flaps de arriba abajo**, en segundos.
   *
   * La palanca va de un golpe; los flaps, no. Los de una avioneta los mueve un
   * motor eléctrico pequeño y tardan unos segundos por muesca; los de un avión
   * de línea son hidráulicos, más grandes y con carriles más largos, y tardan
   * bastante más. Es la lección del tren otra vez: **se piden antes de
   * necesitarlos**. Ver `flight/flaps.ts`.
   */
  tardanLosFlaps: number;
  /**
   * **Cuándo recoge los flaps de despegue**, si su manual lo dice: por encima
   * de qué altura sobre el suelo, en pies, y de qué indicada, en nudos. Sin
   * ella, la regla de su clase. Ver `comoSeRecogen` en
   * `flight/flaps-de-despegue.ts`.
   */
  recogeLosFlaps?: { readonly pies: number; readonly kt: number };

  /**
   * **Cuánto tarda el motor en dar lo que pide el gas**, s, subiendo y
   * bajando: del ralentí al 95 % del empuje de despegue y del empuje de
   * despegue a que le quede el 5 %. Cero, al instante, que es lo del pistón.
   * Es de su motor y va con la fuente en cada ficha. Ver
   * `respuesta-del-motor.ts` y el ADR 0034.
   */
  respuestaDelMotor: RespuestaDelMotor;

  appearance: AircraftAppearance;
  sound: AircraftSound;
  aero: AeroCoefficients;
  /**
   * **Y si es un helicóptero, la ficha de su rotor.** Con ella el juego vuela
   * el modelo del helicóptero y no el de los aviones, y dibuja su silueta; lo
   * de ala de esta ficha queda solo para lo que el juego pregunta por debajo
   * —la escala de la cámara, el depósito— y va puesto para que no estorbe. Ver
   * `flight/helicoptero-en-el-juego.ts` y el ADR 0026.
   */
  helicoptero?: FichaDeHelicoptero;
  /**
   * **Si lleva flotadores**, y entonces el agua no es un percance. Ninguno de
   * la flota los lleva todavía: los del Tujuju son el #185, y posarse en el
   * agua es una lección aparte. Los flotadores de emergencia de un
   * helicóptero de mar no cuentan: son para un amerizaje forzoso, que termina
   * el vuelo igual. Ver `percanceEnElAgua` en `flight/percance.ts`.
   */
  flotadores?: boolean;
}

/**
 * JAZ 20 *Pykasu* — avioneta de escuela, ala alta, cuatro plazas.
 *
 * Es la aeronave de partida: estable, indulgente, entra en pérdida avisando.
 * Los números están en el orden de magnitud de una avioneta ligera real:
 * pérdida sobre 25 m/s (~49 kt) y crucero sobre 60 m/s (~117 kt).
 *
 * **Se llamaba «Óga 172»**, y eso era un problema, no un detalle: ciento
 * setenta y dos es el número de una avioneta de escuela que existe, y puesto
 * delante de un ala alta de cuatro plazas **cita** a una — exactamente la
 * asociación que este proyecto había decidido evitar, escrita en la ficha.
 * *Pykasu* es la paloma. Ver `flota.ts` y #69.
 */
export const PYKASU: AircraftConfig = {
  id: "jaz-20",
  name: nombreEnteroDe("jaz-20"),
  descriptionKey: "aircraft.pykasu.description",
  mass: 1100,
  /*
   * **743 kg de avión y 221 de gente**: el peso en vacío estándar del 172R
   * —1.639 lb en su manual de vuelo— con la instructora, quien vuela y una
   * criatura detrás. Con más, el vuelo más largo que tiene en el juego
   * —Estigarribia a Pettirossi, 128 kg de combustible— pasaría de las 2.450 lb
   * de su peso máximo, que es lo que le pasa a un 172 de verdad: con cuatro
   * adultos no se llenan los depósitos.
   */
  masaSinCombustible: 964,
  /*
   * **53 galones US utilizables** de los 56 de sus dos depósitos (manual de
   * vuelo del 172R, Cessna, 1996, rev. 7, sección 1, «Fuel Capacity»), a 6 lb
   * el galón de gasolina de aviación: 318 lb. Era la proporción de su clase,
   * 154 kg.
   */
  combustibleUtilizable: Math.round(53 * 6 * 0.45359237),
  wingArea: 16.2,
  wingSpan: 11.0,
  chord: 1.5,
  inertia: { xx: 1290, yy: 1830, zz: 2900 },
  /*
   * Empuje estático, N.
   *
   * Se probó a bajarlo a dos mil doscientos, que es la relación empuje-peso
   * de una Cessna 172 de verdad —0,19 contra el 0,24 de aquí— y **empeoró lo
   * que estaba bien**: con dos mil seiscientos la rodadura de despegue mide
   * doscientos setenta y nueve metros contra los doscientos noventa y tres
   * reales, y bajándolo el avión tardaba veinticinco segundos y medio en
   * rotar en vez de los diecinueve de verdad. Lo que está pasado no es el
   * empuje: es el ascenso justo después de rotar, y eso se arregla en cómo
   * cae el empuje con la velocidad, no aquí.
   */
  maxThrust: 2600,
  /*
   * **160 hp**, el Lycoming IO-360-L2A del 172R a 2.400 vueltas (*Model 172R
   * Information Manual*, «Performance - Specifications»): de lo que sale lo
   * que gasta. Ver `potenciaAlEje`.
   */
  potenciaAlEje: 160 * 745.7,
  motores: 1,
  // Cables y varillas, como toda avioneta de escuela: compensada, vuelve a su
  // velocidad. Ver `mandos`.
  mandos: "convencionales",
  motoresA: [0],
  alturaCritica: null,
  helicesContrarrotativas: false,
  /*
   * La hélice de paso fijo de una avioneta de escuela, de un metro noventa: un
   * disco que en molinete frena como el del bimotor, y que no se puede poner
   * en bandera. Solo cuenta si algún día se para en el aire: ver `sin-motor.ts`.
   */
  motorParado: { molinete: 0.3, bandera: null, autoBandera: false },
  cruiseSpeed: 60,
  /*
   * Tres mil metros: un monomotor de escuela sin presurizar cruza entre dos mil
   * quinientos y tres mil quinientos, y por encima el motor atmosférico se
   * queda sin aire.
   */
  alturaDeCrucero: 3000,
  reglasDeVuelo: "visual",
  presurizacion: null,
  aerofrenos: null,
  /*
   * **Frenos de disco de avioneta, sin antideslizante.** Tres décimas y media
   * en seco con el pie a fondo, que con el ala todavía sosteniendo el avión al
   * tocar deja una media de dos décimas de g: lo del manual de un 172 (575 ft
   * de rodadura a 2.550 lb). Y en mojado lo que un pie con cuidado le saca a
   * la rueda sin bloquearla: el escalón casi modulado de la 25.109.
   */
  frenos: { enSeco: 0.35, psi: 50, antideslizante: 0.5 },
  frenosDeTierra: null,
  autofreno: false,
  cantosDeLaCarrera: null,
  tcas: null,
  adsB: false,
  avisosHablados: false,
  cuentaDeLaToma: null,
  cuentaSoloSinIls: false,
  cantaLosMinimos: false,
  ventanillas: null,
  // 163 nudos: la Vne de un entrenador ligero. El Mach no lo ve en su vida.
  vmoKt: 163,
  vleKt: 85,
  /*
   * Diez, veinte y treinta: la placa de un entrenador de ala alta de esta
   * clase, la del Cessna 172S —manual de vuelo, sección 2, límites de
   * velocidad—: 110 nudos con diez grados y 85 de diez a treinta. En la
   * esfera, el arco blanco acaba en 85.
   */
  vfePorMuesca: [110, 85, 85],
  alivioDeFlaps: false,
  mmo: 0.3,
  /*
   * **La VA de su manual, por pesos**: 99 nudos indicados a 2.450 lb, 92 a
   * 2.000 y 82 a 1.600 (POH del 172R, 172RIM, rev. 7, figura 2-1, p. 2-4; y la
   * ficha EASA IM.A.051, número 11, p. 6: «Maneuvering 99 Knots IAS»). Y es la
   * de turbulencia: «Maximum Recommended Turbulent Air Penetration Speed», las
   * mismas tres cifras (p. 4-5). La lleva en una placa junto al anemómetro,
   * «MANEUVERING SPEED - 99 KIAS» (p. 2-14), no en la esfera.
   */
  enTurbulencia: {
    cual: "maniobra",
    porPeso: [
      { masa: 2450 * LIBRA, kt: 99 },
      { masa: 2000 * LIBRA, kt: 92 },
      { masa: 1600 * LIBRA, kt: 82 },
    ],
    kt: null,
    bajoEl100: null,
    mach: null,
    enLaPlaca: true,
  },
  // 33 m/s son 119 km/h, que es la corta final de un 172 de verdad.
  approachSpeed: 33,
  // 80 nudos: el viento en cola de un 172 de escuela, justo por debajo de su
  // tope de flaps.
  velocidadDeCircuito: 80 * 0.514444,
  decisionSpeed: 26,
  // 28 m/s son 55 nudos: la velocidad de rotación de un 172 de verdad.
  rotationSpeed: 28,
  batalla: 1.65,
  gearHeight: 1.4,
  // La del dibujo: ver `alturaDelAla`.
  alturaDelAla: 1.22,
  // Apoyo al rotar: el eje de las principales, 0,36 m por detrás del centro de
  // gravedad: `MAINS_Z` y `centro_de_gravedad` en `modelos/jaz-20-pykasu.py`.
  mainWheelsAft: 0.36,
  trenRetractil: false,
  // Tren fijo: un entrenador de escuela lleva las patas al aire a propósito.
  meteElTrenA: null,
  tardaElTren: null,
  /*
   * **16,1°, medidos en su dibujo y no del fabricante**: Cessna no publica a
   * qué actitud toca la cola de un 172. Es la actitud a la que, girando sobre
   * las principales, lo más bajo de la cola de `modelos/jaz-20-pykasu.py` llega
   * al suelo (`apoyo.test.ts`). Eran 12° sin fuente, cuatro por debajo de su
   * propia cola. Ver la enmienda H10b del ADR 0027.
   */
  maxGroundPitch: 16.1 * (Math.PI / 180),
  // 3,3 m de morro y diez centímetros de pata: 1,7°.
  minGroundPitch: -0.030,
  llevaFlaps: true,
  flapsLift: 0.55,
  flapsDrag: 0.06,
  // Diez, veinte y treinta: los tres topes del flap ranurado de una avioneta
  // de escuela de ala alta. Los mueve un motor eléctrico, tres segundos por
  // muesca.
  muescasDeFlaps: [0, 10, 20, 30],
  tardanLosFlaps: 9,
  /*
   * **Despega con 10° y los recoge a 60 nudos**: «Normal takeoffs are
   * accomplished with wing flaps 0°-10°… If 10° wing flaps are used… left down
   * until all obstacles are cleared and a safe flap retraction speed of 60 KIAS
   * is reached» (Cessna 172S *Information Manual*, rev. 5, 2004, pp. 4-24 y
   * 4-25). La altura no la da: «hasta librar los obstáculos». **Doscientos
   * pies, sin fuente**, para que el paso no caiga encima de la rotación.
   */
  recogeLosFlaps: { pies: 200, kt: 60 },
  appearance: {
    // La librea de la casa sin el sol en la cola: una avioneta de escuela
    // lleva el logotipo, como la de un aeroclub, pero no se viste de
    // compañía aérea.
    ...LIBREA,
    blades: 2,
  },
  /*
   * **Al instante**, como el gas: un pistón pasa del ralentí a pleno «relatively
   * rapid» (FAA-H-8083-3C, 16-3), en lo que tarda la mezcla en llegar al
   * cilindro. La inercia que se oye es la de la hélice, y la pone el sonido.
   */
  respuestaDelMotor: { subida: 0, bajada: 0 },
  sound: {
    engine: "piston",
    cylinders: 4,
    idleRpm: 700,
    maxRpm: 2700,
    growlHz: 300,
    growlRise: 320,
    // Tren fijo y flaps de motor eléctrico, que en un ala alta de escuela se
    // oye zumbar detrás del asiento. Sin limpias, sin APU y sin más aire que
    // el de las tomas.
    ruidos: {
      tren: 0,
      flaps: "electricos",
      limpias: false,
      apu: false,
      aire: "nada",
      aislamiento: 0.15,
    },
  },
  aero: {
    cl0: 0.28,
    clAlpha: 5.1,
    alphaStall: 0.28, // ~16°
    cd0: 0.031,
    oswald: 0.76,
    cyBeta: -0.31,
    cm0: 0.04,
    cmAlpha: -0.9,
    cmQ: -12.4,
    cmElevator: 0.42,
    clBeta: -0.09,
    clP: -0.48,
    clAileron: 0.075, // ~73°/s a fondo: lo que rueda una avioneta de escuela
    cnBeta: 0.075,
    cnR: -0.1,
    cnRudder: 0.028,
    cnAileron: -0.004,
  },
};

/**
 * Mainumby — biplano fumigador.
 *
 * Más potencia, más resistencia y mucho más ágil en alabeo. Vuela despacio
 * sin caerse, que es lo que hace falta para pasar rasante sobre un cultivo.
 *
 * *Mainumby* es el colibrí: trabaja bajo, entre las plantas, y se queda
 * quieto en el aire. Para un fumigador no hay mejor nombre. Antes se llamaba
 * Kuarahy, pero esa raíz está tomada por Kuarahy-memby, la ardilla de Granja
 * Óga, y dos personajes con el mismo nombre se confunden en vídeo.
 */
export const MAINUMBY: AircraftConfig = {
  id: "jaz-25",
  name: nombreEnteroDe("jaz-25"),
  descriptionKey: "aircraft.mainumby.description",
  mass: 1500,
  /*
   * El biplano con su piloto y la tolva. Su peso en vacío no se ha podido
   * leer en una fuente, así que no se reparte: es la carga con la que su vuelo
   * típico sale con la masa de la ficha, muy por debajo de las 4.500 lb del
   * Ag Cat. Lo que lleva la tolva no se suelta en este juego.
   */
  masaSinCombustible: 1315,
  /*
   * **Los 80 galones US** con los que su manual da los 242 NM de alcance
   * (manual del piloto del G-164A, Grumman American, 1977; ver su ficha en
   * `ficha-tecnica.ts`), a 6 lb el galón: 480 lb. Era la proporción de su
   * clase, 210 kg.
   */
  combustibleUtilizable: Math.round(80 * 6 * 0.45359237),
  wingArea: 24.0,
  wingSpan: 12.5,
  chord: 1.7,
  inertia: { xx: 1600, yy: 2400, zz: 3600 },
  /*
   * **El radial de 450 hp con su hélice de velocidad constante**, la del Ag Cat
   * G-164A: un Pratt & Whitney R-985 con una Hamilton Standard 2D30 —«ACFT TYPE
   * CERTIFICATE SHOWS THAT A HAMILTON STANDARD PROPELLER M/N 2D30/6101A-12-13-14
   * IS INSTALLED», del expediente de la NTSB que cita la Aviation Safety
   * Network; la CAA de Nueva Zelanda, TAR 2/21B/3, da la 2D30 o la 2D40 para
   * la serie—. Es la de contrapesos y gobernador del Beaver, del mismo motor:
   * sostiene las vueltas, y el radial da sus 450 hp a cualquier velocidad.
   *
   * Llevaba la recta de la hélice de paso fijo, 5.200 N que acababan en 2,4
   * veces su crucero, y con ella iba a fondo a 111 nudos y subía 455 ft/min a
   * las 4.500 lb del Ag Cat. Con su hélice, el 70 % de sus 450 hp: va a fondo a
   * 124 nudos —el de 450 hp, a 147 mph, 128 nudos (*Plane & Pilot*, «Gulfstream
   * American Super Ag-Cat», 2010)— y sube, a esas 4.500 lb, unos 750 ft/min
   * en la cuenta, donde las revistas le dan entre 1.080 y 1.800.
   *
   * El empuje parado baja a 4.500 N para que ruede lo mismo que rodaba: los
   * 615 ft de su manual a 4.500 lb (ver `deRodarADespegar`). ADR 0027,
   * enmienda H37c. Estuvo en 4.700 mientras el combustible se contó con el
   * empuje parado, porque con 4.500 el vuelo local llamaba «minimum fuel» a
   * los 25 minutos; desde que se cuenta con la potencia (`potenciaAlEje`), el
   * empuje parado vuelve a ser solo lo que rueda. Enmienda H37h.
   */
  maxThrust: 4500,
  potenciaUtil: 0.7 * 450 * 745.7,
  // Los 450 hp del R-985 del G-164A: de lo que sale lo que gasta. Ver `potenciaAlEje`.
  potenciaAlEje: 450 * 745.7,
  motores: 1,
  mandos: "convencionales",
  motoresA: [0],
  alturaCritica: null,
  helicesContrarrotativas: false,
  // La hélice grande del radial, de velocidad constante pero sin bandera: más
  // disco y nada con qué pararla de canto.
  motorParado: { molinete: 0.5, bandera: null, autoBandera: false },
  cruiseSpeed: 55,
  // Dos mil quinientos: el trabajo de un avión así se hace mucho más abajo, y
  // lo que sube es para ir de un campo a otro.
  alturaDeCrucero: 2500,
  reglasDeVuelo: "visual",
  presurizacion: null,
  aerofrenos: null,
  /*
   * **Y frena menos, porque es de rueda de cola.** Frenando fuerte, un avión
   * con la rueda detrás se va de morro o se cruza: se frena con cuidado y la
   * rodadura la pone la poca velocidad a la que toca.
   */
  frenos: { enSeco: 0.3, psi: 50, antideslizante: 0.5 },
  frenosDeTierra: null,
  autofreno: false,
  cantosDeLaCarrera: null,
  tcas: null,
  adsB: true,
  avisosHablados: false,
  cuentaDeLaToma: null,
  cuentaSoloSinIls: false,
  cantaLosMinimos: false,
  ventanillas: null,
  // Un biplano lento: 130 nudos y se queda muy lejos del Mach.
  vmoKt: 130,
  vleKt: 80,
  // Sin flaps no hay placa: ver `llevaFlaps`.
  vfePorMuesca: [],
  alivioDeFlaps: false,
  mmo: 0.28,
  /*
   * **Sin velocidad de turbulencia**: la ficha FAA del Ag Cat, la 1A16, no se
   * ha podido leer, ni su manual. Sin fuente no se pide ninguna.
   */
  enTurbulencia: null,
  approachSpeed: 29,
  // 70 nudos: un cuarto por encima de su Vref, como la avioneta de escuela.
  // No lleva flaps, así que el único tope es el de su categoría.
  velocidadDeCircuito: 70 * 0.514444,
  decisionSpeed: 24,
  rotationSpeed: 26,
  /*
   * **De la carrera a los cincuenta pies, la de su tipo**: el G-164A de 450 hp
   * a 4.500 lb, a nivel del mar y en día estándar, rueda 615 ft y pasa los
   * cincuenta pies a 1.170 (*Ag-Cat Pilot's Handbook*, Grumman American, 1977,
   * «G-164A 450 HP Takeoff Data»). Llevaba la de su clase, 1,8.
   */
  deRodarADespegar: 1170 / 615,
  batalla: 5.4,
  gearHeight: 1.8,
  // La del dibujo: ver `alturaDelAla`.
  alturaDelAla: 0.53,
  /*
   * **Las principales, 0,20 m por delante del centro de gravedad**, que es lo
   * que lo sienta en su rueda de cola: el peso queda detrás de ellas. Estaban
   * 0,18 por detrás, como en un triciclo, y parado descansaba a nivel con la de
   * cola casi un metro en el aire (#187). Es la cifra de su dibujo
   * (`modelos/jaz-25-mainumby.py`): el manual del Ag Cat da su margen de
   * centrado, de 122,0 a 125,4 pulgadas de su datum, pero no dónde van las
   * ruedas.
   */
  mainWheelsAft: -0.2,
  /*
   * **12°, sin fuente del fabricante: medidos en su dibujo.** Es la actitud a
   * la que apoya la rueda de cola girando sobre las principales —4,84 m por
   * detrás de ellas y 1,03 más alta—. No se ha encontrado la del Ag Cat ni en
   * su manual de 1977 ni en lo que se cita de su hoja de tipo FAA 1A16.
   */
  actitudEnTresPuntos: Math.atan(1.03 / 4.84),
  trenRetractil: false,
  // Tren fijo: un fumigador trabaja bajo y no le compensa el peso ni la avería.
  meteElTrenA: null,
  tardaElTren: null,
  /*
   * **Su actitud en tres puntos**: más allá, la cola no baja. Eran 15° sin
   * fuente, y con el avión apoyado en las principales la rueda de cola se
   * metía 0,23 m en el suelo.
   */
  maxGroundPitch: Math.atan(1.03 / 4.84),
  // Con la cola levantada rueda a nivel sobre las principales, y bajar el
  // morro de ahí clava la hélice. Poco juego a propósito.
  minGroundPitch: -0.020,
  /*
   * **No lleva flaps**: las dos alas tienen alerones y nada más, que es lo que
   * tiene un biplano fumigador de esta clase —y su modelo, que no los tiene—.
   * Tenía palanca, botón, reloj y un cuarto de sustentación de más, y con los
   * flaps de los otros cinco bajando en el ala, en éste se veía la aguja en
   * diez grados con el ala quieta.
   *
   * Quitárselos al modelo de vuelo no le cambia la toma: su `approachSpeed`
   * ya era 1,3 veces la pérdida **limpia** —29 contra 22,2 m/s—, que es la
   * regla con la que cruza el umbral un avión sin flaps. Lo comprueba
   * `prestaciones.test.ts`.
   */
  llevaFlaps: false,
  flapsLift: 0,
  flapsDrag: 0,
  muescasDeFlaps: [],
  tardanLosFlaps: 0,
  appearance: {
    // Biplano de trabajo, hélice de tres palas, y vestido como en su
    // ilustración: fuselaje crema, alas, anillo del capó y rayas en
    // terracota, y la cola verde. Sin el sol ni la firma: un fumigador no se
    // viste de compañía. Iba entero en ocre, y un avión entero en ocre se lee
    // naranja.
    ...LIBREA,
    blades: 3,
  },
  /*
   * **Al instante**, como el gas: un pistón pasa del ralentí a pleno «relatively
   * rapid» (FAA-H-8083-3C, 16-3), en lo que tarda la mezcla en llegar al
   * cilindro. La inercia que se oye es la de la hélice, y la pone el sonido.
   */
  respuestaDelMotor: { subida: 0, bajada: 0 },
  sound: {
    // Radial de fumigador: más cilindros, más lento y mucho más grave. Es el
    // golpeteo que uno reconoce sin verlo pasar.
    engine: "radial",
    cylinders: 7,
    idleRpm: 550,
    maxRpm: 2100,
    growlHz: 190,
    growlRise: 210,
    // Ni tren que se mueva ni flaps: lo que suena es el radial, el aire en
    // los tirantes y una cabina de chapa que no aísla de nada.
    ruidos: {
      tren: 0,
      flaps: null,
      limpias: false,
      apu: false,
      aire: "nada",
      aislamiento: 0.05,
    },
  },
  aero: {
    cl0: 0.35,
    clAlpha: 5.4,
    alphaStall: 0.31, // ~18°, el biplano aguanta más
    cd0: 0.055, // dos alas y muchos tirantes: paga en resistencia
    oswald: 0.7,
    cyBeta: -0.36,
    cm0: 0.05,
    cmAlpha: -1.05,
    cmQ: -14.0,
    cmElevator: 0.52,
    clBeta: -0.07,
    clP: -0.55,
    clAileron: 0.13, // alerones en las cuatro semialas: más ágil, no el doble
    cnBeta: 0.082,
    cnR: -0.12,
    cnRudder: 0.036,
    cnAileron: -0.007,
  },
};

/**
 * JAZ 40 *Panambi* — bimotor ligero de ala baja, seis plazas.
 *
 * El tercer peldaño de la flota y el primero con **dos motores**, que es lo
 * que enseña: una silueta con dos góndolas en el ala se reconoce a un
 * kilómetro y es de las primeras cosas que aprende a mirar quien mira aviones.
 * *Panambi* es la mariposa — dos alas grandes y vuelo tranquilo.
 *
 * ## De dónde sale cada número
 *
 * Y ésta es la diferencia con los dos primeros, que se escribieron a ojo y se
 * comprobaron después: **este avión nació con el banco delante**. Cada
 * coeficiente sale de una cuenta o de una banda medida, y las diecisiete
 * comprobaciones de `prestaciones.test.ts` lo miden entero — pérdida, crucero,
 * planeo, ascenso, carrera de despegue y los cinco modos propios.
 *
 * - **`clAlpha`** de la línea sustentadora con su propio alargamiento, 7,45:
 *   `2π/(1+2/(AR·e))` da 4,67. La cuenta está validada contra el Navion, que
 *   predice 4,38 donde el informe mide 4,44. Ver `referencia.ts`.
 * - **`cmAlpha`** de un margen estático del 16 % de la cuerda: `−0,16·clAlpha`.
 *   El Navion vuela al 15,4 % y una ligera de escuela anda entre el 10 y el 20.
 * - **`clP`** de la proporción que comparten los dos aviones de referencia:
 *   el Navion sale a `clAlpha/10,8` y el JAZ 20 a `clAlpha/10,6`. Aquí, 10,7.
 * - **`clAileron`** de la regla de la casa: `clAileron/|clP| · 2V/b` entre 60 y
 *   80 grados por segundo, que es lo que rueda una ligera — y lo que rueda el
 *   Navion con sus recorridos certificados, 72.
 * - **`cd0`** más bajo que el del JAZ 20 porque este avión mete las patas:
 *   veintiséis milésimas contra treinta y una.
 * - Los laterales, dentro de la banda de los dos de referencia. Ver la
 *   comparación de `referencia.test.ts`.
 *
 * El empuje se eligió **midiendo**: con cinco mil ochocientos newtons subía a
 * seis metros y medio por segundo, que es régimen de avión de transporte
 * ligero y no de bimotor de seis plazas. Con cinco mil, cinco.
 *
 * Y eso era con la recta de la hélice de paso fijo, que a la velocidad de
 * subir le quitaba empuje. Con su hélice de paso variable (`potenciaUtil`,
 * H37a) los mismos cinco mil suben 7,2 m/s, 1.410 ft/min: los 1.340 del
 * Seneca II a su peso máximo (*Plane & Pilot*) son unos 1.390 a esta masa.
 */
export const PANAMBI: AircraftConfig = {
  id: "jaz-40",
  name: nombreEnteroDe("jaz-40"),
  descriptionKey: "aircraft.panambi.description",
  mass: 2000,
  /*
   * **Las 4.000 lb de masa máxima sin combustible del Seneca II**: su ficha
   * de tipo, la FAA A7SO, lo dice al revés —«all weight in excess of 4000 lb
   * must be fuel»—. Con la pesada de fábrica de su manual, 3.112,8 lb vacío,
   * caben quien pilota y tres más: es lo que lleva la hoja de carga de su
   * ficha (`hoja-de-carga.ts`, H235). Con el vuelo más largo del juego llega
   * justo a sus 4.570 lb al despegue, 2.073 kg: el peso le deja 259 kg de
   * combustible donde el plan pide 315 (ver `loQueDejaElPeso` y la enmienda
   * H37h del ADR 0027).
   */
  masaSinCombustible: 1814,
  wingArea: 19.0,
  wingSpan: 11.9,
  chord: 1.6,
  /*
   * Las inercias, escaladas del JAZ 20 por masa y por tamaño: crecen con el
   * peso y con el cuadrado de la distancia a la que está repartido, y en un
   * bimotor parte de ese peso son dos motores **colgados del ala**, que es lo
   * que dispara la de alabeo frente a la de un monomotor del mismo peso.
   */
  inertia: { xx: 3400, yy: 4200, zz: 6800 },
  maxThrust: 5000,
  motores: 2,
  mandos: "convencionales",
  // A dos metros cuarenta y cinco del eje, que es `MOTOR` en su modelo.
  motoresA: [-2.45, 2.45],
  /*
   * **Dos Continental TSIO-360-E de seis cilindros, con turbo**, el de la
   * derecha un LTSIO-360-E que gira al revés: los del Seneca II (FAA, ficha de
   * tipo A7SO; Continental, *TSIO-360 Series Engine Operator's Manual*,
   * X30583, 2011, sección II: seis cilindros, 200 hp a 2575 rpm, «TSIO –
   * clockwise, LTSIO – counterclockwise»). Su figura 2, «Altitude Performance
   * Curves L/TSIO-360-E, EB», da los 200 hp de nivel del mar sostenidos a 40
   * pulgadas de admisión **hasta los 12.000 pies**, y por encima, a fondo,
   * caen como los de un atmosférico.
   */
  alturaCritica: 12000 * 0.3048,
  helicesContrarrotativas: true,
  /*
   * **La hélice que se pone en bandera a mano**, que es la lección entera de
   * un motor parado en un bimotor de pistón. Treinta y cinco decímetros
   * cuadrados en molinete, siete décimas partes de lo que frena el avión
   * entero sin sustentar (`cd0` por el ala, 0,49 m²): «a propeller
   * windmilling at high speed in the low range of blade angles can produce
   * parasite drag as great as the parasite drag of the entire airframe»
   * (FAA, *Airplane Flying Handbook*, FAA-H-8083-3C, p. 13-3). En bandera,
   * una décima parte.
   *
   * **Con el pie que lo sujeta (H37b) sube con uno 270 ft/min en bandera a
   * los 2.000 kg de la ficha, y 230 a las 4.570 lb del Seneca II**, que según
   * su hoja de datos sube 225 y según *Aviation Consumer*, 235. **En molinete,
   * 30, y a su peso máximo nada**: «climb performance is marginal or even
   * non-existent» (el mismo manual, p. 13-30). La hélice de paso variable
   * (H37a) lo había dejado subiendo 340 y 140, porque al modelo le faltaba lo
   * que frena el timón pisado: ver `RESISTENCIA_DEL_TIMON`. ADR 0027,
   * enmiendas H37a y H37b.
   */
  motorParado: { molinete: 0.35, bandera: 0.03, autoBandera: false },
  /*
   * **Los 189 nudos verdaderos del Seneca II al 75 %**: «215 hp at 12,000
   * feet, which allows for a 75-percent cruise speed of 218 mph» (*Plane &
   * Pilot*, «Piper Seneca II, III, IV, V»), que son 189 nudos. Estaba en 80
   * m/s, 155 nudos. La cifra es verdad arriba, con el turbo dando su potencia
   * de nivel del mar: ver `alturaCritica` y `alturaDeCrucero`.
   */
  cruiseSpeed: 189 * 0.514444,
  /*
   * **Dos hélices de paso variable, y su potencia útil: el 80 % de sus 400
   * hp.** Las del Seneca son Hartzell bipalas de velocidad constante
   * («Constant Speed», Piper, *Airplane Flight Manual* del PA-34-200, VB-423,
   * sección 1, «Propellers»), y con ellas el motor da sus 200 hp a cualquier
   * velocidad: lo que empuja es esa potencia por el rendimiento de la hélice,
   * entre la velocidad. Ver `parteDelEmpuje`.
   *
   * Llevaba la recta de la hélice de paso fijo, con el cero en 375 nudos para
   * que fuera a fondo a sus 196 («Top mph 226», *Plane & Pilot*, el mismo
   * artículo). Daba el tope, pero con ella la potencia que le llega al aire
   * crecía un 37 % de 90 a 187 nudos: el avión subía más deprisa a 107 nudos,
   * donde su manual pone la Vy hacia los 90, y subía 1.140 ft/min, donde el de
   * verdad sube 1.340 (*Plane & Pilot*: «Initial climb rate 1,340»). Con su
   * hélice, volado en la mesa de `pista-corta.test.ts`, sube 1.410 ft/min a su
   * masa —1.390 serían los del Seneca a ella—, lo más a 98–100 nudos, y a los
   * 76 y 92 de su manual sube el 99 % de lo más empinado y de lo más deprisa;
   * va a fondo a 195 a 12.000 pies y la línea azul queda en 90. ADR 0027,
   * enmienda H37a.
   *
   * El 80 % es el rendimiento de una hélice de paso variable a su crucero, y
   * es el que deja el tope donde estaba: con el 76 % la Vy baja a 97, pero va
   * a fondo a 191, fuera del 2 % de `turbo.test.ts`.
   */
  potenciaUtil: 0.8 * 2 * 200 * 745.7,
  // Los 200 hp de cada TSIO-360-E: de lo que sale lo que gasta. Ver `potenciaAlEje`.
  potenciaAlEje: 2 * 200 * 745.7,
  // Cinco mil quinientos: un bimotor de pistón sin presurizar vuela sus etapas
  // ahí arriba, con oxígeno a bordo.
  alturaDeCrucero: 5500,
  reglasDeVuelo: "instrumentos",
  // Sin presurizar, como los bimotores de pistón de su clase: por encima de
  // los tres mil ochocientos metros se vuela con la máscara de oxígeno puesta.
  presurizacion: null,
  aerofrenos: null,
  /*
   * Frenos de bimotor ligero, sin antideslizante, **con la frenada de su
   * manual**: 0,23, que le hace rodar 404 m a la masa de la ficha. El Seneca II
   * rueda 1.380 ft, 421 m, a sus 4.570 lb, que son 406 a 2.000 kg (tabla
   * comparativa de la Grumman Owners and Pilots Association, aya.org). Llevaba
   * el 0,35 de la avioneta, con el que rodaba 309 (H7, 13-11-2026).
   */
  frenos: { enSeco: 0.23, psi: 55, antideslizante: 0.5 },
  frenosDeTierra: null,
  autofreno: false,
  cantosDeLaCarrera: null,
  tcas: null,
  adsB: false,
  avisosHablados: false,
  /*
   * **Los de una avioneta, y la bocina del tren.** El manual del Seneca II no
   * se ha encontrado; el más cercano es el del Seneca III, el mismo que ya da
   * las luces del tren (Piper, VB-1110, 1981):
   *
   * - **Qué la dispara**: «A micro switch incorporated in the throttle
   *   quadrant activates the gear warning horn under the following
   *   conditions: (a) The gear is not locked down and the manifold pressure
   *   has fallen below 14 inches on either one or both engines» (p. 7-10b),
   *   «during the last portion of travel of the throttle levers to the low
   *   power position» (p. 7-3). Ni flaps ni altura.
   * - **Cómo suena**: «The gear warning horn emits a 90 cycle per minute
   *   beeping sound» (p. 7-10a), distinta de la de pérdida, que es «a
   *   continuous sounding horn» (pp. 7-35 y 7-36).
   * - **Si se calla**: no hay con qué. «The horn will sound until the gear is
   *   down and locked or until the power setting is increased» (p. 7-3).
   *
   * **Las 14 pulgadas, en la palanca**: el modelo no lleva presión de
   * admisión, y a vueltas fijas la potencia de un pistón va casi en
   * proporción con ella. Su motor da la potencia entera a 40 pulgadas (ver
   * `alturaCritica`): 14 de 40 es el 35 % del gas.
   */
  avisosDeABordo: {
    ...AVISOS_DE_UNA_AVIONETA,
    bocinaDelTren: {
      gasPorDebajoDe: 14 / 40,
      gasPorDebajoDeLaAltura: null,
      gasSoloConFlaps: false,
      flapsDesde: null,
      suena: "bocina",
      pitidosPorMinuto: 90,
    },
  },
  cuentaDeLaToma: null,
  cuentaSoloSinIls: false,
  cantaLosMinimos: false,
  ventanillas: null,
  // Y los límites, tomados de un bimotor ligero de esta clase.
  vmoKt: 230,
  vleKt: 152,
  /*
   * Diez, veinticinco y cuarenta, con la placa del bimotor de seis plazas
   * cuyas muescas son: el Piper PA-34 Seneca II, 138, 121 y 107 nudos.
   */
  vfePorMuesca: [138, 121, 107],
  alivioDeFlaps: false,
  mmo: 0.48,
  /*
   * **La VA del Seneca II, 122 nudos**: «VA (Maneuvering) 140 m.p.h. (122
   * knots)» (FAA A7SO, rev. 21, sección II, p. 4), una sola cifra, la de su
   * máximo de 4.570 lb; por debajo, con la raíz del peso. Su manual no se ha
   * leído; el del Seneca III pide no pasarla «while operating in rough air»
   * (VB-1110, 2.3). Sin placa leída.
   */
  enTurbulencia: {
    cual: "maniobra",
    porPeso: [{ masa: 4570 * LIBRA, kt: 122 }],
    kt: null,
    bajoEl100: null,
    mach: null,
    enLaPlaca: false,
  },
  // 44 m/s son 1,3 veces la pérdida, que es como se cruza el umbral.
  approachSpeed: 44,
  // 100 nudos: cruza el umbral a 86, así que es categoría A, y cien es su
  // tope de circuito.
  velocidadDeCircuito: 100 * 0.514444,
  decisionSpeed: 34,
  rotationSpeed: 37,
  /*
   * **La de su manual**: el Seneca II rueda 870 ft y pasa los cincuenta pies a
   * los 1.240, a sus 4.570 lb (tabla comparativa de la Grumman Owners and
   * Pilots Association, aya.org). Llevaba el 1,8 de su clase porque con su
   * frenada corta y el 1,43 cabía en la hierba de la granja; con la frenada de
   * su manual ya no cabe, y no cabe por la toma, como el de verdad (H7).
   */
  deRodarADespegar: 1240 / 870,
  batalla: 2.8,
  gearHeight: 1.6,
  // La del dibujo: ver `alturaDelAla`.
  alturaDelAla: -0.14,
  // Apoyo al rotar: el eje de las principales, 0,35 m por detrás del centro de
  // gravedad: `PRINCIPAL_Z` en `modelos/jaz-40-panambi.py`.
  mainWheelsAft: 0.35,
  trenRetractil: true,
  // Sesenta metros: cuando ya no queda pista donde posarse delante, que es la
  // regla de escuela. Sale de una pista corta, así que tarda en quedarse sin.
  meteElTrenA: 60,
  /*
   * **Siete segundos, a salir y a entrar**: el manual del bimotor cuya placa de
   * flaps lleva, el Piper PA-34 Seneca II —sección 7, «Landing Gear»—, dice
   * «gear extension or retraction normally takes six to seven seconds». Una
   * sola cifra para los dos sentidos, que lo mueve la misma bomba eléctrica
   * reversible; se toma la de arriba.
   */
  tardaElTren: { sale: 7, entra: 7 },
  /*
   * **19,7°, medidos en su dibujo y no del fabricante**: Piper no publica a
   * qué actitud toca la cola de un Seneca II. Es la actitud a la que, girando
   * sobre las principales, la cola de `modelos/jaz-40-panambi.py` llega al
   * suelo (`apoyo.test.ts`). Eran 11° sin fuente. Ver la enmienda H10b del
   * ADR 0027.
   */
  maxGroundPitch: 19.7 * (Math.PI / 180),
  // 3,6 m de morro y diez centímetros: 1,6°.
  minGroundPitch: -0.028,
  /*
   * **17,6° con la rueda de morro dentro**, medidos en su dibujo: girando
   * sobre las principales, lo primero que toca es la panza del morro, debajo
   * de la bodega (`sin-rueda-de-morro.test.ts`). Las palas, paradas como las
   * deja el modelo, quedan por encima. Ver el ADR 0014, enmienda H70.
   */
  morroSinRueda: -17.6 * (Math.PI / 180),
  /*
   * **Y las palas, a 10,8°**, medidas en su dibujo: con una abajo, su punta
   * llega a la pista antes que la panza, como en los informes de verdad (AAIB,
   * G-BTGV, p. 35). Ver el ADR 0014, enmienda H233.
   */
  palasTocanA: -10.8 * (Math.PI / 180),
  /*
   * **85 KIAS**: «Emergency gear extension must not be attempted at
   * airspeeds in excess of 85 KIAS» (POH del Seneca III, VB-1110, sección 7,
   * p. 7-7; y en la lista de la sección 3, p. 3-8, «Airspeed — reduce (85
   * KIAS max.)»). El del Seneca I da 100 MPH, que son 87 nudos (VB-423,
   * p. 3-14).
   */
  extensionDeEmergenciaHasta: 85 * 0.514444,
  llevaFlaps: true,
  flapsLift: 0.5,
  flapsDrag: 0.07,
  // Diez, veinticinco y cuarenta: los de un bimotor de pistón de seis plazas,
  // con su flap ranurado. Eléctricos, como los de la avioneta.
  muescasDeFlaps: [0, 10, 25, 40],
  tardanLosFlaps: 9,
  /*
   * **Despega con la primera muesca, y su manual diría que sin flaps.** «The
   * flap setting for normal takeoff is 0°», y 25° para el de máximo esfuerzo
   * (POH del Seneca III, PA-34-220T, VB-1110, 1981, p. 4-27; el del II no se
   * ha podido leer). No se cambia aquí: su despegue está medido con los diez
   * grados, y con cero vuela un 31 % más que su cuenta, por encima del 30 % que
   * admite `despegue-y-toma-del-manual.test.ts`. ADR 0027, enmienda H14a.
   */
  appearance: {
    // La librea de la casa con el sol en la cola: es un avión de trabajo que
    // lleva gente, y se pinta como se pintan ésos.
    ...LIBREA,
    // Bipala, la de serie del Seneca II: ver `helice` en su modelo.
    blades: 2,
    motivo: "sol",
  },
  /*
   * **Al instante**, como el gas: un pistón pasa del ralentí a pleno «relatively
   * rapid» (FAA-H-8083-3C, 16-3), en lo que tarda la mezcla en llegar al
   * cilindro. La inercia que se oye es la de la hélice, y la pone el sonido.
   */
  respuestaDelMotor: { subida: 0, bajada: 0 },
  sound: {
    /*
     * **Seis cilindros, a 2575 vueltas**: los del TSIO-360-E, con su ralentí
     * de 700 (Continental, X30583, «Tabulated Data and Limits»). Estaba como
     * dos de cuatro, con ocho cilindros para sonar «doble»; pero dos motores
     * a las mismas vueltas no suben la nota, la repiten: cada uno enciende
     * tres veces por vuelta, y esa es la nota de los dos.
     */
    engine: "piston",
    cylinders: 6,
    idleRpm: 700,
    maxRpm: 2575,
    growlHz: 250,
    growlRise: 300,
    /*
     * El tren de un bimotor ligero lo mueve un motor eléctrico con su
     * reductora, a dos palmos de los pies y sin forro en medio: se oye
     * entero, de la primera vuelta al golpe del final.
     */
    ruidos: {
      tren: 0.7,
      flaps: "electricos",
      limpias: false,
      apu: false,
      aire: "nada",
      aislamiento: 0.25,
    },
  },
  aero: {
    cl0: 0.25,
    clAlpha: 4.67,
    alphaStall: 0.26, // ~15°
    cd0: 0.026,
    oswald: 0.78,
    cyBeta: -0.45,
    cm0: 0.04,
    cmAlpha: -0.75,
    cmQ: -13.5,
    cmElevator: 0.46,
    clBeta: -0.075, // Ala baja: menos diedro efectivo que el JAZ 20.
    clP: -0.44,
    clAileron: 0.043, // ~70 °/s a fondo, que es lo que rueda una ligera.
    cnBeta: 0.08,
    cnR: -0.13,
    /*
     * **El timón de un bimotor es el que sujeta un motor parado**, y de ahí
     * sale su tamaño. Estaba en 0,03, lo de una avioneta de un motor, y con
     * eso la Vmc salía a 72 nudos: por encima de su V1 y en su propia Vr, un
     * avión que no se podría certificar. Los bimotores de seis plazas tienen
     * la Vmc en los sesenta y pico —el Seneca II, 66— y el timón que la da es
     * éste. Ver `vmc` en `velocidades-de-despegue.ts`.
     *
     * Con 0,04 daba 62 nudos con la recta de la hélice de paso fijo; con la de
     * paso variable (`potenciaUtil`) el motor bueno empuja más a esa velocidad
     * —casi lo de parado— y con el mismo timón la Vmc subía a 67, por encima
     * de su V1 de 66. Con 0,042, 65,5: a medio nudo de la del Seneca (66
     * KIAS, Piper, VB-1110, § 2.3). ADR 0027, enmienda H37a.
     */
    cnRudder: 0.042,
    cnAileron: -0.0025,
  },
};

/**
 * JAZ 50 *Tujuju* — turbohélice de ala alta y tren fijo, diecinueve plazas: el
 * de las pistas cortas de tierra y de hierba, las estancias y, más adelante,
 * los flotadores (#185). *Tujuju* es la cigüeña de los esteros.
 *
 * **Vuela los números del DHC-6 Twin Otter de la Serie 400**, el que fabrica
 * hoy De Havilland Canada —«DHC-6 Classic 300-G is a marketing designation of
 * the DHC-6 Series 400» (hoja de tipo EASA.IM.A.575, nota 12)—, con los PT6A-27
 * del -300 y el ala, la cola y el tren de siempre. Es del -400 y no del -300
 * porque es del -400 del que hay manual con cifras que se pueden leer; donde el
 * -300 dice otra cosa, se dice al lado.
 *
 * **Salió del taller por pasos** (#185): su ficha y su modelo de vuelo, medidos
 * contra su manual; su modelo en 3D (`modelos/jaz-50-tujuju.py`), con su
 * cabina; y su sitio en la flota y en el hangar. Lo que solo puede decir su
 * dibujo —dónde van las ruedas y los motores, a qué actitud toca la cola— sale
 * de él, como en los demás, y lo comprueban `apoyo.test.ts` y
 * `motores.test.ts` contra el `.glb` y el guion.
 *
 * Las fuentes, de las que salen los números de abajo:
 *
 * - **EASA, hoja de tipo EASA.IM.A.575**, número 6 (18-6-2026), la del -400:
 *   dimensiones, motor, hélice, velocidades límite, pesos, neumáticos.
 * - **FAA, hoja de tipo A9EA**, revisión 20 (14-7-2016): la del -300, para
 *   comparar.
 * - **El manual del -400**, PSM 1-64-1A, rev. 3 (8-2-2017), en las tablas que
 *   reproduce H. Horlings en su revisión del manual (AvioConsult, 2026): las
 *   velocidades de pérdida y de emergencia (§ 3.2), la Vref (tabla 3-1) y la
 *   Vr, la V1 y la V2 (figura 4-1).
 * - **Viking Air, *Twin Otter Series 400 Technical Specifications***, rev. 01-18
 *   (2018): las distancias, la subida, el techo, el equipo de serie.
 * - **De Havilland Canada, *Twin Otter Classic 300-G Wheels Specifications***
 *   (octubre de 2025) y la página del Series 400 en dehavilland.com: las mismas
 *   distancias, las rodaduras, el peso vacío y el combustible.
 * - **NASA TM-101427** (Ranaudo y otros, 1989) y **TM-105977** (Ratvasky y
 *   Ranaudo, 1993): las derivadas longitudinales identificadas en vuelo y las
 *   inercias del Twin Otter de investigación de engelamiento de NASA Lewis.
 */
/**
 * **Las velocidades del manual del -400**, en nudos indicados, que es como las
 * da (PSM 1-64-1A, tablas reproducidas por Horlings, AvioConsult):
 *
 * - **Vr = V1, 73 nudos** hasta unas 12.000 lb, que es donde cae la masa de la
 *   ficha; a 12.500 lb, unos 76. Es la figura 4-1, «Rotation speeds (VR =
 *   V1)», leída en la gráfica: **las dos son la misma**, como en muchos
 *   turbohélices de su clase, y la V1 no va por debajo de la Vr.
 * - **V2, la «speed at 50 ft»** de esa misma figura: 73 nudos hasta unas 10.800
 *   lb y unos 80 a 12.500. A la masa de la ficha, interpolada en la recta.
 * - **Vref, la de los flaps de 37°** de la tabla 3-1 («Landing (VREF) speeds,
 *   1.3 VS knots IAS»): 67 nudos a 4.760 kg, 70 a 5.220 y 74 a 5.580,
 *   interpolada.
 */
function velocidadesDelJaz50(masa: number) {
  const libras = masa / 0.45359237;
  const v2 = 73 + Math.max(0, Math.min(1, (libras - 10800) / (12500 - 10800))) * (80 - 73);
  // Los kilos de la tabla 3-1: 4.760, 5.220 y 5.580; y sus Vref con 37°.
  const [m0, v0, m1, v1] = masa < 5220 ? [4760, 67, 5220, 70] : [5220, 70, 5580, 74];
  const vref = v0 + ((masa - m0) / (m1 - m0)) * (v1 - v0);
  return { vr: 73 * 0.514444, v1: 73 * 0.514444, v2: v2 * 0.514444, vref: vref * 0.514444 };
}

/**
 * **Lo que pesa el JAZ 50 en su vuelo típico**, kg: su masa sin combustible más
 * la mediana de lo que carga en las rutas donde cabe. Lo comprueba `peso.test.ts`.
 */
const MASA_SIN_COMBUSTIBLE_DEL_JAZ_50 = 4502;
const MASA_DEL_JAZ_50 = MASA_SIN_COMBUSTIBLE_DEL_JAZ_50 + 680;
const VELOCIDADES_DEL_JAZ_50 = velocidadesDelJaz50(MASA_DEL_JAZ_50);

export const JAZ_50: AircraftConfig = {
  id: "jaz-50",
  name: nombreEnteroDe("jaz-50"),
  descriptionKey: "aircraft.tujuju.description",
  mass: MASA_DEL_JAZ_50,
  /*
   * **Lo que le deja su peso máximo al vuelo más largo que tiene en el juego.**
   * El -400 vacío y equipado pesa 3.377 kg (7.445 lb, Viking, 2018; el 300-G de
   * 2025, 3.189), y con dos de cabina y diecinueve de pasaje con su maleta a las
   * masas estándar europeas de diez a diecinueve plazas, como el JAZ 60, son
   * unos 5.370 kg sin combustible: con todos sentados, el depósito del vuelo
   * largo ya no cabe en sus 12.500 lb (5.670 kg, EASA.IM.A.575, A.III.12), y
   * salen tres o cuatro menos. Como en el de verdad.
   */
  masaSinCombustible: MASA_SIN_COMBUSTIBLE_DEL_JAZ_50,
  /*
   * **El ala del Twin Otter**, recta y de cuerda constante: 19,81 m de
   * envergadura, 39,02 m² y 1,98 m de cuerda media (EASA.IM.A.575, A.III.4 y
   * 21). Alargamiento 10,06, el mismo que da la NASA (TM-105977, tabla 1).
   */
  wingArea: 39.02,
  wingSpan: 19.81,
  chord: 1.98,
  /*
   * **Las del Twin Otter de la NASA**, medidas: 26.660, 34.650 y 51.650 kg·m² a
   * 4.970 kg (TM-105977, tabla 1, con la APU que se le añadió). La ficha pesa
   * unos cuatrocientos kilos más, y son pasaje y combustible cerca del centro,
   * que casi no suman inercia.
   */
  inertia: { xx: 26660, yy: 34650, zz: 51650 },
  /*
   * **El empuje de dos PT6A-34 de 620 shp** —o dos PT6A-27, la opción del 300-G;
   * los dos con régimen plano en esos 620 (EASA.IM.A.575, issue 6, p. 7)— con
   * la hélice Hartzell HC-B3TN-3D de tres palas y 2,59 m, de velocidad
   * constante. La recta sale de dos cifras de su clase, como la del JAZ 60:
   *
   * - **Sube 1.600 ft/min** al nivel del mar con los dos a potencia de subida
   *   (Viking, 2018).
   * - **Va a 170 nudos verdaderos al nivel del mar** a su crucero máximo, y a 181
   *   y 182 a 5.000 y 10.000 ft (Viking, 2018; De Havilland, 2025).
   *
   * Una recta que sale de 24 kN y acaba en 130 m/s da los 170 nudos de abajo y
   * rueda hasta su Vr los 244 m de su despegue (dehavilland.com, Series 400)
   * con un 4 % de más. Lo que no da a la vez: sube 1.830 ft/min a su peso
   * máximo, un 14 % más que a potencia de subida, y arriba no gana velocidad
   * —170 nudos a 10.000 ft donde el suyo va a 182—, porque la ley de empuje de
   * la casa le quita potencia con la altura y el PT6A-27 la sostiene hasta su
   * temperatura de régimen plano (ADR 0027, enmienda H11a). Con el régimen
   * plano ya contado (`alturaCritica`, H37c), va a 176 y a 178; y desde
   * nueve mil pies (H37d), a 179.
   *
   * **Sigue con la recta aunque su hélice sea de velocidad constante**, y es a
   * propósito: con la ley de la hélice de paso variable (`potenciaUtil`), la
   * del JAZ 40, su mejor subida bajaba de 94 a 82 nudos y a los 100 de su
   * manual subía el 92 % de lo que puede; con la recta sube a 100 el 99 %.
   * Su manual pone la Vy en 100 y la línea azul en 80 (PSM 1-64-1A, placa del
   * § 2.18 y § 3.2): con sus 620 shp en un disco de 2,59 m, la hélice rinde
   * bastante menos a 80 nudos que a 100, y la ley de potencia constante no lo
   * cuenta. ADR 0027, enmienda H37c.
   */
  maxThrust: 24000,
  heliceSinEmpujeA: 130,
  // Los 620 shp de cada PT6A, los de su régimen plano: de lo que sale lo que gasta. Ver `potenciaAlEje`.
  potenciaAlEje: 2 * 620 * 745.7,
  /*
   * **Cruza a crucero máximo, que es toda su placa.** La tabla de su manual
   * a 10.000 ft no tiene fila del 75 %: da 182 nudos a crucero máximo, con
   * 600 lb/h (De Havilland, *Twin Otter Classic 300-G Wheels
   * Specifications*, 2025; Viking, 2018), 146 a crucero económico, con
   * 468,2 lb/h (folleto del Guardian 400), y 94 indicados a la de más
   * autonomía. Y el crucero máximo es la misma placa de 620 shp, 50 psi de
   * par, que el despegue y la máxima continua (ver `alturaCritica`). Con el
   * 75 % de las avionetas la tabla del juego le daba 168 nudos a diez mil
   * pies, que no es ninguna fila suya; con la placa entera, 180, y el modelo
   * cruza a 146 con la mitad. ADR 0027, enmienda H37j.
   */
  potenciaDeCrucero: 1,
  /*
   * **1.168 kg de queroseno** en los depósitos de serie (De Havilland, 300-G,
   * 2025: «Standard Fuel Capacity 1,168 kg»), los de debajo del suelo de la
   * cabina. El -300 lleva 378 galones US utilizables (A9EA), lo mismo.
   */
  combustibleUtilizable: 1168,
  motores: 2,
  // Cables y poleas: «The flight controls are conventionally operated through
  // pulley and cable systems» (Viking, 2018). Ver `mandos`.
  mandos: "convencionales",
  /*
   * **A 2,75 m del eje, los de su dibujo** (`MOTOR` en
   * `modelos/jaz-50-tujuju.py`): medidos en la vista de frente acotada de la
   * NASA (TM-101427, figura 1), entre los centros de los dos discos de 2,59 m,
   * con la vía de 3,81 como regla. Ninguna hoja da la cifra. Eran 3,1, a mano,
   * los del ala del Twin Otter con la que volaba el JAZ 60 antiguo.
   * `motores.test.ts` comprueba que el guion y la ficha dicen lo mismo.
   */
  motoresA: [-2.75, 2.75],
  /*
   * **Su régimen plano, hasta nueve mil pies.** El PT6A-34 da sus 620 shp de
   * despegue y de máxima continua «available to 42 °C (108 °F) ambient
   * temperature (S.L.)» (EASA.IM.A.575, issue 6, p. 7), y la misma placa, 50
   * psi de par, vale para el crucero máximo. La hoja no dice hasta qué altura
   * en día estándar: los nueve mil pies (ocho hasta H37d) son los que ponen
   * su crucero donde Viking lo pone, 170, 181 y 182 nudos al nivel del mar, a
   * 5.000 y a 10.000 ft —el modelo, 170, 176 y 179—. Sin él iba a 170 a
   * cualquier altura.
   *
   * **Y por encima pierde con la densidad a la 1,5, no a la 1** (H37d): con la
   * caída del motor de turbo subía hasta 32.000 ft a su peso máximo y 28.900
   * a 14.000 lb, donde Viking pone su techo de servicio —100 ft/min con los
   * dos a potencia de subida— en 7.620 m (folleto del Guardian 400). Con 1,5
   * desde nueve mil pies, 24.500 ft a 14.000 lb y 26.800 a 12.500, sin tocar
   * su subida de abajo ni sus cruceros; con 1,5 desde ocho mil, 23.800 y un
   * nudo menos a diez mil pies. ADR 0027, enmienda H37d.
   */
  alturaCritica: 9000 * 0.3048,
  caidaSobreLaCritica: 1.5,
  // Las dos giran igual: «Propellers rotate Clockwise in view of flight
  // direction» (EASA.IM.A.575, A.III.6.1).
  helicesContrarrotativas: false,
  /*
   * La hélice de 2,59 m, algo menos de disco que la del 1900D. **Con
   * autobandera**: su manual pide al motor parado subir la Vmca de 64 a 68
   * nudos «with autofeather inoperative» (suplemento 9-19 del PSM 1-64-1A, que
   * cita Horlings), así que la de 64 es con la hélice en bandera sola. En
   * molinete y en bandera, como el JAZ 60 escalado con el disco.
   */
  motorParado: { molinete: 0.7, bandera: 0.05, autoBandera: true },
  /*
   * **182 nudos verdaderos a 10.000 ft**, su crucero máximo (Viking, 2018; De
   * Havilland, 2025). Sin presurizar, no sube más que eso a crucero: es la
   * altura a la que no hace falta oxígeno.
   */
  cruiseSpeed: 182 * 0.514444,
  alturaDeCrucero: 10000 * 0.3048,
  // «VFR Day and Night, IFR» (EASA.IM.A.575, A.III.11).
  reglasDeVuelo: "instrumentos",
  // «unpressurized» (EASA.IM.A.575, A.III.2).
  presurizacion: null,
  aerofrenos: null,
  /*
   * **La frenada, la que para en su manual.** Su toma con frenos de rueda y
   * sin reversa son 460 m desde los cincuenta pies a su peso máximo al
   * aterrizar (Viking, 2018: «The CAR 3 and SFAR 23 landing distances and
   * accelerate stop distance assume retardation with wheel brakes only»), 169
   * de ellos en el suelo (dehavilland.com, Series 400). Con el tope de la
   * flota, 0,45, y la resistencia de sus flaps de 37° (`flapsDrag`), el modelo
   * para en 476 m desde los cincuenta pies a esa masa, un 3 % más, y rueda 185.
   * No para más corto porque al tocar con los flaps de aterrizaje el ala le
   * sostiene todavía las cuatro quintas partes del peso, y una rueda que no
   * carga no frena.
   *
   * Neumáticos de 38 psi (EASA.IM.A.575, A.III.20), por debajo de la tabla de
   * mojado: va al borde, 50. Sin antideslizante en lo leído: el escalón de en
   * medio.
   */
  frenos: { enSeco: 0.45, psi: 50, antideslizante: 0.5 },
  frenosDeTierra: null,
  autofreno: false,
  cantosDeLaCarrera: null,
  /*
   * **TCAS I**: «KTA 910 TCAS I» en el equipo de serie, y «TCAS alerts are voiced
   * through the aural warning system» (Viking, 2018). Por debajo de la raya del
   * ACAS II: 5.670 kg y diecinueve plazas. Ver `tcas`.
   */
  tcas: "TCAS I",
  adsB: false,
  /*
   * **Con avisador de terreno, el de clase A**: «Honeywell MK VI Class A TAWS
   * (EGPWS)» en el equipo de serie del -400 (Viking, 2018), y «Class A TAWS» en
   * la nota 10.b.1 de su hoja de tipo, la de los primeros -400; en los de G1000
   * NXi es opcional. El -300 no lo traía de fábrica, y lo lleva el que vuela
   * con pasaje: lo pide la norma a todo avión de turbina de diez plazas o más
   * (14 CFR 135.154) —el Twin Otter de Tara Air que cayó en Nepal en 2022
   * llevaba uno puesto después, y su registrador oyó su «Pull Up» (AAIC de
   * Nepal, 9N-AET, § 1.16)—. Ver `avisosHablados`.
   */
  avisosHablados: true,
  /*
   * **Con el botón TERR INHIBIT de su MK VI**: el avisador es el de su equipo
   * de serie («Honeywell MK VI Class A TAWS (EGPWS)», Viking, 2018), y en ese
   * equipo el botón es un interruptor con luz, «TERR INHIBIT ON» en ámbar, que
   * se enciende «after the flight crew has initiated the manual inhibit of the
   * EGPWS Terrain Awareness & display and Terrain Clearance Floor functions
   * during an approach to an airport not in the EGPWS Terrain/Runway
   * database», a la vista y al alcance de los dos pilotos (Honeywell, *MK VI MK
   * VIII EGPWS Installation Design Guide*, 060-4314-150, hojas 23 y 42). Ver
   * `flight/inhibir-terreno.ts`.
   */
  terrInhibit: MK_VI,
  /*
   * **Los dos modos, con los números de su MK VI.** Los dos son de toda la
   * casa: el 3, «excessive altitude loss after takeoff, or after a go-around
   * from below 245 feet ... "DON'T SINK, DON'T SINK"», y el 5, «below 1000
   * feet AGL and ... 1.3 dots ... a 'soft' (reduced volume) "GLIDESLOPE" ...
   * Exceeding 2 dots below 300 feet AGL provides a hard (full volume)
   * "GLIDESLOPE"» (Honeywell, *EGPWS Line Maintenance Manual*, 060-4199-180,
   * rev. G, 2010, hoja 11, que vale para el MK VI). El modo 3 avisa en su caja
   * de 50 a 925 ft (`MODO_3_DEL_MK_VI`).
   *
   * **Sin el modo 4, aunque su caja lo lleve.** En el MK VI sus sobres cambian
   * con el «aircraft type» con que se instala, y no se ha leído cuál lleva el
   * Twin Otter: el 4A a 178 o a 148 kt, y el *too low flaps* del 4B a 150, 170
   * o 200 ft y de 118 a 150 kt según el tipo (la especificación 965-1180-601,
   * por la emulación del MK VIII de FlightGear). A la misma velocidad y altura
   * unos tipos dirían *too low flaps* y otros *too low terrain*. **Ni el 7**:
   * la cizalladura es «optional for MK V/VII only» (LMM, hoja 14). ADR 0027,
   * enmienda H226.
   */
  modosDelAvisador: { modo3: MODO_3_DEL_MK_VI, modo5: true },
  /*
   * **La pérdida, con su aviso sonoro y sin voz que se haya leído.** «The stall
   * warning system consists of two lift detecting vanes and switches … located
   * on the left wing leading edge» (Viking, 2018), y su lista mínima deja
   * despachar el -400 con la luz de pérdida tapada si «both channels of the
   * aural warning system operate normally» (FAA, MMEL del DHC-6, rev. 15,
   * 30-8). Si ese aviso es un tono o una voz no se ha leído: va la bocina.
   *
   * **Sin aviso de velocidad baja, de automático ni de motor parado propios**:
   * no se ha encontrado ninguno. El automático es opcional en el -400
   * (EASA.IM.A.575, nota 10.b), y el motor parado suena con la campanada de
   * siempre, la de donde no se sabe.
   */
  avisosDeABordo: {
    perdida: { suena: "bocina", voz: false },
    velocidadBaja: null,
    automatico: null,
    motorParado: "campanada",
    /*
     * **Lo lleva, y no se sabe cómo suena.** El -400 tiene «Takeoff
     * Configuration Warning System», que mira los flaps y salta al adelantar
     * las palancas de potencia (FAA, MMEL del DHC-6, rev. 15 en borrador,
     * ítem 27-9); con qué sonido o qué voz no se ha encontrado, y su
     * especificación solo nombra un «Aural Warning System» (Viking, 2018).
     * Su POH del -400 no se ha podido abrir, y el MMEL de Transport Canada
     * del -400 no respondía. No suena hasta que se sepa: ADR 0027,
     * enmiendas H14a y H228.
     */
    configuracionDeDespegue: null,
    // Tren fijo: no hay bocina del tren que poner.
    bocinaDelTren: null,
    /*
     * **Sin fuente.** La norma de los de turbina de la parte 23 le pedía un
     * aviso sonoro de velocidad (14 CFR 23.1303 e, hasta 2017), pero ni su
     * MMEL (FAA, DHC-6, rev. 15 en borrador) nombra uno ni se ha encontrado
     * cómo suena en el suyo. No suena hasta que se sepa: ADR 0027, enmienda
     * H176.
     */
    sobrevelocidad: null,
  },
  /*
   * **Solo *five hundred*, y solo sin ILS delante**, por lo mismo que el JAZ 60:
   * es lo que la norma del TAWS de clase A pide cantar (FAA, AC 23-18, § 3.d,
   * sobre el TSO-C151a), y el menú de su MK VI no se ha leído.
   */
  cuentaDeLaToma: [500],
  cuentaSoloSinIls: true,
  cantaLosMinimos: false,
  /*
   * **Sin fuente**: lleva pasaje, y de sus ventanillas no se ha leído si
   * llevan persiana. Ni su ficha de 2018, que las cuenta —ocho a la derecha y
   * siete a la izquierda, de acrílico (Viking, p. 5)—, ni la lista mínima de la
   * FAA lo dicen. Se queda la de cualquier avión de pasaje.
   */
  ventanillas: "persiana",
  /*
   * **166 nudos indicados** hasta 6.700 ft —170 calibrados— (EASA.IM.A.575,
   * A.III.9); el -300 tenía 160 calibrados (A9EA). Arriba baja —156 a 10.000
   * ft, 112 a 25.000—, y eso la ficha no lo dice: el Twin Otter no tiene Mach
   * máximo, y el Mmo de aquí es solo para que la onda no lo frene, por encima
   * de lo que alcanza. Su tren no se mete: no tiene límite propio.
   */
  vmoKt: 166,
  vleKt: 166,
  /*
   * La placa de su hoja de tipo, leída por grados: 103 nudos indicados de 0° a
   * 10° y 93 de 11° a 37° (EASA.IM.A.575, A.III.9; 102 y 95 calibrados en el
   * -300, A9EA).
   */
  vfePorMuesca: [103, 93, 93],
  alivioDeFlaps: false,
  mmo: 0.35,
  /*
   * **La VA de su hoja de tipo, 132 nudos indicados** (136 calibrados), «VA
   * Design Maneuvering», a su máximo de 12.500 lb (EASA.IM.A.575, número 6,
   * A.III.9, p. 9); por debajo, con la raíz del peso. La misma hoja la baja a
   * la VMO por encima de 18.000 ft, que es donde la VMO cae por debajo; el
   * juego lleva una sola VMO, la de abajo. Sin placa leída.
   */
  enTurbulencia: {
    cual: "maniobra",
    porPeso: [{ masa: 5670, kt: 132 }],
    kt: null,
    bajoEl100: null,
    mach: null,
    enLaPlaca: false,
  },
  approachSpeed: VELOCIDADES_DEL_JAZ_50.vref,
  /*
   * **90 nudos, sin fuente**: por debajo de su placa de 93 con más de diez
   * grados de flaps y de los 100 de su categoría, la A (OACI, Doc 8168), y algo
   * más de 1,1 veces su Vref. No se ha leído a qué vuela el circuito su manual.
   */
  velocidadDeCircuito: 90 * 0.514444,
  /*
   * **Su potencia de subida, que no es la de despegue** (H57): Viking da
   * 1.600 ft/min al nivel del mar «at max. climb power», y este modelo, a
   * fondo, sube 1.830 —ver el empuje, arriba—. Los 1.600 salen con 0,83 de
   * gas a su velocidad de subida limpia, 94 nudos.
   */
  gasDeSubida: 0.83,
  decisionSpeed: VELOCIDADES_DEL_JAZ_50.v1,
  rotationSpeed: VELOCIDADES_DEL_JAZ_50.vr,
  takeoffSafetySpeed: VELOCIDADES_DEL_JAZ_50.v2,
  /*
   * **De la rodadura a los cincuenta pies, la de su manual**: con los dos
   * motores rueda 244 m (dehavilland.com, Series 400) y pasa los cincuenta pies
   * a los 454 de la SFAR 23 (Viking, 2018: «All takeoff distances are based on
   * both engines operating»), 1,86. **Sin margen** (H58): la SFAR 23 define esa
   * distancia como «the horizontal distance required to takeoff and climb to a
   * height of 50 feet above the takeoff surface» (§ 5 d, hoy el apéndice A de
   * la 14 CFR 135), sin el 1,15 de la de transporte. Llevaba 1,62, los 454
   * partidos por un 1,15 que no tienen. Ver `deRodarADespegar`.
   */
  deRodarADespegar: 454 / 244,
  /*
   * 4,5 m del tren de morro al principal, y 3,81 de vía (NASA TM-101427, figura
   * 1), las de su dibujo. La web de De Havilland da 7,22, que no casa con la
   * vista del avión.
   */
  batalla: 4.5,
  /*
   * **1,98 m, el de su dibujo**: el centro de gravedad en el eje del fuselaje,
   * como en el JAZ 60, que con el fuselaje de 0,90 a 3,07 m sobre el suelo de
   * la vista de NASA (figura 1) cae ahí. Eran 1,6, a mano. Ver `TREN` en
   * `modelos/jaz-50-tujuju.py`.
   */
  gearHeight: 1.98,
  // La del dibujo: ver `alturaDelAla`.
  alturaDelAla: 1.38,
  /*
   * **Las principales, 0,71 m por detrás del centro, las de su dibujo**: van a
   * 6,31 m del morro en la vista de NASA (figura 1), y el centro, al 28 % de la
   * cuerda, dentro de los límites de su hoja de tipo (del 20 al 36 %,
   * EASA.IM.A.575, A.III.13). La rueda de morro carga el 16 % del peso. Eran
   * 0,55, a mano. Lo comprueba `apoyo.test.ts`.
   */
  mainWheelsAft: 0.71,
  // Fijo: «fixed gear aeroplane» (EASA.IM.A.575, A.III.2).
  trenRetractil: false,
  meteElTrenA: null,
  tardaElTren: null,
  /*
   * **10,5°, la cota de la NASA** (TM-101427, figura 1): de la huella de las
   * principales a lo más bajo de la cola, que en el Twin Otter es la punta de
   * abajo del timón. Su dibujo la pone ahí, y toca a 10,6°: lo comprueba
   * `apoyo.test.ts`. Eran once grados y medio, a mano.
   */
  maxGroundPitch: 10.5 * (Math.PI / 180),
  /*
   * Diez centímetros de pata, sin fuente, como los bimotores de la flota, con
   * la rueda de morro 3,79 m por delante del centro: 1,5°. Eran doce, también
   * sin fuente, y con ellos bajaba el morro más que el Seneca teniendo la
   * rueda más adelantada, al revés de lo que dice la cuenta (`tren-por-tipo`).
   */
  minGroundPitch: -0.026,
  llevaFlaps: true,
  /*
   * **Lo que dan sus flaps, de sus pérdidas**: 73 nudos sin flaps, 66 con 10° y
   * 56 con 37° a su peso máximo (PSM 1-64-1A, § 3.2). Con la palanca repartida
   * a partes iguales, 1,13 da las dos al medio nudo.
   */
  flapsLift: 1.13,
  /*
   * **Sin fuente: dos décimas**, el doble que el JAZ 60: los flaps de un avión
   * de pista corta, que a 37° frenan mucho, y lo que deja su toma a un 3 % de
   * su manual con la frenada en el tope de la flota.
   */
  flapsDrag: 0.2,
  /*
   * **Arriba, 10°, 20° y 37°**, los de su manual: «Flaps 10°», «Flaps 37°» (PSM
   * 1-64-1A, § 3.2), y 20° en la tabla de su Vref. El -300 los llama 37,5°
   * (A9EA: «10° to 37-1/2°»). **Despega con 10°**, «take-off configuration
   * (Flaps 10°)» (§ 3.2); con 20°, solo con un suplemento aparte (Transport
   * Canada, AC 700-048, 2019, «Supplement 40 … 20 deg flap take-off»).
   *
   * Los mueve la hidráulica —«flap and nose wheel steering actuators» en su
   * sistema hidráulico (Viking, 2018)—; lo que tardan no se ha leído: doce
   * segundos, como el JAZ 60.
   */
  muescasDeFlaps: [0, 10, 20, 37],
  tardanLosFlaps: 12,
  /*
   * **A 400 ft y 80 nudos.** Su lista de antes de despegar pone «Flaps — Set
   * 10 degrees» y la de subida «Flaps — Up», sin cifras (BLM, lista normal del
   * N49SJ); las cifras son de un piloto de Twin Otter en un foro, «10° of flap
   * and a target of 80 KIAS for the initial climb to 400 feet… prior to flap
   * retraction» (PPRuNe, 2008), y los 80 son su VYSE, «VYSE = 80 KIAS (§ 5.1.1)»
   * (AvioConsult, revisión del PSM 1-64-1A). Su manual no se ha leído.
   */
  recogeLosFlaps: { pies: 400, kt: 80 },
  appearance: {
    ...LIBREA,
    // Tres: «Number of blades 3 (Aluminum)» (EASA.IM.A.575, A.III.6).
    blades: 3,
    motivo: "sol",
  },
  /*
   * **Cuatro segundos del ralentí al 95 %, y cuatro de vuelta.** El PT6A es de
   * turbina libre, y su potencia «lags for several seconds when the pilot moves
   * the power lever from flight idle to a high power setting» (FAA-H-8083-3C,
   * 15-11); la norma le deja cinco (14 CFR 33.73(b)). Bajando, la misma
   * constante de tiempo que subiendo: ver el ADR 0034.
   */
  respuestaDelMotor: { subida: 4, bajada: 4 },
  sound: {
    engine: "turboprop",
    cylinders: 0,
    palasDeFan: 3,
    /*
     * Las vueltas de la hélice: **2110 a tope**, las del despegue y las máximas
     * continuas de la hélice del Twin Otter con el PT6A-27, que son el 96 % de
     * su escala (EASA, TCDS IM.A.575, DHC-6, límites de la hélice). Eran 2200,
     * el cien por cien de la escala, al que la hélice no llega nunca. En vuelo
     * el regulador la tiene ahí y su nota no se mueve con el gas: ver
     * `vueltasDeLaHelice` en `audio/receta-del-motor.ts`. Las de ralentí en
     * tierra, sin fuente todavía.
     */
    idleRpm: 900,
    maxRpm: 2110,
    growlHz: 420,
    growlRise: 260,
    /*
     * **Sin tren que suene**: es fijo. Flaps hidráulicos (Viking, 2018). Sin APU:
     * la NASA le tuvo que añadir una a su Twin Otter (TM-105977, tabla 1). Lo
     * demás, sin fuente hasta el paso de su cabina: limpias como todo avión de
     * pasaje, y la cabina sin forro gordo de un avión de trabajo.
     */
    ruidos: {
      tren: 0,
      flaps: "hidraulicos",
      limpias: true,
      apu: false,
      aire: "ventilacion",
      aislamiento: 0.3,
    },
  },
  aero: {
    cl0: 0.3,
    // **5,66 por radián, medido en vuelo** (NASA TM-101427, tabla III: «CZα
    // −5.66», flaps 0°, 120 KIAS).
    clAlpha: 5.66,
    /*
     * **~13,7°: el que da su pérdida limpia**, 73 nudos a 12.500 lb (PSM
     * 1-64-1A, § 3.2), un `CL` máximo de 1,65.
     */
    alphaStall: 0.2385,
    /*
     * **Cuarenta milésimas, sin fuente**, con el tren fijo, las riostras del ala
     * y las patas dentro: la que, con esa recta de empuje, va a fondo a sus 170
     * nudos al nivel del mar. No hay cifra publicada.
     */
    cd0: 0.04,
    oswald: 0.8,
    cyBeta: -0.55,
    cm0: 0.045,
    // **−1,31, medido en vuelo** (TM-101427, tabla III): un margen del 23 %.
    cmAlpha: -1.31,
    // **−34,2, medido en vuelo** (TM-101427, tabla III), con `q·c/2V`.
    cmQ: -34.2,
    /*
     * **De su Cmδe medido**, −1,74 por radián (TM-101427, tabla III), por los
     * 25° que sube su profundidad (FAA A9EA, «Elevator up 25°»).
     */
    cmElevator: 0.76,
    clBeta: -0.095,
    // `clAlpha/10,7`, la proporción de siempre.
    clP: -0.53,
    // pb/2V de 0,115, el del JAZ 60 antiguo con este mismo ala: ~50 °/s a 140 nudos.
    clAileron: 0.061,
    cnBeta: 0.09,
    cnR: -0.16,
    // El timón que da su Vmca: 64 nudos indicados, 66 calibrados, con los flaps
    // a 10° (EASA.IM.A.575, A.III.9).
    cnRudder: 0.05,
    cnAileron: -0.003,
  },
};

/**
 * JAZ 60 *Arasunu* — turbohélice regional de cola en T, diecinueve plazas.
 *
 * El primero que no es una avioneta: pesa cinco veces lo que el bimotor y se
 * vuela con el peldaño de arriba. *Arasunu* es el trueno.
 *
 * La silueta es lo que enseña, como siempre: **la cola en T**. Un
 * estabilizador subido a lo alto de la deriva se reconoce sin saber nada de
 * aviones, y está ahí por un motivo que se puede contar — mantener la cola
 * fuera de la estela del ala y de las hélices.
 *
 * **Es un Beech 1900D**, por fuera y por dentro (13-11-2026, ADR 0027). Era
 * una mezcla: la silueta, la cabina, los frenos y los flaps del 1900D, y el
 * ala, el peso y la velocidad del DHC-6 Twin Otter, que el #54 había señalado
 * como «la base defendible para el turbohélice regional» porque tiene
 * derivadas identificadas en vuelo. Con el ala de uno y el freno del otro
 * rodaba 459 m donde el Twin Otter rueda 244 y no se parecía a ninguno de los
 * dos, así que su despegue y su toma no se podían comparar con ningún manual.
 * Enrique: «hacemos el 1900D». El Twin Otter será otro avión.
 *
 * Las fuentes, de las que salen los números de abajo:
 *
 * - **CAA de Nueva Zelanda, *Type Acceptance Report* 98/07**, rev. 1 (2022):
 *   la aceptación de la hoja de tipo FAA A24CE, con el peso máximo, el motor,
 *   la hélice, la base de certificación —14 CFR 23 hasta la enmienda 34,
 *   categoría de cercanías— y, en su apéndice 2, la vista en tres planos del
 *   1900D con sus cotas.
 * - **Flight Safety Foundation, *Accident Prevention***, julio de 1998 y mayo
 *   de 2004, la ficha del avión que acompaña a cada informe: motores, pesos,
 *   crucero y pérdida.
 * - **TSB de Canadá, informe A97C0229**, con las velocidades de despegue de
 *   su manual de vuelo a 16.000 lb.
 *
 * Los coeficientes, por el mismo camino que el Panambi y con el ala del 1900D:
 * `clAlpha` de la línea sustentadora con su alargamiento —once, de ala
 * larga—, `cmAlpha` de un margen del 17 %, `clP` de la proporción de siempre,
 * y `clAileron` de la regla de la casa.
 */
/**
 * **Lo que pesa el JAZ 60 en su vuelo típico**, kg: su masa sin combustible
 * más la mediana de lo que carga en sus rutas, 724 kg (ADR 0019). Lo
 * comprueba `peso.test.ts`.
 */
const MASA_DEL_ARASUNU = 6572 + 724;

/**
 * **Las velocidades del 1900D a la masa de su ficha**, m/s indicados.
 *
 * - **Vr y V1, las de su manual**: 102 y 100 nudos a 16.000 lb (TSB,
 *   A97C0229, que las cita de su manual de vuelo), escaladas con la raíz de
 *   la masa a los 7.296 kg de la ficha, 16.085 lb.
 * - **Vref, 1,3 veces la pérdida con los flaps de aterrizaje** (14 CFR 23.73).
 *
 * **La Vr salía de la regla de los reactores, y con los flaps de verdad ya no
 * es la suya.** Con la primera muesca a diez grados, 1,1 veces la pérdida con
 * los flaps de despegue daba 101 nudos a 16.000 lb, al lado de los 102 del
 * manual. Pero el 1900D despega con 17,5°, que sustentan más: la regla da ahora
 * 98,6 nudos a la masa de la ficha. Esa regla es un suelo —no menos de 1,1
 * veces la VMU, 14 CFR 23.51 c—, y el manual rota más arriba, así que manda
 * el manual.
 *
 * - **V2, también la de su manual**: 108 nudos a 16.000 lb, del mismo informe,
 *   que a la masa de la ficha son 108,3. El suelo de la norma con la pérdida a
 *   un g del modelo y sus 17,5°, 1,13 veces, da 101,3: su manual elige más,
 *   que es lo que hace un bimotor de cercanías para subir con un motor. La
 *   enseñaba en 118, de la pérdida sin flaps (enmienda H10e del ADR 0027).
 *
 * Eran 101,5 y 99,5, de la regla con los diez grados que no tiene; y antes
 * 80, 74 y 93 nudos, con el ala y el peso del Twin Otter.
 */
const VELOCIDADES_DEL_ARASUNU = {
  vr: 102 * Math.sqrt(MASA_DEL_ARASUNU / (16000 * 0.45359237)) * 0.514444,
  v1: 100 * Math.sqrt(MASA_DEL_ARASUNU / (16000 * 0.45359237)) * 0.514444,
  v2: 108 * Math.sqrt(MASA_DEL_ARASUNU / (16000 * 0.45359237)) * 0.514444,
  vref: 107.7 * 0.514444,
} as const;

export const ARASUNU: AircraftConfig = {
  id: "jaz-60",
  name: nombreEnteroDe("jaz-60"),
  descriptionKey: "aircraft.arasunu.description",
  /*
   * **Su vuelo típico**, 7.296 kg: un 6 % por debajo de su peso máximo, que
   * es como sale un 1900D en un salto corto. Eran 5.600 kg, el peso del Twin
   * Otter. Ver `masaSinCombustible` y `peso.test.ts`.
   */
  mass: MASA_DEL_ARASUNU,
  /*
   * **Lo que le deja su peso máximo para el vuelo más largo que tiene en el
   * juego**: de Pettirossi a Pedro Juan Caballero, con el alternativo y la
   * reserva, 1.194 kg de combustible, que con las 17.120 lb del 1900D (7.766
   * kg, FSF 2004 y TAR 98/07) dejan 6.572 kg para el avión y la gente.
   *
   * Es menos que el pasaje lleno, y es lo de verdad: el 1900D vacío pesa
   * 4.932 kg (10.874 lb, hoja de especificaciones de Raytheon) y con dos de
   * cabina y diecinueve de pasaje con su maleta, a las masas estándar de la
   * norma europea para diez a diecinueve plazas (CAT.POL.MAB.100, tablas 1 a
   * 3), son 6.926: con todos sentados no cabe ese combustible, y salen tres
   * o cuatro menos. Un 1900D lleno hace unas 380 millas; más lejos, deja
   * gente en tierra.
   *
   * Eran 4.886, la carga que dejaba el peso del Twin Otter.
   */
  masaSinCombustible: 6572,
  /*
   * **El ala del 1900D**: 17,66 m de envergadura —57 ft 11,17 in hasta la
   * punta de los winglets, en la vista en tres planos del TAR 98/07— y
   * 28,8 m², la que da su operador Chalair. Eran 19,8 m y 39 m², las del Twin
   * Otter. La cuerda media, la superficie entre la envergadura.
   */
  wingArea: 28.8,
  wingSpan: 17.66,
  chord: 1.63,
  // Escaladas por masa y envergadura con la proporción que comparten el Navion
  // y los tres de la flota: `Ixx ≈ 0,012·m·b²`; las otras dos, en la misma
  // proporción que tenían con ella.
  inertia: { xx: 27000, yy: 40000, zz: 62000 },
  /*
   * **El empuje de dos PT6A-67D**, de 1.279 shp cada uno (954 kW, FSF 2004;
   * el motor, también en el TAR 98/07), con la hélice Hartzell de cuatro palas
   * de 2,79 m. La recta de empuje de un avión de hélice tiene dos números, el
   * de parado y la velocidad a la que llega a cero, y salen de dos cifras del
   * 1900D:
   *
   * - **Sube 2.615 ft/min** a su peso máximo al nivel del mar (hoja de
   *   especificaciones de Raytheon). A unos 140 nudos, con la resistencia de
   *   este ala, eso pide 19,2 kN.
   * - **Cruza a 274 nudos a 25.000 ft** con 15.000 lb (FSF): allí arriba la
   *   recta tiene que dar, como poco, lo que frena el avión, unos 5,8 kN.
   *
   * Una recta que acaba en 230 m/s y sale de 28 kN pasa por las dos. Es menos
   * de lo que daría la teoría del disco a esa potencia —unos 36 kN con una
   * figura de mérito de 0,65— porque la recta es recta y la hélice de verdad
   * no: lo que se pide es que suba y corra como el avión. Eran 14.000 N, los
   * del Twin Otter.
   */
  maxThrust: 28000,
  heliceSinEmpujeA: 230,
  // Los 1.279 shp de cada PT6A-67D: de lo que sale lo que gasta. Ver `potenciaAlEje`.
  potenciaAlEje: 2 * 1279 * 745.7,
  /*
   * **665 galones US de queroseno**, 4.456 lb a 6,7 lb el galón (*Plane &
   * Pilot*, «Beechcraft 1900»; 4.458 en la hoja de Raytheon). Sin él, la
   * cuenta de su clase le dejaba 1.075 kg, un catorce por ciento de lo que
   * pesa, y los vuelos largos salían con el depósito «lleno» a media carga.
   */
  combustibleUtilizable: 2021,
  motores: 2,
  // Cables, como el Beech 1900D: no lleva mandos eléctricos. Ver `mandos`.
  mandos: "convencionales",
  // A 2,62 m del eje, la mitad de la vía del tren, que se mete en la góndola:
  // 8 ft 7 in en la vista en tres planos del TAR 98/07. Eran 3,10, las del ala
  // del Twin Otter. Es `MOTOR` en su modelo.
  motoresA: [-2.62, 2.62],
  alturaCritica: null,
  helicesContrarrotativas: false,
  /*
   * La hélice de 2,79 m del 1900D: más del doble de disco que la del bimotor
   * de pistón, y más del doble de freno en molinete. Por eso un turbohélice de
   * línea la pone en bandera **solo**: la *autofeather* va armada en cada
   * despegue. Eran 0,72 con una de 2,64: en molinete frena el disco, un 12 %
   * más grande. En bandera se queda en 0,06: lo que frena ahí es el canto de
   * cuatro palas, que casi no cambia.
   */
  motorParado: { molinete: 0.81, bandera: 0.06, autoBandera: true },
  /*
   * **274 nudos**, su crucero máximo a 25.000 ft y 15.000 lb (FSF, 1998 y
   * 2004). Eran 90 m/s, 175 nudos, el crucero del Twin Otter: el 1900D va
   * más de la mitad más rápido, y se nota en todos los tiempos de vuelo.
   */
  cruiseSpeed: 274 * 0.514444,
  // Siete mil seiscientos: veinticinco mil pies, la altitud máxima de
  // operación del 1900D (TAR 98/07, que cita la sección 2 de su manual).
  alturaDeCrucero: 7600,
  reglasDeVuelo: "instrumentos",
  /*
   * **Cinco psi, los del Beech 1900D**, cuya placa de flaps lleva: un
   * turbohélice de diecinueve plazas se certifica como avión de cercanías y no
   * como avión de transporte, y su regla no le pide los ocho mil pies a su
   * techo. A veinticinco mil pies lleva la cabina a unos nueve mil, y por eso
   * su aviso no es el de los reactores. Sin aerofrenos: frena con las hélices
   * al ralentí y con el tren.
   */
  presurizacion: { diferencialMaximo: 5.0 * PSI, topeDeCabina: OCHO_MIL_PIES, avisoHablado: false },
  aerofrenos: null,
  /*
   * **Los frenos de un turbohélice de cercanías**: algo más que una avioneta,
   * con el antideslizante que el 1900D lleva como opción. Lo que le quita la
   * pista de verdad es la hélice en reversa —ver `tieneReversa`—; ni frenos de
   * tierra ni autofreno, que no los lleva ningún avión de su clase.
   *
   * **0,30, el que para en su manual con su Vref.** Su toma es de 2.790 ft
   * desde los cincuenta pies (*Plane & Pilot*, «Beechcraft 1900»), que a su
   * peso máximo al aterrizar, 16.765 lb (FSF, 2004), son los 4.667 ft de
   * pista que se le publican partidos por 0,6. El 0,38 se calibró con el peso
   * y la Vref del Twin Otter, 93 nudos; con el peso y la Vref del 1900D se
   * quedaba un 10 % corto de su manual (ADR 0027).
   */
  frenos: { enSeco: 0.3, psi: 100, antideslizante: 0.5 },
  frenosDeTierra: null,
  autofreno: false,
  cantosDeLaCarrera: null,
  // 7.766 kg, por encima de los 5.700 de la raya del ACAS II: lo lleva por
  // norma (TAR 98/07, sobre la regla 125.381 de Nueva Zelanda). Con el peso
  // del Twin Otter se quedaba debajo, con el TCAS I. Ver `tcas`.
  tcas: "TCAS II",
  adsB: true,
  avisosHablados: true,
  /*
   * **Sin los modos 3 y 5, porque no se sabe con qué números avisa.** La
   * norma del TAWS de clase A pide los dos —la pérdida de altura después de
   * despegar y el desvío por debajo de la senda del ILS (TSO-C151, por la
   * AC 23-18)—, pero las curvas son de cada caja, y la de un 1900D la pone
   * cada operador (ver `cuentaDeLaToma`). Con las de otra caja no se suena.
   * ADR 0027, enmienda H175. **Ni el 4**, por lo mismo: la norma lo pide y sus
   * sobres son de cada caja (enmienda H226).
   */
  modosDelAvisador: { modo3: null, modo5: false },
  /*
   * **La pérdida, con bocina y sin voz.** El 1900D la avisa con un computador
   * y un transductor de sustentación —«Pre-stall warning system to include:
   * stall warning lift computer, P/N 114-380051-5 and stall warning lift
   * transducer», hoja de tipo FAA A24CE, rev. 98, p. 40— que tocan una
   * bocina. Lo que oyen sus registradores: «[sound similar to stall warning
   * horn begins]» (NTSB, AAR-04/01, Air Midwest 5481, apéndice B) y «[sound of
   * horn similar to stall warning starts]» (FSF, *Accident Prevention*, julio
   * de 1998, el de Bangor). Ninguna voz.
   *
   * **Y sin voz de velocidad baja**: en esas dos transcripciones el avión se
   * frena hasta la pérdida y lo único que suena es esa bocina y la del tren.
   *
   * **El automático, sin cambiar y sin fuente**: no se ha encontrado qué
   * suena al soltarse el Collins APS-65 de un 1900D —ni tono, ni voz, ni luz—,
   * y no todos lo llevan («The accident airplane was not equipped with an
   * autopilot», AAR-04/01, p. 15). Se queda la voz que ya tenía, como
   * supuesto: ADR 0027, enmienda H10a.
   *
   * **El motor parado, como estaba y sin fuente**: el 1900D no lleva EICAS
   * sino un panel de avisadores, y no se ha encontrado si una parada de motor
   * suena ni cómo. Se queda la campanada larga (enmienda H10e).
   */
  avisosDeABordo: {
    perdida: { suena: "bocina", voz: false },
    velocidadBaja: null,
    automatico: "autopilot disconnect",
    motorParado: "campanada",
    /*
     * **Sin fuente.** Es de la parte 23, categoría de cercanías, y la norma
     * del aviso, la 25.703, no es la suya; ni su hoja de tipo (A24CE) ni lo
     * leído de la NTSB y la TSB dicen si lo lleva. ADR 0027, enmienda H14a.
     */
    configuracionDeDespegue: null,
    /*
     * **Sin fuente.** Que lleva bocina del tren lo cuenta un informe de la
     * NTSB de un 1900D (N218YV, 2011) citando su QRH, y solo se ha visto en
     * el extracto de un buscador. Qué la dispara —palancas, flaps— y si se
     * calla, no se ha encontrado del 1900D: lo que sale son los manuales del
     * Ejército de los King Air (C-12, TM 1-1510-218-10 y otros), que son otro
     * tipo, y su AFM no se ha leído. Que pita de verdad lo confirma el
     * informe (NTSB, CEN11IA341: «The gear unsafe warning horn sounded just
     * before touchdown»), sin decir qué la dispara; lo de las palancas por
     * debajo de lo que sostiene el vuelo es de un King Air A100 (TSB,
     * A00H0007), otro tipo. ADR 0027, enmiendas H170 y H228.
     */
    bocinaDelTren: null,
    /*
     * **Sin fuente.** Es de turbina, y la norma de la parte 23 le pedía un
     * aviso sonoro de velocidad (14 CFR 23.1303 e, hasta 2017), pero la guía
     * de examen de su tipo (ASA, *BE-1900*) da su Vmo y su Mmo sin nombrar
     * aviso ninguno, y lo de una bocina es de un cuaderno del King Air 350,
     * otro tipo, visto solo en el extracto de un buscador. No suena hasta que
     * se sepa: ADR 0027, enmienda H176.
     */
    sobrevelocidad: null,
  },
  /*
   * **Solo *five hundred*, y solo sin ILS delante**: lo único que se puede
   * asegurar de su clase. Un turbohélice de diecinueve plazas vuela con un
   * TAWS de clase A (14 CFR 135.154), y la clase A lleva, entre las funciones
   * del GPWS, «descent of the airplane to 500 feet above the terrain or
   * nearest runway elevation (voice callout "Five Hundred") during a
   * non-precision approach» (FAA, AC 23-18, 2000, §3.d, sobre el TSO-C151a).
   * Se cantaba en todas las tomas, también con la senda de un ILS delante.
   *
   * Y no se ha encontrado más fuente que esa. El TAWS de un 1900D no es uno
   * de serie con su cuenta en el manual del avión: es el que le pone cada
   * operador, cada uno con su menú —un Sandel ST3400 con el STC de Maxcraft
   * (Transport Canada, SA12-78), o el T2CAS de ACSS que Raytheon ofrecía
   * como opción desde 2007—, y sin el de su clase el resto de la cuenta no
   * se canta. Ver `cuentaSoloSinIls`.
   */
  cuentaDeLaToma: [500],
  cuentaSoloSinIls: true,
  /*
   * **Y sin *minimums***: no lo pide la norma del TAWS y no se ha encontrado
   * en ningún documento del 1900D. Lo dice la instructora, como lo diría
   * quien va a la derecha. Ver `cantaLosMinimos`.
   */
  cantaLosMinimos: false,
  // Persiana de plástico, como cualquier turbohélice regional.
  ventanillas: "persiana",
  /*
   * **248 nudos indicados hasta 13.200 ft, y Mach 0,48 por encima**, los de
   * su hoja de tipo: «Max. operating speed 285 m.p.h. (248 knots) up to
   * 13,200 ft. Max. operating Mach No. 0.48» (FAA A24CE, rev. 98, p. 39). Las
   * dos se sostienen una a otra: 248 indicados a 13.200 ft son Mach 0,47, que
   * es donde una toma el relevo de la otra. Eran 250 sin fuente.
   *
   * **Y 180 con el tren fuera**, a sacarlo, a meterlo y sacado: «Landing gear
   * extended 207 m.p.h. (180 knots)», con las mismas cifras para «Extension»
   * y «Retraction» (la misma página). Eran 184, de una placa que circulaba.
   */
  vmoKt: 248,
  vleKt: 180,
  /*
   * La placa del Beech 1900D, una por muesca de su palanca: «Partial flap
   * 17.5° 216 m.p.h. (188 knots)» y «100% position 35° 177 m.p.h. (154
   * knots)» desde el UE-79, o antes con el boletín 2512 (FAA A24CE, rev. 98,
   * p. 39); los primeros setenta y ocho llevaban 143 con los de aterrizaje. Se
   * leía por grados sobre una palanca de cuatro —10, 20 y 35—, con una de
   * veinte que el avión no tiene.
   */
  vfePorMuesca: [188, 154],
  alivioDeFlaps: false,
  mmo: 0.48,
  /*
   * **La VA del 1900D, 178 nudos**: «Maneuvering airspeed 205 mph (178
   * knots)» (FAA A24CE, rev. 121, modelo 1900D, p. 42), a su máximo de 17.120
   * lb; por debajo, con la raíz del peso. La de turbulencia de su manual no se
   * ha leído: los 170 nudos que circulan son del 1900C. Sin placa leída.
   */
  enTurbulencia: {
    cual: "maniobra",
    porPeso: [{ masa: 17120 * LIBRA, kt: 178 }],
    kt: null,
    bajoEl100: null,
    mach: null,
    enLaPlaca: false,
  },
  /*
   * **Vref, 1,3 veces la pérdida con los flaps de aterrizaje** a la masa de la
   * ficha (14 CFR 23.73). Eran 93 nudos, con el ala del Twin Otter. Ver
   * `VELOCIDADES_DEL_ARASUNU`.
   */
  approachSpeed: VELOCIDADES_DEL_ARASUNU.vref,
  // 130 nudos: Vref más veintitantos con los flaps de aproximación, por
  // debajo de los 135 de su categoría, la B (OACI, Doc 8168, vol. I, tabla
  // I-4-1-2). Eran 120, con la Vref del Twin Otter.
  velocidadDeCircuito: 130 * 0.514444,
  decisionSpeed: VELOCIDADES_DEL_ARASUNU.v1,
  rotationSpeed: VELOCIDADES_DEL_ARASUNU.vr,
  takeoffSafetySpeed: VELOCIDADES_DEL_ARASUNU.v2,
  // 23 ft 9,35 in, en la vista en tres planos del TAR 98/07.
  batalla: 7.25,
  // Del eje del fuselaje al suelo, como en su modelo: la punta de la pala a
  // 35 cm del suelo (13,82 in en la vista en tres planos).
  gearHeight: 2.1,
  // La del dibujo: ver `alturaDelAla`.
  alturaDelAla: -0.12,
  /*
   * La cola en T: el plano horizontal a unos quince pies del suelo, «the
   * horizontal stabilizer on a parked Beech 1900D is located about 15 feet
   * above the ground» (NTSB, AAR-04/01, Air Midwest 5481, p. 98); en la vista
   * en tres planos del TAR 98/07 (p. 13), lo alto de la cola a 14 ft 10,8 in
   * y el plano de cuerda del estabilizador 0,13 m por debajo, 4,45 m. El
   * brazo, del cuarto de la cuerda media del ala al del estabilizador, medido
   * en la planta de esa vista a escala: unos 9,5 m. Ver `loQueNotaLaCola`.
   */
  colaEnT: { altura: 4.45, brazo: 9.5 },
  /*
   * Apoyo al rotar: el eje de las principales, 0,66 m por detrás del centro
   * de gravedad: `PRINCIPAL_Z` y `centro_de_gravedad` en
   * `modelos/jaz-60-arasunu.py`. Eran 0,58 con el ala del Twin Otter, de más
   * cuerda.
   */
  mainWheelsAft: 0.66,
  trenRetractil: true,
  // Veinticinco: «positive rate, gear up». Un turbohélice regional mete el tren
  // a los pocos segundos de despegar, no a trescientos metros.
  meteElTrenA: 25,
  /*
   * **Seis segundos, a salir y a entrar.** El tren de un turbohélice de
   * cercanías lo mueve una bomba hidráulica propia en el ala, como el del
   * 1900D, y los seis segundos de su subida son la cifra que circula en el
   * material de instrucción de ese avión; el manual de vuelo que la daría no
   * es público, así que es la estimación de su clase y no una cita. Por
   * debajo de la del bimotor de pistón porque sus patas son cortas para su
   * peso y la bomba es de avión de línea.
   */
  tardaElTren: { sale: 6, entra: 6 },
  /*
   * **15,4°, medidos en su dibujo y no del fabricante**: no se ha encontrado
   * publicada la actitud a la que toca la cola de un 1900D. Es la actitud a
   * la que, girando sobre las principales, la panza de
   * `modelos/jaz-60-arasunu.py` llega al suelo (`apoyo.test.ts`); si el dibujo
   * cambia, esa prueba lo dice. Eran 10° sin fuente. Ver la enmienda H10b del
   * ADR 0027.
   */
  maxGroundPitch: 15.4 * (Math.PI / 180),
  // 5,5 m de morro y doce centímetros: 1,3°.
  minGroundPitch: -0.022,
  // Flaps grandes: es lo que le permite entrar en pistas cortas, que es para
  // lo que existe un turbohélice regional.
  llevaFlaps: true,
  flapsLift: 0.65,
  flapsDrag: 0.09,
  /*
   * **Arriba, 17,5° y 35°: las tres posiciones del 1900D**, las de su hoja de
   * tipo —«Partial flap 17.5°», «100% position 35°» (FAA A24CE, rev. 98, p.
   * 39)— y las de la FAA midiendo una aerolínea: «There are three flap
   * positions for this aircraft: retracted, half, and full. The three detent
   * positions were recorded as "Up," "Approach," and "Down."» (DOT/FAA/AR-08/50,
   * 2017, p. 39). Eran cuatro, 0, 10, 20 y 35, las de la palanca de toda la
   * flota: enseñaban una muesca de veinte grados que el avión no tiene.
   *
   * **Y se despega con la de aproximación**, que es la primera muesca: en las
   * 8.740 salidas de ese mismo estudio, «the initial climb immediately
   * following liftoff, with the flaps in the approach position» (p. 26). Su
   * manual de vuelo admite también despegar sin flaps —así salió el de Bangor
   * de la FSF, julio de 1998—, pero no se ha podido leer cuál llama normal.
   * Ver `muescasDeLaPalanca` y el ADR 0027, enmienda H10a.
   *
   * Lo que tardan de arriba abajo no está en ninguna fuente que se haya podido
   * leer: se quedan los doce segundos de antes, seis por muesca.
   */
  muescasDeFlaps: [0, 17.5, 35],
  tardanLosFlaps: 12,
  appearance: {
    // La librea de la casa, con la T de la cola del color del casco encima
    // de la deriva verde, como en su ilustración: lo que se lee de lejos es
    // la forma de la T. Iba con la franja, las góndolas y la T en ocre, que
    // en el hangar se veían naranjas.
    ...LIBREA,
    blades: 4,
    motivo: "sol",
  },
  /*
   * **Cuatro segundos del ralentí al 95 %, y cuatro de vuelta.** El PT6A-67D es de
   * turbina libre, y su potencia «lags for several seconds when the pilot moves
   * the power lever from flight idle to a high power setting» (FAA-H-8083-3C,
   * 15-11); la norma le deja cinco (14 CFR 33.73(b)). Bajando, la misma
   * constante de tiempo que subiendo: ver el ADR 0034.
   */
  respuestaDelMotor: { subida: 4, bajada: 4 },
  sound: {
    engine: "turboprop",
    cylinders: 0,
    // Las cuatro palas de su hélice, que es lo que canta en un turbohélice.
    palasDeFan: 4,
    /*
     * **1700 vueltas de hélice a tope**: las del PT6A-67D, que es el motor del
     * 1900D (EASA, TCDS IM.E.008, «Speed Limits»: 1700 rpm, el 100 %). Estaban
     * en 2000, sin fuente. En vuelo el regulador la tiene ahí y su nota no se
     * mueve con el gas: ver `vueltasDeLaHelice` en `audio/receta-del-motor.ts`.
     * Las de ralentí en tierra, sin fuente todavía.
     */
    idleRpm: 900,
    maxRpm: 1700,
    growlHz: 420,
    growlRise: 260,
    /*
     * **El tren más ruidoso de la flota**, y no por grande: el principal se
     * mete en las góndolas de los motores, pegado al pasaje y sin el suelo
     * grueso de un avión de línea en medio. Limpias como todo avión de
     * transporte de su clase; sin APU, que este tamaño no la lleva, y con
     * ventiladores que solo van con los motores en marcha.
     */
    ruidos: {
      tren: 0.85,
      flaps: "hidraulicos",
      limpias: true,
      apu: false,
      aire: "ventilacion",
      aislamiento: 0.45,
    },
  },
  aero: {
    cl0: 0.3,
    // `2π/(1+2/(AR·e))` con su alargamiento, 10,83. Era 5,03 con el 10,05 del
    // Twin Otter.
    clAlpha: 5.1,
    /*
     * **~14,4°: el que da su pérdida limpia**, 101 nudos a 16.950 lb y su peso
     * máximo de entonces (FSF, 1998), un `CL` máximo de 1,58. Eran 0,27, ~15°,
     * sin cifra con la que medirlo.
     */
    alphaStall: 0.2515,
    /*
     * **Treinta milésimas, el que deja ir a fondo a su crucero.** Con sus 36 kN
     * y la recta que acaba en 210 m/s, a 1.500 m a fondo va a unos 145 m/s, y
     * a 25.000 ft sostiene sus 274 nudos. Eran 28, las del Twin Otter: el
     * 1900D lleva más apéndices —winglets, aletas bajo la cola y estabilones—
     * y un fuselaje más alto.
     */
    cd0: 0.03,
    oswald: 0.8,
    cyBeta: -0.55,
    cm0: 0.045,
    // Un margen del 17 % de la cuerda: `−0,17·clAlpha`.
    cmAlpha: -0.867,
    /*
     * **El amortiguamiento de cabeceo lo pone la cola**, y va referido al ala:
     * `cmQ ∝ S_t·l_t²/(S·c²)`. Con el plano de cola del 1900D, 5,63 m de punta
     * a punta donde el modelo llevaba 6,9, sobre un ala de 28,8 m² y 1,63 de
     * cuerda donde eran 39 y 2,0, la cuenta da unos −27: con los −16 de antes
     * el ala nueva le quitaba la mitad.
     *
     * **Y se queda en esos −27.** Estaba en −24, y no por la cuenta sino por
     * el listón de `referencia.test.ts`, que no dejaba pasar de 2,5 veces el
     * Navion: −24 eran 2,41, pegado al borde, y la cuenta lo dejaba fuera. Ese
     * listón está para cazar un signo cambiado o un cero de más, no para
     * decidir el tamaño de un avión, y un ala de 1,63 m de cuerda con la cola
     * a nueve metros amortigua más que la del Navion por esa misma cuenta: el
     * listón sube a tres para el cabeceo. Con −27 el corto período a crucero
     * se amortigua con ζ 0,49 en vez de 0,47 —el nivel 1 de la MIL-F-8785C
     * empieza en 0,35—. La superficie de su plano de cola no se ha encontrado
     * publicada, que es lo que afinaría la cifra (ADR 0027, enmienda H10a).
     */
    cmQ: -27,
    cmElevator: 0.5,
    clBeta: -0.095,
    // `clAlpha/10,7`, la proporción de siempre.
    clP: -0.48,
    // ~55 °/s a 175 nudos: con menos envergadura, el mismo alerón rueda más
    // deprisa, y se baja en proporción. Era 0,054, 60 °/s con el ala del Twin
    // Otter.
    clAileron: 0.047,
    cnBeta: 0.09,
    cnR: -0.16,
    /*
     * **El timón que da su Vmc por debajo de lo que su manual permite.** Sus
     * velocidades de despegue la acotan: la Vr no puede bajar de 1,05 veces
     * la Vmc (14 CFR 23.51 c 2 ii), y su manual rota a 102 nudos a 16.000 lb
     * (TSB, A97C0229). Con este timón, la del modelo sale en 85. Era 0,035,
     * que con el empuje y el ala del 1900D la subía por encima de su V1.
     *
     * **La de su manual son 92 nudos indicados**, y no se ha puesto todavía:
     * «Air Minimum Control Speed VMCA, Flaps 0°: 95 KCAS, 92 KIAS; Flaps 17°:
     * 93 KCAS, 92 KIAS» (Raytheon, *1900D Airliner* AFM, sección II,
     * *Limitations*, p. 2-3). La da un timón de 0,042, y con él el pie de
     * tecla en la carrera —que en este avión pide `pieDeTecla` del pedal—
     * deja de volver al eje a tiempo en el peldaño de arriba
     * (`carrera-fina.test.ts`, 16,8 s donde se piden 8). Ponerla es afinar
     * antes ese pie. ADR 0027, enmienda H20e.
     */
    cnRudder: 0.05,
    cnAileron: -0.003,
  },
};

/**
 * JAZ 90 *Arai* — reactor de ala en flecha.
 *
 * El último peldaño de la flota y el único con turbinas. *Arai* es nube, y
 * nombra lo que hace: es el único que va por encima de ellas.
 *
 * Lo que enseña su silueta son dos cosas a la vez: **el ala en flecha** y los
 * motores colgados por debajo. Las dos van juntas y las dos tienen su porqué
 * —la flecha retrasa la compresibilidad, los motores bajo el ala descargan la
 * estructura y se cambian sin desmontar nada—, y las dos se reconocen de un
 * vistazo, que es la destreza del álbum.
 *
 * Y trae consigo lo que un reactor cambia de verdad, que no es la velocidad:
 * **es que todo tarda más**. El fugoide de este avión dura noventa segundos y
 * el del entrenador treinta y tres, y eso no es un número, es la sensación de
 * pilotar algo grande. El banco lo mide contra la cuenta de Lanchester, que
 * dice que el período crece con la velocidad — ver `prestaciones.test.ts`.
 *
 * ## Se llamó Kuarahy durante un rato
 *
 * Y no voló con ese nombre ni un día: la raíz ya es de *Kuarahy-memby*, la
 * ardilla de Granja Óga, que es la misma colisión por la que el biplano dejó
 * de llamarse Kuarahy. Estuvo hecho y reservado —medido por el banco, fuera
 * del hangar— hasta que se bautizó. Ver `flota.ts` y #69.
 */
export const ARAI: AircraftConfig = {
  id: "jaz-90",
  name: nombreEnteroDe("jaz-90"),
  descriptionKey: "aircraft.arai.description",
  mass: 30000,
  /*
   * **20.700 kg de avión en orden de operaciones y 5.400 de pasaje**: el BOW
   * del manual de aeropuertos del Embraer 170 (APM-170, tabla 2.1) y unas
   * cincuenta y siete personas con su maleta: la masa estándar de un adulto
   * en Europa, 84 kg (Reglamento (UE) 965/2012, CAT.POL.MAB.100), y unos
   * once de bodega cada una. Por debajo de sus 30.140 kg de masa máxima sin
   * combustible.
   */
  masaSinCombustible: 26100,
  /*
   * **9.335 kg de combustible utilizable**, 11.625 l: «Maximum Usable Fuel» de
   * la ficha de Embraer del E175, que lleva el mismo ala y los mismos
   * depósitos que el 170, y la misma cifra que daba la del E170. Era la
   * proporción de su clase, un tercio de su masa: 9.900 kg, más de lo que le
   * cabe.
   */
  combustibleUtilizable: 9335,
  wingArea: 72.0,
  wingSpan: 26.0,
  chord: 3.0,
  /*
   * **Cortas, y se quedan así de momento.** Puestas a mano al nacer el avión,
   * sin cita: un radio de cabeceo de 3,2 m en un avión de 29,9, el 60 % del de
   * los dos reactores de transporte con dato —un tercio de la inercia de su
   * clase—. Las de su clase serían 358.000, 919.000 y 1.270.000 kg·m²: los
   * radios de Roskam medios del Fokker 100 cargado (Decloedt, TU Delft, 2016,
   * tabla 5.11) y del 747 de la CR-2144, con su ala y su largo.
   *
   * **Se pusieron y se quitaron** (ADR 0019, enmienda H118): con la de cabeceo
   * de su clase, el automático de la final y la recogida, afinados con este
   * morro ligero, lo columpian —en la final, ±5° de cabeceo cada seis segundos—
   * y toca duro: en la mesa, 51 duras de 60 donde había ninguna; volado entero,
   * a 4,08 m/s. Ponerlas pide antes su lazo de cabeceo. Y por lo mismo no lleva
   * todavía las inercias del combustible ni de la carga: con estas, el
   * combustible del Fokker 100 giraría más lejos que el avión entero.
   *
   * **El lazo del automático ya vuela con ellas** (enmienda H120): con el
   * amortiguador a la medida de lo que se amortigua solo el morro
   * (`AMORTIGUAMIENTO_SUFICIENTE`), la final con las de su clase va tan quieta
   * como con estas. Lo que falta es la recogida del piloto del banco, afinada
   * con este morro: con las de su clase toca duro en un tercio de las finales
   * de la mesa, donde con estas casi en ninguna.
   *
   * **La recogida ya cuenta lo que tarda el morro** (enmienda H129): con las de
   * su clase, de un tercio de duras a una de cada once en Los Rodeos y una de
   * cada seis en Gran Canaria —128 a 26 de trescientas y 94 a 47—, y con estas,
   * una o dos de cada cien, como antes. Siguen siendo de seis a nueve veces lo
   * de ahora: con un morro que tarda, la recogida que se nivela arriba y
   * sostiene la actitud no llega a tiempo a la racha que lo hunde después. Así
   * que sigue con estas, y sin las del combustible ni la carga, hasta que la
   * recogida lo vuele.
   */
  inertia: { xx: 243000, yy: 300000, zz: 487000 },
  /*
   * **Dos turbofanes de sesenta kilonewtons, que es lo que lleva su clase.**
   *
   * Estaba en 58.000 N para las dos, o sea la mitad: relación empuje/peso
   * 0,197 cuando un regional de treinta toneladas con dos CF34 va por 0,33
   * (E-170: 2 × 63,2 kN, ficha de tipo EASA A.135). Con el empuje de antes
   * necesitaba 3.057 m para irse del suelo; con éste, 1.111, que es lo que
   * dice el manual de aeropuertos para un avión de esta clase.
   */
  maxThrust: 126000,
  /*
   * **Doscientos veinte metros por segundo, que son Mach 0,75 arriba.**
   *
   * Estaba en 180 —350 nudos— y eso es velocidad de subida, no de crucero: un
   * regional de esta clase cruza a M 0,78 en el nivel 350, o sea unos 230 m/s
   * de verdadera. Con 180, el avión sostenía su «crucero» con un tercio de
   * gas, que es lo que delataba que el número no era el suyo.
   */
  motores: 2,
  /*
   * **Mandos eléctricos, los de un regional de hoy**: la palanca pide
   * trayectoria y, suelta, el avión la sostiene y se compensa solo, como la ley
   * normal de Airbus y la de los Embraer E2. Es el único de la flota. Ver
   * `mandos` y `flight/mano.ts`.
   */
  mandos: "electricos",
  // Colgados en el quiebro del ala, a cuatro metros cuarenta: `QUIEBRO` en su
  // modelo.
  motoresA: [-4.4, 4.4],
  alturaCritica: null,
  helicesContrarrotativas: false,
  /*
   * Un fan en molinete, que no tiene bandera: la cuenta de Torenbeek con la
   * toma y la tobera de un motor de esta clase —de metro y pico de diámetro—
   * da una cuarta de metro cuadrado. Frena poco al lado de una hélice.
   */
  motorParado: { molinete: 0.25, bandera: null, autoBandera: false },
  cruiseSpeed: 220,
  // Once mil: treinta y seis mil pies, donde cruza un reactor regional.
  alturaDeCrucero: 11000,
  reglasDeVuelo: "instrumentos",
  /*
   * **Ocho coma cuatro psi, los de la familia de Embraer**: es el tope del
   * control de presión del ERJ (resumen del AOM del EMB-145, C. Regli), y con
   * él la cabina queda en ocho mil pies a cuarenta y un mil, el techo del
   * E-170. Y su aviso habla: la caja dice *cabin* con la cabina por encima
   * de diez mil pies, que es la voz de ese aviso en la familia de Embraer.
   *
   * Los aerofrenos, calibrados con lo que hace su clase en un descenso de
   * emergencia: gas al ralentí, aerofrenos fuera y a su velocidad máxima, un
   * birreactor de pasillo único baja de 35 000 a 10 000 pies a una media de
   * seis o siete mil pies por minuto, unos cuatro minutos. Ver
   * `despresurizacion.test.ts`.
   */
  presurizacion: { diferencialMaximo: 8.4 * PSI, topeDeCabina: OCHO_MIL_PIES, avisoHablado: true },
  aerofrenos: 0.025,
  /*
   * **Frenos de carbono con antideslizante modulado, frenos de tierra y
   * autofreno**, como cualquier reactor de su clase. Neumáticos a unas 170
   * psi.
   *
   * **Cuarenta y nueve centésimas en seco: lo más que deja frenar la casa,
   * hacia la pista de Embraer con la Vref de la FAA.** A su máximo al
   * aterrizar de 32.800 kg Embraer publica 1.228 m de pista (hoja de
   * especificaciones del E170), la distancia del manual partida por 0,6: 737
   * m desde los cincuenta pies. Con los 123 nudos de Vref de la FAA a esa
   * masa, la senda de su clase y los dos segundos entre tocar y frenar del
   * todo (`segundosHastaFrenar`), cerrarla pediría 0,53, y con 0,53 el avión
   * frena de media más de medio g, que es frenar como un coche
   * (`frenada.test.ts`). Con 0,49 frena 0,49 g y pide 1.266 m, un 3 % más que
   * Embraer: lo que falta es, casi seguro, el aire de su clase o la Vref de
   * otros flaps (ADR 0027, enmienda H20e). Eran 0,45, calibrados sin esos
   * segundos y cruzando a unos 127 nudos que no tenían fuente.
   */
  frenos: { enSeco: 0.49, psi: 170, antideslizante: 0.8 },
  frenosDeTierra: { resistencia: 0.07, sustentacion: 0.7 },
  autofreno: true,
  // Los de los E-Jets, que en la carrera no cantan nada. Ver `cantosDeLaCarrera`.
  cantosDeLaCarrera: "embraer",
  tcas: "TCAS II",
  adsB: true,
  avisosHablados: true,
  /*
   * **Los dos, con su voz**: su EGPWS lleva el «Mode 3 ALT loss after T/O or
   * G/A "don't sink"» y el «Mode 5 Excessive low G/S deviation "glideslope"»
   * (C. Regli, *Embraer EMB190 – Summary*, 2025, p. 1-57; la familia comparte
   * cabina). Regli no da números: van los de la caja de Honeywell para
   * transporte, el MK V/VII, «intended for Air Transport type aircraft»
   * (*EGPWS Line Maintenance Manual*, 060-4199-180, 2010, hoja 11), en su guía
   * del piloto (060-4241-000, pp. 13-19). Que sean esos es supuesto de
   * familia: EGPWS es el nombre del de Honeywell. ADR 0027, enmienda H175.
   */
  modosDelAvisador: { modo3: MODO_3_DEL_MK_V, modo5: true },
  /*
   * **Y el 4, con los sobres del MK V**: su EGPWS lleva el «Mode 4 Unsafe
   * terrain clearance "too low" "terrain" / "gear" / "flap"» (Regli, p. 1-57),
   * y el *too low gear* salta «< 190KIAS and below threshold ALT» (p. 1-52),
   * que es el 4A de la guía del MK V (060-4241-000, p. 16). Es otro aviso que
   * la voz «LANDING GEAR» de la caja del tren, y suenan los dos.
   *
   * **Y su modo 7, la cortante de viento**: «Mode 7 WS alerts "Caution
   * windshear" MC or 3x"windshear" MW, 10 .. 1500ft» (Regli, p. 1-57). Se
   * puso cuando el viento del juego tuvo la microrráfaga de la tormenta que lo
   * dispara (#35); la precaución, sin umbral leído, no. ADR 0027, enmiendas
   * H226 y H244.
   */
  modo4DelAvisador: MODO_4_DEL_MK_V,
  modo7DelAvisador: true,
  /*
   * **El automático se suelta diciendo «autopilot», no «autopilot
   * disconnect».** En el registrador del ERJ-170 de Shuttle America en
   * Cleveland, con la nota «Voice identified as aircraft mechanical voice»:
   * «auto-pilot, auto-pilot» (NTSB, AAR-08/01, transcripción del CVR). Ver
   * `VOZ_DEL_AUTOMATICO_DE_EMBRAER` en `audio/cabina.ts`.
   *
   * **La pérdida, con el sacudidor de palanca**, que es el aviso de la
   * familia: «triggered a stall warning (stick shaker) for 2 seconds» (SUB de
   * Austria, informe final del E195 de Salzburgo, 2017, p. 9). Era la bocina
   * de una avioneta. **Si además la dice una voz no se ha podido leer** en
   * ninguna fuente —ese registrador no se guardó, y el «STALL» de su tabla de
   * llamadas es el de quien vuela—, así que se queda el «stall, stall» que
   * tenía, como supuesto. ADR 0027, enmienda H10a.
   *
   * **La velocidad baja no la dice: esa voz llegó con el E2.** En el informe
   * de evaluación operacional de Transport Canada de los E-Jets (rev. 1,
   * 3-11-2023, apéndice 3, p. 69), entre lo que cambia del E190 al E190-E2:
   * «AURAL ALERTS — "Low Speed, Low Speed" implemented». El E1 no la tenía, y
   * el E170 es E1, con el mismo tipo de licencia que el E190 (la tabla de la
   * portada). Que falte también en el E170 es por familia: el informe lo dice
   * del E190. Llevaba un *airspeed low* sin fuente; ahora no tiene aviso
   * sonoro propio, y avisa la pérdida cuando llega. Enmienda H20e.
   *
   * **El motor parado, una precaución**: «EICAS amber FAIL on N1» y su lista,
   * «QRH EAP "ENG FAIL"» (C. Regli, *Embraer EMB190 – Summary*, 2025, p.
   * 2-29; la familia comparte cabina). Con qué suena una
   * precaución en un E-Jet no se ha encontrado: se queda la campanada larga
   * (enmienda H10e).
   */
  avisosDeABordo: {
    perdida: { suena: "sacudidor", voz: true },
    velocidadBaja: null,
    automatico: "autopilot",
    motorParado: "campanada",
    /*
     * **Lo lleva, y no se ha encontrado cómo suena.** Es de la parte 25 y la
     * 25.703 le pide un aviso sonoro de configuración de despegue. Qué dice
     * su voz —en la familia se habla de mensajes «NO TAKEOFF…», pero solo en
     * foros, en fichas de estudio y en el ERJ-145, que es otro tipo (Federal
     * Register, E6-14288, 2006)— no está en nada de primera mano. El informe
     * de la ATSB del E190 VH-UYI que despegó mal configurado en Honiara
     * (AO-2024-007) podría decirlo, y su servidor no respondía. ADR 0027,
     * enmiendas H14a y H228.
     */
    configuracionDeDespegue: null,
    /*
     * **Su voz, «LANDING GEAR»**, mientras una de las tres patas no esté
     * abajo y trabada y el avión «detects an intention to land»: «The flap
     * control is in position 5 or FULL, or the height of the aeroplane is
     * less than 700 ft above ground level and the thrust lever position is
     * less than 45° for two operational engines» (BEA, informe del ERJ170
     * F-HBXI, Toulouse, 11-5-2024, p. 11; y en vuelo, p. 3: «The LANDING GEAR
     * aural warning was activated on selecting the FLAPS 5 position»). No es
     * el «too low gear» del EGPWS, que va aparte (C. Regli, *Embraer EMB190 –
     * Summary*, 2025, p. 1-52).
     *
     * - **Los flaps**: 5 y FULL son los de aterrizar del E-Jet, y en la
     *   palanca del juego, de cuatro muescas, los de aterrizar son la última.
     * - **Los 45°, en la palanca**: la del E-Jet «Travels 81.5°, 5 detents:
     *   MAX (82°), TO/GA (and max continuous, 75°), IDLE (22°)» (Regli, p.
     *   1-26; la familia comparte cabina). Del ralentí al máximo hay 60°, y
     *   45° está a 23 de ellos: el 38 % del gas. Regli da 38° para el E1 y 45°
     *   para el E2 (p. 1-51); manda el BEA, que es de un E170.
     * - **Si se calla**: con los flaps a 5 o FULL, no: «F5-Ffull Always. Not
     *   silenceable» (Regli, p. 1-51). Del otro caso no dice nada, y el juego
     *   no tiene con qué callarla. La toma sin tren manda sacar los
     *   disyuntores AURAL 1 y AURAL 2 (BEA, p. 11).
     *
     * La voz espera su toma (`ESPERAN_SU_TOMA` en `audio/cabina.ts`): hasta
     * que esté grabada, avisa el juego como antes. ADR 0027, enmienda H170.
     */
    bocinaDelTren: {
      gasPorDebajoDe: (45 - 22) / (82 - 22),
      gasPorDebajoDeLaAltura: 700 * 0.3048,
      gasSoloConFlaps: false,
      flapsDesde: 1,
      suena: "voz",
      pitidosPorMinuto: null,
    },
    /*
     * **Sin fuente.** La 25.1303 c 1 se lo pide; que sea una voz, «HIGH
     * SPEED», y que mire también los flaps, solo se ha visto en el extracto
     * de un buscador de un documento de Embraer que no se abre entero, y lo
     * de la voz femenina es de un foro y del ERJ-145, otro avión. Su MMEL
     * (FAA, ERJ-170/190, rev. 19 en borrador) no lo nombra. Callarlo, solo
     * con los disyuntores AURAL 1 y AURAL 2, que callan todas las voces (BEA,
     * F-HBXI, p. 11). No suena hasta que se lea: ADR 0027, enmienda H176.
     */
    sobrevelocidad: null,
  },
  /*
   * **La de los E-Jets, sin cuatrocientos ni trescientos**: «RA calls: 2500,
   * 1000, 500, 200, 100, 50, 40, 30, 20, 10, MIN» (C. Regli, *Embraer EMB190 –
   * Summary*, 2025, p. 1-57, modo 6 del EGPWS:
   * <http://www.flite.ch/Emb/Summary_E190.pdf>). El *minimums* va aparte,
   * a la altura de decisión: ver `cabina.minimums`.
   */
  cuentaDeLaToma: [2500, 1000, 500, 200, 100, 50, 40, 30, 20, 10],
  cuentaSoloSinIls: false,
  // Y el «MIN» de esa misma lista, a la altura de decisión (Regli, p. 1-57).
  cantaLosMinimos: true,
  // Persiana de plástico, como cualquier reactor de pasillo único.
  ventanillas: "persiana",
  /*
   * **Ochenta centímetros por g**: trece metros de semiala con alargamiento
   * 9,4, escalados desde el 787 —ver `alaQueSeDobla` en la ficha—. En crucero,
   * casi un metro más arriba que en el puesto. Y a 1,5 Hz, el extremo rígido
   * de la horquilla, que es un ala corta.
   */
  alaQueSeDobla: { porG: 0.82, hz: 1.5 },
  // Reactor regional.
  vmoKt: 320,
  /*
   * **El del tren sale de su propia Vref, no de un avión real que no es.**
   *
   * Los primeros números vinieron del arquetipo —un regional de verdad— y su
   * tope de flaps quedaba en ciento cincuenta contra una Vref de ciento
   * treinta y dos: trece por ciento de margen, que no da ni para una
   * corrección en final. O sea que aterrizar de manual rompía los flaps.
   *
   * Lo cazó la prueba que dice que un límite que se pasa volando la
   * aproximación de manual no es un límite, es una trampa. Los flaps ya no
   * van por ahí: llevan la placa de verdad, abajo.
   */
  vleKt: 205,
  /*
   * **Y la placa de flaps, una por muesca.** Cinco, quince y treinta son
   * muescas del 737, y ésta es la suya —la del 737-800: 250, 200 y 175—.
   * Un regional de la misma clase dice lo mismo en su orden: el E-170 va de
   * 230 con la primera a 165 con la de aterrizaje.
   *
   * La de aterrizaje queda con el margen que pide la prueba de siempre: se
   * cruza el umbral a 118, y un límite que se pasa volando la aproximación de
   * manual no es un límite, es una trampa.
   */
  vfePorMuesca: [250, 200, 175],
  // Como el 737: los de aterrizaje suben solos a la muesca anterior.
  alivioDeFlaps: true,
  mmo: 0.82,
  /*
   * **La de penetración de turbulencia de los E-Jets**: 250 nudos por debajo de
   * FL100, y por encima 270 o Mach 0,76, la menor: «vRA / MRA 250kts < FL100,
   * 270kts / M 0.76 > FL100 (turbulent air penetration)» (C. Regli, *Embraer
   * EMB190 – Summary*, 2025, p. 1-2). Es del 190, de la misma hoja de tipo
   * que el 170 y con su misma VMO y su Mmo (EASA IM.A.001); el manual del 170
   * no se ha leído. No va con el peso, y la cinta no la marca.
   */
  enTurbulencia: {
    cual: "penetracion",
    porPeso: null,
    kt: 270,
    bajoEl100: 250,
    mach: 0.76,
    enLaPlaca: false,
  },
  /*
   * **La Vref del E170, la de la FAA: 124 nudos a su máximo al aterrizar**,
   * 73.413 lb, que a la masa de la ficha, con la raíz de la masa, son 117,7.
   * Es la base de datos de características de aeronaves de la FAA
   * (*Aircraft Characteristics Data*, octubre de 2024, fila E170, «Embraer ERJ
   * 170-100 IGW»: `Approach_Speed_knot` 124, `MALW_lb` 73.413, categoría C,
   * «AAC validated by Flight Standardization Board (FSB) report»), la misma de
   * la que sale la del 787-9. Y la categoría C es la que da a todos los E-Jets
   * el informe de evaluación operacional de Transport Canada (rev. 1, 2023,
   * § 13.4). La categoría se cuenta con la Vref a la masa máxima al aterrizar,
   * no con la de la ficha.
   *
   * Eran 132, sin fuente: 1,3 veces la pérdida con los flaps de aterrizaje de
   * un CL máximo de su clase. Enmienda H20e del ADR 0027.
   */
  approachSpeed: 124 * 0.514444 * Math.sqrt(30000 / (73413 * 0.45359237)),
  // Las 73.413 lb de esa misma fila de la FAA: la que cuenta su categoría.
  masaMaximaAlAterrizar: 73413 * 0.45359237,
  /*
   * **Ciento setenta nudos**: la de maniobra con los flaps del viento en cola,
   * y por debajo de su tope de flaps. Es categoría C —124 nudos de Vref a su
   * máximo al aterrizar, arriba—, que deja hasta 180.
   *
   * Vira con kilómetro y medio de radio, que es lo que mide el pasillo de su
   * circuito contra el terreno. Ver `pasilloDelCircuito`.
   */
  velocidadDeCircuito: 170 * 0.514444,
  /*
   * **Ciento veintinueve nudos, la Vr de su peso**: 1,1 veces su pérdida con
   * los flaps de despegue, 117. Ver `VR_SOBRE_LA_PERDIDA`.
   *
   * Eran 152, sin fuente, y por encima de su propia V2: con ellos rodaba 901 m
   * hasta rotar y el hangar le pedía 1.439 de pista, donde Embraer da 1.151 con
   * el pasaje lleno en un vuelo de quinientas millas, más pesado que el de la
   * ficha (hoja de especificaciones del E170). Con 133 pedía 1.124, la de
   * abortar desde su V1 (`acelerarYPararDeSuNorma`), y la V1 bajó en la misma
   * proporción, de 140 a 123 (H7, 13-11-2026). Y de 133 a 129, y la V1 de 123
   * a 119, cuando la Vref de la FAA subió la sustentación de sus flaps
   * (`flapsLift`, abajo): la regla es la misma y la pérdida con los de
   * despegue bajó de 121 a 117 (enmienda H20e).
   *
   * **Sin V2 de su tipo** con su masa: sale de su norma (`conUnMotor`). Era
   * 1,13 veces su pérdida con los flaps de despegue, 132,4 nudos, y a esa
   * velocidad el avisador sonaba virando a 26°, donde la norma pide treinta
   * sin aviso (14 CFR 25.143 h). La V2 no puede bajar de la que los da (25.107
   * c 3): 1,15 veces esa pérdida, 134,7 nudos, cinco y pico por encima de su
   * Vr. Un E175, con la misma ala y flaps 1, sale con la V2 dos nudos por
   * encima de la Vr (AAIB, G-FBJK, *Bulletin* 6/2019): enmiendas H10e y H241.
   */
  decisionSpeed: 119 * 0.514444,
  rotationSpeed: 129 * 0.514444,
  batalla: 11.5,
  // 3,35: la panza a metro setenta del asfalto y las góndolas a medio metro,
  // que es como va un reactor de esta clase. Con 2,8 la panza quedaba a metro
  // escaso y el tren apenas asomaba bajo el motor: «ruedas enterradas». Tiene
  // que decir lo mismo que `TREN` en `modelos/jaz-90-arai.py`.
  gearHeight: 3.35,
  // La del dibujo: ver `alturaDelAla`.
  alturaDelAla: -0.61,
  // Apoyo al rotar: el eje de las principales, 1,38 m por detrás del centro de
  // gravedad: `PRINCIPAL_Z` en `modelos/jaz-90-arai.py`.
  mainWheelsAft: 1.38,
  trenRetractil: true,
  // Veinte: el tren entra en cuanto el variómetro dice que sube. Con las patas
  // fuera a más de doscientos cinco nudos se pasaría de su propio límite.
  meteElTrenA: 20,
  /*
   * **Ocho segundos, a salir y a entrar.** Estimación de su clase, y dicha
   * como tal: los manuales de tripulación de los reactores de línea no
   * publican lo que tarda el tren en recorrer —dicen qué luces se ven y en
   * qué orden, no cuánto tardan— y el de mantenimiento, que sí lo da, no es
   * público. Si un día se tiene la cifra de su manual, va aquí.
   */
  tardaElTren: { sale: 8, entra: 8 },
  /*
   * **14,2°, medidos en su dibujo y no del fabricante**: la cifra de Embraer
   * para el E170 no se ha encontrado —su manual de planificación de
   * aeropuertos no está en línea—. Es la actitud a la que, girando sobre las
   * principales, la panza de `modelos/jaz-90-arai.py` llega al suelo
   * (`apoyo.test.ts`). Eran 9° sin fuente, y con ellos despegaba volando un
   * 18 % más largo que la cuenta del hangar, esperando a una velocidad a la
   * que su cola le dejara sostenerse. Ver la enmienda H10b del ADR 0027.
   */
  maxGroundPitch: 14.2 * (Math.PI / 180),
  // 11,5 m de morro y quince centímetros: 0,75°.
  minGroundPitch: -0.013,
  /*
   * **Dos ruedas por pata, cuatro con freno**, y las patas a 2,55 m del eje:
   * las de su dibujo, la `VIA` de `modelos/jaz-90-arai.py`
   * (`neumatico-reventado.test.ts` la lee de allí). Con cuatro, una reventada
   * es un cuarto del freno: es lo que practica el ejercicio del reventón. Ver
   * el ADR 0014, enmienda H74.
   */
  ruedasPrincipales: { cuantas: 4, mediaVia: 2.55 },
  /*
   * **Y los flaps de un reactor, que no son los de una avioneta.**
   *
   * La resistencia estaba en 0,1 y la sustentación en 0,7. Con eso, en
   * configuración de aterrizaje la fineza salía en 5,4 cuando un reactor sucio
   * anda por 7,5: el avión se hundía a veinte metros por segundo con el gas al
   * ralentí, se ponía de morro y entraba en pérdida **veinticuatro metros por
   * segundo por encima** de la pérdida que dicen sus propios coeficientes. Y
   * despegando no se iba del suelo ni en doce kilómetros de pista.
   *
   * Un reactor de línea con los flaps de aterrizaje añade del orden de seis
   * centésimas de resistencia. Esos son los números.
   *
   * **Y el CL máximo con los de aterrizaje, 2,76, lo pide su Vref.** La
   * norma no deja la Vref por debajo de 1,23 veces la pérdida de un g en
   * configuración de aterrizaje (CS 25.125 b 2 i y 14 CFR 25.125), así que
   * con los 117,7 nudos de la FAA a la masa de la ficha esa pérdida no puede
   * pasar de 95,7. Con 1,05 de los flaps —un CL máximo de 2,43, el de «su
   * clase»— eran 101,9, y la Vref de la FAA habría quedado a 1,16 veces la
   * pérdida, por debajo de lo que deja la norma. Con 1,38 queda a 1,23, en el
   * borde: es lo menos que hay que mover, y a cuántas veces su pérdida pone
   * Embraer la Vref no se ha leído. La sustentación de los flaps es una recta
   * con la palanca, así que la de los de despegue sube con ella y baja su
   * pérdida, de 121 a 117 nudos; la Vr, arriba, la sigue. Enmienda H20e del
   * ADR 0027.
   *
   * **Ese 2,76 sigue, pero con los flaps de aterrizar sumando 1,125 y no
   * 1,38** (enmiendas H54 y H55 del ADR 0027). Con 1,38 a igual ángulo el
   * E170 bajaba la senda a −3,1° de morro, con el ángulo de ataque en cero.
   * Su manual (Embraer, *Airplane Operations Manual* AOM-1502-003, rev. 21,
   * 2016, 4-02-01 p. 52, tablas de velocidad no fiable) da en la senda de 3°,
   * con slat/flap FULL a la Vref más diez, 0° de morro de 50.000 a 70.000 lb
   * y 1° con 80.000: tres grados de ángulo. Con 1,125 los da a la masa de la
   * ficha (66.000 lb). Las de despegue y la del medio, las de la recta de
   * antes (`sustentacionPorMuesca`), y la pérdida con los de aterrizar llega
   * con más ángulo, la de sus slats (`bordeDeAtaque`), al mismo CL máximo.
   */
  llevaFlaps: true,
  flapsLift: 1.125,
  flapsDrag: 0.055,
  sustentacionPorMuesca: [1.38 / 3, (1.38 * 2) / 3, 1.125],
  /*
   * **Los slats del E-Jet**, que salen con la palanca de flaps. Con las dos
   * primeras muescas, el ángulo de la ficha, el de siempre; con los de
   * aterrizar, el que deja el CL máximo de 2,76 de su Vref con la sustentación
   * de su actitud: 0,26 + (1,38 − 1,125)/4,6 = 0,315 rad, 18,1°.
   */
  bordeDeAtaque: {
    dispositivo: "slats",
    perdidaPorMuesca: [0.26, 0.26, 0.26 + (1.38 - 1.125) / 4.6],
  },
  /*
   * Cinco, quince y treinta: los topes de un bimotor de pasillo único. El
   * primero es casi todo carril —el Fowler sale hacia atrás y apenas baja—,
   * para despegar sin frenar; los otros dos, ángulo. Seis segundos por muesca.
   */
  muescasDeFlaps: [0, 5, 15, 30],
  tardanLosFlaps: 18,
  appearance: {
    // La librea de la casa, con las góndolas y las aletas en terracota, como
    // en su ilustración. La cola era terracota con el sol entre las hojas;
    // verde, como la de toda la flota, lleva el sol solo.
    ...LIBREA,
    blades: 0,
    motivo: "sol",
  },
  /*
   * **Cinco segundos del ralentí de vuelo al 95 % del empuje de despegue**, lo
   * que la norma pide a todo turbofán (14 CFR 33.73(b); CS-E 745(a)(3)): los
   * dos primeros apenas empujan y los dos últimos dan casi todo. Bajando, la
   * misma constante de tiempo, y como el empuje va con la potencia 2,5 de las
   * vueltas, en dos segundos le queda el 5 %. Ver el ADR 0034.
   */
  respuestaDelMotor: { subida: 5, bajada: 2.1 },
  sound: {
    engine: "turbofan",
    cylinders: 0,
    // Las veintiocho palas del fan de un CF34, que es su motor.
    palasDeFan: 28,
    /*
     * Y las vueltas del fan, que son las de verdad y no un número de adorno.
     *
     * Un CF34 gira su fan entre unas mil doscientas al ralentí y siete mil
     * cuatrocientas al despegue. Con veintiocho palas eso son de 560 a 3.450
     * hercios, que es exactamente la banda en la que se oye el silbido de un
     * regional. Estaban en 2.000 y 9.000, que no son de ningún motor, y con
     * ellas el tono se iba por encima de los cuatro mil. Las 7.400 son el 100 %
     * de N1 del CF34-8 (EASA, TCDS IM.E.053).
     */
    idleRpm: 1200,
    maxRpm: 7400,
    /*
     * **El fan del CF34-8C mide 46,2 pulgadas**, 1,173 m (GE, hoja del CF34-8C).
     * Con él, la punta pasa de la velocidad del sonido hacia el 75 % de N1 a
     * nivel del mar, y de ahí arriba suena el buzz-saw: ver `machDeLaPunta`.
     */
    diametroDelFan: 46.2 * 0.0254,
    growlHz: 520,
    growlRise: 700,
    /*
     * Un reactor regional: tren hidráulico bajo el suelo del pasaje, que se
     * oye golpear sin ser un estruendo; flaps de motor eléctrico, que en su
     * clase es como se mueven; limpias, APU en la cola y packs.
     */
    ruidos: {
      tren: 0.55,
      flaps: "electricos",
      limpias: true,
      apu: true,
      aire: "packs",
      aislamiento: 0.7,
    },
  },
  aero: {
    cl0: 0.18,
    // Menos que lo que daría su alargamiento: la flecha baja la pendiente de
    // sustentación, y ése es el precio que se paga por ella.
    clAlpha: 4.6,
    alphaStall: 0.26, // ~15°
    cd0: 0.02,
    oswald: 0.78,
    cyBeta: -0.6,
    cm0: 0.04,
    cmAlpha: -0.69,
    cmQ: -19,
    cmElevator: 0.45,
    clBeta: -0.07,
    clP: -0.43,
    clAileron: 0.022, // ~40 °/s, que es lo que rueda un avión de línea.
    cnBeta: 0.1,
    cnR: -0.2,
    /*
     * **Y el timón de un birreactor de línea**, que no es el de una avioneta.
     * En 0,035 la Vmc salía a 154 nudos, por encima de su Vr: con un motor
     * parado en la carrera no habría habido velocidad a la que seguir recto, y
     * ese avión no se certifica. Un reactor de esta clase tiene la Vmc por los
     * ciento diez nudos —la de un 737 anda por ahí con el doble de empuje por
     * motor—, y el timón que la da es el doble: el que se mide en ellos,
     * seis o siete centésimas a fondo. Ver `vmc` en `velocidades-de-despegue.ts`.
     */
    cnRudder: 0.07,
    cnAileron: -0.002,
  },
};

/**
 * JAZ 120 *Yvága* — cuatrimotor de fuselaje ancho.
 *
 * El grande. *Yvága* es cielo.
 *
 * ## Vuela los números de un 747 de verdad
 *
 * Y no «parecidos»: la superficie alar, la envergadura, la cuerda media, la
 * masa y las tres inercias salen de la **NASA CR-2144** —*Aircraft Handling
 * Qualities Data*, Heffley y Jewell, 1972—, que publica el juego completo del
 * B-747 en dominio público, con su trirradial acotado y sus condiciones de
 * vuelo. <https://ntrs.nasa.gov/citations/19730003312>
 *
 *     S = 5.500 ft²   →  511,0 m²
 *     b = 195,68 ft   →   59,64 m
 *     c̄ = 27,31 ft   →    8,32 m
 *     W = 564.000 lb  →  255.826 kg   (configuración de aproximación)
 *     Ix = 13,7·10⁶ slug-ft²  →  18,57·10⁶ kg·m²
 *     Iy = 30,5·10⁶           →  41,35·10⁶
 *     Iz = 43,1·10⁶           →  58,44·10⁶
 *
 * Se toma **el peso de aproximación y no el nominal** —255 toneladas en vez de
 * 289— porque es la condición en la que este juego pasa el rato: un avión de
 * línea con el depósito lleno es un avión que no aterriza.
 *
 * Es lo mismo que se hizo con el entrenador y el Navion: los datos de vuelo de
 * un avión real son hechos publicados, y volarlos es lo que este juego promete
 * cuando dice que lo que se enseña es real. **Lo que no se copia es el rótulo
 * ni la joroba**, que es lo único reconociblemente suyo — un cuatrimotor de
 * fuselaje ancho sin joroba es el DC-8, el 707 o el A340, o sea una clase
 * entera y no una marca. Ver `CREDITOS.md`.
 *
 * ## Y lo que sí se ha elegido
 *
 * Las derivadas que el informe da en gráficas contra Mach se leen en el
 * extremo de baja velocidad, que es donde vuela esto: `clAlpha` a nivel del
 * mar y Mach bajo sale sobre 4,8, y `cdAlfa` alrededor de 0,5. El resto —los
 * amortiguamientos, la veleta, el efecto diedro— se escala desde el JAZ 90 con
 * el tamaño, y el banco de prestaciones comprueba que los cinco modos salen
 * donde tienen que salir.
 */
export const YVAGA: AircraftConfig = {
  id: "jaz-120",
  name: nombreEnteroDe("jaz-120"),
  descriptionKey: "aircraft.yvaga.description",
  mass: 255826,
  /*
   * **El 747 de un chárter lleno.** Con esto su vuelo típico sale con el peso
   * de la ficha, que es el de aproximación de la CR-2144 —564.000 lb, el
   * máximo al aterrizaje del 747-100—, y aterriza por debajo de él; la
   * diferencia con su avión vacío de clase son unas setenta toneladas de
   * pasaje y bodega. El vuelo más largo que tiene en el juego despega a 272 t,
   * lejos de sus 735.000 lb.
   */
  masaSinCombustible: 231600,
  /*
   * **47.210 galones US utilizables**, 316.300 lb: «Usable Fuel Capacity» del
   * 747-100 con JT9D-3A en el manual de aeropuertos de Boeing (D6-58326,
   * 2.1.1). Era la proporción de su clase, un tercio de su masa de ficha:
   * 84.400 kg, poco más de la mitad de lo que le cabe.
   */
  combustibleUtilizable: Math.round(316300 * 0.45359237),
  wingArea: 511,
  wingSpan: 59.64,
  chord: 8.32,
  inertia: { xx: 18570000, yy: 41350000, zz: 58440000 },
  /*
   * **El combustible, de la misma CR-2144** (p. 212, figura IX-1): el 747 con la
   * misma carga a 564.000 lb —esta ficha— y a 636.600, con el centro de gravedad
   * en el mismo sitio. Lo que va entre los dos son 32.931 kg de combustible, que
   * suben las inercias 4,5, 2,6 y 6,6·10⁶ slug·ft²: radios de 13,6, 10,3 y 16,5 m.
   * Por cada 1 % de masa en combustible, 2,55 % de alabeo, 0,66 % de cabeceo y
   * 1,19 % de guiñada. Y Ixx + Iyy − Izz son 20,6 m², dos veces el cuadrado de
   * lo que va por debajo del centro de gravedad: 3,2 m, el ala baja.
   */
  inerciaDelCombustible: { xx: 185.3, yy: 107.0, zz: 271.7 },
  /*
   * **La carga, sin cifra suya**: la del Fokker 100, 11.242 kg de pasaje y
   * bodega que suben sus inercias 0,01, 0,291 y 0,280·10⁶ kg·m² (informe de
   * Fokker en D. Decloedt, TU Delft, 2016, figura 5.10, medido en sus barras),
   * llevada por el largo —35,53 a 70,66 m— en cabeceo y guiñada y por el ancho
   * del fuselaje —3,30 a 6,49 m— en alabeo. Es extrapolar de un avión a otro de su
   * misma hechura, un tubo con el ala en medio; un reparto uniforme por los 57 m
   * de su cabina daría más (16 m de radio frente a 10). ADR 0019, enmienda H118.
   */
  inerciaDeLaCarga: { xx: 3.4, yy: 102, zz: 98.6 },
  /*
   * Cuatro motores. El empuje de un 747 clásico son cuatro por 220 kN, o sea
   * 880 en total; aquí se pone lo que el modelo necesita para que el crucero
   * y el ascenso salgan donde tienen que salir, que con la caída de empuje de
   * `fdm.ts` es bastante menos. Lo eligió el banco, no una tabla.
   */
  /*
   * **Cuatro turbofanes de doscientos kilonewtons.**
   *
   * Son los del avión de la CR-2144, que monta JT9D-7: 205 kN cada uno al
   * despegue, 820 kN en total, relación empuje/peso 0,33. Estaba en 430.000 N
   * —0,171— y con eso el avión rodaba 3.185 m hasta la rotación y se iba del
   * suelo a los 4.404, más que la pista más larga del juego. No despegaba en
   * ningún escenario.
   */
  maxThrust: 820000,
  motores: 4,
  /*
   * **Convencionales, los del 747 clásico** del que salen sus números (NASA
   * CR-2144): de la cabina a los actuadores hidráulicos por cables, sin
   * ordenador en medio, con su compensador y su estabilidad de velocidad. El
   * primer Boeing con mandos eléctricos fue el 777, veinticinco años después,
   * y aun ése imita la estabilidad de velocidad. Ver `mandos` y
   * `flight/mano.ts`.
   */
  mandos: "convencionales",
  // Los de dentro a diez sesenta y los de fuera a veinte cuarenta: `MOTORES`
  // en su modelo.
  motoresA: [-20.4, -10.6, 10.6, 20.4],
  alturaCritica: null,
  helicesContrarrotativas: false,
  // La misma cuenta que el JAZ 90 con un fan de más de dos metros.
  motorParado: { molinete: 0.85, bandera: null, autoBandera: false },
  cruiseSpeed: 230,
  /*
   * Diez mil setecientos: treinta y cinco mil pies, que es donde la CR-2144
   * da los doscientos treinta metros por segundo de arriba. El techo de
   * servicio está más alto —trece mil setecientos— pero ahí ya no se cruza.
   */
  alturaDeCrucero: 10700,
  reglasDeVuelo: "instrumentos",
  /*
   * **Ocho coma nueve psi, los del 747**: con ellos la cabina queda por
   * debajo de ocho mil pies hasta su techo de cuarenta y cinco mil. Su aviso
   * de altitud de cabina **no habla**: en el 747 es una bocina intermitente,
   * como en el 737, y en un cuatrimotor de Airbus, un timbre. La luz roja sí,
   * y lo cuenta la instructora. Los aerofrenos de vuelo, con la misma
   * calibración que el JAZ 90: ver `despresurizacion.test.ts`.
   */
  presurizacion: { diferencialMaximo: 8.9 * PSI, topeDeCabina: OCHO_MIL_PIES, avisoHablado: false },
  aerofrenos: 0.02,
  /*
   * **Dieciséis ruedas con frenos, antideslizante y frenos de tierra**, y un
   * peso que no se para como el de un regional: un 747-400 a su peso máximo
   * de aterrizaje pide 1.900 m de pista, que son unos 1.140 de distancia de
   * verdad y, quitando el aire, una media de unas 0,36 g en la rodadura. Su
   * autofreno más fuerte para el avión a once pies por segundo al cuadrado,
   * 0,34 g, que es lo que dan sus frenos. Neumáticos a 200 psi.
   */
  frenos: { enSeco: 0.34, psi: 200, antideslizante: 0.8 },
  frenosDeTierra: { resistencia: 0.06, sustentacion: 0.7 },
  autofreno: true,
  // Los del Landing Roll de Boeing, como un 747. Ver `cantosDeLaCarrera`.
  cantosDeLaCarrera: "boeing",
  tcas: "TCAS II",
  adsB: true,
  avisosHablados: true,
  /*
   * **Los dos, con los de su MK V.** El -400 lleva EGPWS —su formación de
   * diferencias, sacada de su FCOM, nombra el «GPWS PULL UP alert» y su
   * cuenta (*747-400 Differences Training*, 2011)—, y la caja de Honeywell
   * para un avión de transporte de Boeing es el MK V: «965-1690-XXX (Boeing
   * P/N)» entre los MK V (*EGPWS Line Maintenance Manual*, 060-4199-180, 2010,
   * hoja 8). Los dos modos, en su guía del piloto (060-4241-000, pp. 13-19).
   * Si su caja lleva el botón que inhibe la senda no se ha leído: el capítulo
   * del GPWS de su FCOM no se ha podido abrir. ADR 0027, enmienda H175.
   */
  modosDelAvisador: { modo3: MODO_3_DEL_MK_V, modo5: true },
  /*
   * **Y el 4, con los sobres de su MK V** (guía 060-4241-000, pp. 15-18). La
   * cizalladura de un 747-400 no se ha leído en qué caja va, y el juego no la
   * tiene (#35). ADR 0027, enmienda H226.
   */
  modo4DelAvisador: MODO_4_DEL_MK_V,
  /*
   * **Ninguno de los tres habla en un 747-400.** En su FCOM (D6-30151-400,
   * rev. 23, 2009):
   *
   * - **La pérdida, el sacudidor**: «Warning of an impending stall is provided
   *   by left and right stick shakers» (15.20.10), y su tabla de avisos
   *   sonoros no tiene ninguna voz de pérdida. En el registrador del 747-400D
   *   del vuelo 356 de JAL: «Sound of stick shaker. (3 seconds)» (JTSB,
   *   AA2006-1, apéndice 1).
   * - **La velocidad baja, el pitido de precaución** con su mensaje ámbar:
   *   «AIRSPEED LOW Caution Beeper Airspeed less than minimum maneuvering
   *   speed» (15.30.3).
   * - **El automático, la sirena**: «>AUTOPILOT DISC Warning 570 Siren …
   *   109, 405 Wailer» (4.30.1), según el avión. Se pone la sirena, que es la
   *   que oyó la JTSB en ese mismo 747-400 al probarlo en tierra («an aural
   *   warning (siren) sounded», p. 32) y la que midió la CAA británica en un
   *   747. Ver `audio/tonos-de-aviso.ts`.
   *
   * Decían los tres con voz. ADR 0027, enmienda H10a.
   *
   * - **El motor parado, el mismo pitido**: ENG 1, 2, 3, 4 FAIL es una
   *   precaución de EICAS, y una precaución suena con el pitido (15.20.6).
   *   Que ese mensaje es una precaución con su pitido lo dice el FCOM citado
   *   en un foro de pilotos («The ENG 1, 2, 3, 4 FAIL EICAS Caution and it's
   *   associated beeper…», PPRuNe, *B744 engine fail EICAS*, 2012), y es lo
   *   que dice de su ENG FAIL el 787, de la misma casa (JTSB, AI2020-2). Era
   *   la campanada larga de todos (enmienda H10e).
   */
  avisosDeABordo: {
    perdida: { suena: "sacudidor", voz: false },
    velocidadBaja: "pitido",
    automatico: "sirena",
    motorParado: "pitido",
    /*
     * **La bocina intermitente, la del 747 de la época del -100**, el del
     * claxon de abajo y cuyos números vuela este avión. La NASA, con el
     * manual de operaciones del 747 de Pan Am, cuenta entre los avisos que ya
     * se reconocían por costumbre «the intermittent horn for unsafe takeoff
     * configuration», y que «These are similar on the three wide-body
     * aircraft» —el 747, el L-1011 y el DC-10— (RP-1055, 1980, p. 17). Cómo
     * suena, medido, en `BOCINA_DE_BOEING` de `audio/tonos-de-aviso.ts`.
     *
     * Qué la dispara y cuándo calla en el 747 no lo dice: lo que mira es lo
     * de la norma, gas para despegar con los flaps fuera de su rango en la
     * primera parte de la carrera (14 CFR 25.703), que es lo que hace
     * `AvisoDeConfiguracion`. Del -400, que avisaría con «>CONFIG FLAPS» en
     * su EICAS, no se ha leído el capítulo 15.20 de su FCOM; si un día se lee
     * y es la sirena, es la que se pone. ADR 0027, enmiendas H14a y H228.
     */
    configuracionDeDespegue: "bocina",
    /*
     * **La bocina seguida, la del 747 de la época del -100**, con su disparo:
     * «A steady horn is sounded when the gear is not down and locked and any
     * thrust lever is retarded to idle with flaps at 1°, 5°, 10°, or 20° or
     * the gear is not down and locked with flaps at 25° or 30°, thrust levers
     * in any position» (NASA, RP-1055, 1980, p. 8, con el manual del 747 de
     * Pan Am).
     *
     * - **El ralentí**: el 5 % de la palanca, `GAS_AL_RALENTI` de
     *   `palanca-de-aerofrenos.ts`.
     * - **Los flaps**: los de 1° a 20° son, en esta palanca de 5, 20 y 30,
     *   cualquier muesca fuera de arriba; los de 25° o 30°, la última. Con los
     *   flaps arriba y al ralentí, no suena.
     * - **Si se calla**: «In the first case, the horn can be silenced by
     *   activating the warning horn cutout switch… In the second, it can only
     *   be silenced by pulling the aural warning circuit breaker», y en los
     *   dos, poniendo la configuración. El juego no tiene interruptor de
     *   corte: la calla sacar el tren, o meter motor en el primer caso.
     *
     * Del -400, la otra lógica que da su FCOM —«CONFIG GEAR, if displayed
     * because landing gear not down and locked, any thrust lever at idle,
     * and radio altitude less than 800 feet», citado en la formación de
     * diferencias del 747-400 (2011)— y con qué suena no se ha leído entera.
     * ADR 0027, enmiendas H170 y H228.
     */
    bocinaDelTren: {
      gasPorDebajoDe: 0.05,
      gasPorDebajoDeLaAltura: null,
      gasSoloConFlaps: true,
      flapsDesde: 1,
      suena: "bocina",
      pitidosPorMinuto: null,
    },
    /*
     * **El claxon, el de los 747**: «The 747 uses a "clacker" for overspeed
     * warning» (NASA, *Some Human Factors Issues in the Development and
     * Evaluation of Cockpit Alerting and Warning Systems*, RP-1055, 1980,
     * p. 8), que es el 747 de la época del -100, cuyos números vuela este
     * avión: Vmo 365 y Mmo 0,92. Suena al pasar la Vmo y dura lo que dura el
     * exceso: en un -400, «at the altitude of the overspeed the VMO was 365
     * KIAS» y «the overspeed warning lasted 55 seconds» (AAIB, G-ONEE,
     * 2024). Solo la Vmo y el Mmo: de los flaps y el tren no se ha leído que
     * avise. Cómo suena el clacker, medido, en `CLAXON` de
     * `audio/tonos-de-aviso.ts`. Del -400 no se ha leído su FCOM en esto: un
     * foro le da la sirena con su EICAS OVERSPEED, que si un día se lee, es
     * la que se pone. ADR 0027, enmienda H176.
     */
    sobrevelocidad: { suena: "claxon", flaps: false, tren: false },
  },
  /*
   * **La de un 747-400 de verdad**, oída en su cabina: la transcripción del
   * registrador de voz del F-GITA, un 747-428 de Air France, en su toma de
   * Tahití —«(SV): One thousand… Five hundred… Four hundred… Three hundred…
   * Two hundred… One hundred… Fifty… Forty… Thirty… Twenty… Ten»— (BEA,
   * *Report on the accident to the Air France Boeing 747-428 B registered
   * F-GITA on September 13 1993*, anexo 4, pp. 72-73). Sin *twenty five
   * hundred*, que esa transcripción no recoge.
   */
  cuentaDeLaToma: [1000, 500, 400, 300, 200, 100, 50, 40, 30, 20, 10],
  cuentaSoloSinIls: false,
  // Como estaba: no se ha leído aquí una fuente del 747-400 que lo diga, y
  // queda por comprobar.
  cantaLosMinimos: true,
  /*
   * **Persiana, la de los cuatrimotores de verdad**, el 747 o el A340. Llevó las
   * electrocrómicas mientras no había otro avión que las llevara; con el JAZ 110,
   * que son suyas, vuelve a las de su generación: «así tendremos de los dos
   * tipos» (Enrique, 31-10-2026).
   */
  ventanillas: "persiana",
  /*
   * **Un metro y cuarenta por g**: treinta metros de semiala, pero con el
   * alargamiento de un 747, siete, que es un ala más corta y gruesa que la del
   * 787 —ver `alaQueSeDobla` en la ficha—. En crucero, la punta metro y medio
   * por encima de donde está en tierra. Y a 1,1 Hz, el extremo blando de la
   * horquilla, que es la más larga de la flota.
   */
  alaQueSeDobla: { porG: 1.4, hz: 1.1 },
  /*
   * Los del de fuselaje ancho, que son los del avión del que sale: 365 nudos y
   * Mach 0,92. Y es el único de la flota donde el cruce cae a una altura a la
   * que se vuela de verdad, que es lo que hace visible la lección.
   */
  vmoKt: 365,
  vleKt: 270,
  /*
   * La placa del 747-400 en sus muescas: 260 con cinco, 230 con veinte y 180
   * con treinta. Y su alivio de carga, que sube los de aterrizaje.
   */
  vfePorMuesca: [260, 230, 180],
  alivioDeFlaps: true,
  mmo: 0.92,
  /*
   * **Sin velocidad de turbulencia**: ni la ficha A20WE ni las láminas de
   * Boeing la dan para el 100, y lo que circula de su manual sale de foros.
   * Sin fuente no se pide ninguna.
   */
  enTurbulencia: null,
  /*
   * **Ciento cuarenta y dos nudos, la de un 747 clásico a esta masa**, 1,3
   * veces su pérdida con los flaps de aterrizar. La tabla de Boeing
   * *Aerodrome Reference Code and Approach Speeds* (rev. A, agosto de 2026) da
   * 142 al 747-300 con 564.000 lb —las 255,8 t de la ficha— y 145 al
   * 747-100B con 585.000, que con la raíz de la masa son 142,4 a la de la
   * ficha; los dos llevan esta ala y estos flaps. Eran 146, los del 747-400 a
   * esta masa (su FCOM da 154 a la Vref más diez con 250 t), que tiene otra
   * ala. Enmienda H54 del ADR 0027.
   *
   * Estaba antes en 98 m/s, 191 nudos, que es 1,3 veces la pérdida
   * **limpia**. Ver el Arai.
   */
  approachSpeed: 142 * 0.514444,
  /*
   * **Ciento ochenta nudos**: el viento en cola de un 747 se vuela con los
   * flaps a diez y a su velocidad de maniobra, Vref más veinte a cuarenta.
   * Cruza el umbral a 142 —categoría D, de 141 a 165— y no se pasa de la placa
   * de sus flaps de aterrizaje, que es la más baja.
   */
  velocidadDeCircuito: 180 * 0.514444,
  /*
   * **Ciento cuarenta y cinco nudos, la Vr de su peso**: la de la NTSB, abajo.
   * Era también 1,1 veces su pérdida con los flaps de despegue, 132, mientras
   * el modelo le daba un CL máximo de despegue de 1,73; con los Krueger, 2,03,
   * esa pérdida es de 122 y la Vr queda a 1,19 veces ella (nota H29e del ADR
   * 0002). Ver `VR_SOBRE_LA_PERDIDA`.
   *
   * Eran 167, la Vr de un 747-100 **a su peso máximo al despegar** puesta en una
   * ficha que pesa su máximo al aterrizar: por encima de la V2 que tiene a este
   * peso. Jenkinson, Simpkin y Rhodes, *Civil Jet Aircraft Design* (1999),
   * fichero de datos A, dan al 747-100 una V2 de 169 nudos a sus 340.195 kg; las
   * velocidades de despegue van con la raíz del peso, así que a las 255.826 de la
   * ficha son 147, y la Vr va por debajo. Con 145, la cuenta de todos los
   * motores por 1,15 da 1.715 m de pista, donde Boeing da unos 1.710 a este peso
   * (D6-58326, 3.3.1, 564.000 lb, nivel del mar y día estándar): dos fuentes
   * que no se conocen y dicen lo mismo. El hangar le pide 1.869, la de abortar
   * desde su V1, que es más larga: ver `acelerarYPararDeSuNorma`. La V1 baja de 155 a 140, y no más: su Vmc es de 139,5, y la V1 no
   * puede ir por debajo (CS 25.107 a; ver `vmc`) (H7, 13-11-2026).
   */
  decisionSpeed: 140 * 0.514444,
  rotationSpeed: 145 * 0.514444,
  /*
   * **La V2 de su tipo, la de los flaps de su Vr**: 171 nudos a 708.002 lb
   * con flaps a diez (NTSB, AAR-72-17, Pan Am 845, p. 3), el mismo documento
   * y los mismos flaps que la Vr de 164 de la que sale la de arriba; a la
   * masa de la ficha, 152,6. **No es la que enseña**, por poco: la V2 no puede
   * bajar de 1,1 veces la Vmc (CS 25.107 b), y la del modelo, 139,5, pide
   * 153,4, un 0,5 % más.
   *
   * Era la de Jenkinson de arriba, 169 nudos a 340.195 kg sin decir con qué
   * flaps, que escalada daba 146,6 y hacía parecer alta la Vmc: «no pasa de
   * 133» (enmienda H10e). Esa cota era una cuenta: la Vmc no baja con la
   * masa, y lo que dice cada V2 publicada es la VMCA a su masa, no más de 153,6
   * con la de Jenkinson y de 155,5 con la de la NTSB. Enmienda H20e del ADR
   * 0027.
   */
  takeoffSafetySpeed: 171 * Math.sqrt(255826 / (708002 * 0.45359237)) * 0.514444,
  batalla: 25.6,
  // 5,9: la panza a dos metros y medio largos y los motores de dentro a casi
  // un metro del suelo, como en un avión de esta clase. Con 5,2 las ruedas
  // quedaban tapadas por los motores y se leía «ruedas enterradas». Tiene que
  // decir lo mismo que `TREN` en `modelos/jaz-120-yvaga.py`.
  gearHeight: 5.9,
  // La del dibujo: ver `alturaDelAla`.
  alturaDelAla: -0.65,
  // Apoyo al rotar: el eje de atrás del bogie de la panza, que es el que se
  // queda en la pista cuando el de las alas ya se levanta: 0,72 m por detrás de
  // su pata, que va 3,42 por detrás del centro de gravedad (`PATAS_PANZA` en
  // `modelos/jaz-120-yvaga.py`).
  mainWheelsAft: 4.14,
  // Y el peso, en las cuatro patas: el punto medio de las del ala, 0,32 m por
  // detrás del centro, y las de la panza, 3,42. Da un 7,3 % del peso en la de
  // morro sobre los 25,6 m de batalla. Era la décima de la batalla para todos,
  // 2,56 m.
  mainGearAft: 1.87,
  trenRetractil: true,
  // Veinte: igual que el de pasillo único. Un avión de línea no vuela con el
  // tren fuera más que los segundos de después del despegue.
  meteElTrenA: 20,
  /*
   * **Diez segundos, a salir y a entrar**: cinco patas, cuatro de ellas
   * principales de cuatro ruedas, con sus compuertas y su secuencia, tardan
   * algo más que las tres de un pasillo único. Estimación de su clase, por lo
   * mismo que en el JAZ 90: el tiempo de recorrido está en el manual de
   * mantenimiento, que no es público.
   */
  tardaElTren: { sale: 10, entra: 10 },
  /*
   * **Doce grados y medio, los que da Boeing para la cola de un 747**: «Tail
   * Strike Pitch Attitude 12.5» con los flaps a diez y a veinte, y una actitud de
   * diez grados al irse del suelo, 10,1 y 10,0 (D. Carbaugh, «Tail Strikes:
   * Prevention», *AERO* QTR_01 2007, figura 1). La tabla es del 747-400, que
   * tiene el mismo fuselaje de setenta metros y el mismo tren que el -100: el
   * -400 alargó la cubierta de arriba, no el avión.
   *
   * Eran 8,6°, sin fuente: con ellos la cola tocaba antes de la actitud a la que
   * se va del suelo, el avión volado no se separaba hasta 1,12 veces su Vr y
   * despegaba un 7 % más largo que la cuenta del hangar (H7b, 13-11-2026).
   */
  maxGroundPitch: 12.5 * (Math.PI / 180),
  // 25 m de morro y quince centímetros: 0,34°.
  minGroundPitch: -0.006,
  // Triple ranura y Krueger: un ala de línea saca mucho más CL que una
  // avioneta, y es lo que le permite entrar a 98 y no a 140.
  // Lo mismo que el Arai, y por lo mismo. Ver su ficha.
  llevaFlaps: true,
  flapsLift: 0.763,
  flapsDrag: 0.065,
  /*
   * **La muesca de despegue sube poco la recta: 0,14**, y no un tercio de lo
   * de aterrizar. Es lo que hace que se vaya del suelo a 10,1°, la actitud que
   * da Boeing para el 747 con los flaps de despegue (D. Carbaugh, «Tail
   * Strikes: Prevention», *AERO* QTR_01 2007, figura 1), con el efecto suelo;
   * con 0,333 se iba a 8,4° (notas H29c (2) y H29e del ADR 0002).
   *
   * **Las otras dos, las de la actitud de su manual** (enmiendas H54 y H55 del
   * ADR 0027). El FCOM del 747-400 (D6-30151-400, rev. 2009, PI.10.39-40,
   * vuelo con la velocidad no fiable) da, con 250 t: 7,5° de morro nivelado
   * con los flaps a 20 a la Vref de treinta más diez, y 1,0° en la senda de 3°
   * con los flaps a 30 a la misma velocidad; es decir, 7,5° y 4,0° de ángulo
   * de ataque del fuselaje. Con 2/3 y 1,0 este 747 bajaba la senda a −2,4°,
   * con medio grado de ángulo: tres grados y medio más picado que el de
   * verdad, y el morro por debajo del horizonte en la final. Con 0,48 y 0,763
   * da esos ángulos a la Vref más diez de la ficha. La pérdida de cada una no
   * se mueve: la de veinte, la de antes, y la de treinta, la de su Vref. Ver
   * `bordeDeAtaque`.
   */
  sustentacionPorMuesca: [0.14, 0.48, 0.763],
  /*
   * **Y los Krueger del borde de ataque**: los de dentro, y los de curvatura
   * variable de fuera, que salen con los flaps. Con ellos fuera la pérdida
   * llega más tarde, y por eso un 747 lleva con los de despegue un CL máximo
   * de 2,03 (J. Jenkinson, P. Simpkin y D. Rhodes, *Civil Jet Aircraft
   * Design*, 1999, fichero de datos A, tabla 3, el 747-100), cuando con un
   * solo ángulo de pérdida el modelo le daba 1,73. Con 0,14 de sustentación,
   * 2,03 es el ala a (2,03 − 0,2 − 0,14) / 4,8 = 0,352 rad, 20,2°. La V2 queda
   * a 1,25 veces esa pérdida, sobre el 1,13 de la norma, y la Vr a 1,19.
   *
   * **La de veinte, con el CL máximo de antes, y la de aterrizar, con el que
   * pide su Vref** (enmiendas H54 y H55 del ADR 0027). Con menos sustentación
   * a igual ángulo —la de la actitud de su manual, en
   * `sustentacionPorMuesca`—, el mismo CL máximo llega con más ángulo: la
   * recta sube con el ala y no con el flap. Veinte: 2,07, el de 0,25 rad con
   * 2/3, que no tiene cifra propia, a 0,25 + (2/3 − 0,48)/4,8 = 0,289 rad
   * (16,6°). Treinta: 1,3 veces la pérdida a 142 nudos, 109,2 y un CL máximo
   * de 2,54, a (2,5385 − 0,2 − 0,763)/4,8 = 0,328 rad (18,8°). Por encima de
   * los 12,5° de la cola en el suelo, como en el avión: la cola toca antes de
   * que el ala se pierda. El flap de salida muy bajado adelanta la pérdida,
   * así que los Krueger no se suman enteros.
   */
  bordeDeAtaque: {
    dispositivo: "krueger",
    perdidaPorMuesca: [
      (2.03 - 0.2 - 0.14) / 4.8,
      0.25 + (2 / 3 - 0.48) / 4.8,
      (2.5385 - 0.2 - 0.763) / 4.8,
    ],
  },
  // Cinco, veinte y treinta: los de un cuatrirreactor de fuselaje ancho, con
  // el recorrido más largo de la flota. Ocho segundos por muesca.
  muescasDeFlaps: [0, 5, 20, 30],
  tardanLosFlaps: 24,
  appearance: {
    // La librea de la casa, con los motores del color del casco y las aletas
    // partidas en terracota, como en su ilustración. Iba de verde, con la
    // raya y los motores en ocre, para no confundirse con el JAZ 90 en la
    // fila; lo que los separa son los cuatro motores y la aleta partida.
    ...LIBREA,
    blades: 0,
    motivo: "sol",
  },
  /*
   * **Seis segundos del ralentí al 95 %**: un motor de fan enorme y de los
   * setenta, con el rotor más pesado de la flota. La norma pide cinco desde el
   * 15 % del empuje (14 CFR 33.73(b)), que se salta lo más lento del arranque,
   * y admite más «for the very large engines … because of the inertia of their
   * rotors» (AMC E 745); el JT8D de su misma casa y época tardaba tres segundos
   * lentos y tres rápidos del ralentí a pleno (NASA TM-2009-215668, p. 1).
   * Bajando, la misma constante de tiempo. Ver el ADR 0034.
   */
  respuestaDelMotor: { subida: 6, bajada: 2.5 },
  sound: {
    engine: "turbofan",
    cylinders: 0,
    // Las cuarenta y seis palas del fan de un JT9D, que son sus motores.
    palasDeFan: 46,
    /*
     * Un JT9D gira su fan entre unas mil al ralentí y tres mil seiscientas al
     * despegue. Con cuarenta y seis palas, de 767 a 2.760 hercios: el silbido
     * grave y lleno de un cuatrimotor grande. Con las 9.500 que había puestas,
     * el tono llegaba a 7.283 y eso no es un avión, es un chillido.
     *
     * **Sin `diametroDelFan`, y por eso sin buzz-saw**: el del JT9D-7 solo está
     * en fuentes de segunda mano, y una cifra sin fuente no se pone.
     */
    idleRpm: 1000,
    maxRpm: 3600,
    growlHz: 360,
    growlRise: 620,
    /*
     * El cuatrimotor: tren enorme, pero bajo un suelo grueso y un forro hecho
     * para no oírlo, así que se nota más que se oye. Flaps hidráulicos, que
     * es como se mueven los de su tamaño, limpias, APU y packs.
     */
    ruidos: {
      tren: 0.5,
      flaps: "hidraulicos",
      limpias: true,
      apu: true,
      aire: "packs",
      aislamiento: 0.8,
    },
  },
  aero: {
    cl0: 0.2,
    // Leído de la gráfica del informe en el extremo de Mach bajo, nivel del
    // mar: la curva arranca en 4,7-4,8 y cae al acercarse a Mach 0,8.
    clAlpha: 4.8,
    alphaStall: 0.25, // ~14°
    cd0: 0.017,
    oswald: 0.8,
    cyBeta: -0.9,
    cm0: 0.04,
    cmAlpha: -0.75,
    cmQ: -22,
    cmElevator: 0.42,
    clBeta: -0.09,
    clP: -0.45,
    clAileron: 0.035, // ~25 °/s, que es lo que rueda un avión de este tamaño.
    cnBeta: 0.13,
    cnR: -0.26,
    cnRudder: 0.04,
    cnAileron: -0.002,
  },
};

/**
 * JAZ 110 *Tijereta* — bimotor de fuselaje ancho.
 *
 * El del vuelo largo. La tijereta es el ave que se va del Paraguay en invierno y
 * vuelve en primavera.
 *
 * ## Vuela los números de un 787-9 de verdad
 *
 * Con la fuente al lado de cada uno, y lo que no tiene fuente dice «por
 * verificar». Las dos que mandan:
 *
 * - **EASA, TCDS IM.A.115**, edición 30 (17-12-2025), sección 2: masas,
 *   combustible, VMO/MMO, techo, motores, salidas y la cuerda media.
 * - **Boeing, D6-58333 rev. Q** (octubre de 2025), *787 Airplane Characteristics
 *   for Airport Planning*: lo que se mide con una cinta y las pistas que pide.
 *
 * Y la cabina a seis mil pies, de la página del propio fabricante, *787
 * Dreamliner by design*.
 *
 * **Lo que no se copia es el rótulo ni la cara**, igual que con el grande: un
 * bimotor de fuselaje ancho es una clase entera. Ver `flota.ts` y
 * `modelos/jaz-110-tijereta.py`.
 */
export const TIJERETA: AircraftConfig = {
  id: "jaz-110",
  name: nombreEnteroDe("jaz-110"),
  descriptionKey: "aircraft.tijereta.description",
  /*
   * **192.776 kg, el máximo al aterrizaje de la hoja de tipo** (425.000 lb), como
   * el grande, que lleva el de su clase. Es con la que Boeing da las pistas de
   * abajo, y con la que la FAA da su Vref.
   */
  mass: 192776,
  /*
   * **Por debajo de sus 181.436 kg de máximo sin combustible** (TCDS, 13): 290
   * personas (D6-58333, 2.1.2) a los 84 kg de un adulto en Europa más once de
   * bodega, y la carga de la bodega de un vuelo así. Vacío, 128.850 kg: lo da
   * el D6-58333 en su revisión L (2015), y desde la M ya no; con eso la
   * bodega lleva 18,6 t (`hoja-de-carga.ts`, H235). Con ellos, las 4.962
   * millas de Madrid a Asunción salen, a ojo en la gráfica de alcance de Boeing
   * (3.2.2), con unas 245 t al soltar frenos, por debajo de su máximo.
   */
  masaSinCombustible: 175000,
  /*
   * **Los 101.085 kg utilizables de la hoja de tipo** (TCDS, 9: 126.356 l). Boeing
   * da 73 l más; manda la hoja de tipo. Es lo que cabe y no lo que se carga: ver
   * `loQueCabe`.
   */
  combustibleUtilizable: 101085,
  /*
   * **377 m²: por verificar.** No sale ni en la hoja de tipo ni en el D6-58333, y
   * es la cifra que circula para el ala «bruta». Dos cosas la sostienen: la
   * envergadura por la cuerda media de la hoja de tipo da justo eso, y las cuerdas
   * medidas en el dibujo de Boeing, contando lo que cruza el fuselaje, 381.
   */
  wingArea: 377,
  // 60,12 m: 197 ft 3 in, en la hoja de tipo y en el D6-58333, 2.2.2.
  wingSpan: 60.12,
  /*
   * **8,37 m, la cuerda media del ala de esos 377 m²**, medida sobre el dibujo en
   * planta de Boeing (2.2.2): el ala con su raíz entera. La de la hoja de tipo,
   * 6,27 m (TCDS, 16), es la de su ala de referencia, otra más pequeña, y con ella y
   * esta superficie el avión tenía un tercio menos de brazo para todo lo que mueve
   * el morro: no rotaba hasta cinco segundos después de tirar.
   */
  chord: 8.37,
  /*
   * **Escaladas desde la NASA CR-2144**, con la masa y el tamaño: el balanceo con
   * la envergadura al cuadrado, el cabeceo con el largo al cuadrado y la guiñada
   * con la suma de los dos. Son las del JAZ 120 —su masa, 59,64 m de ala y 70,66 de
   * largo— llevadas a estos.
   */
  inertia: { xx: 14220000, yy: 24620000, zz: 38940000 },
  /*
   * **El combustible, el del 747 de la CR-2144** llevado de su ala a esta —59,64
   * a 60,12 m—: el mismo sitio, depósitos en las alas y en el cajón central de un
   * ala en flecha de su tamaño. Es extrapolar: con menos flecha que el 747, su
   * combustible gira algo más cerca del eje de cabeceo, y esto es lo más que le
   * puede tocar. Sin hoja de carga, la carga no cambia. ADR 0019, enmienda H118.
   */
  inerciaDelCombustible: { xx: 188.3, yy: 108.7, zz: 276.1 },
  /*
   * **Dos de 321,6 kN**: GEnx-1B70 en la hoja de tipo, y un Trent de la misma
   * horquilla, de 307,8 a 347,5 kN. Es lo que Boeing llama empuje típico en sus
   * gráficas de pista —cuál es, no lo dice: **por verificar**—. Con él, a este peso
   * el juego pide 1.950 m de pista, donde su gráfica da unos 1.800 (3.3.9); y a su
   * máximo al despegue, 2.640 donde da unos 3.030.
   */
  maxThrust: 643200,
  motores: 2,
  /*
   * **Convencionales para quien vuela**, aunque vayan por cable: el Boeing de
   * mandos eléctricos imita la estabilidad de velocidad, que es lo que este juego
   * llama convencionales. Suelto, el avión vuelve a la velocidad compensada. Ver
   * `mandos` y `flight/mano.ts`. Por verificar en su manual; lo del 777, en el
   * JAZ 120.
   */
  mandos: "convencionales",
  // A 9,91 m del eje (D6-58333, 2.2.2): `MOTOR` en su modelo.
  motoresA: [-9.91, 9.91],
  alturaCritica: null,
  helicesContrarrotativas: false,
  // La misma cuenta de Torenbeek que los demás, con un fan de casi tres metros.
  motorParado: { molinete: 1.1, bandera: null, autoBandera: false },
  /*
   * **Mach 0,85**, el de la gráfica de alcance de Boeing (D6-58333, 3.2.2): 251 m/s
   * de verdadera arriba. A treinta y nueve mil pies, en la mitad de los niveles
   * pares de ese vuelo.
   */
  cruiseSpeed: 251,
  alturaDeCrucero: 11887,
  reglasDeVuelo: "instrumentos",
  /*
   * **La cabina a seis mil pies**: «maintain pressurization at an altitude of
   * 6,000-feet (2,000 feet lower than conventional jets)» (Boeing, *787 Dreamliner
   * by design*). Y el diferencial sale de ahí: seis mil pies a los 43.100 de su
   * techo son 9,44 psi. **Por verificar** contra su manual.
   *
   * El aviso, sin voz: no se ha leído fuente de que hable, y lo cuenta la
   * instructora. Por verificar. Los aerofrenos, con la misma calibración que sus
   * hermanos: ver `despresurizacion.test.ts`.
   */
  presurizacion: { diferencialMaximo: 9.45 * PSI, topeDeCabina: 6000 * 0.3048, avisoHablado: false },
  aerofrenos: 0.02,
  /*
   * **Ocho ruedas con frenos de carbono**, antideslizante y frenos de tierra, y
   * 229 psi en los neumáticos (D6-58333, 7.2). Calibrados con su pista: 1.800 m de
   * pista de aterrizaje en seco a su peso máximo con los flaps a 30 (3.4.3), que
   * son 1.080 de distancia de verdad y, quitando el aire, unos 730 de rodadura;
   * aquí rueda 664. Por debajo de eso sería más freno que el autofreno.
   */
  frenos: { enSeco: 0.35, psi: 229, antideslizante: 0.8 },
  frenosDeTierra: { resistencia: 0.06, sustentacion: 0.7 },
  autofreno: true,
  // Los del Landing Roll de Boeing. Ver `cantosDeLaCarrera`.
  cantosDeLaCarrera: "boeing",
  tcas: "TCAS II",
  adsB: true,
  avisosHablados: true,
  /*
   * **Sin los modos 3 y 5, porque no se ha leído cómo avisan en él.** Qué
   * avisador lleva y con qué curvas lo diría el capítulo del GPWS de su FCOM,
   * que no se ha podido leer (lo mismo que con la bocina del tren, H170). La
   * norma se los pide; sin su fuente no suenan. ADR 0027, enmienda H175. **Ni
   * el 4 ni el 7**, por lo mismo (enmienda H226).
   */
  modosDelAvisador: { modo3: null, modo5: false },
  /*
   * **Ninguno de los tres habla en un 787**, en su FCOM (D615Z003-TBC, rev. 4,
   * 2010, el del 787-8: no se ha encontrado uno del -9, que comparte cabina y
   * sistema de avisos):
   *
   * - **La pérdida, el sacudidor**: «Warning of an impending stall is provided
   *   by left and right stick shakers» (15.20.11), sin voz en su tabla.
   * - **La velocidad baja, el pitido de precaución**: «AIRSPEED LOW Caution
   *   Beeper» (15.30.1). Su «AIRSPEED, AIRSPEED» hablado es otro aviso, el de
   *   la velocidad mínima con un motor parado (15.20.4), que el juego no da.
   * - **El automático, la sirena**: «AUTOPILOT DISC Warning Siren» (4.30.1).
   *
   * Decían los tres con voz. ADR 0027, enmienda H10a.
   *
   * - **El motor parado, el pitido de precaución**: «"ENG FAIL L" and "ENG
   *   FAIL R" (Caution message)», en el informe de la JTSB sobre el 787-8
   *   VH-VKJ (AI2020-2, p. 5), y una precaución suena con el pitido (15.20).
   *   Era la campanada larga de todos (enmienda H10e).
   */
  avisosDeABordo: {
    perdida: { suena: "sacudidor", voz: false },
    velocidadBaja: "pitido",
    automatico: "sirena",
    motorParado: "pitido",
    /*
     * **Lo lleva, y su sonido no se ha leído.** La 25.703 se lo pide, y en un
     * foro de pilotos se cuenta que solo avisa si los flaps no están en un
     * ajuste de despegue válido (PPRuNe, hilo del AI171, 2025); su FCOM no se
     * ha podido leer. No suena hasta que se lea: ADR 0027, enmienda H14a.
     */
    configuracionDeDespegue: null,
    /*
     * **Sin fuente.** La 25.729 e se la pide; qué la dispara y cómo suena
     * estarían en su FCOM, que no se ha podido leer, y lo que circula es de
     * un 777 o de foros. Del 787-9 que se acercó a Melbourne sin el tren
     * (2019), de la ATSB solo se ha visto en el extracto de un buscador que
     * hubo «an aircraft-generated configuration alert», sin decir cómo suena,
     * y su servidor no respondía. ADR 0027, enmiendas H170 y H228.
     */
    bocinaDelTren: null,
    /*
     * **Sin fuente.** La 25.1303 c 1 se lo pide; con qué suena estaría en su
     * FCOM, que no se ha podido leer, y la sirena con su EICAS OVERSPEED solo
     * sale del manual de un simulador, visto en el extracto de un buscador.
     * No suena hasta que se lea: ADR 0027, enmienda H176.
     */
    sobrevelocidad: null,
  },
  /*
   * **Por verificar.** La cuenta es un menú que elige cada operador y no se ha
   * leído la de esta clase; es la de los Boeing de ahora, con su *twenty five
   * hundred*.
   */
  cuentaDeLaToma: [2500, 1000, 500, 100, 50, 40, 30, 20, 10],
  cuentaSoloSinIls: false,
  cantaLosMinimos: true,
  /*
   * **Las que se oscurecen solas**: «electronically dimmable windows» (Boeing, *787
   * Dreamliner by design*), en cinco pasos y con mando de la tripulación (PPG y
   * Gentex, sus fabricantes, 2005 y 2007). Y de 27 × 47 cm en su modelo.
   */
  ventanillas: "electrocromica",
  disposicionDelPasaje: "3-3-3",
  /*
   * **La cifra del ensayo, sin escalar**, porque es la suya: unos 7,6 m de punta a
   * 3,75 g, ver `alaQueSeDobla` arriba. Y a 1,1 Hz, el extremo blando de la
   * horquilla de Airbus, que es un ala larga y flexible.
   */
  alaQueSeDobla: { porG: 2.03, hz: 1.1 },
  // 350 KEAS y Mach 0,90 (TCDS, 10). A nivel del mar, los KEAS son indicados.
  vmoKt: 350,
  /*
   * **Por verificar**, las dos: la hoja de tipo las deja al manual de vuelo, que no
   * es público, y no se ha encontrado otra fuente. Son una estimación de su clase, a
   * la altura de sus hermanos y con la de aterrizaje con margen sobre la Vref.
   */
  vleKt: 270,
  vfePorMuesca: [235, 195, 170],
  alivioDeFlaps: true,
  mmo: 0.9,
  /*
   * **Mach 0,84, y solo el Mach**: un 787-8 en crucero a FL390 «set the aircraft
   * speed to the turbulence penetration speed (Mach 0.84)», «the optimum speed
   * for flying through turbulence» (TSIB de Singapur, informe final
   * TIB/AAI/CAS.249, 24-6-2026, p. 3 y nota 8). La indicada de más abajo no se
   * ha leído en ninguna fuente que se pueda citar: vale donde la VMO la limita
   * el Mach, que es donde 25.1517 (c) pone el MRA, y más abajo no se pide.
   */
  enTurbulencia: {
    cual: "penetracion",
    porPeso: null,
    kt: null,
    bajoEl100: null,
    mach: 0.84,
    enLaPlaca: false,
  },
  /*
   * **Ciento cuarenta y cuatro nudos, categoría D**: la fila B789 de la *Aircraft
   * Characteristics Database* de la FAA (2025). El D6-58333 no la da.
   */
  approachSpeed: 144 * 0.514444,
  /*
   * **Ciento sesenta y cinco nudos**: Vref más veintiuno, la de maniobra con los
   * flaps del viento en cola, en categoría D y por debajo de la placa de sus flaps
   * de aterrizaje, que es la que manda.
   */
  velocidadDeCircuito: 165 * 0.514444,
  /*
   * **Ciento cincuenta nudos, la Vr de su tipo a su peso**: la AAIB da al
   * VH-ZND, un 787-9 con los flaps a cinco y 253.400 kg, «VR was 172 kt»
   * (*Bulletin* 11/2020); con la raíz de la masa, a los 192.776 kg de la ficha
   * son 150. La V1 sube en la misma proporción, de 129 a 140.
   *
   * Eran 138, la regla de 1,1 veces su pérdida con los flaps de despegue (ver
   * `VR_SOBRE_LA_PERDIDA`), y con ella el avión no podía irse del suelo a su
   * Vr: le pedía 11,6° y su cola le deja 9,7. Despegaba volando un 10,7 % más
   * largo que la cuenta del hangar; con la de su tipo, un 1,7 %, y se va del
   * suelo a 7,7°, donde el boletín dice «between 6° and 7.5°». El hangar pide
   * 1.826 m, la de abortar desde su V1, donde la gráfica de Boeing da 1.800
   * (D6-58333, 3.3.9). Ver la enmienda H10b del ADR 0027.
   *
   * **Sin V2 de su tipo**: el boletín de la AAIB no la da, y no se ha
   * encontrado otra con sus flaps y su masa. Sale de su norma (`conUnMotor`):
   * 1,13 veces su pérdida con los flaps de despegue son 141,3 nudos, y la que
   * deja virar treinta grados sin aviso, 143,8, las dos por debajo de su Vr,
   * así que queda en su Vr (enmiendas H10e y H241).
   */
  decisionSpeed: 140 * 0.514444,
  rotationSpeed: 150 * 0.514444,
  // 84 ft 9 in (D6-58333, 2.2.2).
  batalla: 25.83,
  // Con ella la panza queda a 1,86 m del suelo y el lomo a 7,80, los de 2.3.2. Tiene
  // que decir lo mismo que `TREN` en `modelos/jaz-110-tijereta.py`.
  gearHeight: 4.8,
  // La del dibujo: ver `alturaDelAla`.
  alturaDelAla: -0.55,
  // Apoyo al rotar: el eje de atrás del bogie, 0,76 m por detrás de la pata,
  // que va 1,80 por detrás del centro de gravedad (`PATA_Z` en
  // `modelos/jaz-110-tijereta.py`).
  mainWheelsAft: 2.56,
  // Y el peso, en el centro del bogie: la pata. Un 7 % en la de morro sobre su
  // batalla; era la décima de ella para todos, 2,58 m.
  mainGearAft: 1.8,
  trenRetractil: true,
  meteElTrenA: 20,
  // Tres patas grandes: entre sus dos hermanos. Estimación de su clase, por lo
  // mismo que en ellos: el tiempo está en el manual de mantenimiento.
  tardaElTren: { sale: 9, entra: 9 },
  /*
   * **Nueve grados y siete décimas, lo que da Boeing para su cola**: «The pitch
   * attitude for tail contact is 9.7° with wheels on the runway and landing gear
   * struts extended», en un 787-9 con los flaps a cinco, y se va del suelo
   * normalmente entre 6° y 7,5° (AAIB, *Bulletin* 11/2020, VH-ZND, citando al
   * fabricante y su manual de entrenamiento).
   *
   * Eran 8,5°, medidos en el dibujo de 2.2.2 del D6-58333 y por verificar: la
   * panza empieza a subir a dieciséis metros por detrás de la pata, y en el
   * dibujo no se ve dónde la para el asfalto (H7b, 13-11-2026).
   */
  maxGroundPitch: 9.7 * (Math.PI / 180),
  // 25,8 m de morro y quince centímetros: 0,33°.
  minGroundPitch: -0.006,
  llevaFlaps: true,
  /*
   * **Lo que da 144 nudos con este ala y este peso**: un CL máximo de 2,5, lo de un
   * reactor de línea con todo fuera. Ver el Arai.
   *
   * **Y los de aterrizar suman 0,716, y no los 0,82 de la recta** (enmiendas
   * H54 y H55 del ADR 0027). Con 0,82 el 787 bajaba la senda a −0,2° de
   * morro, con 2,9° de ángulo; el FCTM de Boeing (*777/787 Flight Crew
   * Training Manual*, rev. 14, 2021, pp. 5.27-5.28, «ILS Approach - Landing
   * Geometry») da al 787-9 1,0° en la senda de 3° con los flaps a 30, la Vref
   * más cinco y su masa típica al aterrizar. Con 0,716 los da a la masa de la
   * ficha. Las dos primeras, las de la recta de antes, y la pérdida con los de
   * aterrizar llega con más ángulo, la de sus slats (`bordeDeAtaque`), al
   * mismo CL máximo de 2,5: el de su Vref.
   */
  flapsLift: 0.716,
  flapsDrag: 0.065,
  sustentacionPorMuesca: [0.82 / 3, (0.82 * 2) / 3, 0.716],
  /*
   * **Los slats**: con las dos primeras muescas, el ángulo de la ficha; con
   * los de aterrizar, el que deja el CL máximo de antes con la sustentación de
   * su actitud: 0,27 + (0,82 − 0,716)/5,2 = 0,29 rad, 16,6°.
   */
  bordeDeAtaque: {
    dispositivo: "slats",
    perdidaPorMuesca: [0.27, 0.27, 0.27 + (0.82 - 0.716) / 5.2],
  },
  /*
   * Cinco, veinte y treinta: tres de los de su palanca. Los de aterrizaje de la
   * gráfica de Boeing son 25 y 30 (3.4). Ocho segundos por muesca, por verificar.
   */
  muescasDeFlaps: [0, 5, 20, 30],
  tardanLosFlaps: 24,
  appearance: {
    // La librea de la casa, con las góndolas del color de la franja y la panza
    // verde: la del retrato aprobado. Ver su modelo.
    ...LIBREA,
    blades: 0,
    motivo: "sol",
  },
  /*
   * **Cinco segundos del ralentí de vuelo al 95 %**, los de la norma (14 CFR
   * 33.73(b); CS-E 745(a)(3)), como el JAZ 90: un fan grande con regulador
   * digital. El 777 de Emirates en Dubái tardaba unos seis del ralentí al TO/GA
   * con las palancas llevadas a mano en dos (GCAA, AIFN/0008/2016). Bajando,
   * la misma constante de tiempo. Ver el ADR 0034.
   */
  respuestaDelMotor: { subida: 5, bajada: 2.1 },
  sound: {
    engine: "turbofan",
    cylinders: 0,
    /*
     * **Dos turbofanes grandes de mucho flujo secundario, más graves y más callados
     * por dentro que los cuatro del grande.** Veinte palas, las de un Trent 1000, y
     * **2683 vueltas de fan** al 100 % (EASA, TCDS E.036, «Reference speeds», LP).
     * De 200 a 900 hercios: un fan enorme que gira despacio, donde el JT9D del
     * grande va de 767 a 2.760.
     */
    palasDeFan: 20,
    idleRpm: 600,
    maxRpm: 2683,
    /*
     * **El fan del Trent 1000 mide 2,85 m** (EASA, TCDS E.036). Con él, la punta
     * pasa de la velocidad del sonido hacia el 85 % de N1 a nivel del mar: ver
     * `machDeLaPunta`.
     */
    diametroDelFan: 2.85,
    growlHz: 300,
    growlRise: 520,
    /*
     * Tren grande bajo un suelo grueso, flaps hidráulicos, limpias, APU y aire de
     * compresores eléctricos, que por dentro suenan a packs: **sin aire sangrado**,
     * la hoja de tipo dice «no bleed-air APU». Y el forro del tubo más silencioso de
     * la flota.
     */
    ruidos: {
      tren: 0.5,
      flaps: "hidraulicos",
      limpias: true,
      apu: true,
      aire: "packs",
      aislamiento: 0.88,
    },
  },
  aero: {
    /*
     * Más que el grande: mucho más alargamiento y algo menos de flecha, con su
     * pérdida limpia por los 140 nudos a este peso y un crucero a tres grados de
     * ángulo de ataque. **Del orden de su clase**, como los de sus hermanos: los
     * coeficientes de un avión de este siglo no se publican.
     */
    cl0: 0.3,
    clAlpha: 5.2,
    alphaStall: 0.27, // ~15,5°
    /*
     * Fineza máxima en torno a dieciocho, con su alargamiento de 9,6. En crucero de
     * verdad anda algo más alto; con más, el fugoide casi no se amortigua y el avión
     * no se queda donde se le deja.
     */
    cd0: 0.018,
    oswald: 0.8,
    cyBeta: -0.9,
    /*
     * **El cabeceo, el de un fuselaje ancho medido**: el 747 de la NASA CR-2144 en
     * aproximación (tabla IX-2: nivel del mar, 165 nudos), que es el de su clase
     * con las derivadas publicadas. Los de este siglo no las publican, así que el
     * suyo sigue **por verificar**; lo que se copia es el orden de magnitud de un
     * avión de verdad de este tamaño, y no el de uno que no es de su tamaño.
     *
     * - `cmAlpha`, −1,26, tal cual.
     * - `cmElevator`, −1,34 por radián con unos veintitrés grados de elevador a
     *   fondo —el recorrido, **por verificar**—: 0,54.
     * - `cm0`, el que deja con la palanca en el centro el mismo ángulo de antes,
     *   tres grados: no es del avión, es de dónde se le compensa.
     *
     * Estaban en −0,75 y 0,40, escalados desde el JAZ 90. Con eso su morro
     * respondía más despacio de lo que responde uno de su tamaño —el corto período
     * a la Vref en 0,77 rad/s, donde con estos va a 0,90 y el JAZ 90 a 1,35—, y el
     * automático lo columpiaba: un golpe de aire en la senda seguía yendo y
     * viniendo a ±3,8 m/s un minuto después, y este avión no aterrizaba en el
     * banco. Lo de frenar no era: nivelado, al ralentí, con tren y todos los
     * flaps, va de 200 a 144 nudos en 23 segundos. Ver también
     * `AUTORIDAD_SUFICIENTE` en `piloto-automatico.ts`, que es la otra mitad.
     */
    cm0: 0.0672,
    cmAlpha: -1.26,
    cmQ: -22,
    cmElevator: 0.54,
    clBeta: -0.09,
    clP: -0.45,
    clAileron: 0.035, // ~25 °/s, lo del grande.
    cnBeta: 0.13,
    cnR: -0.26,
    /*
     * Con el doble de timón que su hermano mayor: un motor grande muy lejos del eje,
     * y uno solo al otro lado. Ver `vmc`.
     */
    cnRudder: 0.07,
    cnAileron: -0.002,
  },
};

export const AIRCRAFT: readonly AircraftConfig[] = [
  PYKASU,
  MAINUMBY,
  PANAMBI,
  JAZ_50,
  ARASUNU,
  ARAI,
  TIJERETA,
  YVAGA,
];

/**
 * Y los que están hechos pero todavía no vuelan. Hoy, ninguno: el último fue
 * el JAZ 50, de la clase del Twin Otter, que esperó aquí con su ficha medida
 * hasta tener silueta y cabina (#185). Ver `EN_EL_TALLER` en `flota.ts`.
 *
 * La lista se queda porque el caso se va a repetir: un avión puede estar
 * terminado y medido y aun así no salir —un nombre por decidir, una silueta
 * que todavía no convence—, y el banco de prestaciones lo mide igual. Un avión
 * terminado tiene que estar comprobado aunque le falte el rótulo. Ver
 * `prestaciones.test.ts`.
 */
export const RESERVADOS: readonly AircraftConfig[] = [];

/**
 * **Los que mide el banco**: los que vuelan y los que están hechos y todavía
 * no. Lo recorren las pruebas de lo que es de la ficha —sus prestaciones, sus
 * velocidades, su despegue y su toma contra su manual, su peso, en qué campo
 * cabría—, y no las que piden su dibujo, su cabina o su sitio en el juego.
 */
export const MEDIDOS: readonly AircraftConfig[] = [...AIRCRAFT, ...RESERVADOS];

export function aircraftById(id: string): AircraftConfig {
  const found = AIRCRAFT.find((a) => a.id === id);
  if (!found) throw new Error(`Aeronave desconocida: ${id}`);
  return found;
}
