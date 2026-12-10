/**
 * **Un ejercicio de emergencia en marcha**: cuándo falla, qué toca después y
 * cómo acaba.
 *
 * `ejercicios.ts` dice **qué** se puede practicar; esto lo hace pasar, paso a
 * paso y en el orden de una tripulación de verdad. No habla, no dibuja y no
 * toca el avión: lee cómo va el vuelo y devuelve **sucesos** —«falla ahora el
 * motor izquierdo», «asegurá el motor», «declará»—, y el juego decide quién
 * dice cada cosa en cada peldaño. Así se puede probar sin three.js y sin
 * audio, y la escalera sigue viviendo en un solo sitio, `escalera.ts`.
 *
 * ## El orden, que es lo que se enseña
 *
 * **Antes de V1**, en la carrera: se para. Gas atrás, frenos —y reversa donde
 * la hay—, y se acabó el ejercicio cuando el avión está quieto. Parar a tiempo
 * **es** hacerlo bien, y cuenta como una frustrada: renunciar es ganar.
 *
 * **En el bimotor de pistón no hay V1**, y lo que manda es su manual: con las
 * ruedas en el suelo, o recién despegado con el tren todavía fuera, se para;
 * con el tren dentro y subiendo, se sigue. Ver `conV1` en `decide-con-v1.ts`.
 * Aquí «antes de V1» quiere decir eso: **donde su manual manda parar**.
 *
 * **Pasada V1**, o ya en el aire: se vuela. Primero el avión —el pie del lado
 * del motor bueno, la nariz a la velocidad de un motor, el tren dentro—, y
 * **nada más hasta tener altura**: en un avión de línea no se toca ningún
 * mando de motor por debajo de cuatrocientos pies. Allí la compañera asegura
 * el motor parado. Después se declara la emergencia, y la torre aparta a todos
 * y pone a los bomberos junto a la pista. Y se vuelve a aterrizar.
 *
 * **Si sale mal**, sale mal el ejercicio: se dice con calma y se repite. Nadie
 * se hace daño en un simulador, y eso se puede decir tal cual.
 *
 * **Sin aire en la cabina**, los motores van bien y lo que se vuela es el
 * descenso de emergencia: aquí solo se dice cuándo se va el aire, y el
 * procedimiento —el aviso, las máscaras, la bajada, el MAYDAY— lo lleva el
 * juego con `despresurizacion.ts`. Lo demás es lo de cualquier emergencia
 * declarada: la torre aparta a todos, los bomberos esperan junto a la pista y
 * se vuelve a aterrizar.
 *
 * **La carga que se suelta** tampoco toca un motor: aquí solo se dice cuándo
 * se suelta, y lo que se corre lo cuenta `carga-suelta.ts`. Su procedimiento
 * es volar el avión y aterrizar en el campo más cercano, sin declarar: ni
 * llamada ni bomberos, que nada se ha roto. Ver el ADR 0033, enmienda H38g.
 *
 * **El tren de morro que no sale** tampoco: al sacar el tren para aterrizar,
 * la pata de morro se queda en su pozo. Lo primero es lo de su manual: con la
 * roja que sigue, subir el tren y volver a bajarlo —«Recycle gear if
 * indication continues» (POH del Seneca III, VB-1110, p. 3-8)—; después, la
 * extensión de emergencia, que la compañera prueba en cuanto se va por debajo
 * de la velocidad a la que se puede; no sale, y entonces se declara —PAN PAN:
 * algo va mal y hay tiempo— y se aterriza con la nariz arriba. Los bomberos,
 * esperando. Y justo antes de tocar, la compañera corta la batería, los
 * magnetos y el combustible, que es la lista de su toma sin tren (p. 3-9).
 * Ver el ADR 0014, enmiendas H70 y H233.
 *
 * **La radio que se calla** tampoco: aquí solo se dice cuándo, y qué enseña
 * la lámpara de la torre a cada paso —la lee el juego con la misma regla de
 * sus permisos, ver `fallo-de-radio.ts`—. Cada luz nueva es un paso, y tras
 * los destellos verdes se espera a que las alas contesten (de día; de noche
 * contesta la instructora con los faros). Sin declarar nada: ni llamada, que
 * no hay radio, ni bomberos, que nada se ha roto. Se acaba parado en la pista,
 * y se sabe si se tomó con la verde. Ver el ADR 0014, enmienda H71.
 *
 * **La rueda que revienta en la carrera** tampoco: aquí se dice cuándo y de
 * qué lado, y después lo que decide quien vuela manda. Si para en la pista,
 * se acaba ahí, y está bien. Si sigue, ya en el aire y subiendo se deja el
 * tren fuera y a los cuatrocientos pies se avisa con PAN PAN —algo va mal y
 * hay tiempo—; en la final se cuenta la toma, y al tocar se enseña otra vez el
 * pie. Ver el ADR 0014, enmienda H74.
 *
 * **Y la que revienta al tomar** es la misma rueda con otro orden: al poco de
 * tocar, el pie; después el freno, suave y parejo; y ya despacio, parar en la
 * pista. Ahí se acaba, con los bomberos al lado. Quien la deja rodando también
 * acaba bien: se cuenta por qué es mejor parar. Y quien se va al aire con la
 * rueda rota vuelve como en la de la carrera. Ver el ADR 0014, enmienda H84.
 *
 * **El ave en el motor** es un motor que sigue en marcha y petardea. Primero se
 * vuela, y no se toca nada: «the first priority task of the flight crew is to
 * "fly the airplane"» (FAA, *Airplane Turbofan Engine Operation and
 * Malfunctions*, p. 24). Con el avión sujeto y a cuatrocientos pies, la
 * compañera lleva esa palanca atrás hasta que se calla, espera y la avanza
 * despacio. Si aguanta, se deja donde aguanta y se avisa con PAN PAN; si vuelve
 * a estallar, se para, y entonces es un bimotor con un motor: MAYDAY, como
 * siempre. Y se vuelve. Ver el ADR 0014, enmienda H77.
 *
 * **El pasajero que se pone malo** no toca nada del avión: subiendo, la
 * tripulación de cabina avisa, y a los pocos segundos se avisa a la torre con
 * PAN PAN —alguien a bordo necesita ayuda y el avión está bien, que es la
 * urgencia—. Después se cuenta por qué hay que tocar suave con el avión
 * pesado y, en la final, cómo. Se acaba como cualquier vuelta, parado en la
 * pista, con los bomberos esperando. Ver el ADR 0019, enmienda H178.
 *
 * **El ave contra el parabrisas** tampoco toca nada del avión: subiendo, un
 * golpe y una mancha, y la capa de fuera del cristal rajada. Aguanta, que es
 * para lo que está hecho, y primero se vuela, mirando por lo que se ve. Con
 * el avión sujeto y a cuatrocientos pies, la compañera mira qué capa se ha
 * rajado, que es lo primero que pide la lista: la punta de un lápiz en la raja
 * y mover la cabeza; si la raja se mueve respecto de la punta, no es la de
 * dentro (*737 NG Flight Crew Training Manual*, p. 8.49). Después se avisa a
 * la torre del ave y se vuelve, a que lo revisen. Sin declarar nada ni
 * bomberos: el avión vuela igual. Se acaba como cualquier vuelta, parado en la
 * pista. Ver el ADR 0014, enmienda H227.
 */

import type { AircraftConfig } from "./aircraft";
import { conV1, type Averia, type Ejercicio, type Momento } from "./ejercicios";
import { motoresDeFuera } from "./motores";
import { AlasQueContestan, type LuzSinRadio } from "./fallo-de-radio";
import { PalancaDelAve, type PasoDeLaPalanca } from "./ave-en-el-motor";

/** Cómo va el vuelo, lo que la práctica necesita mirar. Todo en m y m/s. */
export interface Lectura {
  readonly enElSuelo: boolean;
  /** En la carrera de despegue, según la fase del vuelo. */
  readonly corriendo: boolean;
  /** Las ruedas en la pista. */
  readonly enPista: boolean;
  /** La velocidad indicada. */
  readonly indicada: number;
  /** La altura sobre el campo. */
  readonly sobreElCampo: number;
  readonly vertical: number;
  /** Quieto en el suelo. */
  readonly parado: boolean;
  /** Si el vuelo acaba de terminar en un percance. */
  readonly percance: boolean;
  /** Alineado con una cabecera y cerca: la pista delante. */
  readonly enFinal: boolean;
  /**
   * **El tren**: `fuera` sin pedir que entre —o sin tren que meter—;
   * `entrando`, pedido dentro y de camino; `dentro`, del todo. Lo mira el
   * bimotor de pistón, que decide con él: ver `conV1`.
   */
  readonly tren: "fuera" | "entrando" | "dentro";
  /**
   * **Con la radio callada, lo que enseña la lámpara de la torre** a este
   * avión. Ver `luzParaQuienNoTieneRadio` en `fallo-de-radio.ts`.
   */
  readonly lampara?: LuzSinRadio;
  /** El alabeo, rad, positivo a la derecha: las alas que contestan. */
  readonly alabeo?: number;
  /** Si es de noche: entonces se contesta con los faros, no con las alas. */
  readonly deNoche?: boolean;
  /** Si se va en la base o en la final: ahí no se pide alabear (SERA, apéndice 1, 3.1.2 a) 1)). */
  readonly enLaBaseOEnLaFinal?: boolean;
  /** Con un ave en un motor, cuántas veces ha estallado. Ver `motorTocado` en `model.ts`. */
  readonly estallidos?: number;
  /** Lo que se avanza por el suelo, m/s: en la rodadura con la rueda reventada al tomar. */
  readonly porElSuelo?: number;
}

/** Las tres velocidades del despegue de hoy, indicadas. */
export interface Velocidades {
  readonly v1: number;
  readonly vr: number;
}

/** Cómo terminó. Ninguno es un reproche: ver `ejercicio.*` en el diccionario. */
export type Cierre =
  /*
   * «Antes de V1» es donde su manual manda parar; en el bimotor de pistón,
   * con el tren fuera. Ver la cabecera.
   */
  /** Falló antes de V1 y se paró en la pista: lo que se practicaba. */
  | "parado"
  /** Falló pasada V1 y se paró igual, y cupo: bien, y se cuenta qué se hace. */
  | "paradoTrasV1"
  /** Se voló con el fallo y se aterrizó: lo que se practicaba. */
  | "vuelta"
  /** Falló antes de V1 y se siguió, y se volvió bien: y se cuenta qué se hace. */
  | "seguidoAntesDeV1"
  /** Algo salió mal: se repite, como en el simulador. */
  | "otraVez";

export type Suceso =
  /** Contar el ejercicio antes de empezar. */
  | { readonly que: "presentar" }
  /**
   * El fallo. `motor` es cuál, de izquierda a derecha, o `null` si son todos
   * o si lo que falla no es un motor —ver `averia`—. `parar` dice qué toca
   * hacer, según su manual: antes de V1 en los de turbina, con el tren fuera
   * en el bimotor de pistón. Y `enElSuelo`, dónde.
   */
  | {
      readonly que: "fallo";
      readonly averia: Averia["que"];
      readonly motor: number | null;
      readonly parar: boolean;
      readonly enElSuelo: boolean;
    }
  /** Ya en el aire y subiendo: sostener la velocidad de un motor. */
  | { readonly que: "velocidad" }
  /** La compañera asegura el motor parado: la hélice en bandera, si la tiene. */
  | { readonly que: "asegurar"; readonly motor: number }
  /**
   * Declarar la emergencia. MAYDAY cuando queda un motor o ninguno: peligro
   * grave e inminente, que es la definición de socorro. PAN PAN en el
   * cuatrimotor que pierde uno: algo va mal y hay tiempo, que es la urgencia.
   */
  | { readonly que: "declarar"; readonly socorro: "mayday" | "panpan" }
  /**
   * Los bomberos: esperando junto a la pista a quien vuelve, o junto al avión
   * parado a mirarle los frenos.
   */
  | { readonly que: "bomberos"; readonly donde: "pista" | "avion" }
  /** La compañera sube el tren y lo vuelve a bajar: el «recycle» de su manual. */
  | { readonly que: "reciclar" }
  /** La compañera prueba la extensión de emergencia del tren: el pomo. */
  | { readonly que: "extension" }
  /** Y la rueda de morro tampoco sale así: se aterriza con la nariz arriba. */
  | { readonly que: "tampoco" }
  /** Justo antes de tocar sin la rueda de morro: batería, magnetos y combustible, cortados. */
  | { readonly que: "cortar" }
  /** Con la radio callada, la lámpara de la torre enciende otra luz. */
  | {
      readonly que: "senal";
      readonly luz: Exclude<LuzSinRadio, null>;
      readonly deNoche: boolean;
      /** En la base o en la final: a los destellos de ahí no se contesta alabeando. */
      readonly enLaBaseOEnLaFinal: boolean;
    }
  /** Y se le contesta a sus destellos: con las alas, de día, o con los faros, de noche. */
  | { readonly que: "acuse"; readonly como: "alas" | "faros" }
  /** Con una rueda reventada y ya subiendo: el tren se queda fuera. */
  | { readonly que: "trenFuera" }
  /** Y se metió igual: se cuenta por qué va mejor fuera. */
  | { readonly que: "trenDentro" }
  /** En la final con la rueda reventada: cómo se toma. */
  | { readonly que: "toma" }
  /** Y al tocar, otra vez qué pie. */
  | { readonly que: "alTocar" }
  /** Reventada al tomar: después del pie, el freno suave y parejo, y la reversa. */
  | { readonly que: "freno" }
  /** Ya despacio: parar aquí, en la pista. */
  | { readonly que: "paraAqui" }
  /** Dejó la pista rodando con la rueda rota: por qué es mejor parar. */
  | { readonly que: "rodando" }
  /** Con el avión pesado y ya avisada la torre: por qué hay que tocar suave. */
  | { readonly que: "pesado" }
  /** Con un ave en un motor: por dónde va su palanca. Ver `PalancaDelAve`. */
  | { readonly que: "palanca"; readonly motor: number; readonly paso: PasoDeLaPalanca }
  /** Con el parabrisas rajado, ya con altura: la compañera mira qué capa se ha rajado. */
  | { readonly que: "lista" }
  /** Y hecha la lista, se avisa a la torre del ave y se vuelve. */
  | { readonly que: "volver" }
  | { readonly que: "cerrar"; readonly como: Cierre };

export type FaseDePractica = "armada" | "fallo" | "cerrada";

/**
 * **La altura a la que se empieza a tocar el motor parado**, m sobre el campo.
 *
 * Cuatrocientos pies, ciento veintidós metros: por debajo, en un avión de
 * línea se vuela y nada más. Es la regla de Airbus y de Boeing, y el motivo es
 * el de siempre: tocar el motor equivocado cerca del suelo es peor que no
 * tocar ninguno.
 */
export const ALTURA_PARA_ASEGURAR = 122;

/**
 * **Lo que tarda la compañera** en asegurar el motor de un bimotor de pistón,
 * s: identificar —el pie que no pisa es el motor que no va—, comprobar con el
 * gas de ese motor y poner la hélice en bandera. Ahí no se espera a los
 * cuatrocientos pies ni a nada: con la hélice en molinete ese avión no sube,
 * y la cuenta empieza en el fallo.
 */
export const IDENTIFICAR_Y_BANDERA = 4;

/** Y lo que se tarda en declarar después de asegurar, s. */
export const Y_DECLARAR = 4;

/**
 * **Lo que se espera desde que la rueda de morro no sale hasta el primer paso
 * de su manual**, el «recycle» —antes, la de emergencia—, s: lo que tarda la
 * instructora en contarlo —las dos luces y
 * el espejo de la góndola, que es donde se ve la rueda (POH del Seneca III,
 * VB-1110, p. 7-10a)— antes de que la compañera haga nada. Un paso no se
 * pisa con el siguiente: ver `valeHastaElPasoSiguiente` en `audio/boca.ts`.
 */
export const ANTES_DE_LA_EMERGENCIA = 10;

/**
 * **La altura a la que se corta todo antes de tocar sin la rueda de morro**,
 * m sobre el campo. Su manual lo pone antes de tocar y sin cifra: «Close the
 * throttles just before touchdown. Turn OFF the battery and ignition switches
 * and move the fuel selector valve controls to OFF» (POH del Seneca III,
 * VB-1110, 3.19, p. 3-20). **La cifra es nuestra**: diez metros, treinta pies,
 * donde empieza la recogida y se cierran los gases. Más arriba, con los
 * motores parados la final dejaría de ser la de siempre; más abajo no cabe
 * decirlo antes de tocar.
 */
export const ALTURA_PARA_CORTAR = 10;

/**
 * **Y lo que se espera a que salga por la de emergencia**, s: lo que tarda en
 * salir su tren de siempre, los siete segundos de su manual. Pasado eso, no
 * ha salido.
 */
export const LO_QUE_SE_ESPERA_AL_TREN = 7;

/**
 * **Lo que se vuela antes de tocar la palanca del ave**, s: lo que tarda en
 * decirse qué pie y qué son esos estallidos, con el avión sujeto mientras
 * tanto. «Once the airplane is in stable flight at a safe altitude, the
 * appropriate procedures […] can be accomplished» (FAA, *Airplane Turbofan
 * Engine Operation and Malfunctions*, p. 24).
 */
export const ANTES_DE_LA_PALANCA = 14;

/**
 * **Lo que se espera desde el aviso a la torre para contar por qué se toca
 * suave**, s: lo que dura la llamada de PAN PAN y su respuesta. **Sin fuente**:
 * es lo que tardan en decirse, y así no se pisan.
 */
export const ANTES_DE_CONTAR_EL_PESO = 14;

/** Y lo más que se espera a que el avión vaya sujeto, s: pasado eso, se toca igual. */
export const COMO_MUCHO_SIN_PALANCA = 30;

/**
 * **Lo que se vuela antes de mirar la raja**, s: lo que tarda en decirse qué
 * ha sido, que aguanta y por qué, con el avión sujeto mientras tanto. Como la
 * palanca del ave: primero se vuela, y la lista, con altura. **Sin fuente**: es
 * lo que duran las dos primeras frases.
 */
export const ANTES_DE_LA_LISTA = 14;

/**
 * **Y de mirar la raja al aviso a la torre**, s: lo que dura contar cómo se
 * mira y qué capa es. **Sin fuente**: así no se pisan.
 */
export const Y_AVISAR_DEL_AVE = 12;

/**
 * **Lo que tarda en reventar la rueda desde que toca**, s: el golpe llega
 * justo detrás del de la toma y no encima, que así son dos cosas. «Shortly
 * after a normal touchdown» (AAIB, *Bulletin* 12/2008, VP-CRC, p. 21).
 */
export const REVIENTA_TRAS_TOCAR = 0.6;

/**
 * **Y del reventón al freno**, s: primero el pie, que es lo que el avión pide
 * en el instante, y la frase del golpe acabada. **Sin fuente**: es lo que dura
 * esa frase. La reversa y los aerofrenos frenan mientras tanto.
 */
export const ANTES_DEL_FRENO = 4.5;

/** A qué velocidad por el suelo se cuenta que se para aquí, m/s: unos treinta nudos. */
export const CASI_PARADO = 15;

/** Lo que tiene que ir fuera de la pista para darla por dejada, s: una rueda que la pisa un momento no es irse. */
const FUERA_DE_LA_PISTA = 1;

/** Por encima de esto se ha dado la vuelta de verdad, m sobre el campo. */
const DIO_LA_VUELTA = 60;

/** El alabeo con el que el avión va sujeto, rad: un viraje suave. */
const SUJETO = 0.44;

/** Por encima de esto se está volando de verdad, no botando, m. */
const EN_EL_AIRE = 15;

export class Practica {
  private faseActual: FaseDePractica = "armada";
  private presentada = false;
  private elegida: Averia;
  private cual: number | null = null;
  /** Si su manual manda parar donde falló. Ver `seParaAqui`. */
  private tocaParar = false;
  private falloEnElSuelo = false;
  private volo = false;
  private dichaLaVelocidad = false;
  private asegurada = false;
  private declarada = false;
  private bomberos = false;
  private segundos = 0;
  private desdeElFallo = 0;
  private desdeQueAsegura = 0;
  private yaCorrio = false;
  private conElTrenFuera = false;
  private comoCerro: Cierre | null = null;
  /** Si el tren llegó a pedirse dentro: sin eso, no hay pata de morro que no salga. */
  private trenMetido = false;
  /** Si la compañera ya subió y bajó el tren, y desde cuándo. */
  private reciclado = false;
  private desdeElReciclaje = 0;
  /** Si la compañera ya probó la extensión de emergencia, y desde cuándo. */
  private extendida = false;
  private desdeLaExtension = 0;
  /** Si ya se cortó todo antes de tocar sin la rueda de morro, y si ya se vio la final declarada. */
  private cortado = false;
  private enLaFinal = false;
  /** Con la radio callada: la última luz encendida, y si a sus destellos ya se contestó. */
  private ultimaLuz: LuzSinRadio = null;
  private alas: AlasQueContestan | null = null;
  private contestadas = 0;
  /** Si al tocar la pista la lámpara estaba en verde fija. */
  private conLaVerde: boolean | null = null;
  /** De qué lado reventó la rueda, y si ya se pasó por cada paso. */
  private lado: "izquierdo" | "derecho" | null = null;
  private deprisa = false;
  private dichoElTren = false;
  private avisadoDentro = false;
  private dichaLaToma = false;
  private tocada = false;
  /** El reventón al tomar: si ya se dio la vuelta, cuánto lleva en la pista y por dónde va. */
  private yaVolo = false;
  private desdeQueToca = 0;
  private dichoElFreno = false;
  private dichoQuePare = false;
  private fuera = 0;
  private rodo = false;
  private paroDentro: boolean | null = null;
  /** El motor en el que entró el ave, su palanca y cuánto hace que se sabe cómo queda. */
  private motorTocado: number | null = null;
  private palanca: PalancaDelAve | null = null;
  private desdeQueSeSabe: number | null = null;
  /** El regreso pesado: si ya se contó por qué se toca suave. */
  private dichoElPeso = false;
  /** El parabrisas: si ya se hizo la lista, desde cuándo, y si ya se avisó. */
  private listaHecha = false;
  private desdeLaLista = 0;
  private avisadoDelAve = false;
  /** Los segundos desde el fallo cuando se miró la raja, en el reloj del juego. */
  private listaTras: number | null = null;
  /**
   * **El guion encadenado**: por qué avería va, cuánto hace que se resolvió la
   * anterior, y si el cristal ya se rajó en este vuelo —que no se arregla
   * porque falle otra cosa—. Ver `encadenar`.
   */
  private eslabon = 0;
  private desdeQueSeResolvio = 0;
  private rajado = false;

  constructor(
    readonly ejercicio: Ejercicio,
    private readonly avion: Pick<
      AircraftConfig,
      "motores" | "motoresA" | "sound" | "motorParado"
    > &
      Partial<Pick<AircraftConfig, "extensionDeEmergenciaHasta" | "tardaElTren">>,
    private velocidades: Velocidades,
    private readonly azar: () => number = Math.random,
  ) {
    this.elegida = this.sortear();
  }

  get fase(): FaseDePractica {
    return this.faseActual;
  }

  /** Lo que se eligió que fallara hoy. Ver `Ejercicio.averias`. */
  get averia(): Averia {
    return this.elegida;
  }

  /** En un guion encadenado, por qué avería va, desde cero. Ver `encadenar`. */
  get eslabonDelGuion(): number {
    return this.eslabon;
  }

  /**
   * **Si el parabrisas está rajado**: desde el golpe hasta otro vuelo, aunque
   * después falle otra cosa en el mismo guion. Lo mira el juego para la marca
   * del cristal.
   */
  get parabrisasRajado(): boolean {
    return this.rajado || (this.elegida.que === "parabrisas" && this.faseActual !== "armada");
  }

  /** El motor que se paró, o `null` si todavía nada o si fueron todos. */
  get motorParado(): number | null {
    return this.cual;
  }

  /**
   * Si donde falló su manual manda parar: antes de V1, o con el tren fuera en
   * el bimotor de pistón. Solo tiene sentido después del fallo.
   */
  get parar(): boolean {
    return this.tocaParar;
  }

  /**
   * Si falló subiendo **con el tren todavía fuera**: el de «Motor con el tren
   * arriba» cuando nadie lo mete. Ver `sinTrenA` en `Momento`.
   */
  get trenFueraAlFallar(): boolean {
    return this.conElTrenFuera;
  }

  /** Si ya se aseguró el motor parado. */
  get aseguradoYa(): boolean {
    return this.asegurada;
  }

  /** Si la compañera ya probó la extensión de emergencia del tren. */
  get extensionProbada(): boolean {
    return this.extendida;
  }

  /** Si la compañera ya subió y volvió a bajar el tren: el «recycle». */
  get recicladoYa(): boolean {
    return this.reciclado;
  }

  /** Si ya se cortaron batería, magnetos y combustible antes de tocar sin la rueda de morro. */
  get cortadoYa(): boolean {
    return this.cortado;
  }

  /** Cuántas veces se contestó a los destellos verdes de la lámpara. */
  get contestaciones(): number {
    return this.contestadas;
  }

  /** Si al tocar la pista la lámpara estaba en verde fija; `null` sin haber tocado. */
  get tomoConLaVerde(): boolean | null {
    return this.conLaVerde;
  }

  /** De qué lado va la rueda reventada, o `null` sin ninguna. */
  get ladoReventado(): "izquierdo" | "derecho" | null {
    return this.lado;
  }

  /**
   * **Si el tren se queda fuera**: volando con una rueda reventada. Con la
   * goma suelta, metido puede enganchar lo que hay en su hueco, y fuera no
   * pone en peligro el avión con los dos motores (*Takeoff Safety Training
   * Aid*, p. 2.26). Lo mira el juego para no pedir meterlo.
   */
  get trenSeQuedaFuera(): boolean {
    return this.elegida.que === "neumatico" && this.faseActual === "fallo";
  }

  /**
   * **Si lo que se practica es parar en la pista**: la rueda que revienta al
   * tomar, dada ya la vuelta. Desde que se toca, el juego no pide frenar para
   * la salida ni dejar la pista, que manda al sitio contrario; y se queda así
   * después del cierre, que con la rueda rota no se rueda.
   */
  get seParaEnLaPista(): boolean {
    /*
     * Y sin la rueda de morro tampoco se rueda: el avión se queda sobre la
     * panza donde para, con las palas dobladas, como los de verdad —«came to
     * rest after about 200 m» (TAIC 05-007, p. 1), «came to a halt on the
     * runway» (AAIB 7/2011, p. 36)—. Pedirle que deje la pista sería pedir lo
     * que no puede hacer (H233).
     */
    if (this.elegida.que === "morro") return this.faseActual !== "armada";
    return this.elegida.cuando.en === "toma" && (this.faseActual !== "armada" || this.yaVolo);
  }

  /**
   * **Si el freno lo lleva quien vuela**, sin autofreno: en el reventón al
   * tomar. «Do not use autobrakes» (*737 NG Flight Crew Training Manual*, p.
   * 8.40), y lo que se practica es ese pie.
   */
  get sinAutofreno(): boolean {
    return this.elegida.cuando.en === "toma" && this.faseActual !== "cerrada";
  }

  /** Reventada al tomar: si se paró dentro de la pista; `null` sin haberse parado. */
  get paroEnLaPista(): boolean | null {
    return this.paroDentro;
  }

  /**
   * **El motor con un ave dentro**: cuál, hasta dónde le deja ir su palanca y
   * desde qué empuje petardea. `null` antes del ave, y con el ejercicio
   * cerrado. Lo mira el juego para ponérselo al modelo de vuelo.
   */
  get ave(): { readonly motor: number; readonly tope: number; readonly umbral: number } | null {
    if (this.motorTocado === null || !this.palanca || this.faseActual !== "fallo") return null;
    return { motor: this.motorTocado, tope: this.palanca.tope, umbral: this.palanca.umbral };
  }

  /** En qué motor entró el ave, o `null` si no ha entrado. Se queda después del cierre. */
  get motorDelAve(): number | null {
    return this.motorTocado;
  }

  /** Por dónde va la palanca del motor del ave. */
  get pasoDeLaPalanca(): PasoDeLaPalanca | null {
    return this.palanca?.paso ?? null;
  }

  /** Si ya se declaró la emergencia. Desde ahí, la torre da prioridad. */
  get declaradaYa(): boolean {
    return this.declarada;
  }

  /**
   * **Los segundos desde el fallo**, en el reloj del juego: lo que lleva
   * corrida la carga que se suelta. Cero antes del fallo.
   */
  get segundosDesdeElFallo(): number {
    return this.desdeElFallo;
  }

  /** Cómo acabó, si acabó. */
  get cierre(): Cierre | null {
    return this.comoCerro;
  }

  /** Las velocidades de hoy, si cambian: otra pista, otro aire. */
  ponerVelocidades(v: Velocidades): void {
    this.velocidades = v;
  }

  /**
   * **Un vuelo nuevo**: todo otra vez, y con otro sorteo si hay varias
   * averías posibles. Se repite, como en el simulador.
   */
  reiniciar(): void {
    this.faseActual = "armada";
    this.presentada = false;
    this.cual = null;
    this.tocaParar = false;
    this.falloEnElSuelo = false;
    this.volo = false;
    this.dichaLaVelocidad = false;
    this.asegurada = false;
    this.declarada = false;
    this.bomberos = false;
    this.segundos = 0;
    this.desdeElFallo = 0;
    this.desdeQueAsegura = 0;
    this.yaCorrio = false;
    this.conElTrenFuera = false;
    this.comoCerro = null;
    this.trenMetido = false;
    this.reciclado = false;
    this.desdeElReciclaje = 0;
    this.extendida = false;
    this.desdeLaExtension = 0;
    this.cortado = false;
    this.enLaFinal = false;
    this.ultimaLuz = null;
    this.alas = null;
    this.contestadas = 0;
    this.conLaVerde = null;
    this.lado = null;
    this.deprisa = false;
    this.dichoElTren = false;
    this.avisadoDentro = false;
    this.dichaLaToma = false;
    this.tocada = false;
    this.yaVolo = false;
    this.desdeQueToca = 0;
    this.dichoElFreno = false;
    this.dichoQuePare = false;
    this.fuera = 0;
    this.rodo = false;
    this.paroDentro = null;
    this.motorTocado = null;
    this.palanca = null;
    this.desdeQueSeSabe = null;
    this.dichoElPeso = false;
    this.listaHecha = false;
    this.desdeLaLista = 0;
    this.avisadoDelAve = false;
    this.listaTras = null;
    this.eslabon = 0;
    this.desdeQueSeResolvio = 0;
    this.rajado = false;
    this.elegida = this.sortear();
  }

  /** Un paso: lo que toca hacer ahora, si toca algo. */
  paso(l: Lectura, dt: number): Suceso[] {
    const sucesos: Suceso[] = [];
    if (this.faseActual === "cerrada") return sucesos;
    this.segundos += dt;
    if (!this.presentada) {
      this.presentada = true;
      sucesos.push({ que: "presentar" });
    }
    if (l.percance) {
      this.cerrar("otraVez", sucesos);
      return sucesos;
    }
    if (l.corriendo) this.yaCorrio = true;
    if (this.yaCorrio && l.tren === "dentro") this.trenMetido = true;
    if (this.yaCorrio && !l.enElSuelo && l.sobreElCampo > DIO_LA_VUELTA) this.yaVolo = true;
    this.desdeQueToca = this.yaVolo && l.enElSuelo && l.enPista ? this.desdeQueToca + dt : 0;

    if (this.faseActual === "armada") {
      if (this.tocaFallar(this.elegida.cuando, l)) {
        this.faseActual = "fallo";
        this.cual = this.elegida.que === "motor" ? this.cualSePara() : null;
        this.lado = this.elegida.que === "neumatico" ? this.cualRevienta() : null;
        if (this.elegida.que === "ave") {
          this.motorTocado = this.cualSePara();
          this.palanca = new PalancaDelAve(this.seRecuperaDelAve());
        }
        this.tocaParar = this.seParaAqui(l);
        this.falloEnElSuelo = l.enElSuelo;
        this.conElTrenFuera =
          this.elegida.cuando.en === "subida" && !!this.elegida.cuando.sinTrenA && l.tren === "fuera";
        sucesos.push({
          que: "fallo",
          averia: this.elegida.que,
          motor: this.cual,
          parar: this.tocaParar,
          enElSuelo: l.enElSuelo,
        });
      }
      return sucesos;
    }

    // ── Después del fallo ────────────────────────────────────────────────
    this.desdeElFallo += dt;
    if (!l.enElSuelo && l.sobreElCampo > EN_EL_AIRE) this.volo = true;
    if (this.encadenar(l, dt, sucesos)) return sucesos;
    if (this.elegida.que === "morro") {
      this.pasoDelMorro(l, dt, sucesos);
      return sucesos;
    }
    if (this.elegida.que === "radio") {
      this.pasoSinRadio(l, dt, sucesos);
      return sucesos;
    }
    if (this.elegida.que === "neumatico") {
      if (this.elegida.cuando.en === "toma") this.pasoDeLaRodadura(l, dt, sucesos);
      this.pasoDelReventon(l, sucesos);
      return sucesos;
    }
    if (this.elegida.que === "ave") {
      this.pasoDelAve(l, dt, sucesos);
      return sucesos;
    }
    if (this.elegida.que === "pasajero") {
      this.pasoDelRegreso(l, sucesos);
      return sucesos;
    }
    if (this.elegida.que === "parabrisas") {
      this.pasoDelParabrisas(l, dt, sucesos);
      return sucesos;
    }
    /*
     * **Y el bimotor de pistón que sigue vuela desde el fallo.** Si su manual
     * le deja seguir —el tren ya pedido dentro—, la compañera no espera a los
     * quince metros para la bandera: con la hélice en molinete ese avión no
     * sube, y la bandera va en cuanto se ha identificado el motor.
     */
    if (!this.tocaParar && !l.enElSuelo && !conV1(this.avion)) this.volo = true;

    /*
     * **En el suelo sin haber volado**: una parada. Se acaba al quedarse
     * quieto, y está bien hecha si queda en la pista —ya lo diría el
     * percance si no—.
     */
    if (!this.volo) {
      if (l.enElSuelo && l.parado && this.desdeElFallo > 1) {
        if (!this.bomberos) {
          // Tras una parada rápida los frenos queman: van a mirarlos.
          this.bomberos = true;
          sucesos.push({ que: "bomberos", donde: "avion" });
        }
        this.cerrar(this.tocaParar ? "parado" : "paradoTrasV1", sucesos);
      }
      return sucesos;
    }

    // ── En el aire: el procedimiento ──────────────────────────────────────
    // Sin un motor concreto que asegurar: todos parados, o la cabina sin aire.
    const todos = this.cual === null;
    /*
     * La velocidad de un motor —la V2, o la línea azul— es la de **subir**
     * después de un fallo en el despegue. Al que ya volaba en su final no se
     * le pide subir: se le pide la aproximación de siempre, y eso ya lo dice
     * el juego.
     */
    const despegando = this.elegida.cuando.en !== "aire" && this.elegida.cuando.en !== "regreso";
    /*
     * Y si falló con el tren fuera, no hasta que entre: «con un motor se sube
     * despacio, pero se sube» no es verdad con las patas colgando.
     */
    const limpio = !this.conElTrenFuera || l.tren !== "fuera";
    if (!this.dichaLaVelocidad && !todos && !l.enElSuelo && despegando && limpio) {
      const subiendo = l.vertical > 0.5 || !this.falloEnElSuelo;
      if (subiendo && this.desdeElFallo > 2) {
        this.dichaLaVelocidad = true;
        sucesos.push({ que: "velocidad" });
      }
    }
    if (!this.asegurada && !todos && this.cual !== null && !l.enElSuelo) {
      if (this.tocaAsegurar(l)) {
        this.asegurada = true;
        this.desdeQueAsegura = 0;
        sucesos.push({ que: "asegurar", motor: this.cual });
      }
    }
    if (this.asegurada) this.desdeQueAsegura += dt;
    if (!this.declarada && !todos && this.asegurada) {
      if (this.desdeQueAsegura >= Y_DECLARAR) {
        this.declarada = true;
        sucesos.push({
          que: "declarar",
          socorro: this.avion.motores > 2 ? "panpan" : "mayday",
        });
      }
    }
    /*
     * Todos parados: la llamada ya la hace el vuelo sin motor. Ver
     * `sin-motor.ts`. Y sin aire en la cabina, el descenso de emergencia: ver
     * `avisarDeLaCabina` en `game.ts`. La carga suelta no se declara: ver la
     * cabecera.
     */
    if (todos && this.elegida.que !== "carga") this.declarada = true;
    if (!this.bomberos && this.declarada && (l.enFinal || l.enElSuelo)) {
      this.bomberos = true;
      sucesos.push({ que: "bomberos", donde: "pista" });
    }
    if (l.enElSuelo && l.parado) {
      this.cerrar(this.tocaParar ? "seguidoAntesDeV1" : "vuelta", sucesos);
    }
    return sucesos;
  }

  /**
   * **El tren de morro que no sale, en el orden de su manual**: primero el
   * «recycle», subir el tren y volver a bajarlo, que es lo que pide la luz
   * roja que sigue encendida (POH del Seneca III, 3.15, p. 3-19); bajado otra
   * vez, la de morro sigue dentro, y la compañera prueba la extensión de
   * emergencia en cuanto la velocidad lo deja; esperado lo que tarda un tren,
   * no ha salido, y se declara. Justo antes de tocar se corta todo, como en
   * la toma sin tren de su manual. Y se acaba como cualquier vuelta: parado
   * en la pista.
   */
  private pasoDelMorro(l: Lectura, dt: number, sucesos: Suceso[]): void {
    const hasta = this.avion.extensionDeEmergenciaHasta ?? Infinity;
    // Lo que tarda el tren en subir y en volver a bajar: los siete y siete de su manual.
    const tren = this.avion.tardaElTren;
    const reciclaje = tren ? tren.entra + tren.sale : 0;
    if (!this.reciclado) {
      if (!l.enElSuelo && this.desdeElFallo >= ANTES_DE_LA_EMERGENCIA) {
        this.reciclado = true;
        this.desdeElReciclaje = 0;
        sucesos.push({ que: "reciclar" });
      }
    } else if (!this.extendida) {
      this.desdeElReciclaje += dt;
      if (!l.enElSuelo && this.desdeElReciclaje >= reciclaje && l.indicada <= hasta) {
        this.extendida = true;
        this.desdeLaExtension = 0;
        sucesos.push({ que: "extension" });
      }
    } else if (!this.declarada) {
      this.desdeLaExtension += dt;
      if (this.desdeLaExtension >= LO_QUE_SE_ESPERA_AL_TREN && !l.enElSuelo) {
        this.declarada = true;
        sucesos.push({ que: "tampoco" });
        sucesos.push({ que: "declarar", socorro: "panpan" });
      }
    }
    if (!this.bomberos && this.declarada && (l.enFinal || l.enElSuelo)) {
      this.bomberos = true;
      sucesos.push({ que: "bomberos", donde: "pista" });
    }
    /*
     * **Y justo antes de tocar, todo cortado**: la lista de su toma sin tren,
     * «Throttles — closed prior to touchdown · Battery switch — OFF · Fuel
     * selector — OFF» (POH del Seneca III, pp. 3-8 y 3-9). Con una pata que
     * no sale, la toma es esa: «a gear-up landing is considered inevitable»
     * (FAA-H-8083-3C, p. 18-12). Lo hace la compañera, que quien vuela, vuela:
     * «Positive airplane control during the final part of the approach has
     * priority over all other considerations» (p. 18-4).
     */
    /*
     * La final se apunta al verla, que encima de la pista ya no se está «en
     * final» —se ha pasado el umbral— y es justo ahí donde se toca. Así lo vio
     * el banco la primera vez: tocó a 230 m del umbral sin haber cortado nada.
     */
    if (this.declarada && l.enFinal) this.enLaFinal = true;
    if (this.declarada && !this.cortado && !l.enElSuelo && this.enLaFinal && l.sobreElCampo <= ALTURA_PARA_CORTAR) {
      this.cortado = true;
      sucesos.push({ que: "cortar" });
    }
    if (l.enElSuelo && l.parado) this.cerrar("vuelta", sucesos);
  }

  /**
   * **Sin radio, lo que enseña la lámpara**: cada luz nueva es un paso, y
   * tras los destellos verdes se espera la contestación —de día, las alas;
   * de noche, los faros, que los pone la instructora—. Se acaba como una
   * vuelta, parado en la pista, apuntando si se tocó con la verde fija.
   */
  private pasoSinRadio(l: Lectura, dt: number, sucesos: Suceso[]): void {
    const luz = l.enElSuelo ? null : (l.lampara ?? null);
    if (luz !== null && luz !== this.ultimaLuz) {
      this.ultimaLuz = luz;
      const deNoche = l.deNoche ?? false;
      const enLaBaseOEnLaFinal = l.enLaBaseOEnLaFinal ?? false;
      sucesos.push({ que: "senal", luz, deNoche, enLaBaseOEnLaFinal });
      this.alas = null;
      // En la base y en la final, de día, no se pide alabear: ver `Lectura.enLaBaseOEnLaFinal`.
      if (luz === "destellos" && (deNoche || !enLaBaseOEnLaFinal)) {
        if (deNoche) {
          this.contestadas++;
          sucesos.push({ que: "acuse", como: "faros" });
        } else this.alas = new AlasQueContestan();
      }
    }
    if (this.alas && !l.enElSuelo && this.alas.paso(l.alabeo ?? 0, dt)) {
      this.alas = null;
      this.contestadas++;
      sucesos.push({ que: "acuse", como: "alas" });
    }
    if (l.enElSuelo && this.conLaVerde === null && this.volo) this.conLaVerde = this.ultimaLuz === "verde";
    if (l.enElSuelo && l.parado && this.volo) this.cerrar("vuelta", sucesos);
  }

  /**
   * **Con una rueda reventada, lo que decide quien vuela**: si para en la
   * pista sin haber volado, se acaba ahí —«parado», o «paradoTrasV1» si llegó
   * a ella en el suelo—, con los bomberos a mirar los frenos. Si sigue, el
   * tren fuera y PAN PAN al subir; la toma, en la final; y parado, la vuelta.
   */
  private pasoDelReventon(l: Lectura, sucesos: Suceso[]): void {
    const alTomar = this.elegida.cuando.en === "toma";
    if (!this.volo) {
      if (alTomar) {
        if (l.enElSuelo && l.parado && this.desdeElFallo > 1) {
          this.bomberos = true;
          this.paroDentro = l.enPista;
          sucesos.push({ que: "bomberos", donde: "avion" });
          this.cerrar("vuelta", sucesos);
        }
        return;
      }
      if (l.enElSuelo && l.indicada >= this.velocidades.v1) this.deprisa = true;
      if (l.enElSuelo && l.parado && this.desdeElFallo > 1) {
        this.bomberos = true;
        sucesos.push({ que: "bomberos", donde: "avion" });
        this.cerrar(this.deprisa ? "paradoTrasV1" : "parado", sucesos);
      }
      return;
    }
    /*
     * El tren, en cuanto vuela de verdad, que es cuando la mano va a la
     * palanca: el juego lo pide a los veinte metros (`meteElTrenA`). Y la
     * llamada, a los cuatrocientos pies: primero el avión.
     */
    if (!this.dichoElTren && !l.enElSuelo && l.vertical > 0.5) {
      this.dichoElTren = true;
      sucesos.push({ que: "trenFuera" });
    }
    if (!this.declarada && this.dichoElTren && l.sobreElCampo >= ALTURA_PARA_ASEGURAR) {
      this.declarada = true;
      sucesos.push({ que: "declarar", socorro: "panpan" });
    }
    // Y si se mete igual, se cuenta por qué va mejor fuera; otra vez solo si se sacó y se vuelve a meter.
    if (l.tren === "fuera") this.avisadoDentro = false;
    else if (!this.avisadoDentro && !l.enElSuelo) {
      this.avisadoDentro = true;
      sucesos.push({ que: "trenDentro" });
    }
    if (!this.bomberos && this.declarada && (l.enFinal || l.enElSuelo)) {
      this.bomberos = true;
      sucesos.push({ que: "bomberos", donde: "pista" });
    }
    if (!this.dichaLaToma && this.declarada && l.enFinal && !l.enElSuelo) {
      this.dichaLaToma = true;
      sucesos.push({ que: "toma" });
    }
    if (!this.tocada && this.dichoElTren && l.enElSuelo) {
      this.tocada = true;
      sucesos.push({ que: "alTocar" });
    }
    if (l.enElSuelo && l.parado) {
      if (alTomar) this.paroDentro = l.enPista;
      this.cerrar("vuelta", sucesos);
    }
  }

  /**
   * **La rodadura con la rueda reventada al tomar, en su orden**: el pie, que
   * sale con el golpe; el freno, suave y parejo; y ya despacio, parar en la
   * pista. Y si la deja rodando, por qué es mejor parar. Una vez cada cosa.
   */
  private pasoDeLaRodadura(l: Lectura, dt: number, sucesos: Suceso[]): void {
    if (!l.enElSuelo || l.parado) return;
    const va = l.porElSuelo ?? Infinity;
    if (!this.dichoElFreno && this.desdeElFallo >= ANTES_DEL_FRENO && l.enPista) {
      this.dichoElFreno = true;
      // Quien llega ya despacio no necesita que le digan cómo se frena: lo que toca es parar.
      if (va > CASI_PARADO) sucesos.push({ que: "freno" });
    }
    if (!this.dichoQuePare && this.dichoElFreno && l.enPista && va <= CASI_PARADO) {
      this.dichoQuePare = true;
      sucesos.push({ que: "paraAqui" });
    }
    this.fuera = l.enPista ? 0 : this.fuera + dt;
    if (!this.rodo && this.fuera >= FUERA_DE_LA_PISTA) {
      this.rodo = true;
      sucesos.push({ que: "rodando" });
    }
  }

  /**
   * **Con un ave en un motor, primero volar y después esa palanca**: con el
   * avión sujeto y a cuatrocientos pies, atrás hasta que se calla, se espera y
   * adelante despacio. Sabido si aguanta o si hay que parar, se declara. En el
   * suelo no se toca nada: se aterriza con lo que haya.
   */
  private pasoDelAve(l: Lectura, dt: number, sucesos: Suceso[]): void {
    const p = this.palanca!;
    const motor = this.motorTocado!;
    if (!l.enElSuelo) {
      if (p.paso === "petardea") {
        const sujeto = Math.abs(l.alabeo ?? 0) < SUJETO && l.vertical > -1;
        const yaToca =
          this.desdeElFallo >= ANTES_DE_LA_PALANCA &&
          l.sobreElCampo >= ALTURA_PARA_ASEGURAR &&
          (sujeto || this.desdeElFallo >= COMO_MUCHO_SIN_PALANCA);
        if (yaToca) {
          p.empezar();
          sucesos.push({ que: "palanca", motor, paso: "atras" });
        }
      }
      const llega = p.avanzar(dt, l.estallidos ?? 0);
      if (llega !== null) {
        if (llega === "parado") {
          // Desde aquí es un motor parado y asegurado, como cualquiera.
          this.cual = motor;
          this.asegurada = true;
        }
        if (llega === "aguanta" || llega === "parado") this.desdeQueSeSabe ??= 0;
        sucesos.push({ que: "palanca", motor, paso: llega });
      }
      if (this.desdeQueSeSabe !== null && !this.declarada) {
        this.desdeQueSeSabe += dt;
        if (this.desdeQueSeSabe >= Y_DECLARAR) {
          this.declarada = true;
          /*
           * Con los dos en marcha, uno a media potencia, algo va mal y hay
           * tiempo: urgencia. Con uno solo, lo de siempre en un bimotor.
           */
          sucesos.push({
            que: "declarar",
            socorro: p.paso === "parado" && this.avion.motores === 2 ? "mayday" : "panpan",
          });
        }
      }
    }
    if (!this.bomberos && this.declarada && (l.enFinal || l.enElSuelo)) {
      this.bomberos = true;
      sucesos.push({ que: "bomberos", donde: "pista" });
    }
    if (l.enElSuelo && l.parado && this.volo) this.cerrar("vuelta", sucesos);
  }

  /**
   * **El regreso con el avión pesado, en su orden**: a los pocos segundos del
   * aviso de cabina, PAN PAN; pasada la llamada y su respuesta, por qué hay que
   * tocar suave; en la final, cómo; y parado en la pista, la vuelta. Con los
   * bomberos esperando, como en cualquier emergencia declarada.
   */
  private pasoDelRegreso(l: Lectura, sucesos: Suceso[]): void {
    if (!this.declarada && !l.enElSuelo && this.desdeElFallo >= Y_DECLARAR) {
      this.declarada = true;
      sucesos.push({ que: "declarar", socorro: "panpan" });
    }
    if (this.declarada && !this.dichoElPeso && !l.enElSuelo && this.desdeElFallo >= Y_DECLARAR + ANTES_DE_CONTAR_EL_PESO) {
      this.dichoElPeso = true;
      sucesos.push({ que: "pesado" });
    }
    if (!this.bomberos && this.declarada && (l.enFinal || l.enElSuelo)) {
      this.bomberos = true;
      sucesos.push({ que: "bomberos", donde: "pista" });
    }
    if (!this.dichaLaToma && this.dichoElPeso && l.enFinal && !l.enElSuelo) {
      this.dichaLaToma = true;
      sucesos.push({ que: "toma" });
    }
    if (l.enElSuelo && l.parado && this.volo) this.cerrar("vuelta", sucesos);
  }

  /**
   * **El parabrisas rajado, en su orden**: primero se vuela; con el avión
   * sujeto y a cuatrocientos pies, mirar qué capa se ha rajado; mirada, el
   * aviso a la torre y la vuelta. Nada se declara —el avión vuela igual y lo
   * que se ha roto aguanta—, y por eso no hay bomberos esperando. Se acaba
   * parado en la pista.
   */
  private pasoDelParabrisas(l: Lectura, dt: number, sucesos: Suceso[]): void {
    if (!l.enElSuelo) {
      if (!this.listaHecha) {
        const sujeto = Math.abs(l.alabeo ?? 0) < SUJETO && l.vertical > -1;
        if (
          this.desdeElFallo >= ANTES_DE_LA_LISTA &&
          l.sobreElCampo >= ALTURA_PARA_ASEGURAR &&
          (sujeto || this.desdeElFallo >= COMO_MUCHO_SIN_PALANCA)
        ) {
          this.listaHecha = true;
          this.listaTras = this.desdeElFallo;
          this.desdeLaLista = 0;
          sucesos.push({ que: "lista" });
        }
      } else if (!this.avisadoDelAve) {
        this.desdeLaLista += dt;
        if (this.desdeLaLista >= Y_AVISAR_DEL_AVE) {
          this.avisadoDelAve = true;
          sucesos.push({ que: "volver" });
        }
      }
    }
    if (l.enElSuelo && l.parado && this.volo) this.cerrar("vuelta", sucesos);
  }

  /** Si ya se hizo la lista del parabrisas. */
  get listaDelParabrisasHecha(): boolean {
    return this.listaHecha;
  }

  /**
   * **Cuántos segundos después del fallo se miró la raja**, en el reloj del
   * juego, o `null` si aún no. Para el banco: medido desde fuera, restando lo
   * que ve entre una mirada y otra, el mismo momento salía en 13,96 s una vez
   * y en 14,7 otra, y la primera daba por adelantada una lista que no lo
   * estaba. Ver `scripts/verificar-emergencias.mjs`, «la raja se mira».
   */
  get segundosHastaLaLista(): number | null {
    return this.listaTras;
  }

  private cerrar(como: Cierre, sucesos: Suceso[]): void {
    this.faseActual = "cerrada";
    this.comoCerro = como;
    sucesos.push({ que: "cerrar", como });
  }

  private tocaFallar(m: Momento, l: Lectura): boolean {
    const { v1, vr } = this.velocidades;
    if (m.en === "carrera") {
      if (m.antesDeV1)
        return (
          l.corriendo &&
          l.enElSuelo &&
          l.indicada >= (m.aFaltaDe !== undefined ? v1 - m.aFaltaDe : v1 * 0.8)
        );
      /*
       * A medio camino entre V1 y la rotación, que es el «fallo de V1» de un
       * simulador de verdad. Y si alguien rota antes de llegar ahí —en un
       * avión ligero no hace falta mucho—, en cuanto las ruedas dejan el
       * suelo: sigue siendo después de V1.
       */
      if (l.corriendo && l.enElSuelo) return l.indicada >= v1 + (vr - v1) * 0.5;
      return this.yaCorrio && !l.enElSuelo && l.sobreElCampo > 3;
    }
    if (m.en === "subida")
      return (
        this.yaCorrio &&
        !l.enElSuelo &&
        l.sobreElCampo >= m.metros &&
        l.vertical > 0 &&
        (!m.trenDentro ||
          l.tren === "dentro" ||
          // Y si no entra, a su altura falla igual: ver `sinTrenA`.
          (m.sinTrenA !== undefined && l.tren === "fuera" && l.sobreElCampo >= m.sinTrenA))
      );
    if (m.en === "tren") return this.trenMetido && !l.enElSuelo && l.tren === "fuera";
    if (m.en === "toma") return this.desdeQueToca >= REVIENTA_TRAS_TOCAR;
    // Antes de la final: «before initiating the final approach course» (14 CFR 121, ap. F, III (c)(2)).
    if (m.en === "regreso") return !l.enElSuelo && !l.enFinal && this.desdeQueSeResolvio >= m.segundos;
    return !l.enElSuelo && this.segundos >= m.segundos;
  }

  /**
   * **Si su manual manda parar donde ha fallado.**
   *
   * En los de turbina, V1: en el suelo y sin llegar a ella. En el bimotor de
   * pistón, el tren: en el suelo siempre —rota a 72 nudos, y su manual para
   * por debajo de 85—, y en el aire mientras el tren siga fuera y quede la
   * pista debajo, que es mientras no vuela de verdad. Ver `conV1`.
   *
   * Lo que no es un motor —todos, la cabina sin aire— nunca llega en la
   * carrera, y sigue la regla de siempre. **Menos la rueda que revienta**, que
   * llega casi a V1 y así de rápido no se pide parar (*Takeoff Safety Training
   * Aid*, p. 2.27); quien para en la pista, para, y está bien. Y la que
   * revienta al tomar no tiene nada que decidir: se para siempre.
   */
  private seParaAqui(l: Lectura): boolean {
    if (this.elegida.que === "neumatico") return false;
    if (this.elegida.que === "motor" && !conV1(this.avion))
      return l.enElSuelo || (l.tren === "fuera" && l.sobreElCampo <= EN_EL_AIRE);
    return l.enElSuelo && l.indicada < this.velocidades.v1;
  }

  /**
   * **Cuándo se asegura**: en los de turbina, a cuatrocientos pies; en el
   * bimotor de pistón, en cuanto se ha identificado, porque con la hélice en
   * molinete no sube. Y si el fallo llegó ya en el aire y alto, a los pocos
   * segundos: identificar, comprobar y asegurar.
   */
  private tocaAsegurar(l: Lectura): boolean {
    if (!conV1(this.avion)) return this.desdeElFallo >= IDENTIFICAR_Y_BANDERA;
    if (!this.falloEnElSuelo) return this.desdeElFallo >= IDENTIFICAR_Y_BANDERA + 1;
    return l.sobreElCampo >= ALTURA_PARA_ASEGURAR && this.desdeElFallo >= 3;
  }

  /** El de fuera, a un lado o al otro: se practican los dos pies. */
  private cualSePara(): number {
    const fuera = motoresDeFuera(this.avion);
    if (!fuera) return 0;
    return this.azar() < 0.5 ? fuera[0] : fuera[1];
  }

  /** La rueda de un lado o la del otro: se practican los dos pies. */
  private cualRevienta(): "izquierdo" | "derecho" {
    return this.azar() < 0.5 ? "izquierdo" : "derecho";
  }

  /**
   * Si el motor del ave aguanta al volver a avanzar su palanca. Dos de cada
   * tres: **sin fuente**, que la guía dice que de las dos maneras pasa y no
   * cuántas (FAA, p. 24). Se practican las dos, y más la de siempre.
   */
  private seRecuperaDelAve(): boolean {
    return this.azar() < 2 / 3;
  }

  /**
   * **La avería siguiente del guion**, si la hay y le toca. No se arma hasta
   * que la de ahora está resuelta —un suceso, una voz: dos averías no hablan a
   * la vez— y desde ahí cuenta su momento. Al llegar, pasa a ser la de ahora,
   * con su procedimiento desde el principio; lo que ya se hizo de la anterior
   * se queda hecho. Ver `guion-del-simulador.ts`.
   */
  private encadenar(l: Lectura, dt: number, sucesos: Suceso[]): boolean {
    if (!this.ejercicio.encadenadas) return false;
    const siguiente = this.ejercicio.averias[this.eslabon + 1];
    if (!siguiente || !this.resuelta()) return false;
    this.desdeQueSeResolvio += dt;
    if (!this.tocaFallar(siguiente.cuando, l)) return false;
    if (this.elegida.que === "parabrisas") this.rajado = true;
    this.eslabon += 1;
    this.elegida = siguiente;
    this.desdeElFallo = 0;
    this.desdeQueSeResolvio = 0;
    this.cual = siguiente.que === "motor" ? this.cualSePara() : null;
    this.tocaParar = this.seParaAqui(l);
    this.falloEnElSuelo = l.enElSuelo;
    this.dichaLaVelocidad = false;
    this.asegurada = false;
    this.desdeQueAsegura = 0;
    this.declarada = false;
    sucesos.push({
      que: "fallo",
      averia: siguiente.que,
      motor: this.cual,
      parar: this.tocaParar,
      enElSuelo: l.enElSuelo,
    });
    return true;
  }

  /**
   * **Si la avería de ahora ya está resuelta**, para armar la siguiente. Solo
   * las que dejan de pedir algo: el parabrisas, hecha la lista y avisada la
   * torre. Las demás se llevan hasta tocar tierra, y detrás de ellas no se
   * encadena nada (AC 120-35D, par. 7-8 a, p. 40).
   */
  private resuelta(): boolean {
    if (this.elegida.que === "parabrisas") return this.avisadoDelAve;
    return false;
  }

  private sortear(): Averia {
    const todas = this.ejercicio.averias;
    // Encadenadas, la primera del guion: las demás van llegando. Ver `encadenar`.
    if (this.ejercicio.encadenadas) return todas[0]!;
    return todas[Math.min(todas.length - 1, Math.floor(this.azar() * todas.length))]!;
  }
}

/**
 * Una línea del EICAS: el mensaje de precaución, lo que ya se hizo o lo que
 * falta por hacer.
 */
export interface MensajeDeMotor {
  /** El mensaje, o el mando de una acción: «ENG 1 FAIL», «THR LEVER 1». */
  readonly texto: string;
  /**
   * La posición en que queda el mando, si es una acción: «IDLE». Va aparte
   * porque se pinta aparte, a la derecha y con la fila de puntos en medio,
   * «THR LEVER 1 ........ IDLE», como escribe sus acciones una pantalla de
   * avisos o una lista de comprobación de verdad. Iban unidos con un punto
   * medio, que no lo escribe ninguna cabina y es una de las huellas de hecho
   * con IA de la norma común.
   */
  readonly posicion?: string;
  readonly clase: "precaucion" | "hecho" | "pendiente";
}

/**
 * **Lo que dice la pantalla de motores de un motor parado**, como lo escribe
 * una cabina de pantallas: el mensaje de precaución arriba —«ENG 1 FAIL»— y
 * debajo, en cuanto se asegura, lo que se hizo, cada mando con su nombre y su
 * posición, «THR LEVER 1 ........ IDLE». En inglés de cabina, como todos los
 * rótulos de instrumento.
 *
 * Según el motor, porque no se hace lo mismo:
 *
 * - **Turbohélice**: la hélice ya se puso en bandera sola (*autofeather*), y
 *   se corta el combustible con la palanca de condición.
 * - **Reactor**: el gas de ese motor al mínimo y su combustible cortado. El
 *   fan sigue girando con el aire; no hay bandera que poner.
 *
 * El bimotor de pistón no tiene pantallas ni mensajes: se reconoce en las
 * agujas y en los pies, y lo cuenta la instructora. `[]` para él.
 */
export function listaDelMotor(
  a: Pick<AircraftConfig, "sound">,
  motor: number,
  asegurado: boolean,
): readonly MensajeDeMotor[] {
  if (a.sound.engine === "piston" || a.sound.engine === "radial") return [];
  const n = motor + 1;
  const falla: MensajeDeMotor = { texto: `ENG ${n} FAIL`, clase: "precaucion" };
  const clase = asegurado ? "hecho" : "pendiente";
  if (a.sound.engine === "turboprop")
    return [
      falla,
      { texto: `AUTOFEATHER ${n}`, posicion: "FEATHERED", clase },
      { texto: `COND LEVER ${n}`, posicion: "FUEL OFF", clase },
    ];
  return [
    falla,
    { texto: `THR LEVER ${n}`, posicion: "IDLE", clase },
    { texto: `FUEL CONTROL ${n}`, posicion: "CUTOFF", clase },
  ];
}

/**
 * De qué lado se paró el motor, que es lo que dice qué pie hay que pisar: el
 * **contrario**. «Pie muerto, motor muerto», dicen los manuales en inglés: el
 * pie que no hace nada está del lado del motor que no va.
 */
export function ladoDelMotor(
  a: Pick<AircraftConfig, "motoresA">,
  i: number,
): "izquierdo" | "derecho" {
  return (a.motoresA[i] ?? 0) < 0 ? "izquierdo" : "derecho";
}
