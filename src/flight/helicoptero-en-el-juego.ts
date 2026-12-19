/**
 * **El JAZ 70 Kirikiri'i**, el helicóptero de la flota, como aeronave del
 * juego. Su clase es la del Super Puma: la ficha de verdad es la del rotor,
 * `SUPER_PUMA`, y lo de aquí es lo que el juego pregunta a cualquier aeronave
 * —cuánto pesa, cuánto cabe en el depósito, cómo suena, a qué velocidades se
 * juzga—, contestado como lo haría un helicóptero; lo que es de ala va puesto
 * para que no estorbe y lo dice.
 *
 * Nació escondido, con `?avion=super-puma`, para afinar los mandos antes de
 * que llegara su modelo en 3D (ADR 0026, paso 3). Ya está en el hangar, pero
 * **solo en Tenerife Norte**, que es donde tiene su helipuerto: cada aparato
 * va solo donde puede ir. No está en `AIRCRAFT`, que son los de ala fija y lo
 * que recorren las lecciones, los ejercicios y las cuentas de pista; la lista
 * de todo lo que se vuela es `AERONAVES`, en `aeronaves.ts`.
 */

import { ARASUNU, type AircraftConfig, LIBREA } from "./aircraft";
import { nombreEnteroDe } from "./flota";
import { SUPER_PUMA } from "./super-puma";

const NUDO = 0.514444;

/** El identificador, el de la ficha del rotor: es el que se escribe en la dirección. */
export const ID_DEL_HELICOPTERO = SUPER_PUMA.id;

/**
 * **Dónde vuela**: Tenerife Norte. Junto a Los Rodeos está el batallón de
 * helicópteros del Ejército de Tierra, que vuela tres Super Puma AS332B1, con
 * la UME en el mismo acuartelamiento (Enrique, 11-11: «Hay una división de
 * helicópteros justo al lado de GCXO»). Su helipuerto, GCXM, está en el AIP y
 * se pone a mano en los datos del campo: ver `helipuertosAMano` en
 * `world/aerodrome.ts`.
 */
export const ESCENARIO_DEL_HELICOPTERO = "tenerife-norte";

/** Lo que gasta cada vatio contado como empuje: ver `NEWTON_POR_VATIO` en `fdm-helicoptero.ts`. */
const NEWTON_POR_VATIO = (0.36 / 1000) / 0.05;

export const SUPER_PUMA_EN_EL_JUEGO: AircraftConfig = {
  // Lo de ala que el juego pregunta y el helicóptero no tiene sale de un avión
  // de su peso; lo que importa se pone encima, uno a uno.
  ...ARASUNU,
  id: ID_DEL_HELICOPTERO,
  // El de la flota, «JAZ 70 Kirikiri'i»: el Super Puma es su clase. Ver `flota.ts`.
  name: nombreEnteroDe(ID_DEL_HELICOPTERO),
  descriptionKey: "aircraft.superPuma.description",
  // Sin velocidad de turbulencia: la del 1900D no es suya, y la suya no se ha leído.
  enTurbulencia: null,
  // 8.600 kg al despegue (TCDS R.002, III.12). El depósito de serie, unos
  // 2.000 litros: 1.600 kg, que es lo que separa los dos pesos.
  mass: SUPER_PUMA.masaMaxima,
  masaSinCombustible: SUPER_PUMA.masaMaxima - 1600,
  /*
   * **El «ala» es el rotor**, para lo que el juego mide con ella: a qué
   * distancia va la cámara de fuera, el tamaño de la sombra y dónde van las
   * luces. 15,60 m de diámetro (TCDS, III.4.2).
   */
  wingSpan: 2 * SUPER_PUMA.rotor.radio,
  wingArea: 20,
  chord: 3,
  // El combustible sale del empuje: lo que gastan los dos Makila a plena
  // potencia, contado como empuje. Ver `NEWTON_POR_VATIO`.
  maxThrust: SUPER_PUMA.motores.cuantos * SUPER_PUMA.motores.potencia * NEWTON_POR_VATIO,
  // Y por eso sin la potencia al eje del avión del que copia: su empuje ya es
  // la potencia de sus turboejes. Ver `potenciaAlEje`.
  potenciaAlEje: undefined,
  motores: SUPER_PUMA.motores.cuantos,
  // Los dos turboejes van juntos encima de la cabina: no hay par asimétrico de
  // hélices que sujetar si se para uno.
  motoresA: [0, 0],
  alturaCritica: null,
  helicesContrarrotativas: false,
  // El crucero de su ficha, los 136 kt recomendados de Airbus, y bajo: es un
  // helicóptero de rescate y vuela a vista.
  cruiseSpeed: SUPER_PUMA.velocidades.crucero,
  alturaDeCrucero: 600,
  reglasDeVuelo: "visual",
  presurizacion: null,
  aerofrenos: null,
  frenosDeTierra: null,
  autofreno: false,
  cantosDeLaCarrera: null,
  tcas: null,
  // La norma europea lo pide a los de ala fija (1207/2011, art. 5.5), y no se ha visto que lo lleve.
  adsB: false,
  avisosHablados: false,
  cuentaDeLaToma: null,
  cuentaSoloSinIls: false,
  cantaLosMinimos: false,
  ventanillas: null,
  // La VNE de su ficha, 167 kt (TCDS, III.8). Sin flaps; y sin límite propio
  // para el tren fuera, que no lo da ninguna fuente a mano.
  vmoKt: SUPER_PUMA.velocidades.vne / NUDO,
  vleKt: SUPER_PUMA.velocidades.vne / NUDO,
  vfePorMuesca: [],
  alivioDeFlaps: false,
  /*
   * **Las velocidades de un avión, puestas donde no molestan.** Un helicóptero
   * no tiene pérdida, ni rotación, ni decisión en la carrera: el juego las usa
   * para las bandas del anemómetro y los cantos de la carrera, y aquí no hay
   * carrera. La de aproximación y la del circuito son las de su ficha, las de
   * un helicóptero que llega a un helipuerto (ver `velocidades` en
   * `super-puma.ts`); las otras, por encima de la VNE, para que no se canten
   * nunca.
   */
  approachSpeed: SUPER_PUMA.velocidades.aproximacion,
  velocidadDeCircuito: SUPER_PUMA.velocidades.circuito,
  decisionSpeed: 170 * NUDO,
  rotationSpeed: 170 * NUDO,
  // Del morro al tren principal, de la ficha del rotor: 3,8 m y 1,5 m.
  batalla: 5.3,
  // El centro de gravedad sobre el suelo, que es donde el juego pone el origen.
  gearHeight: SUPER_PUMA.ruedas[0]!.z,
  // Y las principales, 1,7 m por detrás de él: las de su ficha del rotor, y no
  // las del avión del que copia lo demás. Ver `mainWheelsAft`.
  mainWheelsAft: -SUPER_PUMA.ruedas[1]!.x,
  /*
   * **El tren se recoge**: triciclo semirretráctil, hidráulico, con el de morro
   * hacia atrás y los principales hacia arriba, a los carenados de los costados
   * (las descripciones del tipo y el boletín 11/99 de la AAIB, de un AS 332L,
   * que cuenta además que recogido asoman las ruedas principales). Fuera frena: ver
   * `fuselaje.tren` en `super-puma.ts`. El modelo del kit de arte ya lo traía
   * con sus bisagras.
   *
   * Se sube en la lista de después de despegar: en el boletín, a 70 ft del
   * radioaltímetro. Lo que tarda no está en ninguna fuente a mano: supuesto,
   * seis segundos, del orden de un tren hidráulico de su tamaño.
   */
  trenRetractil: true,
  meteElTrenA: 70 * 0.3048,
  tardaElTren: { sale: 6, entra: 6 },
  maxGroundPitch: 0.15,
  minGroundPitch: -0.1,
  llevaFlaps: false,
  flapsLift: 0,
  flapsDrag: 0,
  muescasDeFlaps: [0],
  appearance: {
    ...LIBREA,
    // Cuatro palas en el principal (TCDS, III.4.2).
    blades: 4,
  },
  sound: {
    ...ARASUNU.sound,
    // Un turboeje suena a turbina, y de prestado el del turbohélice: el sonido
    // propio del helicóptero llega aparte (ADR 0026, paso 3).
    // El tren, que ahora se mueve: va en los carenados de los costados y en el
    // morro, a un palmo de la cabina y sin forro, pero con el rotor encima
    // tapándolo casi todo. Supuesto, a medias.
    ruidos: { ...ARASUNU.sound.ruidos, tren: 0.5, flaps: null },
  },
  helicoptero: SUPER_PUMA,
};

/** Si esta aeronave es un helicóptero. */
export function esHelicoptero(a: AircraftConfig): boolean {
  return a.helicoptero !== undefined;
}

/**
 * **Si lleva frenos que pisar.** Los aviones y el Kirikiri'i, en sus ruedas;
 * el que se posa solo en patines, no: un patín roza siempre, y el modelo de
 * vuelo no le hace caso al freno (`frenoDeEsta` en `helicoptero.ts`). Sin
 * esto, el HUD del JAZ 45 Chahã enseñaba la tarjeta BRK y el botón del freno,
 * un mando que no tiene y que no hacía nada (enmienda H299 del ADR 0026).
 */
export function llevaFrenos(a: Pick<AircraftConfig, "helicoptero">): boolean {
  const ruedas = a.helicoptero?.ruedas;
  return !ruedas || !ruedas.every((r) => r.patin === true);
}
