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
 */

import { leerAjuste, ponerAjuste } from "../datos/guardado";

/** Los cuatro ejes de vuelo que se asignan: la palanca son dos. */
export type EjeDeVuelo = "alabeo" | "cabeceo" | "timon" | "gas";
export const EJES_DE_VUELO: readonly EjeDeVuelo[] = ["alabeo", "cabeceo", "timon", "gas"];

/** Un eje asignado: cuál del aparato y si va al revés. */
export interface EjeAsignado {
  readonly eje: number;
  readonly invertido: boolean;
}

/** Lo asignado en un aparato. */
export type AsignacionDeAparato = Partial<Record<EjeDeVuelo, EjeAsignado>>;

/** Lo asignado en todos, por el nombre de cada aparato. */
export type TablaDeEjes = Readonly<Record<string, AsignacionDeAparato>>;

/** Dónde se guarda en el perfil, junto a las teclas. Ver `datos/guardado.ts`. */
export const AJUSTE_EJES = "ejes-del-mando";

/** El navegador no da más de unas decenas de ejes; esto separa basura de dato. */
const MAS_EJES = 64;

/** Lo guardado, comprobado: lo que no se entiende se ignora y se juega igual. */
export function leerTabla(crudo: unknown): TablaDeEjes {
  if (!crudo || typeof crudo !== "object" || Array.isArray(crudo)) return {};
  const tabla: Record<string, AsignacionDeAparato> = {};
  for (const [id, suya] of Object.entries(crudo as Record<string, unknown>)) {
    if (!suya || typeof suya !== "object") continue;
    const buena: Partial<Record<EjeDeVuelo, EjeAsignado>> = {};
    for (const que of EJES_DE_VUELO) {
      const e = (suya as Record<string, unknown>)[que] as { eje?: unknown; invertido?: unknown } | undefined;
      if (!e || typeof e !== "object") continue;
      if (!Number.isInteger(e.eje) || (e.eje as number) < 0 || (e.eje as number) >= MAS_EJES) continue;
      buena[que] = { eje: e.eje as number, invertido: e.invertido === true };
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
): TablaDeEjes {
  const nueva: Record<string, AsignacionDeAparato> = { ...tabla };
  for (const otro of conectados) {
    if (otro === id || !nueva[otro]?.[que]) continue;
    const suya = { ...nueva[otro] };
    delete suya[que];
    if (Object.keys(suya).length) nueva[otro] = suya;
    else delete nueva[otro];
  }
  const suya: Partial<Record<EjeDeVuelo, EjeAsignado>> = { ...(nueva[id] ?? {}) };
  for (const otro of EJES_DE_VUELO) if (suya[otro]?.eje === eje) delete suya[otro];
  suya[que] = { eje, invertido: false };
  nueva[id] = suya;
  return nueva;
}

/** Le da la vuelta a un eje asignado. Uno sin asignar no tiene sentido que invertir. */
export function invertir(tabla: TablaDeEjes, id: string, que: EjeDeVuelo): TablaDeEjes {
  const e = tabla[id]?.[que];
  if (!e) return tabla;
  return { ...tabla, [id]: { ...tabla[id], [que]: { eje: e.eje, invertido: !e.invertido } } };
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
  !!a && (a.alabeo !== undefined || a.cabeceo !== undefined || a.timon !== undefined || a.gas !== undefined);

// ── Escuchar: «mové el eje que quieras» ──────────────────────────────────

/** Lo que se mira de un aparato al escuchar. */
export interface AparatoQueSeEscucha {
  readonly index: number;
  readonly id: string;
  readonly axes: readonly number[];
}

/** El eje que ganó, de qué aparato, y cuánto se movió. */
export interface EjeElegido {
  readonly index: number;
  readonly id: string;
  readonly eje: number;
  readonly recorrido: number;
}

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
  private readonly base = new Map<number, { id: string; ejes: number[] }>();
  private readonly fuera = new Set<string>();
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
        base = { id: a.id, ejes: Array.from(a.axes) };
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
          this.mejor = { index: a.index, id: a.id, eje: i, recorrido };
      }
    }
    if (this.mejor && this.mejor.recorrido >= SE_MUEVE_PARA_ASIGNAR) {
      this.desde ??= ahora;
      if (ahora - this.desde >= DURA_EL_GESTO) return this.mejor;
    } else if (ahora - this.empezo >= ESPERA_UN_GESTO) return "nada";
    return null;
  }
}
