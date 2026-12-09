/**
 * *Don't sink* y *glideslope*: **los modos 3 y 5 del avisador de terreno**.
 *
 * El avisador de un avión de transporte tiene siete modos, y el juego cantaba
 * los que miran cómo se baja y qué hay debajo —*sink rate*, *terrain*, *pull
 * up*, *too low*—. Le faltaban dos de los que más se oyen en una cabina de
 * verdad:
 *
 * - **El 3, *don't sink***: el avión pierde altura justo después de despegar,
 *   o de irse al aire desde abajo. Enseña algo que importa más que el aviso:
 *   **después de despegar no se baja**.
 * - **El 5, *glideslope***: en una final con ILS, el avión va por debajo de
 *   la senda. Suave, a media voz, si va algo bajo; fuerte y repetido si va
 *   muy bajo y cerca del suelo.
 *
 * ## De dónde salen los números
 *
 * De la caja que lleva cada avión, y no de una cuenta del juego. Los dos modos
 * son iguales en toda la casa Honeywell (*EGPWS Line Maintenance Manual*,
 * 060-4199-180, rev. G, 2010, hoja 11), y lo que dice cada uno está en su
 * guía del piloto (*MK V and MK VII EGPWS Pilot's Guide*, 060-4241-000, rev.
 * D, 2000, pp. 13-19). Lo que esa guía da solo en gráfica —la recta del modo
 * 3, el borde de abajo del modo 5— lo da en números la *Product Specification*
 * del MK VI y MK VIII (965-1180-601, 2004), tal como la transcribe la
 * emulación del MK VIII de FlightGear (`mk_viii.cxx`), y cuadra con las
 * gráficas. Qué avión lleva cada caja lo dice su ficha: ver
 * `modosDelAvisador` en `flight/aircraft.ts`.
 *
 * ## Lo que se simplifica
 *
 * - **La fase de despegue** se acaba como en la caja: cuando su suelo de
 *   franqueamiento —el 75 % de lo que marca el radioaltímetro, medio en
 *   quince segundos, y que no baja— pasa del techo del modo 4A. La media de
 *   quince segundos es aquí un filtro de primer orden con la mitad de esa
 *   constante, que se retrasa lo mismo.
 * - **El botón que cancela la senda** (*G/S CANCEL*) no lo tiene el juego: el
 *   modo 5 no se puede callar a mano.
 * - **La altitud barométrica** es la del modelo de vuelo, sin error de
 *   altímetro: la pérdida de altura se mide con ella, como la caja.
 *
 * Este módulo no habla ni dibuja: dice qué modo canta y cuándo. Quién lo
 * dice y qué explica la instructora lo decide `Game`, con la escalera.
 */

import { SE_QUITA } from "./avisos-de-actitud";

/** Un pie, m. */
const PIE = 0.3048;

/**
 * **El modo 3 de una caja**: entre qué alturas de radioaltímetro avisa, qué
 * le suma a la pérdida por encima de setecientos pies y dónde se acaba la
 * fase de despegue. La recta de la pérdida es la misma en todas; ver
 * `perdidaQueAvisa`.
 */
export interface Modo3 {
  /** Por debajo de esto no avisa, ft de radioaltímetro. */
  readonly desdePies: number;
  /** Ni por encima de esto, ft. */
  readonly hastaPies: number;
  /** Lo que se suma a la pérdida que avisa por encima de setecientos pies, ft. */
  readonly masPorEncimaDe700: number;
  /**
   * **El techo del modo 4A**, que es donde la caja da el despegue por
   * acabado: tantos pies por debajo de tal velocidad, y subiendo en recta
   * hasta tantos a tal otra.
   */
  readonly techoDelDespegue: {
    readonly lentoKt: number;
    readonly lentoPies: number;
    readonly rapidoKt: number;
    readonly rapidoPies: number;
  };
}

/**
 * **La caja de un avión de transporte**, el MK V de Honeywell (o el MK VII):
 * «intended for Air Transport type aircraft» (LMM 060-4199-180, hoja 11).
 *
 * - **De 30 a 1.500 ft**: la gráfica del modo 3 llega a 1.500 ft y nada por
 *   encima (guía 060-4241-000, p. 14), y abajo la especificación lo empieza a
 *   30.
 * - **El despegue se acaba en el techo del 4A**: «the alert threshold is
 *   ramped between 500 feet at 190 knots to 1000 feet at 250 knots» (p. 15).
 */
export const MODO_3_DEL_MK_V: Modo3 = {
  desdePies: 30,
  hastaPies: 1500,
  masPorEncimaDe700: 0,
  techoDelDespegue: { lentoKt: 190, lentoPies: 500, rapidoKt: 250, rapidoPies: 1000 },
};

/**
 * **La de un turbohélice de cercanías**, el MK VI: «intended for Business
 * and General Aviation and Regional Turboprop type aircraft» (LMM, hoja 11).
 * Sus tipos de avión 0 a 4 avisan de 50 a 925 ft, con cinco pies más de
 * pérdida por encima de 700, y el techo del 4A va de 500 ft a 178 kt a 750 a
 * 200 (la especificación 965-1180-601, por la emulación). Cuál de los tipos
 * lleva un Twin Otter no se ha leído: entre 50 y 925 ft avisan igual todos.
 */
export const MODO_3_DEL_MK_VI: Modo3 = {
  desdePies: 50,
  hastaPies: 925,
  masPorEncimaDe700: 5,
  techoDelDespegue: { lentoKt: 178, lentoPies: 500, rapidoKt: 200, rapidoPies: 750 },
};

/**
 * **Lo que lleva de los dos modos el avisador de un avión**, con su fuente en
 * la ficha. `null` y `false` donde no lo lleva **o no se sabe cómo avisa**:
 * un aviso suena como en su tipo, o no se pone.
 */
export interface ModosDelAvisador {
  readonly modo3: Modo3 | null;
  /**
   * El modo 5 no cambia de una caja a otra: 1,3 puntos y 2 puntos, 1.000 y
   * 300 ft, en el MK V y en el MK VIII (guía, p. 19; la especificación, por
   * la emulación).
   */
  readonly modo5: boolean;
}

// ── El modo 3 ────────────────────────────────────────────────────────────

/**
 * **Cuánta pérdida de altura avisa** a esta altura de radioaltímetro, ft: la
 * recta de la gráfica de la guía, de unos cinco pies abajo a 143 a 1.500 ft
 * (060-4241-000, p. 14), que la especificación escribe 5,4 + 0,092 × altura.
 * Con `sesgo`, lo que hace falta perder de más para repetirlo: un 20 % de la
 * altura cada vez.
 */
export function perdidaQueAvisa(m: Modo3, alturaPies: number, sesgo = 0): number {
  const h = Math.max(0, alturaPies);
  return 5.4 + 0.092 * h + (h > 700 ? m.masPorEncimaDe700 : 0) + h * sesgo;
}

/** El techo del modo 4A a esta velocidad, ft. Ver `Modo3.techoDelDespegue`. */
export function techoDelDespegue(m: Modo3, indicadaKt: number): number {
  const t = m.techoDelDespegue;
  if (indicadaKt <= t.lentoKt) return t.lentoPies;
  if (indicadaKt >= t.rapidoKt) return t.rapidoPies;
  return t.lentoPies + ((indicadaKt - t.lentoKt) / (t.rapidoKt - t.lentoKt)) * (t.rapidoPies - t.lentoPies);
}

/**
 * **Por debajo de cuánto se mira una frustrada**, ft: «a go-around from below
 * 245 feet above ground level» (LMM, hoja 11). La caja entra en su fase de
 * despegue al pasar por debajo en configuración de aterrizar, y si el avión
 * se va al aire desde ahí, el modo 3 ya está mirando.
 */
export const FRUSTRADA_DESDE_PIES = 245;

/** Lo que mira la caja en cada paso. */
export interface Lectura {
  readonly enTierra: boolean;
  /** Lo que marca el radioaltímetro, m: las ruedas sobre el suelo. */
  readonly radioAltura: number;
  /** La altitud, m: la de la caja es barométrica. */
  readonly altitud: number;
  /** El ritmo vertical, m/s, positivo subiendo. */
  readonly vertical: number;
  /** La indicada, kt. */
  readonly indicadaKt: number;
  /** Si el tren está abajo. */
  readonly trenAbajo: boolean;
  /** Si los flaps están en los de aterrizar. */
  readonly flapsDeAterrizar: boolean;
  /**
   * **Lo que va por debajo de la senda del ILS**, en puntos de su escala
   * (positivo, por debajo: lo que la aguja pide subir), o `null` sin una
   * senda que valga: sin ILS en esa pista, sin señal o con la bandera.
   */
  readonly puntosBajoLaSenda: number | null;
  /** Y lo que va fuera del localizador, en puntos, sin signo; `null` sin él. */
  readonly puntosDelLocalizador: number | null;
  /** El paso, s. */
  readonly dt: number;
  /** El reloj del juego, s: el fuerte del modo 5 se repite con el de la caja. */
  readonly reloj: number;
}

/** Lo que canta la caja en este paso, o nada. */
export type CantoDeLosModos = "don't sink" | "glideslope" | "glideslope, glideslope" | null;

/**
 * **Cada cuánto repite la caja el fuerte del modo 5**, s: «a louder
 * "GLIDESLOPE, GLIDESLOPE" message is enunciated every 3 seconds continuing
 * until the "hard" envelope is exited» (guía, p. 19). No es un recordatorio
 * del juego: es la cadencia de la caja.
 */
export const REPITE_EL_FUERTE = 3;

/**
 * **Por debajo de cuánto, en pies por minuto bajando, el techo del suave
 * es el de siempre.** «For descent rates above 500 FPM, the upper limit is
 * set to the normal 1000 feet AGL. For descent rates lower than 500 FPM, the
 * upper limit is desensitized (reduced) to a minimum of 500 feet» (p. 19).
 */
const BAJANDO_DE_VERDAD_FPM = 500;

/**
 * **Si el avión está en el sobre suave del modo 5**: 1,3 puntos o más por
 * debajo de la senda, por debajo de 1.000 ft —500 si casi no baja—, y por
 * debajo de 150 ft cada vez más puntos, hasta los 30 ft (guía, p. 19; la
 * especificación da el borde: altura > 243 − 71,43 × puntos).
 *
 * `sesgo` sube los puntos un 20 % de 1,3 cada vez: es cómo repite.
 */
export function enElSuave(alturaPies: number, puntos: number, verticalFpm: number, sesgo = 0): boolean {
  if (alturaPies <= 30) return false;
  const p = puntos - 1.3 * sesgo;
  if (p <= 1.3) return false;
  if (alturaPies < 150) return alturaPies > 243 - 71.43 * p;
  const techo =
    verticalFpm >= 0 ? 500 : verticalFpm < -BAJANDO_DE_VERDAD_FPM ? 1000 : 500 - verticalFpm;
  return alturaPies < techo;
}

/**
 * **Si está en el fuerte**: dos puntos o más por debajo de 300 ft, y por
 * debajo de 150 cada vez más (borde: altura > 293 − 71,43 × puntos).
 */
export function enElFuerte(alturaPies: number, puntos: number): boolean {
  if (alturaPies <= 30 || alturaPies >= 300 || puntos <= 2) return false;
  if (alturaPies < 150) return alturaPies > 293 - 71.43 * puntos;
  return true;
}

/**
 * **Cuánto tarda la media del radioaltímetro**, s: la de quince segundos de
 * la caja, como filtro de primer orden con la mitad, que se retrasa lo mismo.
 */
const MEDIA_DEL_RADIO = 7.5;

/** Subiendo de verdad, m/s: con eso se calla el modo 3 (cien pies por minuto). */
const SUBIENDO = 100 * PIE / 60;

/**
 * **La caja, con su memoria**: si está en la fase de despegue, desde dónde
 * empezó a bajar, y qué avisos tiene puestos.
 */
export class ModosTresYCinco {
  /** En la fase de despegue: en el suelo y hasta que se gana altura. */
  private despegue = true;
  /** La media del radioaltímetro, ft. */
  private mediaDelRadio = 0;
  /** El suelo de franqueamiento, ft: el 75 % de esa media, que no baja. */
  private suelo = 0;
  /** La altitud donde empezó a bajar, m, o `null` subiendo. */
  private empezoABajar: number | null = null;
  /** Si *don't sink* está puesto, y con cuánto de más se repite. */
  private noTeHundas: { sesgo: number } | null = null;
  /** Si el suave del modo 5 está puesto, y con qué sesgo. */
  private suave: { sesgo: number } | null = null;
  /** Si el fuerte está puesto, y cuándo sonó la última vez, s. */
  private fuerte: { desde: number } | null = null;
  /**
   * **Si todavía no ha mirado nada desde que se puso el avión.** La caja de
   * verdad está en su fase de despegue si se enciende en el suelo y en la de
   * aproximación si no; un avión que el juego pone en el aire, en la final,
   * no acaba de despegar.
   */
  private primerPaso = true;

  constructor(private readonly modos: ModosDelAvisador) {}

  /** Si *don't sink* está avisando ahora: lo que el juego ya no dice por su cuenta. */
  get noTeHundasPuesto(): boolean {
    return this.noTeHundas !== null;
  }

  /** Si el modo 5 está avisando ahora, suave o fuerte. */
  get sendaPuesta(): boolean {
    return this.suave !== null || this.fuerte !== null;
  }

  /** Si la caja se cree en la fase de despegue: la del modo 3 y la del 4C. */
  get enLaFaseDeDespegue(): boolean {
    return this.despegue;
  }

  /**
   * **El suelo mínimo de la fase de despegue**, ft: el 75 % del radioaltímetro
   * medio, que no baja. Es el que mira el 4C, que es de la misma caja: ver
   * `flight/modo-4.ts`.
   */
  get sueloDelDespegue(): number {
    return this.suelo;
  }

  /** Vuelo nuevo, o avión puesto en otro sitio. */
  reiniciar(): void {
    this.primerPaso = true;
    this.despegue = true;
    this.mediaDelRadio = 0;
    this.suelo = 0;
    this.empezoABajar = null;
    this.noTeHundas = null;
    this.suave = null;
    this.fuerte = null;
  }

  /** Lo que canta en este paso. Manda el 3 sobre el 5, como en la caja (guía, p. 39). */
  paso(l: Lectura): CantoDeLosModos {
    if (this.primerPaso) {
      this.primerPaso = false;
      this.despegue = l.enTierra;
    }
    const tres = this.modos.modo3 ? this.pasoDelTres(this.modos.modo3, l) : null;
    const cinco = this.modos.modo5 ? this.pasoDelCinco(l) : null;
    return tres ?? cinco;
  }

  private pasoDelTres(m: Modo3, l: Lectura): CantoDeLosModos {
    const h = l.radioAltura / PIE;
    if (l.enTierra) {
      this.despegue = true;
      this.mediaDelRadio = 0;
      this.suelo = 0;
      this.empezoABajar = null;
      this.noTeHundas = null;
      return null;
    }
    const aterrizando = l.trenAbajo && l.flapsDeAterrizar;
    // Una frustrada desde abajo: la caja vuelve a su fase de despegue.
    if (!this.despegue && h < FRUSTRADA_DESDE_PIES && aterrizando) {
      this.despegue = true;
      this.mediaDelRadio = h;
      this.suelo = 0;
      this.empezoABajar = null;
    }
    if (this.despegue) {
      this.mediaDelRadio += (h - this.mediaDelRadio) * Math.min(1, l.dt / MEDIA_DEL_RADIO);
      this.suelo = Math.max(this.suelo, 0.75 * this.mediaDelRadio);
      if (this.suelo > techoDelDespegue(m, l.indicadaKt)) {
        this.despegue = false;
        this.empezoABajar = null;
        this.noTeHundas = null;
      }
    }
    if (!this.despegue) return null;
    /*
     * **Desde dónde se baja**: la altitud donde empezó a bajar, y se olvida al
     * volver a subir por encima de ella o al pasar del techo del modo. Es lo
     * que mira la especificación, y por eso una subida corta no borra lo que
     * se ha perdido.
     */
    if (this.empezoABajar !== null && (l.altitud > this.empezoABajar || h > m.hastaPies)) {
      this.empezoABajar = null;
      this.noTeHundas = null;
    }
    if (this.empezoABajar === null) {
      if (l.vertical < 0) this.empezoABajar = l.altitud;
      return null;
    }
    // «Upon establishing a positive rate of climb ... the aural alert will cease» (p. 14).
    if (l.vertical > SUBIENDO || aterrizando) {
      this.noTeHundas = null;
      return null;
    }
    if (l.vertical >= 0) return null;
    const perdida = (this.empezoABajar - l.altitud) / PIE;
    if (this.noTeHundas) {
      /*
       * «The aural message is only enunciated twice unless altitude loss
       * continues» (p. 14): se repite cada vez que la pérdida crece un 20 % de
       * la altura, y no por debajo de 30 ft.
       */
      if (h <= 30) return null;
      const sesgo = this.sesgoDelTres(m, h, perdida, this.noTeHundas.sesgo);
      if (sesgo <= this.noTeHundas.sesgo) return null;
      this.noTeHundas.sesgo = sesgo;
      return "don't sink";
    }
    if (h <= m.desdePies || h >= m.hastaPies || perdida <= perdidaQueAvisa(m, h)) return null;
    this.noTeHundas = { sesgo: this.sesgoDelTres(m, h, perdida, 0.2) };
    return "don't sink";
  }

  private sesgoDelTres(m: Modo3, h: number, perdida: number, desde: number): number {
    let s = Math.max(0, desde);
    while (perdida > perdidaQueAvisa(m, h, s) && s < 1) s += 0.2;
    return s;
  }

  private pasoDelCinco(l: Lectura): CantoDeLosModos {
    const h = l.radioAltura / PIE;
    const fpm = (l.vertical / PIE) * 60;
    /*
     * **Solo en una final con ILS, por delante**: con su senda válida, con el
     * localizador a menos de dos puntos —o ya por debajo de 500 ft— y con el
     * tren abajo; y en la fase de despegue, con los flaps de aterrizar. Es lo
     * que pide la caja (guía, p. 18; la especificación, por la emulación). El
     * rumbo inverso no llega aquí: la senda se lee solo por delante.
     */
    const vale =
      !l.enTierra &&
      l.puntosBajoLaSenda !== null &&
      (l.puntosDelLocalizador === null || h < 500 || l.puntosDelLocalizador < 2) &&
      l.trenAbajo &&
      (!this.despegue || l.flapsDeAterrizar);
    if (!vale) {
      this.suave = null;
      this.fuerte = null;
      return null;
    }
    const p = l.puntosBajoLaSenda ?? 0;
    // El fuerte manda sobre el suave, y suena cada tres segundos mientras dura.
    if (enElFuerte(h, this.fuerte ? p / SE_QUITA : p)) {
      if (!this.fuerte || l.reloj - this.fuerte.desde >= REPITE_EL_FUERTE) {
        this.fuerte = { desde: l.reloj };
        // Y el suave queda puesto con lo que ya va de bajo: al salir del fuerte no se repite.
        this.suave = { sesgo: this.sesgoDelCinco(h, p, fpm, this.suave?.sesgo ?? 0.2) };
        return "glideslope, glideslope";
      }
      return null;
    }
    this.fuerte = null;
    /*
     * **El suave se quita un poco más adentro de donde se puso**, como los
     * avisos de actitud (`SE_QUITA`): con el mismo borde para ponerse y
     * quitarse, una aguja que tiembla en 1,3 puntos lo pondría a cada momento.
     * La caja deja la luz puesta «until a glideslope deviation less than 1.3
     * dots is achieved» (p. 19); el margen es del juego.
     */
    if (!enElSuave(h, this.suave ? p / SE_QUITA : p, fpm)) {
      this.suave = null;
      return null;
    }
    if (!this.suave) {
      this.suave = { sesgo: this.sesgoDelCinco(h, p, fpm, 0.2) };
      return "glideslope";
    }
    // «20% increases in the glideslope deviation cause additional "GLIDESLOPE" messages» (p. 19).
    const sesgo = this.sesgoDelCinco(h, p, fpm, this.suave.sesgo);
    if (sesgo <= this.suave.sesgo) return null;
    this.suave.sesgo = sesgo;
    return "glideslope";
  }

  private sesgoDelCinco(h: number, p: number, fpm: number, desde: number): number {
    let s = Math.max(0, desde);
    while (enElSuave(h, p, fpm, s) && s < 1) s += 0.2;
    return s;
  }
}
