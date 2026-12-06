import { enEjesDePista, giroDelModelo } from "./rumbo";
/**
 * El otro avión, **dibujado**.
 *
 * La radio lleva tiempo contando que hay alguien más ahí fuera: uno que rueda
 * a la cabecera, otro en viento en cola, la torre autorizándoles a los dos. Y
 * no había nadie. Quien juega oye «Echo Charlie Oscar, en final», mira, y la
 * pista está vacía — que es la manera más rápida de aprender que la radio es
 * un adorno.
 *
 * Esto pone al otro avión donde acaba de decir que está.
 *
 * ## Un camino, y unas marcas encima
 *
 * El avión **no vuela por su cuenta**: recorre el circuito a velocidad de
 * avión, y cada llamada de la radio lo coloca en la marca que le corresponde.
 * Así no puede desmentirse a sí mismo, que es el fallo del que no se vuelve —
 * un tráfico que canta final estando en tierra no es realismo, es una avería a
 * la vista de todos.
 *
 * Lo bonito es **dónde caen las marcas**, porque no se eligieron: se midieron.
 * Entre dos llamadas pasan de treinta y cinco a setenta y cinco segundos, y
 * una avioneta en circuito vuela a cuarenta metros por segundo; o sea que las
 * marcas van a unos dos kilómetros una de otra. Contando hacia atrás desde la
 * toma, eso deja «en final» justo en la entrada en final y «en viento en cola»
 * a tres cuartos del tramo largo — que es **exactamente donde se anuncian de
 * verdad**: nadie canta viento en cola al entrar en el viento en cola, lo
 * canta a la altura de la cabecera. No hubo que ajustar nada.
 *
 * ## Y vuela por donde el juego enseña a volar
 *
 * El camino sale de `verticesDelCircuito`, los mismos cinco puntos que el hilo
 * ocre le dibuja a quien juega. Ni una trigonometría nueva: un tráfico con
 * ruta propia enseñaría, callado, que el circuito dibujado es uno de tantos.
 *
 * ## Y no se le puede chocar
 *
 * Es ambiente, no un obstáculo: no tiene estela, no ocupa la pista y no cuenta
 * como percance. Un juego donde a los cuatro años te mata algo que no
 * controlás no es este juego. Lo que enseña es **que hay más gente**, y eso se
 * enseña viéndolo.
 */

import {
  BufferGeometry,
  Group,
  LOD,
  Mesh,
  MeshLambertMaterial,
  type Object3D,
} from "three";
import type { SiluetaDeAvion } from "../flight/flota";
import { fabricarAeronave } from "./fabrica-de-aeronaves";
import {
  fabricarTurbohelice,
  LIBREAS_DE_LAS_ISLAS,
} from "./aviones-de-las-islas";
import { FACTOR_DE_ESCUELA, MARGEN_DE_CERTIFICACION } from "../flight/carrera";
import {
  MARGEN_EN_EL_PUESTO,
  PASA_A_TU_LADO,
  puestoLibre,
  conUnoOcupado,
  type EnElPlano,
  type OcupadosEnElMundo,
  type PasarelaDelTrafico,
  type PuestosDeOtros,
  type RemolcadaDelTrafico,
  type SueloDelTrafico,
} from "./suelo-del-trafico";
import {
  cuerpoDelTrafico,
  LIBREAS as LIBREAS_DEL_TRAFICO,
  MODELO_DEL_TIPO,
  vestirCuerpo,
  type CuerpoHorneado,
  type LibreaDelTrafico,
} from "./cuerpos-del-trafico";
import {
  BASE_A_FINAL,
  escalaDeCircuito,
  lineaDelCircuito,
  porDondeSigues,
  sendaDe,
  radioDeViraje,
  verticesDelCircuito,
  type Mano,
  type Pista,
} from "./circuito";
import { desplazadoDe } from "./umbral-desplazado";
import {
  empujandoHaciaAtras,
  LEVANTA_LA_RUEDA,
  poseDelEmpuje,
  morroEnVilo,
  Remolque,
  tractorPara,
  vector,
  type Empuje,
} from "./remolque";
import { RECULA_EN_LA_CALLE } from "./remolque-hasta-la-calle";
import { DibujoDelRemolque } from "./tractor-de-remolque";
import { AL_LADO_DEL_POWER_BACK, Senalero } from "./senalero";
import { CUERPO_DEL_TRAFICO, MORRO_DEL_TRAFICO, mediaViaDe, ruedaDeMorroEn } from "./rueda-de-morro";
import { EN_ESE_PUESTO, ENTRANDO_EN_SU_PUESTO, ESPERA_AL_DE_AL_LADO } from "./puestos-del-aip";
import {
  PASO_DEL_TRAMO,
  porDelanteDe,
  tramoDeFrente,
  type QuienTieneElTramo,
  type TramoDeFrente,
} from "./tramo-de-frente";
import {
  CON_SALUDO,
  EMPIEZA_A_RODAR,
  ESPERA_ENTRE_VUELOS,
  ESPERA_MAXIMA,
  RESPUESTA_MAXIMA,
  RETENIDO,
} from "../flight/radio";
import { ALTURA_DE_DECISION } from "../flight/minimos";
import { ASIENTAN_LOS_MOTORES } from "../flight/vuelo-de-linea";
import { separacionDeSalida, type CategoriaDeEstela } from "../flight/estela";
import { leDaTiempo, type LoQueTardaEnIrse } from "../flight/salida-tapada";
import {
  desfaseDe,
  equipoDe,
  LucesDeUnAvion,
  lucesDelTrafico,
  materialDeLuces,
  sitiosDeGeometria,
  sitiosDeLuz,
  sitiosPorMedidas,
  type FaseDeLuces,
  type SitiosDeLuz,
} from "./luces-del-trafico";

/** Un sitio del mundo, con su altura. */
export interface Sitio {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Dónde deja una llamada al que la hace. */
export interface Marca {
  /** El camino que va recorriendo. */
  readonly camino: Sitio[];
  /** Cuánto lleva recorrido de él al decirlo, m. */
  readonly metros: number;
  /** A cuánto lo sigue recorriendo, m/s. */
  readonly velocidad: number;
  /**
   * Dónde se planta y espera, m. Sin tope, sigue hasta el final del camino.
   *
   * Lo pide **«line up and wait»**, que es la única orden de la torre que dice
   * «no hagas nada»: sin tope, el avión al que le mandan esperar en el eje
   * seguía tirando por el camino y despegaba solo. Se quedaba sin turno el que
   * estaba autorizado, o sea el guion entero al revés — y es justo la lección
   * que ese guion existe para dar: la pista es de todos y hay turnos.
   */
  readonly tope?: number;
  /**
   * **Con qué pendiente sube si se va al aire desde otro sitio**, en tanto por
   * uno. Solo la lleva la marca de `torre.goAround`, que es la que se rehace
   * desde donde esté quien la recibe. Ver `alAireDesde`.
   */
  readonly pendiente?: number;
}

/** A cuánto vuela el tráfico del circuito, m/s. Una avioneta en circuito. */
export const VUELA_A = 40;

/** Y a cuánto rueda por el suelo, m/s. Unos veinticinco por hora. */
export const RUEDA_A = 7;

/** A cuánto del suelo va un avión con las ruedas en el asfalto, m. */
const EN_TIERRA = 1.5;

/**
 * Hasta dónde se dibuja el tráfico con el modelo de la flota, m. Más lejos,
 * con el de la fábrica. Ver `conDistancia` en `crearTrafico`.
 */
const DE_CERCA = 600;

/** Cuánto se aparta del eje quien espera o quien acaba de dejar la pista, m. */
const FUERA_DEL_ASFALTO = 45;

/** Cuánto antes del umbral está el punto de espera, m. */
const ANTES_DEL_UMBRAL = 90;

/** Lo largo que es un camino, m. */
export function largoDelCamino(puntos: readonly Sitio[]): number {
  let total = 0;
  for (let i = 1; i < puntos.length; i++) {
    const a = puntos[i - 1]!;
    const b = puntos[i]!;
    total += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  }
  return total;
}

/**
 * Dónde se está y hacia dónde se mira con `metros` recorridos del camino.
 *
 * Pasado el final se queda en el final, que es lo que hace un avión al que
 * nadie vuelve a nombrar: se ha ido, y el módulo lo retira solo.
 */
export function porElCamino(
  puntos: readonly Sitio[],
  metros: number,
): { sitio: Sitio; rumbo: number } | null {
  if (puntos.length === 0) return null;
  if (puntos.length === 1) return { sitio: puntos[0]!, rumbo: 0 };
  let queda = Math.max(0, metros);
  for (let i = 1; i < puntos.length; i++) {
    const a = puntos[i - 1]!;
    const b = puntos[i]!;
    const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    if (queda <= d || i === puntos.length - 1) {
      const t = d > 0 ? Math.max(0, Math.min(1, queda / d)) : 1;
      return {
        sitio: {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
          z: a.z + (b.z - a.z) * t,
        },
        rumbo: Math.atan2(b.x - a.x, -(b.z - a.z)),
      };
    }
    queda -= d;
  }
  return { sitio: puntos[puntos.length - 1]!, rumbo: 0 };
}

/**
 * Los caminos de este aeródromo y las marcas de cada llamada.
 *
 * Dos caminos y no uno: el que llega y el que sale. Se cruzan en el umbral,
 * como en un aeródromo de verdad.
 */
export function caminosDe(
  runway: Pista,
  cota: number,
  mano: Mano = "izquierda",
  escala = 1,
  altura?: number,
): Record<string, Marca> {
  return trazar(runway, cota, mano, escala, altura)?.marcas ?? {};
}

/**
 * Todo lo que el tráfico necesita saber de este aeródromo: las marcas, y los
 * dos finales posibles de una llegada.
 */
export interface Caminos {
  readonly marcas: Record<string, Marca>;
  /** El que llega con permiso: se posa, frena y sale por el costado. */
  readonly llegada: Sitio[];
  /**
   * **Y el que llega sin él**: el mismo camino hasta la altura de decisión, y
   * de ahí al aire y otra vez al circuito. Sin permiso no se toca la pista.
   */
  readonly sinPermiso: Sitio[];
  /** Metros de los dos caminos hasta la altura de decisión, que comparten. */
  readonly decide: number;
  /**
   * Metros de los dos caminos hasta **la esquina de la base**: el final del
   * viento en cola, que es donde quien llega o gira o espera turno. Ver
   * `SEPARACION_ENTRE_LLEGADAS`.
   */
  readonly base: number;
  /**
   * Y hacia dónde queda **fuera del circuito** desde esa esquina, en el
   * plano: el lado contrario a la pista, que es hacia donde se da el tres
   * sesenta de esperar turno mientras por ahí no vengas tú. Ver
   * `vueltaSegura`.
   */
  readonly haciaFuera: { readonly x: number; readonly z: number };
  /**
   * Metros de los dos caminos hasta la **entrada en final**: el vértice en el
   * que la base se vuelve final, que es donde gira quien vuela el circuito que
   * enseña el juego. Ver `BASE_A_FINAL` en `circuito.ts`.
   */
  readonly entra: number;
  /**
   * Y hasta **el umbral de aterrizar**, que es hasta donde se puede seguir con
   * la pista ocupada: al cruzarlo, libre. Ver `sigueHastaElUmbral`.
   */
  readonly umbral: number;
  /** Metros de `llegada` hasta tocar la pista. */
  readonly toca: number;
  /**
   * Metros de `llegada` hasta dejar la pista libre. Sin calles es el final
   * del camino, en el costado; con calles, el punto de la calle de salida en
   * que el avión ya está fuera del asfalto de la pista, y el camino sigue
   * rodando hasta su puesto. Ver `suelo-del-trafico.ts`.
   */
  readonly fuera: number;
  /** El que sale: del puesto a la espera, al eje, y arriba. */
  readonly salida: Sitio[];
  /** Metros de `salida` hasta la doble raya, donde espera a entrar. */
  readonly espera: number;
  /**
   * Con calles, los tramos de velocidad de verdad: dónde deja de frenar el
   * que aterriza —la boca de la salida— y dónde se va al aire el que sale.
   * Sin calles, `null`, y se hace lo de antes.
   */
  readonly enTierra: {
    readonly boca: number;
    readonly eje: number;
    readonly despega: number;
    readonly tipo: TipoDeTrafico;
    /**
     * Los metros de pista que remonta el que sale antes de dar la vuelta y
     * alinearse: cero si entra y despega. Ver `salida` en
     * `suelo-del-trafico.ts`.
     */
    readonly remonta?: number;
    /**
     * Y dónde pisa el eje y dónde empieza la media vuelta, en metros de
     * `salida`, si remonta. Ver `alRemontar`.
     */
    readonly remonte?: { readonly entra: number; readonly vira: number } | null;
    /**
     * **Dónde da media vuelta en la pista el que aterriza**, en metros de
     * `llegada`: los vértices de la toma a dejarla libre en los que tuerce más
     * de `VIRAJE_CERRADO`. Ver `alVirarEnLaPista`.
     */
    readonly virajes?: readonly number[];
    /**
     * **Lo que tiene la pista ocupada el que aterriza**, s: de cruzar el umbral
     * a dejarla libre, con la media vuelta si la da. Ver `ocupaLaPista`.
     */
    readonly ocupa?: number;
    /**
     * **Si sale empujado** de un puesto de contacto: el empuje del tractor, y
     * hasta qué metro de `salida` llega. Ver `empujado` en
     * `suelo-del-trafico.ts` y `empujar`.
     */
    readonly empuje?: { readonly trayectoria: Empuje; readonly hasta: number } | null;
    /** Si sale hacia delante mirando como aparcó (H152). Ver `SalidaDelPuesto.comoAparca`. */
    readonly comoAparca?: boolean;
    /** Si el empuje es un power-back, sin tractor (H166). Ver `SalidaDelPuesto.porPotencia`. */
    readonly porPotencia?: boolean;
    /**
     * **Si llega a un puesto en el que el tractor la mete de espaldas** (H162), la GA 2 de Los Rodeos: el empuje, y en
     * metros de `llegada` dónde para en el eje de la W y dónde entra en ella. Ver `LlegadaConTractor` en
     * `suelo-del-trafico.ts` y `meterDeEspaldas`.
     */
    readonly alPuesto?: { readonly trayectoria: Empuje; readonly parada: number; readonly enLaCalle: number; readonly hasta: number } | null;
  } | null;
}

/**
 * **Qué avión es el tráfico**, con los números de su tipo.
 *
 * «Y la avioneta ya podría ir por la pista. Por otro lado, uno más grande
 * también molaría.» En Pettirossi o en Gando lo que se cruza uno de verdad
 * son reactores de pasaje y turbohélices regionales, además de avionetas; en
 * un campo de hierba, solo avionetas. Y cada uno **aterriza como su tipo**:
 * la velocidad de final da el tamaño de su circuito —la misma cuenta que el
 * tuyo, ver `escalaDeCircuito`—, y lo que corre en la pista sale de sus
 * distancias de verdad, redondeadas.
 */
export interface TipoDeTrafico {
  readonly id: "avioneta" | "bimotor" | "turbohelice" | "reactor";
  readonly silueta: SiluetaDeAvion;
  readonly envergadura: number;
  /** Velocidad de aproximación, m/s. */
  readonly aproximacion: number;
  /** Dónde toca, contado desde el umbral de aterrizar, m. */
  readonly toca: number;
  /** Lo que tarda en frenar hasta velocidad de rodaje, m. */
  readonly frena: number;
  /**
   * **La carrera de despegue**, m: de alinearse a tener las ruedas en el
   * aire. No se escribe a mano: sale de `rota` y `hastaRotar`, que son los
   * números de la ficha, con la rotación detrás. Ver `carreraDe`.
   */
  readonly carrera: number;
  /** **La velocidad de rotación**, Vr, m/s: donde el morro empieza a subir. */
  readonly rota: number;
  /**
   * **Lo que tarda de soltar frenos a Vr**, s, con el empuje de despegue. Es
   * lo que se ve desde el punto de espera, y lo que estaba mal: ver
   * `aceleracionDe`.
   */
  readonly hastaRotar: number;
  /**
   * **La distancia de despegue de su ficha**, m: la que pide a la pista, con
   * su margen, para salir por una intersección. Es la que antes se usaba
   * también como carrera; ver `pistaQuePideConSuMargen`.
   */
  readonly pistaQuePide: number;
  /** **Lo que sube recién despegado**, m/s. Ver `pendienteDeSalida`. */
  readonly subeAlDespegar: number;
  /**
   * **El cabeceo**, grados: el de las ruedas dejando el suelo y el de la
   * subida. Ver `cabeceoDe`.
   */
  readonly cabeceoAlDespegar: number;
  readonly cabeceoSubiendo: number;
  /**
   * **Su categoría de estela**, la de la OACI por la masa máxima al despegue:
   * ver `categoriaDeEstela` en `flight/estela.ts`.
   */
  readonly estela: CategoriaDeEstela;
  /** La pista más corta en la que opera, m. */
  readonly pistaMinima: number;
  /**
   * **Lo que sube al irse al aire**, m/s: el ritmo de la frustrada, con el
   * tren y los flaps recogiéndose. Ver `subidaHasta`.
   */
  readonly subeAlAire: number;
}

/**
 * **De Vr a las ruedas en el aire**, s: el morro sube a su ritmo de rotación
 * —unos tres grados por segundo, el de los manuales de los reactores de
 * línea— hasta el cabeceo de despegue, y en esos segundos el avión sigue
 * acelerando, a la mitad que antes porque el ala ya tira de él.
 */
export const ROTACION = 3;

/**
 * **A cuánto entra en la carrera quien se alinea rodando**, m/s: casi parado,
 * que es como se alinea uno antes de meter gas. Ver `velocidadDe`.
 */
const AL_ALINEARSE = 2;

/**
 * **Lo que frena al acercarse al eje**, m: los últimos metros de la calle se
 * hacen despacio, que es como se gira para alinearse. Sin esto entraba a paso
 * de calle y en el eje se plantaba de golpe.
 */
const ARRIMANDOSE = 20;

/**
 * **La aceleración de su carrera**, m/s²: la que le lleva de cero a Vr en lo
 * que dice su ficha.
 *
 * Aceleraba como no acelera ningún avión: la velocidad crecía **con la
 * distancia**, y así se arranca a cuatro metros por segundo y se sigue a paso
 * de calle diez o quince segundos antes de que se note nada. El reactor
 * tardaba setenta y tres segundos en irse al aire, y Enrique lo vio desde el
 * punto de espera B de Tenerife Sur: «se vio salir muy despacio, como si
 * estuviera rodando». Un avión de verdad mete todo el empuje de golpe y lo
 * que crece con el tiempo es la velocidad, casi a ritmo constante: el empuje
 * baja un poco al correr y el aire frena un poco más, y las dos cosas casi se
 * compensan en la carrera.
 */
export function aceleracionDe(t: Pick<TipoDeTrafico, "rota" | "hastaRotar">): number {
  return t.rota / Math.max(1, t.hastaRotar);
}

/** **La velocidad con la que deja el suelo**, m/s: Vr y lo que gana rotando. */
export function velocidadDeDespegue(
  t: Pick<TipoDeTrafico, "rota" | "hastaRotar">,
): number {
  return t.rota + (aceleracionDe(t) / 2) * ROTACION;
}

/**
 * **Los metros hasta Vr**, y los de la carrera entera hasta despegar: la
 * cuenta de una aceleración constante —la mitad de Vr por lo que se tarda en
 * llegar— y la rotación detrás.
 */
export function hastaVrDe(t: Pick<TipoDeTrafico, "rota" | "hastaRotar">): number {
  return (t.rota * t.hastaRotar) / 2;
}
export function carreraDe(t: Pick<TipoDeTrafico, "rota" | "hastaRotar">): number {
  const a = aceleracionDe(t);
  return hastaVrDe(t) + t.rota * ROTACION + (a / 4) * ROTACION * ROTACION;
}

/** Un tipo con la carrera que sale de sus números. Ver `carreraDe`. */
function conSuCarrera(t: Omit<TipoDeTrafico, "carrera">): TipoDeTrafico {
  return { ...t, carrera: Math.round(carreraDe(t)) };
}

/** Un nudo, m/s. */
const KT = 0.514444;
/** Un pie por minuto, m/s. */
const FPM = 0.3048 / 60;

/*
 * Los números, de fichas públicas de tipos de verdad y redondeados, que es lo
 * que distingue uno de otro a la vista:
 *
 * - avioneta de ala alta (la clase del Cessna 172): 65 kt en final, toca a
 *   ciento cincuenta metros y frena en otros doscientos; despega en trescientos.
 * - bimotor ligero (la clase del Baron): 90 kt, ochocientos metros de pista.
 * - turbohélice regional de ala alta (la clase del ATR 72, el que une las
 *   islas): 110 kt, toca a trescientos y frena en seiscientos; con su margen
 *   pide mil ciento cincuenta y seis de pista —ver `pistaQuePide` en
 *   `TIPOS`— y opera en pistas de mil doscientos, como El Hierro y La Gomera.
 * - reactor de pasaje (la clase del A320): 135 kt, toca a cuatrocientos y
 *   frena en mil; pide mil ochocientos de pista.
 *
 * **Y cómo despega cada uno**, que es lo que se ve desde el punto de espera.
 * La Vr y lo que tarda en llegar a ella con el empuje de despegue:
 *
 * - el A320, a 140 kt con un peso de los de cada día, en unos treinta
 *   segundos: dos CFM56-5B de 27.000 libras al despegue, con el empuje
 *   reducido de casi todas las salidas y lo que pierde al correr, empujan
 *   setenta toneladas a algo más de dos metros por segundo cada segundo.
 *   Rota a tres grados por segundo hasta unos nueve, que es lo que deja el
 *   margen de la cola —el A320 la toca hacia los doce—, y sube con el morro
 *   a quince grados, unos dos mil pies por minuto con ese empuje reducido;
 *   la carrera hasta el aire, unos mil trescientos metros;
 * - el ATR 72, a 108 kt y en menos: dos PW127 de 2.475 caballos sobre veinte
 *   toneladas tiran más por kilo que los reactores a esa velocidad, y llega en
 *   unos veintitrés segundos y ochocientos metros; sube a unos mil trescientos
 *   pies por minuto;
 * - el Baron, a 85 kt en unos dieciocho segundos, y sube a mil setecientos
 *   pies por minuto con los dos motores (su manual);
 * - el C172S, a los 55 kt de rotar de su manual en unos dieciséis segundos
 *   —los trescientos metros largos de carrera del manual—, y sube a los
 *   setecientos treinta pies por minuto de Vy a nivel del mar.
 *
 * Y **lo que sube al irse al aire**, que es lo que hace que una frustrada se
 * vea como una frustrada. El manual de vuelo del 737 dice que el empuje de
 * frustrada da «de 1.000 a 2.000 ft/min» de subida (FCOM, Go-Around and
 * Missed Approach): mil quinientos, el centro. El regional de ala alta y el
 * bimotor, algo menos; la avioneta, unos seiscientos, por debajo de los
 * setecientos treinta a Vy del manual de un C172S a nivel del mar, porque
 * sube recogiendo los flaps.
 *
 * La estela, por la masa máxima al despegue (Doc 4444, 4.9.1): ligeras la
 * avioneta y el bimotor, de menos de siete toneladas; medias el ATR y el
 * A320. Ninguno del tráfico es pesado.
 */
export const TIPOS: Readonly<Record<TipoDeTrafico["id"], TipoDeTrafico>> = {
  avioneta: conSuCarrera({
    id: "avioneta",
    silueta: "ala-alta",
    envergadura: 11,
    aproximacion: 33,
    toca: 150,
    frena: 200,
    rota: 55 * KT,
    hastaRotar: 16,
    pistaQuePide: 300,
    subeAlDespegar: 730 * FPM,
    cabeceoAlDespegar: 6,
    cabeceoSubiendo: 8,
    estela: "ligera",
    pistaMinima: 0,
    subeAlAire: 3, // 600 ft/min
  }),
  bimotor: conSuCarrera({
    id: "bimotor",
    silueta: "bimotor-ala-baja",
    envergadura: 11.5,
    aproximacion: 46,
    toca: 250,
    frena: 350,
    rota: 85 * KT,
    hastaRotar: 18,
    pistaQuePide: 550,
    subeAlDespegar: 1700 * FPM,
    cabeceoAlDespegar: 6,
    cabeceoSubiendo: 9,
    estela: "ligera",
    pistaMinima: 800,
    subeAlAire: 5, // 1.000 ft/min
  }),
  turbohelice: conSuCarrera({
    id: "turbohelice",
    silueta: "cola-en-t",
    envergadura: 27,
    aproximacion: 57,
    toca: 300,
    frena: 600,
    rota: 108 * KT,
    hastaRotar: 23,
    /*
     * **La de un salto entre islas, no la del peso máximo.** Pedía 1.100, que
     * con su margen eran 1.265 m: los 1.279 de la ficha de ATR al peso
     * máximo, y El Hierro tiene 1.250 (AIP) y allí operan ATR 72 de verdad.
     * Un salto entre islas no sale al peso máximo: de Los Rodeos a El Hierro
     * hay unas noventa millas, y el más largo de Canarias, de Lanzarote a La
     * Palma, no llega a doscientas treinta. La ficha del ATR 72-600 da la
     * distancia de despegue al peso de **300 NM con el pasaje completo**, ISA
     * y a nivel del mar: **1.156 m** (ATR, «Factsheets - ATR 72-600», 2020;
     * al peso máximo, 22.800 kg, 1.279 m). Esa distancia ya es la
     * certificada, así que va aquí dividida por el margen que le pone
     * `pistaQuePideConSuMargen`: 1.005 × 1,15 = 1.156. Por verificar: la masa
     * de ese despegue, que la ficha no da —con la masa en vacío típica,
     * 13.450 kg, el pasaje completo y el combustible de 300 NM con reservas,
     * en torno a 21.500 kg—, y lo que añaden los 22 °C de un día de El Hierro
     * sobre la ISA, que dice su manual de vuelo.
     */
    pistaQuePide: 1005,
    subeAlDespegar: 1300 * FPM,
    cabeceoAlDespegar: 6,
    cabeceoSubiendo: 9,
    estela: "media",
    pistaMinima: 1200,
    subeAlAire: 6, // 1.200 ft/min
  }),
  reactor: conSuCarrera({
    id: "reactor",
    silueta: "reactor",
    envergadura: 34,
    aproximacion: 69,
    toca: 400,
    frena: 1000,
    rota: 140 * KT,
    hastaRotar: 30,
    pistaQuePide: 1800,
    subeAlDespegar: 2000 * FPM,
    cabeceoAlDespegar: 9,
    cabeceoSubiendo: 15,
    estela: "media",
    pistaMinima: 1800,
    subeAlAire: 7.6, // 1.500 ft/min
  }),
};

/**
 * **La pista que pide por delante para despegar**, m: la distancia de
 * despegue de su ficha por el margen de su clase, el mismo que pide la regla
 * de qué avión cabe en qué campo —ver `margenDeSuClase` en
 * `flight/carrera.ts`—. El turbohélice y el reactor son de línea, de la
 * clase A, con el 1,15 de su certificación (CS 25.113 a 2); la avioneta y el
 * bimotor de pistón, de la B, con el 1,33 de escuela. Es lo que tiene que
 * quedar por delante desde la boca por la que entra, o remonta. Era un 1,25
 * para todos, sin fuente.
 */
export function pistaQuePideConSuMargen(t: TipoDeTrafico): number {
  const deLinea = t.id === "turbohelice" || t.id === "reactor";
  return t.pistaQuePide * (deLinea ? MARGEN_DE_CERTIFICACION : FACTOR_DE_ESCUELA);
}

/**
 * **Si embarca por pasarela**, y la batalla con la que se empuja: el reactor,
 * como los reactores de quien juega (`vaALaPasarela`). El turbohélice regional
 * embarca a pie en la plataforma, con su escalerilla, y sale por sus medios; la
 * avioneta y el bimotor, de la plataforma de aviación general. La batalla es la
 * del modelo con que se dibuja **a la medida con que se dibuja** —el JAZ 90 a
 * la envergadura del reactor, una vez y tres décimas—, que es la que se ve
 * girar empujado. Era la de la ficha del JAZ 90, la de su tamaño. Ver
 * `CUERPO_DEL_TRAFICO` y el ADR 0025.
 */
export function pasarelaDelTrafico(t: Pick<TipoDeTrafico, "id">): PasarelaDelTrafico | undefined {
  if (t.id !== "reactor") return undefined;
  return { batalla: CUERPO_DEL_TRAFICO.reactor.batalla, morro: MORRO_DEL_TRAFICO.reactor };
}

/**
 * **Si se deja remolcar hasta una calle** (H157): la avioneta y el bimotor, que salen de la GA 2 de Los Rodeos con el
 * tractor de cuna hasta el eje de la W. Con la batalla de su dibujo, la que gira en el remolque, y la media vía del avión
 * con que se dibuja: el JAZ 20 y el JAZ 40. Los de línea, no: no aparcan ahí.
 */
export function remolcadaDelTrafico(t: Pick<TipoDeTrafico, "id">): RemolcadaDelTrafico | undefined {
  if (t.id !== "avioneta" && t.id !== "bimotor") return undefined;
  return { batalla: CUERPO_DEL_TRAFICO[t.id].batalla, mediaVia: mediaViaDe({ id: t.id === "avioneta" ? "jaz-20" : "jaz-40" }) };
}

/**
 * **Si sale en power-back de los «R» que lo dejan** (H166): el turbohélice, la clase del ATR 72, que es hasta donde Los
 * Rodeos lo permite (casilla 20.1.2 H). Con la batalla y el morro de su dibujo, que son los que giran marcha atrás. De
 * qué puestos lo dice la ficha: ver `conPotencia` en `suelo-del-trafico.ts`.
 */
export function potenciaDelTrafico(t: Pick<TipoDeTrafico, "id">): PasarelaDelTrafico | undefined {
  if (t.id !== "turbohelice") return undefined;
  return { batalla: CUERPO_DEL_TRAFICO.turbohelice.batalla, morro: MORRO_DEL_TRAFICO.turbohelice };
}

/**
 * **La marca del que sale remolcado hasta una calle** (H157): del puesto al sitio donde le suelta el tractor, y ahí
 * espera. No es una llamada de la radio: es lo que hace antes de decir «rodando», que lo dice cuando ya rueda por sus
 * medios. Ver `todaviaNo`.
 */
export const REMOLCADO_HASTA_SU_CALLE = "remolcadoHastaSuCalle";

/**
 * **El rato de poner en marcha de la que suelta el tractor**, s (H158): desde que se va el tractor hasta su «rodando».
 * El juego no le pone tiempo a quien juega, que arranca cuando quiere; el número que tiene para arrancar y dejar
 * asentarse el motor antes de rodar es el de la tripulación que lleva a Ara (`ASIENTAN_LOS_MOTORES`), y es este.
 */
export const PONE_EN_MARCHA = ASIENTAN_LOS_MOTORES;

/**
 * **Lo que tarda la avioneta de la GA 2 desde que el tractor empieza a sacarla hasta que puede decir «rodando»**, s
 * (H161): engancharla, llevarla a la W, frenarla, soltarla, que el tractor se aparte y la persona salude, y su rato de
 * poner en marcha. En la mesa, del AG4 al AG7, de 76 a 80 s desde que aparece enganchada hasta su llamada; con un poco
 * de margen por la frecuencia, que puede tener el canal cogido. La torre lo suma a lo que tarda en irse antes de dejar
 * que la saquen: lo que la retendría en la W la retiene en su puesto. Ver `quienDejaLaPistaPorSuRaya`.
 */
export const SALE_REMOLCADA = 90;

/**
 * **Lo que se pasa del final del empuje o del remolque al soltarlo**, m: en su último punto el camino todavía mira como
 * el último trozo, hacia atrás en el empuje y torcido en el remolque de la GA 2. Ver `empujar`.
 */
const PASADO_EL_REMOLQUE = 0.05;

/**
 * **Cuántos tractores empujan a la vez en el tráfico**: dos. Cada uno es un
 * tractor y una persona con sus mallas, y en un aeródromo del juego no suele
 * haber más de un reactor del tráfico saliendo a la vez; un tercero espera en
 * su puesto, enganchado, a que se suelte uno. Ver `empujar`.
 */
export const TRACTORES_A_LA_VEZ = 2;

/**
 * **Lo que va encendida la baliza antes de que el tractor eche a andar**, s: los
 * mismos tres segundos que en el vuelo de pasaje. Ver `BALIZA_ANTES_DE_EMPUJAR`
 * en `game.ts`.
 */
const BALIZA_ANTES = 3;

/**
 * **Lo que espera el del power-back al permiso de la torre**, s (H166): pedido al decir que sale, la torre contesta en
 * unos segundos (`RESPUESTA_MAXIMA`), y si con la frecuencia ocupada o callada no llega, pasado esto se mueve igual. Es
 * la red del candado: un avión no se queda en su puesto para siempre esperando una frase.
 */
export const RED_DEL_POWER_BACK = 20;

/** **Del permiso a moverse**, s: soltar los frenos y meter la reversa, mirando al señalero. */
const DE_PERMISO_A_MOVERSE = 2;

/**
 * **Lo que tarda en enganchársele el tractor de cuna en la parada de la W**, s (H162): parar el motor, que la persona
 * meta la cuna bajo la rueda de morro y quite los calzos. Lo que se le da a quien juega es lo que tarda en pedirlo.
 */
const APAGA_Y_ENGANCHA = 6;

/**
 * **Dónde espera, antes de la W, el que llega a la GA 2 si la tiene otro**, m antes de entrar en ella (H162): con su
 * semiala y la del otro fuera de su eje.
 */
const ANTES_DE_LA_W = 12;

/**
 * **Lo que se mira por delante de los demás antes de empujar**, m: quien va a
 * pasar por la calle en los próximos segundos pasa antes, y luego se empuja.
 */
const MIRA_ANTES_DE_EMPUJAR = 120;

/** Desde cuánto antes de los metros de entrar (`ENTRANDO_EN_SU_PUESTO`) se mira si hay que pararse, m: lo que frena rodando. */
const FRENA_PARA_ENTRAR = 40;

/** Ver `ESPERA_AL_DE_AL_LADO` en `puestos-del-aip.ts`, que el plan de quien juega usa igual. */
export { ESPERA_AL_DE_AL_LADO };

/**
 * **Qué tráfico opera en este campo**, por su código OACI, y en qué
 * proporción. Lo que no está en la lista va por lo que da su pista.
 *
 * Mirado campo a campo: en Asunción salen reactores de pasaje a diario y hay
 * aeroclub; en Ciudad del Este, reactores y aviación general; en Encarnación,
 * Mariscal Estigarribia y Pedro Juan Caballero casi solo aviación general; en
 * Concepción, el turbohélice del transporte aéreo militar y avionetas; en
 * Pilar, avionetas y algún bimotor de negocios; en Ayolas, nadie a la vez que
 * vos. En
 * Canarias el regional de ala alta une todas las islas, y en las pistas
 * largas entran además los reactores; El Hierro y La Gomera, con mil
 * doscientos y mil quinientos metros, son solo del turbohélice. Cuatro
 * Vientos es un aeródromo de escuelas.
 */
const OPERAN: Readonly<Record<string, readonly TipoDeTrafico["id"][]>> = {
  SGAS: ["reactor", "reactor", "avioneta", "bimotor"],
  SGES: ["reactor", "avioneta", "bimotor"],
  SGEN: ["avioneta", "bimotor"],
  SGME: ["avioneta"],
  SGPJ: ["avioneta"],
  // El CASA 212 del transporte militar, que es la línea que llega, y el
  // aeroclub de la ciudad.
  SGCO: ["turbohelice", "avioneta", "avioneta"],
  /*
   * Pilar: avionetas, y el bimotor de negocios de los vuelos a requerimiento
   * —un King Air, el de marzo de 2026—. Sin la lista le tocaba también el
   * turbohélice regional, porque la pista mide justo lo que pide; pero ese
   * avión tiene veintisiete metros de envergadura y la pista, dieciocho de
   * ancho.
   *
   * Y Ayolas no está, a propósito: no tiene torre, y ver `tiposDelCampo`.
   */
  SGPI: ["avioneta", "avioneta", "bimotor"],
  GCLP: ["reactor", "turbohelice", "turbohelice", "avioneta"],
  GCXO: ["turbohelice", "turbohelice", "reactor", "avioneta"],
  GCTS: ["reactor", "reactor", "turbohelice"],
  GCRR: ["reactor", "turbohelice", "turbohelice"],
  GCFV: ["reactor", "turbohelice", "turbohelice"],
  GCLA: ["turbohelice", "turbohelice", "reactor"],
  GCHI: ["turbohelice"],
  GCGM: ["turbohelice"],
  LECU: ["avioneta", "avioneta", "bimotor"],
  /*
   * Barajas es de línea: reactores casi todo, y el turbohélice regional que
   * sale a provincias. Las avionetas de escuela de Madrid están en Cuatro
   * Vientos, que es para lo que está; aquí no se hace circuito con una.
   */
  LEMD: ["reactor", "reactor", "reactor", "turbohelice"],
};

/**
 * Los tipos que operan en un campo, ya filtrados por lo que da su pista.
 *
 * **Y en una pista particular, ninguno**, salvo que el campo diga otra cosa
 * en `OPERAN`. Aquí ponía que la hierba lleva avionetas, que es verdad de un
 * aeroclub y mentira de la pista de una granja: ahí vuela el avión de la
 * casa, y el de la casa es el tuyo. «Una cosa es soñar y otra creer que en
 * casa vamos a tener varios aviones como el que tiene varios coches.»
 *
 * **Y en una sin torre, tampoco.** El tráfico de este juego es un circuito
 * con la torre repartiendo turnos, y donde no hay torre no hay quien los
 * reparta. En Ayolas, además, es lo que pasa: cada vuelo pide permiso por
 * escrito a Yacyretá con cuarenta y ocho horas, de día y sin quedarse a
 * dormir, así que quien aterriza allí tiene la pista para él. Ver
 * `Aerodrome.sinTorre`.
 */
export function tiposDelCampo(
  oaci: string | null | undefined,
  largoDePista: number,
  sinTorre = false,
): readonly TipoDeTrafico[] {
  if (sinTorre && !(oaci && OPERAN[oaci])) return [];
  const lista = (oaci && OPERAN[oaci]) || [
    "reactor",
    "turbohelice",
    "avioneta",
  ];
  const caben = lista
    .map((id) => TIPOS[id])
    .filter((t) => t.pistaMinima <= largoDePista);
  return caben.length ? caben : [TIPOS.avioneta];
}

/**
 * **Por dónde rueda un tipo en este aeródromo**, si tiene calles. Ver
 * `suelo-del-trafico.ts`.
 */
export interface TierraDelTrafico {
  readonly suelo: SueloDelTrafico;
  /** La altura del suelo en un punto del mundo, m. */
  readonly alto: (x: number, z: number) => number;
  /**
   * Los sitios de quien juega —dónde está y a qué doble raya va—, para no
   * aparcarle encima ni esperar en su misma raya.
   */
  readonly evitar?: readonly EnElPlano[];
  /**
   * Y la raya verde entera de quien juega, para no esperar encima de ella.
   * Ver `PASA_A_TU_LADO` en `suelo-del-trafico.ts`.
   */
  readonly porDondeVas?: readonly EnElPlano[];
  /**
   * **Y por dónde no salir de la pista**: tu avión en el suelo y la raya por
   * la que vas, con la separación de ala. Ver `OCUPADA_CUESTA` en
   * `suelo-del-trafico.ts`.
   */
  readonly ocupados?: OcupadosEnElMundo;
  /**
   * **Y los puestos que ya son de otros del tráfico**: no se aparca ni se sale
   * de uno de ellos, ni de uno de al lado en el que las alas se tocarían. Ver
   * `puestosDelTrafico`.
   */
  readonly deOtros?: PuestosDeOtros;
  /**
   * **Y el puesto de quien juega, con su semiala**, en los ejes del mundo: un
   * puesto ocupado más. No se aparca en él, ni en uno de al lado en el que las
   * alas se tocarían. Hace falta en una plataforma pequeña, donde el avión de
   * línea de quien juega ocupa un puesto y deja libre el de al lado —ver
   * `ComoAparcaDeLinea` en `plan-de-vuelo.ts`—: ahí todos los puestos caen a
   * menos de `APARTE_DE_TI` de él, y el tráfico, sin otro, aparcaba pegado.
   */
  readonly tuPuesto?: { readonly x: number; readonly z: number; readonly semiala: number } | null;
  readonly tipo: TipoDeTrafico;
}

/** Lo que devuelve `paso` cuando nadie se ha ido al aire, que es casi siempre. */
const NADIE: string[] = [];

/**
 * A cuánto rueda por la pista el que acaba de tocar, sobre lo que volaba.
 *
 * La mitad, que es lo que llevaba la marca de «pista libre» cuando lo ponía en
 * la toma: la carrera se ve igual que antes. Lo que cambia es que ya no se le
 * devuelve a la toma a media carrera, porque la frase espera a que salga.
 */
const FRENANDO = 0.5;

/**
 * **Lo que acelera recién despegado**, m/s²: de la velocidad de despegue a la
 * de su circuito, con el tren y los flaps recogiéndose.
 */
const ACELERA_SUBIENDO = 0.6;

/**
 * **A cuánto va el que sale**, m/s, a `desdeElEje` metros del punto donde se
 * alinea —negativo, todavía en la calle— y con `vuela` de velocidad de su
 * circuito.
 *
 * Rueda a paso de calle, frena para girar y alinearse, y corre su carrera con
 * la aceleración de su tipo: la velocidad crece con el tiempo, no con la
 * distancia, así que con la distancia crece como su raíz. De Vr a despegar,
 * la mitad de esa aceleración, y en el aire hasta la de su circuito. Ver
 * `aceleracionDe`.
 */
export function enSuCarrera(
  tipo: TipoDeTrafico,
  desdeElEje: number,
  vuela: number,
): number {
  if (desdeElEje < -ARRIMANDOSE) return RUEDA_A;
  if (desdeElEje < 0)
    return AL_ALINEARSE + (RUEDA_A - AL_ALINEARSE) * (-desdeElEje / ARRIMANDOSE);
  const a = aceleracionDe(tipo);
  const hastaVr = hastaVrDe(tipo);
  if (desdeElEje < hastaVr)
    return Math.sqrt(AL_ALINEARSE * AL_ALINEARSE + 2 * a * desdeElEje);
  if (desdeElEje < tipo.carrera)
    return Math.sqrt(tipo.rota * tipo.rota + a * (desdeElEje - hastaVr));
  const despega = velocidadDeDespegue(tipo);
  const subiendo = Math.sqrt(
    despega * despega + 2 * ACELERA_SUBIENDO * (desdeElEje - tipo.carrera),
  );
  return Math.min(Math.max(vuela, despega), subiendo);
}

/**
 * **A cuánto remonta la pista el que sale**, m/s: veinte nudos, la velocidad
 * normal de rodaje en recta («Normal taxi speed is approximately 20 knots»,
 * Boeing, *737 Flight Crew Training Manual*, Taxi Speed and Braking). Se
 * remontaba a paso de calle, `RUEDA_A`, catorce nudos: los mil sesenta metros
 * de La Gomera por la 09 eran dos minutos y medio de pista ocupada solo de
 * ida, cuando su AIP pide estar listo al llegar al punto de espera (AD
 * 2-GCGM, 20.1) y nadie se entretiene en una pista que espera a otro.
 */
export const REMONTA_A = 20 * KT;

/**
 * **Y a cuánto da la media vuelta al final**, m/s: unos seis nudos. Se daba a
 * paso de calle, siete metros por segundo en un radio de doce, casi media g
 * de lado: ningún avión de pasaje gira así en una plataforma de viraje.
 */
export const VIRA_A = 3;

/** Lo que acelera y frena rodando por la recta del remonte, m/s². */
const AL_REMONTAR = 0.5;

/**
 * **A cuánto va el que remonta**, m/s, a `r` metros de su salida: acelera
 * desde el paso de calle hasta `REMONTA_A` en la recta, frena para llegar a
 * la media vuelta a `VIRA_A`, y la da a ese paso. Fuera del remonte, `null`.
 */
export function alRemontar(
  r: number,
  remonte: { readonly entra: number; readonly vira: number },
  eje: number,
): number | null {
  if (r < remonte.entra || r >= eje) return null;
  if (r >= remonte.vira) return VIRA_A;
  const acelerando = Math.sqrt(RUEDA_A * RUEDA_A + 2 * AL_REMONTAR * (r - remonte.entra));
  const frenando = Math.sqrt(VIRA_A * VIRA_A + 2 * AL_REMONTAR * (remonte.vira - r));
  return Math.min(REMONTA_A, acelerando, frenando);
}

/**
 * **Lo que tuerce un viraje que en la pista se da casi parado**, rad: más de
 * cien grados. Una salida de verdad, recta o rápida, tuerce noventa o menos y
 * se coge rodando; más que eso es dar media vuelta, en la pista o por una
 * salida rápida trazada para la cabecera contraria.
 */
const VIRAJE_CERRADO = (100 * Math.PI) / 180;

/**
 * **Lo que frena en la pista el que va a dar media vuelta**, m/s²: una
 * frenada firme, la de un autofreno medio, que deja la vuelta a `VIRA_A`.
 */
const FRENA_PARA_VIRAR = 2.5;

/**
 * **Lo que se mira a cada lado de un vértice para medir su viraje**, m. Los
 * caminos traen tramos de centímetros —el de la salida empieza en el punto
 * del eje donde acaba lo de antes, con un pelo de lado— y curvas en tramos de
 * pocos metros: vértice a vértice, una media vuelta se partía en dos de
 * noventa y no se veía. Con treinta metros a cada lado, una salida normal no
 * llega nunca a cien grados —no tuerce tanto en total—, y una media vuelta en
 * la pista, sí.
 */
const MIRA_EL_VIRAJE = 30;

/**
 * **Dónde tuerce más de `VIRAJE_CERRADO`** un camino, en sus metros, de
 * `desde` a `hasta`: en cada vértice, el rumbo de los `MIRA_EL_VIRAJE` metros
 * de antes contra el de los de después.
 */
export function virajesCerrados(
  camino: readonly Sitio[],
  desde: number,
  hasta: number,
): number[] {
  const virajes: number[] = [];
  let metros = 0;
  for (let i = 1; i < camino.length - 1; i++) {
    const a = camino[i - 1]!;
    const b = camino[i]!;
    metros += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    if (metros < desde - 0.5 || metros > hasta + 0.5) continue;
    const antes = porElCamino(camino, metros - MIRA_EL_VIRAJE)?.sitio;
    const despues = porElCamino(camino, metros + MIRA_EL_VIRAJE)?.sitio;
    if (!antes || !despues) continue;
    const ux = b.x - antes.x;
    const uz = b.z - antes.z;
    const vx = despues.x - b.x;
    const vz = despues.z - b.z;
    const lu = Math.hypot(ux, uz);
    const lv = Math.hypot(vx, vz);
    if (lu < 1 || lv < 1) continue;
    const coseno = Math.max(-1, Math.min(1, (ux * vx + uz * vz) / (lu * lv)));
    if (Math.acos(coseno) > VIRAJE_CERRADO) virajes.push(metros);
  }
  return virajes;
}

/**
 * **A cuánto puede ir el que aterrizó**, m/s, a `r` metros de su llegada, con
 * las medias vueltas que le quedan por dar en la pista: frena para llegar a
 * cada una a `VIRA_A` y, dada, rueda de vuelta a paso de remonte —veinte
 * nudos, `REMONTA_A`— hasta dejar la pista en `fuera`. Fuera de eso, `v`.
 *
 * La velocidad del que aterriza bajaba en línea recta de la toma a la boca de
 * su salida, contada por el camino. Con la salida por detrás de donde acaba
 * de frenar —la que le deja en un puesto libre, en Los Rodeos la de los 590 m
 * de la 12 para un turbohélice que frena hasta los 900—, ese camino incluye
 * la vuelta, y la media vuelta se daba a 23 m/s y el remonte hacia el umbral
 * a más de 20, de frente a quien venía en final (H41). Nadie da la vuelta en
 * una pista a cuarenta y cinco nudos.
 */
export function alVirarEnLaPista(
  v: number,
  r: number,
  virajes: readonly number[] | undefined,
  fuera: number,
): number {
  if (!virajes?.length || r >= fuera) return v;
  let tope = v;
  for (const g of virajes) {
    tope = Math.min(
      tope,
      g >= r
        ? Math.sqrt(VIRA_A * VIRA_A + 2 * FRENA_PARA_VIRAR * (g - r))
        : Math.min(REMONTA_A, Math.sqrt(VIRA_A * VIRA_A + 2 * AL_REMONTAR * (r - g))),
    );
  }
  return tope;
}

/**
 * **El paso del que aterriza**, m/s, a `r` metros de su llegada: de lo que
 * trae al tocar a paso de calle en la boca, con las medias vueltas que dé.
 * Es lo que rueda en `velocidadDe`, suelto para poder contarlo antes.
 */
export function alAterrizar(
  tipo: Pick<TipoDeTrafico, "aproximacion">,
  r: number,
  toca: number,
  boca: number,
  virajes: readonly number[] | undefined,
  fuera: number,
): number {
  if (r >= boca) return alVirarEnLaPista(r < fuera ? RUEDA_A * 2 : RUEDA_A, r, virajes, fuera);
  const f = (r - toca) / Math.max(1, boca - toca);
  const alTocar = tipo.aproximacion * 0.85;
  return alVirarEnLaPista(alTocar + (RUEDA_A * 1.5 - alTocar) * f, r, virajes, fuera);
}

/**
 * **Cuánto tiene la pista ocupada el que aterriza**, s: lo que vuela del umbral
 * a tocar y lo que rueda hasta dejarla libre; y si da media vuelta en ella, lo
 * que rueda hasta la vuelta, la vuelta casi parado y el remonte a veinte nudos.
 *
 * Es lo que la torre de un campo sin paralela —o con la calle lejos, como
 * Mariscal Estigarribia, a 2.953 m del umbral de la 01— deja entre dos llegadas: «a
 * landing aircraft will not normally be permitted to cross the runway
 * threshold on its final approach until [...] all preceding landing aircraft
 * are clear of the runway-in-use» (OACI, Doc 4444, 7.10.1.2), y la separación
 * se hace en el circuito (7.7.1.2), no en la final. Con dos minutos entre
 * llegadas, el que venía detrás se encontraba al de delante remontando hacia
 * él en su final corta (H41b). Ver `SEPARACION_ENTRE_LLEGADAS`.
 */
export function ocupaLaPista(
  tipo: Pick<TipoDeTrafico, "aproximacion" | "toca">,
  boca: number,
  virajes: readonly number[],
  toca: number,
  fuera: number,
): number {
  const PASO = 5;
  let s = tipo.toca / Math.max(1, tipo.aproximacion);
  for (let r = toca; r < fuera; r += PASO)
    s += Math.min(PASO, fuera - r) / Math.max(0.5, alAterrizar(tipo, r + PASO / 2, toca, boca, virajes, fuera));
  return s;
}

/**
 * **Lo que le queda de remonte**, s, desde `r` metros de su salida hasta
 * alinearse: la recta a su paso y la media vuelta al suyo. La misma cuenta que
 * `alRemontar`, sumada a pasos de cinco metros.
 */
export function tiempoDeRemonte(
  remonte: { readonly entra: number; readonly vira: number },
  eje: number,
  r: number,
): number {
  let t = 0;
  const PASO = 5;
  for (let m = Math.max(r, remonte.entra); m < eje; m += PASO) {
    const v = alRemontar(Math.min(m + PASO / 2, eje - 0.01), remonte, eje) ?? RUEDA_A;
    t += Math.min(PASO, eje - m) / Math.max(AL_ALINEARSE, v);
  }
  return t;
}

/**
 * **Lo que le queda de remonte al que sale**, s, a `r` metros de su salida:
 * con el trazado del remonte, a su paso; sin él, los metros que le quedan a
 * paso de calle, como antes. Cero si no remonta.
 */
function segundosDeRemonte(c: Caminos, r: number): number {
  const t = c.enTierra;
  if (!t?.remonta) return 0;
  if (t.remonte) return tiempoDeRemonte(t.remonte, t.eje, r);
  return Math.max(0, t.remonta - Math.max(0, r - c.espera)) / RUEDA_A;
}

/**
 * **Lo que le queda al que sale para entrar en la pista y alinearse**, s, a
 * `r` metros de su salida. Con el remonte trazado, de donde está hasta pisar
 * el eje a paso de calle: la media vuelta para alinearse ya va en el remonte,
 * a su paso (`tiempoDeRemonte`). Sin él, `ENTRAR_Y_ALINEARSE`, que es una
 * cuenta por arriba.
 *
 * Al que remonta se le sumaban los veinte segundos encima del remonte, que ya
 * acaba alineado: en El Hierro, de la doble raya al eje se contaban 91 s y se
 * rodaban 80, y de ellos 9 hasta pisar el eje, que es lo que da esta cuenta
 * (H125).
 */
function segundosDeEntrar(c: Caminos, r: number): number {
  const remonte = c.enTierra?.remonte;
  if (!remonte) return ENTRAR_Y_ALINEARSE;
  return Math.max(0, remonte.entra - Math.max(r, c.espera)) / RUEDA_A;
}

/**
 * **Lo que tarda en correr su carrera**, s: de alinearse a despegar. Ver
 * `enSuCarrera`.
 */
export function tiempoDeCarrera(tipo: TipoDeTrafico): number {
  const a = aceleracionDe(tipo);
  return (tipo.rota - AL_ALINEARSE) / a + ROTACION;
}

/**
 * **El cabeceo del que sale**, rad, a `desdeElEje` metros de donde se alinea:
 * plano hasta Vr, el morro arriba rotando hasta el de despegar, y en el aire
 * hasta el de su subida en unos segundos.
 *
 * Subía plano, como un ascensor: el avión dejaba el suelo con las ruedas a la
 * altura del morro y seguía así hasta perderse. Lo que se ve de una salida
 * desde el punto de espera es justo esto, el morro que sube antes que las
 * ruedas.
 */
export function cabeceoDe(tipo: TipoDeTrafico, desdeElEje: number): number {
  const hastaVr = hastaVrDe(tipo);
  if (desdeElEje <= hastaVr) return 0;
  const grados = Math.PI / 180;
  if (desdeElEje < tipo.carrera) {
    const f = (desdeElEje - hastaVr) / Math.max(1, tipo.carrera - hastaVr);
    return tipo.cabeceoAlDespegar * f * grados;
  }
  // Unos tres segundos de vuelo hasta el cabeceo de la subida.
  const f = Math.min(1, (desdeElEje - tipo.carrera) / (velocidadDeDespegue(tipo) * ROTACION));
  return (
    (tipo.cabeceoAlDespegar + (tipo.cabeceoSubiendo - tipo.cabeceoAlDespegar) * f) *
    grados
  );
}

/**
 * **Los puestos de los demás, con el tuyo**: el de quien juega es un puesto
 * ocupado más, con su semiala. Ver `TierraDelTrafico.tuPuesto`.
 */
function conTuPuesto(
  deOtros: PuestosDeOtros | undefined,
  tuyo: TierraDelTrafico["tuPuesto"],
  tipo: TipoDeTrafico,
): PuestosDeOtros | undefined {
  if (!tuyo) return deOtros;
  return {
    ...(deOtros ?? { semiala: tipo.envergadura / 2 }),
    ocupados: [...(deOtros?.ocupados ?? []), tuyo],
  };
}

/** Los caminos de este aeródromo, con los dos finales de una llegada. */
export function trazar(
  runway: Pista,
  cota: number,
  mano: Mano = "izquierda",
  escala = 1,
  /**
   * La altura del circuito, la que pide el terreno. Sin ella, la de
   * costumbre: ver `formaDelCircuito`. Los de la radio vuelan el mismo
   * circuito que se dibuja, también cuando sube por una ladera.
   */
  altura?: number,
  /**
   * Las calles del aeródromo y el tipo que las rueda. Sin ellas —un campo
   * inventado—, el que aterriza sale por el costado y el que despega espera
   * a un lado de la cabecera, que es lo único que se puede hacer sin calles.
   */
  tierra?: TierraDelTrafico | null,
  /**
   * Lo que sube al irse al aire, m/s. Sin calles no hay tipo que lo diga, y
   * va el de la avioneta. Ver `TipoDeTrafico.subeAlAire`.
   */
  subeAlAire = tierra?.tipo.subeAlAire ?? TIPOS.avioneta.subeAlAire,
  /** A qué altura se llega a la esquina de la base. Ver `FormaDelCircuito`. */
  enLaBase?: number,
): Caminos | null {
  const v = verticesDelCircuito(runway, cota, mano, escala, altura, enLaBase);
  const [umbral, arriba, lejos, esquina, entrada] = v;
  if (!umbral || !arriba || !lejos || !esquina || !entrada) return null;
  /*
   * El viento en cola, de la esquina de allá a la de la base, con el punto en
   * el que se empieza a bajar donde la altura es la publicada: el tráfico vuela
   * la misma línea que se dibuja. Ver `lineaDelCircuito`.
   */
  const cola: readonly Sitio[] = lineaDelCircuito(v, sendaDe(runway)).slice(2, -1);

  // Los dos ejes de la pista, sacados de los propios vértices. Con las cuentas
  // escritas otra vez aquí, el día que el circuito cambie de mano el tráfico
  // se quedaría volando por el lado de ayer.
  const haciaDelante = unitario(umbral, arriba);
  const haciaElLado = unitario(arriba, lejos);
  const en = (a: number, l: number, alto: number): Sitio => ({
    x: umbral.x + haciaDelante.x * a + haciaElLado.x * l,
    y: cota + alto,
    z: umbral.z + haciaDelante.z * a + haciaElLado.z * l,
  });

  const lejosDelCampo = en(-ANTES_DEL_UMBRAL, FUERA_DEL_ASFALTO * 8, EN_TIERRA);
  const espera = en(-ANTES_DEL_UMBRAL, FUERA_DEL_ASFALTO, EN_TIERRA);
  const enElEje = en(0, 0, EN_TIERRA);
  /*
   * **Y quien llega se posa pasado el umbral de aterrizaje**, no en la punta.
   * Con el umbral desplazado, el asfalto de antes es para rodar y despegar:
   * el que sale se alinea en la punta y usa la pista entera, y el que llega
   * cruza las flechas por el aire. Sin desplazado es la punta, como siempre.
   * Ver `umbral-desplazado.ts`.
   */
  const desplazado = desplazadoDe(runway);
  const aterriza = en(desplazado, 0, 0);
  const paraTocar = runway.length - desplazado;
  const toma = en(desplazado + paraTocar * 0.25, 0, EN_TIERRA);
  const salida = en(
    desplazado + paraTocar * 0.6,
    FUERA_DEL_ASFALTO,
    EN_TIERRA,
  );

  /*
   * **El que llega**: el tramo largo, la base, el final, la toma y la salida.
   * Es el circuito del juego con la carrera de frenado pegada al final.
   */
  let llegada = [...cola, entrada, aterriza, toma, salida];
  /*
   * **Y la altura de decisión, en su senda.** Es la de verdad, la de los
   * mínimos —ver `ALTURA_DE_DECISION`—, y cae en el tramo recto de la entrada
   * en final al umbral de aterrizar, así que los dos caminos son el mismo
   * hasta ahí y pasar de uno a otro antes no mueve el avión ni un metro.
   */
  const alEntrar = entrada.y - cota;
  const hastaDecidir =
    alEntrar > ALTURA_DE_DECISION ? 1 - ALTURA_DE_DECISION / alEntrar : 0;
  const decision: Sitio = {
    x: entrada.x + (aterriza.x - entrada.x) * hastaDecidir,
    y: entrada.y + (aterriza.y - entrada.y) * hastaDecidir,
    z: entrada.z + (aterriza.z - entrada.z) * hastaDecidir,
  };
  /*
   * **La velocidad crece con el circuito, no con el tramo.** El circuito de un
   * reactor es cuatro veces más grande porque el reactor vuela cuatro veces
   * más deprisa —ver `escalaDeCircuito`—, así que su tráfico también; y las
   * marcas se separan con él, que es lo que las mantiene a una llamada de
   * distancia en cualquier avión.
   */
  const vuela = VUELA_A * escala;
  /*
   * **Y al irse al aire, sube como sube su tipo**, no en una recta hasta el
   * final de la subida del circuito. Así era: de la altura de decisión a
   * `arriba`, siete kilómetros más allá, un cuatro por ciento —seiscientos
   * pies por minuto el reactor— que cruzaba el umbral a cien metros y el
   * final de la pista a doscientos. Visto desde el punto de espera de Los
   * Rodeos, eso no es una frustrada: «va en línea de pista, estabilizado,
   * pero sigue volando… no es una frustrada: es que el juego no supo hacerlo
   * aterrizar, sino que casi». Ahora sube a su ritmo de frustrada hasta la
   * altura del circuito y sigue nivelado. Ver `subidaHasta`.
   */
  const pendiente = pendienteDeFrustrada(subeAlAire, vuela);
  /*
   * **Hasta la altura del viento en cola**, si le da antes del giro: con la
   * altitud publicada, el final de la subida del dibujo va más bajo que ella
   * —ver `verticesDelCircuito`—, y la frustrada se nivelaba ahí para volver a
   * subir en el cruzado. Donde no se publica, las dos son la misma.
   */
  const arribaAlAire: Sitio = {
    ...arriba,
    y: Math.max(
      arriba.y,
      Math.min(
        lejos.y,
        decision.y + pendiente * Math.hypot(arriba.x - decision.x, arriba.z - decision.z),
      ),
    ),
  };
  /*
   * **Y acaba donde empieza la vuelta siguiente**, en `lejos`, que es el
   * primer punto de `llegada`: ahí se engancha otra vuelta al circuito, con
   * permiso o sin él. Acababa en la esquina de la base y se retiraba en el
   * aire; al cantar otra vez viento en cola reaparecía en su marca, y para
   * quien volaba ese mismo viento en cola eso era un avión viniendo de
   * frente por su línea. Ver `otraVuelta`.
   */
  const sinPermiso = [
    ...cola,
    entrada,
    decision,
    ...subidaHasta(decision, arribaAlAire, pendiente),
    lejos,
  ];
  const decide = largoDelCamino([...cola, entrada, decision]);
  const hastaElUmbral = largoDelCamino([...cola, entrada, aterriza]);
  /** **El que sale**: del aparcamiento a la espera, al eje, y arriba. */
  let salidaDelCampo = [lejosDelCampo, espera, enElEje, arriba];
  /**
   * **Y el que se va al aire**: pasa sobre la pista y vuelve al circuito. Acaba
   * en `lejos`, donde empieza la vuelta siguiente: ver `otraVuelta`.
   *
   * Empieza en la altura de decisión, que es donde se manda al aire a quien
   * todavía no se veía; empezaba en la punta de la pista y a ras de suelo, y
   * el que aparecía con su orden salía rodando del asfalto hacia arriba.
   */
  const alAire = [decision, ...subidaHasta(decision, arribaAlAire, pendiente), lejos];
  // La toma, de donde se cuenta hacia atrás: es el único punto del circuito
  // que está donde está y no admite discusión.
  let enLaToma = largoDelCamino([...cola, entrada, aterriza]);
  let fuera = largoDelCamino(llegada);
  let hastaLaEspera = largoDelCamino([lejosDelCampo, espera]);
  let hastaElEje = largoDelCamino([lejosDelCampo, espera, enElEje]);
  let enTierra: Caminos["enTierra"] = null;

  /*
   * **Y con calles, por las calles.** Ver `suelo-del-trafico.ts`: el que
   * aterriza toca donde toca su tipo, frena por el eje hasta la primera
   * salida que le queda por delante y rueda por ella hasta un puesto; el que
   * sale rueda de un puesto a una doble raya pintada, se alinea y corre lo que
   * corre su tipo antes de irse al aire.
   */
  if (tierra) {
    const t = tierra.tipo;
    const sobre = (p: EnElPlano): Sitio => ({
      x: p.x,
      y: tierra.alto(p.x, p.z) + EN_TIERRA,
      z: p.z,
    });
    const pasarela = pasarelaDelTrafico(t);
    const deOtros = conTuPuesto(tierra.deOtros, tierra.tuPuesto, t);
    // Con la rueda de morro en el punto del puesto, al llegar y al salir (#191). Ver `world/rueda-de-morro.ts`.
    const morro = MORRO_DEL_TRAFICO[t.id];
    const llega = tierra.suelo.llegada(t.toca + t.frena, tierra.evitar, tierra.ocupados, pasarela, deOtros, morro, t.envergadura, remolcadaDelTrafico(t));
    if (llega && llega.camino.length > 1) {
      const tomaDeVerdad = sobre(en(desplazado + t.toca, 0, 0));
      const rodando = llega.camino.map(sobre);
      /*
       * Si la única salida queda **por detrás** de donde ya rueda despacio
       * —una pista con la calle en la cabecera de aterrizar—, se hace lo que
       * se hace de verdad: seguir hasta cerca del final, dar la vuelta y
       * volver por la pista hasta la calle.
       */
      const hastaFrenar = desplazado + t.toca + t.frena;
      const vuelta =
        llega.boca + desplazado < hastaFrenar
          ? [sobre(en(Math.min(runway.length - 60, hastaFrenar), 0, 0))]
          : [];
      const hastaLaBoca = [
        ...cola,
        entrada,
        aterriza,
        tomaDeVerdad,
        ...vuelta,
      ];
      llegada = [...hastaLaBoca, ...rodando];
      enLaToma = largoDelCamino([...cola, entrada, aterriza, tomaDeVerdad]);
      const boca = largoDelCamino([...hastaLaBoca, rodando[0]!]);
      fuera = boca + llega.pista;
      const virajes = virajesCerrados(llegada, enLaToma, fuera);
      const conTractor = llega.conTractor;
      enTierra = {
        boca,
        eje: 0,
        despega: 0,
        tipo: t,
        virajes,
        ocupa: ocupaLaPista(t, boca, virajes, enLaToma, fuera),
        // A la GA 2, parando en la W (H162): sus metros, contados desde la boca como los del camino.
        ...(conTractor
          ? {
              alPuesto: {
                trayectoria: conTractor.empuje,
                parada: boca + conTractor.parada,
                enLaCalle: boca + conTractor.enLaCalle,
                hasta: largoDelCamino(llegada),
              },
            }
          : {}),
      };
    }
    const sale = tierra.suelo.salida(
      tierra.evitar,
      tierra.porDondeVas,
      pistaQuePideConSuMargen(t),
      pasarela,
      deOtros,
      morro,
      t.envergadura,
      remolcadaDelTrafico(t),
      potenciaDelTrafico(t),
    );
    if (sale && sale.camino.length > 1) {
      const rodando = sale.camino.map(sobre);
      const alineado = sale.camino[sale.camino.length - 1]!;
      const adelante = unitario(umbral, arriba);
      const despegue = sobre({
        x: alineado.x + adelante.x * t.carrera,
        z: alineado.z + adelante.z * t.carrera,
      });
      /*
       * Y se va: no se queda colgado en la esquina del circuito esperando a
       * que alguien lo vuelva a nombrar. Sigue subiendo en el rumbo de la
       * pista hasta perderse, y ahí se retira.
       *
       * **Y sube como su tipo**, no en una recta hasta la altura del
       * circuito: así el reactor salía a un ocho por ciento, la mitad de lo
       * que sube un A320 recién despegado. Nunca por debajo de lo de antes,
       * que es lo que pide el terreno: ver `pendienteDeSalida`.
       */
      const sube = pendienteDeSalida(t, vuela);
      const conSuSubida = (p: Sitio): Sitio => ({
        ...p,
        y: Math.max(
          p.y,
          despegue.y + sube * Math.hypot(p.x - despegue.x, p.z - despegue.z),
        ),
      });
      const lejisimos: Sitio = conSuSubida({
        x: arriba.x + adelante.x * 6000,
        y: arriba.y + 500,
        z: arriba.z + adelante.z * 6000,
      });
      const pasaArriba =
        (arriba.x - despegue.x) * adelante.x +
          (arriba.z - despegue.z) * adelante.z >
        300;
      salidaDelCampo = [
        ...rodando,
        despegue,
        ...(pasaArriba ? [conSuSubida(arriba)] : []),
        lejisimos,
      ];
      hastaLaEspera = sale.espera;
      hastaElEje = sale.eje;
      enTierra = {
        boca: enTierra?.boca ?? 0,
        virajes: enTierra?.virajes,
        ...(enTierra?.ocupa ? { ocupa: enTierra.ocupa } : {}),
        ...(enTierra?.alPuesto ? { alPuesto: enTierra.alPuesto } : {}),
        eje: sale.eje,
        despega: sale.eje + t.carrera,
        tipo: t,
        remonta: sale.remonta,
        remonte: sale.remonta > 0 ? (sale.remonte ?? null) : null,
        empuje: sale.empuje ?? null,
        ...(sale.comoAparca ? { comoAparca: true } : {}),
        ...(sale.porPotencia ? { porPotencia: true } : {}),
      };
    }
  }
  /*
   * **Y la entrada en final, que es donde se canta «en final».**
   *
   * La marca se contaba un hueco de radio —cincuenta segundos de vuelo—
   * hacia atrás desde la toma, y eso son dos mil metros por escala donde la
   * final del circuito mide mil ochocientos: el que decía «en final» estaba
   * todavía en la base, doscientos metros antes de girar — justo donde gira
   * a final quien vuela el circuito del juego. La radio lo daba por delante
   * de ti en final con el avión dibujado a tu lado o detrás. Ahora «en
   * final» se dice en final.
   */
  const enFinal = largoDelCamino([...cola, entrada]);
  /*
   * **Y el viento en cola, lo bastante antes para que «en final» no llegue
   * tarde nunca.** La frase de final espera a que el avión haya girado —ver
   * `todaviaNo`—, así que adelantarse no puede; lo que puede es llegar tarde,
   * con el avión ya por media senda, y si llega pasada la altura de decisión
   * no llega: el que va sin permiso se va al aire sin haberla dicho. Con el
   * viento en cola a lo más que tarda la radio en la llamada siguiente —la
   * espera más larga, y la respuesta de la torre si le autoriza entre
   * medias—, la frase siempre espera al avión y suena al girar.
   *
   * Y cae donde la dice un piloto de verdad: a la altura de la cabecera.
   */
  const deColaAFinal = vuela * (ESPERA_MAXIMA + RESPUESTA_MAXIMA);
  const volando = (metros: number): Marca => ({
    camino: llegada,
    metros: Math.max(0, metros),
    velocidad: vuela,
  });
  const rodando = (camino: Sitio[], metros: number, tope?: number): Marca => ({
    camino,
    metros,
    velocidad: RUEDA_A,
    tope,
  });

  const marcas: Record<string, Marca> = {
    // Rodando a la cabecera: llega al punto de espera justo al hablar.
    "otro.buenosDias": rodando(salidaDelCampo, 0, hastaLaEspera),
    "otro.rodando": rodando(salidaDelCampo, 0, hastaLaEspera),
    /*
     * Y el que la torre no deja salir: en su puesto, con el tope en el
     * puesto. Al soltarle, su «rodando» le pone el de la doble raya y rueda
     * desde donde está. Ver `RETENIDO` y `enSuPuesto`.
     */
    [RETENIDO]: rodando(salidaDelCampo, 0, 0),
    /*
     * Y el que sale remolcado hasta una calle, hasta donde le suelta el tractor (H157): un pelo pasado, como en
     * `empujar` (H161). Con el tope en el último punto del remolque, al soltarla miraba como el último trozo del camino
     * y no como el tractor la dejó: en el navegador, del 109 al 137 en el AG4 y del 96 al 79 en el AG7, de golpe.
     */
    ...(enTierra?.empuje?.trayectoria.haciaDelante
      ? { [REMOLCADO_HASTA_SU_CALLE]: rodando(salidaDelCampo, 0, enTierra.empuje.hasta + PASADO_EL_REMOLQUE) }
      : {}),
    // «Line up and wait»: se mete en la pista y ahí se queda.
    "torre.lineUpWait": rodando(salidaDelCampo, hastaLaEspera, hastaElEje),
    // Autorizado a despegar: desde el eje, y ya a velocidad de vuelo.
    "torre.clearedTakeoff": {
      camino: salidaDelCampo,
      metros: hastaElEje,
      velocidad: vuela,
    },
    // Las de quien llega: «en final» al entrar en ella, y el viento en cola
    // con tiempo para que esa frase no llegue tarde. Ver `deColaAFinal`.
    "otro.enCola": volando(enFinal - deColaAFinal),
    "otro.final": volando(enFinal),
    /*
     * Y «pista libre» se dice **fuera de la pista**, que es lo que quiere
     * decir. Se ponía en la toma y desde ahí rodaba minuto y medio por el
     * asfalto que acababa de dejar libre, y con la torre esperando a esa
     * frase para darle la pista a otro, se la daba con este encima. Ahora la
     * frase espera a que el avión dibujado haya salido —ver `sigueEnLaPista`—,
     * así que al que ya se ve no se le mueve; y al que no se veía se le pone
     * donde se dice: fuera, en el costado.
     *
     * La carrera de frenado **no es rodar**: se toca a velocidad de vuelo y
     * se sale por el costado mil metros después, a la mitad de lo que se
     * volaba. Ver `FRENANDO`.
     */
    "otro.pistaLibre": {
      camino: llegada,
      metros: fuera,
      velocidad: RUEDA_A,
    },
    /*
     * Y al aire otra vez. **Aquí el guion va por delante de la geometría**: la
     * frustrada canta viento en cola una sola llamada después, y en cuarenta
     * segundos nadie da media vuelta a un circuito. El avión sube, y a la
     * llamada siguiente reaparece en el viento en cola. Es el único sitio
     * donde se ve un tirón, y se prefiere a que la radio mienta.
     *
     * Este camino es el de quien **no estaba dibujado**. Al que ya se ve se
     * le manda al aire desde donde esté: ver `alAireDesde`.
     */
    "torre.goAround": { camino: alAire, metros: 0, velocidad: vuela, pendiente },
  };
  return {
    marcas,
    llegada,
    sinPermiso,
    decide,
    base: largoDelCamino(cola),
    haciaFuera: unitario(entrada, esquina),
    entra: enFinal,
    umbral: hastaElUmbral,
    toca: enLaToma,
    fuera,
    salida: salidaDelCampo,
    espera: hastaLaEspera,
    enTierra,
  };
}

/**
 * La orden de irse al aire, **desde donde está quien la recibe**.
 *
 * El camino de `torre.goAround` sale del umbral, y con el guion de la
 * frustrada eso era un tirón aceptado: la orden llega pocos segundos después
 * de cantar final, así que el avión ya estaba cerca. Desde que la torre manda
 * al aire al que tenía la pista en cuanto pasa a ser tuya —ver
 * `despejarLaPista` en `flight/radio.ts`—, la orden le puede llegar en
 * cualquier punto del circuito, y salía del umbral de tu pista, delante de ti,
 * un avión que un instante antes estaba en el viento en cola. Ahora sube de
 * donde está y sigue por el mismo camino hacia arriba.
 */
export function alAireDesde(marca: Marca, sitio: Sitio): Marca {
  /*
   * Los dos últimos puntos de la orden son `arriba` y `lejos`: se sube desde
   * aquí a su ritmo hasta la altura de `arriba` y se sigue igual que la
   * orden. Ver `subidaHasta`.
   */
  const arriba = marca.camino[marca.camino.length - 2];
  const lejos = marca.camino[marca.camino.length - 1];
  if (!arriba || !lejos || marca.pendiente === undefined)
    return { ...marca, camino: [sitio, ...marca.camino.slice(1)], metros: 0 };
  return {
    camino: [sitio, ...subidaHasta(sitio, arriba, marca.pendiente), lejos],
    metros: 0,
    velocidad: marca.velocidad,
    pendiente: marca.pendiente,
  };
}

/**
 * **La pendiente de una frustrada**, en tanto por uno: lo que sube su tipo
 * entre lo que vuela. Con un tope del quince por ciento, que es más de lo
 * que sube ninguno de estos aviones con el tren saliendo de su sitio.
 */
export function pendienteDeFrustrada(subeAlAire: number, vuela: number): number {
  return Math.min(0.15, subeAlAire / Math.max(1, vuela));
}

/**
 * **La pendiente de una salida**, en tanto por uno: lo que sube su tipo recién
 * despegado entre lo que vuela al subir, que es la velocidad de su circuito.
 */
export function pendienteDeSalida(
  tipo: Pick<TipoDeTrafico, "subeAlDespegar">,
  vuela: number,
): number {
  return tipo.subeAlDespegar / Math.max(1, vuela);
}

/**
 * **Lo que vuela quien se va al aire desde `desde` hasta `arriba`**: sube con
 * su `pendiente` hacia `arriba` hasta su altura y sigue nivelado. Si no le da
 * para llegar arriba antes de `arriba` —se fue al aire muy cerca de él—, va
 * derecho: sube lo que haga falta. Devuelve los puntos de después de `desde`.
 */
export function subidaHasta(desde: Sitio, arriba: Sitio, pendiente: number): Sitio[] {
  const dx = arriba.x - desde.x;
  const dz = arriba.z - desde.z;
  const d = Math.hypot(dx, dz);
  const sube = arriba.y - desde.y;
  if (sube <= 0 || d < 1 || pendiente <= 0) return [arriba];
  const hace = sube / pendiente;
  if (hace >= d) return [arriba];
  const f = hace / d;
  return [{ x: desde.x + dx * f, y: arriba.y, z: desde.z + dz * f }, arriba];
}

/** El unitario que va de un punto a otro, en el plano. */
function unitario(a: Sitio, b: Sitio): { x: number; z: number } {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const d = Math.hypot(dx, dz) || 1;
  return { x: dx / d, z: dz / d };
}

/**
 * Lo que tarda en irse un avión al que nadie nombra, s.
 *
 * **No es un número a ojo: cae entre dos de la frecuencia y por eso funciona.**
 * Estaba en doscientos y el banco contó cuatro aviones dibujados con dos en la
 * frecuencia. La cuenta es esta: cuando alguien termina su vuelo se va y pasan
 * `ESPERA_ENTRE_VUELOS` hasta que llega otro con otra matrícula, así que con un
 * plazo más largo que esa espera el que se fue **sigue dibujado cuando aparece
 * su relevo**, y se acumulan. Y con uno más corto que `ESPERA_MAXIMA` —el hueco
 * más largo que puede haber entre dos llamadas suyas— desaparecería a mitad de
 * su propio vuelo, que es peor.
 *
 * O sea que el plazo tiene que caer entre las dos, y aquí se pone en medio. Se
 * importan las dos y no se copian: son de la radio, y este módulo existe
 * justamente para no contradecirla. Ver `flight/radio.ts`.
 */
export const SE_VA_A_LOS = (ESPERA_MAXIMA + ESPERA_ENTRE_VUELOS) / 2;

/**
 * **Lo que aguanta quieto sobre la pista un avión que viene a aterrizar**, s.
 *
 * Es la red de «la roja eterna». La frase de «pista libre» espera a que el
 * avión dibujado haya salido de la pista —ver `todaviaNo`—, así que si ese
 * avión dejara de avanzar por lo que fuera, la pista quedaría ocupada para
 * siempre y quien espera en la roja no saldría nunca: «me tiene esperando por
 * ese avión un buen rato, ¿me dejará salir?». Una torre de verdad no deja a
 * nadie esperando indefinidamente: si el que ocupa la pista deja de moverse,
 * lo saca de ahí. Aquí se retira el dibujo, y con él la espera.
 *
 * Quince segundos: más que cualquier parada legítima —ninguna, en la carrera
 * y la salida— y mucho menos de lo que tarda un niño en pensar que el juego se
 * ha colgado.
 */
const QUIETO = 15;

/**
 * **Hasta dónde a cada lado del eje se está todavía sobre la pista**, m, para
 * el que ya despegó: la mitad de una pista ancha de sesenta y un margen.
 * Pasarlo es haber virado, que es una de las dos maneras de soltarla. Ver
 * `encimaDeLaPista`.
 */
const CORREDOR_DE_LA_PISTA = 60;

/**
 * **Hasta dónde mira por delante el tráfico que rueda**, m, para no echarse
 * encima de quien juega: lo que tarda en pararse a su paso de calle y un
 * margen. Ver `cedeA`.
 */
const MIRA_POR_DELANTE = 24;

/** Cada cuánto se mira su camino por delante, m. */
const PASO_DE_LA_MIRADA = 2;

/**
 * **Cada cuánto se reparten los tramos de frente**, s. Rodando a paso de
 * calle son dos metros entre una mirada y la siguiente, menos que lo que se
 * deja antes del tramo; y mirar cada fotograma los caminos enteros de todos
 * contra todos sería pagar por nada. Ver `repartirLosTramos`.
 */
const MIRA_LOS_TRAMOS = 0.25;

/**
 * **Lo que se queda antes del tramo quien espera fuera**, m, además de la
 * separación de ala, que ya está contada en dónde empieza el tramo. Ver
 * `tramoDeFrente` en `tramo-de-frente.ts`.
 */
const ANTES_DEL_TRAMO = PASO_DEL_TRAMO + 2;

/**
 * **Lo que el morro va más allá del ala**, m: de la punta del morro al centro,
 * menos la semiala. La separación con la que se espera fuera de tu tramo es
 * de ala —tu semiala, la del tráfico más grande y el margen: `separacionEnTierra`
 * en `plan-de-vuelo.ts`—, y vale de costado; pero quien espera mira hacia tu
 * calle, y lo primero que entra en ella es su morro. En el reactor, el JAZ 90
 * a una vez y tres décimas, la punta va 20,6 m por delante del centro con una
 * semiala de 17: en Los Rodeos, el que salía del 13 esperaba a que pasaras con
 * el centro a 40 m de tu raya y el morro hacia ella, a unos seis metros de tu
 * punta de ala, menos que el margen. En los demás tipos el morro no pasa del
 * ala, y no cambia nada.
 */
function asomaElMorro(tipo: TipoDeTrafico): number {
  const m = MORRO_DEL_TRAFICO[tipo.id];
  return Math.max(0, m.rueda + m.punta - tipo.envergadura / 2);
}

/**
 * Lo que se dejan entre puntas de ala dos del tráfico que se cruzan, m: el
 * de la clave C de la OACI, como `MARGEN_ENTRE_ALAS` en `plan-de-vuelo.ts`.
 */
const MARGEN_DE_ALA = 7.5;

/**
 * Con qué frena el tráfico al ceder, m/s²: una frenada de calle, sin clavarse.
 * A siete metros por segundo se para en dieciséis.
 */
const FRENA_AL_CEDER = 1.5;

/**
 * **Lo que espera el tráfico parado por ti antes de quitarse de en medio**, s.
 *
 * Detrás de ti en la doble raya espera lo que haga falta: es la fila, y tú
 * también esperas tu turno. Pero frente a frente en una calle, o con tu avión
 * aparcado en mitad de su camino, esperar es para siempre: los dos parados,
 * ninguno puede pasar. Una torre no deja eso así —al dibujado lo manda por
 * otro sitio— y aquí, como con `QUIETO`, se retira el dibujo y con él el
 * tapón. Medio minuto: mucho más que lo que tarda en pasar quien juega por
 * delante de un cruce, y menos que la paciencia de tu propia cola, que es
 * `PACIENCIA_EN_LA_COLA` en `plan-de-vuelo.ts`: cede primero el dibujo.
 */
const PACIENCIA_CON_QUIEN_JUEGA = 30;

/**
 * **Lo que aguanta parado uno que ya ha dejado la pista, por otro del
 * tráfico que no le deja llegar a su puesto**, s.
 *
 * El que llega aparca en los mismos puestos de los que sale el que se va, y
 * en la plataforma podían quedarse los dos mirándose: el que llega sin poder
 * acabar de aparcar porque el otro estaba al lado de su camino, y el otro sin
 * poder salir porque el que llegaba estaba al lado del suyo. Se medía en
 * Concepción, con la torre reteniendo al que salía mientras el otro
 * aterrizaba. Lo de verdad es que el que llega aparca donde le dicen y se
 * apaga; aquí, como con `QUIETO`, se le da por aparcado y se retira el
 * dibujo. Un minuto: más que lo que tarda en pasar uno junto a otro.
 */
const ATASCO_ENTRE_ELLOS = 60;

/**
 * **A cuánto recula el que se aparta de tu calle**, m/s: el paso de un
 * tractor empujando un avión hacia atrás. Ver `recula`.
 */
const RECULA_A = 1.5;

/**
 * **Lo que pide de calle cada tipo para dar la vuelta en ella**, m: el ancho
 * de una media vuelta con lo menos que gira, sacado de su manual, y con su
 * margen. `null` si no tenemos la cifra de su manual: entonces se le empuja,
 * como antes. Ver `cabeGirando`.
 *
 * - **La avioneta**, la clase del C172S: «minimum turning radius (pivot point
 *   to outboard wing tip) is 27'-5 1/2"» (Cessna, *Pilot's Operating
 *   Handbook* del 172S, figura 1-1, nota 5), girando sobre una rueda del tren
 *   principal con el freno de ese lado. Son 8,37 m hasta la punta del ala de
 *   fuera, y dos veces eso, 16,7 m, es la vuelta entera con las alas por
 *   encima de la calle. Sus ruedas van entonces mucho más adentro que el metro
 *   y medio de borde que pide el Anexo 14 para su tren.
 * - **El turbohélice**, la clase del ATR 72: con la rueda de morro a sesenta
 *   grados, lo más que gira, la rueda de fuera del tren principal pasa a
 *   8,26 m del centro del giro y la de morro a 12,43 (ATR 72, FCOM 4.2, que
 *   recoge la AAIU irlandesa en su informe del EI-RED en Galway, 15-12-2004,
 *   apartado 1.5.2 y tabla 1). Son 20,69 m de ruedas, y el Anexo 14 de la
 *   OACI (9.ª edición, 3.3.6) pide 1,5 m de cada rueda al borde para un tren
 *   de menos de 4,5 m de ancho, que es el suyo (4,1 m): 23,7 m.
 * - **El bimotor**, la clase del Baron 58: «radius for wing tip, 31 feet 6
 *   inches», con freno parcial y potencia diferencial (Beechcraft, *Pilot's
 *   Operating Handbook* del Baron 58, sección I, «Ground turning clearance»,
 *   pág. 1-8 en el de la serie TH-773 y siguientes). Son 9,60 m, y con el
 *   mismo criterio que la avioneta, 19,2 m. Las ruedas van muy por dentro: la
 *   de fuera del tren principal, a 5,33 m del centro del giro.
 * - **El reactor**, la clase del A320: «minimum pavement width for 180°
 *   turn», 22,3 m, con la rueda de morro a 75° y pivotando sobre un tren con
 *   freno y empuje asimétrico (Airbus, *A320 Aircraft Characteristics –
 *   Airport and Maintenance Planning*, rev. 46, figura 4-3-0-991-003). Es lo
 *   que barren las ruedas, como los 20,69 m del ATR, y su tren mide 8,95 m por
 *   fuera con 12,64 m de batalla (figura 2-2-0-991-004): el Anexo 14 le pide
 *   3 m de cada rueda al borde. 28,3 m, más que ninguna calle de los datos.
 */
const MEDIA_VUELTA_EN_LA_CALLE: Readonly<Record<TipoDeTrafico["id"], number | null>> = {
  avioneta: 16.7,
  bimotor: 19.2,
  turbohelice: 23.7,
  reactor: 28.3,
};

/**
 * **Lo que gira el que da la vuelta en la calle**, rad/s: quince grados por
 * segundo, la media vuelta en doce. Es un giro de rodaje despacio, con la
 * punta del ala de fuera de la avioneta a algo más de dos metros por segundo.
 */
const GIRA_A = (15 * Math.PI) / 180;

/**
 * **A cuánto rueda de vuelta el que se aparta dando la vuelta**, m/s: unos
 * diez nudos, el rodaje de una avioneta por una calle con otro de frente.
 */
const RUEDA_DE_VUELTA = 5;

/**
 * **Lo más que recula**, m de su camino: más que eso no es apartarse, es
 * volver por donde vino, y entonces espera donde está. Ver `reculaHasta`.
 */
const RECULA_LO_MAS = 250;

/**
 * **Lo más que espera fuera de tu raya el que reculó**, s: la red, por si
 * no pasas nunca. Ver `recula`.
 */
const ESPERA_RECULADO = 240;

/**
 * Cómo se olvida a quien espera parado en una marca con tope —en el punto de
 * espera o alineado—: mucho más despacio que a los demás, porque está
 * esperando una orden que llegará. Pero se olvida: sin esto, uno cuyo vuelo se
 * acabara en la frecuencia sin la orden se quedaría en la calle para siempre.
 */
const OLVIDO_ESPERANDO = 0.25;

/**
 * **Lo que pasa, como poco, entre dos llegadas**, s: de que una cruza el
 * umbral a que cruza la siguiente.
 *
 * Dos minutos. Se veía en la carta: dos o tres aviones entrando a la vez en
 * la pista, uno encima del otro en la misma final, cuando lo que se ve en un
 * aeropuerto de verdad es una fila con hueco entre aterrizaje y aterrizaje.
 * En la aproximación radar el mínimo son tres millas y en la práctica se
 * dejan de cuatro a seis, que a lo que se vuela una final son un par de
 * minutos. Medido antes del arreglo, en Tenerife Sur con reactores y
 * turbohélices: dos llegadas en la misma final a menos de tres millas en 69
 * de cada 100 horas de frecuencia, y a trescientos metros la una de la otra
 * la peor.
 *
 * Y es lo que hace que la pista sea de uno por vez sin que nadie se vaya al
 * aire: cualquiera de los tipos del tráfico la deja libre mucho antes.
 */
export const SEPARACION_ENTRE_LLEGADAS = 120;

/** Tres millas náuticas, m: el mínimo de separación radar en aproximación. */
export const TRES_MILLAS = 3 * 1852;

/**
 * **Hasta dónde puede llegar tu permiso para aterrizar**, m del umbral: dos
 * millas. «Clearance to land … should normally be passed to the aircraft
 * before it reaches a distance of 4 km (2 NM) from touchdown» (OACI, Doc
 * 4444, 16.ª ed., 8.9.6.1.7). Ver `antesDeTuPermiso`.
 */
export const PERMISO_ANTES_DE = 2 * 1852;

/**
 * **Lo que puede tardar en empezar a sonar tu permiso** desde que la torre lo
 * da, s: la frase que esté sonando, que puede ser la fraseología de otro con
 * su viento, y el silencio de después. Ver `audio/boca.ts`.
 */
const LO_QUE_TARDA_TU_PERMISO = 10;

/**
 * **Cuántos segundos antes del umbral tiene que estar libre la pista para
 * que tu permiso suene a tiempo**, viniendo a `velocidad`: las dos millas y
 * lo que tarda en empezar a sonar. La torre no autoriza con otro encima —ver
 * `paso` en `flight/turno-de-pista.ts`—, así que el que sale tiene que haberse
 * ido antes de eso, no solo antes de que cruces el umbral.
 */
export function antesDeTuPermiso(velocidad = VUELA_A): number {
  return PERMISO_ANTES_DE / Math.max(15, velocidad) + LO_QUE_TARDA_TU_PERMISO;
}

/**
 * **Lo que vuela quien llega de la altura de decisión al umbral**, s, a
 * `velocidad` por una senda de `senda` radianes: sesenta metros sobre la de
 * tres grados son 1.145 m, 34,7 s a los 33 m/s del JAZ 20 y 18,9 a los 60,5
 * del JAZ 90.
 *
 * Es lo que tiene que cubrir el margen de la vuelta de espera: con otro en la
 * pista la torre no autoriza, y el permiso tiene que haber llegado en la
 * decisión (H96). Eran treinta segundos para todos, y una torre de verdad
 * separa por lo que tarda quien llega: al reactor le sobraban once, y en El
 * Hierro se le pedían vueltas que sin darlas no llevaban a nada; al JAZ 20 le
 * podían faltar cinco (H127). Ver `loQueTardaEnIrse`.
 */
export function deLaDecisionAlUmbral(velocidad: number, senda: number): number {
  return ALTURA_DE_DECISION / Math.tan(senda) / Math.max(15, velocidad);
}

/**
 * **La separación que le toca a quien viene detrás**, s: los dos minutos, y
 * nunca menos que lo que tarda en volar tres millas.
 *
 * La avioneta del circuito vuela a cuarenta metros por segundo, y en dos
 * minutos se hace dos millas y media: a esa velocidad, lo que manda son las
 * tres millas.
 */
export function separacionPara(velocidad: number): number {
  return Math.max(SEPARACION_ENTRE_LLEGADAS, TRES_MILLAS / Math.max(1, velocidad));
}

/** Uno de la fila de llegadas: ver `laFila` en `crearTrafico`. */
interface EnLaFila {
  hora: number;
  velocidad: number;
  sale: boolean;
  prioridad?: boolean;
  /** Lo que tiene la pista ocupada al aterrizar, si se sabe. Ver `ocupaLaPista`. */
  ocupa?: number;
  /** Si sale, lo que le falta para estar en el aire, s. Ver `TuSalida`. */
  enElAire?: number;
  /** Y para haber pasado el final de la pista, s. Ver `pasasElFinal`. */
  pasaElFinal?: number;
  /**
   * Si es la salida a la que los que llegan ceden el turno: nadie que no haya
   * girado ya a la base se le mete delante. Ver `suTurnoDeSalir`.
   */
  cedido?: boolean;
  /**
   * **Lo que vuela de su decisión al umbral**, s: lo que tiene que haber dejado
   * libre la pista antes el que aterriza delante de él. Ver `detrasDe`.
   */
  decide?: number;
  /**
   * **Si es quien juega sin estar todavía en la fila**: la torre ya le ve llegar
   * (`QuienJuega.llegada`), y delante de él solo se mete quien deja la pista
   * antes de su decisión. Ver `retrasoPara`.
   */
  soloSiCabe?: boolean;
}

/** Lo que se sabe de uno que llega para ponerlo en la fila, s. Ver `retrasoPara`. */
interface LoQueTarda {
  /** Lo que vuela desde la decisión hasta tocar. */
  readonly trasDecidir: number;
  /** Y desde el umbral. */
  readonly trasElUmbral: number;
  /** Lo que tiene la pista ocupada. Ver `ocupaLaPista`. */
  readonly ocupa: number;
}

/**
 * **Lo que se deja detrás de una llegada** a quien viene a `velocidad` y
 * vuela `decide` segundos de su decisión al umbral, s: la separación de
 * siempre o, si la de delante tiene la pista ocupada más rato, lo que tarda
 * en dejarla libre y lo que vuela el de detrás de su decisión al umbral. Ver
 * `ocupaLaPista`.
 *
 * Con lo que tarda en dejarla y nada más, el de detrás cruzaba el umbral con
 * la pista ya libre, pero su permiso no podía llegar hasta entonces, y tiene
 * que llegar en la decisión (H96): «a landing aircraft will not normally be
 * permitted to cross the runway threshold on its final approach until […]
 * all preceding landing aircraft are clear of the runway-in-use» (OACI, Doc
 * 4444, 7.10.1.2), y el permiso se da con seguridad razonable de que eso será
 * así (7.10.2). Lo mismo que se le deja al que sale delante de ti con el
 * margen de la vuelta (H127), y por lo mismo (H134).
 */
export function detrasDe(b: { readonly ocupa?: number }, velocidad: number, decide = 0): number {
  return Math.max(separacionPara(velocidad), (b.ocupa ?? 0) + decide);
}

/** **Lo que vuela de su decisión al umbral** el tráfico que llega por `c` a `velocidad`, s. */
function decideAlUmbral(c: Pick<Caminos, "decide" | "umbral">, velocidad: number): number {
  return Math.max(0, c.umbral - c.decide) / Math.max(1, velocidad);
}

/**
 * **Lo que se deja de más al decidir en la esquina**, s.
 *
 * Quien juega no vuela a velocidad fija como el tráfico: si en la esquina el
 * hueco salía justo, un poco más despacio en su final lo dejaba por debajo y
 * el de detrás tenía que irse al aire. Con quince segundos de colchón eso no
 * pasa por ir un poco lento.
 */
const COLCHON = 15;

/**
 * **El alabeo de la vuelta de espera**, rad: treinta grados, el viraje medio.
 *
 * Una órbita en el circuito es «a 360-degree medium level turn, outside the
 * circuit pattern, which positions the aeroplane back into the downwind leg, at
 * about the same place, approximately one minute later» (CAA de Nueva Zelanda,
 * *Flight Instructor Guide*, «Circuit considerations»). A tres grados por
 * segundo, que es a lo que se vira en una espera instrumental, la avioneta
 * tardaba dos minutos y abría kilómetro y medio: de su viento en cola al de un
 * reactor, que pasa por ahí a su misma altura (H93). Así abre quinientos
 * sesenta metros y vuelve en tres cuartos de minuto.
 */
export const ALABEO_DE_LA_VUELTA = Math.PI / 6;

/**
 * **Los alabeos con los que se puede dar**, rad, de más a menos: si la vuelta
 * de siempre le deja cerca de ti, una más amplia acaba más tarde, y es lo que
 * hace falta cuando los dos pasáis por el mismo sitio. Ver `vueltaSegura`.
 */
const ALABEOS_DE_LA_VUELTA = [ALABEO_DE_LA_VUELTA, (25 * Math.PI) / 180, (20 * Math.PI) / 180];

/** Lo menos que deja entre la vuelta hacia dentro y la final, m. */
const APARTADA_DE_LA_FINAL = 300;

/**
 * **Lo que se quiere entre la vuelta de espera y tú**, m: el doble de los
 * trescientos que ya son pasar cerca, porque lo que se mira es por dónde
 * sigues y nadie vuela la línea clavada. Ver `vueltaSegura`.
 */
const APARTADO_DE_TI = 600;

/**
 * Y entre ella y los demás del tráfico, m: de esos sí se sabe por dónde van.
 */
const APARTADO_DE_LOS_DEMAS = 300;

/** Con esta altura entre los dos, m, ya no hay nada que apartar: quinientos pies. */
const APARTADOS_EN_ALTURA = 150;

/**
 * **A qué se cuenta que sigues**, en tanto por uno de lo que vuelas ahora: el
 * viento en cola se acaba frenando, y la esquina de la base cae cinco o diez
 * segundos más tarde de lo que sale a la velocidad de ahora.
 */
const FRENAS_EN_EL_CIRCUITO = [1, 0.85];

/** Dónde va a estar alguien dentro de tantos segundos, y a cuánto de él no se pasa. */
interface VaAEstar {
  readonly apartado: number;
  readonly en: (dentroDe: number) => Sitio | null;
}

/** Desde qué altura sobre la pista se cuenta que uno del tráfico vuela, m. */
const EN_EL_AIRE = 30;

/** Cada cuánto se mira dónde vais a estar los dos, s. */
const MIRA_LA_VUELTA = 2;

/** Cuántas vueltas seguidas se miran, si le hacen falta varias: más allá no se sabe nada. */
const VUELTAS_QUE_SE_MIRAN = 4;

/** Y cuánto más allá de la vuelta, s: ya de camino a la base. */
const TRAS_LA_VUELTA = 20;

/**
 * **Lo que se tarda de la altura del umbral a la esquina de la base**, s: lo
 * mismo en todos los tipos, que el circuito se mide en tiempo. Es desde donde
 * se puede dar la vuelta de espera, el final del viento en cola.
 */
const DESDE_EL_UMBRAL = BASE_A_FINAL / VUELA_A;

/**
 * **Lo que se deja por encima del relieve dando la vuelta**, m. La esquina
 * del circuito ya va a su altura, pero el tres sesenta se abre hacia fuera y
 * ahí puede subir la ladera: se sube lo que haga falta, en medio de la
 * vuelta, y se baja otra vez a la esquina.
 */
const SOBRE_EL_RELIEVE = 250;

/**
 * **Lo que tarda el que sale en dejar la pista**, s, además de su carrera: lo
 * que rueda desde la doble raya hasta alinearse. Ver `enLaPistaDesde`. Al que
 * remonta se le cuenta lo suyo, que se sabe: ver `segundosDeEntrar`.
 */
const ENTRAR_Y_ALINEARSE = 20;

/**
 * **Lo que se deja de más entre tu despegue y el que llega a la decisión**, s.
 * Lo que tardas en entrar, alinearte y correr se sabe por encima; con cinco
 * segundos no llega a la decisión contigo rotando. Ver `estorbanTuSalida`.
 */
const MARGEN_AL_SALIR = 5;

/**
 * **Cuánto se mira de una salida después de irse al aire**, s: hasta el giro y
 * lo que se tarda en llegar al viento en cola.
 */
const TRAS_IRSE_AL_AIRE = 90;

/**
 * **Y de la tuya, hasta bien entrado tu viento en cola**, s: el que se fue al
 * aire delante de ti da la vuelta por el suyo, que va al lado del tuyo.
 */
const TRAS_IRTE_AL_AIRE = 180;

/**
 * **Lo que se quiere entre tu salida y quien vuela por delante de ella**, m:
 * medio más que los trescientos que ya son pasar cerca. Con
 * `APARTADOS_EN_ALTURA` entre los dos no cuenta.
 */
const APARTADO_AL_SALIR = 450;

/**
 * **Lo que se aparta al lado muerto quien se va al aire con otro despegando**,
 * m del eje, y en cuánto recorrido: un viraje suave, para pasar por el costado
 * con el que sale a la vista. Ver `alAirePorElLado`.
 */
const AL_LADO_MUERTO = 600;
const EN_APARTARSE = 2000;

/** Hasta cuánto más allá de su giro sigue derecho si al girar te encontraría, m. */
const SIGUE_POR_EL_LADO = 6000;

/** Lo que libra del suelo el que se aparta, m: si no lo libra, va por el otro lado o por el eje. */
const SOBRE_EL_SUELO_AL_APARTARSE = 100;

/**
 * **Lo más que se le retiene la salida a uno por quien va delante subiendo**,
 * s. En un minuto ha girado o se ha ido; si das vueltas al final de la pista,
 * sale igual. Ver `seEchariaEncima`.
 */
const RETENIDO_POR_DELANTE = 150;

/**
 * **Y cuánto de más o de menos puede tardar en irse**, s: entra a paso de calle,
 * y diez segundos después de lo contado, o cinco antes, va por debajo de quien se
 * contaba por delante o por detrás. Se miran las tres. Ver `seEchariaEncima`.
 */
const TARDA_EN_IRSE = [-5, 0, 10];

/** Lo que tarda en alinearse y empezar a correr, además de llegar al eje, s. */
const EMPIEZA_A_CORRER = 8;

/**
 * Lo que se quiere de altura entre quien gira y quien pasa por donde gira, m:
 * los quinientos pies y lo que se sube entre mirada y mirada.
 */
const APARTADOS_AL_GIRAR = APARTADOS_EN_ALTURA + 30;

/**
 * **Lo más que los que llegan esperan por ti**, s: cinco minutos desde que te
 * paras en la doble raya, y otros tantos desde que te dan la pista. Pasados,
 * giran como antes, y el que llegue a la decisión contigo en ella se va al
 * aire por el lado. Ver `tuQueEsperas` y `laFila`.
 */
const ESPERAN_POR_TI = 300;

/**
 * **Lo más que los que llegan le ceden el turno a una salida por ti**, s
 * (H102). Ver `suTurnoDeSalir`.
 *
 * En Encarnación, remontar la pista desde la única calle lleva de 310 a 342 s,
 * y esperar antes a que aterrice el que ya bajaba por la base, uno o dos
 * minutos más. Diez minutos le dan para las dos cosas y para la estela de la
 * salida de delante; pasados, los que llegan giran como siempre, que una
 * cesión sin fin es un circuito parado.
 */
export const CEDEN_COMO_MUCHO = 600;

/**
 * **Con cuánto tiene que estar libre la pista antes de que cruces el umbral**, s,
 * para que puedas seguir con ella ocupada. Es lo que hace falta para oír que hay
 * que irse y hacerlo sin cruzarlo: a cinco segundos, o está libre o te vas. Ver
 * `quedaLibreATiempo` en `flight/turno-de-pista.ts`.
 */
export const LIBRE_ANTES_DEL_UMBRAL = 5;

/** Y el tráfico, que no tarda en decidir, s. Ver `sigueHastaElUmbral`. */
export const LIBRE_ANTES_EL_TRAFICO = 3;

/**
 * **Lo más que se espera por quien sube por encima de la pista**, s: en lo más
 * largo, cuatro kilómetros a cuarenta metros por segundo, son cien. Es la red de
 * quien se queda encima de ella. Ver `subesPorLaPista`.
 */
const SUBES_COMO_MUCHO = 120;

/** Cada cuántos metros se cuenta lo que le falta a uno para dejar la pista. */
const CADA_AL_DEJARLA = 25;

/** Y con lo que se deja de contar, s: en la final no le importa a nadie más. */
const NO_SE_CUENTA_MAS = 240;

/** Cómo se nombra a quien juega donde se espera una matrícula. */
export const TU = "quien-juega";

/**
 * **Lo que se deja de margen al dejar rodar a uno que sale por delante de
 * quien llega**, s: si con esto todavía no se ha ido cuando el otro cruza el
 * umbral, no se le deja rodar. Ver `tiempoParaIrse`.
 *
 * La cuenta de la vuelta ya no lo usa: ésa se queda con lo que vuela quien
 * llega de la decisión al umbral (`deLaDecisionAlUmbral`, H127). Dejar rodar
 * se decide antes, con la cuenta por arriba (H125).
 */
const MARGEN_PARA_IRSE = 30;

/**
 * Cada cuántos metros se mira la salida de la pista de uno que aterriza al
 * buscar dobles rayas en ella: menos que lo que se pasa al lado, y sin mirar
 * cada fotograma cientos de puntos por nada. Ver `quienDejaLaPistaPorSuRaya`.
 */
const CADA_EN_LA_SALIDA = 8;

/**
 * **Quién juega, visto desde el tráfico**: si viene a aterrizar en esta pista
 * y cuándo llega, y si está encima de ella. Lo pone el juego; sin él, el
 * tráfico se turna solo entre los suyos. Ver `quienJuega` en
 * `OpcionesDelTrafico`.
 */
export interface QuienJuega {
  /** Segundos que le faltan para el umbral de aterrizar, si vuela la final. */
  readonly alUmbral: number | null;
  /** Si está en la pista: alineado, corriendo, o sin haberla dejado. */
  readonly enLaPista: boolean;
  /** A cuánto se acerca, m/s. Es lo que decide su separación. */
  readonly velocidad?: number;
  /**
   * **Y a cuánto cruzará el umbral**, m/s: su Vref de ahora. No es lo que
   * lleva en el viento en cola, sino lo que volará de la decisión al umbral,
   * que es lo que cuenta la torre antes de pedirle una vuelta por uno que sale
   * (`deLaDecisionAlUmbral`). Sin esto, `velocidad`.
   */
  readonly aproxima?: number;
  /**
   * **Y cuánto le falta para el umbral como lo ve la torre**, s: también en
   * el circuito —el viento en cola, la base—, no solo en la final. La torre
   * te tiene en la secuencia desde que vienes, y con eso no deja rodar hacia
   * tu salida a quien no se iría antes, ni aterrizar delante de ti a quien no
   * dejaría la pista antes de tu decisión (H134). Sin esto, `alUmbral`. Ver
   * `quienDejaLaPistaPorSuRaya`, `tuLlegasSinFila` y `flight/salida-tapada.ts`.
   */
  readonly llegada?: number | null;
  /**
   * **Y cuánto le falta volando lo que le queda de su circuito**, s, si lo
   * vuela y todavía no está en la final: el viento en cola o la base. Con
   * esto entra en la fila de llegadas desde el circuito y no al coger la
   * final, que en un reactor es a dos millas largas del umbral. Ver
   * `laFila`.
   */
  readonly porElCircuito?: number | null;
  /**
   * **Y cuánto le falta si viene por la ruta del plan**, s, bajando hacia
   * este campo y sin volar todavía su final: lo que sabe quien contesta desde
   * su primera llamada, la hora prevista. Llegando por la ruta no hay circuito
   * en el que verle, y la final del plan empieza a diez kilómetros: con eso
   * solo, al que espera en su doble raya se le daba la pista para remontarla
   * tres minutos sin saber que llegabas en dos. No te pone en la fila de
   * llegadas —eso es la final—: solo hace que no se le dé la pista a quien no
   * se habría ido antes, y que no aterrice delante de ti quien no la dejaría
   * libre antes de tu decisión (H134). Ver `llegaAntesDeQueSalga` y
   * `tuLlegasSinFila`.
   */
  readonly deRuta?: number | null;
  /**
   * **Si tiene prioridad**: un MAYDAY o un «minimum fuel» puestos. Entonces
   * los que giran a la base le dejan más hueco por delante del de siempre, y
   * si no les cabe, esperan en la esquina. Ver `PRIORIDAD` y
   * `prioridad-en-la-fila.test.ts`.
   */
  readonly prioridad?: boolean;
  /**
   * **Si se ha quedado sin radio** (H100): con el 7600 marcado, la torre le
   * habla con la lámpara y nada más, y no le puede pedir una vuelta. Volando
   * cerca de su campo cuenta como quien viene a aterrizar ya —«it shall be
   * permitted to land if its actions indicate that it so desires», OACI, Doc
   * 4444, 7.7.3.1—, y a la calle por la que dejará la pista no se deja rodar a
   * nadie mientras tanto, le dé tiempo o no. Ver `quienDejaLaPistaPorSuRaya`.
   */
  readonly sinRadio?: boolean;
  /**
   * **Y por dónde sigue en el aire**, si vuela cerca de aquí: de donde está
   * hasta el umbral, por su circuito, o por derecho si no lo vuela. Se pide
   * solo cuando hace falta. Es lo que mira la torre antes de mandar a otro a
   * dar una vuelta de espera por donde vas a pasar tú: ver `vueltaSegura`.
   */
  readonly porDondeVuela?: (() => readonly Sitio[] | null) | null;
  /**
   * **Y si va a salir**, cuándo estaría en el aire y cómo sube: esperando en
   * la doble raya, o ya con la pista. Es lo que mira la torre antes de darle la
   * verde con alguien en la base, y lo que se le deja al que viene detrás. Ver
   * `estorbanTuSalida` y `laFila`.
   */
  readonly sale?: TuSalida | null;
  /**
   * **Y dónde está en el suelo**, si está en él: el tráfico que rueda le ve
   * como a un avión más de las calles. Ver `cedeA`.
   */
  readonly enTierra?: EnTierra | null;
  /**
   * **Y por dónde va a dejar la pista**, si viene a aterrizar aquí o acaba de
   * hacerlo y todavía rueda hacia su puesto. `porDonde` es su raya por
   * delante, si ya la tiene; volando todavía no hay raya, y su salida se
   * busca como la de cualquiera que aterriza, frenando en `frenaEn` metros
   * desde el umbral. `null` si no aterriza. Ver `quienDejaLaPistaPorSuRaya`.
   */
  readonly saleDeLaPista?: {
    readonly porDonde: readonly EnElPlano[];
    readonly frenaEn: number;
  } | null;
}

/** Quien juega, saliendo: lo que le falta para estar en el aire y cómo sube. */
export interface TuSalida {
  /**
   * Segundos hasta tener las ruedas en el aire, contados desde ahora: lo que
   * le queda si la pista ya es suya, y lo que tardaría si se la dieran ya.
   */
  readonly enElAire: number;
  /** Si la torre ya le ha dado la pista: con la verde, entrando, alineado o corriendo. */
  readonly conLaPista: boolean;
  /** Lo que corre, m desde la punta de la pista. */
  readonly carrera: number;
  /** A lo que sube, m/s: la marcha y el ascenso. */
  readonly velocidad: number;
  readonly sube: number;
}

/**
 * **Lo que tiene que haber pasado por delante de ti el que aterriza**, m a lo
 * largo de la pista, para que se le cuente pasado (H115): su largo y algo más,
 * que la condicional es «detrás» de él entero, cola incluida. El reactor más
 * largo del tráfico mide unos cuarenta metros. Ver `pasoPorDelante`.
 */
export const PASADO_POR_DELANTE = 60;

/** Quien no deja darte la pista todavía. Ver `estorbanTuSalida`. */
export interface QuienEstorbaTuSalida {
  readonly matricula: string;
  /** Si viene a aterrizar, o vuelve a hacerlo porque se fue al aire; si no, acaba de salir. */
  readonly llega: boolean;
}

/**
 * **Uno que tiene su doble raya en tu salida de la pista**, con sus cuentas.
 * Ver `Trafico.tapanTuSalida`.
 */
export interface QuienTapaTuSalida {
  readonly matricula: string;
  /**
   * Lo que tarda en irse si se le da la pista ahora, s: hasta su doble raya,
   * lo que remonte, entrar, alinearse, correr y pasar el final de la pista,
   * con el margen de lo que vuelas tú de la decisión al umbral
   * (`deLaDecisionAlUmbral`). El mismo que mira `enTuSalida`.
   */
  readonly leHace: number;
  /**
   * Y lo que tiene que esperar antes a que la pista quede libre de los demás,
   * s: uno que aterriza con permiso, uno que corre su despegue, y la estela
   * de la salida de delante. Cero con la pista libre. Ver `pistaLibreEn`.
   */
  readonly espera: number;
  /**
   * Lo que le queda para llegar a su doble raya, s, que va dentro de
   * `leHace` y pasa mientras espera. Sin esto, cero. Ver `leDaTiempo`.
   */
  readonly hastaLaRaya?: number;
  /**
   * **Si ya está en la pista**, pasada su doble raya: entonces la ocupa de
   * verdad, y no solo si se le da. Ver `remedioParaTuSalida` en
   * `flight/salida-tapada.ts`.
   */
  readonly enLaPista: boolean;
  /**
   * **Y si puedes dejar la pista sin pasar por su doble raya**, por otra
   * salida. Ver `otraSalidaSin`.
   */
  readonly teDejaOtra: boolean;
}

/** Quien juega, rodando o parado en el suelo, visto desde el tráfico. */
export interface EnTierra {
  readonly x: number;
  readonly z: number;
  /**
   * Lo que tienen que separarse los ejes de los dos aviones, m: su semiala, la
   * del mayor del tráfico y el margen de ala. La misma que usa su raya para
   * rodear a un parado: ver `separacionEnTierra` en `plan-de-vuelo.ts`.
   */
  readonly separacion: number;
  /** Y tu semiala, m: parado, lo que se deja es lo de un puesto, con las alas de los dos de verdad. Ver `cedeA`. */
  readonly semiala?: number;
  /**
   * Por dónde va a pasar en los próximos segundos: su raya por delante, o
   * hacia donde apunta el morro si va fuera de ella. Es lo que hace que el
   * tráfico ceda en un cruce **antes** de que llegues, y no al verte encima.
   */
  readonly porDondeVa: readonly EnElPlano[];
  /**
   * Si espera en su doble raya, con la roja, a que le den la pista: ahí no se
   * puede mover, y detrás de quien espera turno se espera lo que haga falta.
   * Con la verde ya se mueve, y quien le tapa el paso tiene que quitarse. Ver
   * `PACIENCIA_CON_QUIEN_JUEGA`.
   */
  readonly esperandoLaPista: boolean;
  /**
   * **Y la raya que tiene por delante, entera**: de donde está hasta donde
   * acaba, en puntos cada pocos metros. Es el camino que el control le ha
   * dado —el que sigue el coche del sígame, el de las luces verdes—, y por él
   * no se mete de frente nadie que no esté ya dentro. Sin ella, o vacía, no
   * reserva nada: un avión parado en su puesto no ha pedido rodar. Ver
   * `repartirLosTramos`.
   */
  readonly ruta?: readonly EnElPlano[];
  /**
   * **El puesto del que le están sacando con el tractor**, si lo ha pedido o ya le empujan, hasta que el avión es
   * suyo (H97). De los que el AIP no deja maniobrar a la vez, nadie empieza mientras tanto: ver `sinNadieAlLado`.
   */
  readonly maniobra?: EnElPlano;
}

/** Uno del tráfico que maniobra en un puesto de al lado. Ver `Trafico.maniobraAlLadoDe`. */
export interface QuienManiobra {
  readonly matricula: string;
  /** Si sale, empujado; si no, entra. */
  readonly sale: boolean;
}

/**
 * **Lo que se le deja libre por delante a quien tiene prioridad**, s: dos
 * minutos, que es lo que se aparta a los demás para que el que va justo de
 * combustible entre primero y sin espera.
 */
const PRIORIDAD = 120;

interface Volando {
  readonly grupo: Group;
  /**
   * **Si se fue al aire por el lado**, con otro despegando por la pista, y
   * todavía no ha girado. Ver `alAirePorElLado`.
   */
  apartado: boolean;
  /** Qué avión es, y los caminos de su tipo en este aeródromo. */
  readonly tipo: TipoDeTrafico;
  /**
   * Los caminos de su tipo, o los suyos: al tomar tierra se le vuelve a
   * trazar la salida de la pista con tu avión donde está entonces. Ver
   * `rehacerLaLlegada`.
   */
  caminos: Caminos | null;
  marca: Marca;
  recorrido: number;
  /** Cuánto lleva sin que nadie lo nombre. */
  olvidado: number;
  /** Segundos que lleva esperando a que saquen al del puesto de al lado. Ver `antesDelDeAlLado`. */
  esperaAlLado: number;
  /**
   * **Los empujes del puesto de al lado del suyo que ha visto rodando hacia él** (H156): a esos se les sigue esperando
   * ya sueltos, hasta que se alejan de su puesto (`salioDe`), como quien juega (`empujesAlLado` en `plan-de-vuelo.ts`).
   * Ver `antesDelDeAlLado`.
   */
  readonly empujesVistos: Set<Volando>;
  /**
   * Si la torre le ha dicho «cleared to land». Lo sabe la frecuencia, que es
   * quien se lo dice: ver `puedeAterrizar` en `flight/radio.ts`.
   */
  conPermiso: boolean;
  /**
   * **Si pasó la decisión con la pista todavía ocupada** porque al umbral va a
   * estar libre: «continue approach». Se posa si la tiene libre y permiso
   * antes de cruzarlo, y si no, al aire. Ver `sigueHastaElUmbral`.
   */
  continua: boolean;
  /** Segundos que lleva sin avanzar mientras ocupa la pista. Ver `QUIETO`. */
  quieto: number;
  /** Si en el último paso avanzó: parado en la doble raya, no. Ver `faseDeLuces`. */
  avanza: boolean;
  /** Sus luces, colgadas de su grupo. Ver `luces-del-trafico.ts`. */
  luces: LucesDeUnAvion;
  /**
   * **El tres sesenta que da al final del viento en cola, esperando turno**,
   * si lo está dando. Mientras tanto su camino no avanza: está donde lo
   * empezó, esperando, y lo que se ve es la vuelta. Ver
   * `SEPARACION_ENTRE_LLEGADAS` y `vueltaSegura`.
   */
  tresSesenta: TresSesenta | null;
  /**
   * **Si ya está en la fila de llegadas** antes de la esquina: el que esperó
   * turno en el viento en cola no pierde su sitio al acabar la vuelta. Ver
   * `vueltaSegura`.
   */
  enLaFila: boolean;
  /** Cuándo cruzó el umbral de aterrizar, s del reloj del tráfico. */
  cruzo: number | null;
  /**
   * Segundos que lleva parado **cediéndote el paso**: detrás de ti, o antes
   * de un cruce por el que vas a pasar. Ver `cedeA`.
   */
  cedido: number;
  /**
   * **Desde cuándo espera listo en su doble raya**, s del reloj del tráfico:
   * parado en ella, esperando la salida. `null` si no. Es lo que decide quién
   * va antes en la fila de salida: ver `delanteEnLaSalida`.
   */
  listoDesde: number | null;
  /**
   * **Su camino de tierra por delante**, en puntos: de donde está a donde se
   * para —su puesto, su doble raya o el eje—. Se rehace al repartir los
   * tramos, y entre medias es la misma lista. Ver `repartirLosTramos`.
   */
  porDelante: EnElPlano[];
  /**
   * **Hasta qué metro de su camino puede rodar** sin meterse en un tramo que
   * otro va a recorrer de frente y tiene antes que él; `Infinity` si nada se
   * lo impide. Ver `repartirLosTramos`.
   */
  hastaElTramo: number;
  /**
   * **Contigo, si vuestros caminos van de frente por la misma calle**: si
   * espera fuera a que pases, si pasa él porque ya estaba dentro, o si os
   * encontrasteis los dos dentro. `null` si no os cruzáis de frente. Se
   * decide una vez, al aparecer el cruce, y vale hasta que deja de haberlo:
   * quien ha cedido el tramo no lo recupera por moverse el otro.
   */
  frenteATi: "espera" | "pasa" | "frente" | null;
  /** Segundos que lleva parado fuera de un tramo, esperando. */
  aguarda: number;
  /**
   * Segundos que lleva sin poder avanzar por otro del tráfico que tiene
   * delante. Ver `ATASCO_ENTRE_ELLOS`.
   */
  atascado: number;
  /**
   * **Hasta qué metro de su camino recula**, si se encontró dentro de tu
   * calle de frente contigo: hacia atrás por donde vino, dando la vuelta y
   * rodando de frente si cabe girando en la calle, y si no empujado por un
   * tractor, hasta quedar fuera de tu raya, y ahí espera a que pases. `null`
   * si no recula. Ver `reculaHasta` y `cabeGirando`.
   */
  recula: number | null;
  /**
   * **Si se aparta dando la vuelta**, rodando de frente, y no empujado hacia
   * atrás: si cabe girando en la calle en la que está. Se decide con `recula`.
   * Ver `cabeGirando`.
   */
  daLaVuelta: boolean;
  /**
   * **Lo que lleva girado sobre su camino**, rad: cero mirando hacia donde va
   * su camino, media vuelta mirando hacia atrás. Solo lo usa el que se aparta
   * dando la vuelta: gira, rueda de vuelta, espera y, cuando has pasado, gira
   * otra vez antes de seguir. Ver `daLaVuelta`.
   */
  girado: number;
  /**
   * **El tractor que le saca de su puesto de contacto**, si sale empujado y
   * todavía no es de sus pilotos. Ver `empujar`.
   */
  remolque: Remolque | null;
  /** Y su dibujo, solo mientras hace falta: de la baliza al saludo. */
  dibujoDelRemolque: DibujoDelRemolque | null;
  /** **El señalero que guía su power-back**, solo mientras dura (H166). Ver `senaleroDelPowerBack`. */
  senalero: Senalero | null;
  /** **Cuándo pidió el power-back**, en el reloj del tráfico, o `null` (H166). Ver `RED_DEL_POWER_BACK`. */
  pidioElPowerBack: number | null;
  /** **Si la torre ya le dio el power-back** (H166). Ver `autorizarElPowerBack`. */
  powerBackAutorizado: boolean;
  /** Lo que falta para que el tractor eche a andar, con la baliza ya encendida, s. */
  paraEmpujar: number | null;
  /**
   * **Lo que barre el empuje desde donde va**, con el tractor y la cola: lo que
   * ningún otro pisa mientras tanto. Vacía si no empuja. Ver `zonaDelEmpuje`.
   */
  zona: EnElPlano[];
  /**
   * **El puesto del que le sacaron con el tractor**, por su punto, desde que empieza el empuje hasta que, ya suelto,
   * se ha alejado de él los metros de entrar (`ENTRANDO_EN_SU_PUESTO`): es lo que dura su maniobra de salida para
   * quien llega al de al lado (H148). `null` si no. Ver `repartirLosTramos`.
   */
  salioDe: EnElPlano | null;
  /**
   * **Cuándo le soltó el tractor que la remolcaba hacia delante hasta una calle**, por el reloj del tráfico (H158): de
   * ahí cuenta el rato de poner en marcha antes de su «rodando». `null` si no. Ver `PONE_EN_MARCHA`.
   */
  sueltaEn: number | null;
}

/** Un tres sesenta de espera. Ver `tresSesentaDesde`. */
interface TresSesenta {
  readonly cx: number;
  readonly cz: number;
  readonly radio: number;
  /** El ángulo de donde empieza visto desde el centro, rad. */
  readonly desde: number;
  /** Hacia dónde gira: 1 o −1, según el lado al que se abre. */
  readonly sentido: 1 | -1;
  /** La altura de donde empieza, y lo que sube en medio para librar el relieve. */
  readonly y: number;
  readonly sube: number;
  /** Metros que lleva dados de esta vuelta. */
  hecho: number;
}

/** Lo que mide una vuelta entera, m. */
function largoDelTresSesenta(v: TresSesenta): number {
  return 2 * Math.PI * v.radio;
}

/** Dónde está y hacia dónde mira quien lleva `v.hecho` metros de su vuelta. */
function enElTresSesenta(v: TresSesenta): { sitio: Sitio; rumbo: number } {
  const giro = v.hecho / v.radio;
  const a = v.desde + v.sentido * giro;
  const x = v.cx + v.radio * Math.cos(a);
  const z = v.cz + v.radio * Math.sin(a);
  // La tangente, en el sentido de giro: es hacia donde apunta el morro.
  const tx = -Math.sin(a) * v.sentido;
  const tz = Math.cos(a) * v.sentido;
  return {
    sitio: { x, y: v.y + v.sube * Math.sin(Math.min(Math.PI, giro / 2)), z },
    rumbo: Math.atan2(tx, -tz),
  };
}

/**
 * Los sitios de las luces sacados de cada cuerpo bueno, una vez por página:
 * son de la geometría, que es la misma en todos los campos. Ver `sitiosDeLuz`.
 */
const sitiosDelCuerpo = new WeakMap<CuerpoHorneado, SitiosDeLuz | null>();

export interface Trafico {
  readonly grupo: Group;
  /**
   * Alguien acaba de decir algo: se le pone donde dice estar.
   *
   * `puedeAterrizar` es si, dicho esto, tiene permiso para aterrizar: sin él,
   * el que llega vuela su circuito igual pero se va al aire en la altura de
   * decisión. Ver `Caminos.sinPermiso`.
   */
  anuncia(matricula: string, clave: string, puedeAterrizar?: boolean): void;
  /**
   * **Para el banco** (H152): la matrícula, de ese tipo y con ese puesto, el de salida si sale y el de llegada si
   * llega. Vale para lo que se le anuncie desde ahora, antes de que se le dibuje; y mientras, no se le olvida en su
   * puesto. `false` si ese tipo no vuela en este campo. Sin llamarlo, el juego elige como siempre.
   */
  paraElBanco(matricula: string, tipo: string, puesto: EnElPlano): boolean;
  /**
   * Pasa el tiempo. Devuelve las matrículas de los que acaban de llegar a la
   * altura de decisión **sin permiso** y se han ido al aire, para que la
   * frecuencia lo sepa. Ver `seFueAlAire` en `flight/radio.ts`.
   *
   * `alLlegarSinPermiso` es la frecuencia, preguntada en la decisión por el
   * que llega sin su permiso con la pista libre: si se lo da ahora, aterriza.
   * Ver `autorizarAlLlegar` en `flight/radio.ts`.
   */
  paso(dt: number, alLlegarSinPermiso?: (matricula: string) => boolean): string[];
  /**
   * Si el de esa matrícula viene a aterrizar y todavía no ha salido de la
   * pista. Hasta entonces no puede decir «pista libre».
   */
  sigueEnLaPista(matricula: string): boolean;
  /**
   * **Si el de esa matrícula está en el mundo**, dibujado. Lo que la radio
   * nombra tiene que estar aquí: ver `retirar` en `flight/radio.ts`.
   */
  dibujado(matricula: string): boolean;
  /**
   * **Si es la avioneta que espera en su puesto de la GA 2 a que el tractor la saque** (H161): su «rodando» lo dice la
   * frecuencia cuando la torre la deja salir, y solo entonces se la remolca. Ver `remolcandoHastaSuCalle`.
   */
  esperaSuRemolque?(matricula: string): boolean;
  /**
   * **Si el de esa matrícula sale en power-back y todavía no tiene el permiso** (H166): su primera llamada es pedirlo,
   * y lo que le contesta la torre, dárselo. Ver `pedirElPowerBack` en `flight/turno-de-pista.ts`.
   */
  pideElPowerBack?(matricula: string): boolean;
  /** **Y la torre se lo da** (H166): sale marcha atrás. Ver `RED_DEL_POWER_BACK`. */
  autorizarElPowerBack?(matricula: string): void;
  /**
   * Si el avión dibujado de esa matrícula **todavía no está donde esa llamada
   * dice que está**: «en final» sin haber girado a final, «pista libre» sin
   * haber salido de la pista. Quien no se ve, está donde diga.
   *
   * Es lo que espera la frecuencia antes de dejarle hablar —ver `todaviaNo`
   * en `flight/radio.ts`—: lo dicho y lo dibujado son el mismo vuelo, y la
   * frase no se adelanta al avión.
   *
   * Con `retenido`, si la torre no le deja salir todavía (H161): ver `remolcandoHastaSuCalle`.
   */
  todaviaNo(matricula: string, clave: string, retenido?: boolean): boolean;
  /**
   * **Cuánto le queda para el umbral de aterrizar** al de esa matrícula, m, si
   * se le ve volando la final —ya girado de la base— o posado en la pista sin
   * haberla dejado todavía, que es cero. `null` si no se le ve ahí.
   *
   * Es lo que decide si va **delante de ti** en final: ver `numeroDos` en
   * `flight/turno-de-pista.ts`.
   */
  enFinal(matricula: string): number | null;
  /**
   * **Quién está ahora encima de la pista**, de los dibujados: posado sin
   * haberla dejado, alineado, o corriendo su despegue. Es lo que se mira
   * antes de darle la pista a nadie —ni a ti—: la pista es de uno por vez,
   * y «cleared to land» o «pista libre» con otro encima no lo dice nadie.
   * Ver `paso` en `flight/turno-de-pista.ts`.
   */
  ocupanLaPista(): string[];
  /**
   * **Si el que aterriza ya ha pasado por delante de ti** (H115): rodando por
   * la pista —ya tocó— y, a lo largo de ella, por delante del sitio `x`, `z`
   * con `PASADO_POR_DELANTE` de margen. Desde la cabecera eso es haber tocado;
   * desde una intersección, ir ya por delante de ella. Es la condición que
   * pone el Doc 4444 a una autorización condicional: el que la causa es el
   * primero que pasa por delante del otro. Ver `condicionalDetrasDe` en
   * `flight/turno-de-pista.ts`.
   *
   * **Y que se le vea**: con `vista`, la visibilidad del campo en metros, a no
   * más de eso de ti. La condicional es solo con los dos aviones a la vista de
   * la torre y de quien la recibe.
   */
  pasoPorDelante(matricula: string, x: number, z: number, vista?: number): boolean;
  /**
   * **Hacia qué lado te pide la torre la vuelta de espera**: hacia fuera del
   * circuito, que es lo de siempre, o hacia la pista si por fuera pasa alguien.
   * Ver `vueltaSegura`, que es la misma regla para los demás.
   */
  ladoDeTuVuelta(): "fuera" | "dentro";
  /**
   * **Lo que falta para que la pista te quede libre**, s, si la ocupa alguien o
   * va uno delante de ti en la final; cero, libre, e `Infinity`, no se sabe.
   * `alUmbral`, los segundos que te faltan a ti para el umbral. Ver
   * `quedaLibreATiempo` en `flight/turno-de-pista.ts`.
   */
  libreDentroDe(alUmbral: number): number;
  /**
   * **Quién no deja darte la pista todavía**: el que llegaría a la decisión
   * contigo en ella, y el que vuela por delante —se fue al aire, o acaba de
   * salir— y alcanzarías subiendo. Vacía si no vas a salir. Ver
   * `pistaDeOtros` en `flight/turno-de-pista.ts`.
   */
  estorbanTuSalida(): QuienEstorbaTuSalida[];
  /**
   * **La fila de llegadas**: cuándo cruzará el umbral cada uno de los que ya
   * han girado a la base —o esperan turno dando la vuelta—, en segundos desde
   * ahora, y los que lo cruzaron hace poco, con la cifra en negativo. Para el
   * banco y las pruebas. Ver `SEPARACION_ENTRE_LLEGADAS`.
   */
  secuencia(): {
    matricula: string;
    alUmbral: number;
    velocidad: number;
    esperandoTurno: boolean;
    /** Si vuela ya la final —girado de la base—, con permiso o sin él. */
    enFinal: boolean;
  }[];
  /**
   * **Dónde hay o va a haber un avión parado en las calles**: la doble raya
   * en la que espera cada tipo que ya ha salido a rodar, y dónde está cada
   * uno que rueda ahora. Es lo que rodea la raya verde de quien juega: ver
   * `Ocupados` en `rodaje.ts`. Solo con calles; sin ellas el tráfico se
   * aparta por el costado y no estorba a nadie.
   *
   * `sale` es si va a despegar —rodando hacia la pista o esperando en su
   * doble raya—, que para quien también va a despegar es **su cola** y no un
   * estorbo: ver `enCola` en `plan-de-vuelo.ts`. Y `hay`, si hay un avión
   * ahí ahora: la doble raya de cada tipo se da siempre, esté o no esperando
   * en ella, y detrás de un sitio vacío no se para nadie.
   */
  dondeParan(): { x: number; z: number; sale: boolean; hay: boolean }[];
  /**
   * **Los puestos que tiene ahora el tráfico**, con la semiala de cada avión:
   * el del que sale hasta que lo deja y el del que llega desde que se le
   * dibuja. Es lo que mira tu plan para no aparcar con el ala encima de uno de
   * ellos en una plataforma pequeña: ver `puestosDelTrafico` en
   * `plan-de-vuelo.ts`.
   */
  puestosQueTienen(): readonly { readonly x: number; readonly z: number; readonly semiala: number }[];
  /**
   * **Los que van a despegar y están parados esperándote**: detrás de ti en
   * la calle o en la doble raya. Para la torre, el que espera detrás de ti no
   * va primero aunque llegara antes a la calle. Ver `pistaDeOtros` en
   * `flight/turno-de-pista.ts`.
   */
  esperanPorTi(): string[];
  /**
   * **Los caminos por delante de los que tienen un tramo de tu raya**: los
   * que ya estaban dentro de una calle que tu raya recorre de frente cuando
   * el cruce apareció. Ahí el que espera fuera eres tú, y tu raya se corta
   * antes de esa calle hasta que la dejen. La misma lista mientras no se
   * vuelvan a repartir los tramos. Ver `repartirLosTramos` y
   * `paradaPorElTramo` en `plan-de-vuelo.ts`.
   */
  tramosQueTienen(): readonly QuienTieneElTramo[];
  /**
   * **Quién maniobra en un puesto de al lado en el que no se puede a la vez que en este** (H97): empujado por su
   * tractor, o entrando. `null` si nadie, o si el AIP no lo dice de ese puesto. Con eso la torre te retiene el
   * empuje: ver `pedirElRemolque` en `game.ts`.
   */
  maniobraAlLadoDe(puesto: EnElPlano): QuienManiobra | null;
  /**
   * **Los que esperan fuera de tu raya a que pases**: los que iban a meterse
   * de frente en una calle que tu raya recorre y la torre ha parado. Ver
   * `repartirLosTramos` y `decirQueTeDanPaso` en `game.ts`.
   */
  teCedenElPaso(): string[];
  /**
   * **Si la torre no le deja rodar todavía al que va a salir**: la matrícula
   * de uno que aterriza y va a dejar la pista por la doble raya en la que él
   * esperaría —`TU` si eres tú—, o `null` si puede rodar.
   *
   * En los campos de una sola salida —Concepción, Pilar, Mariscal
   * Estigarribia— la doble raya del que sale está en la calle por la que deja
   * la pista el que aterriza. Si llega a ella antes, ni entra en la pista, que
   * es del otro, ni el otro la deja, que está él; y a los setenta y cinco
   * segundos la raya de quien juega dejaba de esperarle y pasaba a su lado.
   * Lo de verdad es que la torre no le deja rodar hasta que el otro ha pasado:
   * «hold position», o le da la pista antes si le da tiempo a irse. Ver
   * `tiempoParaIrse` y `retenidos` en `flight/turno-de-pista.ts`.
   */
  quienDejaLaPistaPorSuRaya(matricula: string): string | null;
  /**
   * **Y lo mismo al revés**: si al que va a llegar, antes de su primera
   * llamada, le tapa la salida uno que ya rueda hacia una doble raya que está
   * en ella. La matrícula de ése, o `null`. Ver `quienDejaLaPistaPorSuRaya`.
   */
  quienTapaSuSalida(matricula: string): string | null;
  /**
   * **Lo que le queda por remontar de pista al que sale**, m: cero si entra
   * y despega desde donde entra. Con eso la torre le dice «backtrack runway»
   * y no «line up and wait». Ver `loQueLeQuedaPorRemontar` y `remonta` en
   * `flight/radio.ts`.
   */
  remonta(matricula: string): number;
  /**
   * **Los que ruedan o esperan en una doble raya que está en tu salida de la
   * pista y todavía pueden irse antes de que llegues**: a ésos la torre les
   * da la pista antes que a ti, como al de la única calle. Ver `alSerTuya` y
   * `despejarTuSalida` en `flight/turno-de-pista.ts`.
   */
  enTuSalida(): string[];
  /**
   * **Y todos los que tienen su doble raya en tu salida, les dé tiempo o
   * no**, con lo que tardarían en irse. Es lo que mira la torre para ver el
   * conflicto con tiempo: el que ya rodaba hacia ahí antes de que la torre te
   * tuviera en la secuencia, y con la pista ocupada por un tercero ya no se
   * va antes de que llegues. Ver `flight/salida-tapada.ts`.
   */
  tapanTuSalida(): readonly QuienTapaTuSalida[];
  /**
   * **Si al que sale se le puede dar la salida ya, sin contarte a ti**: en su
   * doble raya —o alineado—, sin nadie encima de la pista, sin otro del
   * tráfico que llegue antes de que se haya ido y con la estela de delante
   * pasada. Es `todaviaNo` para «cleared for take-off» con tu llegada fuera
   * de la cuenta: la torre que te retrasa para que salga él no le hace
   * esperarte. Ver `darleLaPista` en `flight/turno-de-pista.ts`.
   */
  puedeSalirSinEsperarte(matricula: string): boolean;
  /**
   * **Que los que llegan le cedan el turno a esa salida** (H102): los que no
   * han girado todavía a la base dan su vuelta de espera hasta que haya pasado
   * el final de la pista, y no se dejan entrar otros delante; los que ya bajan
   * aterrizan antes. Es lo que la torre hace por ti cuando esperas en tu doble
   * raya (`tuTurnoDeSalir`), y lo pide sin radio por el que tapa tu única
   * calle. Dura hasta que se va, o `CEDEN_COMO_MUCHO`. Con `null`, nadie. Ver
   * `mirarTuSalida` en `flight/turno-de-pista.ts`.
   */
  cederleElTurno(matricula: string | null): void;
  /**
   * **Si el que sale se habría ido antes de que llegues**: lo que le queda
   * hasta su doble raya, lo que remonte, entrar, alinearse, correr y pasar
   * el final de la pista, con su margen, y lo que espere a que la dejen
   * libre los demás —lo mismo que `tapanTuSalida`—, contra lo que te falta
   * para el umbral. Sin ti en final, o sin ser uno que sale, sí. Ver
   * `losDeLaCalleQueSeVanAntes` en `flight/turno-de-pista.ts`.
   */
  seVaAntesQueTu(matricula: string): boolean;
  /**
   * **Los que salen antes que tú**, en orden: los que esperan listos en su
   * doble raya desde antes de que tú llegaras a la tuya —o todos los que
   * esperan, si todavía no has llegado—. Es la fila de salida, y a quien
   * espera antes se le da la salida antes (Doc 4444, 7.9: las salidas se
   * autorizan en el orden en que están listas). Ver `salenAntes` en
   * `flight/turno-de-pista.ts`.
   */
  delanteEnLaSalida(): string[];
  /**
   * **La última salida de las dibujadas**: su categoría de estela y cuánto
   * hace que se fue al aire, s. Para separar por estela a quien sale detrás.
   * Ver `separacionDeSalida` en `flight/estela.ts`.
   */
  ultimaSalida(): { matricula: string; estela: CategoriaDeEstela; hace: number } | null;
  /** Cuántos se ven, y dónde. Para el banco y para la carta. */
  quienes(): {
    matricula: string;
    x: number;
    y: number;
    z: number;
    /** Si viene a aterrizar con permiso. */
    conPermiso: boolean;
    /** Si va por el camino de llegada, con permiso o sin él. */
    llegando: boolean;
    /** Qué tipo de avión es. Ver `TIPOS`. */
    tipo: TipoDeTrafico["id"];
    /** Si está encima de la pista. Ver `ocupanLaPista`. */
    enLaPista: boolean;
    /** Si está dando la vuelta de espera, al final de su viento en cola. */
    esperandoTurno: boolean;
    /**
     * Rumbo verdadero, grados: hacia dónde apunta el morro. Lo que hace falta
     * para saber qué luces se le ven. Ver `queLucesSeLeVen`.
     */
    rumbo: number;
  }[];
  /**
   * **Cómo va cada uno por dentro**, para el banco: en qué camino, cuántos
   * metros lleva y dónde caen en él la doble raya, el despegue, la toma y la
   * salida de la pista. Dos encima de la pista a la vez puede venir de varios
   * sitios, y sin esto solo se podía adivinar de cuál.
   */
  porDentro(): {
    matricula: string;
    tipo: TipoDeTrafico["id"];
    camino: "llegada" | "sinPermiso" | "salida" | "otro" | "sin caminos";
    recorrido: number;
    espera: number | null;
    despega: number | null;
    toca: number | null;
    fuera: number | null;
    /** La esquina de la base, la entrada en final y la altura de decisión. */
    base: number | null;
    entra: number | null;
    decide: number | null;
    /** A lo que vuela su circuito, m/s. */
    velocidad: number;
    conPermiso: boolean;
    /** Si siguió con la pista ocupada. Ver `sigueHastaElUmbral`. */
    continua: boolean;
    cedido: number;
    quieto: number;
    alto: number;
    /** Contigo, si os cruzáis de frente. Ver `frenteATi`. */
    frenteATi: "espera" | "pasa" | "frente" | null;
    /** Segundos esperando fuera de un tramo. Ver `hastaElTramo`. */
    aguarda: number;
    /** El puesto que tiene, si tiene uno. Ver `puestosDelTrafico`. */
    puesto: { x: number; z: number } | null;
    /** Lo que lleva girado sobre su camino el que se aparta dando la vuelta, rad. Ver `girado`. */
    girado: number;
    /** Si lleva un tractor enganchado: saliendo de su puesto, o apartándose de tu calle empujado. */
    conTractor: boolean;
    /** Dónde está su tractor y qué hace, si lo tiene (H163): el que la mete en la GA 2 viene rodando. */
    tractor: { x: number; z: number; fase: string } | null;
  }[];
  /**
   * **Todos fuera.** Lo pide volver a empezar: la frecuencia empieza de cero
   * con otras matrículas, y un dibujo de la partida anterior —la avioneta
   * parada en la hierba junto al punto de espera, con la roja encendida— no
   * puede sobrevivirla.
   */
  vaciar(): void;
  dispose(): void;
}

/** Lo que el juego le da al tráfico de este aeródromo, aparte de la pista. */
export interface OpcionesDelTrafico {
  /**
   * Los tipos que operan aquí —ver `tiposDelCampo`—. Sin ellos, todos son la
   * avioneta de `silueta` y vuelan el circuito de la escala que se diga, que
   * es lo que hacía esto antes y lo que siguen usando las pruebas.
   */
  readonly tipos?: readonly TipoDeTrafico[];
  /**
   * Las calles del aeródromo, pedidas **al necesitarlas**: el primero de cada
   * tipo que habla, que es cuando el juego ya sabe dónde está quien juega.
   */
  readonly tierra?: () => Omit<TierraDelTrafico, "tipo"> | null;
  /**
   * La mano y la altura del circuito de una escala, y de un reactor o no: hay
   * campos que publican la suya aparte. Ver `formaDelCircuito`.
   */
  readonly forma?: (
    escala: number,
    reactor: boolean,
  ) => { mano: Mano; altura?: number; enLaBase?: number };
  /**
   * Si se dibujan con los modelos de la flota —ver `cuerpos-del-trafico.ts`—
   * o con la fábrica. El juego dice que sí; las pruebas, que corren sin red,
   * se quedan con la fábrica.
   */
  readonly cuerposDeVerdad?: boolean;
  /**
   * **Quién juega**, para que su aproximación entre en la fila y su pista
   * cuente como ocupada. Ver `QuienJuega`.
   */
  readonly quienJuega?: () => QuienJuega | null;
}

/**
 * El tráfico de este aeródromo.
 *
 * `silueta` decide qué pinta tiene la avioneta, y **no es la del avión que se
 * vuela**: eso sería un espejo. Es otro de la flota, para que se note que es
 * otro.
 */
export function crearTrafico(
  runway: Pista,
  cota: number,
  silueta: SiluetaDeAvion,
  mano: Mano = "izquierda",
  escala = 1,
  altura?: number,
  opciones: OpcionesDelTrafico = {},
): Trafico {
  const grupo = new Group();
  grupo.name = "trafico";
  const aviones = new Map<string, Volando>();
  const geometrias = new Map<string, BufferGeometry>();
  const conTipos = !!opciones.tipos?.length;
  const tipos: readonly TipoDeTrafico[] = conTipos
    ? opciones.tipos!
    : [{ ...TIPOS.avioneta, silueta }];
  const caminosPorTipo = new Map<string, Caminos | null>();

  /**
   * Los caminos de un tipo, hechos la primera vez que hacen falta. Cada tipo
   * vuela **su** circuito —el de un reactor es el doble que el de una
   * avioneta, como el tuyo—, por el mismo lado y con la misma regla de
   * altura que el que se te dibuja a ti.
   */
  const caminosDe = (tipo: TipoDeTrafico): Caminos | null => {
    if (caminosPorTipo.has(tipo.id)) return caminosPorTipo.get(tipo.id)!;
    const c = trazarAhora(tipo);
    caminosPorTipo.set(tipo.id, c);
    return c;
  };

  /** Los caminos de un tipo con quien juega donde está ahora, sin guardar. */
  const trazarAhora = (
    tipo: TipoDeTrafico,
    /** Por dónde no salir de la pista, si no son solo los tuyos. */
    ocupados?: OcupadosEnElMundo,
    /** Los puestos de los demás del tráfico. Ver `puestosDelTrafico`. */
    deOtros?: PuestosDeOtros,
  ): Caminos | null => {
    const esc = conTipos ? escalaDeCircuito(tipo.aproximacion) : escala;
    const forma = opciones.forma?.(esc, tipo.id === "reactor") ?? { mano, altura };
    const suelo = opciones.tierra?.() ?? null;
    return trazar(
      runway,
      cota,
      forma.mano,
      esc,
      forma.altura,
      suelo ? { ...suelo, tipo, ...(ocupados ? { ocupados } : {}), ...(deOtros ? { deOtros } : {}) } : null,
      tipo.subeAlAire,
      forma.enLaBase,
    );
  };

  /** La envergadura del más grande de los tipos de aquí, m. */
  const elMasAncho = Math.max(...tipos.map((t) => t.envergadura));

  /**
   * **Al tomar tierra, la salida de la pista se vuelve a elegir**, con tu
   * avión donde está ahora.
   *
   * Los caminos de cada tipo se trazan una vez, cuando habla el primero, y
   * para entonces quien juega podía estar todavía en su puesto. Minutos
   * después esperaba en la doble raya de una calle, y el que aterrizaba salía
   * justo por ella: se quedaba plantado entre tu doble raya y la pista, sin
   * poder pasar ni dejarte pasar. Al tocar se sabe dónde estás, y se sale por
   * otra si la hay — «siga hasta la próxima», como lo diría una torre.
   *
   * El camino hasta la toma es el mismo —sale de la pista y del tipo, no de
   * ti—, así que lo recorrido sigue valiendo y el avión no se mueve.
   *
   * **Y lo mismo con los demás del tráfico.** En Los Rodeos, por la 12, el
   * que aterrizaba salía por la E3 con otro esperando en su doble raya: no
   * había por dónde pasar, el que esperaba no podía entrar en una pista
   * ocupada y el que la ocupaba no la dejaba. Se sale por otra si la hay; ahí
   * cuenta dónde se va a parar cada uno: la doble raya del que sale y el
   * puesto del que llega. Dónde está ahora el que rueda, no: en lo que tarda
   * éste en frenar, aquél ya está en otro sitio, y de él se encarga
   * `repartirLosTramos`.
   */
  const rehacerLaLlegada = (
    quien: Volando,
    /** Y alguien más que ya está en su camino. Ver `repartirLosTramos`. */
    tambien: readonly EnElPlano[] = [],
  ): void => {
    const viejo = quien.caminos;
    if (!viejo?.enTierra) return;
    const tuyos = opciones.quienJuega?.()?.enTierra ? opciones.tierra?.()?.ocupados : undefined;
    /** Cada sitio por el que no pasar, con lo que hay que apartarse de él. */
    const sitios: { p: EnElPlano; radio: number }[] = (tuyos?.puntos ?? []).map((p) => ({
      p,
      radio: tuyos!.radio,
    }));
    const deUno = (b: TipoDeTrafico) => (quien.tipo.envergadura + b.envergadura) / 2 + MARGEN_DE_ALA;
    for (const b of aviones.values()) {
      const c = b.caminos;
      if (b === quien || !c || !porTierra(b)) continue;
      const tope = b.marca.tope;
      const para =
        b.marca.camino === c.llegada
          ? largoDe(c.llegada)
          : tope !== undefined && b.recorrido <= tope + 0.5
            ? tope
            : null;
      const p = para === null ? null : porElCamino(b.marca.camino, para)?.sitio;
      if (p) sitios.push({ p, radio: deUno(b.tipo) });
    }
    for (const p of tambien)
      sitios.push({ p, radio: (quien.tipo.envergadura + elMasAncho) / 2 + MARGEN_DE_ALA });
    /*
     * Y solo los que la que lleva pisa de verdad: trazar otra vez cuesta una
     * búsqueda de caminos, y casi nunca hace falta. Y con el ala de cada uno:
     * apartarse de una avioneta como de un reactor era coger una salida un
     * kilómetro más allá, con la pista ocupada todo ese rato.
     */
    const pisa = new Set<number>();
    const largo = largoDe(viejo.llegada);
    for (let m = viejo.toca; m <= largo; m += 10) {
      const p = porElCamino(viejo.llegada, m)?.sitio;
      if (!p) break;
      sitios.forEach((q, k) => {
        if (Math.hypot(q.p.x - p.x, q.p.z - p.z) < q.radio) pisa.add(k);
      });
    }
    if (!pisa.size) return;
    const puntos = sitios.filter((_, k) => pisa.has(k)).map((q) => q.p);
    const radio = Math.max(...sitios.filter((_, k) => pisa.has(k)).map((q) => q.radio));
    const nuevo = trazarAhora(quien.tipo, { puntos, radio }, puestosDelTrafico(quien));
    if (!nuevo?.enTierra || Math.abs(nuevo.toca - viejo.toca) > 0.5) return;
    /*
     * Y sin moverlo: corriendo ya por la pista, solo vale una salida a la que
     * se llega por el mismo eje desde donde está. Una que obligue a dar la
     * vuelta más atrás de él lo haría saltar.
     */
    const aqui = porElCamino(viejo.llegada, quien.recorrido)?.sitio;
    const alli = porElCamino(nuevo.llegada, quien.recorrido)?.sitio;
    if (!aqui || !alli || Math.hypot(aqui.x - alli.x, aqui.z - alli.z) > 1) return;
    quien.caminos = nuevo;
    quien.marca = { ...quien.marca, camino: nuevo.llegada };
  };

  /** Lo que el banco le pide a una matrícula: su tipo y su puesto. Ver `paraElBanco`. */
  const delBanco = new Map<string, { readonly tipo: TipoDeTrafico; readonly puesto: EnElPlano }>();

  /** Qué tipo es cada matrícula: siempre el mismo para la misma. */
  const tipoDe = (matricula: string): TipoDeTrafico => {
    const pedido = delBanco.get(matricula);
    if (pedido) return pedido.tipo;
    let h = 0;
    for (let i = 0; i < matricula.length; i++)
      h = (h * 31 + matricula.charCodeAt(i)) >>> 0;
    return tipos[h % tipos.length]!;
  };

  /**
   * **Los cuerpos buenos, por tipo, cuando llegan.** Mientras tanto vuela el
   * de la fábrica, y al llegar se le cambia el cuerpo a cada uno de ese tipo
   * que ya se esté viendo. Ver `cuerpos-del-trafico.ts`.
   */
  const cuerposListos = new Map<string, CuerpoHorneado>();
  const cuerposPedidos = new Set<string>();
  let desmontado = false;
  /*
   * **Y el turbohélice, con los colores de las islas** de cerca y de lejos:
   * de lejos va el de `aviones-de-las-islas.ts`, con su librea, y cambiarle la
   * cola de color al acercarse sería enseñar que son dos aviones.
   */
  const libreaDe = (matricula: string, tipo?: TipoDeTrafico): LibreaDelTrafico => {
    const cual = matricula.charCodeAt(matricula.length - 1);
    if (tipo?.id === "turbohelice")
      return {
        casco: LIBREAS_DEL_TRAFICO[0]!.casco,
        color: LIBREAS_DE_LAS_ISLAS[cual % LIBREAS_DE_LAS_ISLAS.length]!.cola,
      };
    return LIBREAS_DEL_TRAFICO[cual % LIBREAS_DEL_TRAFICO.length]!;
  };
  const pedirCuerpo = (tipo: TipoDeTrafico, modelo: string): void => {
    if (cuerposPedidos.has(tipo.id)) return;
    cuerposPedidos.add(tipo.id);
    void cuerpoDelTrafico(modelo, tipo.envergadura, EN_TIERRA).then((hecho) => {
      if (!hecho || desmontado) return;
      cuerposListos.set(tipo.id, hecho);
      /*
       * **Y las luces, a las puntas del cuerpo bueno.** Las de la fábrica
       * tienen la envergadura de su tipo pero no su ala: el ala alta de la
       * avioneta o la flecha del reactor dejaban la luz flotando un palmo
       * fuera de la punta, que de cerca es lo que se ve.
       */
      if (!sitiosDelCuerpo.has(hecho)) {
        const sitios = sitiosDeLuz(vestirCuerpo(hecho, libreaDe(tipo.id)));
        // Y el foco en el ala, que en el cuerpo fundido ya no se distingue
        // de la toma del motor. Ver `CuerpoHorneado.foco`.
        sitiosDelCuerpo.set(
          hecho,
          sitios && hecho.foco ? { ...sitios, foco: hecho.foco } : sitios,
        );
      }
      const sitios = sitiosDelCuerpo.get(hecho);
      if (sitios) sitiosPorTipo.set(tipo.id, sitios);
      for (const [matricula, quien] of aviones) {
        if (quien.tipo.id !== tipo.id) continue;
        quien.grupo.clear();
        quien.grupo.add(
          conDistancia(
            vestirCuerpo(hecho, libreaDe(matricula, tipo)),
            deFabrica(tipo, matricula),
          ),
        );
        quien.luces.dispose();
        quien.luces = lucesDe(tipo, matricula);
        quien.grupo.add(quien.luces.puntos);
        alumbrar(quien);
      }
    });
  };

  /**
   * El avión de la fábrica: el de antes, que ahora es el de lejos y el de
   * mientras llega el bueno. Una geometría por tipo y por librea, no una por
   * avión: fabricar un avión entero por cada llamada sería pagar un tirón de
   * fotogramas por algo que está a dos kilómetros.
   */
  const deFabrica = (tipo: TipoDeTrafico, matricula: string): Mesh => {
    const cual = matricula.charCodeAt(matricula.length - 1);
    const librea =
      tipo.id === "turbohelice"
        ? cual % LIBREAS_DE_LAS_ISLAS.length
        : cual % LIBREAS_DEL_TRAFICO.length;
    const clave = `${tipo.id}:${librea}`;
    let g = geometrias.get(clave);
    if (!g) {
      // Con los colores de su librea, que de lejos es lo que se distingue.
      const suya = LIBREAS_DEL_TRAFICO[librea % LIBREAS_DEL_TRAFICO.length]!;
      g =
        tipo.id === "turbohelice"
          ? fabricarTurbohelice(LIBREAS_DE_LAS_ISLAS[librea]!)
          : fabricarAeronave(
              tipo.silueta,
              {
                envergadura: tipo.envergadura,
                cuerda: tipo.envergadura > 20 ? 3.2 : 1.5,
                tren: tipo.envergadura > 20 ? 1.6 : 0.9,
              },
              { body: suya.casco, accent: suya.color, trim: suya.color },
            ).geometria.translate(0, -EN_TIERRA, 0);
      /*
       * **Y con las ruedas en el suelo.** La fábrica pone las ruedas en el
       * origen y el tráfico pone el origen `EN_TIERRA` por encima del suelo,
       * así que rodaba flotando metro y medio. El turbohélice de las islas
       * ya trae las ruedas ahí abajo.
       */
      geometrias.set(clave, g);
    }
    return new Mesh(g, materialDeFabrica);
  };
  const materialDeFabrica = new MeshLambertMaterial({ vertexColors: true });

  /** Un material para las luces de todo el tráfico de este campo. */
  const materialDeLasLuces = materialDeLuces();
  /** Dónde van las luces de cada tipo: de la fábrica, y del bueno al llegar. */
  const sitiosPorTipo = new Map<string, SitiosDeLuz>();
  /** El reloj de los destellos, s. */
  let reloj = 0;
  const lucesDe = (tipo: TipoDeTrafico, matricula: string): LucesDeUnAvion => {
    let sitios = sitiosPorTipo.get(tipo.id);
    if (!sitios) {
      sitios =
        sitiosDeGeometria(deFabrica(tipo, matricula).geometry) ??
        sitiosPorMedidas(tipo.envergadura);
      sitiosPorTipo.set(tipo.id, sitios);
    }
    return new LucesDeUnAvion(
      sitios,
      materialDeLasLuces,
      desfaseDe(matricula),
      // Cada uno con las de su clase: la avioneta, la baliza en la deriva.
      equipoDe(tipo.silueta),
    );
  };

  /**
   * **El bueno de cerca y el de la fábrica de lejos.** El modelo de la flota
   * son de quince a treinta mil triángulos y el de la fábrica unos cientos;
   * a partir de `DE_CERCA` un reactor ocupa cincuenta píxeles y no se
   * distinguen, y el tráfico pasa casi todo el rato en el circuito, lejos.
   */
  const conDistancia = (bueno: Object3D, lejos: Object3D): LOD => {
    const lod = new LOD();
    lod.name = "trafico-distancia";
    lod.addLevel(bueno, 0);
    lod.addLevel(lejos, DE_CERCA);
    return lod;
  };

  const cuerpo = (tipo: TipoDeTrafico, matricula: string): Object3D => {
    const modelo = opciones.cuerposDeVerdad
      ? MODELO_DEL_TIPO[tipo.id]
      : undefined;
    if (modelo) {
      const hecho = cuerposListos.get(tipo.id);
      if (hecho)
        return conDistancia(
          vestirCuerpo(hecho, libreaDe(matricula, tipo)),
          deFabrica(tipo, matricula),
        );
      pedirCuerpo(tipo, modelo);
    }
    return deFabrica(tipo, matricula);
  };

  /** Lo largo de cada camino, una vez: se pregunta en cada fotograma. */
  const largos = new WeakMap<Sitio[], number>();
  const largoDe = (camino: Sitio[]): number => {
    let l = largos.get(camino);
    if (l === undefined) {
      l = largoDelCamino(camino);
      largos.set(camino, l);
    }
    return l;
  };

  /** Si va por el camino de quien aterriza y todavía no ha salido de la pista. */
  const aterrizando = (quien: Volando): boolean =>
    !!quien.caminos &&
    quien.marca.camino === quien.caminos.llegada &&
    quien.recorrido < quien.caminos.fuera - 0.5;

  /** Si viene a aterrizar, con permiso o sin él. */
  const llegando = (quien: Volando): boolean =>
    !!quien.caminos &&
    (quien.marca.camino === quien.caminos.llegada ||
      quien.marca.camino === quien.caminos.sinPermiso);

  /** Si viene a aterrizar y todavía no ha girado a final. */
  const enLaBase = (quien: Volando): boolean =>
    !!quien.caminos && llegando(quien) && quien.recorrido < quien.caminos.entra;

  /**
   * Si ya vuela la final —girado de la base y antes de la decisión o la
   * toma—, o está en la pista. Por el camino de la llegada, con permiso o sin
   * él; pasada la decisión sin permiso ya se está yendo al aire.
   */
  const yaEnFinal = (quien: Volando): boolean => {
    const c = quien.caminos;
    return (
      !!c &&
      llegando(quien) &&
      quien.recorrido >= c.entra &&
      (quien.marca.camino === c.llegada || quien.recorrido < c.decide)
    );
  };

  /*
   * **Sin permiso, por el camino que no toca la pista.** Hasta la altura de
   * decisión los dos caminos son el mismo, así que cambiar de uno a otro antes
   * de llegar a ella no mueve el avión: el permiso puede llegar en cualquier
   * momento del circuito, y llega sin tirones.
   */
  const porSuCamino = (
    c: Caminos | null,
    marca: Marca,
    conPermiso: boolean,
  ): Marca => {
    if (!c || marca.metros >= c.decide) return marca;
    if (!conPermiso && marca.camino === c.llegada)
      return { ...marca, camino: c.sinPermiso };
    if (conPermiso && marca.camino === c.sinPermiso)
      return { ...marca, camino: c.llegada };
    return marca;
  };

  /**
   * **A cuánto va ahora**, según por dónde vaya.
   *
   * Con calles, lo que hace un avión de verdad: el que aterriza toca a su
   * velocidad de final y frena por el eje hasta rodar a paso de calle en la
   * boca de la salida; el que sale rueda hasta la pista, se alinea y acelera
   * en su carrera hasta irse al aire. Sin calles, lo de antes: la carrera a la
   * mitad de lo que se volaba. Ver `FRENANDO`.
   */
  const velocidadDe = (quien: Volando, r = quien.recorrido): number => {
    const c = quien.caminos;
    const m = quien.marca;
    const t = c?.enTierra;
    if (c && m.camino === c.llegada && r >= c.toca) {
      if (!t || t.boca <= 0) return m.velocidad * FRENANDO;
      /*
       * Pasada la boca, lo que quede de pista se rueda a paso vivo: es pista
       * ocupada, y el que la ocupa la deja cuanto antes. Y con media vuelta
       * por delante, llega a ella casi parado. Ver `alAterrizar`.
       */
      return alAterrizar(t.tipo, r, c.toca, t.boca, t.virajes, c.fuera);
    }
    if (c && t && t.despega > 0 && m.camino === c.salida) {
      const deCarrera = enSuCarrera(t.tipo, r - t.eje, m.velocidad);
      // Remontando, la recta a su paso y la vuelta al suyo. Ver `alRemontar`.
      const remontando = t.remonte ? alRemontar(r, t.remonte, t.eje) : null;
      if (remontando === null) return deCarrera;
      // Y en los últimos metros, alineándose, lo que pida alinearse.
      return r - t.eje >= -ARRIMANDOSE ? Math.min(remontando, deCarrera) : remontando;
    }
    return m.velocidad;
  };

  /** Si en este punto de su camino va por el suelo. */
  const porTierra = (quien: Volando): boolean => {
    const c = quien.caminos;
    const t = c?.enTierra;
    if (!c || !t) return false;
    if (quien.marca.camino === c.llegada) return quien.recorrido >= c.toca;
    if (quien.marca.camino === c.salida)
      return t.despega > 0 && quien.recorrido < t.despega;
    return false;
  };

  /**
   * **Si rueda por las calles**, que es donde cede el paso: el que sale, del
   * puesto hasta alinearse en la pista; el que llega, desde la boca de su
   * salida hasta su puesto. Las dos carreras —la de despegar y la de frenar—
   * no: ahí la pista es suya, y que no haya nadie más en ella lo guarda la
   * torre. Ver `cedeA`.
   */
  const porLasCalles = (quien: Volando): boolean => {
    const c = quien.caminos;
    const t = c?.enTierra;
    if (!c || !t) return false;
    const r = quien.recorrido;
    if (quien.marca.camino === c.salida) return t.despega > 0 && r < t.eje;
    if (quien.marca.camino === c.llegada) return t.boca > 0 && r >= t.boca;
    return false;
  };

  /**
   * **Lo que puede avanzar sin echársete encima**, m, de los `quiere` que le
   * tocan en este paso.
   *
   * El tráfico rodaba por su camino sin mirar a nadie, y quien juega es un
   * avión más en las calles. En Guaraní, con el JAZ 120: «aparece un avión
   * que sale del hangar, gira hacia mí y me atraviesa». Y esperando en la
   * doble raya: «viene un avión por detrás y me topa». Dos aviones que se
   * tocan en una calle son un accidente, aquí y en cualquier aeropuerto.
   *
   * Así que mira su camino por delante y, si algún punto le deja a menos de
   * la separación de ala de donde estás —o de por donde vas a pasar en los
   * próximos segundos—, frena para pararse antes. Es lo que hace un piloto de
   * verdad: se para detrás del de delante, y en un cruce cede al que va a
   * pasar. Y **solo si avanzar le acerca a ti**: si ya te tiene detrás, o te
   * acabas de arrimar tú, seguir le aleja y sigue; parándose ahí sería él
   * quien no te deja pasar.
   */
  const cedeA = (
    quien: Volando,
    tu: EnTierra,
    quiere: number,
    velocidad: number,
    dt: number,
  ): number => {
    const camino = quien.marca.camino;
    const r = quien.recorrido;
    const aqui = porElCamino(camino, r)?.sitio;
    if (!aqui) return quiere;
    const tuyos: readonly EnElPlano[] = [{ x: tu.x, z: tu.z }, ...tu.porDondeVa];
    const ahora = tuyos.map((q) => Math.hypot(q.x - aqui.x, q.z - aqui.z));
    /*
     * **Y parado, tu avión es un obstáculo quieto** (H152): se le pasa al lado como a un avión en su puesto, con las alas
     * de los dos de verdad y el margen de un puesto (`MARGEN_EN_EL_PUESTO`). `separacion` lleva la semiala del más grande
     * del tráfico, que vale para cederte un cruce rodando: con quien juega aparcado en el AG1 de Los Rodeos, la avioneta
     * que salía del AG2 o del AG3 por su raya pintada, que pasa a 17,5 m del AG1, se paraba a 19 m de él y la red del que se
     * queda parado por ti la retiraba a los treinta segundos.
     */
    const separacion =
      tu.porDondeVa.length || tu.semiala === undefined
        ? tu.separacion
        : tu.semiala + quien.tipo.envergadura / 2 + MARGEN_EN_EL_PUESTO;
    const largo = largoDe(camino);
    const mira = Math.max(
      MIRA_POR_DELANTE,
      quiere + (velocidad * velocidad) / (2 * FRENA_AL_CEDER) + PASO_DE_LA_MIRADA,
    );
    for (let s = PASO_DE_LA_MIRADA; s <= mira && r + s <= largo; s += PASO_DE_LA_MIRADA) {
      const p = porElCamino(camino, r + s)!.sitio;
      for (let k = 0; k < tuyos.length; k++) {
        const q = tuyos[k]!;
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d >= separacion || d >= ahora[k]! - 0.01) continue;
        const libre = Math.max(0, s - PASO_DE_LA_MIRADA);
        return Math.min(quiere, libre, Math.sqrt(2 * FRENA_AL_CEDER * libre) * dt);
      }
    }
    return quiere;
  };

  /**
   * **Y lo mismo con los demás del tráfico**, m: no se acerca a menos de la
   * separación de ala de ninguno que esté en el suelo, si avanzar le acerca.
   * Rodaban unos a través de otros —el segundo de la fila se metía dentro del
   * que esperaba en la doble raya— porque cada uno solo miraba a quien juega.
   * Es la misma cuenta que `cedeA`, sin mirar por dónde va a pasar el otro:
   * eso lo reparte `repartirLosTramos`.
   */
  const cedeALosOtros = (
    quien: Volando,
    quiere: number,
    velocidad: number,
    dt: number,
  ): number => {
    const otros: { x: number; z: number; separacion: number }[] = [];
    for (const b of aviones.values()) {
      if (b === quien || !porTierra(b)) continue;
      const separacion = (quien.tipo.envergadura + b.tipo.envergadura) / 2 + MARGEN_DE_ALA;
      otros.push({ x: b.grupo.position.x, z: b.grupo.position.z, separacion });
      // Y lo que barre si le están empujando: ahí no se entra hasta que acabe.
      for (const p of b.zona) otros.push({ x: p.x, z: p.z, separacion });
    }
    if (!otros.length) return quiere;
    const camino = quien.marca.camino;
    const r = quien.recorrido;
    const aqui = porElCamino(camino, r)?.sitio;
    if (!aqui) return quiere;
    const ahora = otros.map((q) => Math.hypot(q.x - aqui.x, q.z - aqui.z));
    const largo = largoDe(camino);
    const mira = Math.max(
      MIRA_POR_DELANTE,
      quiere + (velocidad * velocidad) / (2 * FRENA_AL_CEDER) + PASO_DE_LA_MIRADA,
    );
    for (let s = PASO_DE_LA_MIRADA; s <= mira && r + s <= largo; s += PASO_DE_LA_MIRADA) {
      const p = porElCamino(camino, r + s)!.sitio;
      for (let k = 0; k < otros.length; k++) {
        const q = otros[k]!;
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d >= q.separacion || d >= ahora[k]! - 0.01) continue;
        return antesDe(Math.max(0, s - PASO_DE_LA_MIRADA), quiere, dt);
      }
    }
    return quiere;
  };

  /**
   * **Lo que puede avanzar para pararse a `libre` metros**, de los `quiere`
   * de este paso: frenando como se frena al ceder, sin clavarse.
   */
  const antesDe = (libre: number, quiere: number, dt: number): number =>
    libre <= 0 ? 0 : Math.min(quiere, libre, Math.sqrt(2 * FRENA_AL_CEDER * libre) * dt);

  /**
   * **Hasta qué metro de su camino rueda por las calles ahora**: su tope si
   * lo tiene —la doble raya, el eje de «line up and wait»—, el eje si sale y
   * su puesto si llega. Más allá no va a ir de momento, y no reserva nada.
   */
  const hastaDondeRueda = (quien: Volando): number => {
    const c = quien.caminos;
    const t = c?.enTierra;
    if (!c || !t) return quien.recorrido;
    const tope = quien.marca.tope ?? Infinity;
    if (quien.marca.camino === c.salida) return Math.min(tope, t.eje);
    return Math.min(tope, largoDe(quien.marca.camino));
  };

  /**
   * **Si acaba de tomar tierra y corre todavía por la pista** hacia la boca de
   * su salida. Ése no se para por nadie que ruede: tiene que dejar la pista,
   * y la pista no se deja quieto. Ver `repartirLosTramos`.
   */
  const corriendoPorLaPista = (q: Volando): boolean => {
    const c = q.caminos;
    return (
      !!c?.enTierra && q.marca.camino === c.llegada && q.recorrido >= c.toca && !porLasCalles(q)
    );
  };

  /**
   * **Si el que corre por la pista no puede esperar fuera de ella** su tramo de
   * frente con otro: si el tramo empieza antes de haber dejado la pista. Solo
   * entonces pasa él primero, y si el otro ya está dentro se le busca otra
   * salida (`rehacerLaLlegada`).
   *
   * Si empieza después —el otro le va a estar de frente en la calle, pasada la
   * doble raya de su salida—, deja la pista por la salida de siempre, espera
   * fuera de ella como cualquiera que rueda y el tramo se reparte como entre
   * dos que ruedan. Se le daba el paso siempre: en Los Rodeos, por la 30, la
   * avioneta que acababa de tocar se encontraba de frente, junto al AG1, la raya
   * de la que iba delante al AG2, todavía rodando por la paralela dos
   * kilómetros más allá; se le buscaba otra salida y la única que no pasaba por
   * ella era la del final de la pista: 1.400 m más de pista y setenta segundos
   * más encima de ella, con quien venía detrás ya en final (H107). La pista se deja por la primera
   * salida que sirve, y lo de la calle se resuelve en la calle: «landing
   * aircraft (…) shall vacate the runway» (OACI, Doc 4444, 7.10.1) antes de que
   * el siguiente cruce el umbral.
   */
  const noEsperaFuera = (q: Volando, suyo: Pick<TramoDeFrente, "entra">): boolean =>
    corriendoPorLaPista(q) &&
    q.recorrido + suyo.entra - ANTES_DEL_TRAMO < (q.caminos?.fuera ?? Infinity);

  /**
   * **Quién tiene cada tramo**, entre dos del tráfico que se lo cruzan de
   * frente: la matrícula del que pasa, por la pareja. Ver `repartirLosTramos`.
   */
  const tramoDe = new Map<string, string>();
  /** Cuándo toca volver a repartir, s del reloj del tráfico. */
  let proximoReparto = 0;
  /** Los caminos de los que tienen un tramo de tu raya. Ver `tramosQueTienen`. */
  let losQueTienen: readonly QuienTieneElTramo[] = [];

  /**
   * **Hasta dónde recula para dejarte la calle**, m de su camino: el primer
   * sitio hacia atrás que queda fuera de tu raya, con la separación de ala y
   * un margen, sin volver a la pista que acaba de dejar —ni a su puesto, si
   * sale— y sin pasar de `RECULA_LO_MAS`. `null` si no lo hay: entonces
   * espera donde está.
   */
  const reculaHasta = (
    q: Volando,
    tuRuta: readonly EnElPlano[],
    separacion: number,
  ): number | null => {
    const c = q.caminos;
    if (!c) return null;
    const minimo = q.marca.camino === c.llegada ? c.fuera : 0;
    const desde = Math.max(minimo, q.recorrido - RECULA_LO_MAS);
    const lejos = separacion + MARGEN_DE_ALA;
    for (let r = q.recorrido - PASO_DE_LA_MIRADA; r >= desde; r -= PASO_DE_LA_MIRADA) {
      const p = porElCamino(q.marca.camino, r)?.sitio;
      if (!p) break;
      if (tuRuta.every((e) => Math.hypot(e.x - p.x, e.z - p.z) > lejos)) return r;
    }
    return null;
  };

  /**
   * **Si cabe dando la vuelta en la calle en la que está**, con lo que pide su
   * tipo (`MEDIA_VUELTA_EN_LA_CALLE`) y el ancho de la calle ahí. Una avioneta
   * no tiene marcha atrás: para dejarte la calle gira sobre una rueda y vuelve
   * de frente. El que no cabe girando necesita que le empujen, y entonces se
   * ve el tractor. Sin calles que medir, empujado, como antes (H144).
   */
  const cabeGirando = (q: Volando): boolean => {
    const pide = MEDIA_VUELTA_EN_LA_CALLE[q.tipo.id];
    if (pide === null) return false;
    const ancho = opciones.tierra?.()?.suelo.anchoDeLaCalle?.({ x: q.grupo.position.x, z: q.grupo.position.z });
    return ancho !== undefined && pide <= ancho;
  };

  /**
   * **Si el que espera en su doble raya te cierra la salida de la pista**: con
   * él parado ahí y tú volviendo de aterrizar, tu raya pasa por donde está, a
   * menos de lo que se tocan las alas —tu semiala y la del mayor del tráfico,
   * lo mismo que te para detrás de él en `hastaElDeDelante` de
   * `plan-de-vuelo.ts`—, y por donde él iría a la pista vienes tú de frente.
   * Devuelve ese tramo, siempre con él dentro, o `null`.
   *
   * Parado en su doble raya no tiene camino por delante, y `tramoDeFrente` no
   * le veía de frente contigo: se miraba lo que va a rodar, y no va a rodar
   * hasta que dejes la pista. En Concepción, con una sola calle de la pista a la
   * plataforma, eso era una espera sin salida: él no entra en la pista, que es
   * tuya, y tú no la dejas, que tiene él la calle. Te parabas setenta y cinco
   * segundos en la pista detrás de él, y luego la raya, harta, te llevaba por
   * encima: a 0,9 m de su centro (H138). Quien rueda cede el paso al que
   * aterriza (SERA.3210 c) 4)), y frente a frente en una calle los dos se paran
   * (SERA.3210 d) 1) i)); el que aterriza tiene que dejar la pista, así que el
   * que se aparta es él, como cualquiera que se encuentra dentro de tu calle de
   * frente. Ver `reculaHasta`.
   */
  const teCierraLaSalida = (
    q: Volando,
    tu: EnTierra,
    tuRuta: readonly EnElPlano[],
  ): TramoDeFrente | null => {
    const c = q.caminos;
    const eje = c?.enTierra?.eje;
    if (!c || eje === undefined || q.marca.camino !== c.salida || tuRuta.length < 2) return null;
    if (Math.abs(q.recorrido - c.espera) > 1 || (q.marca.tope ?? Infinity) > c.espera + 1) return null;
    if (!opciones.quienJuega?.()?.saleDeLaPista) return null;
    const haciaLaPista = porDelanteDe(c.salida, q.recorrido, eje);
    const tramo = tramoDeFrente(haciaLaPista, tuRuta, tu.separacion - MARGEN_DE_ALA);
    return tramo?.dentro ? tramo : null;
  };

  /**
   * **Si el que llega espera a que el otro, que salía empujado del puesto de al lado, se aleje** (H156): ése pasa
   * primero por la calle que comparten, y el que llega le espera fuera de ella. Ver `antesDelDeAlLado`.
   */
  const esperaAlSuelto = (llega: Volando, sale: Volando): boolean =>
    llega.empujesVistos.has(sale) && !empujando(sale) && sale.salioDe !== null;

  /**
   * **Quién pasa y quién espera fuera**, en cada calle que dos van a recorrer
   * de frente. Es lo que hace el control de tierra —«hold short», «give way»—
   * y lo que hacen las luces de eje que solo se encienden por delante de quien
   * tiene el camino libre: el tramo es de uno, y el otro espera fuera, a la
   * separación de ala, a que lo deje. Ver `tramo-de-frente.ts`.
   *
   * - **Contigo**: tu raya es un camino que el control te ha dado —el que te
   *   enseña el coche del sígame—, así que quien no está ya dentro de ella no
   *   entra. Si cuando aparece el cruce él ya está dentro —tu raya se acaba de
   *   trazar con él rodando por ella—, pasa él, y tu raya se corta antes de
   *   esa calle: ver `tramosQueTienen`.
   * - **Entre ellos**: el que ya está dentro pasa; si no lo está ninguno, el
   *   que tiene la calle más cerca. Y antes que nadie, el que acaba de
   *   aterrizar y corre por la pista hacia su salida: la pista se deja, no se
   *   espera en ella. Si el otro ya está dentro de su camino, se le busca otra
   *   salida por delante —«siga hasta la próxima»—, y si no la hay, el otro
   *   se queda quieto donde está.
   *
   * Y lo decidido no se vuelve a decidir mientras haya cruce: el que esperaba
   * fuera, cuando el otro pasa por delante de él, puede quedar a menos de la
   * separación de un trozo de su raya, y no por eso ha entrado.
   */
  const repartirLosTramos = (tu: EnTierra | null): void => {
    const enCalles: [string, Volando][] = [];
    for (const [m, q] of aviones) {
      q.hastaElTramo = Infinity;
      // Enganchado al tractor no rueda: lo que reserva es lo que barre el empuje, más abajo.
      if (q.tresSesenta || q.remolque || !(porLasCalles(q) || corriendoPorLaPista(q))) {
        q.porDelante = [];
        q.frenteATi = null;
        continue;
      }
      q.porDelante = porDelanteDe(q.marca.camino, q.recorrido, hastaDondeRueda(q));
      enCalles.push([m, q]);
    }
    const tienen: QuienTieneElTramo[] = [];
    const tuRuta = tu?.ruta ?? [];
    for (const [m, q] of enCalles) {
      // El que corre por la pista no se cuenta contigo: su salida ya te esquiva.
      const deFrente =
        tu && tuRuta.length > 1 && !corriendoPorLaPista(q)
          ? tramoDeFrente(q.porDelante, tuRuta, tu.separacion)
          : null;
      const cierra = !deFrente && tu ? teCierraLaSalida(q, tu, tuRuta) : null;
      const suyo = deFrente ?? cierra;
      if (!suyo) {
        q.frenteATi = null;
        q.recula = null;
        continue;
      }
      if (q.frenteATi === null) {
        const tuyo = tramoDeFrente(tuRuta, q.porDelante, tu!.separacion);
        q.frenteATi = !suyo.dentro ? "espera" : cierra || tuyo?.dentro ? "frente" : "pasa";
        /*
         * **Y si los dos ya estabais dentro, recula él.** Ninguno de los dos
         * puede pasar, y esto se resolvía retirando al otro a los treinta
         * segundos. Lo que hace un aeropuerto es apartar a uno: el del
         * tráfico vuelve por donde vino hasta dejarte la calle, dando la
         * vuelta si cabe girando en ella y si no empujado por un tractor, y ahí
         * espera a que pases. Ver `reculaHasta` y `cabeGirando`.
         */
        if (q.frenteATi === "frente") {
          q.recula = reculaHasta(q, tuRuta, tu!.separacion);
          q.daLaVuelta = q.recula !== null && cabeGirando(q);
        }
      }
      if (q.frenteATi === "frente" && q.recula !== null) {
        if (q.recorrido > q.recula + 0.5)
          tienen.push({
            matricula: m,
            sale: q.marca.camino === q.caminos?.salida,
            porDelante: porDelanteDe(q.marca.camino, q.recorrido, q.recorrido + 3 * PASO_DEL_TRAMO),
            recula: true,
          });
        q.hastaElTramo = Math.min(q.hastaElTramo, q.recorrido);
        continue;
      }
      if (q.frenteATi === "espera")
        q.hastaElTramo = Math.min(
          q.hastaElTramo,
          q.recorrido + suyo.entra - ANTES_DEL_TRAMO - asomaElMorro(q.tipo),
        );
      else if (q.frenteATi === "pasa")
        tienen.push({
          matricula: m,
          sale: q.marca.camino === q.caminos?.salida,
          porDelante: q.porDelante,
        });
    }
    const vistos = new Set<string>();
    for (let i = 0; i < enCalles.length; i++)
      for (let j = i + 1; j < enCalles.length; j++) {
        const [ma, a] = enCalles[i]!;
        const [mb, b] = enCalles[j]!;
        const separacion = (a.tipo.envergadura + b.tipo.envergadura) / 2 + MARGEN_DE_ALA;
        const deA = tramoDeFrente(a.porDelante, b.porDelante, separacion);
        const deB = tramoDeFrente(b.porDelante, a.porDelante, separacion);
        const par = [ma, mb].sort().join("|");
        if (!deA || !deB) {
          tramoDe.delete(par);
          continue;
        }
        vistos.add(par);
        let pasa = tramoDe.get(par);
        if (pasa === undefined) {
          const corre = noEsperaFuera(a, deA) ? a : noEsperaFuera(b, deB) ? b : null;
          pasa =
            corre !== null
              ? corre === a
                ? ma
                : mb
              : esperaAlSuelto(a, b) && !deA.dentro
                ? mb
                : esperaAlSuelto(b, a) && !deB.dentro
                  ? ma
                  : deA.dentro !== deB.dentro
                ? deA.dentro
                  ? ma
                  : mb
                : deA.entra <= deB.entra
                  ? ma
                  : mb;
          tramoDe.set(par, pasa);
          const otro = corre === a ? b : a;
          const delOtro = corre === a ? deB : deA;
          if (corre && delOtro.dentro)
            rehacerLaLlegada(corre, [{ x: otro.grupo.position.x, z: otro.grupo.position.z }]);
        }
        const [cede, suyo] = pasa === ma ? [b, deB] : [a, deA];
        cede.hastaElTramo = Math.min(
          cede.hastaElTramo,
          cede.recorrido + suyo.entra - ANTES_DEL_TRAMO,
        );
      }
    for (const par of [...tramoDe.keys()]) if (!vistos.has(par)) tramoDe.delete(par);
    /*
     * **Y lo que barre un empuje es de quien empujan**, también para ti: tu raya
     * se corta antes, venga por donde venga, y esperas como esperas a otro que
     * rueda. Ver `dondeSeAcerca` en `tramo-de-frente.ts`.
     */
    for (const [m, q] of aviones) {
      q.zona = empujando(q) ? zonaDelEmpuje(q) : [];
      /*
       * Y con los puestos en los que no se entra mientras dura (H148): lo que barre no llega a tocar al que entra en
       * el de al lado, y aun así no se hace. Ver `paradasPorElTramo` en `plan-de-vuelo.ts`.
       */
      if (q.zona.length > 1)
        tienen.push({ matricula: m, sale: true, porDelante: q.zona, empuja: true, noALaVez: deAlLado(q.salioDe ?? puestoDelEmpuje(q)) });
      /*
       * **Y suelto, hasta que se aleja de su puesto lo que dura entrar en uno.** Su maniobra de salida no acaba con el
       * saludo: arranca a rodar desde donde le dejó el tractor, que es la calle de delante de los dos puestos. Si quien
       * esperaba para entrar en el de al lado echa a andar ahí mismo, se le mete en el camino: en Tenerife Sur por la
       * 25, con el JAZ 90 al J1 y el reactor saliendo del G2, se miraban a cuarenta metros, él cediéndote y tú detrás de
       * él, hasta que la red de los atascos lo quitaba. Sin barrer nada, solo con los puestos.
       */
      else if (q.salioDe) {
        const p = q.grupo.position;
        const porLaSalida = !!q.caminos && q.marca.camino === q.caminos.salida;
        if (!porLaSalida || Math.hypot(p.x - q.salioDe.x, p.z - q.salioDe.z) >= ENTRANDO_EN_SU_PUESTO) q.salioDe = null;
        else if (deAlLado(q.salioDe).length)
          tienen.push({ matricula: m, sale: true, porDelante: [], noALaVez: deAlLado(q.salioDe), saliendo: true });
      }
    }
    losQueTienen = tienen;
  };

  /**
   * **La doble raya en la que espera el que sale con esos caminos**, o `null`
   * si no tiene calles.
   */
  const rayaDe = (c: Caminos | null): Sitio | null =>
    c?.enTierra && c.enTierra.despega > 0
      ? (porElCamino(c.salida, c.espera)?.sitio ?? null)
      : null;

  /** Si una doble raya cae en un camino, a menos de lo que se pasa al lado. */
  const enElCamino = (raya: EnElPlano, camino: readonly EnElPlano[]): boolean =>
    camino.some((q) => Math.hypot(q.x - raya.x, q.z - raya.z) < PASA_A_TU_LADO);

  /**
   * **Por dónde deja la pista uno del tráfico que aterriza**, de donde está
   * hasta su puesto: lo que le queda de la llegada desde la toma.
   */
  const suSalidaDeLaPista = (quien: Volando): EnElPlano[] => {
    const c = quien.caminos;
    if (!c?.enTierra) return [];
    return porDelanteDe(c.llegada, Math.max(c.toca, quien.recorrido), Infinity, CADA_EN_LA_SALIDA);
  };

  /** Tu salida prevista volando, por los metros en que frenarás. Ver `tuSalida`. */
  const tuSalidaPrevista = new Map<number, EnElPlano[]>();

  /**
   * **Por dónde vas a dejar la pista**: tu raya si ya la tienes y, si no,
   * la salida que cogería cualquiera que frena donde vas a frenar. Vacía si
   * no vienes a aterrizar. Ver `QuienJuega.saleDeLaPista`.
   */
  const tuSalida = (): readonly EnElPlano[] => {
    const tu = opciones.quienJuega?.()?.saleDeLaPista;
    if (!tu) return [];
    if (tu.porDonde.length > 1) return tu.porDonde;
    return salidaPrevista(tu.frenaEn);
  };

  /** La salida que cogería cualquiera que frena en `frenaEn` metros. Ver `tuSalida`. */
  const salidaPrevista = (frenaEn: number): readonly EnElPlano[] => {
    const metros = Math.round(frenaEn / 50) * 50;
    let prevista = tuSalidaPrevista.get(metros);
    if (!prevista) {
      const camino = opciones.tierra?.()?.suelo.llegada(metros)?.camino ?? [];
      prevista = camino.length > 1 ? porDelanteDe(camino, 0, Infinity, CADA_EN_LA_SALIDA) : [];
      tuSalidaPrevista.set(metros, prevista);
    }
    return prevista;
  };

  /**
   * **Lo que tarda en irse el que sale si se le deja rodar ahora**, s: hasta
   * su doble raya —rodando, y como poco lo que tarda la frecuencia en darle
   * la salida después de su «rodando», que es una llamada más—, lo que
   * remonte, entrar y alinearse, su carrera y lo que vuela hasta pasar el
   * final de la pista, con su margen. Si quien aterriza cruza el umbral
   * antes, el que sale se lo encontraría en su doble raya sin que nadie le
   * pudiera dar la pista: no se le deja rodar. Ver `llegaAntesDeQueSalga`.
   *
   * **Y aquí entrar y alinearse se cuentan por arriba**, con los veinte
   * segundos de siempre aunque remonte. Es otra decisión que la de la vuelta:
   * contar de más aquí retiene al que sale un rato más en su puesto, que no
   * cuesta nada a nadie; contar de menos lo deja rodar hasta tu salida justo
   * cuando otro que está ya en la final aterriza delante, y entonces ni sale él
   * ni entras tú (H41d). Con la cuenta ajustada de H125 pasó así tres veces en
   * las 348 tiradas de El Hierro con torre: tocabas a los 760 s con la vuelta, o
   * a los 1.256 tras irte dos veces al aire sin ella, donde antes tocabas a los
   * 650 sin nada.
   *
   * Desde H135 al que ya ha girado a su base se le cuenta aparte, en
   * `pistaLibreEn`, y esas tres tiradas van bien con las dos cuentas. Se quedan
   * los veinte segundos porque dejar rodar se decide antes de saber si el que va
   * por el viento en cola irá delante de ti: eso lo decide la esquina de su base
   * (`retrasoPara`), y una torre, que ya le ve, no se lo juega al segundo.
   *
   * **Y rodar hasta la raya y esperar a que la pista quede libre van a la
   * vez** (`pistaLibre`, lo que falta para eso; ver `pistaLibreEn`): se va
   * cuando ha llegado a su raya y la pista está libre, lo que pase más tarde,
   * y de ahí entra, se alinea y despega. Se sumaban, y con uno en su base que
   * tardaba dos minutos en dejar la pista la cuenta le ponía encima los
   * setenta y cinco segundos de rodar, que pasan mientras tanto: en El Hierro,
   * 376,6 contados con 298,8 para tu umbral a quien se habría ido a los 259,6
   * (H136).
   */
  const tiempoParaIrse = (tipo: TipoDeTrafico, c: Caminos, pistaLibre = 0): number =>
    Math.max(c.espera / RUEDA_A, ESPERA_MAXIMA, pistaLibre) + hastaIrseDesdeLaRaya(tipo, c, 0, true);

  /**
   * **Lo que tarda en irse desde su doble raya**, s, con `remontado` metros
   * del remonte ya hechos: el resto del remonte, entrar, alinearse, correr y
   * volar hasta el final de la pista, con su `margen`. Para el que ya está en
   * la pista y por delante, sin margen y desde donde va, `loQueLeQuedaEnLaPista`.
   * Con `entrarPorArriba`, entrar y alinearse con los veinte segundos de
   * siempre: ver `tiempoParaIrse`.
   */
  const hastaIrseDesdeLaRaya = (
    tipo: TipoDeTrafico,
    c: Caminos,
    remontado: number,
    entrarPorArriba = false,
    margen = MARGEN_PARA_IRSE,
  ): number =>
    segundosDeRemonte(c, c.espera + remontado) +
    (entrarPorArriba ? ENTRAR_Y_ALINEARSE : segundosDeEntrar(c, c.espera + remontado)) +
    tiempoDeCarrera(tipo) +
    Math.max(0, runway.length - tipo.carrera) / velocidadDeDespegue(tipo) +
    margen;

  /**
   * **El margen de la vuelta**, s: lo que vuelas tú de la decisión al umbral,
   * a tu Vref y por la senda de esta pista. Lo que tiene que pasar antes de que
   * llegues no es solo que el que sale haya dejado la pista: es que te hayan
   * podido dar el permiso, y eso tiene que ser antes de la decisión (H96).
   *
   * Eran treinta segundos para todos (`MARGEN_PARA_IRSE`). En El Hierro, con
   * el JAZ 90, el de tu salida dejaba la pista de 23 a 30 s antes de tu umbral,
   * el permiso te llegaba a tiempo, y la torre te pedía la vuelta igual: llegas
   * a la decisión a 19 s del umbral, no a 30. Al JAZ 20, que llega a ella a 35,
   * los treinta le podían quedar cortos: el permiso le llega tarde con la pista
   * libre a 29,8 s de su umbral, y a tiempo con ella libre a 35,2 (H127).
   */
  const margenDeTuVuelta = (): number => {
    const tu = opciones.quienJuega?.();
    return deLaDecisionAlUmbral(tu?.aproxima ?? tu?.velocidad ?? VUELA_A, sendaDe(runway));
  };

  /** Ver `Trafico.quienDejaLaPistaPorSuRaya`. */
  const quienDejaLaPistaPorSuRaya = (matricula: string): string | null => {
    const tipo = aviones.get(matricula)?.tipo ?? tipoDe(matricula);
    const c = aviones.get(matricula)?.caminos ?? caminosDe(tipo);
    const raya = rayaDe(c);
    if (!c || !raya) return null;
    /*
     * **Y a la que tiene que sacar el tractor, con lo que tarda** (H161). La avioneta de la GA 2 de Los Rodeos no rueda
     * desde su puesto: el tractor la lleva a la W, la suelta y ella arranca, y solo entonces dice «rodando». Sin contar
     * ese minuto y medio, la torre la dejaba sacar con uno en el circuito que, al llamar ella ya suelta, sí la retenía:
     * esperaba en la W, que es la única calle de la GA 2, con el motor en marcha y hasta cinco minutos. Mientras siga en
     * su puesto se cuenta entero; sacada, ya no, que lo que falta es menos que lo que ya se contó.
     */
    const quien = aviones.get(matricula);
    const sinSacar = !!c.enTierra?.empuje?.trayectoria.haciaDelante && (!quien || enSuPuesto(quien));
    const plazo = tiempoParaIrse(tipo, c) + (sinSacar ? SALE_REMOLCADA : 0);
    /*
     * **Tú**: volando, si cruzas el umbral antes de que le dé tiempo a irse
     * —desde el circuito, con `llegada`: si no, rodaba contigo en el viento
     * en cola y en la final ya no se iba—; en el suelo, mientras te quede por
     * delante pasar por su doble raya.
     */
    const tu = opciones.quienJuega?.();
    if (tu?.saleDeLaPista) {
      const llega = tu.llegada ?? tu.alUmbral;
      /*
       * Y contigo, con lo que tendrá que esperar a que la pista quede libre:
       * con otro despegando o aterrizando delante, el que rodaba «a tiempo»
       * llegaba a su doble raya y ya no se iba antes que tú. Ver
       * `pistaLibreEn` y `flight/salida-tapada.ts`. Esa espera pasa mientras
       * rueda, no después: ver `tiempoParaIrse`.
       */
      /*
       * **Y sin radio, siempre** (H100). Dejarle rodar «porque le da tiempo»
       * es una apuesta que, si sale mal, se arregla pidiéndote una vuelta, y a
       * quien no oye no se le puede pedir. Y sin radio se te cuenta también
       * cuando la torre no te ve en su circuito —recién despegado, subiendo
       * tras la roja—: en Encarnación, con la única calle, en ese rato rodaba
       * hacia ella quien luego no se iba a tiempo, y la lámpara te daba la roja
       * en la final. Una torre con un 7600 en el circuito le despeja el camino
       * (OACI, Doc 4444, 7.7.3.1: «aircraft which are in contact with the
       * controller may be instructed […] to give way»). Con su red,
       * `RETENCION_SIN_RADIO`; al que ya rueda o espera en su doble raya se le da
       * la pista si se va antes que tú (`mirarTuSalida`), y si no, la roja.
       */
      /*
       * **Y con el que va a aterrizar delante de ti, tenga ya el permiso o no**
       * (H135). El que ha girado a su base y cruzará el umbral antes que tú le
       * tiene la pista ocupada al que sale, que no la tendrá hasta que la deje.
       * Sin contarle, se dejaba rodar hasta tu salida a uno que luego esperaba
       * en su doble raya a que aterrizara el otro, y ya no se iba antes que tú:
       * la vuelta por él, o irte al aire (H41d, H125). Lo tapaban, y no siempre,
       * los once segundos de más de entrar y alinearse (`tiempoParaIrse`). Una
       * torre le tiene en su puesto: «hold position, landing traffic».
       */
      const aTiempo =
        tu.enTierra ||
        tu.sinRadio === true ||
        (llega !== null && llega < tiempoParaIrse(tipo, c, pistaLibreEn(matricula, llega)) + (sinSacar ? SALE_REMOLCADA : 0));
      if (aTiempo && enElCamino(raya, tuSalida())) return TU;
      /*
       * **Y recién tocado, todavía en la pista, también por la prevista,
       * hasta que pasas su boca** (H147). Tu raya del primer paso en el suelo
       * es la que el plan trazó al saltar «aterrizado», en el aire y deprisa, y
       * la rehace al dejar la pista (`trazadaAlTocar` en `plan-de-vuelo.ts`).
       * Mirando solo esa, lo que se retenía por ti en la final por la prevista
       * se soltaba en el primer paso en el suelo. En Guaraní por la 05 con el
       * JAZ 90 la provisional va hasta el final de la pista y pasa a 62 m de la
       * doble raya de la avioneta, y la que tomas, a dos: rodaba hasta ella, se
       * quedaba allí de frente a ti y a los 88 s la retiraba la red de los
       * atascos. La torre no ve tu raya: te ve rodar por la pista, y mientras
       * no hayas pasado una salida puedes cogerla.
       */
      if (aTiempo && tu.enTierra && tu.enLaPista) {
        const prevista = salidaPrevista(tu.saleDeLaPista.frenaEn);
        const boca = prevista[0];
        const eje = (p: EnElPlano) => enEjesDePista(p.x, p.z, runway.x, runway.z, runway.heading).along;
        if (boca && eje(tu.enTierra) < eje(boca) + PASA_A_TU_LADO && enElCamino(raya, prevista)) return TU;
      }
    }
    /*
     * **Y cualquiera de los del tráfico que aterriza**, igual, y hasta que
     * haya pasado por todo lo que él va a rodar, no solo por su doble raya:
     * el que llega aparca en los mismos puestos de los que sale el otro, y
     * soltado al pasar la raya se encontraban los dos en la plataforma, uno
     * esperando a que el otro se apartara. Medido en Concepción, con dos
     * avionetas: ninguno se movía ya.
     */
    // Cada veinte metros basta: lo que se mira es si se pasa a cuarenta.
    const suCalle = porDelanteDe(c.salida, 0, c.espera, PASA_A_TU_LADO / 2);
    for (const [m, b] of aviones) {
      if (m === matricula || !b.caminos?.enTierra || !llegando(b)) continue;
      if (dandoLaVuelta(b)) continue;
      /*
       * Parada en la W para que el tractor la meta en la GA 2, o ya metida (H162): lo que le queda de camino es el
       * empuje, lejos de la pista. La W se la reparten en tierra (`laWOcupada`); aquí, aparcada en el AG7, retenía para
       * siempre a la del AG4, cuya calle pasa a menos de `PASA_A_TU_LADO`.
       */
      const alPuesto = b.caminos.enTierra.alPuesto;
      if (alPuesto && b.marca.camino === b.caminos.llegada && b.recorrido >= alPuesto.parada - 0.5) continue;
      const metros = metrosAlUmbral(b);
      const enElSuelo = b.recorrido >= b.caminos.toca;
      const aTiempo = enElSuelo || (metros !== null && metros / b.marca.velocidad < plazo);
      if (!aTiempo) continue;
      const suya = suSalidaDeLaPista(b);
      if (enElCamino(raya, suya) || suCalle.some((p) => enElCamino(p, suya))) return m;
    }
    return null;
  };

  /**
   * **Cuánto falta para que la pista quede libre de los demás**, s, sin
   * contar a `sin`: el que aterriza con permiso, hasta que la deja —su final
   * y lo que rueda de la toma a la salida, `loQueRuedaHastaDejarla`—, y el que
   * la tiene para salir, hasta que se ha ido (`loQueLeQuedaEnLaPista`). Los
   * dos desde donde van y como se mueven, sin margen: el margen lo pone quien
   * compara (`hastaIrseDesdeLaRaya`). El que canta final sin
   * permiso no cuenta: o se le da, o se va al aire.
   *
   * **Menos al dejar rodar** a uno hacia su doble raya (`antesDe`, lo que te
   * falta a ti para el umbral): ahí cuenta también el que ha girado a su base
   * sin permiso todavía y cruzará el umbral antes que tú, con lo que tiene la
   * pista ocupada desde el umbral (`ocupaLaPista`). Dejar rodar se decide
   * antes que el permiso del otro, y el que rueda ya no vuelve a su puesto
   * (H135). El que va por el viento en cola no cuenta: no se sabe todavía si
   * irá delante de ti o dará su vuelta en la esquina (`retrasoPara`).
   *
   * **Y la estela de la salida de delante** (`laEstelaDeDelante`): una
   * avioneta detrás de un turbohélice no tiene la pista cuando éste la deja,
   * sino dos minutos después de que se haya ido al aire, y eso también lo
   * espera. Sin contarlo, en Concepción se dejaba rodar hasta la doble raya
   * de tu salida a una avioneta que la tendría «libre» a tiempo, y la estela
   * la dejaba allí mientras aterrizabas (H137).
   */
  const pistaLibreEn = (sin: string, antesDe: number | null = null): number =>
    Math.max(laPistaLibreEn(sin, antesDe), laEstelaDeDelante(sin));

  /** Ver `pistaLibreEn`: lo que falta para que la dejen libre, sin la estela. */
  const laPistaLibreEn = (sin: string, antesDe: number | null): number => {
    let espera = 0;
    for (const [m, b] of aviones) {
      const c = b.caminos;
      if (m === sin || !c) continue;
      const r = b.recorrido;
      if (b.marca.camino === c.llegada && r < c.fuera - 0.5 && (b.conPermiso || r >= c.toca - 0.5)) {
        const hastaTocar = (metrosAlUmbral(b) ?? 0) / Math.max(1, b.marca.velocidad);
        espera = Math.max(espera, hastaTocar + loQueRuedaHastaDejarla(b, c));
      } else if (
        antesDe !== null &&
        b.marca.camino === c.sinPermiso &&
        !b.tresSesenta &&
        r >= c.base - 0.5
      ) {
        const metros = metrosAlUmbral(b);
        const v = Math.max(1, b.marca.velocidad);
        const alUmbral = metros === null ? null : (metros - (c.toca - c.umbral)) / v;
        if (alUmbral !== null && alUmbral < antesDe)
          espera = Math.max(espera, alUmbral + (c.enTierra?.ocupa ?? DEJA_LA_PISTA));
      } else if (b.marca.camino === c.salida && encimaDeLaPista(b)) {
        espera = Math.max(espera, loQueLeQuedaEnLaPista(b, c));
      }
    }
    return espera;
  };

  /**
   * **Lo que le falta a `sin` para que la estela de la salida de delante le
   * deje salir**, s: la separación por estela (`separacionDeSalida`, Doc
   * 4444, 5.8.3.1) contada desde que el de delante se va al aire, que es lo
   * que mira la torre al darle la pista (`puedeSalirSinEsperarte`). El de
   * delante es el último que se fue, o el que está en la pista para salir y
   * todavía no ha despegado: a ése, lo que le queda para irse al aire.
   */
  const laEstelaDeDelante = (sin: string): number => {
    const estela = (aviones.get(sin)?.tipo ?? tipoDe(sin)).estela;
    let espera = 0;
    if (laUltimaSalida && laUltimaSalida.matricula !== sin)
      espera =
        separacionDeSalida(laUltimaSalida.estela, estela) - (reloj - laUltimaSalida.hora);
    for (const [m, b] of aviones) {
      const c = b.caminos;
      if (m === sin || !c?.enTierra || b.marca.camino !== c.salida || !encimaDeLaPista(b)) continue;
      if (b.recorrido >= c.enTierra.despega) continue;
      const separa = separacionDeSalida(b.tipo.estela, estela);
      if (!separa) continue;
      const vuela = Math.max(0, runway.length - b.tipo.carrera) / velocidadDeDespegue(b.tipo);
      espera = Math.max(espera, Math.max(0, loQueLeQuedaEnLaPista(b, c) - vuela) + separa);
    }
    return Math.max(0, espera);
  };

  /**
   * **Lo que rueda el que aterriza de la toma a dejar la pista libre**, s,
   * desde donde va: con el paso con que se mueve (`velocidadDe`), que con
   * calles es frenar como frena su tipo de la toma a la boca de su salida y
   * rodar de ahí hasta estar fuera del asfalto (`alAterrizar`). Por tramos de
   * cinco metros, a lo que va en la mitad de cada uno, como `ocupaLaPista`.
   *
   * Se contaba de la toma a la salida a catorce metros por segundo, el doble
   * del paso de calle, como cuenta «por arriba». Pero el que aterriza no rueda
   * a eso: un turbohélice toca a casi cincuenta y frena hasta diez y medio en
   * la boca, y en El Hierro la cuenta le daba de cinco a siete segundos de más
   * —95 contados y 88 reales, 119 y 114—. Con un margen de treinta segundos
   * fijos se tapaba; con el de lo que vuela quien llega de la decisión al
   * umbral (H127), la torre le pedía al JAZ 20 vueltas que sin darlas no
   * llevaban a nada (H128).
   */
  const loQueRuedaHastaDejarla = (b: Volando, c: Caminos): number => {
    const PASO = 5;
    let s = 0;
    for (let r = Math.max(b.recorrido, c.toca); r < c.fuera; r += PASO) {
      const tramo = Math.min(PASO, c.fuera - r);
      s += tramo / Math.max(0.5, velocidadDe(b, r + tramo / 2));
    }
    return s;
  };

  /**
   * **Lo que le queda al que sale y ya está en la pista hasta pasar su
   * final**, s, sin margen y desde donde está: remontando, el resto del
   * remonte, su carrera y lo que vuela; alineado, lo que le falta de verdad
   * (`loQueLeFaltaParaDejarla`), y nunca más que su carrera entera y lo que
   * vuela, que es lo que le queda parado.
   *
   * Se le contaba como si saliera otra vez de su doble raya: entrar y
   * alinearse, veinte segundos que ya había hecho, y la carrera entera aunque
   * fuera por la mitad o ya volando sobre el asfalto. En El Hierro, con uno
   * corriendo delante, la cuenta decía 53 s cuando le quedaban de 3 a 17, y la
   * torre pedía una vuelta por un segundo al que llegaba (H125).
   *
   * El tope, porque `loQueLeFaltaParaDejarla` cuenta cada tramo de veinticinco
   * metros a lo que va al empezarlo: recién alineado, a dos metros por segundo
   * el primero entero, y daba 41 s a uno al que le quedaban 32.
   */
  const loQueLeQuedaEnLaPista = (b: Volando, c: Caminos): number => {
    const t = c.enTierra;
    const vuela = Math.max(0, runway.length - b.tipo.carrera) / velocidadDeDespegue(b.tipo);
    const parado = tiempoDeCarrera(b.tipo) + vuela;
    if (t && b.recorrido >= t.eje - 1) return Math.min(loQueLeFaltaParaDejarla(b), parado);
    return segundosDeEntrar(c, b.recorrido) + segundosDeRemonte(c, b.recorrido) + parado;
  };

  /**
   * **Lo que tarda en irse uno que sale**, si se le da la pista ahora: hasta
   * su doble raya, lo que remonte, entrar, alinearse, correr y pasar el final
   * de la pista, con el margen de lo que vuelas tú de la decisión al umbral
   * (`margenDeTuVuelta`); lo que espera antes a que la dejen libre los
   * demás; y si ya está en ella. Es lo que comparan con tu llegada
   * `tapanTuSalida`, `enTuSalida` y `seVaAntesQueTu`, con `leDaTiempo`: una
   * cuenta sola, para que la torre no le dé la salida a uno y en el mismo paso
   * te mande al aire porque no se va a tiempo. Ver `flight/salida-tapada.ts`.
   */
  const loQueTardaEnIrse = (
    matricula: string,
    b: Volando,
    c: Caminos,
  ): LoQueTardaEnIrse & { readonly enLaPista: boolean } => {
    const hastaLaRaya = Math.max(0, c.espera - b.recorrido) / RUEDA_A;
    const remontado = Math.max(0, b.recorrido - c.espera);
    return {
      leHace: hastaLaRaya + hastaIrseDesdeLaRaya(b.tipo, c, remontado, false, margenDeTuVuelta()),
      espera: pistaLibreEn(matricula),
      hastaLaRaya,
      enLaPista: encimaDeLaPista(b),
    };
  };

  /**
   * **Si puedes dejar la pista sin pasar por esa doble raya**: otra salida, o
   * por otro lado, hasta tu puesto. Volando todavía, con la salida que
   * cogería cualquiera que frena donde vas a frenar, rodeando la raya si hay
   * por dónde —como rodea tu raya verde a un parado—; en el suelo, tu raya ya
   * está trazada y es la que es. Con calles para eso la torre retiene al que
   * sale en su doble raya y tú dejas la pista por otra (Doc 4444, 7.10.3.1
   * c); sin ellas, retenerle es cerrarte la salida. Se guarda por frenada y
   * raya: el buscador de calles no corre en cada paso.
   */
  const otraSalidaSin = (raya: Sitio): boolean => {
    const tu = opciones.quienJuega?.()?.saleDeLaPista;
    const suelo = opciones.tierra?.()?.suelo;
    if (!tu || !suelo || tu.porDonde.length > 1) return false;
    const metros = Math.round(tu.frenaEn / 50) * 50;
    const clave = `${metros}:${Math.round(raya.x)}:${Math.round(raya.z)}`;
    let hay = otraSalidaPrevista.get(clave);
    if (hay === undefined) {
      const camino =
        suelo.llegada(metros, undefined, { puntos: [raya], radio: PASA_A_TU_LADO })?.camino ?? [];
      const otra = camino.length > 1 ? porDelanteDe(camino, 0, Infinity, CADA_EN_LA_SALIDA) : [];
      hay = otra.length > 1 && !enElCamino(raya, otra);
      otraSalidaPrevista.set(clave, hay);
    }
    return hay;
  };
  /** Ver `otraSalidaSin`. */
  const otraSalidaPrevista = new Map<string, boolean>();

  /** Ver `Trafico.tapanTuSalida`. */
  const tapanTuSalida = (): QuienTapaTuSalida[] => {
    const tuya = tuSalida();
    if (tuya.length < 2) return [];
    const quienes: QuienTapaTuSalida[] = [];
    for (const [m, b] of aviones) {
      const c = b.caminos;
      if (!c || !haciaSuRaya(b)) continue;
      const raya = rayaDe(c);
      if (!raya || !enElCamino(raya, tuya)) continue;
      const tarda = loQueTardaEnIrse(m, b, c);
      quienes.push({
        matricula: m,
        ...tarda,
        // Solo hace falta para retenerle, que es con él fuera de la pista.
        teDejaOtra: !tarda.enLaPista && otraSalidaSin(raya),
      });
    }
    return quienes;
  };

  /** Si va a despegar y todavía no se ha alineado: rueda o espera en su doble raya. */
  const haciaSuRaya = (b: Volando): boolean => {
    const c = b.caminos;
    return (
      !!c?.enTierra &&
      b.marca.camino === c.salida &&
      b.recorrido < c.enTierra.eje - 1 &&
      !enSuPuesto(b)
    );
  };

  /**
   * **Si la torre lo tiene en su puesto**: con la marca de `RETENIDO`, el tope
   * en el puesto. No va hacia ninguna doble raya, ni hace cola en ninguna: está
   * aparcado con el motor en marcha esperando que le suelten, y eso es lo que
   * cuenta de él. Ver `RETENIDO` en `flight/radio.ts`.
   */
  const enSuPuesto = (b: Volando): boolean => {
    const c = b.caminos;
    return !!c && b.marca.camino === c.salida && b.marca.tope === 0;
  };

  /**
   * Si el sitio de una marca cae **encima de quien juega**: un avión que
   * todavía no se ve no puede aparecer ahí. Ver `noCabeTodavia`.
   */
  const encimaDeTi = (donde: Sitio | undefined): boolean => {
    const tu = opciones.quienJuega?.()?.enTierra;
    if (!tu || !donde) return false;
    return Math.hypot(donde.x - tu.x, donde.z - tu.z) < tu.separacion;
  };

  /**
   * **En qué anda, para sus luces.** Sale del camino que recorre y de por
   * dónde va en él, que es lo mismo que decide su velocidad: con calles, el
   * que llega toca, corre y rueda a su puesto; el que sale rueda, espera en
   * la doble raya, entra, se alinea y corre. Ver `lucesDelTrafico`.
   */
  const faseDeLuces = (quien: Volando): FaseDeLuces => {
    const c = quien.caminos;
    if (!c) return "volando";
    const r = quien.recorrido;
    const camino = quien.marca.camino;
    if (camino === c.llegada) {
      if (r < c.toca) return "volando";
      if (r < c.fuera) return "carrera";
      // En la parada de la W, con el motor parado, la mete el tractor (H162): no rueda, la llevan.
      const parada = c.enTierra?.alPuesto?.parada;
      if (parada !== undefined && r >= parada - 0.5) return "aparcado";
      return r >= largoDe(camino) - 0.5 ? "aparcado" : "rodando";
    }
    /*
     * Enganchado al tractor, con los motores parados hasta que se pide el
     * empuje; desde la baliza, con ella encendida y sin el foco de rodaje: no
     * rueda, le empujan. Ver `empujar`.
     */
    if (quien.remolque && camino === c.salida)
      // Remolcada hacia delante, con el motor parado hasta que le sueltan (H157): la hélice está delante del tractor.
      return quien.remolque.empuje.haciaDelante || (quien.paraEmpujar === null && quien.remolque.fase === "enganchado")
        ? "aparcado"
        : "esperando";
    if (camino === c.salida) {
      // Sin calles no hay eje apuntado en los tramos de tierra: es el tope de
      // «line up and wait», y de ahí el camino ya sube.
      const eje =
        c.enTierra?.eje || c.marcas["torre.lineUpWait"]?.tope || c.espera;
      const despega = c.enTierra?.despega || eje;
      // En su puesto esperando que le suelten: parado y con el motor en marcha.
      if (enSuPuesto(quien)) return "esperando";
      if (r < c.espera - 0.5) return "rodando";
      if (r < eje - 0.5) return quien.avanza ? "entrando" : "esperando";
      // En el eje y parado, esperando el permiso: ahí manda el tope.
      if (!quien.avanza && r < eje + 0.5) return "alineado";
      if (r < despega) return "carrera";
    }
    return "volando";
  };

  /** Enciende lo que toca en este instante. */
  const alumbrar = (quien: Volando): void =>
    quien.luces.paso(
      reloj,
      lucesDelTrafico(faseDeLuces(quien), quien.grupo.position.y),
    );

  /**
   * Si va **dando la vuelta**: subiendo de una frustrada —la orden de la torre
   * o la decisión sin permiso— camino de `lejos`, donde empieza la vuelta
   * siguiente. Ver `otraVuelta`.
   */
  const dandoLaVuelta = (quien: Volando): boolean => {
    const c = quien.caminos;
    if (!c) return false;
    const camino = quien.marca.camino;
    if (camino === c.sinPermiso) return quien.recorrido >= c.decide;
    return camino !== c.llegada && camino !== c.salida;
  };

  /**
   * **Y al acabar la frustrada, otra vuelta al circuito**, desde `lejos`, que
   * es donde acaban los caminos de irse al aire y donde empieza `llegada`: no
   * se mueve ni un metro.
   *
   * Se le retiraba ahí, en el aire, y la frecuencia —que en el guion de la
   * frustrada le hace cantar viento en cola otra vez— lo volvía a poner en su
   * marca, un kilómetro o dos más atrás por el mismo viento en cola. Quien
   * volaba ese tramo lo veía desaparecer y aparecer de frente: era una de las
   * dos veces que el banco del vuelo entero daba «un tráfico viene de frente».
   * Un avión que se va al aire vuelve al circuito y aterriza, que es lo que
   * cuenta la radio.
   */
  const otraVuelta = (quien: Volando): void => {
    const c = quien.caminos!;
    quien.marca = {
      camino: quien.conPermiso ? c.llegada : c.sinPermiso,
      metros: 0,
      velocidad: c.marcas["otro.enCola"]?.velocidad ?? quien.marca.velocidad,
    };
    quien.recorrido = 0;
    quien.enLaFila = false;
    // Hace lo que le mandaron: no es uno al que se ha dejado de nombrar.
    quien.olvidado = 0;
  };

  /**
   * **Y el tope que queda por detrás, donde está** (H160). La marca de `RETENIDO` es la de quien espera en su puesto,
   * con el tope en él. A la avioneta de la GA 2 se le decía ya fuera: el tractor la deja en la W, arranca, llama para
   * rodar y la torre la retiene. `sinSaltar` le dejaba el recorrido y le ponía el tope del puesto, y en el paso
   * siguiente volvía de golpe a él, sin tractor, donde la respuesta de la torre le enganchaba otro; y si la retenían
   * mientras la remolcaban, saltaba al soltarla. Un avión retenido espera donde está, y el que mueve el tractor, donde
   * le suelte: un pelo pasado el empuje, como en `empujar`. En su puesto, el tope sigue en él.
   */
  const sinTopeDetras = (quien: Volando, tope: number | undefined): number | undefined => {
    const e = quien.caminos?.enTierra?.empuje;
    const esta = e && empujando(quien) ? Math.max(quien.recorrido, e.hasta + PASADO_EL_REMOLQUE) : quien.recorrido;
    return tope !== undefined && tope < esta && esta >= 0.5 ? esta : tope;
  };

  /**
   * **Lo que dice quien ya se ve, dicho sin moverle de sitio**, o `null` si
   * su marca está en otro camino y no hay más remedio.
   *
   * Cada llamada ponía al avión en su marca, y eso a quien no se veía le
   * viene bien —está donde dice— pero a quien ya se ve le hace dar un salto:
   * cien metros del punto de espera al eje con «cleared for take-off», y hasta
   * dos kilómetros hacia atrás por el viento en cola al cantarlo después de
   * una frustrada. Un avión no salta. Si ya va por el camino de la llamada,
   * sigue donde está; si viene dando la vuelta, termina de darla y la llamada
   * espera —ver `todaviaNo`—; y en la vuelta, antes de la decisión, el camino
   * con permiso y el de sin él son el mismo.
   */
  const sinSaltar = (quien: Volando, marca: Marca): Marca | null => {
    const c = quien.caminos;
    if (dandoLaVuelta(quien)) return { ...quien.marca, metros: quien.recorrido };
    if (marca.camino === quien.marca.camino) return { ...marca, metros: quien.recorrido, tope: sinTopeDetras(quien, marca.tope) };
    const enVuelta = (camino: Sitio[]): boolean =>
      !!c && (camino === c.llegada || camino === c.sinPermiso);
    if (
      c &&
      enVuelta(marca.camino) &&
      enVuelta(quien.marca.camino) &&
      quien.recorrido < c.decide
    )
      return porSuCamino(c, { ...marca, metros: quien.recorrido }, quien.conPermiso);
    return null;
  };

  /**
   * **El puesto que tiene un avión del tráfico**, si tiene uno: el que sale, el
   * de su salida hasta que lo deja —empujado o rodando, una envergadura más
   * allá—; el que llega, el del final de su llegada, desde que se le dibuja
   * hasta que se retira. Ver `puestosDelTrafico`.
   */
  const puestoDe = (
    c: Caminos | null,
    camino: readonly Sitio[] | null,
    recorrido: number,
    tipo: TipoDeTrafico,
  ): EnElPlano | null => {
    const t = c?.enTierra;
    if (!c || !t) return null;
    /*
     * **Y el puesto es donde está su rueda de morro**, que es lo que para en el punto
     * (#191); el camino lo sigue el centro del avión, que queda por detrás. Ver
     * `world/rueda-de-morro.ts`.
     */
    const morro = MORRO_DEL_TRAFICO[tipo.id];
    if (camino === c.salida) {
      if (!(t.despega > 0) || recorrido > (t.empuje?.hasta ?? 0) + tipo.envergadura) return null;
      const p = c.salida[0];
      if (!p) return null;
      // Empujado, mira al edificio; de frente, el puesto le queda detrás, donde paró al llegar.
      const inicio = t.empuje?.trayectoria.poses[0];
      if (inicio) return ruedaDeMorroEn(p, inicio.rumbo, morro);
      const hacia = c.salida.find((q) => Math.hypot(q.x - p.x, q.z - p.z) > 1);
      // Y el que sale hacia delante sin dar la vuelta, con el puesto delante (H152).
      const vuelta = t.comoAparca ? 0 : Math.PI;
      return hacia ? ruedaDeMorroEn(p, Math.atan2(hacia.x - p.x, -(hacia.z - p.z)) + vuelta, morro) : { x: p.x, z: p.z };
    }
    if (!(t.boca > 0)) return null;
    const p = c.llegada[c.llegada.length - 1];
    const antes = c.llegada[c.llegada.length - 2];
    if (!p) return null;
    // Metida de espaldas en la GA 2 (H162): mira como la deja el tractor, y no hacia donde va el camino, que es hacia atrás.
    const metida = t.alPuesto?.trayectoria.poses.at(-1);
    if (metida) return ruedaDeMorroEn(p, metida.rumbo, morro);
    return antes ? ruedaDeMorroEn(p, Math.atan2(p.x - antes.x, -(p.z - antes.z)), morro) : { x: p.x, z: p.z };
  };

  /**
   * **Los puestos que ya son de alguien del tráfico**, menos el de `excepto`,
   * con la semiala de cada uno: lo que no puede coger otro. En un aeropuerto de
   * verdad cada puesto es de un avión, y los caminos de cada tipo se trazaban una
   * vez para todos: dos reactores salían del mismo puesto, y el turbohélice que
   * llegaba se metía en el que acababa de dejar el empujado, con el empujado
   * todavía en la calle de detrás.
   */
  const puestosDelTrafico = (excepto: Volando | null, semiala?: number): PuestosDeOtros => {
    const ocupados: { x: number; z: number; semiala: number }[] = [];
    for (const b of aviones.values()) {
      if (b === excepto) continue;
      const p = puestoDe(b.caminos, b.marca.camino, b.recorrido, b.tipo);
      if (p) ocupados.push({ ...p, semiala: b.tipo.envergadura / 2 });
    }
    return { semiala: semiala ?? (excepto ? excepto.tipo.envergadura / 2 : 0), ocupados };
  };

  /**
   * **Los caminos de uno nuevo, con un puesto que sea suyo.** Los del tipo, si
   * el puesto que le tocan —el de salida si sale, el de llegada si llega— está
   * libre de los demás; si no, se le trazan los suyos sin los puestos de los
   * demás. Solo se paga una búsqueda de caminos cuando hay choque.
   */
  const caminosConSuPuesto = (tipo: TipoDeTrafico, clave: string, matricula?: string): Caminos | null => {
    // El del banco, al puesto que pide y con los de los demás (H152): los del tipo van al que elige el juego.
    const pedido = matricula ? delBanco.get(matricula) : undefined;
    if (pedido) {
      const suyos = trazarAhora(tipo, undefined, { ...puestosDelTrafico(null, tipo.envergadura / 2), soloEn: pedido.puesto });
      if (suyos?.marcas[clave]) return suyos;
    }
    const c = caminosDe(tipo);
    const marca = c?.marcas[clave];
    if (!c || !marca) return c;
    // Y el tuyo, que puede haber cambiado desde que se trazaron los del tipo.
    const tuyo = opciones.tierra?.()?.tuPuesto;
    if (!aviones.size && !tuyo) return c;
    const deLosDemas = puestosDelTrafico(null, tipo.envergadura / 2);
    const deOtros = conTuPuesto(deLosDemas, tuyo, tipo)!;
    if (!deOtros.ocupados.length) return c;
    const p = puestoDe(c, marca.camino, marca.metros, tipo);
    // Y que no sea uno que la tabla no deja usar a la vez que uno de ellos (H106).
    const suelo = opciones.tierra?.()?.suelo;
    if (!p || (puestoLibre(p.x, p.z, deOtros) && !conUnoOcupado(suelo?.incompatiblesCon(p) ?? [], deOtros))) return c;
    // `trazar` le añade el tuyo.
    const suyos = trazarAhora(tipo, undefined, deLosDemas);
    return suyos?.marcas[clave] ? suyos : c;
  };

  /**
   * **Al ponerle en una marca**: si queda en su puesto de contacto, al principio
   * de su salida, se le engancha el tractor; si ya no va por la salida, se le
   * suelta. Lo que lleve empujado no se toca: una llamada a mitad del empuje
   * no lo devuelve al puesto. Ver `empujar`.
   */
  const engancharOSoltar = (quien: Volando): void => {
    const c = quien.caminos;
    const e = c?.enTierra?.empuje;
    const porLaSalida = !!c && quien.marca.camino === c.salida;
    // El que la mete de espaldas en la GA 2 al llegar (H162) es de su llegada: una llamada no lo suelta.
    const alPuesto = !!c?.enTierra?.alPuesto && quien.marca.camino === c.llegada;
    if (quien.remolque && !porLaSalida && !alPuesto) {
      guardarElTractor(quien);
      quien.remolque = null;
      quien.paraEmpujar = null;
      quien.zona = [];
    } else if (!quien.remolque && e && porLaSalida && quien.recorrido < 0.5) {
      /*
       * El de pasarela, con la suya; y la avioneta remolcada hacia delante hasta una calle (H157), con la de su
       * dibujo, que le da el tractor de cuna (`tractorPara`).
       */
      // Y el del power-back, con la de su dibujo, sin tractor (H166).
      const porPotencia = !!c.enTierra?.porPotencia;
      const batalla =
        pasarelaDelTrafico(quien.tipo)?.batalla ??
        (e.trayectoria.haciaDelante || porPotencia ? CUERPO_DEL_TRAFICO[quien.tipo.id].batalla : null);
      if (batalla === null) return;
      quien.remolque = new Remolque(e.trayectoria, {
        batalla,
        envergadura: quien.tipo.envergadura,
        rueda: MORRO_DEL_TRAFICO[quien.tipo.id].rueda,
        ...(porPotencia ? { sinVilo: true } : {}),
      });
      quien.remolque.porPotencia = porPotencia;
      quien.recorrido = 0;
      /*
       * **Y la remolcada espera ya enganchada, con el tractor delante** (H157), como quien juega en la GA 2: el
       * tractor de cuna tiene la rueda de morro desde que aparece. El de línea lo ve llegar con la baliza.
       */
      if (e.trayectoria.haciaDelante) {
        guardarElTractor(quien);
        quien.dibujoDelRemolque = new DibujoDelRemolque(quien.remolque.medidasDelTractor);
        grupo.add(quien.dibujoDelRemolque.grupo);
        const suelo = (porElCamino(quien.marca.camino, 0)?.sitio.y ?? cota + EN_TIERRA) - EN_TIERRA;
        quien.dibujoDelRemolque.poner(quien.remolque, () => suelo, 0);
      }
    }
  };

  /** Si tiene la calle cogida por el empuje: de la baliza al saludo. */
  const empujando = (q: Volando): boolean =>
    !!q.remolque && (q.paraEmpujar !== null || q.remolque.fase !== "enganchado") && !q.remolque.libre;

  /**
   * **Lo que barre el empuje desde donde va**: el tractor, el avión y su camino
   * de espaldas hasta donde se para, y la cola en ese sitio. Una línea por el
   * eje, cada pocos metros: quien pasa a la separación de ala de ella no toca
   * ni al avión ni al tractor.
   */
  const zonaDelEmpuje = (q: Volando): EnElPlano[] => {
    const r = q.remolque!;
    const t = r.tractor;
    const puntos: EnElPlano[] = [{ x: t.x, z: t.z }];
    const largo = r.empuje.largo;
    for (let s = r.empujado; s < largo; s += PASO_DEL_TRAMO) {
      const p = poseDelEmpuje(r.empuje, s);
      puntos.push({ x: p.x, z: p.z });
    }
    const fin = poseDelEmpuje(r.empuje, largo);
    const atras = vector(fin.rumbo + Math.PI);
    // La cola del dibujo, no la de un largo sacado de la batalla. Ver `CUERPO_DEL_TRAFICO`.
    const cola = CUERPO_DEL_TRAFICO[q.tipo.id].cola;
    puntos.push({ x: fin.x, z: fin.z }, { x: fin.x + atras.x * cola, z: fin.z + atras.z * cola });
    return puntos;
  };

  /** A qué distancia está un punto de una línea, m. */
  const aLaLinea = (p: EnElPlano, linea: readonly EnElPlano[]): number => {
    let d = Infinity;
    for (let i = 1; i < linea.length; i++) {
      const a = linea[i - 1]!;
      const b = linea[i]!;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const l2 = dx * dx + dz * dz;
      const k = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2)) : 0;
      d = Math.min(d, Math.hypot(a.x + dx * k - p.x, a.z + dz * k - p.z));
    }
    return d;
  };

  /** El puesto del que sale empujado: el punto en el que está su rueda de morro. */
  const puestoDelEmpuje = (q: Volando): EnElPlano | null => {
    const p = q.remolque?.empuje.poses[0];
    return p ? ruedaDeMorroEn(p, p.rumbo, MORRO_DEL_TRAFICO[q.tipo.id]) : null;
  };

  /** Los puestos en los que no se maniobra a la vez que en este (H97), por su punto: se pregunta en cada fotograma. */
  const alLadoDe = new Map<string, readonly EnElPlano[]>();
  const deAlLado = (puesto: EnElPlano | null): readonly EnElPlano[] => {
    if (!puesto) return [];
    const clave = `${puesto.x.toFixed(0)},${puesto.z.toFixed(0)}`;
    let hecho = alLadoDe.get(clave);
    if (!hecho) {
      const suelo = opciones.tierra?.()?.suelo;
      if (!suelo) return [];
      alLadoDe.set(clave, (hecho = suelo.nuncaALaVezCon(puesto)));
    }
    return hecho;
  };

  /** Quién del tráfico maniobra en uno de esos puestos: le empujan de él, o está entrando. */
  const quienManiobraEn = (sitios: readonly EnElPlano[], salvo: Volando | null): QuienManiobra | null => {
    if (!sitios.length) return null;
    const enUno = (p: EnElPlano, cerca: number) => sitios.some((s) => Math.hypot(p.x - s.x, p.z - s.z) < cerca);
    for (const [matricula, b] of aviones) {
      if (b === salvo) continue;
      const deDonde = empujando(b) ? puestoDelEmpuje(b) : null;
      if (deDonde && enUno(deDonde, EN_ESE_PUESTO)) return { matricula, sale: true };
      const c = b.caminos;
      if (!c || b.marca.camino !== c.llegada || !porLasCalles(b)) continue;
      const queda = largoDe(c.llegada) - b.recorrido;
      const fin = c.llegada[c.llegada.length - 1];
      // El camino acaba con la rueda de morro en el punto del puesto, y el centro por detrás.
      if (fin && queda > 0.5 && queda < ENTRANDO_EN_SU_PUESTO && enUno(fin, EN_ESE_PUESTO + MORRO_DEL_TRAFICO[b.tipo.id].rueda))
        return { matricula, sale: false };
    }
    return null;
  };

  /**
   * **Si en los puestos de al lado en los que no se puede a la vez no maniobra nadie** (H97): ni otro del tráfico,
   * ni tú, empujado o entrando. «Simultaneous arrival/departure manoeuvres from adjacent stands (…) are
   * incompatible»: el otro espera su permiso. Es lo que no ve la zona que barre: las alas no llegan a tocarse, y
   * aun así no se hace.
   */
  const sinNadieAlLado = (q: Volando, tu: EnTierra | null): boolean => {
    const sitios = deAlLado(puestoDelEmpuje(q));
    if (!sitios.length) return true;
    if (quienManiobraEn(sitios, q)) return false;
    /*
     * **Ni con uno que viene al de al lado por la calle por la que éste va a salir** (H156): entra él primero, y luego se
     * empuja. Por la 25 de Tenerife Sur el del G2 sale hacia el este por la calle por la que llega el otro al J1, y
     * empujándolo antes, al soltarle el tractor uno de los dos estaba en el camino del otro: el que llegaba entraba con
     * el suelto delante, o se quedaban mirándose.
     */
    const e = q.caminos?.enTierra?.empuje;
    const salida = e && q.caminos ? porDelanteDe(q.caminos.salida, e.hasta, q.caminos.enTierra!.eje) : [];
    if (salida.length > 1)
      for (const b of aviones.values()) {
        const c = b.caminos;
        if (b === q || !c || b.marca.camino !== c.llegada) continue;
        const suyo = suPuestoAlLlegar(b, c);
        if (!suyo || !sitios.some((s) => Math.hypot(suyo.x - s.x, suyo.z - s.z) < EN_ESE_PUESTO)) continue;
        const queda = porDelanteDe(c.llegada, Math.max(b.recorrido, c.fuera), largoDe(c.llegada));
        const separacion = (b.tipo.envergadura + q.tipo.envergadura) / 2 + MARGEN_DE_ALA;
        if (tramoDeFrente(queda, salida, separacion)) return false;
      }
    if (!tu) return true;
    const fin = tu.ruta?.[tu.ruta.length - 1];
    return !sitios.some(
      (s) =>
        (tu.maniobra && Math.hypot(tu.maniobra.x - s.x, tu.maniobra.z - s.z) < EN_ESE_PUESTO) ||
        (fin &&
          Math.hypot(fin.x - s.x, fin.z - s.z) < EN_ESE_PUESTO &&
          Math.hypot(tu.x - s.x, tu.z - s.z) < ENTRANDO_EN_SU_PUESTO),
    );
  };

  /**
   * **Lo que rueda el que llega, sin entrar en su puesto con uno empujado en el de al lado** (H98). La regla es la
   * misma al llegar —«Simultaneous arrival/departure manoeuvres from adjacent stands (…) are incompatible», casilla
   * 20.3.2.2 de Tenerife Sur— y solo la cumplía el que sale: no le empujaban con otro entrando, pero con el empuje ya
   * en marcha el que llega seguía hasta donde lo paraba lo que barre, que entre esos puestos no llega a tocarle.
   *
   * Espera en la calle antes de los metros de entrar (`ENTRANDO_EN_SU_PUESTO`), y quien ya está en ellos, entra. Mira
   * solo al que ya empujan —y a ti, desde que pides el tractor hasta que el avión es tuyo—, no al que está enganchado
   * sin permiso: ése espera por él, y los dos no se esperan. Con su red, `ESPERA_AL_DE_AL_LADO`.
   *
   * **Y al que empujaban, ya suelto, hasta que se aleja de su puesto lo mismo** (H156), como quien juega
   * (`antesDeEntrar` en `plan-de-vuelo.ts`): arranca a rodar desde donde le dejó el tractor, que es la calle de
   * delante de los dos puestos, y esperando solo al empuje el que llega entraba en cuanto el tractor soltaba, con el
   * reactor todavía delante. Solo si le vio empujar rodando hacia su puesto (`empujesVistos`): si no, es uno que rueda.
   */
  const antesDelDeAlLado = (m: string, quien: Volando, quiere: number, tu: EnTierra | null, dt: number): number => {
    const c = quien.caminos;
    if (!c || quien.marca.camino !== c.llegada) return quiere;
    const sitios = deAlLado(suPuestoAlLlegar(quien, c));
    if (!sitios.length) return quiere;
    const enUno = (p: EnElPlano | null | undefined) =>
      !!p && sitios.some((s) => Math.hypot(p.x - s.x, p.z - s.z) < EN_ESE_PUESTO);
    let empujan = enUno(tu?.maniobra);
    for (const b of aviones.values())
      if (b !== quien && empujando(b) && enUno(puestoDelEmpuje(b))) {
        empujan = true;
        quien.empujesVistos.add(b);
      }
    for (const [mb, b] of aviones)
      if (!quien.empujesVistos.has(b) || empujando(b)) continue;
      else if (!b.salioDe || !enUno(b.salioDe)) quien.empujesVistos.delete(b);
      // Si el tramo de calle que comparten ya es suyo, el suelto le espera a él: entra, que si no se miran.
      else if (tramoDe.get([m, mb].sort().join("|")) !== m) empujan = true;
    if (!empujan || quien.esperaAlLado >= ESPERA_AL_DE_AL_LADO) return quiere;
    const libre = largoDe(c.llegada) - ENTRANDO_EN_SU_PUESTO - 1 - quien.recorrido;
    if (libre < -1 || libre > quiere + FRENA_PARA_ENTRAR) return quiere;
    const puede = antesDe(libre, quiere, dt);
    if (puede < quiere - 1e-6) quien.esperaAlLado += dt;
    return puede;
  };

  /** El punto del puesto al que llega uno: su camino acaba con la rueda de morro en él y el centro por detrás. */
  const suPuestoAlLlegar = (quien: Volando, c: Caminos): EnElPlano | null => {
    const b = c.llegada[c.llegada.length - 1];
    const a = c.llegada[c.llegada.length - 2];
    if (!a || !b) return null;
    return ruedaDeMorroEn(b, Math.atan2(b.x - a.x, -(b.z - a.z)), MORRO_DEL_TRAFICO[quien.tipo.id]);
  };

  /**
   * **Si la calle está libre para empujar**: nadie en lo que va a barrer, ni a
   * punto de pasar por ello. Es lo que mira el control de tierra antes de decir
   * «pushback approved»: el que rueda por detrás del puesto pasa primero. Quien
   * está parado esperando no cuenta como a punto de pasar, que si espera por
   * éste se esperarían los dos para siempre.
   *
   * **Y tú pasas primero por toda la raya que te han dado**, no solo por los
   * metros de los próximos segundos. Un empuje coge la calle mucho más que
   * eso —el empuje a paso de persona y, parado, el freno, soltar el tractor y
   * el saludo: unos cuarenta segundos más— y al acabar el avión mira hacia
   * donde va a rodar, que puede ser tu calle de frente. En Los Rodeos por la
   * 12, con la R recta y la raya a treinta nudos, llegabas antes que el
   * saludo: tu raya cortada por lo que barría y él esperando a su tractor, los
   * dos parados y mirándoos, hasta que el saludo lo soltaba de frente a ti y
   * tenía que recular. Tu raya es un camino que el control ya te ha dado (ver
   * `EnTierra.ruta`), y no se autoriza un remolque que lo barre. Tu raya no
   * espera por él —mientras está enganchado no reserva nada—, así que esto no
   * deja a nadie esperando al otro.
   */
  const calleLibreParaEmpujar = (q: Volando, tu: EnTierra | null): boolean => {
    if (!sinNadieAlLado(q, tu)) return false;
    // Y la de la GA 2, con la W libre (H162): ni quien juega en ella ni uno que llega a ella, ya cerca.
    if (q.remolque?.empuje.haciaDelante && laWOcupada(q, tu, true)) return false;
    const zona = zonaDelEmpuje(q);
    if (tu) {
      if (aLaLinea(tu, zona) < tu.separacion) return false;
      if (tu.porDondeVa.some((p) => aLaLinea(p, zona) < tu.separacion)) return false;
      if (tu.ruta?.some((p) => aLaLinea(p, zona) < tu.separacion)) return false;
    }
    for (const b of aviones.values()) {
      if (b === q || !porTierra(b)) continue;
      const separacion = (q.tipo.envergadura + b.tipo.envergadura) / 2 + MARGEN_DE_ALA;
      if (aLaLinea(b.grupo.position, zona) < separacion) return false;
      if (b.zona.length && b.zona.some((p) => aLaLinea(p, zona) < separacion)) return false;
      if (!b.avanza || !porLasCalles(b)) continue;
      const delante = porDelanteDe(b.marca.camino, b.recorrido, b.recorrido + MIRA_ANTES_DE_EMPUJAR);
      if (delante.some((p) => aLaLinea(p, zona) < separacion)) return false;
    }
    return true;
  };

  /**
   * **Empujado por el tractor**, de su puesto de contacto a la calle, con las
   * mismas piezas que el vuelo de pasaje: con permiso para rodar —su tope ya no
   * es el puesto—, un tractor libre y la calle libre, se enciende la baliza; a
   * los tres segundos empuja, a paso de persona; los motores se arrancan
   * empujando, así que al acabar no se espera a nadie; y con el saludo de la
   * persona de tierra el avión es de sus pilotos y rueda hacia delante por su
   * camino. Mientras tanto no rueda por sí mismo ni cede a nadie: lo mueve el
   * tractor, y lo que barre es suyo. Ver `Remolque` en `remolque.ts` y el ADR 0025.
   */
  const empujar = (
    quien: Volando,
    c: Caminos,
    tope: number,
    tu: EnTierra | null,
    dt: number,
  ): void => {
    const r = quien.remolque!;
    const e = c.enTierra?.empuje;
    if (!e) {
      quien.remolque = null;
      return;
    }
    if (r.fase === "enganchado") {
      if (quien.paraEmpujar === null) {
        let tractores = 0;
        // Los de los puestos: el del que se aparta de tu calle es otro, ver `tractorDelQueSeAparta`.
        for (const b of aviones.values()) if (b !== quien && b.dibujoDelRemolque && b.remolque) tractores++;
        /*
         * **El del power-back, con el permiso de la torre** (H166): lo pide al decir que sale y se mueve cuando la torre
         * se lo da (`autorizarElPowerBack`), o, si la frecuencia no llega a decirlo, pasada su red. Sin tractor que
         * contar.
         */
        const puede = r.porPotencia
          ? quien.powerBackAutorizado || (quien.pidioElPowerBack !== null && reloj - quien.pidioElPowerBack >= RED_DEL_POWER_BACK)
          : tractores < TRACTORES_A_LA_VEZ;
        if (r.porPotencia && tope > 0.5 && quien.pidioElPowerBack === null) quien.pidioElPowerBack = reloj;
        if (tope > 0.5 && puede && calleLibreParaEmpujar(quien, tu)) {
          quien.paraEmpujar = r.porPotencia ? DE_PERMISO_A_MOVERSE : BALIZA_ANTES;
          quien.zona = zonaDelEmpuje(quien);
          quien.salioDe = puestoDelEmpuje(quien);
          // El de la remolcada ya está, desde que apareció (H157). Y el del power-back no lleva (H166).
          if (!quien.dibujoDelRemolque && !r.porPotencia) {
            quien.dibujoDelRemolque = new DibujoDelRemolque(r.medidasDelTractor);
            grupo.add(quien.dibujoDelRemolque.grupo);
          }
        }
      } else {
        quien.paraEmpujar -= dt;
        if (quien.paraEmpujar <= 0) r.empezar();
      }
    }
    /*
     * La tripulación arranca los motores empujando: al acabar no se espera a nadie. La avioneta remolcada hacia
     * delante, no: arranca suelta (H157), y el tractor no la espera (`esperaLosMotores`, que no se pone).
     */
    r.motoresEnMarcha = !r.empuje.haciaDelante;
    r.paso(dt);
    // El señalero del power-back, desde que lo pide (H166): marcha atrás empujando, alto al frenar.
    if (r.porPotencia && quien.pidioElPowerBack !== null) {
      quien.senalero ??= senaleroDelPowerBack(quien, r);
      quien.senalero?.guiar(r.fase === "empujando" ? "atras" : r.fase === "frenado" ? "alto" : null);
      quien.senalero?.paso(dt, { x: 0, z: 0, velocidad: 0, enElSuelo: true }, false);
    }
    quien.recorrido = Math.min(e.hasta, (r.empujado / Math.max(1e-6, r.empuje.largo)) * e.hasta);
    const suelo = (porElCamino(quien.marca.camino, quien.recorrido)?.sitio.y ?? cota + EN_TIERRA) - EN_TIERRA;
    quien.dibujoDelRemolque?.poner(r, () => suelo, dt);
    if (r.libre) {
      guardarElTractor(quien);
      quien.remolque = null;
      quien.paraEmpujar = null;
      quien.zona = [];
      // La remolcada arranca ahora, suelta, y de aquí cuenta su rato de poner en marcha (H158).
      if (r.empuje.haciaDelante) quien.sueltaEn = reloj;
      // Un pelo pasado el empuje, que en su último punto el camino aún mira hacia atrás.
      quien.recorrido = Math.min(e.hasta + PASADO_EL_REMOLQUE, tope);
    }
    quien.cedido = 0;
    quien.atascado = 0;
    quien.aguarda = 0;
  };

  /**
   * **En la parada de la W, el tractor de cuna delante del morro** (H162), como a quien juega desde la H159: para,
   * apaga, y se la engancha. Empuja a los `APAGA_Y_ENGANCHA` segundos, con el motor parado.
   *
   * **Y el tractor viene rodando** (H163), como a quien juega: de donde espera en la GA 2 hasta delante del morro, y
   * recula hasta la rueda; empuja cuando se ha enganchado y han pasado los `APAGA_Y_ENGANCHA`. Si por donde viene pisa fuera del
   * pavimento o pasa por encima de alguien aparcado, aparece enganchado, como antes.
   */
  const engancharAlLlegar = (quien: Volando, empuje: Empuje): void => {
    guardarElTractor(quien);
    const medidas = {
      batalla: CUERPO_DEL_TRAFICO[quien.tipo.id].batalla,
      envergadura: quien.tipo.envergadura,
      rueda: MORRO_DEL_TRAFICO[quien.tipo.id].rueda,
    };
    const fin = empuje.poses[empuje.poses.length - 1]!;
    const viene = opciones.tierra?.()?.suelo.tractorQueViene?.(fin) ?? null;
    quien.remolque = new Remolque(empuje, medidas, null, viene ? { desde: viene.desde, recula: RECULA_EN_LA_CALLE } : null);
    if (viene && !viene.vale(quien.remolque.caminoHastaLaRueda)) quien.remolque = new Remolque(empuje, medidas);
    quien.paraEmpujar = APAGA_Y_ENGANCHA;
    quien.dibujoDelRemolque = new DibujoDelRemolque(quien.remolque.medidasDelTractor);
    grupo.add(quien.dibujoDelRemolque.grupo);
    const suelo = (porElCamino(quien.marca.camino, quien.recorrido)?.sitio.y ?? cota + EN_TIERRA) - EN_TIERRA;
    quien.dibujoDelRemolque.poner(quien.remolque, () => suelo, 0);
  };

  /**
   * **Y la mete de espaldas hasta su puesto** (H162): de la parada de la W por el empuje de `remolqueDesdeSuCalle`, con el
   * motor parado. Lo que anda el tractor es lo que anda en el camino, que sigue el empuje hasta el puesto; al soltarla,
   * aparcada al final, como los demás que llegan.
   */
  const meterDeEspaldas = (quien: Volando, c: Caminos, dt: number): void => {
    const r = quien.remolque!;
    const al = c.enTierra?.alPuesto;
    if (!al) {
      guardarElTractor(quien);
      quien.remolque = null;
      return;
    }
    /*
     * Los `APAGA_Y_ENGANCHA` cuentan desde que para, también mientras el tractor viene (H163): apaga mientras llega, y
     * empuja en cuanto se ha enganchado, si ya pasaron.
     */
    if (quien.paraEmpujar !== null) {
      quien.paraEmpujar -= dt;
      if (quien.paraEmpujar <= 0 && r.fase === "enganchado") {
        quien.paraEmpujar = null;
        r.empezar();
      }
    }
    r.motoresEnMarcha = false;
    r.paso(dt);
    const largo = al.hasta;
    quien.recorrido = al.parada + (r.empujado / Math.max(1e-6, r.empuje.largo)) * (largo - al.parada);
    const suelo = (porElCamino(quien.marca.camino, quien.recorrido)?.sitio.y ?? cota + EN_TIERRA) - EN_TIERRA;
    quien.dibujoDelRemolque?.poner(r, () => suelo, dt);
    if (r.libre) {
      guardarElTractor(quien);
      quien.remolque = null;
      quien.recorrido = largo;
    }
    quien.cedido = 0;
    quien.atascado = 0;
    quien.aguarda = 0;
  };

  /**
   * **Si la W está cogida** (H162): es de una sola mano y solo lleva a la GA 2. La tiene quien está en ella, rodando,
   * parado o empujado; el que sale de la GA 2 desde que se enciende su baliza hasta que arranca suelto; el otro que llega
   * a ella desde que ha pasado por donde se espera; y quien juega, en ella o saliendo de un puesto de la GA 2 con el
   * tractor. Para la que va a salir, el que llega la coge desde que toma tierra (`desdeLaToma`): la calle por la que se
   * entra en la W es la misma por la que se sale de ella, y el que esperaba a entrar se quedaba de frente con la que
   * salía (la mesa de la H162, sin la torre). El remolque se espera en el puesto, y no fuera de la W.
   */
  const laWOcupada = (quien: Volando, tu: EnTierra | null, desdeLaToma = false): boolean => {
    const suelo = opciones.tierra?.()?.suelo;
    const enLaW = (p: EnElPlano, conSusPuestos = false) => !!suelo?.enLaCalleDelTractor?.(p, conSusPuestos);
    if (tu && (enLaW(tu) || (tu.maniobra && enLaW(tu.maniobra, true)))) return true;
    for (const b of aviones.values()) {
      if (b === quien || !porTierra(b)) continue;
      const c2 = b.caminos;
      if (enLaW(b.grupo.position)) return true;
      if (!c2) continue;
      const al = c2.enTierra?.alPuesto;
      // Hasta la parada; de ahí, mientras se la empuja en ella, la tiene por estar en ella (arriba).
      const desde = desdeLaToma ? c2.toca : al ? al.enLaCalle - ANTES_DE_LA_W : 0;
      if (al && b.marca.camino === c2.llegada && b.recorrido > desde - 1e-3 && b.recorrido < al.parada - 1e-3)
        return true;
      if (c2.enTierra?.empuje?.trayectoria.haciaDelante && b.marca.camino === c2.salida && (empujando(b) || arrancandoSuelta(b))) return true;
    }
    return false;
  };

  /**
   * **El tractor del que se aparta de tu calle empujado** (H144), enganchado a su
   * rueda de morro desde que empieza a apartarse hasta que has pasado, con la
   * persona al lado. Se empujaba sin tractor: un avión yendo hacia atrás solo,
   * que es lo que no hace ninguno. El que cabe girando no lo lleva: da la vuelta
   * y rueda. Ver `cabeGirando`.
   */
  const tractorDelQueSeAparta = (quien: Volando, antes: number, dt: number): void => {
    if (quien.recula === null || quien.daLaVuelta) {
      if (quien.dibujoDelRemolque) guardarElTractor(quien);
      return;
    }
    const donde = porElCamino(quien.marca.camino, quien.recorrido);
    if (!donde) return;
    const batalla = CUERPO_DEL_TRAFICO[quien.tipo.id].batalla;
    if (!quien.dibujoDelRemolque) {
      quien.dibujoDelRemolque = new DibujoDelRemolque(tractorPara(batalla));
      grupo.add(quien.dibujoDelRemolque.grupo);
    }
    const postura = empujandoHaciaAtras(
      { x: donde.sitio.x, z: donde.sitio.z, rumbo: donde.rumbo },
      { batalla, rueda: MORRO_DEL_TRAFICO[quien.tipo.id].rueda },
      quien.recorrido < antes - 1e-4,
    );
    const suelo = donde.sitio.y - EN_TIERRA;
    quien.dibujoDelRemolque.poner(postura, () => suelo, dt);
  };

  /** El tractor y la persona, fuera: ya no hacen falta. */
  const guardarElTractor = (quien: Volando): void => {
    quien.dibujoDelRemolque?.quitar();
    quien.dibujoDelRemolque = null;
    // Y el señalero del power-back, que se va con él (H166).
    const s = quien.senalero;
    if (s) {
      grupo.remove(s.grupo);
      s.grupo.traverse((o) => {
        if (o instanceof Mesh) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
        }
      });
      quien.senalero = null;
    }
  };

  /**
   * **El señalero del power-back del tráfico** (H166): como el de quien juega, fuera, delante del avión y a su
   * izquierda, donde lo ve el comandante (OACI, Anexo 2, apéndice 1, nota 1), mirándole. Lo guía hacia atrás con la seña
   * 13 y lo para con el alto; suelto el avión, se va con él (`guardarElTractor`). Ver `Senalero.guiar`.
   */
  const senaleroDelPowerBack = (quien: Volando, r: Remolque): Senalero | null => {
    const p0 = r.empuje.poses[0];
    if (!p0) return null;
    const rueda = ruedaDeMorroEn(p0, p0.rumbo, MORRO_DEL_TRAFICO[quien.tipo.id]);
    const atras = vector(p0.rumbo + Math.PI);
    const suelo = (porElCamino(quien.marca.camino, 0)?.sitio.y ?? cota + EN_TIERRA) - EN_TIERRA;
    const s = new Senalero();
    s.colocar([rueda.x, rueda.z], [rueda.x + atras.x * 10, rueda.z + atras.z * 10], () => suelo, AL_LADO_DEL_POWER_BACK);
    s.guiar(null);
    grupo.add(s.grupo);
    return s;
  };

  const quitar = (matricula: string, quien: Volando): void => {
    guardarElTractor(quien);
    grupo.remove(quien.grupo);
    quien.luces.dispose();
    aviones.delete(matricula);
    for (const q of aviones.values()) q.empujesVistos.delete(quien);
    retenidoPorDelante.delete(matricula);
    vistoPorDelante.delete(matricula);
    for (const par of [...tramoDe.keys()])
      if (par.split("|").includes(matricula)) tramoDe.delete(par);
  };

  /*
   * ── **Uno detrás de otro, y uno en la pista** ─────────────────────────────
   *
   * Cada llamada ponía a cada avión en su marca y cada tipo volaba su propio
   * circuito, así que dos llegadas podían coincidir en la misma final: el
   * turbohélice entraba en la suya a trescientos metros del reactor que
   * bajaba por la suya, y en la carta se veían dos o tres aviones entrando a
   * la vez en la pista. Nadie los ponía en fila.
   *
   * Lo que hace un control de verdad es eso: separar las llegadas —un par de
   * minutos, tres millas como poco— y no dejar que el siguiente cruce el
   * umbral hasta que el anterior ha dejado la pista. Aquí se hace en la
   * esquina de la base, que es donde quien llega decide si gira: si girando
   * ya no quedaría su hueco, da un tres sesenta hacia fuera y vuelve a mirar.
   * Y en la decisión, si la pista sigue ocupada, al aire.
   */

  /**
   * Si un punto cae sobre la pista vista desde arriba: entre sus dos puntas
   * y a menos de `CORREDOR_DE_LA_PISTA` del eje. Ver `encimaDeLaPista`.
   */
  const rumboDeLaPista = (runway.heading * Math.PI) / 180;
  const sobreElAsfalto = (p: { x: number; z: number }): boolean => {
    const dx = p.x - runway.x;
    const dz = p.z - runway.z;
    const along = dx * Math.sin(rumboDeLaPista) - dz * Math.cos(rumboDeLaPista);
    const across = dx * Math.cos(rumboDeLaPista) + dz * Math.sin(rumboDeLaPista);
    return (
      Math.abs(along) <= runway.length / 2 && Math.abs(across) < CORREDOR_DE_LA_PISTA
    );
  };

  /**
   * **Si está encima de la pista**: posado sin haberla dejado, o saliendo
   * desde que pasa su doble raya hasta que **pasa el final de la pista o
   * vira**.
   *
   * El que salía la soltaba al tener las ruedas en el aire, y eso no es lo
   * de verdad: quien llega no cruza el umbral hasta que el que salió antes
   * ha pasado el final de la pista en uso o ha empezado a virar (OACI,
   * PANS-ATM 7.10). Con la regla de las ruedas, la torre te daba la verde
   * —y a la altura de decisión no te mandaba al aire— con el otro a diez
   * metros sobre el asfalto, delante del morro, que desde la final y de
   * noche es un avión en la pista: «tengo un avión en la pista y nadie me
   * dice que frustre», en Gando.
   */
  const encimaDeLaPista = (quien: Volando): boolean => {
    const c = quien.caminos;
    if (!c) return false;
    const r = quien.recorrido;
    const camino = quien.marca.camino;
    if (camino === c.llegada) return r >= c.toca - 0.5 && r < c.fuera - 0.5;
    if (camino === c.salida) {
      if (r <= c.espera + 0.5) return false;
      const despega = c.enTierra?.despega ?? 0;
      if (despega > 0 ? r < despega : quien.grupo.position.y - cota < 10) return true;
      return sobreElAsfalto(quien.grupo.position);
    }
    return false;
  };


  /**
   * Si hay alguien encima de la pista **que no sea `matricula`**: otro
   * dibujado, o quien juega.
   */
  const pistaOcupadaPorOtro = (matricula: string | null): boolean => {
    for (const [m, b] of aviones) if (m !== matricula && encimaDeLaPista(b)) return true;
    return !!opciones.quienJuega?.()?.enLaPista;
  };

  /**
   * **Lo que le falta para dejar la pista**, s: al que aterriza, frenar y salir
   * por su calle; al que sale y ya corre, irse al aire y pasar el final de ella.
   * `Infinity` si no se sabe: alineado sin su salida, remontando, o parado.
   */
  const loQueLeFaltaParaDejarla = (b: Volando): number => {
    const c = b.caminos;
    if (!c || b.quieto > 1 || b.recula !== null) return Infinity;
    let fin = c.fuera;
    if (b.marca.camino === c.salida) {
      const t = c.enTierra;
      const despega = t?.despega ?? 0;
      if (!t || despega <= 0 || b.recorrido < t.eje - 1) return Infinity;
      if ((b.marca.tope ?? Infinity) < despega) return Infinity;
      const alIrse = porElCamino(c.salida, despega)?.sitio;
      if (!alIrse) return Infinity;
      fin = despega + Math.max(0, runway.length / 2 - enLaPistaDe(alIrse).along);
    }
    let s = 0;
    for (let r = b.recorrido; r < fin && s < NO_SE_CUENTA_MAS; r += CADA_AL_DEJARLA)
      s += Math.min(CADA_AL_DEJARLA, fin - r) / Math.max(1, velocidadDe(b, r));
    return s < NO_SE_CUENTA_MAS ? s : Infinity;
  };

  /** Lo que te falta, saliendo, para pasar el final de la pista, s. */
  const pasasElFinal = (sale: TuSalida): number =>
    sale.enElAire +
    Math.max(0, runway.length - sale.carrera) /
      Math.max(15, sale.velocidad * FRENAS_EN_EL_CIRCUITO[1]!);

  /**
   * **Y lo que te falta a ti**, si sales: hasta tener las ruedas en el aire y
   * de ahí al final de la pista; o si acabas de irte al aire, hasta pasarlo.
   * Quien llega no cruza el umbral hasta que el que salió ha pasado el final de
   * la pista en uso o ha empezado a virar (OACI, Doc 4444, 7.10.1). Aterrizado,
   * no se sabe: en una pista cada cual frena y sale como sabe.
   */
  const loQueTeFaltaParaDejarla = (): number => {
    const tu = opciones.quienJuega?.();
    if (!tu) return 0;
    if (tu.sale?.conLaPista) return pasasElFinal(tu.sale);
    if (tu.enLaPista) return Infinity;
    const camino = tu.alUmbral == null ? tu.porDondeVuela?.() : null;
    const [aqui, luego] = [camino?.[0], camino?.[1]];
    if (!aqui || !luego || !sobreElAsfalto(aqui)) return 0;
    const [a, b] = [enLaPistaDe(aqui), enLaPistaDe(luego)];
    // Cruzándola, o en el viento en cola, no la ocupas.
    if (b.along - a.along <= Math.abs(b.across - a.across)) return 0;
    return (runway.length / 2 - a.along) / Math.max(15, tu.velocidad ?? VUELA_A);
  };

  /**
   * **Lo que falta para que la pista quede libre de los demás**, s: de los que
   * la ocupan y, para quien llega, de los que van delante de él en la final.
   * Cero, libre. Para uno del tráfico, contigo; para ti, sin ti.
   */
  const libreDentroDe = (para: Volando | null, alUmbral: number): number => {
    let falta = para ? loQueTeFaltaParaDejarla() : 0;
    const tu = para ? opciones.quienJuega?.() : null;
    // Y contigo delante en la final, no se sabe cuándo la dejarás.
    if (tu?.alUmbral != null && tu.alUmbral < alUmbral) return Infinity;
    for (const b of aviones.values()) {
      const c = b.caminos;
      if (b === para || !c) continue;
      if (!encimaDeLaPista(b)) {
        // El que va delante en la final la va a ocupar; el que se va al aire, no.
        if (dandoLaVuelta(b) || !yaEnFinal(b) || b.recorrido >= c.toca) continue;
        if ((c.umbral - b.recorrido) / b.marca.velocidad >= alUmbral) continue;
      }
      falta = Math.max(falta, loQueLeFaltaParaDejarla(b));
    }
    return falta;
  };

  /**
   * **Si quien llega sigue aunque la pista esté ocupada** (H96): al cruzar el
   * umbral va a estar libre. Se iba al aire en la decisión con quien salía a
   * tres segundos de dejarla. «An aircraft may be cleared to land when there is
   * reasonable assurance that the separation in 7.10.1 […] will exist when the
   * aircraft crosses the runway threshold» (OACI, Doc 4444, 7.10.2; en Europa,
   * AMC18 ATS.TR.210(a)(3)); y mientras no la hay, «CONTINUE APPROACH [PREPARE
   * FOR POSSIBLE GO AROUND]» (12.3.4.15 d). Al umbral, libre; si no, al aire.
   */
  const sigueHastaElUmbral = (quien: Volando, c: Caminos): boolean => {
    const alUmbral = (c.umbral - quien.recorrido) / Math.max(1, quien.marca.velocidad);
    return (
      alUmbral > LIBRE_ANTES_EL_TRAFICO &&
      libreDentroDe(quien, alUmbral) + LIBRE_ANTES_EL_TRAFICO <= alUmbral
    );
  };

  /**
   * Metros que le quedan hasta el punto de toma, si viene a aterrizar y no ha
   * llegado —ni se está yendo al aire—. Con la vuelta de espera, lo que le
   * falta de ella además.
   */
  const metrosAlUmbral = (quien: Volando): number | null => {
    const c = quien.caminos;
    if (!c || !llegando(quien)) return null;
    const r = quien.recorrido;
    if (quien.marca.camino === c.sinPermiso && r >= c.decide) return null;
    if (r >= c.toca) return null;
    const vuelta = quien.tresSesenta
      ? largoDelTresSesenta(quien.tresSesenta) - quien.tresSesenta.hecho
      : 0;
    return c.toca - r + vuelta;
  };

  /**
   * Cuándo cruza el umbral, s del reloj del tráfico, **si ya está en la
   * fila**: pasada la esquina de la base, o esperando antes de ella o habiendo
   * esperado ya. O cuándo lo cruzó, si fue hace poco: el siguiente cuenta su
   * hueco desde ahí.
   */
  const horaDeUmbral = (quien: Volando): number | null => {
    const c = quien.caminos;
    const metros = metrosAlUmbral(quien);
    if (c && metros !== null && (quien.enLaFila || quien.recorrido >= c.base - 0.5))
      return reloj + metros / quien.marca.velocidad;
    if (quien.cruzo !== null && reloj - quien.cruzo < 2 * SEPARACION_ENTRE_LLEGADAS)
      return quien.cruzo;
    return null;
  };

  /**
   * La hora de umbral que se le vio por última vez a quien juega, mientras
   * volaba la final. Posado en la pista, es cuando la cruzó. Ver `laFila`.
   */
  let tuHora: number | null = null;

  /**
   * **Desde cuándo esperas en tu doble raya**, s del reloj del tráfico, o
   * `null` si no esperas. Ver `delanteEnLaSalida`.
   */
  let tuEsperasDesde: number | null = null;

  /** Y desde cuándo tienes la pista para salir, o `null`. Ver `ESPERAN_POR_TI`. */
  let tuPistaDesde: number | null = null;

  /**
   * **La última que se fue al aire**: quién, de qué estela y cuándo. Ver
   * `ultimaSalida`.
   */
  let laUltimaSalida: { matricula: string; estela: CategoriaDeEstela; hora: number } | null =
    null;

  /**
   * **Lo que se le da a quien juega para despegar**, s: si está encima de la
   * pista sin haber llegado volando, es que sale, y el que viene no cruza el
   * umbral hasta este rato después.
   */
  const QUIEN_SALE = 60;

  /**
   * **Lo que tarda en dejar la pista quien aterriza**, s de cruzar el umbral a
   * estar fuera: para contar el hueco en el que cabe tu salida. El que remonta
   * ya lleva lo suyo en `ocupa`.
   */
  const DEJA_LA_PISTA = 75;

  /**
   * **Lo que te falta para pasar el final de la pista**, s, volando por encima
   * de ella: acabas de despegar o te vas al aire. Cero si no, o si llevas más de
   * `SUBES_COMO_MUCHO` encima, que es dar vueltas o quedarse quieto: nadie espera
   * por eso. Se mira cada medio segundo, que la fila se pide a cada paso.
   */
  let subes = { mirado: -Infinity, falta: 0, desde: 0 };
  const subesPorLaPista = (tu: QuienJuega): number => {
    if (tu.alUmbral != null || tu.enLaPista || tu.sale?.conLaPista) return 0;
    if (reloj - subes.mirado >= 0.5) {
      const falta = loQueTeFaltaParaDejarla();
      // Si se dejó de mirar hace rato, es otra subida.
      const sigue = subes.falta > 0 && reloj - subes.mirado < SUBES_COMO_MUCHO / 4;
      subes = { mirado: reloj, falta: Number.isFinite(falta) ? falta : 0, desde: sigue ? subes.desde : reloj };
    }
    return reloj - subes.desde < SUBES_COMO_MUCHO ? subes.falta : 0;
  };

  /**
   * **La fila de llegadas**, sin `sin`: la hora de umbral de cada uno de los
   * que ya están en ella y a cuánto vienen, y quien juega si viene en final
   * o está encima de la pista. `sale` es quien la ocupa despegando, que no
   * es una llegada y pide otra cuenta.
   */
  const laFila = (
    sin: Volando | null,
    /** Si cuentas tú. Sin ti, para darle la salida a uno mientras te retrasan. */
    contigo = true,
    /** Sin los que dan su vuelta de espera: ver `suTurnoDeSalir`. */
    sinLosQueEsperan = false,
  ): EnLaFila[] => {
    const fila: EnLaFila[] = [];
    for (const b of aviones.values()) {
      if (b === sin || (sinLosQueEsperan && b.tresSesenta)) continue;
      const hora = horaDeUmbral(b);
      const ocupa = b.caminos?.enTierra?.ocupa;
      const decide = b.caminos ? decideAlUmbral(b.caminos, b.marca.velocidad) : 0;
      if (hora !== null)
        fila.push({ hora, velocidad: b.marca.velocidad, sale: false, decide, ...(ocupa ? { ocupa } : {}) });
    }
    const tu = contigo ? opciones.quienJuega?.() : null;
    const velocidad = tu?.velocidad ?? VUELA_A;
    const prioridad = tu?.prioridad === true;
    const decide = tu ? margenDeTuVuelta() : 0;
    if (tu?.alUmbral != null)
      fila.push({ hora: reloj + tu.alUmbral, velocidad, sale: false, prioridad, decide });
    /*
     * **Y volando el circuito, también.** Solo se entraba en la fila al coger
     * la final, y el JAZ 90 la coge en Los Rodeos a cuatro kilómetros y medio
     * del umbral, un minuto antes de tocar: el del tráfico que giraba a su
     * base mientras tú volabas la tuya no te veía, entraba delante sin su
     * hueco y seguía en la pista rodando hasta que tú llegabas a la decisión.
     * La torre esperaba a que la dejara para darte el permiso, y llegaba ahí:
     * a la vista y sin voz, «se aterrizó y no sonó ninguna» en el banco del
     * vuelo entero. La separación entre llegadas se hace en el circuito, no
     * en la final: «sufficient separation shall be effected between aircraft
     * in flight in the traffic circuit to allow the spacing of arriving and
     * departing aircraft» (OACI, Doc 4444, 16.ª ed., 7.7.1.2). Así, a quien
     * todavía no ha girado a la base y no cabe delante de ti, le toca su
     * vuelta de espera. Ver `retrasoPara`.
     */
    else if (tu?.porElCircuito != null)
      fila.push({ hora: reloj + tu.porElCircuito, velocidad, sale: false, prioridad, decide });
    else if (tu?.enLaPista || tu?.sale?.conLaPista)
      fila.push(
        tuHora !== null
          ? { hora: tuHora, velocidad, sale: false }
          : {
              hora: reloj,
              velocidad,
              sale: true,
              // Y si te quedas en ella sin salir, como a quien no se sabe lo que le falta.
              ...(tu.sale && (tuPistaDesde === null || reloj - tuPistaDesde < ESPERAN_POR_TI)
                ? { enElAire: tu.sale.enElAire, pasaElFinal: pasasElFinal(tu.sale) }
                : {}),
            },
      );
    /*
     * **Y recién ido al aire, hasta que pasas el final de la pista** (H98): se te
     * dejaba de contar con las ruedas en el aire, y quien giraba entonces cruzaba
     * el umbral contigo encima.
     */
    const pasaElFinal = tu ? subesPorLaPista(tu) : 0;
    if (pasaElFinal > 0) fila.push({ hora: reloj, velocidad, sale: true, enElAire: 0, pasaElFinal });
    return fila.sort((a, b) => a.hora - b.hora);
  };

  /**
   * **Lo que se le deja a quien sale antes de que el siguiente toque**, s: que
   * al llegar a la decisión ya esté en el aire, y que al cruzar el umbral haya
   * pasado el final de la pista (H98; OACI, Doc 4444, 7.10.1). Con lo primero
   * solo, 29 de 759 cruzaban el umbral contigo en el aire sobre ella, a kilómetro
   * y medio; a quien todavía no ha girado a la base le cuesta un poco más de
   * vuelta, y a ti nada. Sin saber lo que le falta, `QUIEN_SALE`.
   */
  const hastaQueSale = (b: EnLaFila, llega: LoQueTarda): number =>
    b.enElAire === undefined
      ? QUIEN_SALE
      : Math.max(
          b.enElAire + MARGEN_AL_SALIR + llega.trasDecidir,
          (b.pasaElFinal ?? 0) + LIBRE_ANTES_EL_TRAFICO + llega.trasElUmbral,
        );

  /**
   * **Y contigo esperando la verde, entre una llegada y la siguiente cabe tu
   * salida**: la de delante deja la pista, sales, y la de detrás llega a la
   * decisión contigo en el aire. Con los dos minutos de siempre no cabía: te
   * quedabas en la roja llegada tras llegada. «Sufficient separation shall be
   * effected between aircraft in flight in the traffic circuit to allow the
   * spacing of arriving and departing aircraft» (OACI, Doc 4444, 7.7.1.2).
   *
   * Con su red: el que llega no espera por ti más de `ESPERAN_POR_TI`.
   */
  const tuQueEsperas = (): TuSalida | null => {
    const sale = opciones.quienJuega?.()?.sale;
    if (!sale || sale.conLaPista) return null;
    return tuEsperasDesde !== null && reloj - tuEsperasDesde > ESPERAN_POR_TI ? null : sale;
  };
  const huecoParaTuSalida = (trasDecidir: number): number => {
    const sale = tuQueEsperas();
    return sale ? DEJA_LA_PISTA + sale.enElAire + MARGEN_AL_SALIR + trasDecidir : 0;
  };
  /**
   * **Y si nadie ha girado ya a la base, el siguiente eres tú**: el que llega a
   * la esquina da su vuelta y sales, en vez de girar a la base y dejarte en la
   * roja lo que tarda en bajar, tocar y dejar la pista. Uno aterriza y sale
   * otro, que es lo que se hace con alguien en el punto de espera.
   */
  const tuTurnoDeSalir = (sin: Volando | null): EnLaFila[] => {
    const sale = tuQueEsperas();
    if (!sale) return [];
    /*
     * **Y si eres tú el siguiente**: con otro listo en su doble raya desde
     * antes que tú, la vuelta no es por ti (H107c). Se daba igual, y al de
     * delante no le valía —para él el que la da sigue en la fila, a uno o dos
     * minutos del umbral—: en Gando, EC-SHC daba vuelta tras vuelta por tu
     * turno, EC-LIO no se alineaba, y a los tres minutos la paciencia de la
     * fila te daba la verde antes que a él. Sin la vuelta, el que llega
     * aterriza, el de delante sale detrás de él y tú detrás del de delante,
     * en el orden en que estabais listos (Doc 4444, 7.9).
     */
    if (tuEsperasDesde !== null)
      for (const q of aviones.values())
        if (q !== sin && q.listoDesde !== null && q.listoDesde <= tuEsperasDesde) return [];
    for (const b of aviones.values()) {
      const c = b.caminos;
      if (b === sin || !c || b.tresSesenta || metrosAlUmbral(b) === null) continue;
      if (b.recorrido >= c.base - 0.5) return [];
    }
    return [{ hora: reloj, velocidad: sale.velocidad, sale: true, enElAire: sale.enElAire }];
  };

  /**
   * **A qué salida le ceden el turno los que llegan, y desde cuándo** (H102).
   * Ver `suTurnoDeSalir`.
   */
  let cedenA: { matricula: string; desde: number } | null = null;

  /**
   * **Y lo mismo por uno del tráfico, si la torre se lo pide**: el que tapa tu
   * única calle con quien juega sin radio (`cederleElTurno`). Sale detrás de los
   * que ya han girado a la base —aterrizan y dejan la pista—, y los demás le
   * esperan dando su vuelta hasta que haya pasado el final de ella, sin meterse
   * delante.
   *
   * En Encarnación, remontar la pista le lleva más de cinco minutos, y con
   * alguien llegando cada pocos a menudo había uno a punto de aterrizar dentro de
   * su remontada: no se le daba (OACI, Doc 4444, 7.9.3.1), y la lámpara te daba
   * la roja por él otra vez. Medido, trece de cada setenta y ocho esperaban así
   * de tres a cinco minutos. Con quien no oye, quien cede es el tráfico que sí:
   * «aircraft which are in contact with the controller may be instructed by the
   * controller to give way so as to remove as soon as possible the hazard
   * introduced by such unauthorized operation. In no case shall permission to
   * land be withheld indefinitely» (7.7.3.1).
   */
  const suTurnoDeSalir = (sin: Volando | null): EnLaFila[] => {
    if (!cedenA) return [];
    const el = aviones.get(cedenA.matricula);
    const c = el?.caminos;
    const t = c?.enTierra;
    // Ido, o fuera de su salida: se acabó.
    if (
      !el ||
      !c ||
      !t ||
      el.marca.camino !== c.salida ||
      (el.recorrido > c.espera + 0.5 && !encimaDeLaPista(el))
    ) {
      cedenA = null;
      return [];
    }
    if (el === sin || reloj - cedenA.desde > CEDEN_COMO_MUCHO) return [];
    // Lo que le queda hasta pasar el final de la pista, y de eso, en el aire.
    const vuela = Math.max(0, runway.length - el.tipo.carrera) / velocidadDeDespegue(el.tipo);
    let pasa: number;
    if (el.recorrido < t.eje - 1)
      pasa =
        Math.max(0, c.espera - el.recorrido) / RUEDA_A +
        hastaIrseDesdeLaRaya(el.tipo, c, Math.max(0, el.recorrido - c.espera));
    else {
      const falta = loQueLeFaltaParaDejarla(el);
      pasa = Number.isFinite(falta)
        ? falta + MARGEN_PARA_IRSE
        : tiempoDeCarrera(el.tipo) + vuela + MARGEN_PARA_IRSE;
    }
    // Detrás de los que ya bajan por la base: aterrizan y la dejan.
    let hora = reloj;
    for (const b of aviones.values()) {
      const cb = b.caminos;
      if (b === sin || b === el || !cb || b.tresSesenta || b.recorrido < cb.base - 0.5) continue;
      const suya = metrosAlUmbral(b) === null ? null : horaDeUmbral(b);
      if (suya !== null) hora = Math.max(hora, suya + Math.max(DEJA_LA_PISTA, cb.enTierra?.ocupa ?? 0));
    }
    return [
      {
        hora,
        velocidad: el.marca.velocidad,
        sale: true,
        enElAire: Math.max(0, pasa - vuela),
        pasaElFinal: pasa,
        cedido: true,
      },
    ];
  };

  /**
   * **Cuánto tiene que esperar** quien cruzaría el umbral a la hora
   * `natural` viniendo a `velocidad`, para que le quede su hueco con todos
   * los de la fila: detrás del que va delante, y delante del que viene detrás
   * solo si le cabe. En orden de llegada: al que ya estaba no se le cuela
   * nadie. `colchon` es lo que se deja de más al decidirlo. Ver `COLCHON`.
   */
  const retrasoPara = (
    sin: Volando | null,
    natural: number,
    velocidad: number,
    llega: LoQueTarda,
    colchon = COLCHON,
  ): number => {
    let hora = natural;
    const hueco = huecoParaTuSalida(llega.trasDecidir);
    const decide = llega.trasDecidir - llega.trasElUmbral;
    const fila = laFila(sin);
    const tuSinFila = tuLlegasSinFila();
    if (tuSinFila) {
      fila.push(tuSinFila);
      fila.sort((a, b) => a.hora - b.hora);
    }
    for (const b of [...fila, ...tuTurnoDeSalir(sin), ...suTurnoDeSalir(sin)]) {
      const detras = b.sale
        ? hastaQueSale(b, llega)
        : Math.max(detrasDe(b, velocidad, decide) + colchon, hueco);
      /*
       * **Y delante de quien juega sin estar todavía en la fila**, solo si deja
       * la pista antes de su decisión (H134). Llegando por la ruta la torre ya
       * le ve, pero no le pone en la fila hasta su final: el que giraba a la
       * base un instante antes entraba delante sin mirarle. En El Hierro, en
       * las pruebas de `flight/salida-tapada.test.ts`, dejaba la pista segundo
       * y medio después de su decisión, y el permiso le llegaba tarde sin que
       * nadie le hubiera pedido nada. Detrás de él, nada nuevo: eso ya lo mira
       * la fila cuando entra.
       */
      if (b.soloSiCabe) {
        const ocupa = (llega.ocupa || DEJA_LA_PISTA) + (b.decide ?? 0) + colchon;
        if (hora < b.hora && hora > b.hora - ocupa) hora = b.hora + detras;
        continue;
      }
      /*
       * Y por delante de otro, con lo que él mismo va a tener la pista ocupada:
       * en Estigarribia son 2.953 m del umbral de la 01 a la única calle, y la
       * avioneta se metía delante de ti con los dos minutos de siempre (H98).
       *
       * Y delante de la salida a la que se cede el turno, nadie: cabría antes de
       * su hora, pero entonces su hora se va detrás de él (H102).
       */
      const delante = b.cedido
        ? Infinity
        : b.sale
          ? 0
          : detrasDe(llega, b.velocidad, b.decide) + colchon + (b.prioridad ? PRIORIDAD : 0);
      if (hora < b.hora + detras && hora > b.hora - delante) hora = b.hora + detras;
    }
    return hora - natural;
  };

  /** El retraso con que llegaría siguiendo ahora desde `metros` de su camino. */
  const retrasoDesde = (quien: Volando, c: Caminos, metros: number): number =>
    retrasoPara(
      quien,
      reloj + (c.toca - metros) / quien.marca.velocidad,
      quien.marca.velocidad,
      loQueTarda(c, quien.marca.velocidad),
    );

  /**
   * **Quien juega, si la torre le ve llegar y todavía no está en la fila**: por
   * la ruta, sin su final todavía (o por el circuito, si quien lo cablea no le
   * pone en la fila desde ahí). Ver `retrasoPara`.
   */
  const tuLlegasSinFila = (): EnLaFila | null => {
    const tu = opciones.quienJuega?.();
    if (!tu || tu.llegada == null || tu.enTierra || tu.enLaPista || tu.sale?.conLaPista) return null;
    if (tu.alUmbral != null || tu.porElCircuito != null) return null;
    return {
      hora: reloj + tu.llegada,
      velocidad: tu.velocidad ?? VUELA_A,
      sale: false,
      decide: margenDeTuVuelta(),
      soloSiCabe: true,
    };
  };

  /** Lo que tarda quien llega por esos caminos a esa velocidad. Ver `retrasoPara`. */
  const loQueTarda = (c: Caminos, velocidad: number): LoQueTarda => ({
    trasDecidir: (c.toca - c.decide) / velocidad,
    trasElUmbral: (c.toca - c.umbral) / velocidad,
    ocupa: c.enTierra?.ocupa ?? 0,
  });

  /**
   * **Si alguien va delante demasiado cerca** de quien vuela la final sin
   * permiso: quien juega, que ha entrado en final por delante después de que
   * éste girara, o que va más despacio de lo que se contaba. Sin colchón: el
   * colchón es para decidir, y esto es ya no caber.
   */
  const demasiadoCerca = (quien: Volando): boolean => {
    const mia = horaDeUmbral(quien);
    if (mia === null) return false;
    const c = quien.caminos;
    for (const b of laFila(quien)) {
      if (b.hora > mia) continue;
      /*
       * Y con quien sale, si ni al umbral va a estar en el aire: antes de eso
       * sigue bajando, que el que sale se puede ir, y se decide en la decisión.
       */
      const detras = b.sale
        ? (b.enElAire ?? QUIEN_SALE)
        : detrasDe(b, quien.marca.velocidad, c ? decideAlUmbral(c, quien.marca.velocidad) : 0);
      if (mia - b.hora < detras) return true;
    }
    return false;
  };

  /**
   * **Si viene alguien antes de que quien sale haya dejado la pista.** Lo
   * que tarda en entrar, alinearse y correr su despegue, y lo que vuela
   * después hasta pasar el final de la pista —ver `encimaDeLaPista`—; y si
   * va a esperar alineado, lo que puede tardar la torre en darle la salida.
   *
   * **Y lo que remonta**, si remonta: es pista ocupada a paso de calle, un
   * minuto o dos en un campo sin calle hasta la cabecera. Ver `salida` en
   * `suelo-del-trafico.ts`.
   */
  const loQueLeQuedaPorRemontar = (quien: Volando | undefined, matricula: string): number => {
    const c = quien?.caminos ?? caminosDe(tipoDe(matricula));
    const t = c?.enTierra;
    if (!c || !t?.remonta) return 0;
    if (!quien || quien.marca.camino !== c.salida) return t.remonta;
    return Math.max(0, Math.min(t.remonta, t.eje - quien.recorrido));
  };

  /**
   * **Y lo que tarda en hacerlo**, s: la recta a su paso y la media vuelta
   * al suyo. Ver `alRemontar`.
   */
  const loQueTardaEnRemontar = (quien: Volando | undefined, matricula: string): number => {
    const c = quien?.caminos ?? caminosDe(tipoDe(matricula));
    if (!c?.enTierra?.remonta) return 0;
    const desde = quien && quien.marca.camino === c.salida ? quien.recorrido : c.espera;
    return segundosDeRemonte(c, desde);
  };

  const llegaAntesDeQueSalga = (
    tipo: TipoDeTrafico,
    clave: string,
    /** Lo que le queda de remonte, s. Ver `loQueTardaEnRemontar`. */
    remonta = 0,
    contigo = true,
    /** Si ya está alineado en la pista. */
    alineado = false,
    /** Sin los que dan su vuelta de espera por él. Ver `suTurnoDeSalir`. */
    sinLosQueEsperan = false,
  ): boolean => {
    const hastaElFinal =
      Math.max(0, runway.length - tipo.carrera) / velocidadDeDespegue(tipo);
    const hueco =
      remonta +
      ENTRAR_Y_ALINEARSE +
      tiempoDeCarrera(tipo) +
      hastaElFinal +
      (clave === "torre.lineUpWait" ? ESPERA_MAXIMA : 0);
    /*
     * Y quien viene y todavía no está en la fila: por la ruta —ver
     * `QuienJuega.deRuta`— **o por el circuito**, que es `llegada`.
     *
     * Solo se miraba la ruta. Volando el circuito de casa, la fila no te cuenta
     * hasta la fase de final —ver `tuLlegada` en `game.ts`—, así que con vos en
     * la base, a un minuto del umbral, la torre le daba la pista a uno que sale
     * —alinearse y esperar, o despegar— sin mirar si se habría ido antes de
     * que llegaras: lo comprueba `salida-con-tu-circuito.test.ts`. Se buscó
     * por las dos frustradas por «pista ocupada» a 168 ft en nueve vuelos
     * enteros del JAZ 20 en Los Rodeos. Una torre de verdad te ve en la base y
     * no le da la pista a quien no habrá pasado el final de ella antes de que
     * cruces el umbral (OACI, PANS-ATM 7.10). Como con la ruta, no te pone en
     * la fila de llegadas —eso sigue siendo la final—: solo no le da la pista
     * a quien no se habría ido antes.
     */
    const tu = contigo ? opciones.quienJuega?.() : null;
    const vienes = tu && tu.alUmbral == null ? (tu.deRuta ?? tu.llegada ?? null) : null;
    if (vienes !== null && vienes < hueco) return true;
    /*
     * **Y contigo, que se haya ido a tiempo para tu permiso**, no solo antes
     * de que cruces el umbral. Con otro encima de la pista la torre no te
     * autoriza, y tu «cleared to land» tiene que sonar antes de las dos
     * millas: «clearance to land … should normally be passed to the aircraft
     * before it reaches a distance of 4 km (2 NM) from touchdown» (OACI, Doc
     * 4444, 16.ª ed., 8.9.6.1.7). Mirando solo el umbral, en Los Rodeos se le
     * daba la salida a uno con el JAZ 90 a dos minutos, corría su despegue
     * mientras el JAZ 90 cogía la final y tu permiso se pedía a 2.176 m del
     * umbral. Ver `permiso-a-tiempo.test.ts`.
     *
     * **Menos con el que ya está alineado** (H81). Ese margen es para no meter
     * a nadie delante, y él ya está encima: retenerlo no te guarda la pista, te
     * la tapa. En Los Rodeos se alineó uno sin nadie a la vista, entraste vos en
     * el circuito ocho segundos después y estuvo ciento cincuenta segundos en la
     * cabecera, hasta que cogiste la final: la salida le llegó entonces, y a vos
     * te mandaron al aire. Un controlador lo saca ya. Con que se haya ido antes
     * de que cruces el umbral basta.
     */
    const tuyo = tu ? (tu.alUmbral ?? vienes) : null;
    if (tuyo !== null && tuyo - (alineado ? 0 : antesDeTuPermiso(tu?.velocidad)) < hueco) return true;
    /*
     * **Y el que viene por el viento en cola**, para alinearse: ver
     * `vieneDelTraficoAntesDe`. Lo que tarda en irse el alineado lleva la
     * espera de la radio hasta su salida, `ESPERA_MAXIMA`, **menos contigo
     * esperando en tu doble raya**: entonces la radio se la da en cuanto
     * puede —ver `alineadoConFila` en `flight/radio.ts`— y lo que tarda es
     * alinearse y correr su despegue. Contándola también entonces, en
     * Tenerife Sur se dejaba en su doble raya a un turbohélice con un reactor
     * a 125 s del umbral, que con su salida en 85 s cabía de sobra; tú
     * esperabas detrás tres minutos, la fila te soltaba por
     * `PACIENCIA_EN_LA_FILA` y salías antes que él (H107b).
     */
    if (clave === "torre.lineUpWait" && remonta <= 0) {
      const conPrisa = !!tu?.enTierra?.esperandoLaPista;
      if (vieneDelTraficoAntesDe(conPrisa ? hueco - ESPERA_MAXIMA : hueco)) return true;
    }
    return laFila(null, contigo, sinLosQueEsperan).some(
      (b) => !b.sale && b.hora >= reloj && b.hora - reloj < hueco,
    );
  };

  /**
   * **Si uno del tráfico que viene a aterrizar cruzaría el umbral antes de
   * `hueco` segundos**, aunque todavía no haya girado a la base y no esté en la
   * fila. Es lo mismo que contigo por el circuito, más arriba, con los demás.
   *
   * Solo para «line up and wait». La fila empieza en la esquina de la base, y
   * el que gira no cuenta con la salida que ya tiene la pista: la torre alineaba
   * a uno sin nadie en la fila, con otro en el viento en cola a minuto y medio
   * del umbral; en la base ése ya no le dejaba despegar —no habría pasado el
   * final antes— ni lo contaba para esperar, bajaba hasta la decisión con el
   * otro alineado y se iba al aire. En Los Rodeos por la 12, desde que la
   * avioneta sale de la GA 1 por la E2 (H105), en la misma cabecera y sin
   * remontar: alineada 63 s con un turbohélice en final, y al aire (H107). Una
   * torre de verdad ve al del viento en cola y no alinea a quien no se va a
   * haber ido antes de que cruce el umbral (OACI, Doc 4444, 7.10.1.2): espera
   * en su doble raya, fuera de la pista, y sale detrás.
   *
   * La salida directa, sin alinearse a esperar, sigue como estaba: mirándolo
   * también para ella, se retenía a uno por el que iba a irse al aire por guion y
   * después despegaba detrás de su frustrada, a 264 m (H107). Y el que entra a
   * remontar, también: ése ya cuenta su remonte en el hueco, y sin radio los que
   * llegan le ceden el turno (H102); mirándolo, en Encarnación ya no se daba el
   * caso de `ceden-el-turno-sin-radio.test.ts`.
   */
  const vieneDelTraficoAntesDe = (hueco: number): boolean => {
    for (const b of aviones.values()) {
      if (horaDeUmbral(b) !== null) continue;
      const metros = metrosAlUmbral(b);
      if (metros !== null && metros / Math.max(1, b.marca.velocidad) < hueco) return true;
    }
    return false;
  };

  /** Lo que se aparta un avión que aparece de los que ya se ven, m. */
  const APARTE = 1500;

  /**
   * **Si uno que todavía no se ve no cabe donde dice su llamada**: encima de
   * otro que ya vuela ahí, o sin su hueco en la fila. Espera fuera, que es lo
   * que hace el control con quien todavía no ha entrado, y llama cuando
   * quepa. Ver `todaviaNo`.
   */
  const noCabeTodavia = (matricula: string, clave: string): boolean => {
    const c = caminosDe(tipoDe(matricula));
    const marca = c?.marcas[clave];
    /*
     * **Ni encima de ti.** El que aparece en su puesto, en su doble raya o al
     * dejar la pista aparece donde dice; si ahí estás tú, espera a que te
     * vayas. Ver `encimaDeTi`.
     */
    if (marca && encimaDeTi(porElCamino(marca.camino, marca.metros)?.sitio))
      return true;
    /*
     * **Ni dentro de tu raya, de frente.** Quien sale aparece ya rodando, en
     * su marca del camino de salida, y si esa marca cae en la calle por la que
     * vuelves, os encontráis los dos dentro del mismo tramo, de frente: nadie
     * puede ceder y `repartirLosTramos` lo da por «frente». Pasó en Los Rodeos
     * por la 30 con el JAZ 110 camino del 26, el único puesto de línea en el
     * que le caben las alas: el que salía aparecía en la R, en (-314, 249), a
     * la boca del enlace de los puestos del 11 al 14, con tu raya ya trazada
     * por ella hacia el oeste, y los dos se quedaban mirándose 24 s hasta que
     * la red de los atascos lo retiraba. El control de tierra no le da rodaje a quien
     * entraría de frente en el camino que ya te ha dado: espera a que quepa,
     * como cuando estás encima. Ver `repartirLosTramos`.
     */
    const tuyoEnTierra = opciones.quienJuega?.()?.enTierra;
    const tuRuta = tuyoEnTierra?.ruta ?? [];
    if (marca && c?.enTierra && marca.camino === c.salida && tuyoEnTierra && tuRuta.length > 1) {
      const suyo = porDelanteDe(marca.camino, marca.metros, Math.min(marca.tope ?? Infinity, c.enTierra.eje));
      const entra = tramoDeFrente(suyo, tuRuta, tuyoEnTierra.separacion);
      if (entra?.dentro && tramoDeFrente(tuRuta, suyo, tuyoEnTierra.separacion)?.dentro) return true;
    }
    /*
     * **Ni encima de otro del tráfico que está en el suelo.** El que sale
     * aparece en el puesto de su tipo, y el que acababa de llegar podía estar
     * aparcado en el de al lado —en Los Rodeos hay puestos a diez metros uno
     * de otro en los datos—: aparecía uno metido en el otro. Espera a que
     * quepa, como contigo.
     */
    const aparece = marca ? porElCamino(marca.camino, marca.metros)?.sitio : undefined;
    const suTipo = tipoDe(matricula);
    if (
      aparece &&
      [...aviones.values()].some(
        (b) =>
          porTierra(b) &&
          Math.hypot(b.grupo.position.x - aparece.x, b.grupo.position.z - aparece.z) <
            (b.tipo.envergadura + suTipo.envergadura) / 2 + MARGEN_DE_ALA,
      )
    )
      return true;
    if (clave !== "otro.enCola" && clave !== "otro.final") return false;
    if (!c || !marca) return false;
    const donde = porElCamino(marca.camino, marca.metros)?.sitio;
    if (donde)
      for (const b of aviones.values()) {
        const p = b.grupo.position;
        if (p.y - cota > 30 && Math.hypot(p.x - donde.x, p.z - donde.z) < APARTE)
          return true;
      }
    const natural = reloj + (c.toca - marca.metros) / marca.velocidad;
    return retrasoPara(null, natural, marca.velocidad, loQueTarda(c, marca.velocidad)) > 0;
  };

  /**
   * **El tres sesenta de espera**, desde `metros` de su camino —la esquina de
   * la base, o antes— y hacia fuera del circuito, o hacia dentro. Un viraje
   * medio a nivel: ver `ALABEO_DE_LA_VUELTA`. Y si por ahí sube el relieve, se
   * sube en medio de la vuelta y se baja otra vez. Ver `SOBRE_EL_RELIEVE`.
   */
  const tresSesentaDesde = (
    quien: Volando,
    c: Caminos,
    metros: number,
    lado: "fuera" | "dentro",
    alabeo = ALABEO_DE_LA_VUELTA,
  ): TresSesenta => {
    const donde = porElCamino(quien.marca.camino, metros)!.sitio;
    // El viento en cola es una recta: su rumbo es el de sus últimos metros.
    const esquina = porElCamino(quien.marca.camino, c.base)!.sitio;
    const antes = porElCamino(quien.marca.camino, Math.max(0, c.base - 50))!.sitio;
    const radio = radioDeViraje(quien.marca.velocidad, alabeo);
    const haciaAlli = lado === "fuera" ? radio : -radio;
    const cx = donde.x + c.haciaFuera.x * haciaAlli;
    const cz = donde.z + c.haciaFuera.z * haciaAlli;
    const desde = Math.atan2(donde.z - cz, donde.x - cx);
    // El sentido que sigue el viento en cola: la vuelta no empieza con un tirón.
    const sigue =
      -Math.sin(desde) * (esquina.x - antes.x) + Math.cos(desde) * (esquina.z - antes.z);
    const sentido: 1 | -1 = sigue >= 0 ? 1 : -1;
    let sube = 0;
    const alto = opciones.tierra?.()?.alto;
    if (alto)
      for (let k = 1; k < 12; k++) {
        const giro = (k * Math.PI) / 6;
        const a = desde + sentido * giro;
        const suelo = alto(cx + radio * Math.cos(a), cz + radio * Math.sin(a));
        const falta = suelo + SOBRE_EL_RELIEVE - donde.y;
        if (falta > 0) sube = Math.max(sube, falta / Math.sin(giro / 2));
      }
    return {
      cx,
      cz,
      radio,
      desde,
      sentido,
      y: donde.y,
      sube: Math.min(sube, 2000),
      hecho: 0,
    };
  };

  /**
   * **Dónde va a estar cada uno** dentro de unos segundos, y lo que hay que
   * apartarse de él: tú, por donde sigues —a lo que vuelas y a lo que frenas al
   * acabar el viento en cola—, y los demás del tráfico que vuelan, por su
   * camino o por la vuelta que estén dando.
   */
  const dondeVanAEstar = (menos: Volando | null, contigo = true): VaAEstar[] => {
    const van: VaAEstar[] = [];
    const tu = contigo ? opciones.quienJuega?.() : null;
    const camino = tu?.porDondeVuela?.();
    if (tu && camino && camino.length > 1) {
      const largo = largoDelCamino([...camino]);
      for (const cuanto of FRENAS_EN_EL_CIRCUITO) {
        const velocidad = (tu.velocidad ?? VUELA_A) * cuanto;
        van.push({
          apartado: APARTADO_DE_TI,
          en: (dentroDe) =>
            velocidad * dentroDe > largo
              ? null
              : (porElCamino(camino, velocidad * dentroDe)?.sitio ?? null),
        });
      }
    }
    for (const b of aviones.values()) {
      if (b === menos || !b.caminos || b.grupo.position.y - cota < EN_EL_AIRE) continue;
      const vuelta = b.tresSesenta;
      const velocidad = b.marca.velocidad;
      const queda = vuelta ? largoDelTresSesenta(vuelta) - vuelta.hecho : 0;
      const largo = largoDe(b.marca.camino);
      van.push({
        apartado: APARTADO_DE_LOS_DEMAS,
        en: (dentroDe) => {
          const anda = velocidad * dentroDe;
          if (vuelta && anda <= queda)
            return enElTresSesenta({ ...vuelta, hecho: vuelta.hecho + anda }).sitio;
          const metros = b.recorrido + anda - queda;
          return metros > largo ? null : (porElCamino(b.marca.camino, metros)?.sitio ?? null);
        },
      });
    }
    return van;
  };

  /**
   * **La holgura que deja esa vuelta**, empezándola dentro de `dentroDe`
   * segundos en `metros` de su camino, con las que le hagan falta para esperar
   * `retraso` segundos y siguiendo después: lo más cerca que pasa de alguien,
   * en tanto por uno de lo que hay que apartarse de él. Con quinientos pies
   * entre los dos no cuenta. `Infinity` si no vuela nadie.
   *
   * Todas las que le hagan falta, y no solo la primera: con tres minutos por
   * esperar, la primera caía a tiempo y la segunda empezaba en la esquina justo
   * cuando pasabas.
   */
  const holguraDe = (
    quien: Volando,
    vuelta: TresSesenta,
    metros: number,
    dentroDe: number,
    retraso: number,
    otros: readonly VaAEstar[],
  ): number => {
    if (!otros.length) return Infinity;
    const velocidad = quien.marca.velocidad;
    const una = largoDelTresSesenta(vuelta) / velocidad;
    const dura = una * Math.max(1, Math.min(VUELTAS_QUE_SE_MIRAN, Math.ceil(retraso / una)));
    let menor = Infinity;
    for (let s = 0; s <= dura + TRAS_LA_VUELTA; s += MIRA_LA_VUELTA) {
      const suyo =
        s <= dura
          ? enElTresSesenta({ ...vuelta, hecho: velocidad * (s % una) }).sitio
          : porElCamino(quien.marca.camino, metros + velocidad * (s - dura))!.sitio;
      for (const otro of otros) {
        const el = otro.en(dentroDe + s);
        if (!el || Math.abs(suyo.y - el.y) >= APARTADOS_EN_ALTURA) continue;
        menor = Math.min(menor, Math.hypot(suyo.x - el.x, suyo.z - el.z) / otro.apartado);
      }
    }
    return menor;
  };

  /**
   * **La vuelta de espera por donde no pasa nadie**, y menos tú.
   *
   * Se daba siempre hacia fuera, que es lo de costumbre —«outside the circuit
   * pattern»—, sin mirar a nadie. Pero fuera del viento en cola de una avioneta
   * está el de un turbohélice, y fuera del suyo el de un reactor, todos a
   * alturas parecidas: en Los Rodeos, con el JAZ 90 en su viento en cola, la
   * avioneta que esperaba detrás de él en la fila abría la vuelta hasta su
   * misma línea y la volaba al revés, y el turbohélice la daba encima de la
   * base (H93: a cuarenta y seis metros y a la misma altura). La torre dice hacia qué
   * lado —«ORBIT (RIGHT, or LEFT)» (OACI, Doc 4444, 12.3.4.17), «MAKE LEFT/RIGHT
   * THREE-SIXTY» (FAA JO 7110.65, 3-8-1)—, y lo dice viendo a los demás: hacia
   * fuera si por ahí no pasa nadie, y si pasas tú, hacia la pista, sin llegar a
   * la final. Y si por los dos lados os encontráis, más amplia: lo que cambia
   * es cuándo vuelve.
   */
  const vueltaSegura = (
    quien: Volando,
    c: Caminos,
    metros: number,
    retraso: number,
    dentroDe = 0,
  ): { vuelta: TresSesenta; holgura: number } => {
    const otros = dondeVanAEstar(quien);
    const hastaLaFinal = c.entra - c.base;
    let mejor: { vuelta: TresSesenta; holgura: number } | null = null;
    for (const alabeo of ALABEOS_DE_LA_VUELTA)
      for (const lado of ["fuera", "dentro"] as const) {
        const vuelta = tresSesentaDesde(quien, c, metros, lado, alabeo);
        if (lado === "dentro" && hastaLaFinal - 2 * vuelta.radio < APARTADA_DE_LA_FINAL) continue;
        const holgura = holguraDe(quien, vuelta, metros, dentroDe, retraso, otros);
        if (holgura >= 1) return { vuelta, holgura };
        if (!mejor || holgura > mejor.holgura) mejor = { vuelta, holgura };
      }
    return mejor!;
  };

  /**
   * **El lado de tu vuelta de espera** (H94). Era siempre hacia fuera y sin
   * mirar, como la de los demás antes de H93: fuera de tu viento en cola está
   * el de otro. Se cuenta con un viraje medio desde donde vas, a lo que vuelas,
   * y con uno más suave, que cada cual lo da como sabe; y hacia la pista, sin
   * llegar a la final.
   */
  const ladoDeTuVuelta = (): "fuera" | "dentro" => {
    const tu = opciones.quienJuega?.();
    const camino = tu?.porDondeVuela?.();
    const [a, b] = [camino?.[0], camino?.[1]];
    if (!tu || !a || !b) return "fuera";
    const largo = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const f = { x: (b.x - a.x) / largo, z: (b.z - a.z) / largo };
    const otros = dondeVanAEstar(null, false);
    const velocidad = Math.max(15, tu.velocidad ?? VUELA_A);
    // Con el circuito a la izquierda, fuera es la derecha.
    const derecha = mano === "izquierda" ? 1 : -1;
    const holgura = (lado: "fuera" | "dentro"): number => {
      const s = lado === "fuera" ? derecha : -derecha;
      const haciaAlli = { x: -f.z * s, z: f.x * s };
      let menor = Infinity;
      for (const alabeo of ALABEOS_DE_LA_VUELTA) {
        const radio = radioDeViraje(velocidad, alabeo);
        if (lado === "dentro") {
          const lejos = enLaPistaDe({
            x: a.x + haciaAlli.x * 2 * radio,
            z: a.z + haciaAlli.z * 2 * radio,
          });
          if (Math.abs(lejos.across) < APARTADA_DE_LA_FINAL || lejos.across * enLaPistaDe(a).across < 0)
            return 0;
        }
        for (let t = 0; t * velocidad <= 2 * Math.PI * radio; t += MIRA_LA_VUELTA) {
          const giro = (t * velocidad) / radio;
          const yo = {
            x: a.x + f.x * radio * Math.sin(giro) + haciaAlli.x * radio * (1 - Math.cos(giro)),
            y: a.y,
            z: a.z + f.z * radio * Math.sin(giro) + haciaAlli.z * radio * (1 - Math.cos(giro)),
          };
          for (const otro of otros) {
            const el = otro.en(t);
            if (!el || Math.abs(yo.y - el.y) >= APARTADOS_EN_ALTURA) continue;
            menor = Math.min(menor, Math.hypot(yo.x - el.x, yo.z - el.z) / APARTADO_DE_TI);
          }
        }
      }
      return menor;
    };
    const fuera = holgura("fuera");
    return fuera >= 1 || holgura("dentro") <= fuera ? "fuera" : "dentro";
  };

  /**
   * **Si le toca esperar turno aquí**, y cómo: en la esquina de la base, o
   * antes —desde que pasa a la altura del umbral— si la vuelta de la esquina le
   * va a llevar por donde pasa alguien y la de aquí no.
   */
  const leTocaEsperar = (quien: Volando, c: Caminos, metros: number): TresSesenta | null => {
    const aqui = Math.min(metros, c.base);
    const retraso = retrasoDesde(quien, c, aqui);
    if (retraso <= 0) return null;
    const vuelta = vueltaSegura(quien, c, aqui, retraso);
    if (metros >= c.base) return vuelta.vuelta;
    if (vuelta.holgura < 1) return null;
    const hastaLaEsquina = (c.base - aqui) / quien.marca.velocidad;
    const luego = vueltaSegura(quien, c, c.base, retraso, hastaLaEsquina);
    return luego.holgura < 1 ? vuelta.vuelta : null;
  };

  /**
   * **Al aire desde donde está**, sin esperar a la decisión: el que va en
   * final sin sitio, o el que llega a ella con la pista ocupada. Sube por el
   * mismo camino que la orden de la torre y da otra vuelta. Ver `alAireDesde`
   * y `otraVuelta`.
   */
  const alAireYa = (quien: Volando, c: Caminos): void => {
    const aqui = porElCamino(quien.marca.camino, quien.recorrido)?.sitio;
    const orden = c.marcas["torre.goAround"];
    if (!aqui || !orden) return;
    quien.marca = alAirePorElLado(quien, c, aqui) ?? alAireDesde(orden, aqui);
    quien.recorrido = 0;
    quien.conPermiso = false;
    quien.continua = false;
  };

  /** Dónde cae un punto respecto a la pista, m: por su eje, desde el centro, y al costado derecho. */
  const enLaPistaDe = (p: { x: number; z: number }): { along: number; across: number } => {
    const dx = p.x - runway.x;
    const dz = p.z - runway.z;
    return {
      along: dx * Math.sin(rumboDeLaPista) - dz * Math.cos(rumboDeLaPista),
      across: dx * Math.cos(rumboDeLaPista) + dz * Math.sin(rumboDeLaPista),
    };
  };
  const desdeLaPista = (along: number, across: number, y: number): Sitio => ({
    x: runway.x + Math.sin(rumboDeLaPista) * along + Math.cos(rumboDeLaPista) * across,
    y,
    z: runway.z - Math.cos(rumboDeLaPista) * along + Math.sin(rumboDeLaPista) * across,
  });

  /**
   * **Por dónde vas a salir**: en el suelo, nada; y desde que te vas al aire,
   * por tu circuito, con las esquinas viradas a tu velocidad, y subiendo a tu
   * ritmo hasta su altura. `cuanto`, en tanto por uno de lo que vuelas.
   */
  let tuFigura: { velocidad: number; camino: Sitio[]; techo: number } | null = null;
  const tuSalidaEn = (sale: TuSalida, cuanto = 1): ((dentroDe: number) => Sitio | null) => {
    if (tuFigura?.velocidad !== sale.velocidad) {
      const vertices = verticesDelCircuito(runway, cota, mano, escala, altura);
      const desde = desdeLaPista(-runway.length / 2, 0, cota);
      const umbral = desdeLaPista(desplazadoDe(runway) - runway.length / 2, 0, cota);
      const sigue = porDondeSigues(
        lineaDelCircuito(vertices, sendaDe(runway)),
        umbral,
        { ...desde, rumbo: rumboDeLaPista },
        sale.velocidad,
        escala,
      );
      tuFigura = {
        velocidad: sale.velocidad,
        camino: (sigue ?? vertices.slice(0, 4)).map((p) => ({ ...p })),
        techo: vertices[2]?.y ?? cota,
      };
    }
    const { camino, techo } = tuFigura!;
    return (dentroDe) => {
      const t = dentroDe - sale.enElAire;
      if (t < 0) return null;
      const sitio = porElCamino(camino, sale.carrera + sale.velocidad * cuanto * t)?.sitio;
      return sitio ? { ...sitio, y: Math.min(techo, cota + sale.sube * t) } : null;
    };
  };

  /** Dónde va a estar, dentro de unos segundos, el que se fue al aire o acaba de salir. */
  const dondeVaAEstar = (quien: Volando, dentroDe: number): Sitio | null => {
    const metros = quien.recorrido + quien.marca.velocidad * dentroDe;
    const largo = largoDe(quien.marca.camino);
    if (metros <= largo) return porElCamino(quien.marca.camino, metros)?.sitio ?? null;
    // Al acabar la frustrada, otra vuelta al circuito. Ver `otraVuelta`.
    return dandoLaVuelta(quien)
      ? (porElCamino(quien.caminos!.llegada, metros - largo)?.sitio ?? null)
      : null;
  };

  /** Si dos sitios están demasiado cerca para dos que vuelan. */
  const seEncuentran = (
    a: Sitio,
    b: Sitio,
    apartado: number,
    enAltura = APARTADOS_EN_ALTURA,
  ): boolean => Math.abs(a.y - b.y) < enAltura && Math.hypot(a.x - b.x, a.z - b.z) < apartado;

  /**
   * **Quién no deja darte la pista todavía** (H94). Dos cosas:
   *
   * - **El que ya ha girado a la base y llegaría a la decisión contigo en
   *   tierra** y al umbral sin que hayas pasado el final. Se te daba la verde con él a treinta segundos de decidir —no
   *   había cantado final, y con la roja puesta no podía—, se iba al aire por
   *   ti y subía por encima de tu despegue: en Los Rodeos, 39 de 600 vuelos, a
   *   diez metros en planta. Una torre no le da la pista a una salida si la
   *   llegada va a estar encima: se autoriza con seguridad razonable de que
   *   habrá separación (OACI, Doc 4444, 7.9.3.1), y quien llega no cruza el
   *   umbral hasta que la salida de delante la ha soltado (7.10.1). Al que
   *   todavía no ha girado le toca esperar a él: ver `retrasoPara`.
   * - **El que vuela por delante y alcanzarías**: uno que se fue al aire, o
   *   que acaba de salir y sube más despacio que tú.
   */
  const estorbanTuSalida = (): QuienEstorbaTuSalida[] => {
    const sale = opciones.quienJuega?.()?.sale;
    if (!sale || sale.conLaPista) return [];
    const estorban: QuienEstorbaTuSalida[] = [];
    const tus = FRENAS_EN_EL_CIRCUITO.map((cuanto) => tuSalidaEn(sale, cuanto));
    for (const [matricula, b] of aviones) {
      const c = b.caminos;
      if (!c) continue;
      if (llegando(b) && !dandoLaVuelta(b)) {
        if ((b.recorrido < c.base - 0.5 && !b.tresSesenta) || b.recorrido >= c.toca) continue;
        /*
         * **Menos el que da su vuelta por ti**: el siguiente eres tú
         * (`tuTurnoDeSalir`), y al cerrarla mira otra vez y, contigo todavía
         * en la pista, da otra —con la pista tuya cuentas en su fila con lo
         * que tardas en irte—. Contarlo aquí era un candado: él daba vueltas
         * por tu salida y la torre no te la daba por él, hasta la red de
         * `LO_QUE_SE_ESPERA_POR_QUIEN_LLEGA`. En Estigarribia, con la remontada
         * hasta la cabecera, lo que tardas en irte es más que su vuelta, y
         * fueron 228 s de roja. El que da vueltas por otro sí cuenta.
         */
        if (b.tresSesenta && tuTurnoDeSalir(b).length > 0) continue;
        const vuelta = b.tresSesenta ? largoDelTresSesenta(b.tresSesenta) - b.tresSesenta.hecho : 0;
        const aDecidir = (c.decide - b.recorrido + vuelta) / b.marca.velocidad;
        // O a la decisión todavía corres, y al umbral ya la habrás dejado: sigue él.
        const alUmbral = aDecidir + (c.umbral - c.decide) / b.marca.velocidad;
        if (
          aDecidir < sale.enElAire + MARGEN_AL_SALIR &&
          alUmbral < pasasElFinal(sale) + LIBRE_ANTES_EL_TRAFICO + MARGEN_AL_SALIR
        )
          estorban.push({ matricula, llega: true });
        continue;
      }
      if (b.grupo.position.y - cota < EN_EL_AIRE || porTierra(b)) continue;
      for (let t = sale.enElAire; t <= sale.enElAire + TRAS_IRTE_AL_AIRE; t += MIRA_LA_VUELTA) {
        const el = dondeVaAEstar(b, t);
        const choca = tus.some((tu) => {
          const yo = tu(t);
          return !!yo && !!el && seEncuentran(yo, el, APARTADO_AL_SALIR);
        });
        if (!choca) continue;
        // El que se fue al aire vuelve a aterrizar: es por eso por lo que se espera.
        estorban.push({ matricula, llega: dandoLaVuelta(b) });
        break;
      }
    }
    return estorban;
  };

  /** Desde cuándo se le retiene la salida a cada uno por quien va delante. Ver `seEchariaEncima`. */
  const retenidoPorDelante = new Map<string, number>();

  /**
   * **Si saliendo ahora se echaría encima de quien va delante** (H94): tú,
   * subiendo más despacio, o uno del tráfico que se fue al aire o acaba de
   * salir. La pista quedaba libre al irte al aire, y detrás del JAZ 20 salía un
   * reactor que lo alcanzaba antes de su giro: a siete metros en planta y once
   * de altura. Que la salida de delante haya pasado el final de la pista o
   * haya empezado a virar es lo mínimo (OACI, Doc 4444, 7.9.2); detrás de uno
   * más lento hace falta más, y la torre espera a que se aparte. Con su red:
   * `RETENIDO_POR_DELANTE`.
   */
  const seEchariaEncima = (matricula: string, quien: Volando): boolean => {
    const visto = vistoPorDelante.get(matricula);
    // Se pregunta en cada fotograma mientras espera su salida: con dos veces por segundo basta.
    if (visto && reloj > visto.cuando && reloj - visto.cuando < 0.5) return visto.encima;
    const encima = calcularSiSeEchariaEncima(matricula, quien);
    vistoPorDelante.set(matricula, { cuando: reloj, encima });
    return encima;
  };
  const vistoPorDelante = new Map<string, { cuando: number; encima: boolean }>();
  const calcularSiSeEchariaEncima = (matricula: string, quien: Volando): boolean => {
    const c = quien.caminos;
    const t = c?.enTierra;
    const vuela = c?.marcas["torre.clearedTakeoff"]?.velocidad;
    if (!c || !t || t.despega <= 0 || !vuela) return false;
    const otros: VaAEstar[] = [];
    const tu = opciones.quienJuega?.();
    // En final no: entonces llegas, y eso lo mira `llegaAntesDeQueSalga`.
    const porDonde = tu && tu.alUmbral == null ? tu.porDondeVuela?.() : null;
    if (tu && porDonde && porDonde.length > 1) {
      const tuyo = [...porDonde];
      const largo = largoDelCamino(tuyo);
      for (const cuanto of FRENAS_EN_EL_CIRCUITO) {
        const velocidad = (tu.velocidad ?? VUELA_A) * cuanto;
        otros.push({
          apartado: APARTADO_DE_TI,
          en: (s) => (velocidad * s > largo ? null : (porElCamino(tuyo, velocidad * s)?.sitio ?? null)),
        });
      }
    }
    for (const b of aviones.values())
      if (
        b !== quien &&
        b.grupo.position.y - cota >= EN_EL_AIRE &&
        (dandoLaVuelta(b) || (b.marca.camino === b.caminos?.salida && !porTierra(b)))
      )
        otros.push({ apartado: APARTADO_DE_LOS_DEMAS, en: (s) => dondeVaAEstar(b, s) });
    // Lo que le quede de entrar y alinearse: entrando con «line up and wait» ya es menos.
    const entrado =
      quien.marca.camino === c.salida
        ? Math.max(0, Math.min(1, (quien.recorrido - c.espera) / Math.max(1, t.eje - c.espera)))
        : 0;
    // Y rodando por la entrada lo que mida: en Los Rodeos, por la E-2, treinta y tres segundos.
    const hastaElEje =
      quien.marca.camino === c.salida && t.remonta === 0 && quien.recorrido < t.eje - 1
        ? Math.max(0, t.eje - Math.max(quien.recorrido, c.espera)) / RUEDA_A + EMPIEZA_A_CORRER
        : 0;
    const enElAire =
      loQueTardaEnRemontar(quien, matricula) +
      Math.max(ENTRAR_Y_ALINEARSE * (1 - entrado), hastaElEje) +
      tiempoDeCarrera(quien.tipo);
    let encima = false;
    for (const demas of TARDA_EN_IRSE)
      for (
        let s = enElAire + demas;
        s <= enElAire + demas + TRAS_IRSE_AL_AIRE && !encima;
        s += MIRA_LA_VUELTA
      ) {
        const el = porElCamino(c.salida, t.despega + vuela * (s - enElAire - demas))?.sitio;
        if (!el) break;
        encima = otros.some((otro) => {
          const suyo = otro.en(s);
          return !!suyo && seEncuentran(suyo, el, otro.apartado);
        });
      }
    if (!encima) {
      retenidoPorDelante.delete(matricula);
      return false;
    }
    const desde = retenidoPorDelante.get(matricula) ?? reloj;
    retenidoPorDelante.set(matricula, desde);
    return reloj - desde < RETENIDO_POR_DELANTE;
  };

  /** Si eso cae por delante de quien está aquí, sobre la pista o la subida. */
  const porDelanteDeLaSubida = (p: { x: number; z: number }, aqui: Sitio): boolean => {
    const q = enLaPistaDe(p);
    return (
      q.along > enLaPistaDe(aqui).along - 500 &&
      q.along < runway.length / 2 + SIGUE_POR_EL_LADO &&
      Math.abs(q.across) < AL_LADO_MUERTO
    );
  };

  /** Y si por ahí subes tú: hacia donde se despega, y no en la base ni en el viento en cola. */
  const subesPorDelante = (aqui: Sitio): boolean => {
    const tu = opciones.quienJuega?.();
    const camino = tu && tu.alUmbral == null ? tu.porDondeVuela?.() : null;
    if (!camino || camino.length < 2) return false;
    const [a, b] = [enLaPistaDe(camino[0]!), enLaPistaDe(camino[1]!)];
    return (
      porDelanteDeLaSubida(camino[0]!, aqui) &&
      b.along - a.along > Math.abs(b.across - a.across)
    );
  };

  /**
   * **Si alguien sale por debajo de quien se va al aire**: tú, con la pista
   * dada o subiendo delante de él, o uno del tráfico que la corre o acaba de
   * dejarla.
   */
  const saleAlguienPorDebajo = (quien: Volando, aqui: Sitio): boolean => {
    if (opciones.quienJuega?.()?.sale?.conLaPista || subesPorDelante(aqui)) return true;
    for (const b of aviones.values()) {
      const c = b.caminos;
      if (b === quien || !c || b.marca.camino !== c.salida || b.recorrido <= c.espera + 0.5) continue;
      if (porDelanteDeLaSubida(b.grupo.position, aqui)) return true;
    }
    return false;
  };

  /** Si por ese camino, a esa velocidad, te encontraría en los próximos dos minutos. */
  const teEncontraria = (camino: readonly Sitio[], velocidad: number): boolean => {
    const tu = opciones.quienJuega?.();
    const vuelas = tu && tu.alUmbral == null ? tu.porDondeVuela?.() : null;
    const tus: ((s: number) => Sitio | null)[] = tu?.sale?.conLaPista ? [tuSalidaEn(tu.sale)] : [];
    if (vuelas && vuelas.length > 1)
      for (const cuanto of FRENAS_EN_EL_CIRCUITO)
        tus.push((s) => porElCamino(vuelas, (tu?.velocidad ?? VUELA_A) * cuanto * s)?.sitio ?? null);
    for (let s = 0; s <= 120 && velocidad * s < largoDelCamino(camino); s += MIRA_LA_VUELTA) {
      const el = porElCamino(camino, velocidad * s)?.sitio;
      if (!el) break;
      for (const yo of tus) {
        const suyo = yo(s);
        if (suyo && seEncuentran(el, suyo, APARTADO_AL_SALIR)) return true;
      }
    }
    return false;
  };

  /**
   * **Al aire por el lado**, con otro despegando por la pista (H94), o `null` si
   * no sale nadie o no hay por dónde.
   *
   * Subía por el eje, por encima de quien despegaba y sin verle: queda debajo
   * del morro. De verdad, con tráfico en la pista o subiendo de ella, se aparta
   * del eje con un viraje suave, para llevarlo a la vista: «a shallow bank turn
   * to the upwind side of the airport. This will allow better visibility of the
   * runway for departing aircraft» (FAA, *Airplane Flying Handbook*, «Standard
   * airport traffic patterns»); «it is advisable to perform the procedure to
   * the right of centreline. This ensures that any aircraft on the runway, or
   * climbing out, remain in sight to the pilot's left» (CAA de Nueva Zelanda,
   * *Vector*, 3/2017). El lado es el muerto, el contrario a **tu** circuito,
   * que es hacia donde vas a virar; y si por ahí no se libra el suelo, el otro.
   *
   * Sigue paralelo a la pista hasta donde giraría siempre, y gira si al girar
   * no se encuentra contigo: ver `girarSiSePuede`.
   */
  const alAirePorElLado = (quien: Volando, c: Caminos, aqui: Sitio): Marca | null => {
    const orden = c.marcas["torre.goAround"];
    const arriba = orden?.camino[orden.camino.length - 2];
    quien.apartado = false;
    if (!orden || !arriba || orden.pendiente === undefined) return null;
    const desde = enLaPistaDe(aqui);
    // Solo desde la final: en la base o en el viento en cola no va por el eje.
    if (Math.abs(desde.across) > 300 || !saleAlguienPorDebajo(quien, aqui)) return null;
    const giro = enLaPistaDe(arriba).along;
    const pendiente = orden.pendiente;
    const nivela = Math.max(0, arriba.y - aqui.y) / pendiente;
    const alturaA = (m: number): number =>
      Math.max(aqui.y, Math.min(arriba.y, aqui.y + pendiente * m));
    const alto = opciones.tierra?.()?.alto;
    const muerto = mano === "izquierda" ? 1 : -1;
    for (const lado of [muerto, -muerto]) {
      const across = lado * AL_LADO_MUERTO;
      const apartado = desde.along + EN_APARTARSE;
      const camino: Sitio[] = [aqui];
      let anda = 0;
      let antes = desde;
      for (const along of [apartado, Math.max(giro, apartado) + SIGUE_POR_EL_LADO]) {
        const tramo = Math.hypot(along - antes.along, across - antes.across);
        if (nivela > anda && nivela < anda + tramo) {
          const f = (nivela - anda) / tramo;
          camino.push(
            desdeLaPista(
              antes.along + (along - antes.along) * f,
              antes.across + (across - antes.across) * f,
              arriba.y,
            ),
          );
        }
        anda += tramo;
        camino.push(desdeLaPista(along, across, alturaA(anda)));
        antes = { along, across };
      }
      // El suelo se mira hasta donde gira, que es lo que vuela si no hay nadie.
      const hastaElGiro =
        Math.hypot(EN_APARTARSE, across - desde.across) + Math.max(0, giro - apartado);
      const libra = (p: Sitio): boolean =>
        !alto ||
        p.y - alto(p.x, p.z) >=
          Math.min(SOBRE_EL_SUELO_AL_APARTARSE, aqui.y - alto(aqui.x, aqui.z) - 1);
      let vale = true;
      for (let m = 0; m <= hastaElGiro && vale; m += 200) vale = libra(porElCamino(camino, m)!.sitio);
      // Y por el lado de tu circuito, solo si por ahí no pasas tú: en La Gomera el otro es el monte.
      if (!vale || (lado !== muerto && teEncontraria(camino, orden.velocidad))) continue;
      quien.apartado = true;
      return { camino, metros: 0, velocidad: orden.velocidad, pendiente };
    }
    return null;
  };

  /**
   * **Y al llegar a donde se gira, gira si no se encuentra con nadie**; si no,
   * sigue derecho y mira otra vez. Al final de su camino gira igual, que es su
   * red.
   */
  const girarSiSePuede = (quien: Volando, forzado: boolean): void => {
    const c = quien.caminos;
    const orden = c?.marcas["torre.goAround"];
    const arriba = orden?.camino[orden.camino.length - 2];
    const lejos = orden?.camino[orden.camino.length - 1];
    const aqui = porElCamino(quien.marca.camino, quien.recorrido)?.sitio;
    if (!c || !orden || !arriba || !lejos || !aqui) return;
    const yo = enLaPistaDe(aqui);
    const giro = enLaPistaDe(arriba).along;
    if (yo.along < giro && !forzado) return;
    const camino: Sitio[] = [aqui];
    if (yo.along > giro + 50) camino.push(desdeLaPista(yo.along, enLaPistaDe(lejos).across, lejos.y));
    camino.push(lejos);
    if (!forzado) {
      const sale = opciones.quienJuega?.()?.sale;
      const otros = dondeVanAEstar(quien);
      if (sale?.conLaPista) otros.push({ apartado: APARTADO_DE_TI, en: tuSalidaEn(sale) });
      const velocidad = quien.marca.velocidad;
      const largo = largoDelCamino(camino);
      for (let s = 0; s <= largo / velocidad + TRAS_IRSE_AL_AIRE; s += MIRA_LA_VUELTA) {
        const m = velocidad * s;
        const el =
          m <= largo ? porElCamino(camino, m)?.sitio : porElCamino(c.llegada, m - largo)?.sitio;
        if (!el) break;
        for (const otro of otros) {
          const suyo = otro.en(s);
          if (suyo && seEncuentran(el, suyo, otro.apartado, APARTADOS_AL_GIRAR)) return;
        }
      }
    }
    quien.marca = { ...quien.marca, camino, metros: 0 };
    quien.recorrido = 0;
    quien.apartado = false;
  };

  /**
   * **Suelta, el rato de poner en marcha** (H158). Quien juega no rueda en cuanto le saluda la persona de tierra:
   * arranca, y luego anda. La avioneta del tráfico echaba a andar con el «rodando», en el instante en que se iba el
   * tractor. Ahora se toma lo que se toman los motores para asentarse antes de rodar (`PONE_EN_MARCHA`), por su salida.
   */
  const arrancandoSuelta = (quien: Volando): boolean =>
    quien.sueltaEn !== null &&
    reloj - quien.sueltaEn < PONE_EN_MARCHA &&
    !!quien.caminos &&
    quien.marca.camino === quien.caminos.salida;

  /**
   * **«Rodando» cuando rueda** (H157). La avioneta que sale de la GA 2 de Los Rodeos no rueda desde el puesto: la lleva
   * el tractor hasta el eje de la W con el motor parado, y lo que tiene grabado para salir es «rodando a la cabecera».
   * Dicho al engancharla sería falso; se dice suelta, cuando echa a andar por sus medios. Así que, cuando le toca la
   * llamada, primero aparece en su puesto con el tractor delante y se la remolca (`REMOLCADO_HASTA_SU_CALLE`), y la
   * llamada espera a que el tractor la suelte. `true` mientras tanto.
   *
   * **Y retenida, no se la saca** (H161): si la torre no le deja salir (`retenido`), llama en su puesto y se le dice
   * que espere ahí, enganchada al tractor y con el motor parado; con «rodando» se la saca. Se la remolcaba igual y la
   * llamada retenida se decía ya en la W, que es la única calle de la GA 2: quien llegaba a ella se la encontraba
   * delante, parada con el motor en marcha.
   */
  const remolcandoHastaSuCalle = (
    matricula: string,
    clave: string,
    quien: Volando | undefined,
    retenido = false,
  ): boolean => {
    if (!quien) {
      const c = caminosConSuPuesto(tipoDe(matricula), clave, matricula);
      if (!c?.enTierra?.empuje?.trayectoria.haciaDelante || !c.marcas[REMOLCADO_HASTA_SU_CALLE]) return false;
      if (retenido) return false;
      if (noCabeTodavia(matricula, clave)) return true;
      api.anuncia(matricula, REMOLCADO_HASTA_SU_CALLE);
      return aviones.has(matricula);
    }
    const c = quien.caminos;
    const e = c?.enTierra?.empuje;
    if (!c || !e?.trayectoria.haciaDelante || quien.marca.camino !== c.salida) return false;
    if (!quien.remolque) return arrancandoSuelta(quien);
    // Retenida en su puesto, ahí sigue: su llamada y el «hold position», en él.
    if (retenido && enSuPuesto(quien)) return false;
    // Sentado en su puesto por la torre o por el banco, con el tope ahí: hasta donde le suelta el tractor, y un pelo.
    if ((quien.marca.tope ?? Infinity) < e.hasta + PASADO_EL_REMOLQUE)
      quien.marca = { ...quien.marca, tope: e.hasta + PASADO_EL_REMOLQUE };
    return true;
  };

  const api: Trafico = {
    grupo,
    paraElBanco(matricula, tipo, puesto) {
      const suyo = tipos.find((t) => t.id === tipo);
      if (!suyo) return false;
      delBanco.set(matricula, { tipo: suyo, puesto });
      return true;
    },
    anuncia(matricula, clave, puedeAterrizar = false) {
      let quien = aviones.get(matricula);
      const tipo = quien?.tipo ?? tipoDe(matricula);
      const c = quien ? quien.caminos : caminosConSuPuesto(tipo, clave, matricula);
      const marca = c?.marcas[clave];
      if (quien) quien.conPermiso = puedeAterrizar;
      if (!marca) {
        /*
         * Que no lo mueva no quiere decir que no lo nombre. A quien le dicen
         * «hold short» sigue estando ahí, y estaba a punto de esfumarse.
         *
         * Y el «cleared to land» tampoco lo mueve, pero lo cambia de camino:
         * con permiso, el que venía a irse al aire en la decisión aterriza.
         */
        if (quien) {
          quien.olvidado = 0;
          if (quien.recorrido < (quien.caminos?.decide ?? 0))
            quien.marca = porSuCamino(quien.caminos, quien.marca, quien.conPermiso);
        }
        return;
      }
      const yaSeVeia = !!quien;
      /*
       * «Pista libre» a quien ya se ve: lo dice al salir —ver
       * `sigueEnLaPista`—, así que ya está donde tiene que estar. Ponerlo en
       * la marca lo devolvería al asfalto.
       */
      if (quien && clave === "otro.pistaLibre") {
        quien.olvidado = 0;
        return;
      }
      /*
       * **Y «en final» a quien ya se ve en final, tampoco.** La frase espera a
       * que haya girado —ver `todaviaNo`—, pero la frecuencia puede tenerla
       * callada más rato, contigo en final, y para entonces el avión va por
       * media senda: ponerlo en la marca lo devolvía a la entrada en final, a
       * veces por detrás de ti. Se le cambia de camino si cambió su permiso,
       * que antes de la decisión no lo mueve, y se queda donde está.
       */
      if (quien && clave === "otro.final" && yaEnFinal(quien)) {
        quien.olvidado = 0;
        if (quien.recorrido < (quien.caminos?.decide ?? 0))
          quien.marca = porSuCamino(quien.caminos, quien.marca, quien.conPermiso);
        return;
      }
      /*
       * **Y a quien ya se ve, ni la orden de irse al aire le mueve si ya se
       * está yendo**, ni lo demás le hace saltar. Ver `sinSaltar`.
       */
      if (quien && (clave !== "torre.goAround" || dandoLaVuelta(quien))) {
        const suyo = sinSaltar(quien, marca);
        if (suyo) {
          quien.marca = suyo;
          quien.recorrido = suyo.metros;
          quien.olvidado = 0;
          quien.quieto = 0;
          engancharOSoltar(quien);
          colocar(quien);
          return;
        }
      }
      if (!quien) {
        const g = new Group();
        g.name = "trafico-avion";
        // El rumbo primero y el cabeceo sobre él: ver `cabeceoDelQueSale`.
        g.rotation.order = "YXZ";
        g.add(cuerpo(tipo, matricula));
        const luces = lucesDe(tipo, matricula);
        g.add(luces.puntos);
        grupo.add(g);
        quien = {
          grupo: g,
          tipo,
          caminos: c,
          marca,
          recorrido: marca.metros,
          olvidado: 0,
          conPermiso: puedeAterrizar,
          continua: false,
          quieto: 0,
          avanza: true,
          luces,
          tresSesenta: null,
          apartado: false,
          enLaFila: false,
          cruzo: null,
          cedido: 0,
          listoDesde: null,
          porDelante: [],
          hastaElTramo: Infinity,
          frenteATi: null,
          aguarda: 0,
          atascado: 0,
          esperaAlLado: 0,
          empujesVistos: new Set(),
          recula: null,
          daLaVuelta: false,
          girado: 0,
          remolque: null,
          dibujoDelRemolque: null,
          senalero: null,
          pidioElPowerBack: null,
          powerBackAutorizado: false,
          paraEmpujar: null,
          zona: [],
          salioDe: null,
          sueltaEn: null,
        };
        aviones.set(matricula, quien);
      }
      const p = quien.grupo.position;
      const aqui: Sitio = { x: p.x, y: p.y, z: p.z };
      quien.apartado = false;
      quien.continua = false;
      const esta =
        clave === "torre.goAround" && yaSeVeia
          ? ((quien.caminos && alAirePorElLado(quien, quien.caminos, aqui)) ?? alAireDesde(marca, aqui))
          : porSuCamino(quien.caminos, marca, quien.conPermiso);
      quien.marca = esta;
      quien.recorrido = esta.metros;
      // Puesto en otro sitio, ya no está dando la vuelta de espera.
      quien.tresSesenta = null;
      quien.enLaFila = false;
      quien.olvidado = 0;
      quien.quieto = 0;
      // Puesto en otra marca, se mueve: si le toca esperar, lo dirá el paso.
      quien.avanza = true;
      engancharOSoltar(quien);
      colocar(quien);
      alumbrar(quien);
    },
    paso(dt, alLlegarSinPermiso) {
      let seFueron: string[] | null = null;
      reloj += dt;
      /*
       * Y quien juega, visto por última vez en su final: posado, es cuando
       * cruzó el umbral; ni en final ni en la pista, es que se fue al aire o
       * ya la dejó, y no cuenta. Ver `laFila`.
       */
      const tu = opciones.quienJuega?.() ?? null;
      if (tu?.alUmbral != null) tuHora = reloj + tu.alUmbral;
      else if (!tu?.enLaPista) tuHora = null;
      const tuEnTierra = tu?.enTierra ?? null;
      if (tuEnTierra?.esperandoLaPista) tuEsperasDesde ??= reloj;
      else tuEsperasDesde = null;
      if (tu?.sale?.conLaPista) tuPistaDesde ??= reloj;
      else tuPistaDesde = null;
      if (reloj >= proximoReparto) {
        proximoReparto = reloj + MIRA_LOS_TRAMOS;
        repartirLosTramos(tuEnTierra);
      }
      for (const [matricula, quien] of aviones) {
        const c = quien.caminos;
        const antes = quien.recorrido;
        const tope = quien.marca.tope ?? Infinity;
        if (quien.remolque && c && quien.marca.camino === c.salida) {
          empujar(quien, c, tope, tuEnTierra, dt);
        } else if (quien.remolque && c && quien.marca.camino === c.llegada) {
          meterDeEspaldas(quien, c, dt);
        } else if (arrancandoSuelta(quien)) {
          /*
           * **Suelta, arrancando, no rueda** (H158), aunque su marca ya la deje: el banco la saca con el «rodando»
           * puesto antes de remolcarla, sin esperar a la frase. Quieta donde la dejó el tractor, sin ceder ni esperar
           * a nadie: está poniendo en marcha.
           */
          quien.cedido = 0;
          quien.aguarda = 0;
          quien.atascado = 0;
        } else if (quien.tresSesenta) {
          /*
           * **Dando la vuelta de espera, su camino no avanza**: está donde la
           * empezó, esperando. Al cerrarla mira otra vez si ya le cabe seguir;
           * si no, otra, y otra vez por el lado por el que no pases.
           */
          const vuelta = quien.tresSesenta;
          vuelta.hecho += quien.marca.velocidad * dt;
          const entera = largoDelTresSesenta(vuelta);
          if (vuelta.hecho >= entera) {
            const retraso = c ? retrasoDesde(quien, c, antes) : 0;
            const otra = c && retraso > 0 ? vueltaSegura(quien, c, antes, retraso) : null;
            /*
             * Y si no es la esquina y aquí ya no le cabe otra, sigue por el
             * viento en cola: la esquina queda por delante.
             */
            if (c && otra && (antes >= c.base - 0.5 || otra.holgura >= 1))
              quien.tresSesenta = { ...otra.vuelta, hecho: vuelta.hecho - entera };
            else {
              quien.recorrido = Math.min(antes + (vuelta.hecho - entera), tope);
              quien.tresSesenta = null;
            }
          }
          quien.cedido = 0;
          quien.aguarda = 0;
        } else if (quien.recula !== null && quien.recorrido > quien.recula + 1e-3) {
          /*
           * **Apartándose para dejarte la calle**, hacia atrás por su camino. El
           * que cabe girando da la vuelta donde está y rueda de frente; el que
           * no, va empujado por un tractor, con el morro hacia donde iba. Ver
           * `recula` y `cabeGirando`.
           */
          if (!quien.daLaVuelta) quien.recorrido = Math.max(quien.recula, antes - RECULA_A * dt);
          else if (quien.girado < Math.PI) quien.girado = Math.min(Math.PI, quien.girado + GIRA_A * dt);
          else quien.recorrido = Math.max(quien.recula, antes - RUEDA_DE_VUELTA * dt);
          quien.cedido = 0;
          quien.atascado = 0;
          quien.aguarda += dt;
        } else if (quien.recula === null && quien.girado > 0) {
          /*
           * **Y cuando has pasado, otra vez de cara a su camino** antes de
           * seguir: la vuelta de antes, al revés, parado donde esperaba.
           */
          quien.girado = Math.max(0, quien.girado - GIRA_A * dt);
          quien.cedido = 0;
          quien.atascado = 0;
          quien.aguarda = 0;
        } else {
          /*
           * **Y por las calles, cediéndote el paso.** Ver `cedeA`.
           */
          const velocidad = velocidadDe(quien);
          const quiere = velocidad * dt;
          let puede = quiere;
          let porElTramo = quiere;
          if (porLasCalles(quien)) {
            puede = tuEnTierra ? cedeA(quien, tuEnTierra, quiere, velocidad, dt) : quiere;
            /*
             * **Y fuera del tramo que no es suyo**, y sin echarse encima de
             * los demás. Esperar fuera no cuenta para la paciencia contigo:
             * no es un tapón, es su turno. Ver `repartirLosTramos`.
             */
            /*
             * Menos el que todavía deja la pista: la pista se deja, no se
             * espera en ella. Si el que espera en su doble raya está en su
             * calle —en un campo de una sola salida—, parándose ahí ni él
             * dejaba la pista ni el otro podía entrar, y la frecuencia se
             * quedaba esperando a los dos. Eso lo tiene que evitar la torre
             * antes, al dejar rodar, y no esto.
             */
            const dejandoLaPista = aterrizando(quien);
            if (!dejandoLaPista)
              porElTramo = antesDe(quien.hastaElTramo - quien.recorrido, quiere, dt);
            const porLosOtros = dejandoLaPista
              ? quiere
              : cedeALosOtros(quien, quiere, velocidad, dt);
            /*
             * **Y parado por su tope no cede a nadie ni se atasca** (H152): espera su salida. El que la torre retiene en su
             * puesto quiere rodar, y cerca de tu raya `cedeA` le paraba; la paciencia contigo se acababa y la red del que
             * se queda parado por ti le retiraba a los treinta segundos. Se cuenta solo lo que le para de verdad.
             */
            const hastaSuTope = Math.max(0, tope - antes);
            quien.cedido = Math.min(puede, hastaSuTope) < Math.min(quiere, hastaSuTope) - 1e-6 ? quien.cedido + dt : 0;
            quien.atascado = porLosOtros < 1e-6 && Math.min(quiere, hastaSuTope) > 1e-6 ? quien.atascado + dt : 0;
            const porElDeAlLado = dejandoLaPista ? quiere : antesDelDeAlLado(matricula, quien, quiere, tuEnTierra, dt);
            /*
             * **Y a la W, solo si está libre** (H162): es de una sola mano. Espera fuera, como el que espera fuera de
             * un tramo que no es suyo (`aguarda`), y no dentro, donde taparía a quien sale.
             */
            const alPuesto = c?.enTierra?.alPuesto;
            if (alPuesto && c && quien.marca.camino === c.llegada) {
              const fuera = alPuesto.enLaCalle - ANTES_DE_LA_W;
              if (antes <= fuera + 1e-3 && laWOcupada(quien, tuEnTierra)) porElTramo = Math.min(porElTramo, Math.max(0, fuera - antes));
            }
            puede = Math.min(puede, porElTramo, porLosOtros, porElDeAlLado);
          } else {
            quien.cedido = 0;
            quien.atascado = 0;
          }
          quien.aguarda = porElTramo < quiere - 1e-6 ? quien.aguarda + dt : 0;
          quien.recorrido = Math.min(antes + puede, tope);
          // Y en la parada de la W, quieta: apaga, y el tractor la mete de espaldas (H162).
          const alPuesto = c?.enTierra?.alPuesto;
          if (alPuesto && c && quien.marca.camino === c.llegada && antes <= alPuesto.parada + 1e-3 && quien.recorrido >= alPuesto.parada) {
            quien.recorrido = alPuesto.parada;
            engancharAlLlegar(quien, alPuesto.trayectoria);
          } else if (alPuesto && c && quien.marca.camino === c.llegada && quien.recorrido > alPuesto.parada) {
            // Y metida, quieta: de la parada al puesto solo la mueve el tractor.
            quien.recorrido = Math.max(antes, alPuesto.hasta);
          }
          /*
           * **Y en la esquina de la base, si girando no le queda su hueco,
           * espera turno**; o un poco antes, si en la esquina la vuelta le va
           * a llevar por donde pasas. Ver `SEPARACION_ENTRE_LLEGADAS` y
           * `leTocaEsperar`. Antes de la esquina basta con mirarlo una vez por
           * segundo.
           */
          if (c && llegando(quien) && antes < c.base) {
            const mira =
              quien.recorrido >= c.base ||
              (Math.floor(reloj) !== Math.floor(reloj - dt) &&
                quien.recorrido >= c.base - DESDE_EL_UMBRAL * quien.marca.velocidad);
            const vuelta = mira ? leTocaEsperar(quien, c, quien.recorrido) : null;
            if (vuelta) {
              quien.recorrido = Math.min(quien.recorrido, c.base);
              quien.tresSesenta = vuelta;
              quien.enLaFila = true;
            }
          }
        }
        /*
         * **Y el que se fue al aire por el lado, su giro**, mirándolo una vez por
         * segundo. Ver `girarSiSePuede`.
         */
        if (quien.apartado) {
          const acaba = quien.recorrido >= largoDe(quien.marca.camino) - 0.5;
          if (acaba || Math.floor(reloj) !== Math.floor(reloj - dt)) girarSiSePuede(quien, acaba);
        }
        const largo = largoDe(quien.marca.camino);
        const alFinal = quien.recorrido >= largo - 0.5;
        const esperando = quien.recorrido >= tope - 0.5;
        /*
         * **Y el que está aterrizando o rodando a su sitio no se olvida.**
         * Entre su «en final» y su «pista libre» pasa lo que tarda en posarse
         * y salir de la pista, que es más que el plazo de olvido: se esfumaba
         * rodando por el asfalto. Y después de decir «pista libre» sigue
         * rodando hasta su puesto: se olvida allí, aparcado, no a media calle.
         */
        if (aterrizando(quien) || (porTierra(quien) && !alFinal))
          quien.olvidado = 0;
        /*
         * Y el que viene volando a aterrizar, o dando la vuelta tras una
         * frustrada, se olvida despacio, como el que espera una orden: su
         * vuelo sigue abierto en la frecuencia, y lo que le toca decir espera
         * a que esté donde lo dice —ver `todaviaNo`— y a que la frecuencia
         * pueda hablar, que contigo en final no puede. Con el olvido de
         * siempre se esfumaba en el aire y reaparecía en su marca, un par de
         * kilómetros más atrás: visto desde su mismo viento en cola, un avión
         * de frente.
         */
        else if (
          (esperando && !alFinal) ||
          dandoLaVuelta(quien) ||
          (llegando(quien) && !!c && quien.recorrido < c.toca)
        )
          quien.olvidado += dt * OLVIDO_ESPERANDO;
        else quien.olvidado += dt;
        // El que sentó el banco espera en su puesto lo que el banco quiera (H152). Lo de ceder, ver `hastaSuTope`.
        if (delBanco.has(matricula) && esperando && quien.recorrido < 0.5) quien.olvidado = 0;
        /*
         * **Y el que acabó su camino en el aire, se retira ya** —el que salió,
         * al perderse de vista—. Un avión colgado en el cielo en la esquina del
         * circuito esperando a que lo nombren no es un avión: es un adorno
         * roto. Menos el que se fue al aire, que da otra vuelta: ver
         * `otraVuelta`.
         */
        const enElAire = !!c && quien.grupo.position.y > cota + 60;
        if (alFinal && enElAire && !porTierra(quien)) {
          if (dandoLaVuelta(quien)) otraVuelta(quien);
          else quien.olvidado = Infinity;
        }
        /*
         * **La red de la roja eterna**: uno que ocupa la pista y ha dejado de
         * avanzar se retira, y con él lo que bloqueaba. Ver `QUIETO`.
         */
        // Dando la vuelta de espera no está quieto: está esperando turno.
        if (
          aterrizando(quien) &&
          !quien.tresSesenta &&
          dt > 0 &&
          quien.recorrido - antes < 1e-4
        )
          quien.quieto += dt;
        else quien.quieto = 0;
        if (dt > 0) quien.avanza = !!quien.tresSesenta || quien.recorrido - antes > 1e-4;
        /*
         * **Y la red del que se queda parado por ti**: frente a frente en una
         * calle, o con tu avión en mitad de su camino, se retira. Detrás de ti
         * en la fila de la doble raya no: ahí se espera tu turno. Ver
         * `PACIENCIA_CON_QUIEN_JUEGA`.
         */
        /*
         * Y el que reculó para dejarte la calle no está harto: espera a que
         * pases, con su propia red. Ver `ESPERA_RECULADO`.
         */
        const reculado = quien.recula !== null;
        const harto = reculado
          ? quien.aguarda > ESPERA_RECULADO
          : quien.cedido > PACIENCIA_CON_QUIEN_JUEGA && !tuEnTierra?.esperandoLaPista;
        /*
         * **Y la de dos del tráfico que se esperan el uno al otro en la
         * plataforma**: el que llegó y ya dejó la pista se da por aparcado.
         * Ver `ATASCO_ENTRE_ELLOS`.
         *
         * «Ya dejó la pista» es lo mismo que para la radio y para la red de
         * `QUIETO`: no estar `aterrizando`, que admite medio metro antes de
         * `fuera`. Aquí se pedía haber pasado `fuera` entero, y el que se
         * paraba en ese medio metro no entraba en ninguna de las dos redes:
         * en Pilar, con la pista de la AMDT AIRAC 02/2026, la avioneta que
         * llega se queda a un paso del único puesto, donde la torre retiene a
         * la que sale; ya había dicho «pista libre», pero la que salía seguía
         * retenida por ella y no se movía ninguna.
         */
        const aparcado =
          quien.atascado > ATASCO_ENTRE_ELLOS &&
          !!c &&
          quien.marca.camino === c.llegada &&
          !aterrizando(quien);
        if (quien.olvidado > SE_VA_A_LOS || quien.quieto > QUIETO || harto || aparcado) {
          quitar(matricula, quien);
          continue;
        }
        if (
          c &&
          quien.marca.camino === c.llegada &&
          antes < c.toca &&
          quien.recorrido >= c.toca
        ) {
          quien.cruzo = reloj;
          rehacerLaLlegada(quien);
        }
        /*
         * **Y en la fila de salida**: desde cuándo espera listo en su doble
         * raya, y cuándo se fue al aire el último, para su estela.
         */
        const enTierraSale = c?.enTierra && quien.marca.camino === c.salida ? c : null;
        quien.listoDesde =
          enTierraSale &&
          quien.recorrido >= enTierraSale.espera - 1 &&
          quien.recorrido <= enTierraSale.espera + 0.5
            ? (quien.listoDesde ?? reloj)
            : null;
        if (
          enTierraSale?.enTierra &&
          antes < enTierraSale.enTierra.despega &&
          quien.recorrido >= enTierraSale.enTierra.despega
        )
          laUltimaSalida = { matricula, estela: quien.tipo.estela, hora: reloj };
        if (
          c &&
          quien.marca.camino === c.sinPermiso &&
          antes < c.decide &&
          quien.recorrido >= c.decide
        ) {
          /*
           * **Sin permiso y con la pista libre, se pregunta antes de irse.**
           * Era lo que pasaba casi siempre: medido con quien juega esperando
           * en la roja y la instructora callada, 28 de cada 42 que se iban
           * al aire lo hacían con la pista libre y nadie con ella, porque su
           * «cleared to land» no encontró hueco en la frecuencia entre la
           * final y la decisión; con la instructora hablando un tercio del
           * rato, 54 de 62, y callados. Desde el punto de espera eso es un
           * avión que baja estabilizado y no aterriza. Una torre con la pista
           * libre le da el permiso tarde, y aterriza; la frecuencia lo apunta
           * —y lo dice si puede—. Con la pista de otro, al aire. Ver
           * `autorizarAlLlegar` en `flight/radio.ts`.
           */
          if (!pistaOcupadaPorOtro(matricula) && alLlegarSinPermiso?.(matricula)) {
            quien.marca = { ...quien.marca, camino: c.llegada };
            quien.conPermiso = true;
          } else if (pistaOcupadaPorOtro(matricula) && sigueHastaElUmbral(quien, c)) {
            // Al umbral va a estar libre: sigue, y el permiso por debajo.
            quien.marca = { ...quien.marca, camino: c.llegada };
            quien.continua = true;
          } else {
            const aqui = porElCamino(quien.marca.camino, quien.recorrido)?.sitio;
            const porElLado = aqui && alAirePorElLado(quien, c, aqui);
            if (porElLado) {
              quien.marca = porElLado;
              quien.recorrido = 0;
            }
            (seFueron ??= []).push(matricula);
          }
        } else if (
          /*
           * **Con permiso, y la pista ocupada en la decisión: al aire.** No
           * se le da permiso con nadie encima —ver `todaviaNo`—, pero la pista
           * se puede ocupar después: quien juega entrando sin luz verde, uno
           * que tarda en dejarla. El que tiene que cruzar el umbral no lo
           * cruza hasta que la pista esté libre, y si no da tiempo, frustra.
           */
          c &&
          quien.marca.camino === c.llegada &&
          antes < c.decide &&
          quien.recorrido >= c.decide &&
          pistaOcupadaPorOtro(matricula)
        ) {
          if (sigueHastaElUmbral(quien, c)) quien.continua = true;
          else {
            alAireYa(quien, c);
            (seFueron ??= []).push(matricula);
          }
        } else if (
          /*
           * **Y el que siguió con la pista ocupada**: en cuanto la tiene libre,
           * su permiso, que llega por debajo de la decisión; y si deja de estar
           * claro que vaya a estarlo al umbral, o llega a él sin ella, al aire.
           */
          c &&
          quien.continua &&
          quien.marca.camino === c.llegada &&
          quien.recorrido < c.toca
        ) {
          const libre = libreDentroDe(quien, 0) === 0;
          if (libre && (quien.conPermiso || alLlegarSinPermiso?.(matricula))) {
            quien.conPermiso = true;
            quien.continua = false;
          } else if (!sigueHastaElUmbral(quien, c)) {
            alAireYa(quien, c);
            (seFueron ??= []).push(matricula);
          }
        } else if (
          /*
           * **Y sin permiso, en final y sin su hueco: al aire ya**, sin bajar
           * hasta la decisión detrás de quien va delante. Solo pasa si quien
           * juega se mete en final por delante después de que éste girara.
           */
          c &&
          quien.marca.camino === c.sinPermiso &&
          !quien.tresSesenta &&
          quien.recorrido >= c.entra &&
          quien.recorrido < c.decide &&
          demasiadoCerca(quien)
        ) {
          alAireYa(quien, c);
          (seFueron ??= []).push(matricula);
        }
        if (!quien.remolque) tractorDelQueSeAparta(quien, antes, dt);
        colocar(quien);
        alumbrar(quien);
      }
      // Casi siempre nadie: sin lista nueva en cada fotograma.
      return seFueron ?? NADIE;
    },
    cederleElTurno(matricula) {
      if (matricula === null) cedenA = null;
      else if (cedenA?.matricula !== matricula) cedenA = { matricula, desde: reloj };
    },
    puedeSalirSinEsperarte(matricula) {
      const quien = aviones.get(matricula);
      const c = quien?.caminos;
      if (!quien || !c || quien.marca.camino !== c.salida) return false;
      if (quien.recorrido < c.espera - 1) return false;
      if (pistaOcupadaPorOtro(matricula)) return false;
      const remonta = loQueTardaEnRemontar(quien, matricula);
      /*
       * Y si es a quien se le cede el turno, sin los que dan su vuelta de espera:
       * la dan por él, y al cerrarla dan otra mientras no se haya ido (H102).
       */
      const cedido = cedenA?.matricula === matricula && suTurnoDeSalir(null).length > 0;
      if (llegaAntesDeQueSalga(quien.tipo, "torre.clearedTakeoff", remonta, false, false, cedido))
        return false;
      return !(
        laUltimaSalida &&
        laUltimaSalida.matricula !== matricula &&
        reloj - laUltimaSalida.hora <
          separacionDeSalida(laUltimaSalida.estela, quien.tipo.estela)
      );
    },
    sigueEnLaPista(matricula) {
      const quien = aviones.get(matricula);
      return !!quien && aterrizando(quien);
    },
    todaviaNo(matricula, clave, retenido) {
      const quien = aviones.get(matricula);
      if ((clave === EMPIEZA_A_RODAR || clave === CON_SALUDO) && remolcandoHastaSuCalle(matricula, clave, quien, retenido))
        return true;
      /*
       * **Y la pista no se da con nadie encima**, ni para salir con alguien
       * a punto de llegar: el que la pida espera su turno sin perderlo. La
       * pista es de uno por vez, y el que despega la sigue pisando hasta que
       * tiene las ruedas en el aire. Ver `encimaDeLaPista` y
       * `llegaAntesDeQueSalga`.
       */
      if (
        clave === "torre.clearedLand" ||
        clave === "torre.lineUpWait" ||
        clave === "torre.clearedTakeoff"
      ) {
        /*
         * **Y la salida se da en el punto de espera**, no rodando hacia él.
         * Se daba a su hora de radio, con el avión todavía a un kilómetro por
         * las calles: minutos después llegaba a la pista y entraba sin que
         * nadie le mirara, con otro aterrizando —medido en Pettirossi, un
         * bimotor entrando en la pista con un reactor en su carrera—. Se
         * espera a que esté en su doble raya, que es donde se pide.
         */
        const c = quien?.caminos;
        if (
          c &&
          clave !== "torre.clearedLand" &&
          quien!.marca.camino === c.salida &&
          quien!.recorrido < c.espera - 1
        )
          return true;
        if (pistaOcupadaPorOtro(matricula)) return true;
        if (
          clave !== "torre.clearedLand" &&
          llegaAntesDeQueSalga(
            quien?.tipo ?? tipoDe(matricula),
            clave,
            loQueTardaEnRemontar(quien, matricula),
            true,
            clave === "torre.clearedTakeoff" && !!quien && encimaDeLaPista(quien),
          )
        )
          return true;
        // Y detrás de uno más lento, cuando se aparte. Ver `seEchariaEncima`.
        if (clave === "torre.clearedTakeoff" && quien && seEchariaEncima(matricula, quien))
          return true;
        /*
         * **Y detrás de una salida más grande, sus dos minutos de estela**
         * antes de despegar (Doc 4444, 5.8.3.1). Alinearse sí puede: lo que
         * se separa es el despegue. Ver `separacionDeSalida`.
         */
        if (
          clave === "torre.clearedTakeoff" &&
          laUltimaSalida &&
          laUltimaSalida.matricula !== matricula &&
          reloj - laUltimaSalida.hora <
            separacionDeSalida(
              laUltimaSalida.estela,
              (quien?.tipo ?? tipoDe(matricula)).estela,
            )
        )
          return true;
      }
      if (!quien) return noCabeTodavia(matricula, clave);
      /*
       * **Y la frustrada del guion, con la pista ya libre y tú subiendo por
       * delante, no se manda** (H96): la torre no sube a uno por encima de tu
       * salida sin que le haga falta. Aterriza: ver `autorizarAlLlegar` en
       * `flight/radio.ts`.
       */
      if (clave === "torre.goAround") {
        const aqui = porElCamino(quien.marca.camino, quien.recorrido)?.sitio;
        return (
          !!aqui &&
          llegando(quien) &&
          !pistaOcupadaPorOtro(matricula) &&
          !opciones.quienJuega?.()?.sale?.conLaPista &&
          subesPorDelante(aqui)
        );
      }
      // Viento en cola y final, cuando haya vuelto al circuito. Ver `sinSaltar`.
      if ((clave === "otro.enCola" || clave === "otro.final") && dandoLaVuelta(quien))
        return true;
      /*
       * **Y el viento en cola, a la altura de la cabecera**, que es donde se
       * canta. Al que vuelve a dar la vuelta tras una frustrada se le oía
       * nada más empezar el viento en cola, dos kilómetros antes: con eso la
       * final le llegaba tarde y se esfumaba esperándola. Ver `sinSaltar`.
       */
      const c = quien.caminos;
      const marca = c?.marcas["otro.enCola"];
      if (
        clave === "otro.enCola" &&
        c &&
        marca &&
        (quien.marca.camino === c.llegada || quien.marca.camino === c.sinPermiso) &&
        quien.recorrido < marca.metros
      )
        return true;
      if (clave === "otro.pistaLibre") return aterrizando(quien);
      if (clave === "otro.final") return enLaBase(quien);
      return false;
    },
    enFinal(matricula) {
      const quien = aviones.get(matricula);
      const c = quien?.caminos;
      if (!quien || !c || !aterrizando(quien)) return null;
      if (quien.recorrido < c.entra) return null;
      return Math.max(0, c.toca - quien.recorrido);
    },
    puestosQueTienen() {
      return puestosDelTrafico(null).ocupados;
    },
    dondeParan() {
      const puntos: { x: number; z: number; sale: boolean; hay: boolean }[] = [];
      for (const c of caminosPorTipo.values()) {
        if (!c?.enTierra) continue;
        const raya = porElCamino(c.salida, c.espera);
        if (raya) puntos.push({ x: raya.sitio.x, z: raya.sitio.z, sale: true, hay: false });
      }
      for (const quien of aviones.values()) {
        const c = quien.caminos;
        if (!c?.enTierra) continue;
        // El que la torre tiene en su puesto ocupa su puesto, como uno aparcado.
        const quieto = enSuPuesto(quien);
        const sale =
          !quieto && quien.marca.camino === c.salida && quien.recorrido < c.enTierra.despega;
        const llega =
          quieto || (quien.marca.camino === c.llegada && quien.recorrido >= c.toca);
        if (sale || llega)
          puntos.push({
            x: quien.grupo.position.x,
            z: quien.grupo.position.z,
            sale,
            hay: true,
          });
      }
      return puntos;
    },
    dibujado(matricula) {
      return aviones.has(matricula);
    },
    esperaSuRemolque(matricula) {
      const quien = aviones.get(matricula);
      return !!quien?.remolque && !!quien.caminos?.enTierra?.empuje?.trayectoria.haciaDelante && enSuPuesto(quien);
    },
    pideElPowerBack(matricula) {
      const quien = aviones.get(matricula);
      return !!quien?.caminos?.enTierra?.porPotencia && !quien.powerBackAutorizado && quien.recorrido < 0.5;
    },
    autorizarElPowerBack(matricula) {
      const quien = aviones.get(matricula);
      if (quien) quien.powerBackAutorizado = true;
    },
    delanteEnLaSalida() {
      return [...aviones]
        .filter(
          ([, q]) =>
            q.listoDesde !== null &&
            (tuEsperasDesde === null || q.listoDesde <= tuEsperasDesde),
        )
        .sort(([, a], [, b]) => a.listoDesde! - b.listoDesde!)
        .map(([m]) => m);
    },
    ultimaSalida() {
      if (!laUltimaSalida) return null;
      const { matricula, estela, hora } = laUltimaSalida;
      return { matricula, estela, hace: reloj - hora };
    },
    tramosQueTienen() {
      return losQueTienen;
    },
    maniobraAlLadoDe(puesto) {
      return quienManiobraEn(deAlLado(puesto), null);
    },
    quienDejaLaPistaPorSuRaya,
    teCedenElPaso() {
      const quienes: string[] = [];
      for (const [m, q] of aviones)
        if (q.frenteATi === "espera" && q.aguarda > 0) quienes.push(m);
      return quienes;
    },
    remonta(matricula) {
      return loQueLeQuedaPorRemontar(aviones.get(matricula), matricula);
    },
    quienTapaSuSalida(matricula) {
      const yo = aviones.get(matricula);
      const c = yo?.caminos ?? caminosDe(tipoDe(matricula));
      if (!c?.enTierra) return null;
      const salida = yo ? suSalidaDeLaPista(yo) : porDelanteDe(c.llegada, c.toca, Infinity);
      for (const [m, b] of aviones) {
        if (m === matricula || !haciaSuRaya(b)) continue;
        const raya = rayaDe(b.caminos);
        if (raya && enElCamino(raya, salida)) return m;
        /*
         * **Y la que el tractor saca de la GA 2, o arranca en la W, también por su calle** (H161). Todavía no ha dicho
         * «rodando», y la torre la retendría por éste en cuanto lo dijera, ya fuera de su puesto: que espere él a
         * llamar, como espera el que saldría por la doble raya de otro que rueda. Lo que la retiene en su puesto ya lo
         * mira `quienDejaLaPistaPorSuRaya`; éste es el que no estaba cuando la sacaron.
         */
        const c2 = b.caminos!;
        if (!c2.enTierra?.empuje?.trayectoria.haciaDelante || b.marca.camino !== c2.salida || (!b.remolque && !arrancandoSuelta(b))) continue;
        if (porDelanteDe(c2.salida, 0, c2.espera, PASA_A_TU_LADO / 2).some((p) => enElCamino(p, salida))) return m;
      }
      return null;
    },
    seVaAntesQueTu(matricula) {
      const quien = aviones.get(matricula);
      const c = quien?.caminos;
      // Ya alineado, o sin ser uno que sale: lo que le quede no se cuenta aquí.
      if (!quien || !c?.enTierra || quien.marca.camino !== c.salida) return true;
      if (quien.recorrido >= c.enTierra.eje - 1) return true;
      const alUmbral = opciones.quienJuega?.()?.alUmbral ?? null;
      return leDaTiempo(alUmbral, loQueTardaEnIrse(matricula, quien, c));
    },
    enTuSalida() {
      const alUmbral = opciones.quienJuega?.()?.alUmbral ?? null;
      /*
       * Y solo si le da tiempo a irse antes de que llegues, **con lo que
       * espera a que la pista quede libre**: sin eso se le daba la salida a
       * uno al que la torre, en ese mismo paso, veía sin tiempo, y a ti te
       * mandaba al aire por él. Ver `leDaTiempo`.
       */
      return tapanTuSalida()
        .filter((q) => leDaTiempo(alUmbral, q))
        .map((q) => q.matricula);
    },
    tapanTuSalida,
    esperanPorTi() {
      const quienes: string[] = [];
      for (const [matricula, quien] of aviones)
        if (quien.cedido > 0 && quien.marca.camino === quien.caminos?.salida)
          quienes.push(matricula);
      return quienes;
    },
    quienes() {
      return [...aviones].map(([matricula, quien]) => ({
        matricula,
        x: quien.grupo.position.x,
        y: quien.grupo.position.y,
        z: quien.grupo.position.z,
        conPermiso: quien.conPermiso,
        llegando: llegando(quien),
        tipo: quien.tipo.id,
        enLaPista: encimaDeLaPista(quien),
        esperandoTurno: !!quien.tresSesenta,
        // El giro del modelo es el rumbo negado. Ver `giroDelModelo`.
        rumbo: ((((-quien.grupo.rotation.y * 180) / Math.PI) % 360) + 360) % 360,
      }));
    },
    porDentro() {
      return [...aviones].map(([matricula, quien]) => {
        const c = quien.caminos;
        const camino = !c
          ? ("sin caminos" as const)
          : quien.marca.camino === c.llegada
            ? ("llegada" as const)
            : quien.marca.camino === c.sinPermiso
              ? ("sinPermiso" as const)
              : quien.marca.camino === c.salida
                ? ("salida" as const)
                : ("otro" as const);
        return {
          matricula,
          tipo: quien.tipo.id,
          camino,
          recorrido: Math.round(quien.recorrido),
          espera: c ? Math.round(c.espera) : null,
          despega: c?.enTierra ? Math.round(c.enTierra.despega) : null,
          toca: c ? Math.round(c.toca) : null,
          fuera: c ? Math.round(c.fuera) : null,
          base: c ? Math.round(c.base) : null,
          entra: c ? Math.round(c.entra) : null,
          decide: c ? Math.round(c.decide) : null,
          velocidad: quien.marca.velocidad,
          conPermiso: quien.conPermiso,
          continua: quien.continua,
          cedido: +quien.cedido.toFixed(1),
          quieto: +quien.quieto.toFixed(1),
          alto: Math.round(quien.grupo.position.y - cota),
          /** El puesto que tiene, si tiene uno. Ver `puestosDelTrafico`. */
          puesto: puestoDe(c, quien.marca.camino, quien.recorrido, quien.tipo),
          frenteATi: quien.frenteATi,
          aguarda: +quien.aguarda.toFixed(1),
          girado: +quien.girado.toFixed(3),
          conTractor: quien.dibujoDelRemolque !== null,
          tractor: quien.remolque
            ? { x: +quien.remolque.tractor.x.toFixed(2), z: +quien.remolque.tractor.z.toFixed(2), fase: quien.remolque.fase }
            : null,
        };
      });
    },
    libreDentroDe: (alUmbral) => libreDentroDe(null, alUmbral),
    estorbanTuSalida,
    ladoDeTuVuelta,
    ocupanLaPista() {
      return [...aviones]
        .filter(([, quien]) => encimaDeLaPista(quien))
        .map(([matricula]) => matricula);
    },
    pasoPorDelante(matricula, x, z, vista = Infinity) {
      const quien = aviones.get(matricula);
      const c = quien?.caminos;
      if (!quien || !c || quien.marca.camino !== c.llegada) return false;
      if (quien.recorrido < c.toca || quien.recorrido >= c.fuera - 0.5) return false;
      if (Math.hypot(quien.grupo.position.x - x, quien.grupo.position.z - z) > vista) return false;
      const suyo = enEjesDePista(quien.grupo.position.x, quien.grupo.position.z, runway.x, runway.z, runway.heading);
      const tuyo = enEjesDePista(x, z, runway.x, runway.z, runway.heading);
      return suyo.along > tuyo.along + PASADO_POR_DELANTE;
    },
    secuencia() {
      const fila: ReturnType<Trafico["secuencia"]> = [];
      for (const [matricula, quien] of aviones) {
        const hora = horaDeUmbral(quien);
        if (hora === null) continue;
        fila.push({
          matricula,
          alUmbral: hora - reloj,
          velocidad: quien.marca.velocidad,
          esperandoTurno: !!quien.tresSesenta,
          enFinal:
            !quien.tresSesenta &&
            !!quien.caminos &&
            hora > reloj &&
            quien.recorrido >= quien.caminos.entra,
        });
      }
      return fila.sort((a, b) => a.alUmbral - b.alUmbral);
    },
    vaciar() {
      for (const [matricula, quien] of aviones) quitar(matricula, quien);
      laUltimaSalida = null;
      tuEsperasDesde = null;
      tramoDe.clear();
      losQueTienen = [];
    },
    dispose() {
      desmontado = true;
      for (const quien of aviones.values()) {
        guardarElTractor(quien);
        grupo.remove(quien.grupo);
        quien.luces.dispose();
      }
      aviones.clear();
      materialDeLasLuces.dispose();
      // Los cuerpos buenos no: son de la página, y el tráfico del campo
      // siguiente los vuelve a usar. Ver `horneados`.
      for (const g of geometrias.values()) g.dispose();
      geometrias.clear();
      materialDeFabrica.dispose();
    },
  };
  return api;
}

function colocar(quien: Volando): void {
  /*
   * **Empujado, donde le lleva el tractor**, con el morro hacia donde miraba: el
   * camino va de espaldas, y su rumbo es el de la marcha, no el del morro. La
   * altura, la del camino. Ver `empujar`.
   */
  const r = quien.remolque;
  /*
   * **Y la que el tractor mete de espaldas en la GA 2** (H162): también donde la lleva él. Pasada la parada de la W sin
   * tractor, ya aparcada o puesta ahí por una llamada, como la deja el empuje, mirando como aparca: el camino de ahí al
   * puesto va de espaldas, y su rumbo es el de la marcha.
   */
  const alPuesto = quien.caminos?.enTierra?.alPuesto;
  const metida = !!alPuesto && quien.marca.camino === quien.caminos?.llegada && quien.recorrido > alPuesto.parada + 1e-3;
  if (alPuesto && metida && !r) {
    const e = alPuesto.trayectoria;
    const a = poseDelEmpuje(e, Math.min(1, (quien.recorrido - alPuesto.parada) / Math.max(1e-6, alPuesto.hasta - alPuesto.parada)) * e.largo);
    const y = porElCamino(quien.marca.camino, quien.recorrido)?.sitio.y ?? quien.grupo.position.y;
    quien.grupo.position.set(a.x, y, a.z);
    quien.grupo.rotation.y = giroDelModelo(a.rumbo);
    quien.grupo.rotation.x = 0;
    return;
  }
  if (r && quien.caminos && (quien.marca.camino === quien.caminos.salida || quien.marca.camino === quien.caminos.llegada)) {
    const a = r.avion;
    const y = porElCamino(quien.marca.camino, quien.recorrido)?.sitio.y ?? quien.grupo.position.y;
    quien.grupo.position.set(a.x, y, a.z);
    quien.grupo.rotation.y = giroDelModelo(a.rumbo);
    /*
     * **Con el tractor debajo, la rueda de morro en vilo** y el morro unos centímetros
     * arriba, sobre las principales, como el de quien juega. Esperando su turno en el
     * puesto todavía no hay tractor dibujado, y está en el suelo. Ver
     * `Remolque.ruedaEnVilo`.
     */
    const cuerpo = CUERPO_DEL_TRAFICO[quien.tipo.id];
    const principales = cuerpo.batalla - MORRO_DEL_TRAFICO[quien.tipo.id].rueda;
    const vilo = quien.dibujoDelRemolque
      ? morroEnVilo(r.ruedaEnVilo, cuerpo.batalla, principales)
      : { cabeceo: 0, sube: 0 };
    quien.grupo.rotation.x = vilo.cabeceo;
    quien.grupo.position.y += vilo.sube;
    return;
  }
  const donde = quien.tresSesenta
    ? enElTresSesenta(quien.tresSesenta)
    : porElCamino(quien.marca.camino, quien.recorrido);
  if (!donde) return;
  quien.grupo.position.set(donde.sitio.x, donde.sitio.y, donde.sitio.z);
  /*
   * **Y el giro del modelo es el rumbo negado, no el rumbo.**
   *
   * `porElCamino` devuelve un **rumbo de brújula** —la misma cuenta que
   * `rumboHacia`, `atan2(dx, -dz)`— y eso no es lo que pide `rotation.y`. Con
   * el morro del modelo mirando a −Z, girar un objeto para que apunte a un
   * rumbo pide el ángulo contrario; es la misma cuenta que ya hace la sombra
   * del avión del jugador: `blobShadow.rotation.y = -state.heading`.
   *
   * Con el signo cambiado el avión no queda al revés, queda **espejado en el
   * eje norte-sur**: acierta yendo al norte y al sur y falla en todo lo demás,
   * que en pantalla se ve como un avión rodando de medio lado. Dicho jugando:
   * «esa avioneta que se ve rodando de medio lado ya me dirás lo que
   * significa».
   *
   * Que acierte en dos de los cuatro rumbos cardinales es lo que lo hizo
   * durar: mirando una captura cualquiera hay una de cada dos de que parezca
   * bien. La conversión vive en `giroDelModelo`, con nombre y con prueba,
   * porque el fallo fue confundir dos números que se parecen.
   */
  // Y el que se aparta dando la vuelta, con lo que lleva girado. Ver `girado`.
  quien.grupo.rotation.y = giroDelModelo(donde.rumbo + quien.girado);
  const cabeceo = cabeceoDelQueSale(quien);
  quien.grupo.rotation.x = cabeceo;
  /*
   * Y rota sobre las ruedas de atrás, no sobre su centro: el morro sube y la
   * cola baja, y las ruedas siguen en el asfalto.
   */
  if (cabeceo > 0)
    quien.grupo.position.y += Math.sin(cabeceo) * quien.tipo.envergadura * RUEDAS_DETRAS;
  /*
   * **Y el que se aparta empujado, con la rueda de morro en vilo** en la cuna
   * del tractor, como el que sale de su puesto. Ver `tractorDelQueSeAparta`.
   */
  if (quien.dibujoDelRemolque && !quien.remolque) {
    const cuerpo = CUERPO_DEL_TRAFICO[quien.tipo.id];
    const principales = cuerpo.batalla - MORRO_DEL_TRAFICO[quien.tipo.id].rueda;
    const vilo = morroEnVilo(LEVANTA_LA_RUEDA, cuerpo.batalla, principales);
    quien.grupo.rotation.x = vilo.cabeceo;
    quien.grupo.position.y += vilo.sube;
  }
}

/**
 * **Dónde van las ruedas de atrás**, por detrás del centro del avión, en
 * envergaduras: un poco por detrás del ala, que es donde las lleva un avión
 * con rueda de morro.
 */
const RUEDAS_DETRAS = 0.06;

/** El cabeceo de quien corre o sube por el camino de salida, rad. Ver `cabeceoDe`. */
function cabeceoDelQueSale(quien: Volando): number {
  const c = quien.caminos;
  const t = c?.enTierra;
  if (!c || !t || t.despega <= 0 || quien.tresSesenta) return 0;
  if (quien.marca.camino !== c.salida) return 0;
  return cabeceoDe(t.tipo, quien.recorrido - t.eje);
}
