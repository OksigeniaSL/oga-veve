/**
 * **Los porqués que el juego ya hace y no contaba**: la cabina estéril, los
 * nudos, los platos distintos de los pilotos (#95), y en la bajada, cómo sabe
 * el avión dónde están los puntos de la ruta y por qué se empieza a bajar tan
 * lejos (#93).
 *
 * El juego cumple la cabina estéril —la comandante solo cuenta cosas en
 * crucero, y al empezar la bajada se calla, ver `momentos-de-crucero.ts`—, y
 * desde el peldaño de las cifras la ruta se mide en millas. Las dos cosas son
 * de verdad y las dos se veían sin que nadie dijera por qué. Aquí se decide
 * **cuándo** lo cuenta la instructora; qué dice está en el diccionario.
 *
 * - **`esteril`**: con pasaje, bajando hacia el destino y por debajo de diez
 *   mil pies. La comandante ya se calló al empezar la bajada; lo que dice la
 *   regla es que por debajo de diez mil pies, en la salida y en la llegada, en
 *   la cabina solo se habla del vuelo (14 CFR 121.542 y 135.100; en Paraguay,
 *   las «fases críticas de vuelo» de la DINAC R 91). En un salto que cruza
 *   por debajo de esa altura toca al empezar a bajar, y en un reactor, al
 *   pasarla. Se cuenta como una regla que cuida, sin regañar a nadie.
 * - **`nudos`**: la primera vez que hay millas o nudos a la vista en el aire
 *   y fuera de la cabina estéril. Medido de Los Rodeos a La Palma, se contaba
 *   a trescientos metros recién despegado, que es justo la fase de trabajo
 *   del otro porqué: la instructora no explica millas donde la comandante no
 *   cuenta curiosidades. Una milla náutica es un minuto de arco de meridiano, 1.852 m por
 *   definición, y un nudo es una milla por hora: con ella la carta y el reloj
 *   cuadran, porque los grados de la carta ya son millas.
 * - **`platos`**: en un vuelo con tripulación de cabina, cuando el servicio
 *   ya va por el pasillo, en crucero y fuera de la cabina estéril. Los dos
 *   pilotos no comen lo mismo, para que una comida en mal estado no deje a
 *   los dos fuera a la vez. Es política de cada compañía y no una regla de la
 *   autoridad: la CAA británica, en su guía de 2023 contra la gastroenteritis
 *   de las tripulaciones, remite a ella. Se extendió tras la intoxicación de
 *   un 747 de Japan Air Lines en 1975, en la que los pilotos no habían comido
 *   lo del pasaje (Eisenberg y otros, The Lancet, 1975).
 *   Es la idea de toda la seguridad aérea dicha con un plato: que nunca falle
 *   todo a la vez.
 * - **`satelites`**: bajando hacia el destino por la ruta del plan, con el
 *   GPS dando posición. Los puntos del camino que se ven en el mapa no tienen
 *   nada debajo que los marque —SOTAD, donde se da la vuelta para la RNP de
 *   Fuerteventura, está en medio del mar—: el avión lleva guardado dónde queda
 *   cada uno y sabe dónde está él por los satélites, cuatro como poco para
 *   tener la altura además del sitio (FAA, *Instrument Flying Handbook*,
 *   FAA-H-8083-15B, págs. 9-25 y 9-26). Es de lo que vive una aproximación
 *   RNP (Boeing, 737 FCTM, págs. 5.41 y 5.42). Sin GPS ya no es verdad: es el
 *   ejercicio de `gps-con-apagones.ts`.
 * - **`rampa`**: bajando hacia el destino y todavía lejos, por encima de los
 *   mil metros sobre el campo donde empieza la aproximación. La bajada se
 *   planea con tres millas por cada mil pies que hay que perder, y la
 *   comprobación es ir a diez mil pies sobre el campo a treinta millas
 *   (Boeing, 737 FCTM, pág. 4.20). Es la misma cuenta con la que el plan pone
 *   el punto de descenso: ver `MILLAS_POR_MIL_PIES` en `ruta.ts`.
 *
 * - **`adsb`**: en crucero, fuera de la cabina estéril y solo en el avión que
 *   lo lleva (`AircraftConfig.adsB`). Lo que más gente conoce sin saberlo: el
 *   avión dice él solo, una vez por segundo como poco, quién es, dónde está
 *   (de su GPS), a qué altura y a qué velocidad, y unas antenas en tierra lo
 *   recogen; es lo que se ve en el teléfono al mirar aviones (FAA, AIM 4-5-7;
 *   14 CFR 91.227 (d) y (e)). El #83 lo dice así: «eso que miras en el móvil,
 *   ahora lo llevas tú». Sin GPS ya no dice bien dónde está, y no se cuenta.
 *   Ver el ADR 0014, enmienda H199.
 * - **`puntosCiegos`**: el hilo que ata los instrumentos (#83, H221). Cada
 *   aparato tiene algo que no ve, y otra pieza lo tapa: el radar ve la lluvia
 *   y no el aire que sacude sin nubes, y por eso el cinturón; el TCAS ve a
 *   los otros aviones y no el suelo, y el avisador de terreno ve el suelo y
 *   no a los otros aviones, y por eso van los dos; y ninguno ve una funda
 *   puesta en el pitot, y por eso alguien da la vuelta al avión. En crucero,
 *   como el ADS-B, solo en el avión que lleva los tres aparatos y cuando en
 *   ese vuelo ya han trabajado dos piezas de la cadena. Ver
 *   `flight/puntos-ciegos.ts` y el ADR 0014, enmienda H221.
 *
 * Los dos de la bajada no tienen un instante propio, como el frío a cero
 * grados, y no van pegados a otra voz: esperan a que el vuelo lleve un rato
 * largo callado (`RATO_CALLADO`). Es el tramo en que la comandante calla por
 * la cabina estéril y el control tiene poco que decir, y medido de Lanzarote a
 * Fuerteventura eran cinco minutos sin una voz justo cuando se ve bajar el
 * avión hacia la isla. La regla de la cabina estéril no los impide: deja
 * hablar del vuelo (14 CFR 121.542), y esto es el vuelo mismo; y la
 * instructora no es de la tripulación, está para enseñar.
 *
 * Cada porqué, **una vez por sesión**, como lo que el aire enseña por el
 * camino —ver `lecciones-del-aire.ts`—: la segunda vez ya se sabe, y repetirlo
 * en cada vuelo es un sermón. Y se da por contado cuando se cuenta: lo que
 * espera su hueco y deja de ser verdad, o no llega a sonar, vuelve a poder
 * tocar.
 *
 * Sin three.js ni audio, para comprobarlo sin navegador.
 */

import { canalesDe, laInstructoraLoExplica, type Peldano } from "./escalera";
import { DIEZ_MIL_PIES } from "./lo-que-se-ve";
import { PIEZAS_PARA_EL_HILO } from "./puntos-ciegos";

/** Los porqués. */
export type Porque = "esteril" | "nudos" | "platos" | "adsb" | "puntosCiegos" | "satelites" | "rampa";

/** Lo que hace falta saber del vuelo en cada paso. */
export interface LecturaDelPorque {
  readonly enTierra: boolean;
  /** Altitud, m sobre el mar. */
  readonly altitud: number;
  /** Altura sobre el campo, m. */
  readonly sobreElCampo: number;
  /** Si el avión lleva pasaje, y con él una comandante que habla por la megafonía. */
  readonly conPasaje: boolean;
  /** Si ya se empezó a bajar hacia el destino. Ver `bajandoAlDestino` en `audio/megafonia.ts`. */
  readonly bajandoAlDestino: boolean;
  /** Si hay millas o nudos a la vista: en el panel, en la flecha del destino o en la carta. */
  readonly unidadesDelAire: boolean;
  /** La cabina estéril de ahora. Ver `enFaseDeTrabajo` en `lo-que-se-ve.ts`. */
  readonly enFaseDeTrabajo: boolean;
  /**
   * Segundos desde que la tripulación anunció el servicio en este vuelo; `null`
   * o ausente si no lo anunció, que es también todo vuelo sin tripulación de
   * cabina. Ver `CON_EL_SERVICIO_EN_MARCHA`.
   */
  readonly desdeElServicio?: number | null;
  /**
   * Si el avión sigue la ruta de un plan, con su camino en el mapa, y el GPS
   * le da su posición. Ausente, no.
   */
  readonly rutaPorSatelite?: boolean;
  /**
   * Cuánto lleva el vuelo sin que hable nadie, s: ninguna boca ni la máquina.
   * Ver `Huecos.callado` en `audio/turnos.ts`. Ausente, cero.
   */
  readonly callado?: number;
  /**
   * Si se va en crucero de verdad: nivelado un rato y sin haber empezado a
   * bajar. Ver `MomentoDeMirar.enCrucero` en `lo-que-se-ve.ts`. Ausente, no.
   */
  readonly enCrucero?: boolean;
  /** Si el transpondedor de este avión emite el ADS-B. Ver `AircraftConfig.adsB`. Ausente, no. */
  readonly llevaAdsB?: boolean;
  /**
   * Si el GPS da la posición: de él la saca el ADS-B. Ver
   * `flight/gps-con-apagones.ts`. Ausente, sí.
   */
  readonly conGps?: boolean;
  /**
   * Si el avión lleva los tres aparatos del hilo: el radar, el TCAS y el
   * avisador de terreno. Ver `llevaLosTres` en `flight/puntos-ciegos.ts`.
   * Ausente, no.
   */
  readonly llevaLosTres?: boolean;
  /**
   * Cuántas piezas de la cadena han trabajado en este vuelo. Ver
   * `PiezasVistas` en `flight/puntos-ciegos.ts`. Ausente, ninguna.
   */
  readonly piezasVistas?: number;
}

/**
 * Por debajo de esto, sobre el campo, ya no se cuenta nada, m.
 *
 * Trescientos, unos mil pies: es donde empieza la final de un avión de línea,
 * y ahí la instructora habla de aterrizar. Lo de la cabina estéril contado en
 * la final pisaría justo lo que explica.
 */
export const YA_EN_LA_FINAL = 300;

/**
 * **Cuándo llega el servicio a la cabina de mando**, s desde que se anuncia.
 *
 * El juego no tiene una puerta de cabina que se abra, y lo más cerca es el
 * servicio en marcha. Un minuto y medio: el anuncio dice «en unos minutos
 * pasamos por el pasillo», y lo de los pilotos sale del mismo carrito. Más
 * tarde, en un salto entre islas de veinte minutos, ya caería encima de la
 * bajada.
 */
export const CON_EL_SERVICIO_EN_MARCHA = 90;

/**
 * **Lo que tiene que llevar callado el vuelo para contar los de la bajada**, s.
 *
 * Cien: la mitad de los doscientos que el banco del vuelo entero ya da por
 * demasiado (`SILENCIO_MAXIMO` en `scripts/verificar-vuelo-entero.mjs`, que
 * sale de quien voló de El Hierro a La Gomera «mucho rato volando en
 * silencio»). Así, un silencio que iba a pasar de ese tope se parte antes, y
 * con los dos se parten en tres los cinco minutos y pico más largos que se han
 * medido. Y lo que tiene su momento —un paso, la torre, la máquina— nunca
 * encuentra el sitio ocupado por esto: lo que lo ocupa lleva cien segundos
 * esperando a que nadie lo quiera.
 */
export const RATO_CALLADO = 100;

/**
 * **Por debajo de esto sobre el campo ya no se está «lejos»**, m: mil, donde
 * la megafonía prepara la cabina para aterrizar (`EN_APROXIMACION` en
 * `audio/megafonia.ts`) y la instructora empieza con los flaps. Ahí ya no se
 * cuenta por qué se empezó a bajar tan lejos.
 */
export const LEJOS_DE_LA_PISTA = 1000;

/**
 * **En qué peldaños se cuenta cada porqué.**
 *
 * La cabina estéril, en los tres de abajo, que es donde la instructora
 * explica: también a quien no lee, porque lo que cuenta se oye —la comandante
 * se calla— y no hace falta un número para entenderlo. En el de cabina ya no
 * explica nadie.
 *
 * Los nudos, solo en el que da cifras y todavía explica: Taguato. Abajo no
 * hay millas ni nudos en pantalla, y en el de cabina los hay desde el primer
 * fotograma pero ya no explica nadie. Ver `laInstructoraLoExplica`.
 *
 * Los platos, como la cabina estéril: en los tres de abajo, que se entiende
 * sin un número, y en el de cabina no, que ahí ya no explica nadie.
 *
 * Los dos de la bajada, igual: en los tres de abajo, con su cifra en el que
 * lee números y sin ella en los otros dos, que se quedan con lo que se ve.
 *
 * El del ADS-B, también en los tres de abajo: el avión y el teléfono se
 * entienden sin leer. Desde el que lee números, la tarjeta dice además lo que
 * el avión emite con sus palabras, la matrícula y la altitud.
 *
 * El de los puntos ciegos, igual, y sin cifras en ninguno: no hay un número
 * que dar. En el de cabina, nada: una tripulación no se lo cuenta en vuelo, y
 * ahí ya no explica nadie.
 */
export function seCuentaEn(p: Porque, peldano: Peldano): boolean {
  if (!laInstructoraLoExplica(peldano)) return false;
  return p !== "nudos" || canalesDe(peldano).cifra;
}

/**
 * **La clave de cada porqué en su peldaño.** La cabina estéril, con su cifra
 * —diez mil pies— desde el peldaño que lee números; abajo, sin ella. Los de
 * la bajada, igual: los cuatro satélites y las tres millas por cada mil pies
 * desde ese peldaño, y abajo el mapa y la rampa larga. El del ADS-B, desde
 * ese peldaño con la altura y la velocidad y una vez por segundo; abajo,
 * quién es y dónde está.
 */
export function claveDelPorque(
  p: Porque,
  peldano: Peldano,
):
  | "vuelo.porque.esteril"
  | "vuelo.porque.esterilConCifras"
  | "vuelo.porque.nudos"
  | "vuelo.porque.platos"
  | "vuelo.porque.adsb"
  | "vuelo.porque.adsbConCifras"
  | "vuelo.porque.puntosCiegos"
  | "vuelo.porque.satelites"
  | "vuelo.porque.satelitesConCifras"
  | "vuelo.porque.rampa"
  | "vuelo.porque.rampaConCifras" {
  if (p === "nudos") return "vuelo.porque.nudos";
  if (p === "platos") return "vuelo.porque.platos";
  if (p === "puntosCiegos") return "vuelo.porque.puntosCiegos";
  const cifra = canalesDe(peldano).cifra;
  if (p === "adsb") return cifra ? "vuelo.porque.adsbConCifras" : "vuelo.porque.adsb";
  if (p === "satelites") return cifra ? "vuelo.porque.satelitesConCifras" : "vuelo.porque.satelites";
  if (p === "rampa") return cifra ? "vuelo.porque.rampaConCifras" : "vuelo.porque.rampa";
  return cifra ? "vuelo.porque.esterilConCifras" : "vuelo.porque.esteril";
}

/**
 * **Si un porqué que ya tocaba sigue siendo verdad**, para contarlo un rato
 * después. Espera su hueco como las lecciones del aire —ver `Huecos` en
 * `audio/turnos.ts`—, y la cabina estéril contada en tierra, o las millas con
 * la pantalla ya sin ellas, no lo son.
 */
export function sigueValiendo(p: Porque, l: LecturaDelPorque): boolean {
  if (l.enTierra || l.sobreElCampo < YA_EN_LA_FINAL) return false;
  switch (p) {
    case "esteril":
      return l.conPasaje && l.bajandoAlDestino && l.altitud < DIEZ_MIL_PIES;
    case "nudos":
      return l.unidadesDelAire && !l.enFaseDeTrabajo;
    /*
     * Con el servicio en marcha y antes de bajar, fuera de la cabina estéril:
     * una curiosidad de crucero, como las de la comandante.
     */
    case "platos":
      return (
        (l.desdeElServicio ?? -1) >= CON_EL_SERVICIO_EN_MARCHA &&
        !l.bajandoAlDestino &&
        !l.enFaseDeTrabajo
      );
    /*
     * «Dice todo el tiempo quién es y dónde está»: en el avión que lo emite,
     * con el GPS dándole dónde está, y en crucero, que es donde la
     * instructora cuenta curiosidades, no subiendo ni bajando.
     */
    case "adsb":
      return (
        l.llevaAdsB === true &&
        l.enCrucero === true &&
        l.conGps !== false &&
        !l.bajandoAlDestino &&
        !l.enFaseDeTrabajo
      );
    /*
     * «Cada aparato tiene algo que no ve»: en crucero, como el ADS-B, en el
     * avión que lleva los tres y con dos piezas que ya han trabajado en el vuelo.
     */
    case "puntosCiegos":
      return (
        l.llevaLosTres === true &&
        (l.piezasVistas ?? 0) >= PIEZAS_PARA_EL_HILO &&
        l.enCrucero === true &&
        !l.bajandoAlDestino &&
        !l.enFaseDeTrabajo
      );
    // «El avión sabe dónde está por los satélites»: sin plan o sin GPS, no.
    case "satelites":
      return l.bajandoAlDestino && l.rutaPorSatelite === true;
    // «Por eso empezamos a bajar tan lejos»: cerca de la pista ya no.
    case "rampa":
      return l.bajandoAlDestino && l.sobreElCampo >= LEJOS_DE_LA_PISTA;
  }
}

/** Un pie, m. */
const PIE = 0.3048;

/**
 * **El paso de la altitud que emite el ADS-B**, ft. Con el bit Q puesto, el
 * modo S da la altitud de presión de veinticinco en veinticinco pies (Anexo
 * 10, vol. IV, 3.1.2.6.5.4, según el decodificador libre rs1090; no leído en
 * el texto de la OACI), y así sale en el teléfono.
 */
export const PASO_DEL_ADS_B = 25;

/**
 * **La altitud que dice el ADS-B**, ft: la de presión —la del altímetro con
 * 1013, `presion` en m—, en su paso. La que se ve en las aplicaciones de
 * seguir aviones, que no la corrigen con la presión del sitio.
 */
export function piesDelAdsB(presion: number): number {
  return Math.round(presion / PIE / PASO_DEL_ADS_B) * PASO_DEL_ADS_B;
}

/**
 * Y cuánto se espera como mucho a que haya hueco, s: tres minutos, como las
 * lecciones del aire. Pasado eso ya no es contarlo cuando se ve; y si sigue
 * siendo verdad, vuelve a tocar.
 */
export const ESPERA_SU_HUECO = 180;

/**
 * **Cuándo toca cada porqué.** Pura: se le da el vuelo en cada paso y dice
 * qué porqué toca ahora, si toca alguno. Uno por paso.
 */
export class PorquesDeCabina {
  private readonly dichos = new Set<Porque>();

  /** Si este porqué ya se contó en esta sesión. */
  yaDicho(p: Porque): boolean {
    return this.dichos.has(p);
  }

  /**
   * **Un porqué que tocaba y no llegó a contarse**: se le pasó el momento
   * esperando su hueco, o no estaba grabado. Vuelve a poder tocar.
   */
  noSeConto(p: Porque): void {
    this.dichos.delete(p);
  }

  private readonly cortados = new Set<Porque>();

  /**
   * **Un porqué que cortó la radio** (H215): si se vuelve a contar. La
   * radio para ti calla la charla —ver `mandaSobreLaCharla` en
   * `audio/boca.ts`—, y lo cortado se cuenta entero más tarde, cuando haya
   * hueco y si sigue siendo verdad. **Una vez**: si lo vuelve a cortar la
   * radio, se queda así, que contarlo una tercera vez ya es un sermón.
   */
  seCorto(p: Porque): boolean {
    if (this.cortados.has(p)) return false;
    this.cortados.add(p);
    return true;
  }

  paso(l: LecturaDelPorque): Porque | null {
    if (sigueValiendo("esteril", l) && !this.dichos.has("esteril")) return this.decir("esteril");
    if (sigueValiendo("nudos", l) && !this.dichos.has("nudos")) return this.decir("nudos");
    if (sigueValiendo("platos", l) && !this.dichos.has("platos")) return this.decir("platos");
    if (sigueValiendo("adsb", l) && !this.dichos.has("adsb")) return this.decir("adsb");
    if (sigueValiendo("puntosCiegos", l) && !this.dichos.has("puntosCiegos"))
      return this.decir("puntosCiegos");
    // Los de la bajada, con el vuelo callado un rato largo: ver `RATO_CALLADO`.
    if ((l.callado ?? 0) < RATO_CALLADO) return null;
    if (sigueValiendo("satelites", l) && !this.dichos.has("satelites"))
      return this.decir("satelites");
    if (sigueValiendo("rampa", l) && !this.dichos.has("rampa")) return this.decir("rampa");
    return null;
  }

  private decir(p: Porque): Porque {
    this.dichos.add(p);
    return p;
  }
}
