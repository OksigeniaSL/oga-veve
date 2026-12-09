/**
 * # El amerizaje, como procedimiento (#90)
 *
 * Un avión de tierra que tiene que posarse en el agua no se estrella: se
 * prepara y se posa, con unas reglas que no son las de una pista. Lo que se
 * enseña sale de cuatro sitios, y nada más:
 *
 * - **Boeing, 737 Flight Crew Training Manual**, «Ditching», p. 8.5 (2008) y
 *   p. 8.14 (737 NG, 2021): chalecos puestos y «do not inflate life vests until
 *   after exiting the airplane»; en la final, a VREF y «200 to 300 fpm rate of
 *   descent», con el morro de 10° a 12°; y en el de 2008, «parallel to the
 *   waves or swells, if possible».
 * - **Cessna 172R Information Manual**, sección 3, «Ditching», pp. 3-5 y 3-6:
 *   «300 FT/MIN DESCENT», «Light Winds, Heavy Swells — PARALLEL TO SWELLS»,
 *   «Touchdown — LEVEL ATTITUDE» y «Life Vests and Raft — INFLATE WHEN CLEAR OF
 *   AIRPLANE».
 * - **FAA, AIM 6-3-3**, «Ditching Procedures»: «AVOID THE FACE OF A SWELL»;
 *   contra una mar de fondo fuerte la deceleración puede romper el avión, y se
 *   acepta más viento de costado por no tocar contra ella.
 * - **NTSB, AAR-10/03**, el US Airways 1549 en el Hudson: tocó con 0,4° de
 *   alabeo y salieron los 155. Bajaba a 12,5 ft/s, más de tres veces lo que
 *   suponía la certificación (3,5), y eso se cuenta como lo que dañó el fuselaje.
 *
 * **Lo que el juego no sabe hacer, y no se finge**: el modelo de vuelo no
 * tiene física del agua —un avión de tierra no flota en él (ADR 0032)—. Así
 * que el ejercicio mira cómo se llega y **se cierra al tocar**, con la nota de
 * cómo se tocó: las alas, lo que se bajaba y el rumbo respecto de las olas. El
 * avión se queda donde tocó, como con un percance, pero no es uno.
 *
 * **El oleaje**: el mar del juego no dibuja olas con dirección. Las del
 * ejercicio vienen de donde sopla el viento del día, que es la mar de viento
 * (el AIM: «the secondary swell system is often from the same direction as the
 * wind»); sin viento, del norte. Es una simplificación y se dice como tal: en
 * el mar de verdad la mar de fondo puede venir de otro lado que el viento, y
 * entonces cuenta ella.
 *
 * Ver el ADR 0014, enmienda H237.
 */

import type { Ejercicio } from "./ejercicios";

/** Pies por minuto en un metro por segundo. */
const FPM = 196.850394;

/**
 * **Lo más que se baja al tocar**, ft/min: trescientos. Es lo que piden el
 * FCTM del 737 en la final (de 200 a 300) y el manual del 172 (300). El Hudson
 * tocó a unos 750, y el NTSB lo cuenta como lo que dañó el fuselaje.
 */
export const BAJAR_COMO_MUCHO = 300;

/**
 * **Lo más que se lleva de ala caída al tocar**, grados. **Sin fuente**: los
 * manuales piden alas niveladas («LEVEL ATTITUDE», 172R) y no dan una cifra.
 * Cinco es la tolerancia de la nota; el Hudson tocó con 0,4.
 */
export const ALAS_NIVELADAS = 5;

/**
 * **Lo más que se va cruzado a las olas y sigue siendo «a lo largo»**, grados.
 * **Sin fuente**: el AIM pide paralelo y, con dos mares iguales, acepta un
 * rumbo a 45° de los dos. Treinta es la tolerancia de la nota, por debajo de eso.
 */
export const A_LO_LARGO = 30;

/** Por debajo de este viento no hay mar de viento que mirar, m/s. */
const SIN_VIENTO = 1.5;

/**
 * **A qué altura sobre el agua empieza el ejercicio**, m: unos seiscientos
 * cincuenta pies. **Sin fuente**: lo que dejan las tres primeras explicaciones
 * y el viraje, y bajar de ahí a trescientos pies por minuto ya son más de dos
 * minutos. Más arriba, la bajada no cabe en el ejercicio.
 */
export const ALTO_SOBRE_EL_AGUA = 200;

/**
 * **Desde qué altura sobre el agua se dice lo de la final**, m: unos
 * cuatrocientos pies. **Sin fuente**: es lo que tarda en bajarse, a trescientos
 * pies por minuto, lo que dura la frase y algo más.
 */
export const ALTO_DE_LA_FINAL = 120;

/** Lo que se espera entre una explicación y la siguiente, s: lo que dura cada una. */
export const ENTRE_FRASES = 10;

/**
 * **De dónde vienen las olas del ejercicio**, rad, 0 al norte y creciendo al
 * este: de donde sopla el viento del día y, sin viento, del norte. Ver la
 * cabecera.
 */
export function oleajeDelDia(vientoDe: number | null, vientoMs: number): number {
  if (vientoDe === null || vientoMs < SIN_VIENTO) return 0;
  return normal((vientoDe * Math.PI) / 180);
}

/**
 * **Lo que el juego explica detrás de un aviso y en el amerizaje es al revés**:
 * subir, porque el suelo está cerca, y sacar el tren. El avión no sabe que se
 * va al agua. Ver `cantar` en `game.ts`.
 */
export function contradiceAlAmerizaje(clave: string): boolean {
  return /^vuelo\.(?:terreno|tooLow|bocinaDelTren|sacaElTren)/.test(clave);
}

/** Un ángulo entre 0 y 2π. */
function normal(a: number): number {
  const v = a % (2 * Math.PI);
  return v < 0 ? v + 2 * Math.PI : v;
}

/**
 * **Lo cruzado que va un rumbo respecto de las olas**, grados: 0 a lo largo
 * de ellas, 90 de frente contra su cara (o de espaldas, que es lo mismo para
 * el golpe: la línea de las crestas es la que importa).
 */
export function cruceConLasOlas(rumbo: number, oleajeDesde: number): number {
  // El ángulo entre el rumbo y la línea por la que corren, plegado a 0..90.
  let d = normal(rumbo - oleajeDesde) % Math.PI;
  if (d > Math.PI / 2) d = Math.PI - d;
  // Ir hacia donde vienen, o con ellas, da 0 aquí: es cruzarlas. A lo largo, 90.
  return 90 - (d * 180) / Math.PI;
}

/**
 * **Los dos rumbos a lo largo de las olas**, rad: de través a por donde
 * vienen. Con las olas del viento, los dos llevan el viento de costado; el AIM
 * pide de los dos el que más lo tenga de cara, y aquí dan igual.
 */
export function rumbosALoLargo(oleajeDesde: number): readonly [number, number] {
  return [normal(oleajeDesde + Math.PI / 2), normal(oleajeDesde - Math.PI / 2)];
}

/** Hacia qué lado se vira para ir a lo largo de las olas por el camino corto. */
export function haciaDondeVirar(rumbo: number, oleajeDesde: number): "izquierda" | "derecha" | null {
  if (cruceConLasOlas(rumbo, oleajeDesde) <= A_LO_LARGO) return null;
  const [a, b] = rumbosALoLargo(oleajeDesde);
  const giro = (hacia: number): number => {
    const d = normal(hacia - rumbo);
    return d > Math.PI ? d - 2 * Math.PI : d;
  };
  const ga = giro(a);
  const gb = giro(b);
  const corto = Math.abs(ga) <= Math.abs(gb) ? ga : gb;
  return corto >= 0 ? "derecha" : "izquierda";
}

/** **Cómo se tocó el agua**: las tres cosas que pide el procedimiento. */
export interface NotaDelAmerizaje {
  /** El ala caída al tocar, grados. */
  readonly alabeo: number;
  /** Lo que se bajaba al tocar, ft/min. */
  readonly bajando: number;
  /** Lo cruzado a las olas, grados: 0 a lo largo, 90 contra su cara. */
  readonly cruce: number;
  readonly alasNiveladas: boolean;
  readonly despacio: boolean;
  readonly aLoLargo: boolean;
}

/**
 * **La nota del amerizaje**, con lo que se lleva al tocar. `alabeo` en rad,
 * `vertical` en m/s, positiva hacia arriba, y `rumbo` en rad.
 */
export function notaDelAmerizaje(c: {
  readonly alabeo: number;
  readonly vertical: number;
  readonly rumbo: number;
  readonly oleajeDesde: number;
}): NotaDelAmerizaje {
  const alabeo = Math.abs((c.alabeo * 180) / Math.PI);
  const bajando = Math.max(0, -c.vertical * FPM);
  const cruce = cruceConLasOlas(c.rumbo, c.oleajeDesde);
  return {
    alabeo,
    bajando,
    cruce,
    alasNiveladas: alabeo <= ALAS_NIVELADAS,
    despacio: bajando <= BAJAR_COMO_MUCHO,
    aLoLargo: cruce <= A_LO_LARGO,
  };
}

/**
 * **Lo primero que se dice de una nota**: bien si están las tres; si no, la
 * primera que falte, en el orden en que pesan. Un ala que toca primero es lo
 * que antes tuerce el avión; contra la ola, lo que más frena; y lo que se baja,
 * lo que más se ha visto (el Hudson, con todo lo demás bien).
 */
export function queSeDiceDelAmerizaje(n: NotaDelAmerizaje): "bien" | "alas" | "olas" | "rapido" {
  if (!n.alasNiveladas) return "alas";
  if (!n.aLoLargo) return "olas";
  if (!n.despacio) return "rapido";
  return "bien";
}

/**
 * **Dónde empieza el ejercicio**: sobre el mar más cercano al campo que deje
 * sitio para virar y bajar sin tocar tierra. Se buscan puntos en anillos
 * alrededor del campo y se pide agua en todo un círculo de `HOLGURA` a su
 * alrededor y, por uno de los dos rumbos a lo largo de las olas, en `PARA_BAJAR`
 * por delante: lo que recorre el reactor más rápido de la flota bajando a
 * trescientos pies por minuto desde donde empieza. Sin un sitio así —un campo
 * de tierra adentro—, `null`, y el ejercicio no se ofrece ahí (ver `dondeVale`).
 */
export const HOLGURA = 4000;
export const PARA_BAJAR = 16000;
const BUSCAR_DESDE = 3000;
const BUSCAR_HASTA = 30000;
const PASO_DE_BUSQUEDA = 1500;

export interface ColocacionDelAmerizaje {
  readonly x: number;
  readonly z: number;
  /** El rumbo de partida, rad: hacia las olas y un poco de lado, para que haya que virar. */
  readonly rumbo: number;
}

export function colocacionDelAmerizaje(c: {
  readonly esAgua: (x: number, z: number) => boolean;
  /** Dónde está el campo. */
  readonly campo: { readonly x: number; readonly z: number };
  readonly oleajeDesde: number;
}): ColocacionDelAmerizaje | null {
  const todoAgua = (x: number, z: number): boolean => {
    if (!c.esAgua(x, z)) return false;
    for (let r = 1000; r <= HOLGURA; r += 1000)
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6;
        if (!c.esAgua(x + r * Math.sin(a), z - r * Math.cos(a))) return false;
      }
    return true;
  };
  const aguaPorDelante = (x: number, z: number, rumbo: number): boolean => {
    for (let r = 500; r <= PARA_BAJAR; r += 500)
      if (!c.esAgua(x + r * Math.sin(rumbo), z - r * Math.cos(rumbo))) return false;
    return true;
  };
  for (let d = BUSCAR_DESDE; d <= BUSCAR_HASTA; d += PASO_DE_BUSQUEDA)
    for (let k = 0; k < 24; k++) {
      const a = (k * Math.PI) / 12;
      const x = c.campo.x + d * Math.sin(a);
      const z = c.campo.z - d * Math.cos(a);
      if (!todoAgua(x, z)) continue;
      for (const [bueno, lado] of [
        [c.oleajeDesde + Math.PI / 2, -1],
        [c.oleajeDesde - Math.PI / 2, 1],
      ] as const) {
        if (!aguaPorDelante(x, z, bueno)) continue;
        /*
         * Hacia las olas y treinta grados de lado, de modo que el viraje corto
         * —sesenta grados— lleve al rumbo que tiene agua por delante.
         */
        return { x, z, rumbo: normal(bueno + (lado * Math.PI) / 3) };
      }
    }
  return null;
}

export type FaseDelAmerizaje = "preparando" | "final" | "cerrada";

export type SucesoDelAmerizaje =
  /** Contar el ejercicio: hoy se toca el agua, sin pista. */
  | { readonly que: "presentar" }
  /** Las olas: virar hasta ir a lo largo de ellas. `virar`, hacia dónde, o `null` si ya se va. */
  | { readonly que: "olas"; readonly virar: "izquierda" | "derecha" | null }
  /** Atrás, la tripulación con los chalecos: puestos, y se inflan al salir. */
  | { readonly que: "chalecos" }
  /** Ya abajo: alas niveladas y bajar lo más despacio posible. */
  | { readonly que: "final" }
  /** Se tocó el agua: la nota. */
  | { readonly que: "tocar"; readonly nota: NotaDelAmerizaje };

export interface LecturaDelAmerizaje {
  readonly enElSuelo: boolean;
  /** Si lo de debajo de las ruedas es agua. Ver `Terrain.esAgua`. */
  readonly agua: boolean;
  /** La altura sobre el agua, m. */
  readonly sobreElAgua: number;
  readonly alabeo: number;
  readonly vertical: number;
  readonly rumbo: number;
  /**
   * **Si el modelo de vuelo dio el avión por roto al tocar**: un golpe que
   * rompe en tierra rompe también en el agua —contra el agua se frena más, no
   * menos—, y eso es el percance de siempre, no una nota.
   */
  readonly roto?: boolean;
  /** Si el vuelo acaba de terminar en un percance: se cierra sin nota. */
  readonly percance: boolean;
}

/**
 * **El ejercicio, en su orden**: se cuenta; se dice lo de las olas y hacia
 * dónde virar; lo de los chalecos; abajo, lo de la final; y al tocar el agua,
 * la nota. Se cierra al tocar: lo de después —salir, los chalecos inflados
 * fuera, las balsas— se cuenta, no se vuela.
 */
export class Amerizaje {
  private faseActual: FaseDelAmerizaje = "preparando";
  private colocacionPuesta: ColocacionDelAmerizaje | null = null;
  private reloj = 0;
  private dicho = 0;
  private notaAlTocar: NotaDelAmerizaje | null = null;
  /**
   * **Lo último que se llevaba en el aire**: al tocar, el modelo de vuelo ya
   * ha parado lo que se bajaba, y la nota es de cómo se llegó al agua. La
   * primera vuelta del banco daba «0 ft/min» por mirarlo después.
   */
  private enElAire: Pick<LecturaDelAmerizaje, "alabeo" | "vertical" | "rumbo"> | null = null;

  constructor(
    readonly ejercicio: Ejercicio,
    /** De dónde vienen las olas, rad. Ver `oleajeDelDia`. */
    readonly oleajeDesde: number,
  ) {}

  colocar(c: ColocacionDelAmerizaje): void {
    this.colocacionPuesta = c;
  }

  get colocacion(): ColocacionDelAmerizaje | null {
    return this.colocacionPuesta;
  }

  get fase(): FaseDelAmerizaje {
    return this.faseActual;
  }

  /** La nota, si ya se tocó el agua. */
  get nota(): NotaDelAmerizaje | null {
    return this.notaAlTocar;
  }

  /** Si se cerró tocando el agua: entonces el avión se queda donde tocó. */
  get amerizado(): boolean {
    return this.notaAlTocar !== null;
  }

  reiniciar(): void {
    this.faseActual = "preparando";
    this.reloj = 0;
    this.dicho = 0;
    this.notaAlTocar = null;
    this.enElAire = null;
  }

  paso(l: LecturaDelAmerizaje, dt: number): SucesoDelAmerizaje[] {
    const sucesos: SucesoDelAmerizaje[] = [];
    if (this.faseActual === "cerrada" || !this.colocacionPuesta) return sucesos;
    if (l.percance) {
      this.faseActual = "cerrada";
      return sucesos;
    }
    if (!l.enElSuelo) this.enElAire = { alabeo: l.alabeo, vertical: l.vertical, rumbo: l.rumbo };
    if (l.enElSuelo && l.agua && !l.roto) {
      const nota = notaDelAmerizaje({ ...(this.enElAire ?? l), oleajeDesde: this.oleajeDesde });
      this.notaAlTocar = nota;
      this.faseActual = "cerrada";
      sucesos.push({ que: "tocar", nota });
      return sucesos;
    }
    this.reloj += dt;
    /*
     * **Las tres explicaciones, una detrás de otra**, cada una a su tiempo y
     * mientras quede altura para ellas: lo que no cabe antes de la final ya no
     * se dice, que abajo lo que toca es la final.
     */
    if (this.faseActual === "preparando") {
      if (this.dicho === 0) {
        this.dicho = 1;
        sucesos.push({ que: "presentar" });
      } else if (this.dicho === 1 && this.reloj >= ENTRE_FRASES) {
        this.dicho = 2;
        sucesos.push({ que: "olas", virar: haciaDondeVirar(l.rumbo, this.oleajeDesde) });
      } else if (this.dicho === 2 && this.reloj >= 2 * ENTRE_FRASES) {
        this.dicho = 3;
        sucesos.push({ que: "chalecos" });
      }
      if (this.dicho >= 2 && l.sobreElAgua <= ALTO_DE_LA_FINAL) {
        this.faseActual = "final";
        sucesos.push({ que: "final" });
      }
    }
    return sucesos;
  }
}
