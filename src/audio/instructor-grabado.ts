/**
 * El instructor de verdad: una persona grabada, montada por trozos.
 *
 * Esta es la implementación que el primer día ya estaba prevista. `Instructor`
 * es una interfaz desde entonces precisamente para esto: el resto del juego
 * pide «decí esto» sin saber quién contesta, así que aparecer aquí no cambia
 * nada de nada en el juego. Ver la cabecera de `instructor.ts`.
 *
 * ## Frase a frase, no todo o nada
 *
 * El pack va a llegar por partes —primero el instructor en castellano, luego
 * el guaraní, luego la cabina— y lo que todavía no está grabado lo dice la voz
 * del navegador, como hoy. Eso permite grabar de diez en diez y oír el
 * resultado el mismo día en vez de esperar a tenerlo todo.
 *
 * Y por eso este objeto **envuelve** al del navegador en vez de sustituirlo:
 * lo que no sabe decir, lo delega.
 *
 * ## Lo que se descarga, y cuándo
 *
 * Nada en el paquete del juego. El pack se baja **después del primer gesto**
 * —que es también cuando se despierta el audio— y se guarda en la Cache API,
 * así que las veinte tablets de un aula lo bajan una vez y todas las sesiones
 * siguientes van sin red. En Opus son unos trescientos kilobytes; en el gemelo
 * de AAC, el doble. Ver #65 y `banco-de-voz.ts`.
 */

import type { AlSonar, Instructor } from "./instructor";
import type { Urgencia } from "./boca";
import { BOCA, Boca } from "./boca";
import { ESPERA_A_SU_VOZ } from "./turnos";
import type { PorAltavoz } from "./tonos-de-cabina";
import {
  BASE,
  CACHE,
  RESPALDO,
  elegirFormato,
  ficheroDe,
  leerManifiesto,
  loQueHaceFalta,
  queSuena,
  type Formato,
  type Manifiesto,
} from "./banco-de-voz";

/** Lo que este instructor necesita del motor de audio, y nada más. */
/**
 * Cada cuánto se mira si la voz del navegador ya calló, en milisegundos.
 *
 * Ciento veinte: lo bastante corto para que el silencio entre frases no se
 * note, y lo bastante largo para no preguntarlo sesenta veces por segundo. Ver
 * el porqué en `decir`.
 */
const MIRAR_SI_CALLO = 120;

/**
 * Y cuánto se le aguanta como mucho, en milisegundos.
 *
 * Doce segundos. Una voz del sistema que se queda colgada —pasa, y no avisa—
 * no puede dejar mudo el resto del vuelo.
 */
const HASTA_QUE_CALLE = 12000;

/**
 * Y cuánto se le da para **arrancar**, en milisegundos.
 *
 * Dos segundos. Una voz del navegador no empieza a hablar en el instante en
 * que se le pide: hay que pedir la lista de voces, elegir una y arrancar el
 * sintetizador. Preguntarle a los ciento veinte milisegundos si está hablando
 * devuelve «no» casi siempre — y con eso el turno se soltaba antes de que
 * sonara una sílaba, que es justo el fallo que esto viene a arreglar.
 */
const TARDA_EN_ARRANCAR = 2000;

export interface Altavoz {
  decodificar(bytes: ArrayBuffer): Promise<AudioBuffer | null>;
  encadenarVoz(
    piezas: readonly AudioBuffer[],
    alAcabar: () => void,
    porRadio?: boolean,
    porAltavoz?: PorAltavoz,
  ): (() => void) | null;
  /**
   * Si hay audio en este navegador. Sin él nunca sonará nada grabado, así que
   * no se espera a nada: se dice como se pueda. Sin el dato, se da por que sí.
   */
  readonly available?: boolean;
  /**
   * **Si el audio ya puede sonar**: el contexto despierto, que en un navegador
   * es después del primer gesto. Mientras no, lo que se pide espera. Sin el
   * dato, se da por que sí. Ver `estaLista`.
   */
  readonly despierto?: boolean;
}

/**
 * Las grabaciones ya bajadas: los manifiestos y las piezas de audio.
 *
 * Se saca fuera de la clase para que las cuatro bocas del juego —instructora,
 * torre, otro avión y comandante— compartan un solo pack bajado una sola vez.
 * Cada una mantiene su turno de palabra, su suplente y su timbre; lo único que
 * comparten es de dónde sale el sonido grabado.
 */
export interface BancoDeVoces {
  readonly manifiestos: Manifiesto[];
  /** Las piezas descodificadas, listas para tocar. Ver `comprimidas`. */
  readonly piezas: Map<string, AudioBuffer>;
  /**
   * **Las piezas bajadas y sin descodificar**, tal como llegan: Opus o AAC.
   *
   * El pack entero son 2.594 piezas y tres horas y diez minutos de voz, y
   * descodificado —`Float32`, una voz a 48 kHz, 188 KB por segundo— eran
   * 2,1 GB de los 2,7 que ocupaba la página fuera del montón de JS (H251,
   * medido con el volcado de memoria de Chrome el 11-12-2026). Comprimido son
   * 41 MB. Un vuelo dice una parte pequeña de todo eso, así que lo que baja de
   * fondo se guarda así y cada pieza se descodifica cuando una frase la pide
   * —ver `estaLista`—, que es lo que ya pasaba con lo que todavía no había
   * bajado. Lo de la máquina no: ver `SIEMPRE_DESCODIFICADAS`.
   *
   * **Y se quedan aunque se descodifiquen**: lo descodificado tiene tope
   * (`TOPE_DESCODIFICADO`), y lo que se suelta se vuelve a descodificar de
   * aquí, sin volver a la red.
   */
  readonly comprimidas: Map<string, ArrayBuffer>;
  /**
   * **Las piezas descodificadas que se pueden soltar**, con lo que ocupa cada
   * una, bytes, de la que hace más que no suena a la última. Son las que
   * tienen su copia en `comprimidas`: las de la máquina no se sueltan nunca.
   */
  readonly usadas: Map<string, number>;
  /** Las piezas de la frase que se está preparando o tocando: esas no se sueltan. */
  enUso: ReadonlySet<string>;
  /**
   * **Cómo va la bajada del pack**, que es lo que decide si una frase que
   * todavía no tiene su grabación la espera o se le pasa a la voz del
   * navegador:
   *
   * - `sin-pack`: no se va a bajar —no hay formato que se pueda tocar, o es
   *   una prueba—. Lo que no está, no está, y no se espera a nada.
   * - `por-pedir`: se bajará con el primer gesto. Lo que se pida antes, espera.
   * - `manifiestos`: bajando los manifiestos. Todavía no se sabe qué hay.
   * - `bajando`: los manifiestos puestos y las piezas en camino; lo que se
   *   pide va delante.
   * - `listo`: bajado. Lo que falte, falta de verdad.
   */
  estado: "sin-pack" | "por-pedir" | "manifiestos" | "bajando" | "listo";
  /**
   * Las piezas que se están trayendo, para no pedir dos veces la misma y
   * para que lo que hace falta ya se pida por delante de lo demás.
   */
  readonly pidiendo: Map<string, Promise<void>>;
  /** El formato y la carpeta con que se baja, puestos al empezar. */
  formato?: Formato;
  base?: string;
}

/** Una bolsa vacía. Cada juego crea la suya y se la pasa a sus cuatro bocas. */
export function nuevoBancoDeVoces(): BancoDeVoces {
  return {
    manifiestos: [],
    piezas: new Map(),
    comprimidas: new Map(),
    usadas: new Map(),
    enUso: new Set(),
    estado: "sin-pack",
    pidiendo: new Map(),
  };
}

/**
 * **Las voces que se descodifican al bajar**, sin esperar a que las pida nadie.
 *
 * La de cabina es la de la máquina —la cuenta del radioaltímetro y los avisos
 * de las cajas—, que no pide turno ni espera: suena en el instante en que pasa
 * lo que avisa, y `piezasDe` no tiene a quién esperar. Son ochenta y ocho
 * piezas y 16 MB descodificadas; las demás voces esperan a su frase. Ver
 * `BancoDeVoces.comprimidas`.
 */
const SIEMPRE_DESCODIFICADAS: ReadonlySet<string> = new Set(["cabina"]);

/**
 * **Lo descodificado que se guarda como mucho**, bytes, sin contar la voz de
 * la máquina: 64 MB, unos seis minutos de voz a 48 kHz. Un vuelo largo dice
 * más que eso entre todas sus voces, y sin tope lo descodificado volvía a
 * crecer hacia los 2,1 GB del pack entero (H251). Pasado el tope se suelta lo
 * que hace más que no suena; si vuelve a sonar, se descodifica otra vez de su
 * copia bajada, en milisegundos y sin red.
 */
export const TOPE_DESCODIFICADO = 64 * 1024 * 1024;

/**
 * **Lo más que una frase guarda su turno descodificando**, ms. Descodificar
 * una frase tarda de cuatro a seis milisegundos de mediana y setenta y dos el
 * peor, medido en el banco del cruce; esto es solo la salida de una espera
 * que no acaba, con holgura para una máquina cargada. Pasado, la frase sigue
 * con lo que haya. Ver «lo bajado que no está descodificado» en `hablarYa`.
 */
export const TOPE_AL_DESCODIFICAR = 3000;

/** Lo que ocupa una pieza descodificada, bytes: cuatro por muestra y canal. */
function pesoDe(buffer: AudioBuffer): number {
  return (buffer.length || 0) * (buffer.numberOfChannels || 1) * 4;
}

/** Que estas piezas acaban de usarse: pasan a las últimas y no se sueltan mientras sean de la frase. */
function usar(b: BancoDeVoces, cuales: readonly string[]): void {
  b.enUso = new Set(cuales);
  for (const cual of cuales) {
    const peso = b.usadas.get(cual);
    if (peso === undefined) continue;
    b.usadas.delete(cual);
    b.usadas.set(cual, peso);
  }
}

/**
 * **Guarda una pieza descodificada** y, si lo descodificado pasa del tope,
 * suelta lo que hace más que no suena, salvo la frase de ahora. Ver
 * `TOPE_DESCODIFICADO`.
 */
function guardarDescodificada(b: BancoDeVoces, cual: string, buffer: AudioBuffer): void {
  b.piezas.set(cual, buffer);
  // Sin su copia bajada no se podría volver a descodificar: esa se queda. Es la de la máquina.
  if (!b.comprimidas.has(cual)) return;
  b.usadas.delete(cual);
  b.usadas.set(cual, pesoDe(buffer));
  let total = 0;
  for (const peso of b.usadas.values()) total += peso;
  for (const [otra, peso] of b.usadas) {
    if (total <= TOPE_DESCODIFICADO) break;
    if (otra === cual || b.enUso.has(otra)) continue;
    b.usadas.delete(otra);
    b.piezas.delete(otra);
    total -= peso;
  }
}

/** Las piezas bajadas, descodificadas o no, con la voz delante. */
function bajadas(b: BancoDeVoces): string[] {
  const todas = [...b.comprimidas.keys()];
  for (const cual of b.piezas.keys()) if (!b.comprimidas.has(cual)) todas.push(cual);
  return todas;
}

/**
 * **Cuántas piezas se traen a la vez de fondo**, mientras baja el pack.
 *
 * Seis, las conexiones que abre un navegador por servidor. Se pedían todas
 * las de una voz de golpe —quinientas de la instructora—, y en una red lenta
 * eso es una cola de quinientas delante de cualquier cosa que se pida
 * después: el crosscheck de Jazlyn, que es la sexta voz, llegaba al minuto.
 * Con el fondo en seis, lo que se necesita ya se pide aparte y pasa delante.
 * Ver `traerPieza`.
 */
const DE_FONDO = 6;

/**
 * Las grabaciones que se hicieron a voces y no se usan hasta rehacerlas.
 *
 * No es una lista de frases que no gusten: es una lista de **tonos que enseñan
 * mal**. Un aviso que grita no enseña a reaccionar, enseña a asustarse, y este
 * juego lo empieza alguien de cuatro años.
 */
const A_VOCES: ReadonlySet<string> = new Set([
  /*
   * La del punto de no retorno —«ya despegamos, seguí»— ya no está aquí
   * porque **ya no está en el pack**: se borró del disco y del manifiesto.
   * Era la que más molestaba, dicha tres veces y con nombre y apellido: «esta,
   * me tiene desesperado». Un segundo y medio de grito que además viajaba a
   * cada tablet para eso.
   */
  // «Subí», la palabra sola de la senda.
  "palabra.subi",
  /*
   * **Y aquí estuvieron el aviso de terreno y el de sacar el tren**, gritados.
   * Se sacaron al rehacerlos en calma —«el tren si hay que quitarlo, se dice y
   * ya está, no hace falta pegar un grito»— y no antes: apartadas, caían en la
   * voz del navegador, que en Brave para Linux es muda, y el aviso de terreno
   * se quedaba sin voz. Cómo se grabaron está en `EN_CALMA`, en
   * `scripts/frases-para-grabar.mjs`, para que la próxima toma salga igual.
   */
]);

/**
 * **Lo que la boca pregunta antes de nombrar algo.** Ver
 * `InstructorGrabado.loNombrado` y `flight/lo-que-se-nombra.ts`.
 */
export interface LoNombrado {
  /** Si esta frase nombra algo que ahora no se ve. */
  nombraLoQueNoSeVe(clave: string | undefined): boolean;
  /** Empieza a decirse: se señala lo que nombra. */
  senalar(clave: string | undefined): void;
  /**
   * **La que dice lo mismo sin nombrar lo que no se ve**, grabada, si la hay.
   * Ver `hablarYa`: lo que se fue de la vista mientras esperaba turno se dice
   * así, no se calla.
   */
  enSuLugar?(clave: string | undefined): { readonly texto: string; readonly clave: string } | null;
  /** Por qué no se ve lo que nombra, para los bancos. */
  porQueNoSeVe?(clave: string | undefined): string;
}

export class InstructorGrabado implements Instructor {
  private readonly altavoz: Altavoz;
  /** A quién se le pasa lo que todavía no está grabado. */
  private readonly suplente: Instructor;
  /**
   * La bolsa de grabaciones, **compartida**.
   *
   * Un manifiesto por voz y todas las piezas juntas, con la voz delante de la
   * clave. Se buscan en orden y manda el primero que tenga receta, que es lo
   * mismo que decir «cada frase la dice quien le toca», porque ninguna clave
   * está en dos packs.
   *
   * **Y es compartida a propósito.** El juego tiene cuatro bocas —la
   * instructora, la torre, el otro avión y la comandante— y cada una necesita
   * su propio turno de palabra, pero las cuatro leen del mismo pack. Con una
   * bolsa por boca habría que bajar seis packs cuatro veces; con ésta se baja
   * una vez y las cuatro ven lo mismo.
   */
  private readonly banco: BancoDeVoces;
  /** A qué espera lo que se baja de fondo. Ver `fondoDespuesDe`. */
  private antesDelFondo: Promise<void> = Promise.resolve();
  private cortar: (() => void) | null = null;
  private sonando = false;
  /** Lo último dicho, para no repetirlo mientras siga siendo lo mismo. */
  private ultima = "";
  /** Las piezas que ya avisarán a la boca al llegar. Ver `estaLista`. */
  private readonly avisaran = new Set<string>();

  /**
   * Y por dónde pide la palabra.
   *
   * La boca del juego es una sola —`BOCA`— y es la de verdad. Se puede dar otra
   * para poder probar el turno y el silencio sin compartir estado entre
   * pruebas, que con una global es exactamente lo que pasa: una frase que no
   * termina en la primera prueba deja muda la segunda.
   */
  private readonly boca: Boca;

  constructor(
    altavoz: Altavoz,
    suplente: Instructor,
    boca: Boca = BOCA,
    banco: BancoDeVoces = nuevoBancoDeVoces(),
    /**
     * Si esta voz llega **por radio**.
     *
     * Las grabaciones se van entonces por la cadena de filtros —banda de
     * trescientos a dos mil quinientos hercios, que es la de una radio VHF de
     * verdad— y suenan más bajas. La instructora y la comandante no: una está
     * sentada a tu lado y la otra habla por los altavoces del pasaje.
     */
    private readonly porRadio = false,
    /**
     * Y si llega **por el altavoz del techo**: la comandante y la tripulación
     * de cabina. Ni radio ni al lado: la megafonía del pasaje, con su propio
     * sonido. Ver `entradaDeAltavoz` en `audio.ts`. La tripulación, además,
     * desde el pasaje: ver `PorAltavoz`.
     */
    private readonly porAltavoz: PorAltavoz = false,
  ) {
    this.altavoz = altavoz;
    this.suplente = suplente;
    this.boca = boca;
    this.banco = banco;
  }

  /**
   * Si hay alguien que pueda hablar: el grabado o el suplente. **Y el pack
   * que está por llegar cuenta**: con él pedido o bajando, lo que se pide
   * espera a su grabación, así que hay voz aunque todavía no haya piezas.
   */
  get disponible(): boolean {
    const viene = this.banco.estado !== "sin-pack" && this.banco.estado !== "listo";
    return bajadas(this.banco).length > 0 || viene || this.suplente.disponible;
  }

  /**
   * **Que espere al pack**: se va a bajar con el primer gesto, así que lo que
   * se pida antes no se le pasa a la voz del navegador —muda en Brave para
   * Linux—, sino que espera su grabación. Solo si este navegador puede tocar
   * el pack y tiene audio; si no, nunca llegaría y no se espera a nada.
   */
  esperarAlPack(puede: (mime: string) => string = miraSiPuede): void {
    if (this.banco.estado !== "sin-pack") return;
    if (this.altavoz.available === false || !elegirFormato(puede)) return;
    this.banco.estado = "por-pedir";
  }

  /**
   * **Si esta frase ya puede sonar como tiene que sonar**: el audio despierto
   * y, si está grabada, sus piezas bajadas. Lo pregunta la boca mientras la
   * frase espera su turno; ver `AlPedir.lista` en `audio/boca.ts`.
   *
   * Es el arreglo del crosscheck de Jazlyn, que no sonaba en casa de Enrique:
   * se pedía en el puesto, antes de que su grabación hubiera bajado —es la
   * sexta voz del pack, y la primera vez después de publicar se bajan todas
   * otra vez— y con el audio a veces todavía sin despertar. La frase se le
   * pasaba entonces a la voz del navegador, que en Brave para Linux no
   * existe, y se daba por dicha. Ahora espera, con su tope: ver
   * `ESPERA_A_SU_VOZ`.
   *
   * **Y si le falta alguna pieza, la pide ya**, por delante de lo que baja de
   * fondo. Pregunta y encargo van juntos a propósito: quien espera es quien
   * sabe qué le falta.
   */
  estaLista(
    clave: string | undefined,
    relleno?: Readonly<Record<string, string>>,
  ): boolean {
    const b = this.banco;
    if (b.estado === "sin-pack") return true;
    if (this.altavoz.available === false) return true;
    if (this.altavoz.despierto === false) return false;
    if (!clave || A_VOCES.has(clave)) return true;
    if (b.estado === "por-pedir" || b.estado === "manifiestos") return false;
    const suena = this.quienLaDice(clave, relleno);
    // Sin receta en ningún manifiesto: no hay grabación que esperar.
    if (!suena) return true;
    usar(b, suena.piezas.map((p) => `${suena.voz}/${p}`));
    const faltan = suena.piezas.filter((p) => !b.piezas.has(`${suena.voz}/${p}`));
    if (!faltan.length) return true;
    const m = b.manifiestos.find((x) => x.voz === suena.voz);
    /*
     * **Lo bajado y sin descodificar no falta**: la frase está lista, sus
     * piezas se mandan descodificar ya y, si le toca antes de que acaben,
     * guarda su turno esos milisegundos —ver «lo bajado que no está
     * descodificado» en `hablarYa`—.
     *
     * Esperaba en la cola como lo que no ha bajado, y con el pack guardado
     * sin descodificar (H251) eso era casi toda frase: el tiempo de
     * descodificar se veía en la cola, en el orden y en la caducidad. Lo
     * pedido antes de la autorización sonaba detrás de la torre, la gemela de
     * lo que se fue de la vista pasaba a la voz del navegador, muda en Brave
     * para Linux, y cada parche que lo tapaba destapaba otro banco. Así la
     * cola espera solo a lo que no ha bajado, como antes de la H251.
     */
    const sinBajar = faltan.filter((p) => !b.comprimidas.has(`${suena.voz}/${p}`));
    if (m) for (const p of faltan) if (!sinBajar.includes(p)) void this.traerPieza(m, p);
    // Con el pack bajado, lo que no está ni descodificado ni bajado falta de verdad.
    if (!sinBajar.length || b.estado === "listo") return true;
    if (!m) return false;
    /*
     * **Y un aviso por pieza**, por muchas veces que se pregunte. La boca
     * pregunta en cada vuelta mientras la frase espera, y cada aviso que
     * llega la hace preguntar por todas las que esperan: con un aviso nuevo
     * por pregunta, los avisos de la pieza siguiente se multiplicaban por los
     * de la anterior. En el banco del cruce la página se quedó 34 s sin
     * contestar y pasó de 300 MB a 2,5 GB de montón, y los bancos murieron
     * por el tope de 4 GB.
     *
     * Y solo si llegó: lo que no se pudo traer o descodificar se vuelve a
     * pedir en la siguiente vuelta de la boca, no en el acto, que eso es
     * pedirlo en bucle mientras dure la espera.
     */
    for (const p of sinBajar) {
      const cual = `${suena.voz}/${p}`;
      if (this.avisaran.has(cual)) continue;
      this.avisaran.add(cual);
      void this.traerPieza(m, p).then(() => {
        this.avisaran.delete(cual);
        if (b.piezas.has(cual)) this.boca.mirarYa();
      });
    }
    return false;
  }

  /** Las piezas de una frase ya bajadas, en orden, o `null` si falta alguna. */
  private cadenaDe(suena: { voz: string; piezas: readonly string[] }): AudioBuffer[] | null {
    usar(this.banco, suena.piezas.map((p) => `${suena.voz}/${p}`));
    const cadena: AudioBuffer[] = [];
    for (const pieza of suena.piezas) {
      const buffer = this.banco.piezas.get(`${suena.voz}/${pieza}`);
      if (!buffer) return null;
      cadena.push(buffer);
    }
    return cadena.length ? cadena : null;
  }

  /** Si todas las piezas de una frase están bajadas, descodificadas o no. */
  private bajada(suena: { voz: string; piezas: readonly string[] }): boolean {
    const b = this.banco;
    return suena.piezas.every((p) => {
      const cual = `${suena.voz}/${p}`;
      return b.piezas.has(cual) || b.comprimidas.has(cual);
    });
  }

  /**
   * **Descodifica lo que le falta a una frase**, si todo lo que le falta está
   * bajado: la promesa acaba cuando lo está, haya salido bien o no. `null` si
   * no tiene con qué, porque alguna pieza no está ni bajada. Ver «lo bajado
   * que no está descodificado» en `hablarYa`.
   */
  private descodificarLoBajado(suena: { voz: string; piezas: readonly string[] }): Promise<unknown> | null {
    const b = this.banco;
    const m = b.manifiestos.find((x) => x.voz === suena.voz);
    if (!m) return null;
    const faltan = suena.piezas.filter((p) => !b.piezas.has(`${suena.voz}/${p}`));
    if (!faltan.length || faltan.some((p) => !b.comprimidas.has(`${suena.voz}/${p}`))) return null;
    return Promise.all(faltan.map((p) => this.traerPieza(m, p)));
  }

  get hablando(): boolean {
    return this.sonando || this.suplente.hablando;
  }

  /** Cuántas piezas hay cargadas. Lo mira el banco de pruebas. */
  get cuantasPiezas(): number {
    return bajadas(this.banco).length;
  }

  /**
   * Y cuántas de cada voz: el pack son nueve voces que bajan juntas, y el
   * banco del pack de voz cambia una sola por otra de mentira. Ver
   * `verificar-voz.mjs`.
   */
  get piezasPorVoz(): Record<string, number> {
    const salida: Record<string, number> = {};
    for (const cual of bajadas(this.banco)) {
      const voz = cual.slice(0, cual.indexOf("/"));
      salida[voz] = (salida[voz] ?? 0) + 1;
    }
    return salida;
  }

  /** Cómo va la bajada del pack. Ver `BancoDeVoces.estado`. */
  get estadoDelPack(): BancoDeVoces["estado"] {
    return this.banco.estado;
  }

  /**
   * Quién tiene grabada esta frase, si la tiene alguien.
   *
   * Devuelve las piezas ya con la voz delante, que es como están guardadas.
   */
  private quienLaDice(
    clave: string | null,
    relleno: Readonly<Record<string, string>> = {},
  ): { voz: string; piezas: readonly string[] } | null {
    /*
     * **Las que se grabaron gritando no se tocan.**
     *
     * El tono vive en el fichero de audio, no en el texto: cambiar la frase
     * cambia lo que lee la voz del navegador y no lo que se grabó. Y estas se
     * grabaron a voces — pedido más de una vez, y la última sin rodeos:
     * «quita de una vez a la loca que grita "ya no se puede seguir, subí"».
     *
     * Así que estas claves **se saltan el pack** y las dice la voz del
     * sistema, que lee el texto tal cual y no grita. Es un apaño y está
     * escrito como tal: lo que corresponde es volver a grabarlas en tono de
     * aviso, y eso cuesta crédito y se pregunta antes. Ver `A_VOCES`.
     */
    if (clave && A_VOCES.has(clave)) return null;
    for (const m of this.banco.manifiestos) {
      const suena = queSuena(m, clave, true, relleno);
      if (suena.como === "grabado") {
        return { voz: m.voz, piezas: suena.piezas };
      }
    }
    return null;
  }

  /**
   * De qué pack sale esta frase, si sale de alguno. `null` si la dice el
   * suplente del sistema.
   *
   * Hace falta fuera para poder comprobar **que cada boca usa su grabación**,
   * que es lo que estuvo roto desde que existen las grabaciones: el pack
   * entero se bajaba y solo lo consultaba la instructora. Ver `sondas.ts`.
   */
  /**
   * Las piezas con que sonaría esta frase, o `null` si no tiene grabación.
   *
   * Para saber si un hueco que puede ir vacío entra de verdad: una receta sin
   * él suena igual, sin lo que se le pasó. Ver `Game.relevoConSuCifra`.
   */
  nombresDeLasPiezas(
    clave: string,
    relleno?: Readonly<Record<string, string>>,
  ): readonly string[] | null {
    return this.quienLaDice(clave, relleno)?.piezas ?? null;
  }

  vozDe(
    clave: string,
    relleno?: Readonly<Record<string, string>>,
  ): string | null {
    const voz = this.quienLaDice(clave, relleno)?.voz ?? null;
    /*
     * Un «nadie» de antes de saber no es un «nadie»: se apunta, para que el
     * banco vea quién decide con él. Ver `sabeLoGrabado`.
     */
    if (import.meta.env.DEV && voz === null && !this.sabeLoGrabado) {
      this.preguntadasSinSaber.push(clave);
      if (this.preguntadasSinSaber.length > 500) this.preguntadasSinSaber.shift();
    }
    return voz;
  }

  /**
   * **Si ya se sabe qué hay grabado**: con los manifiestos puestos, o sin
   * pack que esperar. Antes —el pack por pedir, o sus manifiestos todavía en
   * camino—, `vozDe` contesta «nadie» porque aún no lo sabe, no porque la
   * frase no esté grabada.
   *
   * Es la diferencia que dejaba muda la presentación de los ejercicios: se
   * pide en su primer paso, en el primer fotograma, y los manifiestos llegaban
   * un segundo después (medido en el banco del ILS: pedida a los 4,3 s de
   * cargar la página y manifiestos puestos a los 5,3). Ver `decirGrabada` y
   * la enmienda H26k del ADR 0030.
   */
  get sabeLoGrabado(): boolean {
    return this.banco.estado !== "por-pedir" && this.banco.estado !== "manifiestos";
  }

  /**
   * Las claves que alguien preguntó con `vozDe` antes de saber qué hay
   * grabado, en orden. Para los bancos: quien decide callar con eso calla
   * una frase que quizá sí estaba grabada. Solo en desarrollo.
   */
  readonly preguntadasSinSaber: string[] = [];

  /**
   * **Solo con su grabación, y esperando a saber si la tiene.**
   *
   * Lo que no tiene que pasar a la voz del navegador —muda en Brave para
   * Linux y un robot en el resto— se pedía preguntando antes `vozDe`, y con
   * el pack todavía por llegar esa pregunta contesta «nadie»: la frase se
   * callaba aunque estuviera grabada. Pasaba con la primera frase de cada
   * ejercicio, que se pide en su primer paso.
   *
   * Así que la decisión se toma aquí, que es quien sabe cómo va el pack:
   *
   * - **Ya se sabe** qué hay grabado: sin receta, no se pide y devuelve
   *   `false`; con ella, se dice como cualquier otra.
   * - **Todavía no**: se pide igual y espera en la cola de la boca a que
   *   lleguen los manifiestos y sus piezas, con el tope de siempre
   *   (`ESPERA_A_SU_VOZ`). Si cuando le toca resulta que no estaba grabada,
   *   o se acabó el tope sin ella, se cae callada —nunca al suplente— y quien
   *   la pidió se entera por `alSonar` («se-cae», «sin-grabar»).
   *
   * Devuelve si se pidió.
   */
  decirGrabada(
    texto: string,
    clave: string,
    urgencia?: Urgencia,
    relleno?: Readonly<Record<string, string>>,
    alSonar?: AlSonar,
  ): boolean {
    if (this.sabeLoGrabado && !this.quienLaDice(clave, relleno)) return false;
    this.decir(texto, clave, urgencia, relleno, alSonar, true);
    return true;
  }

  /**
   * **Las piezas ya cargadas de esta frase**, listas para tocar, o `null` si
   * falta alguna.
   *
   * Lo usa la voz de la máquina, que no habla por ninguna boca: la cuenta y
   * los avisos de las cajas suenan en cuanto pasa lo que avisan, sin turno.
   * Comparte la bolsa de grabaciones con las bocas porque son el mismo pack.
   * Ver `audio/maquina.ts`.
   */
  piezasDe(clave: string): AudioBuffer[] | null {
    const suena = this.quienLaDice(clave);
    if (!suena) return null;
    usar(this.banco, suena.piezas.map((p) => `${suena.voz}/${p}`));
    const cadena: AudioBuffer[] = [];
    for (const pieza of suena.piezas) {
      const buffer = this.banco.piezas.get(`${suena.voz}/${pieza}`);
      if (!buffer) {
        /*
         * Lo de la máquina se descodifica al bajar (`SIEMPRE_DESCODIFICADAS`);
         * si alguna vez pide otra voz, que la próxima vez la tenga.
         */
        const m = this.banco.manifiestos.find((x) => x.voz === suena.voz);
        if (m && this.banco.comprimidas.has(`${suena.voz}/${pieza}`)) void this.traerPieza(m, pieza);
        return null;
      }
      cadena.push(buffer);
    }
    return cadena.length ? cadena : null;
  }

  /**
   * Las voces con las que ha hablado esta boca: la carpeta de la grabación
   * —«instructor», «torre», «otro»…— o «navegador» si la dijo el sintetizador. Las cuatro bocas comparten una bolsa de
   * grabaciones y la voz la pone la frase, así que es lo único que dice desde
   * fuera si una radio suena a otra persona o a tu propio instructor. Lo mira
   * `verificar-quien-habla`.
   */
  readonly vocesUsadas = new Set<string>();

  /**
   * **Lo único que puede decir esta boca, si hay algo que la calle.**
   *
   * Es el modo sin instructora: con él puesto, la instructora solo dice lo
   * que la lista deja —ver `suenaSinInstructora` en
   * `flight/sin-instructora.ts`— y lo demás no llega ni a pedir turno. Va
   * aquí, en la puerta de la boca, y no en cada sitio que la llama, porque
   * son sesenta sitios en `game.ts` y una frase nueva no puede colarse por
   * haberse escrito en el sexagésimo primero.
   *
   * `null` es la instructora de siempre: todo pasa.
   */
  callaSalvo: ((clave: string | undefined) => boolean) | null = null;

  /**
   * **La puerta de la radio en otra frecuencia** (H192): si devuelve verdad,
   * la frase no suena y se la queda quien pregunta, con `otraVez` para pedirla
   * entera cuando se vuelva a la frecuencia buena. Se mira cuando le toca
   * sonar, no al pedirla, que entre lo uno y lo otro puede apretarse el botón
   * de cambio. Va en la puerta de la boca por lo mismo que `callaSalvo`.
   *
   * `null`, que es lo de siempre: todo suena.
   */
  retenSi: ((otraVez: () => void) => boolean) | null = null;

  /** Cómo pedir otra vez lo que está sonando ahora. Ver `guardarLoQueSuena`. */
  private loQueSuena: (() => void) | null = null;
  /** Si lo que se calla ahora se calla para decirlo más tarde. */
  private guardando = false;

  /**
   * **Corta lo que suena para decirlo entero más tarde** (H192): el botón de
   * cambio apretado en mitad de una frase de la torre la deja de oír en el
   * acto. Devuelve cómo pedirla otra vez, o `null` si no sonaba nada grabado.
   * Quien la pidió no se entera del corte: se entera cuando suene entera.
   */
  guardarLoQueSuena(): (() => void) | null {
    const otraVez = this.loQueSuena;
    if (!otraVez || !this.cortar) return null;
    this.guardando = true;
    try {
      this.callarLoGrabado();
    } finally {
      this.guardando = false;
    }
    return otraVez;
  }

  /**
   * Lo que el modo sin instructora no dejó decir, en orden. Para los bancos:
   * es la mitad de la cuenta de «qué se dice con ella y sin ella».
   */
  readonly calladas: string[] = [];

  /**
   * **La puerta de lo que se nombra**: una frase que nombra el rombo, la
   * marca rosa o las luces del PAPI no suena si eso no se ve, y lo que nombra
   * se señala cuando empieza a sonar. Va aquí por lo mismo que `callaSalvo`:
   * son decenas de sitios que hablan, y una frase nueva no puede colarse por
   * el que se olvidó de mirar. Quien habla ya elige la que se puede decir;
   * esto es la red. Lo pone `Game`; ver `flight/lo-que-se-nombra.ts`.
   *
   * Se mira **cuando le toca**, no al pedirla: entre las dos puede pasar un
   * rato en la cola, y lo que cuenta es lo que se ve cuando suena. Y a veces
   * lo nombrado aparece con el mismo suceso que la pide: la raya de la altura
   * se pinta cuando la torre da la altura, y la instructora lo cuenta detrás.
   */
  loNombrado: LoNombrado | null = null;

  /**
   * Las que la puerta de lo nombrado no dejó sonar, en orden. Para los
   * bancos: si una sale aquí, quien la pidió no eligió bien.
   */
  readonly noSeVeia: string[] = [];

  /**
   * Las que se fueron de la vista esperando turno y se dijeron con su gemela
   * que no lo nombra, «la pedida → la dicha». Para los bancos. Ver `hablarYa`.
   */
  readonly dichasEnSuLugar: string[] = [];

  /** Si la puerta de lo nombrado la para, y entonces se apunta. */
  private noSeVe(clave: string | undefined): boolean {
    if (!this.loNombrado?.nombraLoQueNoSeVe(clave)) return false;
    if (import.meta.env.DEV) {
      // Y por qué, si quien mira lo sabe: sin eso, el banco solo podía adivinar.
      const porque = this.loNombrado.porQueNoSeVe?.(clave);
      this.noSeVeia.push(`${clave ?? ""}${porque ? ` (${porque})` : ""}`);
      if (this.noSeVeia.length > 5000) this.noSeVeia.shift();
    }
    return true;
  }

  /** Empieza a decirse —o se dice sin voz—: se señala lo que nombra. */
  private senalarLoNombrado(clave: string | undefined): void {
    this.loNombrado?.senalar(clave);
  }

  decir(
    texto: string,
    clave?: string,
    urgencia?: Urgencia,
    relleno?: Readonly<Record<string, string>>,
    alSonar?: AlSonar,
    /** Solo con su grabación: sin ella, se calla. Ver `decirGrabada`. */
    soloGrabada = false,
  ): void {
    if (this.callaSalvo && !this.callaSalvo(clave)) {
      if (import.meta.env.DEV) {
        this.calladas.push(clave ?? texto);
        if (this.calladas.length > 5000) this.calladas.shift();
      }
      /*
       * Y quien espera saber si sonó se entera de que no: se cae, con su
       * motivo. Hoy solo lo escucha la información de tráfico, que está en
       * la lista y no llega aquí; el día que otra lo escuche, sabrá por qué.
       */
      alSonar?.("se-cae", "sin-instructora");
      return;
    }
    this.decirLoPedido(texto, clave, urgencia, relleno, alSonar, soloGrabada);
  }

  /**
   * **Lo que se pide con el dedo**, que no pasa por `callaSalvo`.
   *
   * Tocar una pieza del cuadro, la tarjeta del avión o la pregunta de si se
   * vuela sin instructora es pedirle a ella que hable. Callar eso sería
   * romper un botón: el modo sin instructora es para que no corrija ni
   * aconseje sin que se lo pidan, no para que no conteste.
   */
  decirLoPedido(
    texto: string,
    clave?: string,
    urgencia?: Urgencia,
    relleno?: Readonly<Record<string, string>>,
    alSonar?: AlSonar,
    /** Solo con su grabación: sin ella, se calla. Ver `decirGrabada`. */
    soloGrabada = false,
  ): void {
    /*
     * **Y para los turnos, la frase y a quién va.** La torre habla con los
     * dos aviones de la frecuencia con las mismas frases, y la regla de no
     * repetirse miraba solo la frase: autorizado el otro, **tu** «cleared for
     * take-off» se descartaba por «repetida» aunque llevara otra matrícula.
     * Medido en La Palma con el historial de voces. Para buscar el audio y
     * para el historial la frase sigue siendo la misma; ver `turnoDe`.
     */
    const turno = turnoDe(clave, relleno);
    const alCaer = alSonar ? (porque: string) => alSonar("se-cae", porque) : undefined;
    const hablar = (listo: (noSono?: boolean) => void) =>
      this.hablarYa(texto, clave, urgencia, relleno, alSonar, listo, soloGrabada);
    /*
     * **Y si todavía no puede sonar como tiene que sonar, espera**: en la cola
     * de la boca, a la vista de quien pregunte qué espera, pero sin que le
     * toque hasta que esté lista o se le acabe el tope. Ver `estaLista`.
     */
    if (!this.estaLista(clave, relleno)) {
      this.boca.pedir(urgencia ?? "normal", hablar, turno, {
        lista: () => this.estaLista(clave, relleno),
        tope: ESPERA_A_SU_VOZ,
        alCaer,
      });
      return;
    }
    const suena = this.quienLaDice(clave ?? null, relleno);
    /*
     * Sin receta grabada, o con una pieza que el manifiesto promete y no está
     * cargada —media frase es peor que ninguna—, la dice el navegador entera,
     * **pidiendo la palabra**. Ver `porElSuplente`. Bajada y sin descodificar
     * sí está: se descodifica antes de sonar. Ver `hablarYa`.
     */
    if (!suena || !this.bajada(suena)) {
      // Lo que solo va con su grabación no pasa al navegador. Ver `decirGrabada`.
      if (soloGrabada) {
        alSonar?.("se-cae", "sin-grabar");
        return;
      }
      this.porElSuplente(texto, clave, urgencia, turno, relleno, alSonar);
      return;
    }
    /*
     * **Y lo grabado también pide la palabra.**
     *
     * Esto tocaba directamente y se saltaba la boca entera, así que en cuanto
     * el pack de voz está cargado —o sea, en el juego de verdad— no había ni
     * turno, ni silencio entre frases, ni regla de no repetirse: justo las tres
     * cosas que se oían mal. La boca no sabe de audio; recibe una función que
     * habla y avisa al terminar, y eso es lo que se le da aquí. Ver
     * `audio/boca.ts`.
     */
    this.boca.pedir(urgencia ?? "normal", hablar, turno, { alCaer });
  }

  /**
   * **Habla ahora, que ya le toca**, con lo que haya en este momento: su
   * grabación si está, la voz del navegador si no, y si no hay ninguna de las
   * dos, nada — avisando a la boca en el acto de que no sonó.
   *
   * Se mira aquí y no al pedir porque entre pedir y hablar puede pasar un
   * rato —el de esperar turno, o el de esperar a su grabación—, y lo que
   * cuenta es lo que hay cuando suena.
   */
  private hablarYa(
    texto: string,
    clave: string | undefined,
    urgencia: Urgencia | undefined,
    relleno: Readonly<Record<string, string>> | undefined,
    alSonar: AlSonar | undefined,
    listo: (noSono?: boolean) => void,
    soloGrabada = false,
    /** Si ya guardó su turno descodificando. Ver «lo bajado que no está descodificado». */
    yaDescodifico = false,
  ): (() => void) | void {
    /*
     * Con la radio en otra frecuencia, no llega: se guarda entera. Ver
     * `retenSi`. Y al pedirla otra vez no cuenta como ya dicha, que lo cortado
     * a medias la boca lo apunta como oído y la regla de no repetirse la tiraría.
     */
    const otraVez = (): void => {
      const turno = turnoDe(clave, relleno);
      if (turno) this.boca.olvidarQueSeDijo(turno);
      this.decir(texto, clave, urgencia, relleno, alSonar, soloGrabada);
    };
    if (this.retenSi?.(otraVez)) {
      listo(true);
      return;
    }
    /*
     * **Y si se fue de la vista esperando turno, se dice lo mismo sin
     * nombrarlo** (H29l). Quien la pidió eligió la que nombraba lo que se veía
     * entonces, y entre pedir y hablar puede pasar la frase de delante: en la
     * final de Los Rodeos con el JAZ 20, el consejo de bajar la nariz se pidió
     * con el PAPI a la vista —«consejo narizAbajo (alto, papi, final)»— y al
     * tocarle la puerta lo paró; se callaba entero y el consejo se quedaba en
     * la tarjeta. La acción sigue siendo verdad: la dice su gemela sin el
     * «hasta», la que quien la pidió habría elegido ahora. Ver `enSuLugar`.
     */
    const otra = this.loNombrado?.nombraLoQueNoSeVe(clave) ? this.loNombrado.enSuLugar?.(clave) : null;
    if (otra && otra.clave !== clave && !this.loNombrado?.nombraLoQueNoSeVe(otra.clave)) {
      if (import.meta.env.DEV) {
        this.dichasEnSuLugar.push(`${clave ?? ""} → ${otra.clave}`);
        if (this.dichasEnSuLugar.length > 5000) this.dichasEnSuLugar.shift();
      }
      return this.hablarYa(otra.texto, otra.clave, urgencia, undefined, alSonar, listo, soloGrabada);
    }
    // Lo que nombraba ya no se ve y no tiene gemela: se cae sin sonar. Ver `loNombrado`.
    if (this.noSeVe(clave)) {
      alSonar?.("se-cae", "no-se-ve");
      listo(true);
      return;
    }
    const suena = this.quienLaDice(clave ?? null, relleno);
    const cadena = suena ? this.cadenaDe(suena) : null;
    /*
     * **Y lo bajado que no está descodificado se descodifica ahora, con el
     * turno guardado**: la boca la tiene por hablando, sin que suene nada,
     * los milisegundos que tarda —de cuatro a seis de mediana, setenta y dos
     * el peor, medido en el banco del cruce—, y luego suena como si nada.
     *
     * Lo normal es que no haga falta: `estaLista` las manda descodificar al
     * pedirla, y lo que espera turno llega con ellas hechas. Hace falta
     * cuando le toca en el acto, al soltar lo descodificado por el tope
     * (`TOPE_DESCODIFICADO`) y cuando la que suena no es la pedida: la gemela
     * de lo que se fue de la vista se elige ahora —ver `loNombrado`—. Sin
     * esto pasaba a la voz del navegador, que en Brave para Linux es muda: en
     * el banco de relevos, «frenar» de llegada a La Palma, dicha con la
     * gemela `tutor.slow`, no sonó en dos rondas de dos.
     *
     * Volver a la cola a esperar no vale: ahí se pierde el sitio, se cuenta
     * la caducidad y pasa otra delante. Y la espera tiene salida: si no
     * acaba en `TOPE_AL_DESCODIFICAR`, sigue con lo que haya.
     */
    if (suena && !cadena && !yaDescodifico) {
      const descodifica = this.descodificarLoBajado(suena);
      if (descodifica) {
        this.suplente.callar();
        this.callarLoGrabado();
        let esperando = true;
        let luego: (() => void) | void;
        const cortarLaEspera = (): void => {
          if (!esperando) return;
          esperando = false;
          clearTimeout(tope);
          if (this.loQueSuena === otraVez) this.loQueSuena = null;
          // Le tocó y se cortó: como lo cortado a media frase. Ver `callarLoGrabado`.
          if (!this.guardando) alSonar?.("cortada");
          listo();
        };
        const seguir = (): void => {
          if (!esperando) return;
          esperando = false;
          clearTimeout(tope);
          if (this.cortar === cortarLaEspera) this.cortar = null;
          if (this.loQueSuena === otraVez) this.loQueSuena = null;
          this.sonando = false;
          luego = this.hablarYa(texto, clave, urgencia, relleno, alSonar, listo, soloGrabada, true);
        };
        const tope = setTimeout(seguir, TOPE_AL_DESCODIFICAR);
        // Callarla mientras descodifica es como callarla sonando, y cambiar de radio la guarda entera.
        this.sonando = true;
        this.cortar = cortarLaEspera;
        this.loQueSuena = otraVez;
        void descodifica.then(seguir);
        return () => {
          if (esperando) this.callarLoGrabado();
          else luego?.();
        };
      }
    }
    /*
     * **Y lo que solo va con su grabación, sin ella se calla**: esperó a saber
     * si la tenía y no la tiene, o se le acabó el tope esperándola. Suelta la
     * plaza en el acto, como lo que no sonó. Ver `decirGrabada`.
     */
    if (soloGrabada && !(suena && cadena)) {
      alSonar?.("se-cae", "sin-grabar");
      listo(true);
      return;
    }
    this.ultima = clave ?? texto;
    this.apuntar(suena && cadena ? suena.piezas : null);
    if (suena && cadena) {
      this.suplente.callar();
      this.callarLoGrabado();
      this.vocesUsadas.add(suena.voz);
      this.sonando = true;
      this.loQueSuena = otraVez;
      this.cortar = this.altavoz.encadenarVoz(
        cadena,
        () => {
          this.sonando = false;
          this.cortar = null;
          if (this.loQueSuena === otraVez) this.loQueSuena = null;
          if (!this.guardando) alSonar?.(this.cortando ? "cortada" : "acaba");
          listo();
        },
        this.porRadio,
        this.porAltavoz,
      );
      if (this.cortar) {
        this.senalarLoNombrado(clave);
        alSonar?.("empieza");
        /*
         * **Y se le dice a la boca cómo callarnos.**
         *
         * Cada boca se calla a sí misma antes de empezar, y con cuatro en el
         * juego eso no basta: la que corta se calla a sí misma —que no
         * estaba diciendo nada— y la anterior sigue sonando. Ver `Hablar`.
         */
        return () => this.callarLoGrabado();
      }
    }
    /*
     * **Sin grabación —o sin audio para tocarla—: habla el suplente del
     * navegador, y la plaza se suelta cuando termina él, no antes.**
     *
     * Se soltaba en el acto, con este motivo escrito: «si no, la boca se
     * queda esperando a una frase que nunca sonó». El motivo vale cuando
     * de verdad no suena nada y es falso cuando sí suena: el suplente se pone
     * a hablar **fuera del turno**, y lo siguiente le entra por encima.
     *
     * Y eso es lo que se oía, porque las frases que no están grabadas son
     * las de inglés: «la voz inglesa corta la española, eso lo hace
     * siempre».
     *
     *     Otro avión: «Echo Charlie Sierra November November, viendo en
     *                  col…»
     *     Torre:      «Echo Charlie Sierra November November… cleared to
     *                  land»
     *
     * Así que se espera a que calle. No sabe avisar —la interfaz de un
     * instructor no tiene aviso de fin— pero sí sabe decir si está
     * hablando, así que se le pregunta. Con un tope: una voz del sistema
     * que se queda colgada no puede dejar mudo el resto del vuelo.
     */
    /*
     * **Y si el suplente no puede hablar, la plaza se suelta ya**, y en el
     * acto: la boca lo entiende como lo que es, una frase que no sonó, y no
     * deja silencio detrás ni la cuenta como oída. Ver `noHablo` en `boca.ts`.
     *
     * Esperar dos segundos a que arranque un sintetizador que no existe es
     * bloquear la boca por nada. Medido en el barrido después de quitar un
     * `BOCA.callar()` que lo estaba tapando por accidente: la torre pasó a
     * decir **una frase** en un vuelo entero en cuatro escenarios. Lo que
     * suena, suena; lo que no, no estorba.
     */
    if (!this.suplente.disponible) {
      this.sonando = false;
      this.senalarLoNombrado(clave);
      alSonar?.("no-suena");
      listo(true);
      return;
    }
    this.callarLoGrabado();
    this.sonando = true;
    this.vocesUsadas.add("navegador");
    this.suplente.decir(texto, clave, urgencia);
    this.senalarLoNombrado(clave);
    alSonar?.("empieza");
    // La misma espera en dos tiempos que el resto. Ver `porElSuplente`.
    this.esperarAlSuplente(() => {
      alSonar?.("acaba");
      listo();
    });
    // Y al suplente se le calla igual, que también es una voz.
    return () => {
      if (this.esperando !== null) clearTimeout(this.esperando);
      this.esperando = null;
      this.suplente.callar();
      alSonar?.("cortada");
    };
  }

  /**
   * Que hable el navegador **con turno**, como cualquier otra voz.
   *
   * ## El fallo que esto arregla, que duró tres arreglos
   *
   * Había tres caminos por los que la voz del navegador podía hablar: sin
   * receta grabada, con una pieza del pack que falta, y con el contexto de
   * audio dormido. El tercero pedía la palabra; **los otros dos hablaban al
   * instante, sin pedirla**, así que se le echaban encima a lo que estuviera
   * sonando. Y las piezas que faltan son justo las letras del indicativo, o
   * sea las de inglés.
   *
   * Contado jugando, tres veces y la última con razón y sin paciencia:
   *
   * > «Bienvenidos a Lanzarote, esa tierra negra que ven… Charlie, bravo,
   * > zulú.» · «La voz inglesa corta la española, eso lo hace siempre.» · «El
   * > que habla en inglés habla dos veces, es como si saliera inglés, español,
   * > inglés, con el charlie, papa, hotel interrumpiéndose.»
   *
   * Esa última descripción es exacta y es la que lo localizó: no era una voz
   * cortando a otra, eran **dos frases sonando a la vez** y sus trozos
   * alternándose.
   *
   * ## Y por qué no se arregla con dos canales de audio
   *
   * Se propuso, y la respuesta es que no: **una radio es un solo canal**. Si
   * dos hablan a la vez en una frecuencia real no se oyen los dos, se pisan.
   * Que aquí hable uno cada vez no es una limitación técnica: es la lección.
   *
   * ## La espera en dos tiempos
   *
   * Una voz del sistema tarda en arrancar —pide la lista de voces, elige y
   * enciende el sintetizador— así que primero se espera a que **empiece** y
   * solo después a que calle. Preguntar a los ciento veinte milisegundos si
   * está hablando devuelve «no» casi siempre, y con eso el turno se soltaba
   * antes de que sonara una sílaba.
   */
  private porElSuplente(
    texto: string,
    clave: string | undefined,
    urgencia: Urgencia | undefined,
    /** Con qué se piden los turnos: la frase y a quién va. Ver `turnoDe`. */
    turno: string | undefined = clave,
    relleno?: Readonly<Record<string, string>>,
    alSonar?: AlSonar,
  ): void {
    /*
     * **Y un suplente que no puede hablar no pide turno.**
     *
     * Pedir la palabra para no decir nada es lo peor de los dos mundos: la
     * frase no suena **y** bloquea la boca mientras se espera a que arranque
     * un sintetizador que no existe. Dos segundos por frase —lo que aguanta
     * `TARDA_EN_ARRANCAR`— y con tres plazas de cola y cuatro segundos de
     * caducidad, lo que viene detrás se cae.
     *
     * Medido en el barrido, que es donde saltó: en un vuelo entero de Cuatro
     * Vientos la torre **dijo una sola frase**, `clearedLand`, y ni el
     * «esperá» ni el «podés entrar» llegaron a sonar. Trece de diecisiete
     * escenarios igual.
     *
     * Y no es cosa del banco. En el banco no hay voces porque el navegador va
     * sin pantalla, pero en una tablet paraguaya sin el paquete de voz en
     * castellano pasa exactamente lo mismo, y ahí se lleva por delante media
     * lección. Lo que suena, suena; lo que no, no estorba.
     */
    if (!this.suplente.disponible) {
      // Lo que nombra algo que no se ve, ni sin voz. Ver `loNombrado`.
      if (this.noSeVe(clave)) {
        alSonar?.("se-cae", "no-se-ve");
        return;
      }
      /*
       * Y se apunta con las mismas reglas que si sonara: sin esto, el
       * historial contaba repeticiones que con voz nunca habrían pasado. Ver
       * `anotarSinVoz` en `audio/boca.ts`.
       */
      if (!this.boca.anotarSinVoz(urgencia ?? "normal", turno)) {
        alSonar?.("se-cae", "repetida");
        return;
      }
      this.ultima = clave ?? texto;
      this.apuntar();
      this.senalarLoNombrado(clave);
      alSonar?.("no-suena");
      return;
    }
    this.boca.pedir(
      urgencia ?? "normal",
      (listo) => this.hablarYa(texto, clave, urgencia, relleno, alSonar, listo),
      turno,
      { alCaer: alSonar ? (porque) => alSonar("se-cae", porque) : undefined },
    );
  }

  /** Espera a que el suplente empiece y después a que calle. Ver arriba. */
  private esperarAlSuplente(listo: () => void): void {
    let paraEmpezar = Math.ceil(TARDA_EN_ARRANCAR / MIRAR_SI_CALLO);
    let quedan = Math.ceil(HASTA_QUE_CALLE / MIRAR_SI_CALLO);
    let empezo = false;
    const mirar = (): void => {
      if (!empezo) {
        if (this.suplente.hablando) empezo = true;
        else if (paraEmpezar-- > 0) {
          this.esperando = setTimeout(mirar, MIRAR_SI_CALLO);
          return;
        }
      }
      if (empezo && this.suplente.hablando && quedan-- > 0) {
        this.esperando = setTimeout(mirar, MIRAR_SI_CALLO);
        return;
      }
      this.esperando = null;
      this.sonando = false;
      listo();
    };
    this.esperando = setTimeout(mirar, MIRAR_SI_CALLO);
  }

  /** El reloj que espera a que calle el suplente, si hay uno en marcha. */
  private esperando: ReturnType<typeof setTimeout> | null = null;

  callar(): void {
    if (this.esperando !== null) clearTimeout(this.esperando);
    this.esperando = null;
    this.callarLoGrabado();
    this.suplente.callar();
  }

  /** Apunta lo último en el historial, sin dejarlo crecer sin fin. */
  private apuntar(piezas: readonly string[] | null = null): void {
    if (!import.meta.env.DEV) return;
    this.historial.push(this.ultima);
    this.piezasDelHistorial.push(piezas);
    if (this.piezasDelHistorial.length > 5000) this.piezasDelHistorial.shift();
    /*
     * **Y el tope da para un vuelo entero, que es lo que se mide.**
     *
     * Estaba en cuatrocientas y un vuelo pasa de dos mil quinientas frases, así
     * que lo que se decía en el despegue **se caía por el otro extremo** antes
     * de que nadie lo mirara. El banco daba «no canta V1» con aviones que sí la
     * cantan, y se fue media tarde persiguiendo un fallo que no existía: la
     * regla de medir se estaba comiendo la prueba.
     */
    if (this.historial.length > 5000) this.historial.shift();
  }

  private callarLoGrabado(): void {
    const cortar = this.cortar;
    this.cortar = null;
    this.sonando = false;
    // Lo que acaba porque se le calla, acaba cortado: ver `AlSonar`.
    this.cortando = true;
    try {
      cortar?.();
    } finally {
      this.cortando = false;
    }
  }

  /** Si lo que acaba ahora acaba porque se le calla. Ver `callarLoGrabado`. */
  private cortando = false;

  /** Lo último que se pidió decir. Sirve para no repetirse. */
  get loUltimo(): string {
    return this.ultima;
  }

  /**
   * **Y todo lo que se le fue pidiendo**, para los bancos de pruebas.
   *
   * Preguntar «lo último» fotograma a fotograma no sirve para saber si algo se
   * dijo: los bancos corren el reloj a doce, así que una carrera de despegue
   * entera cabe en dos o tres fotogramas y entre V1 y Vr no hay ninguno. El
   * banco daba «no canta V1» con aviones que sí la cantan, y daba cosas
   * distintas en cada tirada según dónde cayera el muestreo.
   *
   * Es una lista y no un contador porque lo que se comprueba es **qué** se
   * dijo y en qué orden. Con tope, que un vuelo son cientos de frases y esto
   * vive en memoria mientras dure la partida.
   */
  readonly historial: string[] = [];

  /**
   * **Y con qué piezas se dijo cada una**, a la par del historial: `null` si
   * no sonó grabada.
   *
   * Hace falta para las frases que son una receta de huecos —la bienvenida
   * con el plan de la comandante—: su clave no es el nombre de ninguna
   * pieza, y lo que llena los huecos lo decide el juego al pedirla. Sin esto,
   * el banco buscaba piezas que empezaran por la clave y daba por mudas
   * frases que sí sonaban. Ver `verificar-voces-de-verdad.mjs`.
   */
  readonly piezasDelHistorial: (readonly string[] | null)[] = [];

  /**
   * **Y lo de fondo, detrás de lo que el vuelo necesita ya.**
   *
   * El fondo son dos mil piezas de seis en seis, y con una conexión lenta
   * —1,6 Mbps medidos— se comían la red justo al empezar el primer vuelo:
   * con el modo inicio, el modelo del avión, que son 650 kB, tardaba catorce
   * segundos en llegar en vez de tres o cuatro, y la tarjeta de Jazlyn salía
   * doce segundos después del clic. Lo que se dice ya no espera a esto —se
   * pide aparte, ver `estaLista`—; lo que espera es el resto, que es para
   * después y para cuando no haya red.
   *
   * De fábrica no espera a nada: el hangar no tiene vuelo que proteger, y
   * las pruebas tampoco. El juego le pone el modelo del avión.
   */
  fondoDespuesDe(antes: Promise<unknown>): void {
    this.antesDelFondo = antes.then(
      () => {},
      () => {},
    );
  }

  /**
   * Baja el pack y lo deja listo. Se llama después del primer gesto.
   *
   * Devuelve cuántas piezas quedaron cargadas, que es cero cuando no hay pack
   * —que es el caso hoy y hasta que existan las grabaciones—. **No lanza
   * nunca**: quedarse sin grabaciones es el estado normal de este juego desde
   * el primer día, y el vuelo tiene que seguir igual.
   */
  async cargar(
    /**
     * Qué voces se bajan. **Las cuatro**, y no solo el instructor.
     *
     * Se bajaba una y el juego tiene cuatro encargos distintos —ver
     * `docs/voces/LEEME.md`—: el instructor que habla al chico, los cantos de
     * cabina en inglés aeronáutico, la torre y el otro avión de la radio. De
     * las ciento veintiuna frases que hay que grabar, **treinta y tres no eran
     * del instructor**, así que se habrían grabado, horneado y publicado para
     * no sonar nunca. Un pack que se baja a medias no avisa: cada frase que
     * falta cae al navegador una por una y parece que el sistema va lento.
     */
    voces: readonly string[] = [
      "instructor",
      "cabina",
      "torre",
      // Y la torre de Canarias, que es otra persona y otras palabras: en las
      // islas no se vosea. Sus claves son `torre.canario.*` y por eso no se
      // pisan con las de arriba. Ver `i18n/habla.ts`.
      "torre-canarias",
      "otro",
      // Y la megafonía de cabina, que solo suena en los aviones con pasaje.
      // Ver `audio/megafonia.ts`.
      "comandante",
      // Y la tripulación de cabina, con el habla de cada sitio como la torre:
      // `tripulacion.canario.*` no se pisa con la de casa.
      "tripulacion",
      "tripulacion-canarias",
      // Ara, que aprende a volar con Jazlyn en el modo inicio. Ver
      // `flight/inicio.ts`.
      "ara",
      // Y la persona de tierra, por el interfono al salir empujado, con el habla
      // de cada sitio: `tierra.canario.*` no se pisa con la de casa. Ver
      // `hablaLaTierra` en `game.ts`.
      "tierra",
      "tierra-canarias",
    ],
    base = BASE,
    puede: (mime: string) => string = miraSiPuede,
    /**
     * **Si se baja todo de fondo**, o solo los manifiestos. Sin el fondo, cada
     * pieza se trae cuando una frase la pide —ver `estaLista`—, que es lo que
     * quiere el hangar: tres o cuatro explicaciones no justifican bajar y
     * descodificar quinientas tomas que el vuelo va a bajar después igual.
     * Ver `audio/voz-del-hangar.ts`.
     */
    conFondo = true,
    /**
     * Las voces que se descodifican al bajar. Ver `SIEMPRE_DESCODIFICADAS`;
     * las pruebas de turnos piden la suya para partir de piezas ya
     * descodificadas, que es como está una pieza después de su primera frase.
     */
    descodificarYa: ReadonlySet<string> = SIEMPRE_DESCODIFICADAS,
  ): Promise<number> {
    const b = this.banco;
    // Una vez: el primer gesto y el arranque con gesto ya hecho llaman los dos.
    if (b.estado === "manifiestos" || b.estado === "bajando" || b.estado === "listo")
      return bajadas(b).length;
    const formato = elegirFormato(puede);
    if (!formato) {
      b.estado = "sin-pack";
      return 0;
    }
    b.estado = "manifiestos";
    b.formato = formato;
    b.base = base;
    /*
     * **Primero todos los manifiestos, y apuntados en cuanto llegan.**
     *
     * Se bajaba voz a voz —manifiesto y todas sus piezas, y luego la
     * siguiente—, y el manifiesto se apuntaba al final, con este motivo:
     * «puesto antes, las primeras frases del vuelo se resolverían como
     * grabado con el pack a medio bajar y se caerían una a una al suplente».
     * Era verdad entonces, y el precio era el crosscheck de Jazlyn: la
     * comandante es la sexta voz, y hasta que bajaban las cinco de delante
     * —quinientas piezas de la instructora la primera— su frase del puesto no
     * tenía grabación y se le pasaba a la voz del navegador, muda en Brave
     * para Linux. Ahora lo que no está bajado espera —ver `estaLista`— y pide
     * sus piezas por delante, así que conviene saber cuanto antes qué hay.
     */
    const manifiestos = await Promise.all(
      voces.map(async (voz) => {
        try {
          // El manifiesto siempre de la red. Ver `traer`.
          const crudo = await traer(`${base}/${voz}/manifiesto.json`, false);
          if (!crudo) return null;
          return leerManifiesto(JSON.parse(new TextDecoder().decode(crudo)));
        } catch {
          // Una voz que no está no puede llevarse por delante a las otras.
          return null;
        }
      }),
    );
    for (const m of manifiestos) if (m) b.manifiestos.push(m);
    b.estado = "bajando";
    if (!conFondo) return bajadas(b).length;
    await this.antesDelFondo;
    /*
     * **Y las piezas, de fondo y de seis en seis**, en el orden de las voces.
     * Lo que se necesita ya no espera a este turno: se pide aparte, por
     * `estaLista`. Ver `DE_FONDO`.
     */
    const todas: [Manifiesto, string][] = [];
    for (const m of b.manifiestos) for (const p of loQueHaceFalta(m)) todas.push([m, p]);
    let siguiente = 0;
    const deFondo = async (): Promise<void> => {
      while (siguiente < todas.length) {
        const [m, p] = todas[siguiente++]!;
        // Bajada y sin descodificar, salvo lo de la máquina. Ver `BancoDeVoces.comprimidas`.
        await this.traerPieza(m, p, descodificarYa.has(m.voz));
      }
    };
    await Promise.all(Array.from({ length: DE_FONDO }, deFondo));
    b.estado = "listo";
    return bajadas(b).length;
  }

  /**
   * **Trae una pieza**, una sola vez aunque la pidan dos: la que baja de fondo
   * y la que pide una frase que la necesita ya comparten la misma petición.
   *
   * Con `descodificar` en falso —lo que baja de fondo— se queda bajada y sin
   * descodificar; la frase que la pida después la descodifica de lo guardado,
   * sin volver a la red. Ver `BancoDeVoces.comprimidas`.
   */
  private traerPieza(manifiesto: Manifiesto, pieza: string, descodificar = true): Promise<void> {
    const b = this.banco;
    // Con la voz delante: cuatro packs distintos pueden traer una pieza que
    // se llame igual —«uno», «pista»— y la de la torre no es la del
    // instructor.
    const cual = `${manifiesto.voz}/${pieza}`;
    if (b.piezas.has(cual) || !b.formato) return Promise.resolve();
    if (!descodificar && b.comprimidas.has(cual)) return Promise.resolve();
    const ya = b.pidiendo.get(cual);
    // Lo que baja de fondo no se descodifica: quien la pide ya, detrás.
    if (ya) return descodificar ? ya.then(() => this.traerPieza(manifiesto, pieza)) : ya;
    const formato = b.formato;
    const base = b.base ?? BASE;
    const trae = (async () => {
      const guardada = b.comprimidas.get(cual);
      if (guardada) {
        /*
         * De la copia bajada, que se queda: el altavoz descodifica una copia
         * suya (`decodeAudioData` se queda con lo que se le da). Lo que no se
         * deja descodificar falta de verdad, como antes. Ver `estaLista`.
         */
        const buffer = await this.altavoz.decodificar(guardada);
        if (buffer) guardarDescodificada(b, cual, buffer);
        return;
      }
      /*
       * **Con lo que dura en la dirección**, que hace de huella.
       *
       * Los ficheros del pack no llevan huella en el nombre, y la caché los
       * sirve por nombre: una frase regrabada con el mismo nombre —pasó con
       * la de la reserva, que dejó de decir «buscá» y pasó a decir «seguí la
       * flecha»— se seguía oyendo vieja para siempre en toda tablet que ya
       * la tuviera, con el manifiesto nuevo al lado. Una toma nueva casi
       * nunca dura lo mismo que la vieja, y la duración viene en el
       * manifiesto, que se pide siempre de la red.
       */
      /*
       * Y con la huella de la toma si la trae, que la duración sola no
       * basta: sale redondeada a la trama del Opus y dos tomas distintas
       * pueden medir lo mismo. Ver `Pieza.h`.
       */
      const { ms = 0, h } = manifiesto.piezas[pieza] ?? {};
      const bytes = await traer(
        `${ficheroDe(pieza, formato, manifiesto.voz, base)}?ms=${ms}${h ? `&h=${h}` : ""}`,
      );
      if (!bytes) return;
      // Salvo lo de la máquina, la copia bajada se queda siempre. Ver `BancoDeVoces.comprimidas`.
      if (!SIEMPRE_DESCODIFICADAS.has(manifiesto.voz)) b.comprimidas.set(cual, bytes);
      if (!descodificar) return;
      const buffer = await this.altavoz.decodificar(bytes);
      if (buffer) guardarDescodificada(b, cual, buffer);
    })()
      .catch(() => undefined)
      .finally(() => b.pidiendo.delete(cual));
    b.pidiendo.set(cual, trae);
    return trae;
  }
}

/** Qué dice el navegador que puede tocar. */
/**
 * **El manifiesto de una voz**, sin bajar sus piezas: lo que hace falta para
 * saber qué tiene grabado. Con la misma red y el mismo respaldo que el pack.
 * Lo pregunta el arranque antes de que exista el juego, para decidir si el
 * modo inicio ya tiene voz. Ver `main.ts` e `inicioGrabado`.
 */
export async function manifiestoDe(voz: string, base = BASE): Promise<Manifiesto | null> {
  if (!elegirFormato(miraSiPuede)) return null;
  try {
    const crudo = await traer(`${base}/${voz}/manifiesto.json`, false);
    return crudo ? leerManifiesto(JSON.parse(new TextDecoder().decode(crudo))) : null;
  } catch {
    return null;
  }
}

function miraSiPuede(mime: string): string {
  try {
    return document.createElement("audio").canPlayType(mime) ?? "";
  } catch {
    return "";
  }
}

/**
 * Trae un fichero, de la caché si está y de la red si no.
 *
 * La Cache API es la que hace que las veinte tablets de un aula bajen el pack
 * **una vez**: la primera sesión lo trae de la red y lo guarda, y todas las
 * demás lo sacan de ahí sin tocar la red. Va en su propia caché y no en la del
 * juego a propósito — el pack no entra en la precarga del service worker, que
 * es lo que hace que la primera carga del juego siga siendo pequeña.
 */
async function traer(
  ruta: string,
  /**
   * Si se puede servir de la caché.
   *
   * El **manifiesto no**, y es la diferencia entre un pack que se puede
   * rehornear y uno que no. Los ficheros del pack no llevan huella en el
   * nombre, así que una segunda tanda de grabaciones se guarda con los mismos
   * nombres que la primera: con el manifiesto cacheado, el juego seguiría
   * viendo el de la primera y no se enteraría de que hay versión nueva
   * **nunca**. Pidiéndolo siempre de la red se descubre el cambio; si no hay
   * red, se cae a lo guardado, que es mejor que quedarse mudo.
   */
  deLaCache = true,
): Promise<ArrayBuffer | null> {
  try {
    const almacen = await globalThis.caches?.open(CACHE);
    const guardado = deLaCache ? await almacen?.match(ruta) : undefined;
    if (guardado) return await guardado.arrayBuffer();
    const respuesta = await fetch(ruta).catch(() => null);
    if (!respuesta?.ok) {
      // Sin red: lo guardado, si hay algo. Ver `deLaCache`.
      const respaldo = deLaCache
        ? null
        : await globalThis.caches?.open(RESPALDO);
      const viejo = await respaldo?.match(ruta);
      return viejo ? await viejo.arrayBuffer() : null;
    }
    /*
     * Se guarda un clon y se devuelve el original: un `Response` se lee una
     * sola vez, y guardar el que ya se leyó guarda un cuerpo vacío.
     *
     * **Y lo que no se sirve de la caché tampoco se guarda en ella.** Guardar
     * el manifiesto lo dejaría ahí para la próxima —no para servirlo, porque
     * se pide siempre, pero sí para el respaldo sin red—; el problema es que
     * entonces `deLaCache = false` no significaría nada en el siguiente
     * arranque, porque el respaldo se lee antes que la red cuando la red
     * falla. Se guarda aparte, con otra clave, para no confundir las dos
     * cosas. Ver `RESPALDO`.
     */
    if (deLaCache) await almacen?.put(ruta, respuesta.clone());
    else {
      const respaldo = await globalThis.caches?.open(RESPALDO);
      await respaldo?.put(ruta, respuesta.clone());
    }
    return await respuesta.arrayBuffer();
  } catch {
    return null;
  }
}

/**
 * Con qué pide turno una frase: la frase y, si lleva matrícula, a quién va.
 *
 * La boca no deja repetir la misma frase en veinticinco segundos, y eso está
 * bien para «más despacio»; para la torre no, porque le dice lo mismo a cada
 * avión de la frecuencia y cada vez es otra orden. Con la matrícula en la
 * cuenta, «cleared for take-off» al otro avión y a vos son dos frases.
 */
export function turnoDe(
  clave: string | undefined,
  relleno?: Readonly<Record<string, string>>,
): string | undefined {
  if (!clave || !relleno) return clave;
  const quien = Object.values(relleno).join("-");
  return quien ? `${clave}@${quien}` : clave;
}
