/**
 * **La conversación de una escena del modo inicio**: quién dice qué, en qué
 * orden y cuándo acabó cada frase.
 *
 * Vivía dentro de `Inicio`, la escena del despegue, y salió de ahí cuando
 * llegó la segunda —aterrizar, ver `inicio-aterrizar.ts`—: las dos hablan
 * igual, con las mismas reglas, y dos copias de una cola de frases son dos
 * sitios donde un día se corta a alguien y en el otro no. Las reglas son las
 * de la cabecera de `inicio.ts`:
 *
 * - **Un suceso, una voz**: una frase detrás de otra, nunca dos a la vez, con
 *   un silencio corto entre las dos. Ver `ENTRE_FRASES`.
 * - **Lo que ya no es verdad se calla**: si quien juega hace lo que se le
 *   pedía, lo que quedaba por decir sobra. Ver `callar`.
 * - **Sin voz, el rato de leerla**: la boca avisa cuánto más hay que esperar
 *   antes de la siguiente, y sin grabación ni voz del navegador es lo que se
 *   tarda en leer el subtítulo.
 * - **Y la escena no se cuelga** por una frase que nunca avisa: a su tope, se
 *   sigue. Ver `TOPE_DE_UNA_FRASE`.
 *
 * No sabe nada de pasos ni de gestos: solo de frases y de la hora de la
 * escena, que se la da quien la lleva.
 */

/**
 * Quién habla en una escena del modo inicio: Jazlyn, Ara y, en la tercera
 * —de pasaje, ver `inicio-pasaje.ts`—, la tripulación de cabina por la
 * megafonía, con la voz que ya tiene en los vuelos con pasaje.
 */
export type Quien = "mama" | "ara" | "tripulacion";

/** Una frase de la escena: quién la dice y su clave del diccionario. */
export interface Linea {
  readonly quien: Quien;
  readonly clave: string;
  /**
   * **Si se dice por la megafonía**: la comandante desde la cabina de mando,
   * o la tripulación, por el altavoz del techo. En las dos primeras escenas
   * Jazlyn va sentada al lado de Ara y no la lleva; en la de pasaje, sí.
   */
  readonly megafonia?: boolean;
  /**
   * **El texto ya montado**, si no es el del diccionario tal cual: lo que se
   * ve por la ventanilla, que lleva delante el lado y el saludo. Ver
   * `loQueSeDice` en `audio/ventanilla.ts`.
   */
  readonly texto?: string;
  /** Y las piezas de su receta en el pack. Ver `recetaDe`. */
  readonly relleno?: Readonly<Record<string, string>>;
  /**
   * **El dibujo que la acompaña**, si lo tiene: la clave de lo que sale en la
   * ventanita de cristal mientras suena. Lo decide la escena; ver
   * `ui/dibujos-del-pasaje.ts`.
   */
  readonly dibujo?: string;
  /**
   * **El respaldo que toca Ara mientras se dice**, contando las filas hasta la
   * salida: 1 es el de la fila de delante. Lo pinta el juego encima del
   * respaldo de verdad. Ver `flight/contar-las-filas.ts`.
   */
  readonly fila?: number;
}

/**
 * Por dónde habla la escena. `alAcabar` recibe cuántos segundos más hay que
 * esperar antes de la frase siguiente: cero si sonó, y el rato de leerla si no
 * sonó —sin voz, el subtítulo es lo que queda—. Y `cortada`, si la calló
 * alguien que no es la escena: no debería pasar nunca, y por eso se apunta.
 * Ver `registro`.
 */
export interface VozDelInicio {
  /**
   * `alEmpezar`, si la voz lo sabe, en cuanto la frase empieza a sonar de
   * verdad: con su voz, no esperando a que baje ni leyéndose. Ver
   * `Conversacion.suenaDeVerdad`.
   */
  decir(
    linea: Linea,
    alAcabar: (esperaMas: number, cortada?: boolean) => void,
    alEmpezar?: () => void,
  ): void;
  callar(): void;
}

/**
 * **Cómo acabó una frase**: sonó entera; no podía sonar —sin grabación ni voz
 * del navegador, y entonces se esperó el rato de leerla—; la cortaron; o no
 * avisó a tiempo y la escena siguió sin ella. Ver `TOPE_DE_UNA_FRASE`.
 */
export type ComoAcabo = "sono" | "muda" | "cortada" | "tope";

/** Lo que la escena apunta de cada frase: cuándo empezó, cuándo acabó y si se cortó. */
export interface FraseDicha {
  readonly clave: string;
  /** Segundos de escena. */
  readonly desde: number;
  /** Y cuándo acabó, o `null` si todavía suena. */
  hasta: number | null;
  /**
   * Si no acabó: la calló la escena —se hizo antes lo que se pedía— o alguien
   * de fuera, que es lo que no puede pasar.
   */
  cortada: boolean;
  /**
   * **Y cómo acabó**, o `null` si todavía suena. Una que se dejó por el tope
   * puede avisar después de que sonó: entonces pasa a `sono`, que es lo que
   * de verdad pasó. Lo mira quien espera a que algo se haya oído —la
   * tripulación no entra en pista hasta oír «sentados para el despegue»—.
   */
  como: ComoAcabo | null;
}

/** Lo que se calla entre una frase y la siguiente, s: dos frases no son una. */
export const ENTRE_FRASES = 0.35;

/**
 * **Y lo más que se espera a que una frase avise de que acabó**, s. Una frase
 * espera su grabación hasta veinticinco segundos —ver `ESPERA_A_SU_VOZ`— y se
 * lee en seis como mucho; si pasado esto no ha avisado, es que la boca la tiró
 * sin decirlo —un reinicio la vacía— y la escena no se puede quedar colgada
 * esperándola.
 *
 * **Con el reloj de la voz, no con el del vuelo**: una grabación dura lo que
 * dura en el reloj de pared. Medido con el del vuelo, con el reloj del juego
 * acelerado doce veces —el de los bancos—, a los tres segundos de pared se
 * daba por perdida una frase que estaba sonando, y la siguiente se ponía a la
 * cola detrás de ella hasta caducar. Ver `pared` en el constructor.
 */
export const TOPE_DE_UNA_FRASE = 35;

export class Conversacion {
  /** Las frases que esperan, la que suena y cuándo puede sonar la siguiente. */
  private cola: Linea[] = [];
  private sonando: number | null = null;
  private puedeHablarEn = 0;
  private cuantas = 0;
  private dicha: Linea | null = null;
  /** Lo dicho, con su hora. Ver `registro`. */
  private readonly dichas: FraseDicha[] = [];
  private dichaAhora: FraseDicha | null = null;
  /** Cuándo empezó la que suena, en el reloj de la voz. Ver `TOPE_DE_UNA_FRASE`. */
  private sonandoDesdeEnPared = 0;
  /**
   * **Hasta cuándo se está leyendo la última**, s de escena, si no pudo
   * sonar: sin voz, el subtítulo es la frase, y mientras se lee cuenta como
   * dicha. Ver `suena`.
   */
  private leyendoHasta = 0;
  /** Cuál de las pedidas empezó a sonar de verdad. Ver `suenaDeVerdad`. */
  private empezo = 0;
  /** Si la última que empezó se cortó a medias. Ver `ultimaCortada`. */
  private cortadaLaUltima = false;
  /** Lo que se dice al compás de quien juega, si lo hay. Ver `alCompas`. */
  private compas: {
    readonly cuales: (l: Linea) => boolean;
    readonly paciencia: number;
    sueltas: number;
    esperaDesde: number | null;
  } | null = null;

  constructor(
    private readonly voz: VozDelInicio,
    /** La hora de la escena, s: la lleva quien la lleva. */
    private readonly reloj: () => number,
    /**
     * **Y el reloj de la voz**, s: el de pared mientras se juega. Es el mismo
     * que el de la escena salvo con el reloj del juego acelerado, que no
     * acelera lo que se oye. Sin decir, el de la escena.
     */
    private readonly pared: () => number = reloj,
  ) {}

  /** Se pone a la cola; con `cortar`, lo que quedaba por decir se calla antes. */
  decir(lineas: readonly Linea[], cortar = false): void {
    if (cortar) this.callar();
    this.cola.push(...lineas);
  }

  /**
   * **Un rato sin decir nada**, s de escena: lo siguiente espera, aunque ya
   * esté en la cola. Mientras tanto no está callada, que es lo que hace que
   * nadie más pida turno. Lo usa la escena de pasaje para que un cambio de
   * plano caiga en el silencio y no a media frase: ver `CORTE_DE_PLANO` en
   * `inicio-pasaje.ts`.
   */
  esperar(segundos: number): void {
    this.puedeHablarEn = Math.max(this.puedeHablarEn, this.reloj() + segundos);
  }

  /** Lo que quedaba por decir ya no es verdad: fuera. */
  callar(): void {
    this.cola = [];
    this.compas = null;
    this.leyendoHasta = 0;
    if (this.sonando !== null) {
      this.sonando = null;
      this.acabarLaDicha("cortada");
      this.voz.callar();
    }
    this.puedeHablarEn = this.reloj() + ENTRE_FRASES;
  }

  /** Un paso: si se puede, suena la siguiente. */
  atender(): void {
    const ahora = this.reloj();
    if (this.sonando !== null && this.pared() - this.sonandoDesdeEnPared > TOPE_DE_UNA_FRASE) {
      this.sonando = null;
      this.acabarLaDicha("tope");
      this.puedeHablarEn = ahora;
    }
    if (this.sonando !== null || ahora < this.puedeHablarEn) return;
    const siguiente = this.cola[0];
    if (!siguiente || this.esperaAlCompas(siguiente, ahora)) return;
    const linea = this.cola.shift();
    if (!linea) return;
    const id = ++this.cuantas;
    this.sonando = id;
    this.sonandoDesdeEnPared = this.pared();
    this.dicha = linea;
    const dicha: FraseDicha = { clave: linea.clave, desde: ahora, hasta: null, cortada: false, como: null };
    this.dichaAhora = dicha;
    this.cortadaLaUltima = false;
    this.dichas.push(dicha);
    if (this.dichas.length > 200) this.dichas.shift();
    this.voz.decir(
      linea,
      (esperaMas, cortada = false) => {
        const como: ComoAcabo = cortada ? "cortada" : esperaMas > 0 ? "muda" : "sono";
        /*
         * **Y si avisa tarde, se apunta igual**: la escena ya siguió sin ella,
         * pero lo que de verdad pasó es que sonó, y hay quien lo espera.
         */
        if (this.sonando !== id) {
          if (dicha.como === "tope") dicha.como = como;
          return;
        }
        this.sonando = null;
        this.acabarLaDicha(como);
        this.puedeHablarEn = this.reloj() + ENTRE_FRASES + Math.max(0, esperaMas);
        this.leyendoHasta = como === "muda" ? this.reloj() + Math.max(0, esperaMas) : 0;
      },
      () => {
        if (this.sonando === id) this.empezo = id;
      },
    );
  }

  /**
   * **Lo que se dice al compás de quien juega** (#81): las frases de la cola que
   * cumplan `cuales` esperan cada una un toque —ver `unToque`— antes de sonar,
   * `paciencia` segundos de escena como mucho desde que podrían. Si el toque no
   * llega, se sigue sin él, y lo que queda ya no espera a nadie: quien no toca
   * oye lo de siempre, y quien deja de tocar no deja la escena colgada.
   * Mientras espera no está callada, así que nadie más pide turno en ese hueco:
   * un suceso, una voz. Se acaba sola cuando no quedan en la cola frases así.
   * Volver a llamarla sin haberse acabado no cambia nada.
   */
  alCompas(cuales: (l: Linea) => boolean, paciencia: number): void {
    if (this.compas) return;
    this.compas = { cuales, paciencia, sueltas: 0, esperaDesde: null };
  }

  /**
   * **Un toque, una frase**: la siguiente de las que van al compás suena en
   * cuanto le llegue el turno, sin esperar más, y ninguna pisa a la anterior.
   * Se guarda un toque como mucho: el que llega mientras suena otra, o mientras
   * habla quien pide contar, es el de la siguiente. Los de más no cuentan, que
   * diez toques seguidos con la tripulación hablando no son diez filas: cada
   * toque tiene que oírse con su número, si no, contar no enseña nada (el
   * banco de la H231 tocó las nueve mientras la tripulación todavía pedía
   * contarlas). Devuelve si el toque soltó alguna.
   */
  unToque(): boolean {
    const c = this.compas;
    if (!c || c.sueltas >= Math.min(1, this.cola.filter(c.cuales).length)) return false;
    c.sueltas++;
    return true;
  }

  /** Las frases de la cola que cumplen `cuales`, en su orden, sin la que suena. */
  enCola(cuales: (l: Linea) => boolean): readonly Linea[] {
    return this.cola.filter(cuales);
  }

  /** Si la siguiente espera su toque: ver `alCompas`. */
  private esperaAlCompas(siguiente: Linea, ahora: number): boolean {
    const c = this.compas;
    if (!c) return false;
    if (!c.cuales(siguiente)) {
      // Lo de delante no va al compás —la frase que lo pide, o la del final—, y pasa.
      if (!this.cola.some(c.cuales)) this.compas = null;
      return false;
    }
    if (c.sueltas > 0) {
      c.sueltas--;
      c.esperaDesde = null;
      return false;
    }
    c.esperaDesde ??= ahora;
    if (ahora - c.esperaDesde < c.paciencia) return true;
    // Nadie tocó en todo el rato: se sigue sin esperar a nadie.
    this.compas = null;
    return false;
  }

  private acabarLaDicha(como: ComoAcabo): void {
    const d = this.dichaAhora;
    this.dichaAhora = null;
    if (!d) return;
    this.cortadaLaUltima = como === "cortada";
    d.hasta = this.reloj();
    d.cortada = como === "cortada";
    d.como = como;
  }

  /**
   * **Si esa frase ya se oyó entera**, o se esperó el rato de leerla porque
   * no podía sonar: lo que de verdad ha pasado, no lo que se pidió. Una que la
   * escena dejó por el tope no cuenta hasta que avise.
   */
  oida(clave: string): boolean {
    return this.dichas.some((d) => d.clave === clave && (d.como === "sono" || d.como === "muda"));
  }

  /** Y oída entera de `desde` en adelante, s de escena: la de esta vez, no la de antes. */
  oidaDesde(clave: string, desde: number): boolean {
    return this.dichas.some((d) => d.clave === clave && d.desde >= desde && (d.como === "sono" || d.como === "muda"));
  }

  /**
   * **Ni suena ni espera nada, ni se está leyendo**, aunque todavía no se
   * pueda hablar: el silencio de un corte de cámara es silencio. Ver
   * `esperar`.
   */
  get vacia(): boolean {
    return this.sonando === null && this.cola.length === 0 && this.reloj() >= this.leyendoHasta;
  }

  /** Nadie habla ni espera turno: lo dicho, dicho está. */
  get callada(): boolean {
    return this.sonando === null && this.cola.length === 0 && this.reloj() >= this.puedeHablarEn;
  }

  /** La última frase pedida: el subtítulo. */
  get ultima(): Linea | null {
    return this.dicha;
  }

  /**
   * **Si la última se cortó a medias**: un cuento que se deja al salir de la pantalla
   * del asiento. Lo que se calla no se puede quedar escrito como si se hubiera dicho.
   * Ver `MotorDelPasaje.loDichoSeBorra`.
   */
  get ultimaCortada(): boolean {
    return this.cortadaLaUltima;
  }

  /**
   * **La que está sonando de verdad**, con su voz: ni esperando a que baje su
   * grabación, ni leyéndose porque no pudo sonar. Lo mira lo que solo puede
   * acompañar a una voz que se oye: la foto de una historia. Ver
   * `mirarLaVentanita` en `inicio-pasaje.ts`.
   */
  get suenaDeVerdad(): Linea | null {
    return this.sonando !== null && this.empezo === this.sonando ? this.dicha : null;
  }

  /**
   * **La que está sonando ahora**, o `null` en un silencio: lo que mira quien
   * tiene que saber si habla la megafonía. Ver `megafoniaSuena` en
   * `inicio-pasaje.ts`.
   */
  get suena(): Linea | null {
    /*
     * Y la que no pudo sonar, mientras se lee: para quien juega sin voz —el
     * Brave de Linux, una frase todavía sin grabar— el anuncio es el
     * subtítulo, y lo que se calla o se pausa por la megafonía se tiene que
     * callar igual.
     */
    return this.sonando !== null || this.reloj() < this.leyendoHasta ? this.dicha : null;
  }

  /**
   * **Se quitan de la cola las que ya no vienen a cuento**, sin tocar la que
   * suena: lo que un juego quería decir y se cerró antes de que le llegara el
   * turno. Callar cortaría la que suena, y eso no lo hace nadie de fuera.
   * Devuelve cuántas se quitaron.
   */
  quitar(cuales: (l: Linea) => boolean): number {
    const antes = this.cola.length;
    this.cola = this.cola.filter((l) => !cuales(l));
    return antes - this.cola.length;
  }

  /**
   * **Se aparta lo que queda de la cola desde la primera que cumpla**, sin
   * tocar la que suena ni lo de delante: lo que se deja a medias para algo
   * que no puede esperar, y que quien lo apartó vuelve a pedir después, en
   * su orden. Callar lo perdería; quitar, sin la primera, partiría una
   * pregunta de su respuesta. Devuelve lo apartado.
   */
  apartarDesde(primera: (l: Linea) => boolean): Linea[] {
    const i = this.cola.findIndex(primera);
    return i < 0 ? [] : this.cola.splice(i);
  }

  /**
   * **Lo que se ha dicho, en orden y con su hora de escena**: cuándo empezó
   * cada frase, cuándo acabó y si se cortó. Es con lo que se comprueba desde
   * fuera que una frase no pisa a la anterior y que nadie le corta una frase a
   * la escena. Ver `scripts/verificar-inicio.mjs`.
   */
  get registro(): readonly Readonly<FraseDicha>[] {
    return this.dichas.map((d) => ({ ...d }));
  }

  /**
   * **La boca se vació por su cuenta** —un reinicio la deja de cero— y lo que
   * estaba esperando turno ya no va a avisar: se vuelve a pedir, y lo demás
   * detrás, como estaba.
   */
  retomar(): void {
    if (this.sonando !== null && this.dicha) {
      this.cola.unshift(this.dicha);
      this.acabarLaDicha("cortada");
    }
    this.sonando = null;
    this.puedeHablarEn = this.reloj();
  }
}
