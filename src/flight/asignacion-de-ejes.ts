/**
 * **Qué eje del aparato es cada mando de vuelo, preguntándoselo a quien
 * juega.** Ver la cabecera de `flight/mandos-fisicos.ts` y el issue #22.
 *
 * ## Por qué preguntar
 *
 * El juego reconoce cada eje por el nombre del aparato o por cómo se comporta:
 * un freno de pie descansa a tope, una palanca de gases se queda donde se deja.
 * Para pedales y cuadrantes eso se escribió **sin el aparato delante**, porque
 * no hay manual ni descriptor publicado que diga qué eje es cuál. Lo que sí
 * sabe siempre la respuesta es quien tiene el aparato en la mano: se le pide
 * que mueva el eje que quiere para el gas, y **se queda el que más se movió**,
 * de cualquier aparato conectado. Es lo que hace cualquier simulador de
 * escritorio, y la única forma de acertar con un aparato que no conocemos.
 *
 * ## Qué manda sobre qué
 *
 * - **Lo asignado manda sobre lo reconocido**: un eje asignado ya no cuenta
 *   para lo que el juego reconocía solo —un freno, un balancín, otra palanca—,
 *   y un mando de vuelo asignado en algún aparato conectado solo lo dan los
 *   aparatos que lo tienen asignado. Si no, el giro del mango le seguiría
 *   quitando el timón a los pedales que se acaban de asignar.
 * - **Un aparato sin nada asignado se lee como antes**, con su reparto.
 * - **Se guarda por aparato**, por su nombre (`pad.id`), en el perfil: el
 *   joystick de casa y el mando del salón no se pisan. Nada sale de la
 *   máquina.
 *
 * ## Hacia dónde
 *
 * Un eje asignado empieza con el sentido que tendría en su reparto —atrás es
 * morro arriba en un joystick, delante es más gas— y se le da la vuelta con un
 * toque si sale al revés. Así un aparato que ya iba bien sigue igual al
 * asignarlo, y uno que iba al revés se arregla viéndolo moverse en la misma
 * pantalla.
 *
 * ## La curva y la zona muerta, por eje
 *
 * Un eje asignado lleva su propia **zona muerta** —lo que la palanca se puede
 * ir del centro sin que pase nada— y su **curva**: lineal, o **suave en el
 * centro**, que es lo que pide cualquiera que vuele con palanca, porque los
 * retoques pequeños son los que más se hacen y una palanca corta los vuelve
 * bruscos. Solo en los ejes con centro —alabeo, cabeceo, timón—: la palanca de
 * gases y el freno no tienen centro, y una curva en el centro de algo que no
 * lo tiene no significa nada.
 *
 * Sin tocarlas, un eje asignado responde como respondía —la zona de su
 * reparto, 0,12 en un mando de consola y 0,04 en un joystick, y lineal—, y lo
 * guardado antes se lee igual: lo que no se ha elegido no se guarda.
 *
 * Van con lo asignado, y no con lo que el juego reconoce solo, porque solo de
 * un eje asignado se sabe qué número lo da. El reparto ya le ha quitado su
 * zona muerta cuando el valor sale de él, y volver a aplicar otra encima
 * perdería lo que la primera tapó. Asignarlo es tocar la ficha y mover el eje:
 * con el mismo eje y el mismo sentido, sigue igual que estaba.
 *
 * ## Los gatillos, como eje
 *
 * Los gatillos del mando de consola son analógicos, pero el navegador los da
 * como **botones con valor**, de 0 a 1. Se asignan como eje —al gas, al
 * freno— igual que los demás, moviéndolos: un botón que pasa por valores
 * intermedios es un gatillo, y uno que salta de 0 a 1 es un botón y no cuenta
 * al escuchar un eje.
 *
 * ## Los botones
 *
 * Flaps arriba y abajo, frenos, cámara, compensador arriba y abajo y
 * reiniciar: se asignan apretándolos, de cualquier aparato conectado —los
 * pedales y los cuadrantes también traen botones— y se guardan con lo demás
 * del aparato. Un botón asignado hace solo eso: deja de hacer lo que le daba
 * su reparto. Los demás botones del reparto siguen como estaban.
 */

import { leerAjuste, ponerAjuste } from "../datos/guardado";

/**
 * Los ejes de vuelo que se asignan: la palanca son dos, y el freno, que en
 * unos pedales es un eje y en un mando de consola un gatillo.
 */
export type EjeDeVuelo = "alabeo" | "cabeceo" | "timon" | "gas" | "freno";
export const EJES_DE_VUELO: readonly EjeDeVuelo[] = ["alabeo", "cabeceo", "timon", "gas", "freno"];

/** Los que tienen centro, y por eso curva y zona muerta. Ver la cabecera. */
export const EJES_CON_CENTRO: readonly EjeDeVuelo[] = ["alabeo", "cabeceo", "timon"];
export const tieneCentro = (que: EjeDeVuelo): boolean => que !== "gas" && que !== "freno";

/** Cómo responde un eje con centro: tal cual, o suave en el centro. */
export type Curva = "lineal" | "suave";

/** Un eje asignado: cuál del aparato, si va al revés y cómo responde. */
export interface EjeAsignado {
  /** El número del eje o, si es un gatillo, el del botón. */
  readonly eje: number;
  readonly invertido: boolean;
  /** Si es un gatillo: un botón con valor, de 0 a 1. Ver la cabecera. */
  readonly gatillo?: boolean;
  /** La zona muerta elegida; sin ella, la del reparto del aparato. */
  readonly zona?: number;
  /** Sin ella, lineal. */
  readonly curva?: Curva;
}

/** Los botones que se asignan apretándolos. */
export type BotonDeVuelo =
  | "flapsArriba"
  | "flapsAbajo"
  | "frenos"
  | "camara"
  | "trimArriba"
  | "trimAbajo"
  | "reiniciar";
export const BOTONES_DE_VUELO: readonly BotonDeVuelo[] = [
  "flapsArriba",
  "flapsAbajo",
  "frenos",
  "camara",
  "trimArriba",
  "trimAbajo",
  "reiniciar",
];

/** Lo asignado en un aparato: sus ejes, y sus botones por número. */
export type AsignacionDeAparato = Partial<Record<EjeDeVuelo, EjeAsignado>> & {
  readonly botones?: Partial<Record<BotonDeVuelo, number>>;
};

/**
 * Las zonas muertas que se pueden elegir, de menos a más. Están las dos de
 * fábrica —0,04 del joystick y 0,12 del mando de consola— para poder volver a
 * ellas, y el cero para un joystick con sensores sin contacto, que no tiemblan.
 */
export const ZONAS_MUERTAS: readonly number[] = [0, 0.02, 0.04, 0.08, 0.12, 0.2, 0.3];
/** Más de esto deja la palanca sin la mitad de su recorrido: lo guardado se ignora. */
const ZONA_MAXIMA = 0.5;

/** Lo asignado en todos, por el nombre de cada aparato. */
export type TablaDeEjes = Readonly<Record<string, AsignacionDeAparato>>;

/** Dónde se guarda en el perfil, junto a las teclas. Ver `datos/guardado.ts`. */
export const AJUSTE_EJES = "ejes-del-mando";

/** El navegador no da más de unas decenas de ejes; esto separa basura de dato. */
const MAS_EJES = 64;

const esIndice = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < MAS_EJES;

/** Lo guardado, comprobado: lo que no se entiende se ignora y se juega igual. */
export function leerTabla(crudo: unknown): TablaDeEjes {
  if (!crudo || typeof crudo !== "object" || Array.isArray(crudo)) return {};
  const tabla: Record<string, AsignacionDeAparato> = {};
  for (const [id, suya] of Object.entries(crudo as Record<string, unknown>)) {
    if (!suya || typeof suya !== "object") continue;
    const buena: { -readonly [K in keyof AsignacionDeAparato]: AsignacionDeAparato[K] } = {};
    for (const que of EJES_DE_VUELO) {
      const e = (suya as Record<string, unknown>)[que] as Record<string, unknown> | undefined;
      if (!e || typeof e !== "object" || !esIndice(e.eje)) continue;
      // Lo que no se eligió no se escribe: así lo de antes se lee igual.
      const leido: { -readonly [K in keyof EjeAsignado]: EjeAsignado[K] } = {
        eje: e.eje,
        invertido: e.invertido === true,
      };
      if (e.gatillo === true) leido.gatillo = true;
      if (tieneCentro(que)) {
        const zona = e.zona;
        if (typeof zona === "number" && Number.isFinite(zona) && zona >= 0 && zona <= ZONA_MAXIMA)
          leido.zona = zona;
        if (e.curva === "suave") leido.curva = "suave";
      }
      buena[que] = leido;
    }
    const botones = (suya as Record<string, unknown>).botones;
    if (botones && typeof botones === "object") {
      const buenos: Partial<Record<BotonDeVuelo, number>> = {};
      for (const que of BOTONES_DE_VUELO) {
        const n = (botones as Record<string, unknown>)[que];
        if (esIndice(n)) buenos[que] = n;
      }
      if (Object.keys(buenos).length) buena.botones = buenos;
    }
    if (Object.keys(buena).length) tabla[id] = buena;
  }
  return tabla;
}

/**
 * Lo guardado en el perfil activo. Se lee por identidad del objeto guardado: el
 * juego lo mira en cada fotograma con un mando puesto, y comprobar la tabla
 * entera sesenta veces por segundo sería tirar el tiempo.
 */
let crudoVisto: unknown = Symbol("nada");
let tablaVista: TablaDeEjes = {};
export function leerAsignaciones(): TablaDeEjes {
  const crudo = leerAjuste(AJUSTE_EJES);
  if (crudo !== crudoVisto) {
    crudoVisto = crudo;
    tablaVista = leerTabla(crudo);
  }
  return tablaVista;
}

export function guardarAsignaciones(tabla: TablaDeEjes): void {
  ponerAjuste(AJUSTE_EJES, tabla);
}

/**
 * Asigna un eje de un aparato a un mando de vuelo.
 *
 * Un eje hace una sola cosa: si ya era otro mando en el mismo aparato, deja de
 * serlo. Y un mando de vuelo sale de un solo eje: se le quita a los **demás
 * aparatos conectados** que lo tuvieran. A los que no están puestos no: el
 * joystick de casa conserva lo suyo aunque en el salón se asigne el mando.
 */
export function asignar(
  tabla: TablaDeEjes,
  id: string,
  que: EjeDeVuelo,
  eje: number,
  conectados: readonly string[] = [],
  como: { readonly gatillo?: boolean; readonly desde?: number } = {},
): TablaDeEjes {
  const nueva: Record<string, AsignacionDeAparato> = { ...tabla };
  for (const otro of conectados) {
    if (otro === id || !nueva[otro]?.[que]) continue;
    const suya = { ...nueva[otro] };
    delete suya[que];
    if (tieneAlgo(suya)) nueva[otro] = suya;
    else delete nueva[otro];
  }
  const gatillo = como.gatillo === true;
  const suya: { -readonly [K in keyof AsignacionDeAparato]: AsignacionDeAparato[K] } = { ...(nueva[id] ?? {}) };
  for (const otro of EJES_DE_VUELO)
    if (suya[otro]?.eje === eje && (suya[otro]?.gatillo === true) === gatillo) delete suya[otro];
  // Un gatillo que era un botón deja de serlo: hace una sola cosa.
  if (gatillo && suya.botones) suya.botones = sinElBoton(suya.botones, eje);
  /*
   * **El freno suelto no frena.** Un freno de pie descansa en un extremo, y
   * cuál depende del aparato: se mira dónde estaba al empezar a escuchar, que
   * es suelto, y se le da el sentido que lo lee como nada.
   */
  const invertido = que === "freno" && !gatillo && (como.desde ?? -1) > 0;
  suya[que] = gatillo ? { eje, invertido, gatillo: true } : { eje, invertido };
  nueva[id] = suya;
  return nueva;
}

/** Los botones de un aparato sin este número. */
function sinElBoton(
  botones: Partial<Record<BotonDeVuelo, number>>,
  n: number,
): Partial<Record<BotonDeVuelo, number>> | undefined {
  const quedan: Partial<Record<BotonDeVuelo, number>> = {};
  for (const que of BOTONES_DE_VUELO) if (botones[que] !== undefined && botones[que] !== n) quedan[que] = botones[que];
  return Object.keys(quedan).length ? quedan : undefined;
}

/**
 * Asigna un botón de un aparato a una acción, apretándolo. Un botón hace una
 * sola cosa: si era otra acción, o un gatillo puesto de eje, deja de serlo.
 * Una acción puede tener un botón en cada aparato: los botones son de
 * cualquiera.
 */
export function asignarBoton(tabla: TablaDeEjes, id: string, que: BotonDeVuelo, boton: number): TablaDeEjes {
  const suya: { -readonly [K in keyof AsignacionDeAparato]: AsignacionDeAparato[K] } = { ...(tabla[id] ?? {}) };
  for (const eje of EJES_DE_VUELO) if (suya[eje]?.gatillo && suya[eje]?.eje === boton) delete suya[eje];
  suya.botones = { ...(suya.botones ? sinElBoton(suya.botones, boton) : {}), [que]: boton };
  return { ...tabla, [id]: suya };
}

/** Le da la vuelta a un eje asignado. Uno sin asignar no tiene sentido que invertir. */
export function invertir(tabla: TablaDeEjes, id: string, que: EjeDeVuelo): TablaDeEjes {
  const e = tabla[id]?.[que];
  if (!e) return tabla;
  return { ...tabla, [id]: { ...tabla[id], [que]: { ...e, invertido: !e.invertido } } };
}

/**
 * Cambia la zona muerta o la curva de un eje asignado. Volver a lo de fábrica
 * —la zona del reparto, lineal— lo quita de lo guardado, que así se lee como
 * antes.
 */
export function ponerRespuesta(
  tabla: TablaDeEjes,
  id: string,
  que: EjeDeVuelo,
  cambio: { readonly zona?: number | null; readonly curva?: Curva },
): TablaDeEjes {
  const e = tabla[id]?.[que];
  if (!e || !tieneCentro(que)) return tabla;
  const nuevo: { -readonly [K in keyof EjeAsignado]: EjeAsignado[K] } = { ...e };
  if (cambio.zona === null) delete nuevo.zona;
  else if (cambio.zona !== undefined) nuevo.zona = cambio.zona;
  if (cambio.curva === "lineal") delete nuevo.curva;
  else if (cambio.curva !== undefined) nuevo.curva = cambio.curva;
  return { ...tabla, [id]: { ...tabla[id], [que]: nuevo } };
}

/**
 * La zona muerta siguiente o anterior de `ZONAS_MUERTAS`, desde la que hay; o
 * la misma si ya está en el extremo.
 */
export function otraZona(ahora: number, mas: boolean): number {
  if (mas) return ZONAS_MUERTAS.find((z) => z > ahora + 1e-9) ?? ahora;
  for (let i = ZONAS_MUERTAS.length - 1; i >= 0; i--) if (ZONAS_MUERTAS[i]! < ahora - 1e-9) return ZONAS_MUERTAS[i]!;
  return ahora;
}

/** Lo de fábrica de un aparato: sin nada asignado, se lee con su reparto. */
export function aFabrica(tabla: TablaDeEjes, id: string): TablaDeEjes {
  if (!tabla[id]) return tabla;
  const nueva = { ...tabla };
  delete nueva[id];
  return nueva;
}

/** Si un aparato tiene algo asignado. */
export const tieneAlgo = (a: AsignacionDeAparato | undefined): a is AsignacionDeAparato =>
  !!a &&
  (a.alabeo !== undefined ||
    a.cabeceo !== undefined ||
    a.timon !== undefined ||
    a.gas !== undefined ||
    a.freno !== undefined ||
    a.botones !== undefined);

// ── Escuchar: «mové el eje que quieras» ──────────────────────────────────

/** Lo que se mira de un aparato al escuchar. */
export interface AparatoQueSeEscucha {
  readonly index: number;
  readonly id: string;
  readonly axes: readonly number[];
  /** Los botones, con su valor: los gatillos lo tienen entre 0 y 1. */
  readonly buttons?: readonly { readonly pressed: boolean; readonly value: number }[];
}

/** El eje que ganó, de qué aparato, y cuánto se movió. */
export interface EjeElegido {
  readonly index: number;
  readonly id: string;
  readonly eje: number;
  readonly recorrido: number;
  /** Si es un gatillo: `eje` es entonces el número del botón. */
  readonly gatillo?: boolean;
  /** Dónde estaba al empezar, de −1 a 1: suelto. Ver `asignar`. */
  readonly desde: number;
}

/** El valor de un gatillo, de 0 a 1, como un eje de −1 a 1: suelto es −1. */
export const gatilloComoEje = (valor: number): number => 2 * valor - 1;

/**
 * Lo que tiene que quedarse un botón entre el 0 y el 1 para ser un gatillo:
 * uno que salta de golpe no pasa nunca por aquí, y apretar un gatillo, por
 * rápido que sea, pasa por varios fotogramas a medias.
 */
const A_MEDIAS = 0.05;

/**
 * Cuánto tiene que irse un eje de donde estaba para contar como el que se
 * mueve: medio recorrido de un lado. El temblor de una palanca suelta, el
 * giro del mango que se tuerce sin querer al empujar la palanca o el freno
 * que se roza al pisar el timón se quedan muy por debajo.
 */
export const SE_MUEVE_PARA_ASIGNAR = 0.5;

/**
 * Lo que se sigue mirando después de que un eje pase de ahí, en segundos: el
 * gesto entero, no su primer trozo. Empujar la palanca en diagonal mueve los
 * dos ejes; gana el que más se fue en todo el gesto, no el que cruzó antes.
 */
export const DURA_EL_GESTO = 0.4;

/** Lo que se espera a que alguien mueva algo antes de dejarlo estar. */
export const ESPERA_UN_GESTO = 12;

/**
 * Un eje que se sale de −1 a 1 no es un eje: es la seta en un solo número,
 * como la da Chrome en Windows (1,28 suelta). Saltaría más que nadie al
 * tocarla, y no es un mando de vuelo.
 */
const FUERA = 1.05;

/**
 * **Escuchar qué eje se mueve.** Se apunta dónde estaba cada eje al empezar
 * —o al aparecer el aparato, si se enchufa mientras tanto— y se queda con el
 * que más se aleja de ahí. Ver `SE_MUEVE_PARA_ASIGNAR` y `DURA_EL_GESTO`.
 */
export class EscuchaDeEje {
  private readonly base = new Map<number, { id: string; ejes: number[]; botones: number[] }>();
  private readonly fuera = new Set<string>();
  /** Los botones que se han visto a medias: ésos son gatillos. */
  private readonly gatillos = new Set<string>();
  private mejor: EjeElegido | null = null;
  private desde: number | null = null;

  constructor(private readonly empezo: number) {}

  /**
   * Una lectura. Devuelve el eje elegido cuando el gesto acaba, `"nada"` si
   * pasó el plazo sin que nadie moviera nada, o `null` mientras escucha.
   */
  mirar(aparatos: readonly AparatoQueSeEscucha[], ahora: number): EjeElegido | "nada" | null {
    for (const a of aparatos) {
      let base = this.base.get(a.index);
      if (!base || base.id !== a.id) {
        base = { id: a.id, ejes: Array.from(a.axes), botones: Array.from(a.buttons ?? [], (b) => b.value) };
        this.base.set(a.index, base);
      }
      for (let i = 0; i < a.axes.length; i++) {
        const llave = `${a.index}:${i}`;
        const v = a.axes[i] ?? 0;
        const b = base.ejes[i] ?? v;
        if (!Number.isFinite(v) || !Number.isFinite(b) || Math.abs(v) > FUERA || Math.abs(b) > FUERA) {
          this.fuera.add(llave);
          continue;
        }
        if (this.fuera.has(llave)) continue;
        const recorrido = Math.abs(v - b);
        if (!this.mejor || recorrido > this.mejor.recorrido)
          this.mejor = { index: a.index, id: a.id, eje: i, recorrido, desde: b };
      }
      // Los gatillos, medidos como un eje de −1 a 1 para que compitan igual.
      const botones = a.buttons ?? [];
      for (let i = 0; i < botones.length; i++) {
        const valor = botones[i]?.value ?? 0;
        if (!Number.isFinite(valor)) continue;
        const llave = `${a.index}:b${i}`;
        if (valor > A_MEDIAS && valor < 1 - A_MEDIAS) this.gatillos.add(llave);
        if (!this.gatillos.has(llave)) continue;
        const b = base.botones[i] ?? 0;
        const recorrido = 2 * Math.abs(valor - b);
        if (!this.mejor || recorrido > this.mejor.recorrido)
          this.mejor = { index: a.index, id: a.id, eje: i, recorrido, gatillo: true, desde: gatilloComoEje(b) };
      }
    }
    if (this.mejor && this.mejor.recorrido >= SE_MUEVE_PARA_ASIGNAR) {
      this.desde ??= ahora;
      if (ahora - this.desde >= DURA_EL_GESTO) return this.mejor;
    } else if (ahora - this.empezo >= ESPERA_UN_GESTO) return "nada";
    return null;
  }
}

// ── Escuchar: «apretá el botón que quieras» ──────────────────────────────

/** El botón que se apretó, y de qué aparato. */
export interface BotonElegido {
  readonly index: number;
  readonly id: string;
  readonly boton: number;
}

/**
 * **Escuchar qué botón se aprieta.** Gana el primero que pasa de suelto a
 * apretado. Uno que ya estaba apretado al empezar —el botón del mando con el
 * que se tocó la ficha, casi siempre— tiene que soltarse antes: si no, se
 * quedaría siempre ése.
 */
export class EscuchaDeBoton {
  /** Por aparato, los botones que se han visto sueltos desde que se escucha. */
  private readonly sueltos = new Map<number, { id: string; vistos: Set<number> }>();

  constructor(private readonly empezo: number) {}

  mirar(aparatos: readonly AparatoQueSeEscucha[], ahora: number): BotonElegido | "nada" | null {
    for (const a of aparatos) {
      let suyo = this.sueltos.get(a.index);
      if (!suyo || suyo.id !== a.id) {
        suyo = { id: a.id, vistos: new Set() };
        this.sueltos.set(a.index, suyo);
      }
      const botones = a.buttons ?? [];
      for (let i = 0; i < botones.length; i++) {
        if (!botones[i]?.pressed) suyo.vistos.add(i);
        else if (suyo.vistos.has(i)) return { index: a.index, id: a.id, boton: i };
      }
    }
    return ahora - this.empezo >= ESPERA_UN_GESTO ? "nada" : null;
  }
}
